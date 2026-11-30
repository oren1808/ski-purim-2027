/**
 * גיליון ההצבעות של סקי פורים 2027.
 * התקנה: ראו README.md, סעיף "הצבעות".
 * כל אישור הגעה נשמר כשורה חדשה בגיליון "votes". שם המשפחה חופשי, והאתר מציג את השורה האחרונה של כל שם.
 * האתר עובד גם עם הגרסה הישנה (רשימת משפחות קבועה): במקרה כזה השם נשמר רק בעמודת ההערה.
 */
const SHEET = 'votes';

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(['ts', 'time', 'family', 'choices', 'comment']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const rows = sheet_().getDataRange().getValues().slice(1);
  const votes = rows.map(r => ({ ts: Number(r[0]), family: String(r[2]), choices: JSON.parse(r[3] || '{}'), comment: String(r[4] || '') }));
  return json_({ ok: true, votes: votes });
}

function doPost(e) {
  try {
    const v = JSON.parse(e.postData.contents);
    const family = String(v.family || '').trim().slice(0, 60);
    if (!family) return json_({ ok: false, error: 'missing family' });
    const allowed = { fav: 1, ok: 1, no: 1 };
    const choices = {};
    Object.keys(v.choices || {}).slice(0, 50).forEach(k => { if (allowed[v.choices[k]]) choices[String(k).slice(0, 60)] = v.choices[k]; });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([Date.now(), new Date(), family, JSON.stringify(choices), String(v.comment || '').slice(0, 500)]);
    } finally { lock.releaseLock(); }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
