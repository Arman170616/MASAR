import io
import sqlite3
import tarfile
import tempfile
from pathlib import Path

from cryptography.fernet import Fernet
from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone


class Command(BaseCommand):
    help = "Encrypted backup of the SQLite database and the (already encrypted) CV files. Run daily from cron."

    def add_arguments(self, parser):
        parser.add_argument("--out", default=str(settings.BASE_DIR / "backups"))
        parser.add_argument("--keep", type=int, default=14, help="Number of backups to keep")

    def handle(self, out, keep, **opts):
        out_dir = Path(out)
        out_dir.mkdir(parents=True, exist_ok=True)
        buf = io.BytesIO()
        with tempfile.TemporaryDirectory() as tmp:
            snap = Path(tmp) / "db.sqlite3"
            src = sqlite3.connect(settings.DATABASES["default"]["NAME"])
            dst = sqlite3.connect(snap)
            src.backup(dst)  # consistent online copy
            src.close()
            dst.close()
            with tarfile.open(fileobj=buf, mode="w:gz") as tar:
                tar.add(snap, arcname="db.sqlite3")
                if Path(settings.PRIVATE_MEDIA_ROOT).exists():
                    tar.add(settings.PRIVATE_MEDIA_ROOT, arcname="private")
        name = out_dir / f"masar-{timezone.localtime():%Y%m%d-%H%M%S}.tar.gz.enc"
        name.write_bytes(Fernet(settings.FILE_ENCRYPTION_KEY.encode()).encrypt(buf.getvalue()))
        for old in sorted(out_dir.glob("masar-*.tar.gz.enc"))[:-keep]:
            old.unlink()
        self.stdout.write(self.style.SUCCESS(f"Backup written: {name}"))
