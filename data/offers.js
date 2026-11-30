// ============================================================
//  נתוני הטיול. זה הקובץ היחיד שצריך לערוך.
// ============================================================

window.TRIP = {
  title: "סקי פורים 2027",
  // סוף ההרשמה: יום שישי 4.12.2026 בשעה 14:00 שעון ישראל (המשרד של Skideal נסגר ב-14:00 בשישי)
  deadline: "2026-12-04T14:00:00+02:00",
  // כתובת ה-Web App של Google Apps Script. ריק = נשמר רק בדפדפן.
  votesApi: "https://script.google.com/macros/s/AKfycbwrXmJGV3DwFvpdIOfzJS619c50J5Ea31AQL6UXwYQDOMrJAehxsmnK-N9fSOVqlLHSiA/exec",
  lastUpdated: "2026-11-30",
};

window.AGENT = {
  name: "בבי לוי",
  role: "מומחה סקי ב-Skideal",
  phoneDisplay: "058-611-0500",
  whatsapp: "972586110500",
  email: "Babi@skideal.co.il",
};

window.DEAL = {
  id: "4HVZNTA17fgP93SG",
  quoteUrl: "https://www.skideal.co.il/Quotes?quote_id=4HVZNTA17fgP93SG",
  receivedNote: "הצעת מחיר מ-Skideal (בבי לוי), 30.11.2026",
  resort: "קניו, אנדורה",
  hotel: "Ski Plaza Hotel & Wellness",
  hotelUrl: "https://www.skideal.co.il/hotel/ski-plaza-hotel-wellness/",
  skiArea: "Grandvalira",
  skiAreaUrl: "https://www.grandvalira.com/",
  km: 210, lo: 1710, hi: 2640,
  from: "2027-03-19", to: "2027-03-26", nights: 7,
  price: 1699,
  priceNote: "לנוסע מעל גיל 12, בחדר סטנדרטי לשניים",
  flights: [
    { dir: "הלוך", date: "2027-03-19", dep: "10:05", from: "תל אביב", to: "ברצלונה" },
    { dir: "חזור", date: "2027-03-26", dep: "14:45", from: "ברצלונה", to: "תל אביב" },
  ],
  includes: [
    "טיסה ישירה לברצלונה במטוס של Skideal",
    "כבודה עד 25 ק\"ג כולל ציוד סקי או סנובורד, ועוד תיק גב עד 5 ק\"ג",
    "מיסי נמל וביטחון",
    "העברות מהשדה למלון וחזרה",
    "7 לילות במלון Ski Plaza Hotel & Wellness",
    "חצי פנסיון: ארוחות בוקר וערב",
    "סקי פס ל-6 ימים ב-Grandvalira, 210 ק\"מ מסלולים",
  ],
  excludes: [
    { t: "מס תיירות עירוני", v: "€2.09 לאדם ללילה, משלמים במלון" },
    { t: "ספא במלון", v: "€15 ליום" },
    { t: "השכרת ציוד סקי או סנובורד ל-6 ימים", v: "€99" },
    { t: "חדר יחיד", v: "מחיר דרך בבי" },
    { t: "מחיר לילדים עד גיל 12", v: "דרך בבי" },
  ],
  fine: [
    "ההצעה תקפה ל-3 ימים או עד גמר המלאי, וכפופה לזמינות.",
    "פרטי הטיסה (חברה, יעד, שעות) עשויים להשתנות לפי חברות התעופה.",
    "המחיר הוא לנוסע מעל גיל 12 בחדר זוגי, ומותנה בתפוסה זוגית.",
    "אין כפל מבצעים והנחות.",
  ],
};
