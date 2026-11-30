import zipfile
import io

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from core.models import CV, JobProfile
from core.pipeline.report import render_pdf
from core.pipeline.runner import enqueue_cv
from core.pipeline.storage import save_encrypted

from .common import IsParticipant
from .serializers import JobPublicSerializer, MatchSerializer

MAX_BYTES = 10 * 1024 * 1024


def _state(p):
    cv = p.cvs.first()
    return {
        "code": p.code,
        "group": p.group,
        "consent_at": p.consent_at,
        "preferred_language": p.preferred_language,
        "target_jobs": JobPublicSerializer(p.target_jobs.all(), many=True).data,
        "cv": {"id": cv.id, "status": cv.status, "step": cv.current_step, "uploaded_at": cv.uploaded_at} if cv else None,
        "report_released": p.report_released,
        "report_release_at": p.report_release_at,
    }


@api_view(["GET", "PATCH"])
@permission_classes([IsParticipant])
def me(request):
    p = request.user.participant
    if request.method == "PATCH" and request.data.get("preferred_language") in ("ar", "en"):
        p.preferred_language = request.data["preferred_language"]
        p.save(update_fields=["preferred_language"])
    return Response(_state(p))


@api_view(["POST"])
@permission_classes([IsParticipant])
def consent(request):
    if request.data.get("agree") is not True:
        return Response({"detail": "Consent is required to take part"}, status=400)
    p = request.user.participant
    if not p.consent_at:
        p.consent_at = timezone.now()
    for f in ("gender", "field", "qualification"):
        if f in request.data:
            setattr(p, f, str(request.data[f])[:100])
    p.save()
    return Response(_state(p))


@api_view(["GET"])
@permission_classes([IsParticipant])
def jobs(request):
    return Response(JobPublicSerializer(JobProfile.objects.all(), many=True).data)


@api_view(["POST"])
@permission_classes([IsParticipant])
def target_jobs(request):
    p = request.user.participant
    if not p.consent_at:
        return Response({"detail": "Please give consent first"}, status=400)
    ids = request.data.get("job_ids") or []
    if not isinstance(ids, list) or not 1 <= len(ids) <= 2:
        return Response({"detail": "Choose one or two target jobs"}, status=400)
    selected = list(JobProfile.objects.filter(pk__in=ids))
    if len(selected) != len(set(ids)):
        return Response({"detail": "Unknown job"}, status=400)
    p.target_jobs.set(selected)
    return Response(_state(p))


def _detect_type(name: str, data: bytes) -> str | None:
    """Check the real file type, not only the extension."""
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext == "pdf" and data[:5] == b"%PDF-":
        return "pdf"
    if ext == "docx" and data[:2] == b"PK":
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                if "word/document.xml" in z.namelist():
                    return "docx"
        except zipfile.BadZipFile:
            return None
    return None


@api_view(["POST"])
@permission_classes([IsParticipant])
@parser_classes([MultiPartParser])
def upload_cv(request):
    p = request.user.participant
    if not p.consent_at:
        return Response({"detail": "Please give consent first"}, status=400)
    if not p.target_jobs.exists():
        return Response({"detail": "Please choose your target jobs first"}, status=400)
    f = request.FILES.get("file")
    if not f:
        return Response({"detail": "No file uploaded"}, status=400)
    if f.size > MAX_BYTES:
        return Response({"detail": "File is larger than 10 MB"}, status=400)
    data = f.read()
    ext = _detect_type(f.name, data)
    if not ext:
        return Response({"detail": "Only PDF or Word (.docx) files are accepted"}, status=400)

    cv = CV.objects.create(participant=p, original_ext=ext, file_path=save_encrypted(data, ext))
    enqueue_cv(cv.id)
    return Response(_state(p), status=status.HTTP_201_CREATED)


def _released_cv(p):
    cv = p.cvs.first()
    if not cv or cv.status != CV.Status.DONE:
        return None, {"available": False, "reason": "processing" if cv else "no_cv"}
    if not p.report_released:
        return None, {"available": False, "reason": "locked", "release_at": p.report_release_at}
    return cv, None


@api_view(["GET"])
@permission_classes([IsParticipant])
def report(request):
    p = request.user.participant
    cv, locked = _released_cv(p)
    if locked:
        if locked.get("reason") == "processing" and p.cvs.first().status == CV.Status.ERROR:
            locked["reason"] = "error"
        return Response(locked)
    return Response(
        {"available": True, "code": p.code, "matches": MatchSerializer(cv.matches.order_by("-score"), many=True).data}
    )


@api_view(["GET"])
@permission_classes([IsParticipant])
def report_pdf(request):
    p = request.user.participant
    cv, locked = _released_cv(p)
    if locked:
        return Response(locked, status=403)
    lang = request.query_params.get("lang", p.preferred_language)
    pdf = render_pdf(cv, lang)
    resp = HttpResponse(pdf, content_type="application/pdf")
    resp["Content-Disposition"] = f'attachment; filename="masar-report-{p.code}.pdf"'
    return resp
