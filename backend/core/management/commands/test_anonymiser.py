from pathlib import Path

from django.core.management.base import BaseCommand

from core.pipeline.anonymise import anonymise, find_leaks
from core.pipeline.text_extract import extract_text


class Command(BaseCommand):
    help = ("Go-live check: run the anonymiser over a folder of sample CVs (PDF/DOCX) and report any "
            "email, phone or ID number left. Optionally pass --names-file with one known name per line.")

    def add_arguments(self, parser):
        parser.add_argument("folder")
        parser.add_argument("--names-file", help="Known names in the sample CVs, one per line (kept offline)")
        parser.add_argument("--show", action="store_true", help="Print the anonymised text of failing CVs")

    def handle(self, folder, names_file=None, show=False, **opts):
        names = [n.strip() for n in Path(names_file).read_text().splitlines() if n.strip()] if names_file else []
        files = sorted(p for p in Path(folder).iterdir() if p.suffix.lower() in (".pdf", ".docx"))
        failures = 0
        for f in files:
            text, _ = extract_text(f.read_bytes(), f.suffix.lower().lstrip("."))
            anon, log = anonymise(text)
            leaks = find_leaks(anon) + [f"name:{n}" for n in names if n.lower() in anon.lower()]
            status = "LEAK " + ", ".join(leaks) if leaks else "ok"
            failures += bool(leaks)
            self.stdout.write(f"{f.name}: {status}   removed={log}")
            if leaks and show:
                self.stdout.write(anon[:3000])
        style = self.style.SUCCESS if failures == 0 else self.style.ERROR
        self.stdout.write(style(f"{len(files) - failures}/{len(files)} CVs clean"))
