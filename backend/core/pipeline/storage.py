"""Encrypted-at-rest storage for uploaded CV files (Fernet / AES-128-CBC + HMAC)."""
import uuid
from pathlib import Path

from cryptography.fernet import Fernet
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


def _fernet() -> Fernet:
    key = settings.FILE_ENCRYPTION_KEY
    if not key:
        raise ImproperlyConfigured("FILE_ENCRYPTION_KEY is not set in backend/.env")
    return Fernet(key.encode())


def save_encrypted(data: bytes, ext: str) -> str:
    root = Path(settings.PRIVATE_MEDIA_ROOT)
    root.mkdir(parents=True, exist_ok=True)
    rel = f"{uuid.uuid4().hex}.{ext}.enc"
    (root / rel).write_bytes(_fernet().encrypt(data))
    return rel


def read_decrypted(rel_path: str) -> bytes:
    return _fernet().decrypt((Path(settings.PRIVATE_MEDIA_ROOT) / rel_path).read_bytes())


def delete_file(rel_path: str) -> None:
    p = Path(settings.PRIVATE_MEDIA_ROOT) / rel_path
    if p.exists():
        p.unlink()
