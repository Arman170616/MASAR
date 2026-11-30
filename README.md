# Masar · مسار

Research platform for the Masar study: participants upload a CV, get a skills-gap report for one or two target jobs, and experts rate the same CVs blind so the AI can be evaluated.

| Part | Stack |
|---|---|
| Frontend | Next.js 16 (App Router, TypeScript, Tailwind), Arabic/English with RTL |
| Backend | Django 5.2 + Django REST Framework, token auth |
| Database | SQLite (`backend/db.sqlite3`) |
| AI | Claude API (`claude-opus-5-5`) with structured JSON output |
| Pipeline | Background worker threads (no Redis needed) |
| PDF report | WeasyPrint + Noto Naskh Arabic |

## Quick start (local)

Needs Python 3.12+, Node 20+, and on macOS: `brew install pango tesseract`.

```bash
# 1. Backend  (terminal 1)
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then fill DJANGO_SECRET_KEY, FILE_ENCRYPTION_KEY, ANTHROPIC_API_KEY
python manage.py migrate
python manage.py seed_study     # DRAFT taxonomy (151 skills) + 30 job profiles
python manage.py create_staff admin --role admin
python manage.py runserver 127.0.0.1:8000

# 2. Frontend (terminal 2)
cd frontend
npm install
npm run dev                     # http://localhost:3000
```

Generate the two keys for `.env`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"                               # DJANGO_SECRET_KEY
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"  # FILE_ENCRYPTION_KEY
```

Arabic OCR for scanned CVs: `brew install tesseract-lang` (otherwise OCR falls back to English only).

## Who uses what

| Role | Sign-in | Pages |
|---|---|---|
| Participant | `/` with a one-time invite code (no public sign-up) | `/p`: consent → choose 1–2 jobs → upload CV → report + PDF |
| Admin / researcher | `/staff` with username + password | `/admin`: dashboard, freeze, exports, participants, CVs & batches, job profiles, taxonomy, unmatched skills, experts, audit log |
| Expert | `/staff` | `/expert`: assigned CVs only, anonymised text only, no AI output |

## The pipeline (one background job per CV)

`backend/core/pipeline/`

1. **Upload**: PDF or DOCX, real file type checked, max 10 MB, stored encrypted (Fernet) in `media/private/`.
2. **Extract text** (`text_extract.py`): PDFium for PDFs, python-docx for Word, Tesseract (ara+eng) for scanned pages.
   *pdfplumber was replaced by PDFium because it returns Arabic in reversed visual order.*
3. **Anonymise** (`anonymise.py`): emails, URLs, phones (+968 and international), civil-ID/long numbers, date of birth, addresses, names (label lines, CV header line, Omani name list, Al-/bin patterns). Runs **before** any AI call; only counts per category are logged, never values. The raw text is never stored.
4. **Extract skills** (`llm.py`): Claude with a fixed prompt and JSON-schema output (skill, taxonomy ID, verbatim evidence, confidence). The taxonomy sits in a cached system prompt. The serving model and a prompt hash are saved per CV.
5. **Normalise** (`normalise.py`): model's taxonomy ID → exact name → synonym → fuzzy match (≥ 0.85). Unmatched skills go to the admin review list.
6. **Match** (`matching.py`): `Score_j = 100 × Σ(w_s·f_s) / Σ w_s`.
7. **Gap report**: missing skills sorted by weight, top 3 as priorities.
8. **Outputs**: participant report (web + PDF, Arabic/English) and research CSV export.

## Differences from the kick-off plan (and why)

| Plan | Built | Why |
|---|---|---|
| PostgreSQL | SQLite | Requested stack. Models are DB-agnostic; switch `DATABASES` for production if needed. |
| Celery + Redis | Thread pool (3 workers) in the Django process | No extra services for SQLite. Jobs left queued after a restart can be re-run from *CVs & batch runs*. |
| Temperature 0 | Fixed prompt + model ID + fixed effort level | Current Claude models do not accept `temperature`. Results can still vary slightly between runs, so process each study CV **once** and keep that result. |
| Embedding similarity ≥ 0.85 | Fuzzy string similarity ≥ 0.85 (RapidFuzz), after Claude maps to taxonomy IDs directly | The Claude API has no embeddings endpoint. |
| pdfplumber | PDFium (pypdfium2) | Arabic text order (see step 2). |

**Refusal fallback:** `ANTHROPIC_FALLBACK=1` lets the API retry on another model if Claude declines a request. Set it to `0` before the study freeze, so every CV is processed by the same model (the dashboard shows the current setting).

## Management commands (`cd backend`)

| Command | Purpose |
|---|---|
| `seed_study` | Load the DRAFT taxonomy and job profiles (idempotent) |
| `create_staff <user> --role admin\|expert` | Create a researcher or expert account |
| `test_anonymiser <folder> [--names-file f]` | Go-live check: no email/phone/ID/known name left in sample CVs |
| `accuracy_report` | AI vs expert skill F1 (target ≥ 0.70) |
| `backup_data [--out dir]` | Encrypted backup of DB + CV files (run daily from cron) |
| `restore_backup <file> --confirm RESTORE` | Restore a backup |
| `delete_study_data --confirm DELETE` | End-of-study deletion of all participant data and CV files |

## Go-live checklist status

| Item | Status |
|---|---|
| Internal accuracy check (20 CVs, F1 ≥ 0.70) | Tooling ready: `accuracy_report`. Needs 20 rated test CVs. |
| Anonymiser test (50 CVs) | Tooling ready: `test_anonymiser`. Needs the 50 sample CVs. |
| Arabic/RTL review of every screen and the PDF | Participant + expert screens and PDF are bilingual. Admin screens are English (researcher-facing). Needs native review of the Arabic copy. |
| HTTPS, rate limits, upload checks | Rate limits (login 10/min) and file-type checks done. HTTPS settings switch on with `DJANGO_DEBUG=0`; terminate TLS in Nginx. |
| Admin 2FA | **Not built yet.** Add before go-live (e.g. `django-otp`). |
| Backup and restore tested once | Commands built and tested on dev data. Repeat on the production server. |
| Data-deletion script | Done: `delete_study_data`. |
| Freeze prompt, model, taxonomy, job profiles | Dashboard → *Freeze study*. Also tag the repo in Git. |
| Taxonomy ~300 skills, 30 sourced jobs | 151 DRAFT skills and 30 DRAFT job profiles loaded. Team must review, extend, and add real sources. |

## API overview

All under `/api/` (token auth: `Authorization: Token <key>`).

- `auth/participant-login/`, `auth/staff-login/`, `auth/logout/`, `auth/me/`
- Participant: `p/me/`, `p/consent/`, `p/jobs/`, `p/target-jobs/`, `p/cv/`, `p/report/`, `p/report.pdf?lang=ar|en`
- Expert: `expert/assignments/`, `expert/assignments/<id>/`, `expert/assignments/<id>/submit/`, `expert/skills/`
- Admin: `admin/stats/`, `admin/study/`, `admin/disagreements/`, `admin/export/<participants|extractions|matches|ratings>.csv`, and REST resources `admin/{skills,jobs,participants,cvs,batches,unmatched,experts,assignments,audit}/`
