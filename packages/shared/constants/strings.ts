/**
 * Localized Hebrew UI strings (structured for future i18n / English LTR support).
 */
export const STRINGS_HE = {
  brand: {
    name: 'LuvSpot',
    tagline: 'לשריין זמן איכות זוגי, בסטייל.',
  },
  tabs: {
    home: 'בית',
    history: 'היסטוריה',
    settings: 'הגדרות',
  },
  auth: {
    loginTitle: 'ברוכים הבאים ל-LuvSpot',
    loginSubtitle: 'התחברו כדי לפתוח או להצטרף ליומן הזוגי הפרטי שלכם',
    emailLabel: 'אימייל',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'סיסמה',
    passwordPlaceholder: '••••••••',
    signInButton: 'התחברות',
    registerButton: 'יצירת חשבון חדש',
    comingSoonHint: 'אימות Firebase מלא יחובר באבן דרך 2',
  },
  pairing: {
    title: 'חיבור זוגי',
    subtitle: 'צרו חדר פרטי משותף באמצעות קוד הזמנה בן 6 תווים',
    inviteTab: 'הזמנת בן/בת זוג',
    joinTab: 'יש לי קוד הזמנה',
    yourCodeLabel: 'קוד ההזמנה שלכם',
    shareWhatsApp: 'שיתוף הזמנה בוואטסאפ',
    shareMessageTemplate:
      'היי, פתחתי לנו יומן זוגי ב-LuvSpot 😉 הקוד לחיבור הוא: ',
    enterCodeLabel: 'הזינו קוד בן 6 תווים',
    enterCodePlaceholder: 'LUV429',
    joinButton: 'התחברות ליומן הזוגי',
    waitingStatus: 'ממתינים להצטרפות בן/בת הזוג...',
    comingSoonHint: 'סנכרון חיבור בזמן אמת יחובר באבן דרך 2',
  },
  dashboard: {
    greetingPrefix: 'שלום,',
    connectedBadgePrefix: 'מחובר/ת ל',
    actionRequiredTitle: 'ממתין לאישור שלך',
    approveAction: 'מאשר/ת בכיף ✓',
    rescheduleAction: 'בוא/י נזיז שעה 🕒',
    nextAppointmentLabel: 'התור הקרוב שלכם',
    emptyState: 'היומן פנוי כרגע. זה הזמן לשריין ספוט מפנק.',
    bookNewCta: '+ שריין/י תור חדש',
    previewNavTitle: 'תצוגה מקדימה של מסכי LuvSpot (אבן דרך 1)',
  },
  booking: {
    wizardTitle: 'שריון ספוט חדש',
    step1Title: 'מתי נוח לך?',
    step2Title: 'מה בתפריט?',
    step3Title: 'תוספות וסיכום התור',
    customTimeButton: 'שעה מותאמת אישית',
    customRequestCard: '+ בקשה מותאמת אישית',
    notesPlaceholder: 'הערה קצרה לבן/בת הזוג...',
    ticketPreviewTitle: 'כרטיס ההזמנה שלכם',
    submitButton: 'שלח/י הזמנה לתור',
    nextStep: 'המשך',
    prevStep: 'חזרה',
    detailsTitle: 'פרטי התור',
    acceptButton: 'מאשר/ת בכיף',
    proposeNewTimeButton: 'הצעת שעה חדשה',
    cancelButton: 'ביטול תור',
  },
  history: {
    title: 'היסטוריית תורים',
    subtitle: 'רגעים משותפים שכבר שוריינו והושלמו',
    emptyState: 'עדיין אין תורים שהושלמו. התור הראשון שלכם מחכה ביומן.',
  },
  settings: {
    title: 'הגדרות ופרטיות',
    subtitle: 'שליטה מלאה בדיסקרטיות, אבטחה וחיבור הזוגי',
    privacySection: 'פרטיות ואבטחה',
    discreetTitle: 'התראות דיסקרטיות',
    discreetSubtitle:
      "כשמופעל, ההתראה תוצג כ-'LuvSpot: עדכון חדש ביומן' ללא פרטים מזהים.",
    biometricTitle: 'נעילה ביומטרית (Face ID / טביעת אצבע)',
    biometricSubtitle: 'דרישת אימות ביומטרי בכל פתיחה של האפליקציה.',
    accountSection: 'ניהול חיבור וחשבון',
    unpairButton: 'ניתוק חיבור זוגי',
    deleteAccountButton: 'מחיקת חשבון לצמיתות',
  },
} as const;

export const STRINGS = STRINGS_HE;
