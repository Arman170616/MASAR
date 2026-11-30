"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "ar" | "en";

const dict = {
  en: {
    appName: "Masar",
    tagline: "Your path from CV to career: see which skills you have and which to build next.",
    inviteCode: "Invite code",
    inviteHelp: "Enter the code you received from the research team.",
    signIn: "Sign in",
    signOut: "Sign out",
    staffLogin: "Researcher or expert? Sign in here",
    username: "Username",
    password: "Password",
    langSwitch: "العربية",
    loading: "Loading…",
    save: "Save",
    continue: "Continue",
    back: "Back",
    // steps
    stepConsent: "Consent",
    stepJobs: "Target jobs",
    stepUpload: "Upload CV",
    stepReport: "Report",
    // consent
    consentTitle: "Taking part in the Masar study",
    consentBody: [
      "Masar is part of a research study on youth employability in Oman. You will upload your CV and receive a skills-gap report for one or two jobs you choose.",
      "Before any AI analysis, your name, phone number, email, civil ID and address are removed from the CV text. Researchers see you only by your participant code.",
      "Your CV file is stored encrypted and is deleted at the end of the study. You can stop taking part at any time by contacting the research team.",
    ],
    consentAgree: "I have read the above and agree to take part",
    gender: "Gender",
    genderMale: "Male",
    genderFemale: "Female",
    genderNone: "Prefer not to say",
    field: "Field of study",
    qualification: "Highest qualification",
    qualDiploma: "Diploma",
    qualBachelor: "Bachelor",
    qualMaster: "Master or higher",
    qualSchool: "General Education Diploma",
    optional: "optional",
    // jobs
    jobsTitle: "Choose your target jobs",
    jobsHelp: "Pick one or two jobs you would like to apply for.",
    jobsSelected: "selected",
    searchJobs: "Search jobs…",
    // upload
    uploadTitle: "Upload your CV",
    uploadHelp: "PDF or Word (.docx), Arabic or English, up to 10 MB.",
    chooseFile: "Choose a file",
    upload: "Upload and analyse",
    uploading: "Uploading…",
    replaceCv: "Upload a new CV",
    processing: "We are analysing your CV. This usually takes under a minute.",
    stepNames: {
      extract_text: "Reading your CV",
      anonymise: "Removing personal details",
      extract_skills: "Finding your skills",
      normalise: "Matching skills",
      match: "Comparing with your target jobs",
    } as Record<string, string>,
    cvError: "We could not analyse this CV. Please try another file or contact the research team.",
    // report
    reportTitle: "Your skills-gap report",
    matchScore: "Match score",
    priorities: "Your top 3 priorities",
    found: "Skills found in your CV",
    missing: "Skills to develop",
    none: "None",
    downloadPdf: "Download PDF",
    reportLocked: "Your report will be available on",
    reportLockedNoDate: "Your report will be available later. The research team will tell you the date.",
    weight: { 1: "Useful", 2: "Important", 3: "Essential" } as Record<number, string>,
    reportNote:
      "The score shows how many of the job's skills your CV gives evidence for, weighted by how important each skill is.",
    // expert
    expertTitle: "My assigned CVs",
    expertHelp: "Rate each CV on your own. You will not see any AI results.",
    round1: "Rating",
    round2: "Adjudication",
    done: "Done",
    open: "Open",
    noAssignments: "No CVs assigned yet.",
    cvText: "Anonymised CV",
    skillsPresent: "Skills present in this CV",
    pickSkills: "Search the taxonomy and select every skill the CV gives evidence for.",
    searchSkills: "Search skills…",
    selected: "Selected",
    rateMatch: "How well does this CV match the job?",
    rateScale: "1 = very poor · 5 = excellent",
    submit: "Submit rating",
    submitted: "Saved. Thank you.",
    otherRatings: "Round-1 ratings",
    rateAll: "Please rate every job.",
  },
  ar: {
    appName: "مسار",
    tagline: "طريقك من السيرة الذاتية إلى الوظيفة: اعرف مهاراتك الحالية وما تحتاج إلى تطويره.",
    inviteCode: "رمز الدعوة",
    inviteHelp: "أدخل الرمز الذي وصلك من فريق البحث.",
    signIn: "تسجيل الدخول",
    signOut: "تسجيل الخروج",
    staffLogin: "باحث أو خبير؟ سجّل الدخول من هنا",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    langSwitch: "English",
    loading: "جارٍ التحميل…",
    save: "حفظ",
    continue: "متابعة",
    back: "رجوع",
    stepConsent: "الموافقة",
    stepJobs: "الوظائف المستهدفة",
    stepUpload: "رفع السيرة الذاتية",
    stepReport: "التقرير",
    consentTitle: "المشاركة في دراسة مسار",
    consentBody: [
      "مسار جزء من دراسة بحثية حول قابلية توظيف الشباب في سلطنة عُمان. سترفع سيرتك الذاتية وتحصل على تقرير بفجوة المهارات لوظيفة أو وظيفتين تختارهما.",
      "قبل أي تحليل بالذكاء الاصطناعي، نزيل من نص السيرة اسمك ورقم هاتفك وبريدك الإلكتروني ورقمك المدني وعنوانك. لا يراك الباحثون إلا برمز المشارك.",
      "يُحفظ ملف سيرتك مشفّرًا ويُحذف في نهاية الدراسة. يمكنك التوقف عن المشاركة في أي وقت بالتواصل مع فريق البحث.",
    ],
    consentAgree: "قرأت ما سبق وأوافق على المشاركة",
    gender: "الجنس",
    genderMale: "ذكر",
    genderFemale: "أنثى",
    genderNone: "أفضّل عدم الإجابة",
    field: "مجال الدراسة",
    qualification: "أعلى مؤهل",
    qualDiploma: "دبلوم",
    qualBachelor: "بكالوريوس",
    qualMaster: "ماجستير أو أعلى",
    qualSchool: "دبلوم التعليم العام",
    optional: "اختياري",
    jobsTitle: "اختر الوظائف المستهدفة",
    jobsHelp: "اختر وظيفة أو وظيفتين ترغب في التقدم إليهما.",
    jobsSelected: "مختارة",
    searchJobs: "ابحث عن وظيفة…",
    uploadTitle: "ارفع سيرتك الذاتية",
    uploadHelp: "ملف PDF أو Word (.docx)، بالعربية أو الإنجليزية، حتى 10 ميغابايت.",
    chooseFile: "اختر ملفًا",
    upload: "رفع وتحليل",
    uploading: "جارٍ الرفع…",
    replaceCv: "رفع سيرة ذاتية جديدة",
    processing: "نحلل سيرتك الذاتية الآن. يستغرق ذلك عادة أقل من دقيقة.",
    stepNames: {
      extract_text: "قراءة السيرة الذاتية",
      anonymise: "إزالة البيانات الشخصية",
      extract_skills: "استخراج المهارات",
      normalise: "مطابقة المهارات",
      match: "المقارنة مع الوظائف المستهدفة",
    } as Record<string, string>,
    cvError: "لم نتمكن من تحليل هذه السيرة. جرّب ملفًا آخر أو تواصل مع فريق البحث.",
    reportTitle: "تقرير فجوة المهارات",
    matchScore: "نسبة التطابق",
    priorities: "أهم ٣ أولويات لك",
    found: "المهارات الموجودة في سيرتك",
    missing: "مهارات تحتاج إلى تطويرها",
    none: "لا يوجد",
    downloadPdf: "تنزيل PDF",
    reportLocked: "سيكون تقريرك متاحًا في",
    reportLockedNoDate: "سيكون تقريرك متاحًا لاحقًا، وسيبلغك فريق البحث بالموعد.",
    weight: { 1: "مفيدة", 2: "مهمة", 3: "أساسية" } as Record<number, string>,
    reportNote: "تبيّن النسبة مدى توفر مهارات الوظيفة في سيرتك، مع مراعاة أهمية كل مهارة.",
    expertTitle: "السير الذاتية المسندة إليّ",
    expertHelp: "قيّم كل سيرة بشكل مستقل. لن تظهر لك أي نتائج للذكاء الاصطناعي.",
    round1: "تقييم",
    round2: "تحكيم",
    done: "مكتمل",
    open: "فتح",
    noAssignments: "لا توجد سير ذاتية مسندة بعد.",
    cvText: "السيرة الذاتية بعد إزالة البيانات الشخصية",
    skillsPresent: "المهارات الموجودة في هذه السيرة",
    pickSkills: "ابحث في قائمة المهارات واختر كل مهارة تدل عليها السيرة.",
    searchSkills: "ابحث عن مهارة…",
    selected: "المختارة",
    rateMatch: "ما مدى تطابق هذه السيرة مع الوظيفة؟",
    rateScale: "١ = ضعيف جدًا · ٥ = ممتاز",
    submit: "إرسال التقييم",
    submitted: "تم الحفظ، شكرًا لك.",
    otherRatings: "تقييمات الجولة الأولى",
    rateAll: "يرجى تقييم كل الوظائف.",
  },
};

export type Dict = (typeof dict)["en"];

type Ctx = { lang: Lang; t: Dict; setLang: (l: Lang) => void; toggle: () => void };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    const saved = localStorage.getItem("masar_lang");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read persisted choice once on mount
    if (saved === "en" || saved === "ar") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem("masar_lang", l);
    setLangState(l);
  }, []);
  const toggle = useCallback(() => setLang(lang === "ar" ? "en" : "ar"), [lang, setLang]);

  return <I18nContext.Provider value={{ lang, t: dict[lang] as Dict, setLang, toggle }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

/** Pick the Arabic or English field of a bilingual object. */
export function pick(lang: Lang, en: string, ar: string) {
  return lang === "ar" ? ar || en : en || ar;
}
