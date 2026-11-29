# סקי פורים 2027

אתר סטטי (HTML/CSS/JS בלבד, בלי build) להשוואת חלופות לטיול הסקי של פורים 2027 ולהצבעה של המשפחות.

## עדכון הצעות
כל הנתונים נמצאים ב-[`data/offers.js`](data/offers.js): משפחות, הצעות, תוספות ונושאים פתוחים.
כדי להוסיף הצעה מעתיקים בלוק בתוך `OFFERS` ומשנים את השדות. העלויות, הגרף והטבלאות מחושבים לבד.

## הצבעות (Google Sheet + Apps Script, חינם)
מחובר: `votesApi` ב-`data/offers.js` מצביע על פרויקט Apps Script עצמאי בשם "Ski Purim 2027 votes", שכותב לגיליון דרך `SpreadsheetApp.openById(...)` במקום `getActiveSpreadsheet()`. חוץ מזה הקוד זהה ל-`apps-script/Code.gs`.

עד שמחברים גיליון, האתר במצב הדגמה וההצבעה נשמרת רק בדפדפן.

1. פותחים Google Sheet חדש, למשל "סקי פורים 2027 – הצבעות".
2. בתפריט: **Extensions → Apps Script**. מוחקים את מה שיש ומדביקים את התוכן של [`apps-script/Code.gs`](apps-script/Code.gs). שומרים.
3. **Deploy → New deployment** → סוג **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. מאשרים את ההרשאות (גוגל יציג אזהרה "unverified app": Advanced → Go to project).
5. מעתיקים את ה-URL שמסתיים ב-`/exec` ומדביקים אותו ב-`votesApi` בראש `data/offers.js`.

כל הצבעה נשמרת כשורה בלשונית `votes`. האתר מציג את ההצבעה האחרונה של כל משפחה. אין סיסמה: כל מי שיש לו את הקישור יכול להצביע בשם כל משפחה, וזה מספיק לקבוצה של חברים.

## אחסון: GitHub Pages
Settings → Pages → Source: **Deploy from a branch**, Branch: `main`, תיקייה `/ (root)`.

## דומיין משלך
מומלץ תת-דומיין (למשל `ski.brandt.best`), כך שהאתר ב-Google Sites נשאר על הדומיין הראשי.

1. אצל ספק ה-DNS של הדומיין (Squarespace Domains אם הדומיין עבר מ-Google Domains, או Cloudflare/GoDaddy וכו') מוסיפים רשומה:
   - Type: `CNAME`, Host: `ski`, Value: `oren1808.github.io`
2. ב-GitHub: Settings → Pages → Custom domain → `ski.brandt.best` → Save. זה יוצר קובץ `CNAME` בריפו.
3. אחרי שה-DNS מתעדכן (דקות עד שעות) מסמנים **Enforce HTTPS**.

אם רוצים דווקא נתיב בתוך אתר ה-Google Sites (למשל דף "סקי"), אפשר להוסיף שם Embed → By URL עם כתובת האתר, אבל הצבעה בתוך iframe פחות נוחה בטלפון. תת-דומיין עדיף.
