"""Step 4: skill extraction with Claude.

A fixed prompt with JSON-schema (structured) output. The taxonomy is sent in
the cached system prompt so Claude can map each skill straight to a taxonomy
ID; step 5 (normalise.py) checks and completes that mapping.

Reproducibility: the prompt text is hashed (PROMPT_HASH) and the model that
actually served each request is saved per CV. Note that current Claude models
do not accept a `temperature` parameter; determinism comes from the frozen
prompt, frozen model ID and fixed effort level instead.
"""
import hashlib
import logging
from typing import Optional

import anthropic
from django.conf import settings
from pydantic import BaseModel, Field

log = logging.getLogger(__name__)

PROMPT_VERSION = "v1"
EFFORT = "medium"

SYSTEM_PROMPT = """You are a skills analyst for Masar, a research study on youth employability in Oman.
You read one anonymised CV (Arabic, English or both) and list the skills the CV gives evidence for.

Rules:
- Only list a skill when the CV text supports it. Copy the supporting sentence or phrase, verbatim and in its original language, into `evidence`.
- Include technical skills, tools, languages (spoken and programming) and soft skills that are demonstrated by a concrete statement. Do not infer skills from a job title alone.
- For each skill, set `taxonomy_id` to the ID of the matching skill in the taxonomy below, or null if no taxonomy entry has the same meaning. Match on meaning, across Arabic and English, using the synonyms.
- Write `skill` as the skill name in English, as close to the taxonomy name as fits.
- `confidence` is between 0 and 1: 0.9+ for explicit statements with detail, 0.6-0.8 for brief mentions, below 0.5 for weak evidence.
- List each taxonomy skill at most once (choose the strongest evidence).
- Placeholders such as [NAME], [PHONE], [EMAIL] replace removed personal data. Ignore them.

Skill taxonomy (id | English | Arabic | synonyms):
{taxonomy}"""


class ExtractedSkill(BaseModel):
    skill: str = Field(description="Skill name in English")
    taxonomy_id: Optional[int] = Field(description="Matching taxonomy ID, or null")
    evidence: str = Field(description="Verbatim supporting text from the CV")
    confidence: float = Field(description="0 to 1")


class ExtractionResult(BaseModel):
    cv_language: str = Field(description="ar, en or mixed")
    skills: list[ExtractedSkill]


PROMPT_HASH = hashlib.sha256(
    (PROMPT_VERSION + EFFORT + SYSTEM_PROMPT + str(ExtractionResult.model_json_schema())).encode()
).hexdigest()


class ExtractionRefused(Exception):
    pass


def taxonomy_text(skills) -> str:
    lines = []
    for s in skills:
        syn = ", ".join(s.synonyms or [])
        lines.append(f"{s.id} | {s.name_en} | {s.name_ar} | {syn}")
    return "\n".join(lines)


_client: Optional[anthropic.Anthropic] = None


def client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        _client = anthropic.Anthropic(max_retries=4, timeout=300)
    return _client


def extract_skills(anon_text: str, skills) -> tuple[ExtractionResult, str]:
    """Returns (parsed result, model that served the request)."""
    kwargs = {}
    if settings.ANTHROPIC_FALLBACK:
        kwargs = {"betas": ["server-side-fallback-2026-07-01"], "fallbacks": "default"}

    response = client().beta.messages.parse(
        model=settings.ANTHROPIC_MODEL,
        max_tokens=16000,
        output_config={"effort": EFFORT},
        system=[
            {
                "type": "text",
                "text": SYSTEM_PROMPT.format(taxonomy=taxonomy_text(skills)),
                "cache_control": {"type": "ephemeral"},
            }
        ],
        messages=[{"role": "user", "content": f"<cv>\n{anon_text}\n</cv>"}],
        output_format=ExtractionResult,
        **kwargs,
    )

    if response.stop_reason == "refusal":
        raise ExtractionRefused(f"Model declined the request: {response.stop_details}")
    if response.stop_reason == "max_tokens":
        raise RuntimeError("Model output was cut off (max_tokens); CV may be unusually long")
    if response.parsed_output is None:
        raise RuntimeError("Model returned no parsable output")

    log.info(
        "extraction done model=%s in=%s out=%s cache_read=%s",
        response.model,
        response.usage.input_tokens,
        response.usage.output_tokens,
        response.usage.cache_read_input_tokens,
    )
    return response.parsed_output, response.model
