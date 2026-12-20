// The words the interface itself uses, in the two languages the site speaks. Anything that comes
// from the content files is translated there; this file holds the labels, buttons, hints and
// counts that live in the components.

export type Lang = 'en' | 'ar';

export type Copy = {
    dir: 'ltr' | 'rtl';
    nav: { practice: string; work: string; services: string; summaries: string; education: string; cv: string };
    brandRole: string;
    status: string;
    menu: { open: string; close: string };
    theme: { label: string; toDark: string; toLight: string };
    language: { label: string; switchTo: string };
    hero: {
        cta: string;
        ctaSub: string;
        work: string;
        summaries: string;
        cv: string;
        portraitAlt: string;
        portraitRole: string;
        whatsapp: string;
        linkedin: string;
        email: string;
    };
    stats: { practice: string; projects: string; tools: string };
    practice: { title: string; meta: (n: number) => string };
    work: { title: string; meta: (n: number) => string; note: string };
    services: { title: string; meta: string; software: string };
    summaries: { title: string; meta: (files: number, sets: number) => string; set: (n: string) => string; files: (n: number) => string; none: string; empty: string };
    education: { title: string; meta: string; cgpa: string };
    cv: { title: string; meta: string; note: string; open: string; download: string; courses: string; software: string; languages: string; alsoDesigned: string; softwareNote: string };
    contact: { kicker: string; title: string; sub: string; email: string; whatsapp: string; linkedin: string; close: string; subject: string };
    cta: { get: string; role: string };
    card: { sheets: (n: number) => string };
    view: {
        sheets: string;
        sheetTotal: (n: number) => string;
        all: (n: number) => string;
        filtered: (system: string, shown: number, total: number) => string;
        whatIDid: string;
        close: (name: string) => string;
        filter: string;
        allLabel: string;
        openSheet: (caption: string) => string;
    };
    viewer: {
        sheet: (ref: string) => string;
        zoomIn: string;
        zoomOut: string;
        fit: string;
        close: string;
        prev: (name: string) => string;
        next: (name: string) => string;
        hintDesktop: string;
        hintTouch: string;
        dialog: (name: string) => string;
    };
    summary: { pages: (n: number) => string; open: (title: string) => string; download: (title: string) => string; openLabel: string; downloadLabel: string };
    footer: { cv: string; cvValue: string; linkedin: string; email: string; phone: string };
};

export const en: Copy = {
    dir: 'ltr',
    nav: { practice: 'Practice', work: 'Work', services: 'Services', summaries: 'Summaries', education: 'Education', cv: 'CV' },
    brandRole: 'MEP design & coordination',
    status: 'Open to MEP roles',
    menu: { open: 'Open menu', close: 'Close menu' },
    theme: { label: 'Light theme', toDark: 'Switch to dark theme', toLight: 'Switch to light theme' },
    language: { label: 'Language', switchTo: 'Switch to Arabic' },
    hero: {
        cta: 'Get in touch',
        ctaSub: 'WhatsApp, LinkedIn or email',
        work: 'My work',
        summaries: 'My summaries',
        cv: 'CV',
        portraitAlt: 'Ahmed Yahia',
        portraitRole: 'Design & BIM coordination',
        whatsapp: 'WhatsApp',
        linkedin: 'LinkedIn profile',
        email: 'Email',
    },
    stats: { practice: 'Practice entries', projects: 'Selected projects', tools: 'Tools in use' },
    practice: { title: 'Practice', meta: (n) => `${n} entries` },
    work: {
        title: 'Selected work',
        meta: (n) => `${n} projects`,
        note: 'Drawn in Revit and AutoCAD during MEP training and design work. Open a project to see the sheets.',
    },
    services: { title: 'Services', meta: 'What I do', software: 'Software' },
    summaries: {
        title: 'Summaries',
        meta: (files, sets) => `${files} ${files === 1 ? 'summary' : 'summaries'}` || `${sets} sets`,
        set: (n) => `Set ${n}`,
        files: (n) => `${n} ${n === 1 ? 'file' : 'files'}`,
        none: 'No files yet',
        empty: 'No summaries published in this set yet.',
    },
    education: { title: 'Education', meta: 'In progress', cgpa: 'CGPA' },
    cv: {
        title: 'CV',
        meta: 'Full record',
        note: '',
        open: 'Open the CV',
        download: 'Download PDF',
        courses: 'Courses',
        software: 'Software & tools',
        languages: 'Languages',
        alsoDesigned: 'Also designed',
        softwareNote:
            'Modelling and coordination in Revit and Navisworks, load calculations in HAP, Duct Sizer and Pipe Sizer, simulation in ANSYS Fluent and MATLAB.',
    },
    contact: {
        kicker: 'Contact',
        title: 'Get in touch',
        sub: 'How would you like to reach me?',
        email: 'Email',
        whatsapp: 'WhatsApp',
        linkedin: 'LinkedIn',
        close: 'Close contact options',
        subject: 'Project enquiry from your website',
    },
    cta: { get: 'Get in touch', role: 'MEP design & BIM coordination' },
    card: { sheets: (n) => `${n} sheets` },
    view: {
        sheets: 'Sheets',
        sheetTotal: (n) => `/ ${n}`,
        all: (n) => `All ${n} sheets`,
        filtered: (system, shown, total) => `${system} · ${shown} of ${total} sheets`,
        whatIDid: 'What I did',
        close: (name) => `Close ${name}`,
        filter: 'Show only one trade',
        allLabel: 'All',
        openSheet: (caption) => `Open the ${caption} sheet full screen`,
    },
    viewer: {
        sheet: (ref) => `Sheet ${ref}`,
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        fit: 'Fit',
        close: 'Close viewer',
        prev: (name) => `Previous sheet in ${name}`,
        next: (name) => `Next sheet in ${name}`,
        hintDesktop: 'Drag to pan · double-click or + to zoom · arrow keys change sheet · Esc to close',
        hintTouch: 'Swipe to change sheet',
        dialog: (name) => `${name}: drawing sheets`,
    },
    summary: {
        pages: (n) => `PDF · ${n} pages`,
        open: (title) => `Open ${title}`,
        download: (title) => `Download ${title}`,
        openLabel: 'Open',
        downloadLabel: 'Download',
    },
    footer: { cv: 'CV', cvValue: 'Ahmed Yahia — the full document', linkedin: 'LinkedIn', email: 'Email', phone: 'Phone' },
};

export const ar: Copy = {
    dir: 'rtl',
    nav: { practice: 'الخبرة', work: 'المشاريع', services: 'الخدمات', summaries: 'الملخصات', education: 'التعليم', cv: 'السيرة' },
    brandRole: 'تصميم وتنسيق MEP',
    status: 'متاح لفرص في MEP',
    menu: { open: 'افتح القائمة', close: 'اقفل القائمة' },
    theme: { label: 'الوضع الفاتح', toDark: 'حوّل للوضع الغامق', toLight: 'حوّل للوضع الفاتح' },
    language: { label: 'اللغة', switchTo: 'Switch to English' },
    hero: {
        cta: 'كلمني',
        ctaSub: 'واتساب، لينكدإن أو إيميل',
        work: 'شغلي',
        summaries: 'الملخصات',
        cv: 'السيرة',
        portraitAlt: 'أحمد يحيى',
        portraitRole: 'تصميم وتنسيق BIM',
        whatsapp: 'واتساب',
        linkedin: 'حساب لينكدإن',
        email: 'إيميل',
    },
    stats: { practice: 'خبرات', projects: 'مشاريع مختارة', tools: 'برامج بستخدمها' },
    practice: { title: 'الخبرة', meta: (n) => `${n} خبرات` },
    work: {
        title: 'مشاريع مختارة',
        meta: (n) => `${n} مشاريع`,
        note: 'اللوحات دي معمولة Revit و AutoCAD خلال التدريب والشغل التصميمي. افتح أي مشروع تشوف اللوحات.',
    },
    services: { title: 'الخدمات', meta: 'اللي بعمله', software: 'البرامج' },
    summaries: {
        title: 'الملخصات',
        meta: (files, sets) => (files ? `${files} ملفات` : `${sets} مجموعات`),
        set: (n) => `مجموعة ${n}`,
        files: (n) => (n === 1 ? 'ملف واحد' : `${n} ملفات`),
        none: 'مفيش ملفات',
        empty: 'لسه مفيش ملخصات في المجموعة دي.',
    },
    education: { title: 'التعليم', meta: 'لسه بدرس', cgpa: 'المعدل' },
    cv: {
        title: 'السيرة الذاتية',
        meta: 'السجل الكامل',
        note: '',
        open: 'افتح السيرة',
        download: 'نزّل PDF',
        courses: 'الكورسات',
        software: 'البرامج والأدوات',
        languages: 'اللغات',
        alsoDesigned: 'صممت كمان',
        softwareNote:
            'موديلينج وتنسيق في Revit و Navisworks، وحسابات أحمال في HAP و Duct Sizer و Pipe Sizer، ومحاكاة في ANSYS Fluent و MATLAB‏.',
    },
    contact: {
        kicker: 'تواصل',
        title: 'كلمني',
        sub: 'تحب تكلمني إزاي؟',
        email: 'الإيميل',
        whatsapp: 'واتساب',
        linkedin: 'لينكدإن',
        close: 'اقفل خانة التواصل',
        subject: 'استفسار عن شغل من الموقع',
    },
    cta: { get: 'كلمني', role: 'تصميم وتنسيق MEP' },
    card: { sheets: (n) => `${n} لوحة` },
    view: {
        sheets: 'اللوحات',
        sheetTotal: (n) => `${n}`,
        all: (n) => `كل الـ ${n} لوحة`,
        filtered: (system, shown, total) => `${system} · ${shown} من ${total} لوحة`,
        whatIDid: 'اللي عملته',
        close: (name) => `اقفل ${name}`,
        filter: 'اعرض تخصص واحد بس',
        allLabel: 'الكل',
        openSheet: (caption) => `افتح لوحة ${caption} بالحجم الكامل`,
    },
    viewer: {
        sheet: (ref) => `لوحة ${ref}`,
        zoomIn: 'تكبير',
        zoomOut: 'تصغير',
        fit: 'ملاءمة',
        close: 'اقفل العارض',
        prev: (name) => `اللوحة السابقة في ${name}`,
        next: (name) => `اللوحة اللي بعدها في ${name}`,
        hintDesktop: 'اسحب للتحريك · دبل كليك أو + للتكبير · الأسهم تغيّر اللوحة · Esc للخروج',
        hintTouch: 'اسحب تغيّر اللوحة',
        dialog: (name) => `${name}: اللوحات`,
    },
    summary: {
        pages: (n) => `PDF · ${n} صفحة`,
        open: (title) => `افتح ${title}`,
        download: (title) => `نزّل ${title}`,
        openLabel: 'افتح',
        downloadLabel: 'نزّل',
    },
    footer: { cv: 'السيرة', cvValue: 'أحمد يحيى — السيرة كاملة', linkedin: 'لينكدإن', email: 'الإيميل', phone: 'الموبايل' },
};

export const copyFor = (lang: Lang): Copy => (lang === 'ar' ? ar : en);

export const readLang = (): Lang => {
    if (typeof document === 'undefined') return 'en';
    return document.documentElement.getAttribute('data-lang') === 'ar' ? 'ar' : 'en';
};
