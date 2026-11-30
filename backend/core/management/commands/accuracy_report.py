from django.core.management.base import BaseCommand

from core.models import CV, ExpertRating


class Command(BaseCommand):
    help = ("Internal accuracy check: skill-level precision/recall/F1 of the AI extraction against expert "
            "ratings (adjudicated round 2 when present, else the union-agreed round-1 skills). Target F1 >= 0.70.")

    def handle(self, *args, **opts):
        tp = fp = fn = n = 0
        for cv in CV.objects.filter(status=CV.Status.DONE):
            ratings = list(ExpertRating.objects.filter(cv=cv).prefetch_related("skills"))
            if not ratings:
                continue
            r2 = [r for r in ratings if r.round == 2]
            if r2:
                gold = {s.id for r in r2 for s in r.skills.all()}
            else:
                per_expert = {}
                for r in ratings:
                    per_expert.setdefault(r.expert_id, set()).update(s.id for s in r.skills.all())
                if len(per_expert) < 2:
                    gold = next(iter(per_expert.values()))
                else:
                    gold = set.intersection(*per_expert.values())  # skills all experts agreed on
            ai = set(cv.extractions.exclude(skill=None).values_list("skill_id", flat=True))
            tp += len(ai & gold)
            fp += len(ai - gold)
            fn += len(gold - ai)
            n += 1
        if not n:
            self.stdout.write("No CVs with expert ratings yet.")
            return
        p = tp / (tp + fp) if tp + fp else 0
        r = tp / (tp + fn) if tp + fn else 0
        f1 = 2 * p * r / (p + r) if p + r else 0
        style = self.style.SUCCESS if f1 >= 0.70 else self.style.WARNING
        self.stdout.write(style(f"CVs={n}  precision={p:.2f}  recall={r:.2f}  F1={f1:.2f}  (target >= 0.70)"))
