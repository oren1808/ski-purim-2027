// ============================================================
//  נתוני הטיול. זה הקובץ היחיד שצריך לערוך.
//  להוספת הצעה: מעתיקים בלוק בתוך OFFERS, משנים id (באנגלית, ייחודי)
//  ומצביעים על אתר סקי קיים דרך resort. אתר חדש מוסיפים ל-RESORTS.
// ============================================================

window.TRIP = {
  title: "סקי פורים 2027",
  subtitle: "כל החלופות במקום אחד, עם מחיר, שלג והצבעה",
  purim: "2027-03-23",
  // כתובת ה-Web App של Google Apps Script (ראו README). ריק = הצבעות נשמרות רק בדפדפן.
  votesApi: "https://script.google.com/macros/s/AKfycbwrXmJGV3DwFvpdIOfzJS619c50J5Ea31AQL6UXwYQDOMrJAehxsmnK-N9fSOVqlLHSiA/exec",
  lastUpdated: "2026-11-29",
};

// מבוגרים / ילדים בכל משפחה
window.FAMILIES = [
  { id: "brandt",     name: "ברנט",       adults: 2, kids: 3 },
  { id: "binyamin",   name: "בניימין",    adults: 2, kids: 3 },
  { id: "jean",       name: "ז'אן",        adults: 2, kids: 3 },
  { id: "horowitz",   name: "הורביץ",     adults: 2, kids: 3 },
  { id: "harel-liz",  name: "הראל וליז",  adults: 2, kids: 3 },
  { id: "hermon",     name: "חרמון",      adults: 1, kids: 1 },
  { id: "israeli",    name: "ישראלי",     adults: 2, kids: 2 },
  { id: "yuval",      name: "יובל",       adults: 1, kids: 0 },
  { id: "blumenthal", name: "בלומנטל",    adults: 1, kids: 2 },
];

// הנחת עבודה (אורן, 29/11): ילד עולה כמו מבוגר, עד שיתקבלו מחירי ילדים.
window.KIDS_PRICE_FACTOR = 1;

// המרה לאירו לצורך השוואה בלבד (שער משוער)
window.FX = { EUR: 1, USD: 0.87 };

window.GROUPS = {
  week: "שבוע מלא, 7 לילות",
  short: "סופ\"ש ארוך, 3–4 לילות",
};

// הקריטריונים של אורן: אתר גבוה, שלג אמין בסוף מרץ, לא אתר קטן.
// lo/hi = הנקודה הנמוכה והפסגה (מ'), village = גובה הכפר, km = ק"מ מסלולים,
// fresh/days = ממוצע שלג טרי (ס"מ) וימי שלג במרץ, OnTheSnow 2012–2025,
// depth = עומק שלג במרץ (פסגה/תחתית), SNO. score = 1–5 (גובה + שלג + גודל).
// verdict: "pick" מומלץ, "ok" מתאים, "mid" גבולי, "no" לא עומד בקריטריונים.
const FR = ["#0055A4", "#FFFFFF", "#EF4135"];
const GE = { svg: '<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#E8112D"/><rect y="8" width="30" height="4" fill="#E8112D"/>' };
window.RESORTS = [
  {
    id: "val-thorens", name: "ואל טורנס", country: "צרפת", area: "Les 3 Vallées", flag: FR,
    lo: 2300, hi: 3230, village: 2300, km: 600, fresh: 99, days: 10, depth: "210/146", score: 5, verdict: "pick",
    about: "הכפר הגבוה ביותר באירופה, בלב שלושת העמקים, אזור הסקי הגדול בעולם. יוצאים לגלוש מהדלת וחוזרים על המגלשיים.",
    expect: "שלג חורפי גם בסוף מרץ. כל האתר מעל 2,000 מ', כך שגם המסלולים לכפר נשארים טובים.",
    risk: "גבוה וחשוף: ביום סוער קר וחסר ראות. רוב הדירות קטנות.",
    plus: "כמעט 100 ס\"מ שלג טרי במרץ בממוצע. גם העונה החלשה ביותר (2016/17) הביאה 495 ס\"מ.",
    snowSrc: "https://www.onthesnow.co.uk/northern-alps/val-thorens/historical-snowfall",
  },
  {
    id: "tignes", name: "טין / ואל דיזר", country: "צרפת", area: "Espace Killy", flag: FR,
    lo: 1550, hi: 3456, village: 2100, km: 300, fresh: 102, days: 9, depth: "141", score: 5, verdict: "ok",
    about: "שני כפרים מחוברים, עם קרחון הגרנד מוט שמגיע עד 3,456 מ'. אתר גדול ומגוון, עם הרבה מסלולים אדומים וכחולים רחבים.",
    expect: "שלג טוב לאורך כל מרץ, הכפר עצמו ב-2,100 מ'.",
    risk: "המסלולים לכיוון ואל דיזר נמוכים יותר, ואחר הצהריים השלג שם רך.",
    plus: "הכי הרבה שלג טרי במרץ ברשימה, 102 ס\"מ בממוצע. יש בו קלאב מד עם שיעורי סקי לילדים בעברית.",
    snowSrc: "https://www.onthesnow.co.uk/northern-alps/tignes/historical-snowfall.html",
  },
  {
    id: "les-arcs", name: "לה ארק", country: "צרפת", area: "Paradiski", flag: FR,
    lo: 1200, hi: 3226, village: 1950, km: 200, fresh: 63, days: 7, depth: "231/127", score: 4, verdict: "ok",
    about: "כמה כפרי סקי בגבהים שונים. הדירה בהצעה נמצאת ב-Arc 1950, כפר ללא מכוניות בגובה 1,950 מ'.",
    expect: "בסיס עמוק בסוף מרץ, וטוב מאוד מעל הכפר.",
    risk: "המסלולים התחתונים, עד 1,200 מ', יהיו אביביים ורטובים.",
    plus: "בתוספת של כ-€49 הפס פותח את כל Paradiski, 425 ק\"מ.",
    snowSrc: "https://www.onthesnow.co.uk/northern-alps/les-arcs-bourg-st-maurice/historical-snowfall.html",
  },
  {
    id: "tonale", name: "פאסו טונאלה", country: "איטליה", area: "Adamello Ski", flag: ["#009246", "#FFFFFF", "#CE2B37"],
    lo: 1121, hi: 3016, village: 1880, km: 100, fresh: 56, days: 3, depth: "312/74", score: 3, verdict: "mid",
    about: "כפר על מעבר הרים ב-1,880 מ', עם קרחון פרזנה מעליו. אתר בינוני בגודלו, נוח למשפחות ולמתחילים.",
    expect: "בפסגה בסיס עמוק, בחלק התחתון השלג דליל יותר.",
    risk: "רק 3 ימי שלג במרץ בממוצע, והיו עונות חלשות (2020 עד 2022).",
    plus: "ההצעה כוללת פנסיון מלא וספא, ולכן הכי פשוטה למשפחות.",
    snowSrc: "https://www.onthesnow.co.uk/trentino/pontedilegno-tonale-adamello-ski/historical-snowfall",
  },
  {
    id: "grandvalira", name: "גרנדווליירה", country: "אנדורה", area: "Grandvalira", flag: ["#10069F", "#FEDD00", "#D50032"],
    lo: 1710, hi: 2640, village: 1600, km: 210, fresh: 33, days: 4, depth: "102", score: 2, verdict: "no",
    about: "האתר הגדול בפירנאים. המלון בהצעה בקניו, אחד הכפרים לאורך העמק.",
    expect: "אתר גדול, אבל הפסגה נמוכה, ובסוף מרץ השלג תלוי מאוד בעונה.",
    risk: "היו עונות כמעט בלי שלג במרץ: 10 ס\"מ ב-2014/15, 23 ס\"מ ב-2020/21.",
    plus: "שבוע מלא עם חצי פנסיון ב-€1,699.",
    snowSrc: "https://www.onthesnow.co.uk/andorra/grandvalira/historical-snowfall",
  },
  {
    id: "gudauri", name: "גודאורי", country: "גאורגיה", area: "Gudauri", flag: GE,
    lo: 1990, hi: 3279, village: 2200, km: 70, fresh: null, days: null, depth: "62", score: 2, verdict: "no",
    about: "אתר גבוה בקווקז, כשלוש שעות נסיעה מטביליסי. פתוח ורחב, בלי הרבה עצים.",
    expect: "גבוה, אבל אין דיווחי שלג אמינים (OnTheSnow מראה כמעט אפס, כנראה בגלל דיווח חסר).",
    risk: "קטן לשבוע שלם, וההצעות הן רק ל-3–4 לילות.",
    plus: "זול: €959–1,409 לאדם לסופ\"ש ארוך, עם טיסה ישירה.",
    snowSrc: "https://www.onthesnow.co.uk/mtskheta-mtianeti-region/gudauri/historical-snowfall",
  },
  {
    id: "popova-shapka", name: "פופובה שאפקה", country: "מקדוניה", area: "Popova Shapka", flag: { svg: '<rect width="30" height="20" fill="#D20000"/><circle cx="15" cy="10" r="4" fill="#FFE600"/>' },
    lo: null, hi: null, village: null, km: null, fresh: null, days: null, depth: null, score: null, verdict: "no",
    about: "אתר קטן בהרי שאר, ליד טטובו. עוד לא בדקנו נתוני שלג.",
    expect: "", risk: "אתר קטן, ומחיר גבוה ל-4 לילות.", plus: "", snowSrc: "",
  },
];

// resort = id מתוך RESORTS. group = week / short. currency: "EUR" (ברירת מחדל) או "USD".
// source: "email" = הצעה שקיבלנו במייל, "agent-site" = אתר של סוכן, "online" = מחיר מפורסם באתר.
// sourceText = מאיפה ההצעה, link = קישור למקור (אם יש).
const SKIDEAL_EMAIL = "מייל הצעת מחיר מ-Skideal (עומר זילברברג), 29.11.2026, ל-20 נוסעים";
window.OFFERS = [
  {
    id: "vt-tikal", resort: "val-thorens", group: "week", source: "agent-site", agent: "Skideal",
    name: "Residence Tikal", lodging: "דירה ל-6", board: "ללא ארוחות", boardLevel: 0,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "",
    pricePerPerson: 1699, priceNote: "לאדם, 6 בדירה",
    includes: ["טיסה", "העברות", "7 לילות", "סקי פס 6 ימים"],
    highlights: ["השלג הכי אמין מכל ההצעות", "הזולה מבין השבוע המלא"],
    concerns: ["אין ארוחות", "6 בדירה"],
    validUntil: "", sourceText: "אתר Skideal, עמוד ואל טורנס (נבדק 29.11.2026)", link: "https://www.skideal.co.il/site/val-thorens/",
  },
  {
    id: "vt-kashmir-apt", resort: "val-thorens", group: "week", source: "agent-site", agent: "Skideal",
    name: "Residence Kashmir", lodging: "דירה ל-4, ספא", board: "ללא ארוחות", boardLevel: 0,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "",
    pricePerPerson: 2099, priceNote: "לאדם, 4 בדירה",
    includes: ["טיסה", "העברות", "7 לילות", "סקי פס 6 ימים", "ספא"],
    highlights: ["דירה קטנה יותר, פרטיות למשפחה"], concerns: ["אין ארוחות"],
    validUntil: "", sourceText: "אתר Skideal, עמוד ואל טורנס (נבדק 29.11.2026)", link: "https://www.skideal.co.il/site/val-thorens/",
  },
  {
    id: "vt-kashmir-hotel", resort: "val-thorens", group: "week", source: "agent-site", agent: "Skideal",
    name: "Hotel Kashmir 4*", lodging: "מלון 4*, ספא", board: "ארוחת בוקר", boardLevel: 1,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "",
    pricePerPerson: 2399, priceNote: "לאדם בחדר זוגי",
    includes: ["טיסה", "העברות", "7 לילות", "ארוחת בוקר", "סקי פס 6 ימים", "ספא"],
    highlights: ["מלון, לא דירה"], concerns: ["היקרה מכל ההצעות"],
    validUntil: "", sourceText: "אתר Skideal, עמוד ואל טורנס (נבדק 29.11.2026)", link: "https://www.skideal.co.il/site/val-thorens/",
  },
  {
    id: "tignes-ynycio", resort: "tignes", group: "week", source: "agent-site", agent: "Skideal",
    name: "Ynycio", lodging: "דירה ל-6", board: "ללא ארוחות", boardLevel: 0,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "",
    pricePerPerson: 2099, priceNote: "לאדם, 6 בדירה",
    includes: ["טיסה", "העברות", "7 לילות", "סקי פס 6 ימים"],
    highlights: [], concerns: ["אין ארוחות"],
    validUntil: "", sourceText: "אתר Skideal, עמוד טין (נבדק 29.11.2026)", link: "https://www.skideal.co.il/site/tignes/",
  },
  {
    id: "tignes-taos", resort: "tignes", group: "week", source: "agent-site", agent: "Skideal",
    name: "Le Taos", lodging: "דירה ל-4, ספא", board: "ללא ארוחות", boardLevel: 0,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "",
    pricePerPerson: 2199, priceNote: "לאדם, 4 בדירה",
    includes: ["טיסה", "העברות", "7 לילות", "סקי פס 6 ימים", "ספא"],
    highlights: [], concerns: ["אין ארוחות"],
    validUntil: "", sourceText: "אתר Skideal, עמוד טין (נבדק 29.11.2026)", link: "https://www.skideal.co.il/site/tignes/",
  },
  {
    id: "les-arcs", resort: "les-arcs", group: "week", source: "email", agent: "Skideal",
    name: "Premium 1950", lodging: "דירות ל-4 עד 6", board: "ללא ארוחות", boardLevel: 0,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "גרנובל (אולי ליון)",
    pricePerPerson: 1949, priceRange: [1839, 2059],
    priceNote: "€2,059 / €1,949 / €1,839 לאדם, ב-4 / 5 / 6 בדירה. החישוב לפי 5 בדירה",
    includes: ["טיסה", "העברות", "7 לילות", "סקי פס 6 ימים"],
    highlights: ["כפר בלי מכוניות, גלישה עד הדלת"],
    concerns: ["אין ארוחות", "שדה התעופה עוד לא סגור"],
    validUntil: "2026-12-02", sourceText: SKIDEAL_EMAIL, link: "",
  },
  {
    id: "passo-tonale", resort: "tonale", group: "week", source: "email", agent: "Skideal",
    name: "Hotel Miramonti 4*", lodging: "מלון 4*, ספא", board: "פנסיון מלא", boardLevel: 3,
    dates: { from: "2027-03-20", to: "2027-03-27" }, nights: 7, airport: "ברגמו",
    pricePerPerson: 1999, priceNote: "לאדם בחדר זוגי",
    includes: ["טיסה", "העברות", "7 לילות", "פנסיון מלא", "ספא", "סקי פס 6 ימים"],
    highlights: ["פנסיון מלא, לא צריך לבשל", "ספא במלון"],
    concerns: ["שלג גבולי לסוף מרץ", "אתר בינוני בגודלו"],
    validUntil: "2026-12-02", sourceText: SKIDEAL_EMAIL, link: "",
  },
  {
    id: "canillo", resort: "grandvalira", group: "week", source: "email", agent: "Skideal",
    name: "Ski Plaza, קניו", lodging: "מלון", board: "חצי פנסיון", boardLevel: 2,
    dates: { from: "2027-03-19", to: "2027-03-26" }, nights: 7, airport: "ברצלונה",
    pricePerPerson: 1699, priceNote: "לאדם בחדר זוגי",
    includes: ["טיסה", "העברות", "7 לילות", "חצי פנסיון", "סקי פס"],
    highlights: ["שבוע מלא עם חצי פנסיון במחיר הנמוך ביותר"],
    concerns: ["האתר נמוך, שלג לא אמין בסוף מרץ", "העברה של כ-3 שעות מברצלונה"],
    validUntil: "2026-12-02", sourceText: SKIDEAL_EMAIL, link: "",
  },
  {
    id: "gudauri-takeabreak", resort: "gudauri", group: "short", source: "online", agent: "Take A Break",
    name: "Gudauri Inn 5*", lodging: "מלון 5*, כשר, ספא", board: "חצי פנסיון", boardLevel: 2,
    dates: { from: "2027-03-21", to: "2027-03-25" }, nights: 4, airport: "טביליסי, טיסה ישירה",
    pricePerPerson: 1409, currency: "USD", priceNote: "לאדם בחדר זוגי, מחיר מפורסם באתר",
    includes: ["טיסה ישירה", "העברות", "4 לילות", "חצי פנסיון", "סקי פס 4 ימים", "ספא"],
    highlights: ["כשר", "כולל את פורים עצמו"], concerns: ["רק 4 לילות", "מחיר בדולרים"],
    validUntil: "", sourceText: "אתר Take A Break, עמוד סקי (נבדק 29.11.2026)", link: "https://takebreaktravel.com/ski",
  },
  {
    id: "gudauri-ophir", resort: "gudauri", group: "short", source: "online", agent: "אופיר טורס",
    name: "Montisio Boutique", lodging: "מלון בוטיק", board: "ארוחת בוקר", boardLevel: 1,
    dates: { from: "2027-03-18", to: "2027-03-22" }, nights: 3, airport: "טביליסי",
    pricePerPerson: 1121, priceNote: "לאדם בחדר זוגי, מחיר מפורסם באתר",
    includes: ["טיסה", "העברות", "3 לילות", "ארוחת בוקר"],
    highlights: [], concerns: ["סקי פס לא כלול", "חוזרים לפני פורים"],
    validUntil: "", sourceText: "אתר אופיר טורס, דילים לסקי (נבדק 29.11.2026)", link: "https://www.ophirtours.co.il/ski/skideals.html",
  },
  {
    id: "gudauri-ayala", resort: "gudauri", group: "short", source: "online", agent: "איילה",
    name: "New Gudauri", lodging: "סטודיו", board: "ללא ארוחות", boardLevel: 0,
    dates: { from: "2027-03-19", to: "2027-03-22" }, nights: 3, airport: "טביליסי, אל על",
    pricePerPerson: 959, priceNote: "לאדם בחדר זוגי, מחיר מפורסם באתר",
    includes: ["טיסת אל על", "העברות", "3 לילות", "סקי פס"],
    highlights: ["המחיר הנמוך ביותר"], concerns: ["רק 3 לילות", "סטודיו בלי ארוחות", "חוזרים לפני פורים"],
    validUntil: "", sourceText: "אתר איילה, חבילות סקי (נבדק 29.11.2026)", link: "https://www.ayala.co.il/packages/ski.html",
  },
  {
    id: "macedonia-ophir", resort: "popova-shapka", group: "short", source: "online", agent: "אופיר טורס",
    name: "Arena Teteks Spa", lodging: "מלון, ספא", board: "חצי פנסיון", boardLevel: 2,
    dates: { from: "2027-03-23", to: "2027-03-28" }, nights: 4, airport: "סקופיה",
    pricePerPerson: 2027, priceNote: "לאדם בחדר זוגי, מחיר מפורסם באתר",
    includes: ["טיסה", "העברות", "4 לילות", "חצי פנסיון"],
    highlights: [], concerns: ["יקר ל-4 לילות", "סקי פס לא מצוין"],
    validUntil: "", sourceText: "אתר אופיר טורס, דילים לסקי (נבדק 29.11.2026)", link: "https://www.ophirtours.co.il/ski/skideals.html",
  },
];

// תוספות להצעות של Skideal
window.ADDONS = [
  { name: "השכרת ציוד", price: 99, unit: "לאדם" },
  { name: "קייטנת סקי בעברית, גילאי 7–12", price: 649, unit: "לילד" },
  { name: "קייטנת סקי בעברית, גילאי 4–6", price: 949, unit: "לילד" },
];

// "מה עוד פתוח": urgent: true מסמן במסגרת אדומה
window.OPEN_ITEMS = [
  { title: "לשריין לפני 2/12", text: "שלוש ההצעות שקיבלנו במייל מ-Skideal בתוקף עד 2/12. אם יש רוב, אורן מבקש מעומר לשריין.", urgent: true },
  { title: "קלאב מד טין / ואל טורנס", text: "הכל כלול, ושיעורי סקי לילדים בעברית מ-21/3. המחיר רק בהצעה, ביקשנו." },
  { title: "מחירי ילדים", text: "בינתיים ילד מחושב כמו מבוגר. ביקשנו מחירים לפי גיל." },
  { title: "גילאי הילדים", text: "צריך כדי לתמחר קייטנת סקי (4–6 או 7–12)." },
];
