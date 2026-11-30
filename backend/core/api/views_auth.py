from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle

from core.models import Participant, User

from .common import audit


class LoginThrottle(SimpleRateThrottle):
    """Limits sign-in attempts per IP (rate set in settings: 'login')."""

    scope = "login"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def _token_response(user):
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "role": user.role, "username": user.username})


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def participant_login(request):
    code = str(request.data.get("code", "")).strip().upper()
    participant = Participant.objects.select_related("user").filter(code=code).first()
    if not participant or not participant.user.is_active:
        return Response({"detail": "Invalid invite code"}, status=status.HTTP_401_UNAUTHORIZED)
    return _token_response(participant.user)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def staff_login(request):
    user = authenticate(username=request.data.get("username", ""), password=request.data.get("password", ""))
    if not user or user.role not in (User.Role.ADMIN, User.Role.EXPERT):
        return Response({"detail": "Invalid username or password"}, status=status.HTTP_401_UNAUTHORIZED)
    request.user = user
    audit(request, "auth.login", f"user:{user.pk}")
    return _token_response(user)


@api_view(["POST"])
def logout(request):
    Token.objects.filter(user=request.user).delete()
    return Response({"ok": True})


@api_view(["GET"])
def me(request):
    return Response({"username": request.user.username, "role": request.user.role})
