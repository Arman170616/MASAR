"""Step 2: text extraction. PDFium for PDFs, python-docx for Word,
Tesseract OCR (Arabic + English) as the fallback for scanned PDFs.

Why PDFium and not pdfplumber: pdfplumber/pdfminer return Arabic in visual
(reversed) order, which breaks Arabic name redaction and makes the CV
unreadable for expert raters. PDFium returns Arabic in logical order.
"""
import io
import logging
import re
import unicodedata

import docx
import pypdfium2 as pdfium
import pytesseract
from django.conf import settings

log = logging.getLogger(__name__)

MIN_CHARS_PER_PAGE = 40  # below this a PDF page is treated as scanned
ARABIC_RE = re.compile(r"[؀-ۿ]")
LATIN_RE = re.compile(r"[A-Za-z]")


def _ocr_langs() -> str:
    wanted = settings.OCR_LANGS.split("+")
    try:
        available = set(pytesseract.get_languages(config=""))
    except Exception:  # tesseract missing
        return "eng"
    langs = [lang for lang in wanted if lang in available] or ["eng"]
    if "ara" in wanted and "ara" not in available:
        log.warning("Tesseract Arabic data (ara) not installed; OCR runs in English only")
    return "+".join(langs)


def extract_pdf(data: bytes) -> tuple[str, bool]:
    pages, used_ocr = [], False
    pdf = pdfium.PdfDocument(data)
    try:
        for page in pdf:
            text = page.get_textpage().get_text_bounded() or ""
            if len(text.strip()) < MIN_CHARS_PER_PAGE:
                image = page.render(scale=300 / 72).to_pil()
                text = pytesseract.image_to_string(image, lang=_ocr_langs())
                used_ocr = True
            pages.append(text)
    finally:
        pdf.close()
    return "\n\n".join(pages), used_ocr


def extract_docx(data: bytes) -> str:
    document = docx.Document(io.BytesIO(data))
    parts = [p.text for p in document.paragraphs]
    for table in document.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text for cell in row.cells))
    return "\n".join(parts)


def clean(text: str) -> str:
    # NFKC maps Arabic presentation forms (U+FB50-U+FEFF) back to normal letters
    text = unicodedata.normalize("NFKC", text).replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t\u00a0]+", " ", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def extract_text(data: bytes, ext: str) -> tuple[str, bool]:
    if ext == "pdf":
        text, ocr = extract_pdf(data)
    elif ext == "docx":
        text, ocr = extract_docx(data), False
    else:
        raise ValueError(f"Unsupported file type: {ext}")
    return clean(text), ocr


def detect_language(text: str) -> str:
    ar, en = len(ARABIC_RE.findall(text)), len(LATIN_RE.findall(text))
    if ar + en == 0:
        return "unknown"
    ratio = ar / (ar + en)
    if ratio > 0.7:
        return "ar"
    if ratio < 0.3:
        return "en"
    return "mixed"
