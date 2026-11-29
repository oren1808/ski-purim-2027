(function () {
  "use strict";
  const T = window.TRIP, FAM = window.FAMILIES, OFF = window.OFFERS, FX = window.FX || { EUR: 1 };
  const GROUPS = window.GROUPS || {}, ADD = window.ADDONS || [], RES = window.RESORTS || [];
  const KF = window.KIDS_PRICE_FACTOR == null ? 1 : window.KIDS_PRICE_FACTOR;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SYM = { EUR: "€", USD: "$" };
  const money = (n, cur) => `<bdi dir="ltr">${SYM[cur || "EUR"] || ""}${Math.round(n).toLocaleString("en-US")}</bdi>`;
  const toEur = (n, cur) => n * (FX[cur || "EUR"] || 1);
  const num = (n) => Number(n).toLocaleString("en-US");
  const dm = (iso) => { const d = new Date(iso + "T12:00:00"); return `${d.getDate()}.${d.getMonth() + 1}`; };
  const DOW = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const dow = (iso) => DOW[new Date(iso + "T12:00:00").getDay()];
  const range = (o) => `<bdi dir="ltr">${dm(o.dates.from)}–${dm(o.dates.to)}</bdi>`;
  const BOARD_TAG = ["", "acc", "ok", "ok"];

  /* ---------------- data helpers ---------------- */
  const RMAP = Object.fromEntries(RES.map((r) => [r.id, r]));
  const res = (o) => RMAP[o.resort] || { name: o.resort, country: "", verdict: "", score: null };
  const title = (o) => `${res(o).name}, ${o.name}`;
  const oname = (o) => `<bdi class="w">${esc(o.name)}</bdi>`;
  const titleH = (o) => `${esc(res(o).name)}, ${oname(o)}`;
  const adults = FAM.reduce((a, f) => a + f.adults, 0);
  const kids = FAM.reduce((a, f) => a + f.kids, 0);
  const people = adults + kids;

  const flag = (r) => {
    let inner;
    if (r.flag && r.flag.svg) inner = r.flag.svg;
    else if (Array.isArray(r.flag)) inner = r.flag.map((c, i) => `<rect x="${i * 10}" width="10" height="20" fill="${esc(c)}"/>`).join("");
    else return "";
    return `<svg class="flagi" viewBox="0 0 30 20" role="img" aria-label="${esc(r.country)}">${inner}</svg>`;
  };
  const FLK = '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const flakes = (n) => n == null ? '<span class="tiny">אין נתוני שלג</span>' : `<span class="flakes" role="img" aria-label="שלג: ${n} מתוך 5">${[1, 2, 3, 4, 5].map((i) => `<svg class="flk${i > n ? " off" : ""}" viewBox="0 0 24 24" aria-hidden="true">${FLK}</svg>`).join("")}</span>`;
  const VERDICT = { pick: "מומלץ", ok: "מתאים", mid: "גבולי", no: "לא עומד בקריטריונים" };
  const verdict = (r) => (r.verdict ? `<span class="verdict ${r.verdict}">${VERDICT[r.verdict]}</span>` : "");

  /* ---------------- price view ---------------- */
  const VK = "ski2027-view3";
  // mode "person" = price per person; "party" = for `a` adults and `k` kids. kidPct = kid price as % of adult.
  let view = { mode: "party", a: 2, k: 3, kidPct: Math.round(KF * 100), group: "all", sort: "price" };
  try { const v = JSON.parse(localStorage.getItem(VK) || "null"); if (v && v.mode) view = Object.assign(view, v); } catch (e) {}
  const kf = () => view.kidPct / 100;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n | 0));
  const isParty = () => view.mode === "party" && view.a + view.k > 0;
  const partyCost = (o) => o.pricePerPerson * (view.a + view.k * kf());
  const famCost = (f, o) => o.pricePerPerson * (f.adults + f.kids * kf());
  const groupCost = (o) => FAM.reduce((a, f) => a + famCost(f, o), 0);
  const viewPrice = (o) => (isParty() ? partyCost(o) : o.pricePerPerson);
  const viewEur = (o) => toEur(viewPrice(o), o.currency);
  const perNightEur = (o) => toEur(o.pricePerPerson, o.currency) / (o.nights || 1);
  const partyName = () => `${view.a} מבוגרים${view.k ? ` ו-${view.k} ילדים` : ""}`;
  const viewLabel = () => (isParty() ? `ל-${partyName()}` : "לאדם בחדר זוגי");
  const visible = (o) => view.group === "all" || o.group === view.group;
  const sorter = (a, b) => view.sort === "snow"
    ? (res(b).score || 0) - (res(a).score || 0) || viewEur(a) - viewEur(b)
    : viewEur(a) - viewEur(b);

  function setView(patch) {
    Object.assign(view, patch);
    view.a = clamp(view.a, 0, 40); view.k = clamp(view.k, 0, 40); view.kidPct = clamp(view.kidPct, 0, 100);
    try { localStorage.setItem(VK, JSON.stringify(view)); } catch (e) {}
    renderHeader(); renderKpis(); renderCompare(); renderResorts(); renderOffers(); renderFamilies();
  }

  /* ---------------- votes storage ---------------- */
  const LS = "ski2027-votes";
  const api = (T.votesApi || "").trim();
  let votes = {}; // familyId -> {family, choices:{offerId:'fav'|'ok'|'no'}, comment, ts}
  function lsGet() { try { return JSON.parse(localStorage.getItem(LS) || "{}"); } catch (e) { return {}; } }
  function lsSet(v) { try { localStorage.setItem(LS, JSON.stringify(v)); } catch (e) {} }
  async function loadVotes() {
    if (!api) { votes = lsGet(); return; }
    const r = await fetch(api + (api.includes("?") ? "&" : "?") + "action=list&t=" + Date.now());
    const j = await r.json();
    votes = {};
    (j.votes || []).forEach((v) => { if (!votes[v.family] || votes[v.family].ts < v.ts) votes[v.family] = v; });
  }
  async function saveVote(v) {
    if (!api) { votes[v.family] = v; lsSet(votes); return; }
    // text/plain avoids a CORS preflight, which Apps Script does not answer
    const r = await fetch(api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(v) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "save failed");
    votes[v.family] = v;
  }
  function tally(oid) {
    const t = { fav: 0, ok: 0, no: 0 };
    Object.values(votes).forEach((v) => { const c = v.choices && v.choices[oid]; if (t[c] != null) t[c]++; });
    t.score = t.fav * 3 + t.ok - t.no * 2;
    return t;
  }
  function leader() {
    if (!Object.keys(votes).length) return null;
    const ranked = OFF.map((o) => ({ o, t: tally(o.id) })).sort((a, b) => b.t.score - a.t.score || b.t.fav - a.t.fav);
    return ranked[0].t.score > 0 ? ranked[0] : null;
  }

  /* ---------------- header & kpis ---------------- */
  function renderHeader() {
    document.title = T.title;
    $("title").textContent = T.title;
    $("subtitle").textContent = T.subtitle;
    $("eyebrow").innerHTML = `פורים <bdi dir="ltr">${dm(T.purim)}.${T.purim.slice(0, 4)}</bdi> · עודכן <bdi dir="ltr">${dm(T.lastUpdated)}.${T.lastUpdated.slice(0, 4)}</bdi>`;
    $("chips").innerHTML = [
      `<span class="chip"><b>${FAM.length} משפחות</b> · ${people} נוסעים</span>`,
      `<span class="chip">${adults} מבוגרים, ${kids} ילדים</span>`,
      `<span class="chip"><b>${OFF.length} הצעות</b> ב-${new Set(OFF.map((o) => o.resort)).size} אתרים</span>`,
    ].join("");
  }

  function renderKpis() {
    const vis = OFF.filter(visible);
    const cheapest = (vis.length ? vis : OFF).slice().sort((a, b) => viewEur(a) - viewEur(b))[0];
    const picks = OFF.filter((o) => res(o).verdict === "pick").sort((a, b) => viewEur(a) - viewEur(b));
    const pick = picks[0];
    const voted = Object.keys(votes).length;
    const L = leader();
    $("kpis").innerHTML = `
      <a class="kpi ok" href="#offer-${esc(cheapest.id)}"><span class="l">הכי זול</span><span class="n num">${money(viewEur(cheapest))}</span><span class="d">${titleH(cheapest)}, ${esc(viewLabel())}</span></a>
      ${pick ? `<a class="kpi snow" href="#r-${esc(pick.resort)}"><span class="l">הכי בטוח בשלג</span><span class="n">${esc(res(pick).name)}</span><span class="d">מ-${money(viewEur(pick))} ${esc(viewLabel())}</span></a>` : ""}
      <a class="kpi gold" href="#vote"><span class="l">מובילה בהצבעה</span><span class="n" style="font-size:20px;line-height:1.4">${L ? titleH(L.o) : "עוד אין"}</span><span class="d">${L ? `${L.t.fav} מועדפת, ${L.t.ok} מתאימה` : "מחכים להצבעות"}</span></a>
      <a class="kpi" href="#vote"><span class="l">משפחות שהצביעו</span><span class="n num">${voted}<small> מתוך ${FAM.length}</small></span><span class="d">${voted < FAM.length ? `חסרות ${FAM.length - voted}` : "כולם הצביעו"}</span></a>`;
  }

  function renderDeadline() {
    const dates = OFF.map((o) => o.validUntil).filter(Boolean).sort();
    if (!dates.length) { $("deadline").innerHTML = ""; return; }
    const d = dates[0];
    const days = Math.ceil((new Date(d + "T23:59:59") - new Date()) / 864e5);
    const exp = OFF.filter((o) => o.validUntil === d).map((o) => res(o).name).join(", ");
    $("deadline").innerHTML = `<div class="deadline${days <= 7 ? "" : " calm"}" role="note">
      <div class="n num">${Math.max(days, 0)}<small>${days === 1 ? "יום" : "ימים"}</small></div>
      <div>${days > 0 ? `<b>ההצעות שקיבלנו במייל בתוקף עד <bdi dir="ltr">${dm(d)}</bdi>.</b> ${esc(exp)}. כדי לשריין, כדאי שכל משפחה תצביע לפני כן.` : `<b>פג התוקף של ההצעות מהמייל (<bdi dir="ltr">${dm(d)}</bdi>).</b> ${esc(exp)}: צריך לבקש הצעה מעודכנת.`}</div></div>`;
  }

  /* ---------------- calculator + chart ---------------- */
  function renderCompare() {
    const hasUsd = OFF.some((o) => o.currency === "USD");
    $("compare-sub").innerHTML = `כל המחירים כוללים טיסה, העברות ולינה. באירו${hasUsd ? `, דולר לפי שער משוער <bdi dir="ltr">$1 = €${FX.USD}</bdi>` : ""}.`;
    const stepper = (key, label, val) => `<span class="stepper"><span class="sl">${label}</span><button type="button" data-step="${key}" data-d="-1" aria-label="פחות ${label}">−</button><output class="num" aria-live="polite">${val}</output><button type="button" data-step="${key}" data-d="1" aria-label="עוד ${label}">+</button></span>`;
    const sizes = [...new Map(FAM.map((f) => [`${f.adults}+${f.kids}`, f])).values()].sort((x, y) => y.adults + y.kids - x.adults - x.kids);
    $("viewbar").innerHTML = `
      <div class="vb-row"><span class="seg" role="group" aria-label="איך להציג מחירים"><button type="button" data-mode="party" aria-pressed="${isParty()}">לפי מספר נפשות</button><button type="button" data-mode="person" aria-pressed="${!isParty()}">לאדם בחדר זוגי</button></span></div>
      ${view.mode === "party" ? `<div class="panel calc">
        <div class="vb-row">${stepper("a", "מבוגרים", view.a)}${stepper("k", "ילדים", view.k)}
          <label class="kidpct">ילד = <input type="number" id="kidpct" min="0" max="100" step="5" value="${view.kidPct}" class="num" inputmode="numeric"> % ממבוגר</label></div>
        <div class="vb-row"><span class="tiny">מהיר:</span>
          ${sizes.map((f) => `<button type="button" class="chipbtn" data-a="${f.adults}" data-k="${f.kids}" aria-pressed="${f.adults === view.a && f.kids === view.k}">${f.adults}+${f.kids}</button>`).join("")}
          <button type="button" class="chipbtn" data-a="${adults}" data-k="${kids}" aria-pressed="${view.a === adults && view.k === kids}">כל הקבוצה (${people})</button>
        </div>
        <div class="tiny">${view.a + view.k} נפשות. ${view.kidPct === 100 ? "עד שיגיעו מחירי ילדים, ילד מחושב כמו מבוגר." : "מחיר הילד כאן הוא הערכה, עד שיגיעו מחירים מהסוכנים."}</div>
      </div>` : ""}`;
    $("filters").innerHTML = `<span class="lbl">הצגה</span>
      <span class="seg" role="group" aria-label="סינון"><button type="button" data-group="all" aria-pressed="${view.group === "all"}">הכל</button>${Object.keys(GROUPS).map((g) => `<button type="button" data-group="${g}" aria-pressed="${view.group === g}">${esc(GROUPS[g])}</button>`).join("")}</span>
      <span class="lbl">מיון</span>
      <span class="seg" role="group" aria-label="מיון"><button type="button" data-sort="price" aria-pressed="${view.sort === "price"}">מחיר</button><button type="button" data-sort="snow" aria-pressed="${view.sort === "snow"}">שלג</button></span>`;
    $("viewbar").querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => setView({ mode: b.dataset.mode })));
    $("viewbar").querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => setView({ [b.dataset.step]: view[b.dataset.step] + Number(b.dataset.d) })));
    $("viewbar").querySelectorAll(".chipbtn").forEach((b) => (b.onclick = () => setView({ a: Number(b.dataset.a), k: Number(b.dataset.k) })));
    if ($("kidpct")) $("kidpct").onchange = (e) => setView({ kidPct: Number(e.target.value) });
    $("filters").querySelectorAll("[data-group]").forEach((b) => (b.onclick = () => setView({ group: b.dataset.group })));
    $("filters").querySelectorAll("[data-sort]").forEach((b) => (b.onclick = () => setView({ sort: b.dataset.sort })));

    const vis = OFF.filter(visible);
    const max = Math.max(...vis.map(viewEur));
    const min = Math.min(...vis.map(viewEur));
    const keys = view.group === "all" ? Object.keys(GROUPS) : [view.group];
    let html = "";
    keys.forEach((g) => {
      const list = vis.filter((o) => o.group === g).sort(sorter);
      if (!list.length) return;
      const lo = Math.min(...list.map(viewEur)), hi = Math.max(...list.map(viewEur));
      html += `<div class="cgroup">${esc(GROUPS[g])} · <bdi dir="ltr">${money(lo)}–${money(hi)}</bdi> ${esc(viewLabel())}</div>`;
      list.forEach((o) => {
        const r = res(o), ve = viewEur(o);
        html += `<a class="crow${ve === min ? " best" : ""}${r.verdict === "no" ? " dim" : ""}" href="#offer-${esc(o.id)}">
          <span class="cname"><b>${flag(r)}${titleH(o)}</b><small>${range(o)} · ${o.nights} לילות · ${esc(o.board)} ${flakes(r.score)}</small></span>
          <span class="cbar" aria-hidden="true"><i style="width:${((ve / max) * 100).toFixed(1)}%"></i></span>
          <span class="ctot num">${money(viewPrice(o), o.currency)}<small>${money(perNightEur(o))} לאדם ללילה</small></span></a>`;
      });
    });
    $("cmp").innerHTML = html || '<div class="empty">אין הצעות בסינון הזה</div>';
  }

  /* ---------------- resorts ---------------- */
  function renderResorts() {
    const withData = RES.filter((r) => r.lo != null && OFF.some((o) => o.resort === r.id));
    const LO = 1000, HI = 3500, p = (x) => (((x - LO) / (HI - LO)) * 100).toFixed(1);
    $("elev").innerHTML = `<h3>מהנקודה הנמוכה עד הפסגה</h3>
      ${withData.slice().sort((a, b) => (b.score || 0) - (a.score || 0) || b.km - a.km).map((r) => `<a class="erow" href="#r-${esc(r.id)}">
        <span class="en"><b>${flag(r)}${esc(r.name)}</b><small>${num(r.km)} ק"מ מסלולים</small></span>
        <span class="etrack${r.verdict === "pick" ? " pick" : ""}"><b class="snowline" style="right:${p(2000)}%"></b><i style="right:${p(r.lo)}%;width:${(p(r.hi) - p(r.lo)).toFixed(1)}%"><span class="num">${num(r.lo)}</span><span class="num">${num(r.hi)}</span></i></span>
        <span class="esc">${flakes(r.score)}</span></a>`).join("")}
      <div class="erow" aria-hidden="true"><span></span><span class="eaxis num">${[1000, 1500, 2000, 2500, 3000, 3500].map((v) => `<span style="right:${p(v)}%">${num(v)}</span>`).join("")}</span><span></span></div>
      <p class="note">גובה במטרים. מעל הקו המקווקו (2,000 מ') השלג בסוף מרץ כמעט תמיד טוב.</p>`;

    const shown = RES.filter((r) => OFF.some((o) => o.resort === r.id));
    const order = { pick: 0, ok: 1, mid: 2, no: 3 };
    $("resort-cards").innerHTML = shown.slice().sort((a, b) => (order[a.verdict] ?? 9) - (order[b.verdict] ?? 9) || (b.score || 0) - (a.score || 0)).map((r) => {
      const offs = OFF.filter((o) => o.resort === r.id).sort((a, b) => viewEur(a) - viewEur(b));
      const stat = (v, l) => `<div><b class="num">${v == null ? "?" : v}</b><span>${l}</span></div>`;
      return `<article class="rs ${esc(r.verdict)}" id="r-${esc(r.id)}">
        <div class="rs-top"><div><h3>${flag(r)}${esc(r.name)}</h3><div class="place">${esc(r.country)} · ${esc(r.area)}${r.lo != null ? ` · <bdi dir="ltr">${num(r.lo)}–${num(r.hi)}</bdi> מ'` : ""}</div></div>
          <div class="rs-score">${flakes(r.score)}${verdict(r)}</div></div>
        <p>${esc(r.about)}</p>
        ${r.lo != null ? `<div class="stats">${stat(r.fresh, 'ס"מ שלג טרי במרץ')}${stat(r.days, "ימי שלג במרץ")}${stat(r.km != null ? num(r.km) : null, 'ק"מ מסלולים')}${stat(r.village != null ? num(r.village) : null, "גובה הכפר, מ'")}</div>` : ""}
        <div class="lines">
          ${r.expect ? `<p><span class="k">מה מצפה לנו:</span> ${esc(r.expect)}</p>` : ""}
          ${r.risk ? `<p class="risk"><span class="k">הסיכון:</span> ${esc(r.risk)}</p>` : ""}
          ${r.plus ? `<p class="plus"><span class="k">לטובה:</span> ${esc(r.plus)}</p>` : ""}
          ${r.depth ? `<p class="tiny">עומק שלג במרץ: ${esc(r.depth)} ס"מ${r.depth.includes("/") ? " (פסגה/תחתית)" : ""}${r.snowSrc ? ` · <a href="${esc(r.snowSrc)}" target="_blank" rel="noopener">היסטוריית שלג</a>` : ""}</p>` : ""}
        </div>
        <div class="rs-offers"><span class="tiny">${offs.length === 1 ? "הצעה אחת" : `${offs.length} הצעות`} ${esc(viewLabel())}:</span>
          ${offs.map((o) => `<a href="#offer-${esc(o.id)}"><span>${oname(o)} · ${o.nights} לילות · ${esc(o.board)}</span><b>${money(viewPrice(o), o.currency)}</b></a>`).join("")}
        </div>
      </article>`;
    }).join("");
    $("resort-src").innerHTML = `מקורות: שלג טרי וימי שלג במרץ, ממוצע העונות <bdi dir="ltr">2012–2025</bdi>: OnTheSnow. עומק שלג: SNO. גבהים וק"מ מסלולים: נתוני האתרים, בקירוב. הדירוג משקלל גובה, כמות שלג וגודל. תחזית אמיתית תהיה רק כ-10 ימים לפני הטיסה.`;
  }

  /* ---------------- offers ---------------- */
  function renderOffers() {
    const L = leader();
    const gk = Object.keys(GROUPS);
    const vis = OFF.filter(visible).sort((a, b) => gk.indexOf(a.group) - gk.indexOf(b.group) || sorter(a, b));
    $("offers-sub").textContent = `${vis.length} הצעות, שבוע מלא קודם, ובתוך כל קבוצה לפי ${view.sort === "snow" ? "שלג" : "מחיר"}. המחיר הגדול הוא ${viewLabel()}.`;
    $("offers").innerHTML = vis.map((o) => {
      const r = res(o), t = tally(o.id), lead = L && L.o.id === o.id;
      const srcTag = o.source === "email" ? '<span class="tag ok">הצעה במייל</span>' : o.source === "agent-site" ? '<span class="tag acc">מאתר הסוכן</span>' : '<span class="tag">מחיר מפורסם</span>';
      return `<article class="offer${lead ? " leader" : ""}" id="offer-${esc(o.id)}">
        <div class="o-head"><div style="min-width:0">
            <div class="resort">${flag(r)}<a href="#r-${esc(r.id)}">${esc(r.name)}</a><span>${esc(r.country)}</span>${flakes(r.score)}</div>
            <h3>${oname(o)}</h3></div>
          <div class="badges" style="justify-content:flex-end">${lead ? '<span class="tag gold">מובילה</span>' : ""}${verdict(r)}</div></div>
        <div class="price">
          <div><div class="big num">${money(viewPrice(o), o.currency)}</div><div class="for">${esc(viewLabel())}</div></div>
          <div class="side">${isParty() ? `<b>${money(o.pricePerPerson, o.currency)}</b> לאדם` : `<b>${money(o.pricePerPerson * (2 + 3 * kf()), o.currency)}</b> למשפחה של 2+3`}<br>כל הקבוצה: ${money(groupCost(o), o.currency)}</div>
        </div>
        <dl class="kv">
          <dt>תאריכים</dt><dd>${range(o)}, ${dow(o.dates.from)} עד ${dow(o.dates.to)} · ${o.nights} לילות</dd>
          <dt>לינה</dt><dd>${esc(o.lodging)}</dd>
          <dt>ארוחות</dt><dd><span class="tag ${BOARD_TAG[o.boardLevel] || ""}">${esc(o.board)}</span></dd>
          ${o.airport ? `<dt>טיסה</dt><dd>${esc(o.airport)}</dd>` : ""}
          <dt>מקור</dt><dd>${srcTag} ${esc(o.sourceText || o.agent)}${o.link ? ` · <a href="${esc(o.link)}" target="_blank" rel="noopener">לעמוד ההצעה</a>` : ""}</dd>
          ${o.validUntil ? `<dt>תוקף</dt><dd>עד <bdi dir="ltr">${dm(o.validUntil)}</bdi></dd>` : ""}
        </dl>
        <div class="incl">${o.includes.map((x) => `<span>${esc(x)}</span>`).join("")}</div>
        ${o.priceNote && !/בחדר זוגי/.test(o.priceNote) ? `<div class="tiny">${esc(o.priceNote)}</div>` : ""}
        ${o.highlights && o.highlights.length ? `<ul class="notes plus">${o.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        ${o.concerns && o.concerns.length ? `<ul class="notes minus">${o.concerns.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        <div class="o-foot"><div class="tally"><span class="f">⭐ ${t.fav}</span><span class="o">✓ ${t.ok}</span><span class="x">✗ ${t.no}</span></div>
          <a class="btn" href="#vote" data-votefor="${esc(o.id)}">להצבעה</a></div>
      </article>`;
    }).join("") || '<div class="empty">אין הצעות בסינון הזה</div>';
  }

  /* ---------------- per family ---------------- */
  function renderFamilies() {
    $("families-sub").textContent = `כל ההצעות, ממוינות מהזולה. ילד מחושב ${view.kidPct === 100 ? "כמו מבוגר" : `כ-${view.kidPct}% ממבוגר`}. הזול ביותר לכל משפחה בירוק.`;
    const cols = OFF.slice().sort((a, b) => toEur(a.pricePerPerson, a.currency) - toEur(b.pricePerPerson, b.currency));
    let h = `<thead><tr><th class="sticky">משפחה</th><th>נפשות</th>${cols.map((o) => `<th>${flag(res(o))}${esc(res(o).name)}<small>${oname(o)}</small></th>`).join("")}</tr></thead><tbody>`;
    FAM.forEach((f) => {
      const vals = cols.map((o) => toEur(famCost(f, o), o.currency));
      const mn = Math.min(...vals);
      h += `<tr><td class="sticky"><b>${esc(f.name)}</b></td><td class="num">${f.adults}+${f.kids}</td>${cols.map((o, i) => `<td class="num${vals[i] === mn ? " cheap" : ""}">${money(famCost(f, o), o.currency)}</td>`).join("")}</tr>`;
    });
    h += `</tbody><tfoot><tr><td class="sticky">סה"כ</td><td class="num">${people}</td>${cols.map((o) => `<td class="num">${money(groupCost(o), o.currency)}</td>`).join("")}</tr></tfoot>`;
    $("fam-table").innerHTML = h;
  }

  /* ---------------- voting ---------------- */
  let draft = null;
  function renderVoteForm() {
    const sel = (draft && draft.family) || "";
    const ch = (draft && draft.choices) || {};
    const opts = FAM.map((f) => `<option value="${esc(f.id)}"${f.id === sel ? " selected" : ""}>${esc(f.name)}${votes[f.id] ? " ✓ הצביעו" : ""}</option>`).join("");
    const list = OFF.slice().sort((a, b) => (res(b).score || 0) - (res(a).score || 0) || toEur(a.pricePerPerson, a.currency) - toEur(b.pricePerPerson, b.currency));
    const rows = list.map((o) => `<div class="vrow"><span>${flag(res(o))}<b>${titleH(o)}</b><br><span class="tiny">${o.nights} לילות · ${money(o.pricePerPerson, o.currency)} לאדם · ${esc(o.board)}</span></span>
      <span class="seg" role="group" aria-label="${esc(title(o))}">
        ${[["fav", "⭐ מועדפת"], ["ok", "✓ מתאים"], ["no", "✗ לא"]].map(([v, l]) => `<button type="button" data-o="${esc(o.id)}" data-v="${v}" aria-pressed="${ch[o.id] === v}"${sel ? "" : " disabled"}>${l}</button>`).join("")}
      </span></div>`).join("");
    $("vote-form").innerHTML = `
      ${api ? "" : `<div class="demo">מצב הדגמה: ההצבעה נשמרת רק בדפדפן הזה, עד שיחובר גיליון ההצבעות.</div>`}
      <div><label class="f" for="fam">1. בוחרים משפחה</label><select id="fam"><option value="">בחרו משפחה…</option>${opts}</select></div>
      <div><span class="f" style="font-weight:700;font-family:var(--f-display)">2. מסמנים הצעות</span>${sel ? "" : '<div class="tiny">אחרי שבוחרים משפחה, הכפתורים נפתחים.</div>'}${rows}</div>
      <div><label class="f" for="cmt">3. הערה (לא חובה)</label><textarea id="cmt" placeholder="למשל: חשוב לנו פנסיון מלא, או לא נוכל בתאריכים של…"${sel ? "" : " disabled"}>${esc((draft && draft.comment) || "")}</textarea></div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><button class="btn big" id="send" type="button"${sel ? "" : " disabled"}>שמירת ההצבעה</button><span class="vstatus" id="vstatus" role="status"></span></div>`;

    $("fam").onchange = (e) => {
      const id = e.target.value;
      draft = id ? JSON.parse(JSON.stringify(votes[id] || { family: id, choices: {}, comment: "" })) : null;
      renderVoteForm();
    };
    $("vote-form").querySelectorAll(".seg button").forEach((b) => (b.onclick = () => {
      const o = b.dataset.o, v = b.dataset.v;
      draft.comment = $("cmt").value;
      if (draft.choices[o] === v) delete draft.choices[o];
      else {
        if (v === "fav") Object.keys(draft.choices).forEach((k) => { if (draft.choices[k] === "fav") draft.choices[k] = "ok"; });
        draft.choices[o] = v;
      }
      renderVoteForm();
    }));
    $("send").onclick = async () => {
      const st = $("vstatus");
      draft.comment = $("cmt").value.trim();
      draft.ts = Date.now();
      if (!Object.keys(draft.choices).length) { st.className = "vstatus err"; st.textContent = "סמנו לפחות הצעה אחת"; return; }
      $("send").disabled = true; st.className = "vstatus"; st.textContent = "שומר…";
      try {
        await saveVote(draft);
        st.className = "vstatus good"; st.textContent = "נשמר, תודה!";
        renderAllButForm();
        setTimeout(renderVoteForm, 1500);
      } catch (e) {
        st.className = "vstatus err"; st.textContent = "השמירה נכשלה, נסו שוב בעוד רגע";
        $("send").disabled = false;
      }
    };
  }

  function renderResults() {
    const voted = FAM.filter((f) => votes[f.id]);
    const cols = OFF.filter((o) => { const t = tally(o.id); return t.fav + t.ok + t.no > 0; }).sort((a, b) => tally(b.id).score - tally(a.id).score);
    if (!voted.length) { $("vote-results").innerHTML = '<div class="empty">עוד אף משפחה לא הצביעה. התוצאות יופיעו כאן.</div>'; return; }
    const lab = { fav: "⭐", ok: "✓", no: "✗" };
    let h = `<table class="ft"><thead><tr><th class="sticky">משפחה</th>${cols.map((o) => `<th>${flag(res(o))}${esc(res(o).name)}<small>${oname(o)}</small></th>`).join("")}<th>הערה</th></tr></thead><tbody>`;
    FAM.forEach((f) => {
      const v = votes[f.id];
      h += `<tr><td class="sticky"><b>${esc(f.name)}</b></td>${cols.map((o) => { const c = v && v.choices[o.id]; return `<td class="${c ? "v-" + c : ""}">${c ? lab[c] : ""}</td>`; }).join("")}<td class="cmt">${v ? esc(v.comment || "") : '<span class="tiny">עוד לא הצביעו</span>'}</td></tr>`;
    });
    h += `</tbody><tfoot><tr><td class="sticky">ניקוד</td>${cols.map((o) => `<td class="num">${tally(o.id).score}</td>`).join("")}<td class="tiny" style="font-weight:400;font-family:var(--f-body)">מועדפת 3, מתאים 1, לא מתאים מינוס 2</td></tr></tfoot></table>`;
    $("vote-results").innerHTML = h;
  }

  function renderAddons() {
    $("addons").innerHTML = `<thead><tr><th>תוספת</th><th>מחיר</th><th></th></tr></thead><tbody>${ADD.map((a) => `<tr><td>${esc(a.name)}</td><td class="num">${money(a.price, a.currency)}</td><td class="tiny">${esc(a.unit)}</td></tr>`).join("")}</tbody>`;
  }
  function renderTodo() {
    const items = window.OPEN_ITEMS || [];
    $("todo").innerHTML = items.map((i) => `<div class="item${i.urgent ? " urgent" : ""}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></div>`).join("");
    $("todo-sec").hidden = !items.length;
  }
  function renderFooter() {
    $("footer").innerHTML = `<span>${esc(T.title)}</span><span>המחירים כפי שהתקבלו מהסוכנים ומהאתרים, לפני אישור סופי</span><span>${api ? "ההצבעות נשמרות בגיליון משותף" : "ההצבעות במצב הדגמה"}</span>`;
  }
  function renderAllButForm() { renderKpis(); renderOffers(); renderResults(); }

  // highlight the section in view in the sticky nav
  function watchToc() {
    if (!("IntersectionObserver" in window)) return;
    const links = [...document.querySelectorAll(".toc a")];
    const io = new IntersectionObserver((ents) => ents.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
      const cur = links.find((a) => a.classList.contains("on"));
      const nav = cur && cur.parentElement;
      if (nav && nav.scrollWidth > nav.clientWidth) {
        const nr = nav.getBoundingClientRect(), cr = cur.getBoundingClientRect();
        nav.scrollBy({ left: cr.left + cr.width / 2 - (nr.left + nr.width / 2), behavior: "smooth" });
      }
    }), { rootMargin: "-40% 0px -55% 0px" });
    links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) io.observe(s); });
  }

  function watchScroll() {
    const bar = $("topbar");
    const on = () => bar.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", on, { passive: true }); on();
  }

  async function init() {
    renderHeader(); renderDeadline(); renderCompare(); renderResorts(); renderFamilies(); renderAddons(); renderTodo(); renderFooter();
    try { await loadVotes(); } catch (e) { console.warn("votes load failed", e); }
    renderAllButForm(); renderVoteForm(); watchToc(); watchScroll();
    if (location.hash) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
    if (api) setInterval(async () => { try { await loadVotes(); renderAllButForm(); } catch (e) {} }, 60000);
  }
  init();
})();
