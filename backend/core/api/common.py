from rest_framework import permissions
from rest_framework.exceptions import APIException

from core.models import AuditLog, StudyConfig, User


class IsRole(permissions.BasePermission):
    role = None

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == self.role)


class IsAdmin(IsRole):
    role = User.Role.ADMIN


class IsExpert(IsRole):
    role = User.Role.EXPERT


class IsParticipant(IsRole):
    role = User.Role.PARTICIPANT


class StudyFrozen(APIException):
    status_code = 423
    default_detail = "The study is frozen: taxonomy and job profiles cannot be changed."
    default_code = "study_frozen"


def ensure_not_frozen():
    if StudyConfig.get().frozen:
        raise StudyFrozen()


def audit(request, action: str, target: str = "", **details):
    user = request.user if request.user and request.user.is_authenticated else None
    AuditLog.objects.create(
        user=user,
        username=user.username if user else "",
        action=action,
        target=str(target)[:300],
        details=details,
    )


class AuditedModelViewSetMixin:
    """Logs every create/update/delete done through an admin ViewSet."""

    audit_name = "object"
    frozen_guard = False

    def perform_create(self, serializer):
        if self.frozen_guard:
            ensure_not_frozen()
        obj = serializer.save()
        audit(self.request, f"{self.audit_name}.create", f"{self.audit_name}:{obj.pk}", data=data_summary(self.request))
        return obj

    def perform_update(self, serializer):
        if self.frozen_guard:
            ensure_not_frozen()
        obj = serializer.save()
        audit(self.request, f"{self.audit_name}.update", f"{self.audit_name}:{obj.pk}", data=data_summary(self.request))
        return obj

    def perform_destroy(self, instance):
        if self.frozen_guard:
            ensure_not_frozen()
        pk = instance.pk
        instance.delete()
        audit(self.request, f"{self.audit_name}.delete", f"{self.audit_name}:{pk}")


def data_summary(request) -> dict:
    """Submitted fields for the audit log, without passwords or files."""
    try:
        data = dict(request.data)
    except Exception:  # noqa: BLE001
        return {}
    return {k: v for k, v in data.items() if k not in {"password", "file"}}
