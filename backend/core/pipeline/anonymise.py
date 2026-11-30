"""Step 3: anonymiser. Runs BEFORE any text reaches the AI model.

Removes emails, URLs, phone numbers (+968 and international), civil-ID and
other long ID numbers, dates of birth, postal addresses and names (label
lines, CV header line, and a name list). The log records counts per category,
never the removed values.
"""
import re
from collections import Counter

ARABIC_INDIC = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
URL = re.compile(r"(?:https?://|www\.)\S+|\b(?:linkedin|github|facebook|twitter|instagram)\.com/\S*", re.I)
# +968 9123 4567 / 00968-91234567 / (968) 9123 4567 / other international numbers
PHONE_INTL = re.compile(r"(?:\+|00)\s?\(?\d{1,3}\)?[\s\-.]?\d(?:[\s\-.]?\d){6,11}")
# Omani local numbers: 8 digits starting 2, 7 or 9 (e.g. 9123 4567, 2412-3456)
PHONE_OM = re.compile(r"(?<!\d)[279]\d{3}[\s\-.]?\d{4}(?!\d)")
# Civil ID / passport / any other standalone long number (7–15 digits)
LONG_ID = re.compile(r"(?<![\d.])\d{7,15}(?![\d.])")
ID_LABEL = re.compile(
    r"(civil\s*(?:id|no\.?|number)|id\s*(?:no\.?|number)|passport\s*(?:no\.?|number)?|national\s*id|"
    r"الرقم\s*المدني|رقم\s*البطاقة|البطاقة\s*الشخصية|رقم\s*الجواز|جواز\s*السفر)\s*[:#\-]?\s*[A-Z]?\d[\d\s\-]{4,}\d",
    re.I,
)
DOB = re.compile(
    r"((?<![A-Za-z])(?:date\s*of\s*birth|d\.?o\.?b\b\.?|birth\s*date|تاريخ\s*الميلاد|تاريخ\s*الولادة)\s*[:\-]?\s*)[^\n]{4,30}",
    re.I,
)
ADDRESS = re.compile(
    r"(?:p\.?\s?o\.?\s*box|ص\.?\s?ب\.?)\s*[:\-]?\s*\d+[^\n]{0,40}|\b(?:postal\s*code|p\.?c\.?)\s*[:\-]?\s*\d{3}\b|الرمز\s*البريدي\s*[:\-]?\s*\d{3}",
    re.I,
)
# A profile handle that wrapped onto the line after a removed URL, e.g. "[URL]\narman-170616"
URL_TAIL = re.compile(r"(\[URL\])[ \t]*\n[ \t]*[\w.\-/]*[\d\-_/][\w.\-/]*[ \t]*(?=\n|$)")
# Sensitive personal attributes (not needed for skills, and can identify or bias):
# nationality, marital status, religion, gender, residency/visa, place of birth, age, parent's name.
PERSONAL_ATTR = re.compile(
    r"^([ \t•\-]*(?:nationality|citizenship|marital\s*status|religion|gender|sex|residency(?:\s*status)?|"
    r"visa(?:\s*status)?|place\s*of\s*birth|age|father'?s\s*name|mother'?s\s*name|"
    r"الجنسية|الحالة\s*الاجتماعية|الديانة|الدين|الجنس|الإقامة|الاقامة|نوع\s*الإقامة|مكان\s*الميلاد|العمر|اسم\s*الأب|اسم\s*الام|اسم\s*الأم)"
    r"\s*[:\-]\s*)[^\n]+(\n[ \t]*\([^\n]*\))?",
    re.I | re.M,
)
NAME_LABEL = re.compile(r"((?:full\s*name|name|الاسم(?:\s*الكامل)?)\s*[:\-]\s*)[^\n،,|]+", re.I)
# Arabic family-name patterns in Latin script: Al Balushi, Al-Hinai, bin Said, bint Salim
FAMILY_LATIN = re.compile(r"\b(?:Al|El|Bin|Bint|Ibn|Ben|Abu)[\s\-][A-Z][a-z]+\b")

HEADER_STOPWORDS = {
    "curriculum", "vitae", "resume", "résumé", "cv", "profile", "summary", "contact", "objective",
    "personal", "information", "details", "education", "experience", "skills",
    "السيرة", "الذاتية", "سيرة", "ذاتية", "الملف", "الشخصي", "معلومات", "الهدف", "المهارات", "الخبرات", "التعليم",
}

# Common Omani / Gulf given names and family names (Latin + Arabic script).
# Extend this list from the study's participant pool (never store it in the DB).
NAMES_LATIN = {
    "Mohammed", "Muhammad", "Mohamed", "Ahmed", "Ahmad", "Ali", "Said", "Saeed", "Salim", "Salem", "Sultan",
    "Khalid", "Khalfan", "Hamad", "Hamed", "Hamood", "Humaid", "Nasser", "Nasir", "Rashid", "Rashed", "Saif",
    "Sulaiman", "Suleiman", "Yousuf", "Yusuf", "Ibrahim", "Ismail", "Abdullah", "Abdulla", "Abdulrahman",
    "Abdulaziz", "Abdulmalik", "Hilal", "Hamdan", "Mahmood", "Mahmoud", "Majid", "Mubarak", "Musallam",
    "Faisal", "Fahad", "Talal", "Tariq", "Omar", "Umar", "Othman", "Hassan", "Hussain", "Hussein", "Zahran",
    "Badr", "Badar", "Juma", "Jumaa", "Marwan", "Mazin", "Mazen", "Muadh", "Moosa", "Musa", "Qais", "Waleed",
    "Yaqoob", "Yahya", "Zaid", "Zayed", "Haitham", "Hatim", "Anwar", "Azzan", "Bader",
    "Fatma", "Fatima", "Maryam", "Mariam", "Aisha", "Aysha", "Khadija", "Zainab", "Zeinab", "Shamsa", "Muna",
    "Mona", "Noor", "Nour", "Huda", "Hind", "Asma", "Amal", "Amna", "Aziza", "Badriya", "Buthaina", "Hajar",
    "Hanan", "Iman", "Eman", "Jamila", "Laila", "Layla", "Maha", "Manal", "Nadia", "Najla", "Rahma", "Rawan",
    "Reem", "Rim", "Safiya", "Salma", "Samira", "Sara", "Sarah", "Shaikha", "Thuraya", "Wafa", "Zahra",
    "Balushi", "Hinai", "Harthy", "Harthi", "Busaidi", "Rawahi", "Saadi", "Kindi", "Riyami", "Siyabi",
    "Maskari", "Mamari", "Lamki", "Ghafri", "Habsi", "Hashmi", "Jabri", "Kharusi", "Mahrouqi", "Mukhaini",
    "Nabhani", "Rashdi", "Shukaili", "Toobi", "Wahaibi", "Yahyai", "Zadjali", "Abri", "Amri", "Aufi", "Battashi",
    "Farsi", "Ghailani", "Hajri", "Hosni", "Kalbani", "Khanjari", "Mandhari", "Nadabi", "Owaisi", "Qasmi",
    "Ruqaishi", "Shibli", "Shuaili", "Subhi", "Tamimi", "Ismaili", "Bahri", "Hadhrami", "Hatmi", "Jahwari",
}
NAMES_ARABIC = {
    "محمد", "أحمد", "احمد", "علي", "سعيد", "سالم", "سلطان", "خالد", "خلفان", "حمد", "حامد", "حمود", "حميد",
    "ناصر", "راشد", "سيف", "سليمان", "يوسف", "إبراهيم", "ابراهيم", "إسماعيل", "عبدالله", "عبد الله",
    "عبدالرحمن", "عبدالعزيز", "هلال", "حمدان", "محمود", "ماجد", "مبارك", "مسلم", "فيصل", "فهد", "طلال",
    "طارق", "عمر", "عثمان", "حسن", "حسين", "زهران", "بدر", "جمعة", "مروان", "مازن", "معاذ", "موسى", "قيس",
    "وليد", "يعقوب", "يحيى", "زايد", "هيثم", "أنور", "عزان", "فاطمة", "مريم", "عائشة", "خديجة", "زينب",
    "شمسة", "منى", "نور", "هدى", "هند", "أسماء", "أمل", "آمنة", "عزيزة", "بدرية", "بثينة", "هاجر", "حنان",
    "إيمان", "جميلة", "ليلى", "مها", "منال", "نادية", "نجلاء", "رحمة", "روان", "ريم", "صفية", "سلمى", "سميرة",
    "سارة", "شيخة", "ثريا", "وفاء", "زهراء",
    "البلوشي", "الهنائي", "الحارثي", "البوسعيدي", "الرواحي", "السعدي", "الكندي", "الريامي", "السيابي",
    "المسكري", "المعمري", "اللمكي", "الغافري", "الحبسي", "الهاشمي", "الجابري", "الخروصي", "المحروقي",
    "المخيني", "النبهاني", "الراشدي", "الشكيلي", "الطوبي", "الوهيبي", "اليحيائي", "الزدجالي", "العبري",
    "العامري", "العوفي", "البطاشي", "الفارسي", "الغيلاني", "الهاجري", "الحسني", "الكلباني", "الخنجري",
    "المنذري", "الندابي", "العويسي", "القاسمي", "الرقيشي", "الشبلي", "الشعيلي", "الصبحي", "التميمي",
    "الإسماعيلي", "البحري", "الحضرمي", "الحاتمي", "الجهوري",
}
NAME_LIST_LATIN = re.compile(r"\b(?:Al[\s\-]?)?(?:" + "|".join(sorted(NAMES_LATIN, key=len, reverse=True)) + r")\b")
NAME_LIST_ARABIC = re.compile(
    r"(?<![؀-ۿ])(?:" + "|".join(sorted(NAMES_ARABIC, key=len, reverse=True)) + r")(?![؀-ۿ])"
)
PROTECTED_PHRASES = ["Sultan Qaboos", "Sultan Haitham", "Sultan Qabus", "Sultanate of Oman"]
ARABIC_LINKERS =re.compile(r"(?<![؀-ۿ])(?:بن|بنت)\s+[؀-ۿ]+")


def _sub(pattern, repl, text, counts, key):
    text, n = pattern.subn(repl, text)
    counts[key] += n
    return text


def _redact_header_name(text: str, counts: Counter) -> str:
    """The first short, purely alphabetic line of a CV is almost always the name."""
    lines = text.split("\n")
    checked = 0
    for i, line in enumerate(lines):
        stripped = line.strip()
        if not stripped:
            continue
        checked += 1
        if checked > 3:
            break
        words = re.findall(r"[^\s|,]+", stripped)
        lowered = {w.lower().strip(":") for w in words}
        if (
            2 <= len(words) <= 6
            and len(stripped) <= 60
            and not re.search(r"\d|@|\[", stripped)
            and not (lowered & HEADER_STOPWORDS)
        ):
            lines[i] = "[NAME]"
            counts["name_header"] += 1
            break
    return "\n".join(lines)


def anonymise(text: str) -> tuple[str, dict]:
    counts: Counter = Counter()
    text = text.translate(ARABIC_INDIC)

    text = _sub(EMAIL, "[EMAIL]", text, counts, "email")
    text = _sub(URL, "[URL]", text, counts, "url")
    text = _sub(URL_TAIL, r"\1", text, counts, "url")
    text = _sub(ID_LABEL, "[ID]", text, counts, "id_number")
    text = _sub(DOB, r"\1[DOB]", text, counts, "date_of_birth")
    text = _sub(PHONE_INTL, "[PHONE]", text, counts, "phone")
    text = _sub(PHONE_OM, "[PHONE]", text, counts, "phone")
    text = _sub(LONG_ID, "[ID]", text, counts, "id_number")
    text = _sub(ADDRESS, "[ADDRESS]", text, counts, "address")
    text = _sub(PERSONAL_ATTR, r"\1[REDACTED]", text, counts, "personal_attribute")
    text = _sub(NAME_LABEL, r"\1[NAME]", text, counts, "name_label")
    text = _redact_header_name(text, counts)
    text = _sub(FAMILY_LATIN, "[NAME]", text, counts, "name_pattern")
    text = _sub(ARABIC_LINKERS, "[NAME]", text, counts, "name_pattern")
    # Institution names that contain personal names must survive (e.g. Sultan Qaboos University)
    for i, phrase in enumerate(PROTECTED_PHRASES):
        text = text.replace(phrase, f"\x00{i}\x00")
    text = _sub(NAME_LIST_LATIN, "[NAME]", text, counts, "name_list")
    text = _sub(NAME_LIST_ARABIC, "[NAME]", text, counts, "name_list")
    for i, phrase in enumerate(PROTECTED_PHRASES):
        text = text.replace(f"\x00{i}\x00", phrase)
    # Collapse runs like "[NAME] [NAME] [NAME]"
    text = re.sub(r"\[NAME\](?:[\s\-]*\[NAME\])+", "[NAME]", text)

    return text, {k: v for k, v in counts.items() if v}


def find_leaks(text: str) -> list[str]:
    """Used by the anonymiser test: categories of personal data still present."""
    leaks = []
    if EMAIL.search(text):
        leaks.append("email")
    if PHONE_INTL.search(text) or PHONE_OM.search(text):
        leaks.append("phone")
    if LONG_ID.search(text.translate(ARABIC_INDIC)):
        leaks.append("id_number")
    return leaks
