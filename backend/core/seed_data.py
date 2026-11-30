"""DRAFT starter taxonomy and job profiles.

These are placeholders for development and the internal pilot. Before the
study freeze, the team must review every skill, translation and weight, grow
the taxonomy to about 300 skills, and replace each job's `source` with the real
job ad or occupational standard it is based on.
"""

DRAFT_SOURCE = "DRAFT - replace with job ad or occupational standard"

# (name_en, name_ar, synonyms, category)
SKILLS = [
    # Languages
    ("Arabic Language", "اللغة العربية", ["Arabic", "العربية"], "Languages"),
    ("English Language", "اللغة الإنجليزية", ["English", "الإنجليزية", "IELTS", "TOEFL"], "Languages"),
    ("Business Writing", "الكتابة المهنية", ["report writing", "كتابة التقارير", "business correspondence"], "Languages"),
    ("Translation", "الترجمة", ["translating", "interpreting", "ترجمة فورية"], "Languages"),
    # Soft skills
    ("Communication", "التواصل", ["communication skills", "مهارات الاتصال", "interpersonal skills"], "Soft skills"),
    ("Teamwork", "العمل الجماعي", ["team player", "العمل ضمن فريق", "collaboration"], "Soft skills"),
    ("Problem Solving", "حل المشكلات", ["troubleshooting mindset", "analytical thinking"], "Soft skills"),
    ("Time Management", "إدارة الوقت", ["prioritisation", "meeting deadlines"], "Soft skills"),
    ("Leadership", "القيادة", ["team leadership", "قيادة الفريق", "supervision"], "Soft skills"),
    ("Critical Thinking", "التفكير النقدي", ["analytical skills"], "Soft skills"),
    ("Adaptability", "القدرة على التكيف", ["flexibility", "المرونة"], "Soft skills"),
    ("Attention to Detail", "الدقة والاهتمام بالتفاصيل", ["accuracy", "detail oriented"], "Soft skills"),
    ("Presentation Skills", "مهارات العرض والتقديم", ["public speaking", "الإلقاء"], "Soft skills"),
    ("Negotiation", "التفاوض", ["negotiating"], "Soft skills"),
    ("Creativity", "الإبداع", ["innovation", "creative thinking"], "Soft skills"),
    ("Work Ethic", "أخلاقيات العمل", ["professionalism", "reliability", "الالتزام"], "Soft skills"),
    ("Conflict Resolution", "حل النزاعات", ["handling complaints"], "Soft skills"),
    ("Self-Learning", "التعلم الذاتي", ["self-motivated learning", "continuous learning"], "Soft skills"),
    # Office & admin
    ("Microsoft Excel", "مايكروسوفت إكسل", ["Excel", "spreadsheets", "إكسل", "pivot tables"], "Office & admin"),
    ("Microsoft Word", "مايكروسوفت وورد", ["Word", "وورد", "word processing"], "Office & admin"),
    ("Microsoft PowerPoint", "مايكروسوفت باوربوينت", ["PowerPoint", "باوربوينت", "slides"], "Office & admin"),
    ("Microsoft Office", "حزمة مايكروسوفت أوفيس", ["MS Office", "Office 365", "الأوفيس"], "Office & admin"),
    ("Data Entry", "إدخال البيانات", ["typing", "keyboarding"], "Office & admin"),
    ("Records Management", "إدارة السجلات", ["filing", "document control", "الأرشفة"], "Office & admin"),
    ("Office Administration", "الأعمال الإدارية المكتبية", ["clerical work", "secretarial", "السكرتارية"], "Office & admin"),
    ("Scheduling", "تنظيم المواعيد والجداول", ["calendar management", "appointment booking"], "Office & admin"),
    ("Arabic Typing", "الطباعة باللغة العربية", ["Arabic keyboarding"], "Office & admin"),
    ("Google Workspace", "أدوات جوجل", ["Google Sheets", "Google Docs", "G Suite"], "Office & admin"),
    # Business & HR
    ("Project Management", "إدارة المشاريع", ["PMP", "project planning", "project coordination"], "Business"),
    ("Human Resources Management", "إدارة الموارد البشرية", ["HR", "الموارد البشرية", "personnel management"], "Business"),
    ("Recruitment", "التوظيف واستقطاب الكفاءات", ["talent acquisition", "hiring", "interviewing candidates"], "Business"),
    ("Payroll", "الرواتب", ["payroll processing", "مسير الرواتب"], "Business"),
    ("Omani Labour Law", "قانون العمل العماني", ["labour law", "قانون العمل"], "Business"),
    ("Business Analysis", "تحليل الأعمال", ["requirements gathering", "business requirements"], "Business"),
    ("Strategic Planning", "التخطيط الاستراتيجي", ["strategy"], "Business"),
    ("Procurement", "المشتريات", ["purchasing", "sourcing", "tendering"], "Business"),
    ("Contract Management", "إدارة العقود", ["contracts administration"], "Business"),
    ("Quality Management", "إدارة الجودة", ["quality assurance", "ISO 9001", "ضمان الجودة"], "Business"),
    ("Entrepreneurship", "ريادة الأعمال", ["starting a business", "SME"], "Business"),
    ("Training Delivery", "تقديم التدريب", ["training and development", "التدريب", "facilitation"], "Business"),
    ("Event Management", "تنظيم الفعاليات", ["event planning", "event coordination"], "Business"),
    # Finance
    ("Accounting", "المحاسبة", ["bookkeeping", "مسك الدفاتر", "general ledger"], "Finance"),
    ("Financial Reporting", "إعداد التقارير المالية", ["financial statements", "IFRS"], "Finance"),
    ("Accounts Payable and Receivable", "الحسابات الدائنة والمدينة", ["AP", "AR", "invoicing"], "Finance"),
    ("Budgeting", "إعداد الموازنات", ["budget planning", "الميزانية"], "Finance"),
    ("Financial Analysis", "التحليل المالي", ["financial modelling"], "Finance"),
    ("Auditing", "التدقيق", ["internal audit", "external audit", "المراجعة"], "Finance"),
    ("Taxation and VAT", "الضرائب وضريبة القيمة المضافة", ["VAT", "tax compliance"], "Finance"),
    ("Accounting Software", "البرامج المحاسبية", ["QuickBooks", "Tally", "Peachtree", "Sage"], "Finance"),
    ("ERP Systems", "أنظمة تخطيط موارد المؤسسات", ["SAP", "Oracle ERP", "Microsoft Dynamics"], "Finance"),
    ("Banking Operations", "العمليات المصرفية", ["teller operations", "branch banking"], "Finance"),
    ("Islamic Finance", "التمويل الإسلامي", ["Islamic banking", "الصيرفة الإسلامية"], "Finance"),
    ("Cash Handling", "التعامل مع النقد", ["cashier", "petty cash", "الصندوق"], "Finance"),
    # Sales, marketing, customer
    ("Customer Service", "خدمة العملاء", ["customer care", "client service", "خدمة الزبائن"], "Sales & customer"),
    ("Sales", "المبيعات", ["selling", "sales targets", "البيع"], "Sales & customer"),
    ("Retail Operations", "عمليات البيع بالتجزئة", ["store operations", "merchandising"], "Sales & customer"),
    ("Point of Sale Systems", "أنظمة نقاط البيع", ["POS"], "Sales & customer"),
    ("Call Centre Operations", "عمليات مراكز الاتصال", ["call center", "contact centre", "telephone support"], "Sales & customer"),
    ("CRM Software", "أنظمة إدارة علاقات العملاء", ["Salesforce", "CRM", "HubSpot"], "Sales & customer"),
    ("Digital Marketing", "التسويق الرقمي", ["online marketing", "التسويق الإلكتروني"], "Sales & customer"),
    ("Social Media Management", "إدارة وسائل التواصل الاجتماعي", ["social media", "Instagram marketing", "سوشيال ميديا"], "Sales & customer"),
    ("Content Writing", "كتابة المحتوى", ["copywriting", "صناعة المحتوى"], "Sales & customer"),
    ("Market Research", "أبحاث السوق", ["market analysis", "surveys"], "Sales & customer"),
    ("Search Engine Optimisation", "تحسين محركات البحث", ["SEO", "SEM"], "Sales & customer"),
    ("Brand Management", "إدارة العلامة التجارية", ["branding"], "Sales & customer"),
    ("Graphic Design", "التصميم الجرافيكي", ["Photoshop", "Illustrator", "Canva", "التصميم"], "Sales & customer"),
    ("Video Editing", "مونتاج الفيديو", ["Premiere Pro", "Final Cut", "المونتاج"], "Sales & customer"),
    ("Photography", "التصوير الفوتوغرافي", ["photo shoots"], "Sales & customer"),
    ("Public Relations", "العلاقات العامة", ["PR", "media relations"], "Sales & customer"),
    # IT & software
    ("Python Programming", "البرمجة بلغة بايثون", ["Python"], "IT & software"),
    ("Java Programming", "البرمجة بلغة جافا", ["Java"], "IT & software"),
    ("JavaScript", "جافا سكربت", ["JS", "TypeScript", "ES6"], "IT & software"),
    ("C# and .NET", "سي شارب ودوت نت", ["C#", ".NET", "ASP.NET"], "IT & software"),
    ("PHP", "بي إتش بي", ["Laravel"], "IT & software"),
    ("Web Development", "تطوير المواقع", ["HTML", "CSS", "front-end development", "تطوير الويب"], "IT & software"),
    ("React", "رياكت", ["React.js", "Next.js"], "IT & software"),
    ("Mobile App Development", "تطوير تطبيقات الهاتف", ["Android", "iOS", "Flutter", "Kotlin", "Swift"], "IT & software"),
    ("Backend Development", "تطوير الأنظمة الخلفية", ["REST APIs", "Django", "Node.js", "Spring Boot"], "IT & software"),
    ("SQL and Databases", "قواعد البيانات ولغة SQL", ["SQL", "MySQL", "PostgreSQL", "Oracle Database", "database design"], "IT & software"),
    ("Version Control (Git)", "إدارة الإصدارات (Git)", ["Git", "GitHub", "GitLab"], "IT & software"),
    ("Software Testing", "اختبار البرمجيات", ["QA testing", "unit testing", "test automation"], "IT & software"),
    ("UI/UX Design", "تصميم واجهات وتجربة المستخدم", ["Figma", "UX", "UI design", "wireframing"], "IT & software"),
    ("Agile and Scrum", "منهجية أجايل وسكرم", ["Scrum", "Agile", "Kanban", "Jira"], "IT & software"),
    ("Cloud Computing", "الحوسبة السحابية", ["AWS", "Azure", "Google Cloud", "cloud"], "IT & software"),
    ("DevOps", "ديف أوبس", ["CI/CD", "Docker", "Kubernetes"], "IT & software"),
    ("Linux Administration", "إدارة أنظمة لينكس", ["Linux", "Unix", "bash"], "IT & software"),
    ("Windows Server Administration", "إدارة خوادم ويندوز", ["Active Directory", "Windows Server"], "IT & software"),
    ("Computer Networking", "شبكات الحاسوب", ["networking", "CCNA", "TCP/IP", "routing and switching", "الشبكات"], "IT & software"),
    ("IT Support", "الدعم الفني لتقنية المعلومات", ["helpdesk", "technical support", "الدعم الفني"], "IT & software"),
    ("Hardware Maintenance", "صيانة الحاسوب", ["computer repair", "hardware troubleshooting"], "IT & software"),
    ("Cybersecurity", "الأمن السيبراني", ["information security", "Security+", "أمن المعلومات"], "IT & software"),
    ("Network Security", "أمن الشبكات", ["firewalls", "VPN", "intrusion detection"], "IT & software"),
    ("Penetration Testing", "اختبار الاختراق", ["ethical hacking", "CEH", "vulnerability assessment"], "IT & software"),
    ("Security Monitoring (SOC)", "مراقبة الأمن (مركز العمليات الأمنية)", ["SOC", "SIEM", "Splunk", "incident response"], "IT & software"),
    # Data & AI
    ("Data Analysis", "تحليل البيانات", ["data analytics", "analysing data"], "Data & AI"),
    ("Data Visualisation", "تصوير البيانات", ["dashboards", "Power BI", "Tableau"], "Data & AI"),
    ("Statistics", "الإحصاء", ["statistical analysis", "SPSS", "R"], "Data & AI"),
    ("Machine Learning", "تعلم الآلة", ["ML", "scikit-learn", "deep learning", "TensorFlow", "PyTorch"], "Data & AI"),
    ("Artificial Intelligence", "الذكاء الاصطناعي", ["AI", "NLP", "computer vision"], "Data & AI"),
    ("Data Engineering", "هندسة البيانات", ["ETL", "data pipelines", "Spark"], "Data & AI"),
    ("GIS", "نظم المعلومات الجغرافية", ["ArcGIS", "QGIS", "mapping"], "Data & AI"),
    # Engineering & technical
    ("AutoCAD", "أوتوكاد", ["CAD drafting", "technical drawing"], "Engineering"),
    ("Engineering Design Software", "برامج التصميم الهندسي", ["SolidWorks", "Revit", "CATIA", "Civil 3D"], "Engineering"),
    ("Electrical Systems", "الأنظمة الكهربائية", ["electrical installation", "wiring", "الكهرباء"], "Engineering"),
    ("Mechanical Maintenance", "الصيانة الميكانيكية", ["preventive maintenance", "pumps", "compressors"], "Engineering"),
    ("PLC and Automation", "أنظمة التحكم الآلي", ["PLC", "SCADA", "instrumentation", "automation"], "Engineering"),
    ("HVAC Systems", "أنظمة التكييف والتبريد", ["HVAC", "air conditioning", "refrigeration"], "Engineering"),
    ("Site Supervision", "الإشراف على المواقع", ["construction supervision", "site engineer"], "Engineering"),
    ("Quantity Surveying", "حساب الكميات", ["BOQ", "cost estimation"], "Engineering"),
    ("Surveying", "المساحة", ["land surveying", "total station"], "Engineering"),
    ("Welding", "اللحام", ["arc welding", "TIG", "MIG"], "Engineering"),
    ("Technical Drawing Reading", "قراءة المخططات الهندسية", ["blueprint reading", "P&ID"], "Engineering"),
    ("Renewable Energy", "الطاقة المتجددة", ["solar energy", "photovoltaic", "wind energy"], "Engineering"),
    ("Oil and Gas Operations", "عمليات النفط والغاز", ["upstream", "drilling", "production operations"], "Engineering"),
    ("Process Engineering", "هندسة العمليات", ["chemical process", "process control"], "Engineering"),
    ("Laboratory Testing", "الفحوصات المخبرية", ["lab analysis", "sample testing"], "Engineering"),
    # HSE
    ("Health and Safety", "الصحة والسلامة المهنية", ["HSE", "OSHA", "NEBOSH", "IOSH", "السلامة"], "Health & safety"),
    ("Risk Assessment", "تقييم المخاطر", ["hazard identification", "HAZOP"], "Health & safety"),
    ("First Aid", "الإسعافات الأولية", ["CPR", "BLS"], "Health & safety"),
    ("Environmental Management", "الإدارة البيئية", ["ISO 14001", "environmental compliance"], "Health & safety"),
    ("Fire Safety", "السلامة من الحرائق", ["fire fighting", "fire prevention"], "Health & safety"),
    # Logistics
    ("Logistics Management", "إدارة الخدمات اللوجستية", ["logistics", "اللوجستيات"], "Logistics"),
    ("Supply Chain Management", "إدارة سلاسل الإمداد", ["supply chain", "SCM"], "Logistics"),
    ("Inventory Control", "مراقبة المخزون", ["stock control", "inventory management", "المخزون"], "Logistics"),
    ("Warehouse Operations", "عمليات المستودعات", ["warehousing", "WMS", "المستودعات"], "Logistics"),
    ("Shipping and Customs Clearance", "الشحن والتخليص الجمركي", ["customs", "freight forwarding", "import export"], "Logistics"),
    ("Forklift Operation", "تشغيل الرافعة الشوكية", ["forklift licence"], "Logistics"),
    ("Driving Licence", "رخصة القيادة", ["valid driving license", "light vehicle licence"], "Logistics"),
    ("Fleet Management", "إدارة الأساطيل", ["vehicle tracking", "transport planning"], "Logistics"),
    # Hospitality & tourism
    ("Hotel Front Office", "الاستقبال الفندقي", ["front desk", "reception", "Opera PMS"], "Hospitality & tourism"),
    ("Food and Beverage Service", "خدمة الأطعمة والمشروبات", ["F&B", "waiter", "restaurant service"], "Hospitality & tourism"),
    ("Food Safety", "سلامة الغذاء", ["HACCP", "food hygiene"], "Hospitality & tourism"),
    ("Culinary Skills", "فنون الطهي", ["cooking", "chef", "الطبخ"], "Hospitality & tourism"),
    ("Tour Guiding", "الإرشاد السياحي", ["tour guide", "heritage interpretation"], "Hospitality & tourism"),
    ("Travel Reservations", "الحجوزات السياحية", ["ticketing", "Amadeus", "Galileo", "booking"], "Hospitality & tourism"),
    ("Housekeeping", "التدبير الفندقي", ["room attendant"], "Hospitality & tourism"),
    # Education
    ("Teaching", "التدريس", ["classroom teaching", "lesson delivery", "المعلم"], "Education"),
    ("Curriculum Development", "تطوير المناهج", ["lesson planning", "instructional design"], "Education"),
    ("Classroom Management", "إدارة الصف", ["student behaviour management"], "Education"),
    ("E-Learning Tools", "أدوات التعلم الإلكتروني", ["Moodle", "LMS", "Google Classroom", "Microsoft Teams"], "Education"),
    ("Student Assessment", "تقويم الطلاب", ["assessment design", "grading"], "Education"),
    ("Early Childhood Education", "تعليم الطفولة المبكرة", ["kindergarten", "رياض الأطفال"], "Education"),
    # Healthcare
    ("Patient Care", "رعاية المرضى", ["nursing care", "التمريض"], "Healthcare"),
    ("Medical Terminology", "المصطلحات الطبية", ["clinical terminology"], "Healthcare"),
    ("Pharmacy Dispensing", "صرف الأدوية", ["dispensing", "pharmacy practice", "الصيدلة"], "Healthcare"),
    ("Medical Laboratory", "المختبرات الطبية", ["clinical lab", "phlebotomy", "haematology"], "Healthcare"),
    ("Health Information Systems", "أنظمة المعلومات الصحية", ["electronic health records", "EHR", "Al Shifa"], "Healthcare"),
    ("Infection Control", "مكافحة العدوى", ["sterilisation", "infection prevention"], "Healthcare"),
    ("Medical Coding", "الترميز الطبي", ["ICD-10", "medical billing"], "Healthcare"),
    # Legal & public
    ("Legal Research", "البحث القانوني", ["legal drafting", "الصياغة القانونية"], "Legal"),
    ("Compliance", "الامتثال", ["regulatory compliance", "AML", "KYC"], "Legal"),
]

# (title_en, title_ar, sector, [(skill name_en, weight 1-3), ...])
JOBS = [
    ("Software Developer", "مطور برمجيات", "ICT", [
        ("Python Programming", 2), ("JavaScript", 3), ("Web Development", 3), ("Backend Development", 3),
        ("SQL and Databases", 3), ("Version Control (Git)", 2), ("Software Testing", 2), ("Agile and Scrum", 1),
        ("Problem Solving", 3), ("English Language", 2), ("Teamwork", 2), ("React", 2)]),
    ("Web Developer", "مطور مواقع إلكترونية", "ICT", [
        ("Web Development", 3), ("JavaScript", 3), ("React", 2), ("PHP", 1), ("UI/UX Design", 2),
        ("SQL and Databases", 2), ("Version Control (Git)", 2), ("Search Engine Optimisation", 1),
        ("Problem Solving", 2), ("English Language", 2)]),
    ("Mobile App Developer", "مطور تطبيقات الهاتف", "ICT", [
        ("Mobile App Development", 3), ("Java Programming", 2), ("JavaScript", 1), ("UI/UX Design", 2),
        ("Backend Development", 2), ("Version Control (Git)", 2), ("Software Testing", 2),
        ("Problem Solving", 3), ("English Language", 2), ("Teamwork", 1)]),
    ("Data Analyst", "محلل بيانات", "ICT", [
        ("Data Analysis", 3), ("SQL and Databases", 3), ("Microsoft Excel", 3), ("Data Visualisation", 3),
        ("Statistics", 2), ("Python Programming", 2), ("Critical Thinking", 2), ("Presentation Skills", 2),
        ("English Language", 2), ("Attention to Detail", 2), ("Business Analysis", 1)]),
    ("IT Support Technician", "فني دعم تقنية المعلومات", "ICT", [
        ("IT Support", 3), ("Hardware Maintenance", 3), ("Computer Networking", 2), ("Windows Server Administration", 2),
        ("Microsoft Office", 2), ("Customer Service", 2), ("Problem Solving", 3), ("Communication", 2),
        ("English Language", 1), ("Linux Administration", 1)]),
    ("Network Engineer", "مهندس شبكات", "ICT", [
        ("Computer Networking", 3), ("Network Security", 3), ("Linux Administration", 2), ("Windows Server Administration", 2),
        ("Cloud Computing", 2), ("IT Support", 1), ("Problem Solving", 3), ("English Language", 2),
        ("Attention to Detail", 2), ("Teamwork", 1)]),
    ("Cybersecurity Analyst", "محلل أمن سيبراني", "ICT", [
        ("Cybersecurity", 3), ("Network Security", 3), ("Security Monitoring (SOC)", 3), ("Penetration Testing", 2),
        ("Computer Networking", 2), ("Linux Administration", 2), ("Python Programming", 1), ("Compliance", 1),
        ("Critical Thinking", 2), ("English Language", 2), ("Attention to Detail", 2)]),
    ("Graphic Designer", "مصمم جرافيك", "Media & creative", [
        ("Graphic Design", 3), ("Brand Management", 2), ("Video Editing", 2), ("UI/UX Design", 1),
        ("Photography", 1), ("Creativity", 3), ("Social Media Management", 2), ("Communication", 2),
        ("Time Management", 2), ("Attention to Detail", 2)]),
    ("Digital Marketing Specialist", "أخصائي تسويق رقمي", "Marketing", [
        ("Digital Marketing", 3), ("Social Media Management", 3), ("Content Writing", 3), ("Search Engine Optimisation", 2),
        ("Data Analysis", 2), ("Graphic Design", 1), ("Market Research", 2), ("English Language", 2),
        ("Arabic Language", 2), ("Creativity", 2), ("CRM Software", 1)]),
    ("Sales Representative", "مندوب مبيعات", "Sales", [
        ("Sales", 3), ("Customer Service", 3), ("Negotiation", 3), ("Communication", 3), ("CRM Software", 2),
        ("Presentation Skills", 2), ("Driving Licence", 2), ("Microsoft Excel", 1), ("English Language", 2),
        ("Arabic Language", 2)]),
    ("Customer Service Representative", "ممثل خدمة العملاء", "Services", [
        ("Customer Service", 3), ("Communication", 3), ("Call Centre Operations", 2), ("CRM Software", 2),
        ("Conflict Resolution", 2), ("Data Entry", 1), ("Arabic Language", 3), ("English Language", 2),
        ("Microsoft Office", 1), ("Teamwork", 1)]),
    ("Retail Sales Associate", "موظف مبيعات تجزئة", "Retail", [
        ("Sales", 3), ("Customer Service", 3), ("Retail Operations", 2), ("Point of Sale Systems", 2),
        ("Cash Handling", 2), ("Inventory Control", 1), ("Communication", 2), ("Teamwork", 2),
        ("Arabic Language", 2), ("English Language", 1)]),
    ("Accountant", "محاسب", "Finance", [
        ("Accounting", 3), ("Financial Reporting", 3), ("Accounts Payable and Receivable", 2), ("Accounting Software", 2),
        ("Microsoft Excel", 3), ("Taxation and VAT", 2), ("Budgeting", 1), ("ERP Systems", 1),
        ("Attention to Detail", 3), ("English Language", 2)]),
    ("Bank Teller / Customer Officer", "موظف خدمة عملاء مصرفي", "Banking", [
        ("Banking Operations", 3), ("Cash Handling", 3), ("Customer Service", 3), ("Compliance", 2),
        ("Islamic Finance", 1), ("Sales", 1), ("Microsoft Office", 1), ("Attention to Detail", 2),
        ("Arabic Language", 2), ("English Language", 2)]),
    ("Financial Analyst", "محلل مالي", "Finance", [
        ("Financial Analysis", 3), ("Microsoft Excel", 3), ("Financial Reporting", 2), ("Budgeting", 2),
        ("Accounting", 2), ("Data Analysis", 2), ("Presentation Skills", 2), ("Critical Thinking", 2),
        ("English Language", 2), ("ERP Systems", 1)]),
    ("Human Resources Officer", "أخصائي موارد بشرية", "Business services", [
        ("Human Resources Management", 3), ("Recruitment", 3), ("Omani Labour Law", 3), ("Payroll", 2),
        ("Records Management", 2), ("Microsoft Office", 2), ("Communication", 2), ("Conflict Resolution", 1),
        ("Arabic Language", 2), ("English Language", 2)]),
    ("Administrative Assistant", "مساعد إداري", "Business services", [
        ("Office Administration", 3), ("Microsoft Office", 3), ("Scheduling", 2), ("Records Management", 2),
        ("Business Writing", 2), ("Data Entry", 2), ("Arabic Typing", 1), ("Communication", 2),
        ("Time Management", 2), ("English Language", 2), ("Arabic Language", 2)]),
    ("Project Coordinator", "منسق مشاريع", "Business services", [
        ("Project Management", 3), ("Scheduling", 2), ("Microsoft Excel", 2), ("Agile and Scrum", 1),
        ("Communication", 3), ("Time Management", 3), ("Business Writing", 2), ("Leadership", 1),
        ("Risk Assessment", 1), ("English Language", 2)]),
    ("Procurement Officer", "أخصائي مشتريات", "Business services", [
        ("Procurement", 3), ("Contract Management", 2), ("Negotiation", 3), ("ERP Systems", 2),
        ("Inventory Control", 1), ("Supply Chain Management", 2), ("Microsoft Excel", 2), ("Attention to Detail", 2),
        ("English Language", 2), ("Communication", 1)]),
    ("Logistics Coordinator", "منسق لوجستي", "Logistics", [
        ("Logistics Management", 3), ("Shipping and Customs Clearance", 3), ("Supply Chain Management", 2),
        ("Inventory Control", 2), ("Fleet Management", 1), ("ERP Systems", 1), ("Microsoft Excel", 2),
        ("Communication", 2), ("Problem Solving", 2), ("English Language", 2)]),
    ("Warehouse Supervisor", "مشرف مستودع", "Logistics", [
        ("Warehouse Operations", 3), ("Inventory Control", 3), ("Health and Safety", 2), ("Forklift Operation", 1),
        ("Leadership", 2), ("ERP Systems", 1), ("Microsoft Excel", 1), ("Time Management", 2),
        ("Teamwork", 2), ("Attention to Detail", 2)]),
    ("HSE Officer", "أخصائي صحة وسلامة وبيئة", "Energy & industry", [
        ("Health and Safety", 3), ("Risk Assessment", 3), ("Environmental Management", 2), ("Fire Safety", 2),
        ("First Aid", 2), ("Training Delivery", 2), ("Business Writing", 1), ("Communication", 2),
        ("Attention to Detail", 2), ("English Language", 2)]),
    ("Mechanical Technician", "فني ميكانيكي", "Energy & industry", [
        ("Mechanical Maintenance", 3), ("Technical Drawing Reading", 2), ("Welding", 1), ("HVAC Systems", 1),
        ("Health and Safety", 3), ("Problem Solving", 2), ("Oil and Gas Operations", 1), ("Teamwork", 2),
        ("English Language", 1), ("Attention to Detail", 2)]),
    ("Electrical Technician", "فني كهرباء", "Energy & industry", [
        ("Electrical Systems", 3), ("PLC and Automation", 2), ("Technical Drawing Reading", 2),
        ("Health and Safety", 3), ("Renewable Energy", 1), ("Problem Solving", 2), ("Teamwork", 2),
        ("English Language", 1), ("Attention to Detail", 2)]),
    ("Civil Site Engineer", "مهندس موقع مدني", "Construction", [
        ("Site Supervision", 3), ("AutoCAD", 3), ("Engineering Design Software", 2), ("Quantity Surveying", 2),
        ("Surveying", 1), ("Project Management", 2), ("Health and Safety", 2), ("Technical Drawing Reading", 3),
        ("Leadership", 1), ("English Language", 2)]),
    ("Hotel Front Office Agent", "موظف استقبال فندقي", "Tourism", [
        ("Hotel Front Office", 3), ("Customer Service", 3), ("Travel Reservations", 2), ("Cash Handling", 1),
        ("Communication", 3), ("Conflict Resolution", 2), ("English Language", 3), ("Arabic Language", 2),
        ("Microsoft Office", 1), ("Teamwork", 1)]),
    ("Tour Guide", "مرشد سياحي", "Tourism", [
        ("Tour Guiding", 3), ("Communication", 3), ("Presentation Skills", 2), ("English Language", 3),
        ("Arabic Language", 2), ("First Aid", 2), ("Driving Licence", 1), ("Customer Service", 2),
        ("Adaptability", 2), ("Translation", 1)]),
    ("Chef / Cook", "طاهٍ", "Hospitality", [
        ("Culinary Skills", 3), ("Food Safety", 3), ("Inventory Control", 1), ("Teamwork", 2),
        ("Time Management", 2), ("Creativity", 2), ("Health and Safety", 1), ("Attention to Detail", 2),
        ("Leadership", 1)]),
    ("School Teacher", "معلم مدرسة", "Education", [
        ("Teaching", 3), ("Classroom Management", 3), ("Curriculum Development", 2), ("Student Assessment", 2),
        ("E-Learning Tools", 2), ("Communication", 3), ("Presentation Skills", 2), ("Arabic Language", 2),
        ("English Language", 1), ("Creativity", 1)]),
    ("Pharmacy Technician", "فني صيدلة", "Health", [
        ("Pharmacy Dispensing", 3), ("Medical Terminology", 2), ("Customer Service", 2), ("Inventory Control", 2),
        ("Health Information Systems", 1), ("Infection Control", 1), ("Attention to Detail", 3),
        ("Communication", 2), ("English Language", 2), ("Arabic Language", 1)]),
]
