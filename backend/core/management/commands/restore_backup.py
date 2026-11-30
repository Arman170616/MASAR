import io
import shutil
import tarfile
from pathlib import Path

from cryptography.fernet import Fernet
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Restore a backup made by backup_data. Stop the server first. Requires --confirm RESTORE."

    def add_arguments(self, parser):
        parser.add_argument("file")
        parser.add_argument("--confirm", default="")

    def handle(self, file, confirm, **opts):
        if confirm != "RESTORE":
            raise CommandError("This overwrites the database and CV files. Re-run with --confirm RESTORE")
        data = Fernet(settings.FILE_ENCRYPTION_KEY.encode()).decrypt(Path(file).read_bytes())
        db = Path(settings.DATABASES["default"]["NAME"])
        media = Path(settings.PRIVATE_MEDIA_ROOT)
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
            tmp = db.parent / ".restore_tmp"
            shutil.rmtree(tmp, ignore_errors=True)
            tar.extractall(tmp, filter="data")
        shutil.copy2(tmp / "db.sqlite3", db)
        if (tmp / "private").exists():
            shutil.rmtree(media, ignore_errors=True)
            shutil.copytree(tmp / "private", media)
        shutil.rmtree(tmp, ignore_errors=True)
        self.stdout.write(self.style.SUCCESS(f"Restored {file}"))
