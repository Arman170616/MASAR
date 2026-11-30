import csv
import secrets
from collections import defaultdict

from django.conf import settings
from django.db import transaction
from django.db.models import Count, Prefetch, Q
from django.http import HttpResponse
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import mixins, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response

from core.models import (
    CV,
    AuditLog,
    BatchJob,
    ExpertAssignment,
    ExpertRating,
    Extraction,
    JobProfile,
    Match,
    Participant,
    Skill,
    StudyConfig,
    UnmatchedSkill,
    User,
)
from core.pipeline import llm
from core.pipeline.runner import enqueue_cv, start_batch
from core.pipeline.storage import read_decrypted

from .common import AuditedModelViewSetMixin, IsAdmin, audit, ensure_not_frozen
from .serializers import (
    AssignmentAdminSerializer,
    AuditLogSerializer,
    BatchJobSerializer,
    CVAdminDetailSerializer,
    CVAdminSerializer,
    ExpertSerializer,
    JobProfileSerializer,
    ParticipantSerializer,
    SkillSerializer,
    UnmatchedSerializer,
)

CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O/1/I/L


def new_code(prefix="MS"):
    while True:
        code = f"{prefix}-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if not Participant.objects.filter(code=code).exists():
            return code


class SkillViewSet(AuditedModelViewSetMixin, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = SkillSerializer
    audit_name = "skill"
    frozen_guard = True

    def get_queryset(self):
        qs = Skill.objects.all()
        q = self.request.query_params.get("q")
        if q:
            qs = qs.filter(Q(name_en__icontains=q) | Q(name_ar__icontains=q) | Q(category__icontains=q))
        return qs


class JobProfileViewSet(AuditedModelViewSetMixin, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = JobProfileSerializer
    audit_name = "job_profile"
    frozen_guard = True
    queryset = JobProfile.objects.prefetch_related("job_skills__skill")


class ParticipantViewSet(AuditedModelViewSetMixin, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = ParticipantSerializer
    audit_name = "participant"

    def get_queryset(self):
        qs = Participant.objects.prefetch_related("target_jobs", "cvs")
        group = self.request.query_params.get("group")
        return qs.filter(group=group) if group in ("A", "B") else qs

    def perform_create(self, serializer):
        code = new_code()
        user = User.objects.create_user(username=f"p_{code}", role=User.Role.PARTICIPANT)
        user.set_unusable_password()
        user.save()
        obj = serializer.save(user=user, code=code)
        audit(self.request, "participant.create", f"participant:{obj.code}")

    def perform_destroy(self, instance):
        code = instance.code
        instance.user.delete()  # cascades to participant, CVs, results
        audit(self.request, "participant.delete", f"participant:{code}")

    @action(detail=False, methods=["post"])
    def bulk(self, request):
        """Create N invite codes for one group, with an optional report release date."""
        count = int(request.data.get("count", 0))
        group = request.data.get("group", "A")
        release = parse_datetime(request.data["report_release_at"]) if request.data.get("report_release_at") else None
        prefix = (request.data.get("prefix") or "MS").upper()[:6]
        if not 1 <= count <= 500 or group not in ("A", "B"):
            return Response({"detail": "count must be 1-500 and group A or B"}, status=400)
        codes = []
        with transaction.atomic():
            for _ in range(count):
                code = new_code(prefix)
                user = User.objects.create_user(username=f"p_{code}", role=User.Role.PARTICIPANT)
                user.set_unusable_password()
                user.save()
                Participant.objects.create(user=user, code=code, group=group, report_release_at=release)
                codes.append(code)
        audit(request, "participant.bulk_create", f"group:{group}", count=count)
        return Response({"codes": codes})

    @action(detail=False, methods=["post"], url_path="set-release")
    def set_release(self, request):
        """Set the report release date for every participant in a group."""
        group = request.data.get("group")
        release = parse_datetime(request.data.get("report_release_at") or "")
        if group not in ("A", "B") or not release:
            return Response({"detail": "group and report_release_at are required"}, status=400)
        n = Participant.objects.filter(group=group).update(report_release_at=release)
        audit(request, "participant.set_release", f"group:{group}", release=release.isoformat(), updated=n)
        return Response({"updated": n})


class CVViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]

    def get_serializer_class(self):
        return CVAdminDetailSerializer if self.action == "retrieve" else CVAdminSerializer

    def get_queryset(self):
        qs = CV.objects.select_related("participant")
        if self.action == "retrieve":
            qs = qs.prefetch_related("extractions__skill", "matches__job")
        for key, field in (("group", "participant__group"), ("status", "status")):
            v = self.request.query_params.get(key)
            if v:
                qs = qs.filter(**{field: v})
        return qs

    def retrieve(self, request, *args, **kwargs):
        audit(request, "cv.view", f"cv:{kwargs['pk']}")
        return super().retrieve(request, *args, **kwargs)

    @action(detail=True, methods=["get"])
    def original(self, request, pk=None):
        """Decrypt and return the original uploaded file. Every download is audited."""
        cv = self.get_object()
        content_types = {
            "pdf": "application/pdf",
            "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        }
        data = read_decrypted(cv.file_path)
        audit(request, "cv.download_original", f"cv:{cv.id}", participant=cv.participant.code)
        resp = HttpResponse(data, content_type=content_types.get(cv.original_ext, "application/octet-stream"))
        resp["Content-Disposition"] = f'attachment; filename="cv-{cv.participant.code}-{cv.id}.{cv.original_ext}"'
        resp["Cache-Control"] = "no-store"
        return resp

    @action(detail=True, methods=["post"])
    def reprocess(self, request, pk=None):
        cv = self.get_object()
        enqueue_cv(cv.id)
        audit(request, "cv.reprocess", f"cv:{cv.id}")
        return Response({"ok": True})


class BatchViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    serializer_class = BatchJobSerializer
    queryset = BatchJob.objects.all()

    def create(self, request):
        group = request.data.get("group", "")
        mode = request.data.get("mode", "pending")  # pending | all
        latest_ids = []
        participants = Participant.objects.filter(group=group) if group in ("A", "B") else Participant.objects.all()
        for p in participants.prefetch_related("cvs"):
            cv = p.cvs.first()
            if cv and (mode == "all" or cv.status in (CV.Status.UPLOADED, CV.Status.ERROR, CV.Status.QUEUED)):
                latest_ids.append(cv.id)
        if not latest_ids:
            return Response({"detail": "No CVs to process"}, status=400)
        batch = BatchJob.objects.create(group=group, cv_ids=latest_ids, total=len(latest_ids), started_by=request.user)
        start_batch(batch)
        audit(request, "batch.start", f"batch:{batch.id}", group=group, mode=mode, total=len(latest_ids))
        return Response(BatchJobSerializer(batch).data, status=201)


class UnmatchedViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    serializer_class = UnmatchedSerializer

    def get_queryset(self):
        return UnmatchedSkill.objects.select_related("extraction").filter(resolved=False).order_by("raw_name")

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        """Map to an existing skill (skill_id), add as a synonym (also_synonym), or dismiss."""
        item = self.get_object()
        skill_id = request.data.get("skill_id")
        if skill_id:
            skill = Skill.objects.get(pk=skill_id)
            if request.data.get("also_synonym"):
                ensure_not_frozen()
                if item.raw_name not in skill.synonyms:
                    skill.synonyms = [*skill.synonyms, item.raw_name]
                    skill.save(update_fields=["synonyms"])
            ext = item.extraction
            if not ext.cv.extractions.filter(skill=skill).exists():
                ext.skill, ext.match_method = skill, "admin"
                ext.save(update_fields=["skill", "match_method"])
        item.resolved = True
        item.save(update_fields=["resolved"])
        audit(request, "unmatched.resolve", f"unmatched:{item.id}", skill_id=skill_id)
        return Response({"ok": True, "note": "Re-run the CV to update its match scores" if skill_id else ""})


class ExpertViewSet(AuditedModelViewSetMixin, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = ExpertSerializer
    audit_name = "expert"

    def get_queryset(self):
        return User.objects.filter(role=User.Role.EXPERT).order_by("username")


class AssignmentViewSet(mixins.ListModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    serializer_class = AssignmentAdminSerializer

    def get_queryset(self):
        return ExpertAssignment.objects.select_related("expert", "cv__participant").order_by("-created_at")

    def create(self, request):
        expert = User.objects.get(pk=request.data["expert"], role=User.Role.EXPERT)
        rnd = int(request.data.get("round", 1))
        created = 0
        for cv_id in request.data.get("cv_ids", []):
            cv = CV.objects.filter(pk=cv_id, status=CV.Status.DONE).first()
            if not cv:
                continue
            if rnd == 2 and cv.assignments.filter(expert=expert, round=1).exists():
                continue  # adjudicator must be a third, independent expert
            _, made = ExpertAssignment.objects.get_or_create(expert=expert, cv=cv, round=rnd)
            created += made
        audit(request, "assignment.create", f"expert:{expert.id}", round=rnd, created=created)
        return Response({"created": created}, status=201)

    def perform_destroy(self, instance):
        audit(self.request, "assignment.delete", f"assignment:{instance.id}")
        instance.delete()


@api_view(["GET"])
@permission_classes([IsAdmin])
def disagreements(request):
    """CV/job pairs where round-1 expert match ratings differ by >= the study threshold."""
    threshold = StudyConfig.get().disagreement_threshold
    by_pair = defaultdict(list)
    for r in ExpertRating.objects.filter(round=1).select_related("cv__participant", "job", "expert").prefetch_related("skills"):
        by_pair[(r.cv_id, r.job_id)].append(r)
    adjudicated = set(ExpertRating.objects.filter(round=2).values_list("cv_id", "job_id"))
    assigned_r2 = set(ExpertAssignment.objects.filter(round=2).values_list("cv_id", flat=True))
    out = []
    for (cv_id, job_id), ratings in by_pair.items():
        if len(ratings) < 2:
            continue
        values = [r.match_rating for r in ratings]
        sets = [set(s.id for s in r.skills.all()) for r in ratings]
        union = set().union(*sets)
        jaccard = round(len(set.intersection(*sets)) / len(union), 2) if union else 1.0
        if max(values) - min(values) >= threshold:
            out.append({
                "cv_id": cv_id,
                "participant_code": ratings[0].cv.participant.code,
                "job_id": job_id,
                "job_title": ratings[0].job.title_en,
                "ratings": [{"expert": r.expert.username, "match_rating": r.match_rating} for r in ratings],
                "skill_agreement": jaccard,
                "adjudication_assigned": cv_id in assigned_r2,
                "adjudicated": (cv_id, job_id) in adjudicated,
            })
    return Response({"threshold": threshold, "items": out})


def _csv_response(name, header, rows):
    resp = HttpResponse(content_type="text/csv; charset=utf-8")
    resp["Content-Disposition"] = f'attachment; filename="masar-{name}-{timezone.localdate()}.csv"'
    resp.write("﻿")  # BOM so Excel opens Arabic text correctly
    w = csv.writer(resp)
    w.writerow(header)
    w.writerows(rows)
    return resp


@api_view(["GET"])
@permission_classes([IsAdmin])
def export(request, kind):
    """Research export. Participants appear by code only."""
    audit(request, "export", kind)
    if kind == "participants":
        rows = [
            [p.code, p.group, p.consent_at, p.report_release_at, p.gender, p.field, p.qualification,
             ";".join(str(j.id) for j in p.target_jobs.all())]
            for p in Participant.objects.prefetch_related("target_jobs")
        ]
        return _csv_response(kind, ["code", "group", "consent_at", "report_release_at", "gender", "field",
                                    "qualification", "target_job_ids"], rows)
    if kind == "extractions":
        rows = [
            [e.cv.participant.code, e.cv_id, e.skill_id or "", e.skill.name_en if e.skill else "", e.raw_name,
             e.confidence, e.match_method, e.model_version, e.evidence_text]
            for e in Extraction.objects.select_related("cv__participant", "skill")
        ]
        return _csv_response(kind, ["participant_code", "cv_id", "skill_id", "skill_name_en", "raw_name",
                                    "confidence", "match_method", "model_version", "evidence_text"], rows)
    if kind == "matches":
        rows = [
            [m.cv.participant.code, m.cv.participant.group, m.cv_id, m.job_id, m.job.title_en, m.score,
             ";".join(str(s["id"]) for s in m.found_skills), ";".join(str(s["id"]) for s in m.missing_skills),
             ";".join(str(s["id"]) for s in m.priority_skills), m.cv.model_version, m.cv.prompt_hash[:12]]
            for m in Match.objects.select_related("cv__participant", "job")
        ]
        return _csv_response(kind, ["participant_code", "group", "cv_id", "job_id", "job_title", "score",
                                    "found_skill_ids", "missing_skill_ids", "priority_skill_ids",
                                    "model_version", "prompt_hash"], rows)
    if kind == "ratings":
        rows = [
            [r.expert_id, r.cv.participant.code, r.cv_id, r.job_id, r.round, r.match_rating,
             ";".join(str(s.id) for s in r.skills.all()), r.created_at]
            for r in ExpertRating.objects.select_related("cv__participant").prefetch_related("skills")
        ]
        return _csv_response(kind, ["expert_id", "participant_code", "cv_id", "job_id", "round",
                                    "match_rating", "skill_ids", "created_at"], rows)
    return Response({"detail": "Unknown export"}, status=404)


class AuditLogViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAdmin]
    serializer_class = AuditLogSerializer
    queryset = AuditLog.objects.all()


@api_view(["GET", "POST"])
@permission_classes([IsAdmin])
def study(request):
    cfg = StudyConfig.get()
    if request.method == "POST":
        act = request.data.get("action")
        if act == "freeze":
            cfg.frozen, cfg.frozen_at = True, timezone.now()
            cfg.frozen_model, cfg.frozen_prompt_hash = settings.ANTHROPIC_MODEL, llm.PROMPT_HASH
        elif act == "unfreeze":
            cfg.frozen = False
        if "disagreement_threshold" in request.data:
            cfg.disagreement_threshold = max(1, min(4, int(request.data["disagreement_threshold"])))
        cfg.save()
        audit(request, f"study.{act or 'update'}", "study", model=cfg.frozen_model)
    return Response({
        "frozen": cfg.frozen,
        "frozen_at": cfg.frozen_at,
        "frozen_model": cfg.frozen_model,
        "frozen_prompt_hash": cfg.frozen_prompt_hash,
        "current_model": settings.ANTHROPIC_MODEL,
        "current_prompt_hash": llm.PROMPT_HASH,
        "prompt_version": llm.PROMPT_VERSION,
        "fallback_enabled": settings.ANTHROPIC_FALLBACK,
        "disagreement_threshold": cfg.disagreement_threshold,
    })


@api_view(["GET"])
@permission_classes([IsAdmin])
def stats(request):
    cv_status = dict(CV.objects.values_list("status").annotate(n=Count("id")))
    return Response({
        "participants": {g: Participant.objects.filter(group=g).count() for g in ("A", "B")},
        "consented": Participant.objects.filter(consent_at__isnull=False).count(),
        "cvs": cv_status,
        "skills": Skill.objects.count(),
        "jobs": JobProfile.objects.count(),
        "unmatched": UnmatchedSkill.objects.filter(resolved=False).count(),
        "experts": User.objects.filter(role=User.Role.EXPERT).count(),
        "assignments_open": ExpertAssignment.objects.filter(completed_at__isnull=True).count(),
        "frozen": StudyConfig.get().frozen,
    })
