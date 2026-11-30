"""Expert audit module: blind rating. Experts see only their assigned CVs,
only the anonymised text, and never any AI output."""
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from core.models import ExpertAssignment, ExpertRating, Skill

from .common import IsExpert, audit
from .serializers import SkillSerializer


@api_view(["GET"])
@permission_classes([IsExpert])
def assignments(request):
    qs = ExpertAssignment.objects.filter(expert=request.user).select_related("cv__participant").order_by("round", "id")
    return Response([
        {"id": a.id, "code": a.cv.participant.code, "round": a.round, "completed_at": a.completed_at}
        for a in qs
    ])


@api_view(["GET"])
@permission_classes([IsExpert])
def skills(request):
    return Response(SkillSerializer(Skill.objects.all(), many=True).data)


@api_view(["GET"])
@permission_classes([IsExpert])
def assignment_detail(request, pk):
    a = get_object_or_404(ExpertAssignment.objects.select_related("cv__participant"), pk=pk, expert=request.user)
    cv = a.cv
    jobs = list(cv.participant.target_jobs.all())
    mine = {r.job_id: r for r in a.ratings.prefetch_related("skills")}
    data = {
        "id": a.id,
        "code": cv.participant.code,
        "round": a.round,
        "completed_at": a.completed_at,
        "anon_text": cv.anon_text,  # anonymised CV text only; no extractions or scores
        "jobs": [
            {
                "id": j.id,
                "title_en": j.title_en,
                "title_ar": j.title_ar,
                "my_rating": mine[j.id].match_rating if j.id in mine else None,
            }
            for j in jobs
        ],
        "my_skill_ids": sorted({s.id for r in mine.values() for s in r.skills.all()}),
    }
    if a.round == 2:
        # Adjudicator sees the two round-1 expert ratings (still no AI output)
        r1 = ExpertRating.objects.filter(cv=cv, round=1).prefetch_related("skills").order_by("expert_id")
        labels = {}
        data["round1"] = []
        for r in r1:
            labels.setdefault(r.expert_id, f"Expert {len(labels) + 1}")
            data["round1"].append({
                "expert": labels[r.expert_id],
                "job_id": r.job_id,
                "match_rating": r.match_rating,
                "skill_ids": [s.id for s in r.skills.all()],
            })
    audit(request, "expert.view", f"assignment:{a.id}")
    return Response(data)


@api_view(["POST"])
@permission_classes([IsExpert])
def submit(request, pk):
    """Body: {skill_ids: [..], ratings: [{job_id, match_rating}]}"""
    a = get_object_or_404(ExpertAssignment, pk=pk, expert=request.user)
    job_ids = set(a.cv.participant.target_jobs.values_list("id", flat=True))
    ratings = request.data.get("ratings") or []
    skill_ids = request.data.get("skill_ids") or []
    if {r.get("job_id") for r in ratings} != job_ids:
        return Response({"detail": "Rate every target job"}, status=400)
    if any(not isinstance(r.get("match_rating"), int) or not 1 <= r["match_rating"] <= 5 for r in ratings):
        return Response({"detail": "Ratings must be whole numbers from 1 to 5"}, status=400)
    picked = list(Skill.objects.filter(pk__in=skill_ids))

    with transaction.atomic():
        a.ratings.all().delete()
        for r in ratings:
            er = ExpertRating.objects.create(
                assignment=a, expert=request.user, cv=a.cv, job_id=r["job_id"],
                match_rating=r["match_rating"], round=a.round,
            )
            er.skills.set(picked)
        a.completed_at = timezone.now()
        a.save(update_fields=["completed_at"])
    audit(request, "expert.submit", f"assignment:{a.id}", skills=len(picked))
    return Response({"ok": True})
