import getpass

from django.core.management.base import BaseCommand, CommandError

from core.models import User


class Command(BaseCommand):
    help = "Create an admin (researcher) or expert account: create_staff <username> --role admin|expert"

    def add_arguments(self, parser):
        parser.add_argument("username")
        parser.add_argument("--role", choices=["admin", "expert"], default="admin")
        parser.add_argument("--password", help="Prompted if omitted")

    def handle(self, username, role, password=None, **opts):
        if User.objects.filter(username=username).exists():
            raise CommandError("User already exists")
        password = password or getpass.getpass("Password: ")
        if len(password) < 10:
            raise CommandError("Use at least 10 characters")
        User.objects.create_user(username=username, password=password, role=role, is_staff=(role == "admin"))
        self.stdout.write(self.style.SUCCESS(f"Created {role} '{username}'"))
