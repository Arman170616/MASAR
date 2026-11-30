"""Runs the full pipeline for one CV, and batches of CVs, in background threads.

Celery + Redis is the plan's production choice; for the SQLite build a small
thread pool keeps set-up simple. Jobs left 'queued' after a server restart can
be re-run from the admin Batch screen.
"""
import logging
from concurrent.futures import ThreadPoolExecutor

from django.conf import settings
from django.db import close_old_connections, transaction
from django.db.models import F
from django.utils import timezone

from core.models import CV, BatchJob, Extraction, Match, Skill, StudyConfig, UnmatchedSkill

from . import llm
from .anonymise import anonymise
from .matching import score_job
from .normalise import Normaliser
from .storage import read_decrypted
from .text_extract import detect_language, extract_text

log = logging.getLogger(__name__)
_pool = ThreadPoolExecutor(max_workers=3, thread_name_prefix="masar-pipeline")


def _step(cv: CV, step: str):
    cv.current_step = step
    cv.save(update_fields=["current_step"])


def check_freeze():
    cfg = StudyConfig.get()
    if cfg.frozen:
        if cfg.frozen_model != settings.ANTHROPIC_MODEL:
            raise RuntimeError(f"Study is frozen on model {cfg.frozen_model}; settings use {settings.ANTHROPIC_MODEL}")
        if cfg.frozen_prompt_hash != llm.PROMPT_HASH:
            raise RuntimeError("Study is frozen but the extraction prompt has changed since the freeze")


def process_cv(cv_id: int) -> bool:
    close_old_connections()
    cv = CV.objects.select_related("participant").get(pk=cv_id)
    try:
        check_freeze()
        cv.status, cv.error = CV.Status.PROCESSING, ""
        cv.save(update_fields=["status", "error"])

        # 1-2. Load file, extract text (OCR fallback)
        _step(cv, "extract_text")
        raw_text, used_ocr = extract_text(read_decrypted(cv.file_path), cv.original_ext)
        if len(raw_text.strip()) < 50:
            raise ValueError("Could not read enough text from the CV")

        # 3. Anonymise BEFORE any AI call; the raw text is never stored
        _step(cv, "anonymise")
        anon_text, anon_log = anonymise(raw_text)
        del raw_text
        cv.anon_text, cv.anonymisation_log, cv.used_ocr = anon_text, anon_log, used_ocr
        cv.language = detect_language(anon_text)
        cv.save(update_fields=["anon_text", "anonymisation_log", "used_ocr", "language"])

        # 4. Skill extraction with Claude
        _step(cv, "extract_skills")
        skills = list(Skill.objects.all())
        result, model_version = llm.extract_skills(anon_text, skills)

        # 5. Normalise to taxonomy
        _step(cv, "normalise")
        normaliser = Normaliser(skills)
        with transaction.atomic():
            cv.extractions.all().delete()
            cv.matches.all().delete()
            found_ids: set[int] = set()
            for item in result.skills:
                skill, method = normaliser.match(item.skill, item.taxonomy_id)
                if skill and skill.id in found_ids:
                    continue
                ext = Extraction.objects.create(
                    cv=cv,
                    skill=skill,
                    raw_name=item.skill[:300],
                    evidence_text=item.evidence,
                    confidence=max(0.0, min(1.0, item.confidence)),
                    match_method=method,
                    model_version=model_version,
                )
                if skill:
                    found_ids.add(skill.id)
                else:
                    UnmatchedSkill.objects.create(raw_name=item.skill[:300], extraction=ext)

            # 6-7. Match per target job + gap list
            _step(cv, "match")
            for job in cv.participant.target_jobs.all():
                r = score_job(job, found_ids)
                Match.objects.create(
                    cv=cv,
                    job=job,
                    score=r["score"],
                    found_skills=r["found"],
                    missing_skills=r["missing"],
                    priority_skills=r["priority"],
                )

            cv.status, cv.current_step = CV.Status.DONE, ""
            cv.model_version, cv.prompt_hash = model_version, llm.PROMPT_HASH
            cv.processed_at = timezone.now()
            cv.save()
        return True
    except Exception as exc:  # noqa: BLE001 - every failure is recorded on the CV
        log.exception("CV %s failed", cv_id)
        cv.status, cv.error = CV.Status.ERROR, f"{type(exc).__name__}: {exc}"[:2000]
        cv.save(update_fields=["status", "error"])
        return False
    finally:
        close_old_connections()


def enqueue_cv(cv_id: int):
    CV.objects.filter(pk=cv_id).update(status=CV.Status.QUEUED, current_step="", error="")
    transaction.on_commit(lambda: _pool.submit(process_cv, cv_id))


def _run_batch_item(batch_id: int, cv_id: int):
    ok = process_cv(cv_id)
    close_old_connections()
    field = "done" if ok else "failed"
    BatchJob.objects.filter(pk=batch_id).update(**{field: F(field) + 1})
    batch = BatchJob.objects.get(pk=batch_id)
    if batch.done + batch.failed >= batch.total:
        BatchJob.objects.filter(pk=batch_id).update(status=BatchJob.Status.DONE, finished_at=timezone.now())
    close_old_connections()


def start_batch(batch: BatchJob):
    CV.objects.filter(pk__in=batch.cv_ids).update(status=CV.Status.QUEUED, current_step="", error="")
    for cv_id in batch.cv_ids:
        transaction.on_commit(lambda cv_id=cv_id: _pool.submit(_run_batch_item, batch.id, cv_id))
