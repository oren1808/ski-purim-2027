// ============================================================
//  נתוני הטיול. זה הקובץ היחיד שצריך לערוך.
// ============================================================

window.TRIP = {
  title: "סקי פורים 2027",
  // סוף ההרשמה: יום שישי 4.12.2026 בשעה 14:00 שעון ישראל (המשרד של Skideal נסגר ב-14:00 בשישי)
  deadline: "2026-12-04T14:00:00+02:00",
  // כתובת ה-Web App של Google Apps Script. ריק = נשמר רק בדפדפן.
  votesApi: "https://script.google.com/macros/s/AKfycbwrXmJGV3DwFvpdIOfzJS619c50J5Ea31AQL6UXwYQDOMrJAehxsmnK-N9fSOVqlLHSiA/exec",
  lastUpdated: "2026-12-02",
};

window.AGENT = {
  name: "בבי לוי",
  role: "מומחה סקי ב-Skideal",
  phoneDisplay: "058-611-0500",
  whatsapp: "972586110500",
  email: "Babi@skideal.co.il",
};

window.DEAL = {
  id: "3bjpCYitTUc50tL8",
  quoteUrl: "https://www.skideal.co.il/Quotes?quote_id=3bjpCYitTUc50tL8",
  receivedNote: "הצעת מחיר מ-Skideal (בבי לוי), 30.11.2026",
  country: "אוסטריה",
  resort: "מאירהופן, אוסטריה",
  town: "מאירהופן",
  valley: "עמק הצילרטל",
  hotel: "Sport Hotel Manni",
  hotelUrl: "https://www.skideal.co.il/hotel/sport-hotel-manni/",
  skiArea: "Super Zillertal",
  skiAreaUrl: "https://www.mayrhofen.at/en/winter/skiing",
  km: 487, lo: 630, hi: 3250,
  from: "2027-03-19", to: "2027-03-26", nights: 7,
  listPrice: 2349,
  discount: 50,
  price: 2299,
  priceNote: "לנוסע מעל גיל 12, בחדר זוגי",
  cityTax: 2.2,
  rental: 99,
  photos: {
    hero: "https://images.contenthub.dev/390osprlshgj/dfad147b10b7e2f6f66aaf7c566886e4/mbb_mountopolis_winter_neu_2025_ski_friends%20(2).jpg?fm=jpg&fl=progressive&f=center&fit=fill&q=70&h=1000&w=1600",
    kids: "https://images.contenthub.dev/390osprlshgj/4e47b5daa12946f907d2702e97db9414/mbb_mountopolis_winter_neu_2025_kinderland_penken.jpg?fm=jpg&fl=progressive&fit=fill&q=60&h=500&w=900",
    ahorn: "https://images.contenthub.dev/390osprlshgj/6f18e2e24e2fb199e2a8c9da49f5f5fc/mbb_mountopolis_winter_neu_2025_familie_lift_ahorn.jpg?fm=jpg&fl=progressive&fit=fill&q=60&h=500&w=900",
    town: "https://www.skideal.co.il/app/uploads/2019/06/ski-deal-mayrhofen-8200.jpg",
    credit: "תמונות: Mayrhofen-Hippach Tourism, Skideal",
  },
  flightsTo: "אינסברוק או מינכן",
  flights: [
    { dir: "הלוך", date: "2027-03-19", from: "תל אביב", to: "אינסברוק / מינכן" },
    { dir: "חזור", date: "2027-03-26", from: "אינסברוק / מינכן", to: "תל אביב" },
  ],
  includes: [
    "טיסה ישירה לאינסברוק או מינכן במטוס הסקי של Skideal",
    "הטסת ציוד סקי חינם: 25 ק\"ג כבודה כולל ציוד, ועוד תיק גב עד 5 ק\"ג",
    "מיסי נמל וביטחון",
    "העברות מהשדה למלון וחזרה",
    "7 לילות במלון הספא Sport Hotel Manni",
    "ארוחות בוקר",
    "ספא חינם: בריכה וג'קוזי חיצוניים, סאונות וחדר כושר",
    "סקי פס מורחב Super Zillertal ל-6 ימים",
    "מלווה של Skideal באתר כל השבוע, ואפליקציית Skideal",
  ],
  excludes: [
    { t: "מס תיירות עירוני", v: "€2.20 לאדם ללילה, משלמים במלון" },
    { t: "השכרת ציוד סקי או סנובורד ל-6 ימים", v: "€99" },
    { t: "שיעורי סקי, מתחילים (22 שעות) או מתקדמים (20 שעות)", v: "€269" },
    { t: "שיעורי סנובורד, מתחילים / מתקדמים", v: "€199 / €179" },
    { t: "קייטנת סקי בעברית לילדים (בתאריכים נבחרים)", v: "€949 / €649" },
    { t: "ארוחות ערב", v: "במסעדות בעיר" },
    { t: "מחיר לילדים עד גיל 12, חדר יחיד", v: "דרך בבי" },
  ],
  fine: [
    "ההצעה תקפה ל-3 ימים או עד גמר המלאי, וכפופה לזמינות.",
    "פרטי הטיסה (חברה, יעד, שעות) עשויים להשתנות לפי חברות התעופה.",
    "המחיר הוא לנוסע מעל גיל 12 בחדר זוגי, ומותנה בתפוסה זוגית.",
    "ההנחה של €50 לאדם ניתנה לקבוצה שלנו. אין כפל מבצעים והנחות.",
  ],
};
