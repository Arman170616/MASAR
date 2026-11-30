#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys


def _macos_library_path():
    """WeasyPrint (PDF reports) needs Homebrew's Pango/GLib. macOS only reads
    DYLD_FALLBACK_LIBRARY_PATH at process start, so set it and re-exec once."""
    brew_lib = "/opt/homebrew/lib" if os.path.isdir("/opt/homebrew/lib") else "/usr/local/lib"
    if sys.platform == "darwin" and brew_lib not in os.environ.get("DYLD_FALLBACK_LIBRARY_PATH", ""):
        os.environ["DYLD_FALLBACK_LIBRARY_PATH"] = ":".join(
            p for p in (brew_lib, os.environ.get("DYLD_FALLBACK_LIBRARY_PATH")) if p
        )
        os.execv(sys.executable, [sys.executable] + sys.argv)


def main():
    _macos_library_path()
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "masar.settings")
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Activate the virtual environment: source .venv/bin/activate"
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
