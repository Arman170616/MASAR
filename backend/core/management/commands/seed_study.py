from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import JobProfile, JobSkill, Skill
from core.seed_data import DRAFT_SOURCE, JOBS, SKILLS


class Command(BaseCommand):
    help = "Load the DRAFT skill taxonomy and job profiles (idempotent)."

    @transaction.atomic
    def handle(self, *args, **opts):
        for en, ar, syn, cat in SKILLS:
            Skill.objects.update_or_create(name_en=en, defaults={"name_ar": ar, "synonyms": syn, "category": cat})
        by_name = {s.name_en: s for s in Skill.objects.all()}
        for title_en, title_ar, sector, skills in JOBS:
            job, _ = JobProfile.objects.update_or_create(
                title_en=title_en, defaults={"title_ar": title_ar, "sector": sector, "source": DRAFT_SOURCE}
            )
            for name, weight in skills:
                JobSkill.objects.update_or_create(job=job, skill=by_name[name], defaults={"weight": weight})
        self.stdout.write(self.style.SUCCESS(
            f"Loaded {Skill.objects.count()} skills and {JobProfile.objects.count()} job profiles (DRAFT)"))
