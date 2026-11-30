from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import CV, AuditLog, Participant, User
from core.pipeline.storage import delete_file


class Command(BaseCommand):
    help = ("End of study: delete every CV file, all participant data and results, and expert accounts. "
            "Export the research CSVs first. Requires --confirm DELETE.")

    def add_arguments(self, parser):
        parser.add_argument("--confirm", default="")
        parser.add_argument("--keep-experts", action="store_true")

    def handle(self, confirm, keep_experts=False, **opts):
        if confirm != "DELETE":
            self.stdout.write(self.style.WARNING("Nothing deleted. Re-run with --confirm DELETE"))
            return
        with transaction.atomic():
            files = list(CV.objects.values_list("file_path", flat=True))
            n_p = Participant.objects.count()
            User.objects.filter(role=User.Role.PARTICIPANT).delete()  # cascades to CVs, matches, ratings
            if not keep_experts:
                User.objects.filter(role=User.Role.EXPERT).delete()
            AuditLog.objects.create(username="system", action="study.data_deleted", details={"participants": n_p})
        for f in files:
            delete_file(f)
        self.stdout.write(self.style.SUCCESS(f"Deleted {n_p} participants and {len(files)} CV files"))
