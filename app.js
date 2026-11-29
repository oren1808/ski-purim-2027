(function () {
  "use strict";
  const T = window.TRIP, FAM = window.FAMILIES, OFF = window.OFFERS, FX = window.FX || { EUR: 1 };
  const GROUPS = window.GROUPS || {}, ADD = window.ADDONS || [];
  const KF = window.KIDS_PRICE_FACTOR == null ? 1 : window.KIDS_PRICE_FACTOR;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SYM = { EUR: "€", USD: "$" };
  const money = (n, cur) => `<bdi dir="ltr">${SYM[cur || "EUR"] || ""}${Math.round(n).toLocaleString("en-US")}</bdi>`;
  const toEur = (n, cur) => n * (FX[cur || "EUR"] || 1);
  const dm = (iso) => { const d = new Date(iso + "T12:00:00"); return `${d.getDate()}.${d.getMonth() + 1}`; };

  const adults = FAM.reduce((a, f) => a + f.adults, 0);
  const kids = FAM.reduce((a, f) => a + f.kids, 0);
  const people = adults + kids;
  const famCost = (f, o) => o.pricePerPerson * (f.adults + f.kids * kf());
  const groupCost = (o) => FAM.reduce((a, f) => a + famCost(f, o), 0);
  const groupEur = (o) => toEur(groupCost(o), o.currency);
  const perNightEur = (o) => toEur(o.pricePerPerson, o.currency) / (o.nights || 1);

  const flag = (o) => {
    let inner;
    if (o.flag && o.flag.svg) inner = o.flag.svg;
    else if (Array.isArray(o.flag)) inner = o.flag.map((c, i) => `<rect x="${i * 10}" width="10" height="20" fill="${esc(c)}"/>`).join("");
    else return "";
    return `<svg class="flagi" viewBox="0 0 30 20" role="img" aria-label="${esc(o.country)}">${inner}</svg>`;
  };

  const FLK = '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const flakes = (n) => `<span class="flakes" role="img" aria-label="שלג: ${n} מתוך 5">${[1, 2, 3, 4, 5].map((i) => `<svg class="flk${i > n ? " off" : ""}" viewBox="0 0 24 24" aria-hidden="true">${FLK}</svg>`).join("")}</span>`;
  const num = (n) => Number(n).toLocaleString("en-US");

  /* ---------------- price view: per person, or for a chosen number of people ---------------- */
  const VK = "ski2027-view2";
  // mode "person" = price per person; "party" = for `a` adults and `k` kids. kidPct = kid price as % of adult.
  let view = { mode: "person", a: 2, k: 3, kidPct: Math.round(KF * 100) };
  try { const v = JSON.parse(localStorage.getItem(VK) || "null"); if (v && v.mode) view = Object.assign(view, v); } catch (e) {}
  const kf = () => view.kidPct / 100;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n | 0));
  const isParty = () => view.mode === "party" && view.a + view.k > 0;
  const partyCost = (o) => o.pricePerPerson * (view.a + view.k * kf());
  const viewPrice = (o) => (isParty() ? partyCost(o) : o.pricePerPerson);
  const viewEur = (o) => toEur(viewPrice(o), o.currency);
  const partyName = () => {
    return `${view.a} מבוגרים${view.k ? ` + ${view.k} ילדים` : ""}`;
  };
  const viewLabel = () => (isParty() ? `ל-${partyName()}` : "לאדם בחדר זוגי");
  function setView(patch) {
    Object.assign(view, patch);
    view.a = clamp(view.a, 0, 40); view.k = clamp(view.k, 0, 40); view.kidPct = clamp(view.kidPct, 0, 100);
    try { localStorage.setItem(VK, JSON.stringify(view)); } catch (e) {}
    renderHeader(); renderKpis(); renderCompare(); renderOffers(); renderFamilies();
  }

  /* ---------------- votes storage ---------------- */
  const LS = "ski2027-votes";
  const api = (T.votesApi || "").trim();
  let votes = {}; // familyId -> {family, choices:{offerId:'fav'|'ok'|'no'}, comment, ts}

  function lsVoteFam() { try { return localStorage.getItem("ski2027-myfam"); } catch (e) { return null; } }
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
    const voted = Object.keys(votes).length;
    if (!voted) return null;
    const ranked = OFF.map((o) => ({ o, t: tally(o.id) })).sort((a, b) => b.t.score - a.t.score || b.t.fav - a.t.fav);
    return ranked[0].t.score > 0 ? ranked[0] : null;
  }

  /* ---------------- render ---------------- */
  function renderHeader() {
    document.title = T.title;
    $("title").textContent = T.title;
    $("eyebrow").innerHTML = `עדכון אחרון · <bdi dir="ltr">${esc(dm(T.lastUpdated))}.${T.lastUpdated.slice(0, 4)}</bdi> · ${esc(T.subtitle)}`;
    $("chips").innerHTML = [
      `<span class="chip"><b>${people} נוסעים</b> · ${adults} מבוגרים, ${kids} ילדים</span>`,
      `<span class="chip"><b>${FAM.length} משפחות</b></span>`,
      `<span class="chip">פורים: <b><bdi dir="ltr">${dm(T.purim)}.${T.purim.slice(0, 4)}</bdi></b></span>`,
      `<span class="chip"><b>${OFF.length} הצעות</b> על השולחן</span>`,
      `<span class="chip">הנחה: ילד עולה ${view.kidPct === 100 ? "כמו מבוגר" : view.kidPct + "% ממבוגר"}</span>`,
    ].join("");
  }

  function renderKpis() {
    const cheapest = OFF.slice().sort((a, b) => viewEur(a) - viewEur(b))[0];
    const voted = Object.keys(votes).length;
    const L = leader();
    $("kpis").innerHTML = `
      <div class="kpi"><div class="n num">${OFF.length}</div><div>הצעות</div></div>
      <div class="kpi ok"><div class="n num">${money(viewEur(cheapest))}</div><div>הכי זול ${esc(viewLabel())}: ${esc(cheapest.name)}</div></div>
      <div class="kpi wait"><div class="n num">${voted}<small style="font-size:18px">/${FAM.length}</small></div><div>משפחות הצביעו</div></div>
      <div class="kpi gold"><div class="n" style="font-size:22px;line-height:1.35">${L ? esc(L.o.name) : "—"}</div><div>${L ? `מובילה, ${L.t.fav} מועדפת · ${L.t.ok} מתאימה` : "עוד אין מובילה"}</div></div>`;
  }

  function renderDeadline() {
    const dates = OFF.map((o) => o.validUntil).filter(Boolean).sort();
    if (!dates.length) { $("deadline").innerHTML = ""; return; }
    const d = dates[0];
    const days = Math.ceil((new Date(d + "T23:59:59") - new Date()) / 864e5);
    const exp = OFF.filter((o) => o.validUntil === d).map((o) => o.name).join(", ");
    const hot = days <= 7;
    $("deadline").innerHTML = `<div class="deadline${hot ? "" : " calm"}" role="note">
      <div class="count"><div class="n num">${Math.max(days, 0)}</div><div class="u">${days === 1 ? "יום" : "ימים"}</div></div>
      <div><h3>${days > 0 ? `ההצעות של ${esc(OFF.find((o) => o.validUntil === d).agent)} בתוקף עד <bdi dir="ltr">${dm(d)}</bdi>` : `פג התוקף של חלק מההצעות (<bdi dir="ltr">${dm(d)}</bdi>)`}</h3>
      <div class="dl-sub">${esc(exp)}. ${days > 0 ? "כדי לשריין, כדאי שכל משפחה תצביע לפני כן." : "צריך לבקש מהסוכן הצעה מעודכנת."}</div></div></div>`;
  }

  function renderCompare() {
    const hasUsd = OFF.some((o) => o.currency === "USD");
    $("compare-sub").innerHTML = `באירו${hasUsd ? ` · דולר לפי שער משוער <bdi dir="ltr">$1 = €${FX.USD}</bdi>` : ""}`;
    const stepper = (key, label, val) => `<span class="stepper"><span class="sl">${label}</span><button type="button" data-step="${key}" data-d="-1" aria-label="פחות ${label}">−</button><output class="num" aria-live="polite">${val}</output><button type="button" data-step="${key}" data-d="1" aria-label="עוד ${label}">+</button></span>`;
    $("viewbar").innerHTML = `
      <div class="vb-row"><span class="tiny" style="font-weight:700">המחירים:</span>
        <span class="seg"><button type="button" data-mode="person" aria-pressed="${!isParty()}">לאדם בחדר זוגי</button><button type="button" data-mode="party" aria-pressed="${isParty()}">לפי מספר נפשות</button></span></div>
      ${view.mode === "party" ? `<div class="panel calc">
        <div class="vb-row">${stepper("a", "מבוגרים", view.a)}${stepper("k", "ילדים", view.k)}
          <label class="kidpct">ילד = <input type="number" id="kidpct" min="0" max="100" step="5" value="${view.kidPct}" class="num"> % ממבוגר</label></div>
        <div class="vb-row presets"><span class="tiny">מהיר:</span>
          ${[...new Map(FAM.map((f) => [`${f.adults}+${f.kids}`, f])).values()].sort((x, y) => y.adults + y.kids - x.adults - x.kids).map((f) => `<button type="button" class="chipbtn" data-a="${f.adults}" data-k="${f.kids}" aria-pressed="${f.adults === view.a && f.kids === view.k}">${f.adults}+${f.kids}</button>`).join("")}
          <button type="button" class="chipbtn" data-a="${adults}" data-k="${kids}" aria-pressed="${view.a === adults && view.k === kids}">כל הקבוצה (${people})</button>
        </div>
        <div class="tiny">${view.a + view.k} נפשות. ${view.kidPct === 100 ? "עד שיגיעו מחירי ילדים, ילד מחושב כמו מבוגר." : "מחיר ילד הוא הערכה עד שיגיעו מחירים מהסוכנים."}</div>
      </div>` : ""}`;
    $("viewbar").querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => setView({ mode: b.dataset.mode })));
    $("viewbar").querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => setView({ [b.dataset.step]: view[b.dataset.step] + Number(b.dataset.d) })));
    $("viewbar").querySelectorAll(".chipbtn").forEach((b) => (b.onclick = () => setView({ a: Number(b.dataset.a), k: Number(b.dataset.k) })));
    if ($("kidpct")) $("kidpct").onchange = (e) => setView({ kidPct: Number(e.target.value) });
    const max = Math.max(...OFF.map(viewEur));
    const min = Math.min(...OFF.map(viewEur));
    const keys = Object.keys(GROUPS).length ? Object.keys(GROUPS) : [undefined];
    let html = "";
    keys.forEach((g) => {
      const list = OFF.filter((o) => (g ? o.group === g : true)).sort((a, b) => viewEur(a) - viewEur(b));
      if (!list.length) return;
      if (g) {
        const lo = Math.min(...list.map(viewEur)), hi = Math.max(...list.map(viewEur));
        html += `<div class="tiny" style="margin:8px 8px 2px;font-weight:700">${esc(GROUPS[g])} · <bdi dir="ltr">${money(lo)}–${money(hi)}</bdi> ${esc(viewLabel())}</div>`;
      }
      list.forEach((o) => {
        const ve = viewEur(o);
        html += `<a class="crow${ve === min ? " best" : ""}" href="#offer-${esc(o.id)}">
          <span class="cname">${flag(o)}<b>${esc(o.name)}</b><small><bdi dir="ltr">${esc(o.dates.label)}</bdi> · ${o.nights} לילות · ${esc(o.board)}${o.snow ? ` · ${flakes(o.snow.score)}` : ""}</small></span>
          <span class="cbar"><i style="width:${((ve / max) * 100).toFixed(1)}%" title="${Math.round(ve)}"></i></span>
          <span class="ctot num">${money(viewPrice(o), o.currency)}<small>${money(perNightEur(o))} לאדם ללילה</small></span></a>`;
      });
    });
    $("cmp").innerHTML = html;
  }

  function renderOffers() {
    const L = leader();
    $("offers").innerHTML = OFF.map((o) => {
      const t = tally(o.id);
      const fams = FAM.slice().sort((a, b) => famCost(b, o) - famCost(a, o));
      const range = o.priceRange ? ` <span class="tiny">(<bdi dir="ltr">${money(o.priceRange[0], o.currency)}–${money(o.priceRange[1], o.currency)}</bdi>)</span>` : "";
      return `<article class="offer${L && L.o.id === o.id ? " leader" : ""}" id="offer-${esc(o.id)}">
        <div class="otop"><div>${flag(o)}<h3>${esc(o.name)}</h3><div class="place">${esc(o.country)} · ${esc(o.agent)} ${o.source === "online" ? '<span class="tag">מחיר מאתר</span>' : o.link ? '<span class="tag ok">Skideal, מהאתר</span>' : '<span class="tag ok">הצעה במייל</span>'}${L && L.o.id === o.id ? ' <span class="tag gold">מובילה</span>' : ""}</div></div>
          <div class="when"><b class="num"><bdi dir="ltr">${dm(o.dates.from)}–${dm(o.dates.to)}</bdi></b><span>${o.nights} לילות</span></div></div>
        <dl class="kv">
          <dt>לינה</dt><dd>${esc(o.lodging)}</dd>
          <dt>ארוחות</dt><dd>${esc(o.board)}</dd>
          <dt>אתר סקי</dt><dd>${esc(o.skiArea)}</dd>
          ${o.snow ? `<dt>שלג</dt><dd>${flakes(o.snow.score)} ${esc(o.snow.note || "")}${o.snow.src ? ` · <a href="${esc(o.snow.src)}" target="_blank" rel="noopener">נתוני שלג</a>` : ""}</dd>
          <dt>גובה</dt><dd><bdi dir="ltr">${num(o.snow.base)}–${num(o.snow.top)}</bdi> מ'${o.snow.km ? ` · ${num(o.snow.km)} ק"מ מסלולים` : ""}</dd>
          ${o.snow.marchCm != null ? `<dt>במרץ</dt><dd>${o.snow.marchCm} ס"מ שלג טרי, ${o.snow.marchDays} ימי שלג בממוצע</dd>` : ""}` : ""}
          ${o.airport ? `<dt>טיסה</dt><dd>${esc(o.airport)}</dd>` : ""}
          <dt>כלול</dt><dd>${o.includes.map(esc).join(" · ")}</dd>
          <dt>מקור</dt><dd>${esc(o.sourceText || o.agent)}${o.link ? ` · <a href="${esc(o.link)}" target="_blank" rel="noopener">לעמוד ההצעה</a>` : ""}</dd>
          ${o.validUntil ? `<dt>תוקף</dt><dd>עד <bdi dir="ltr">${dm(o.validUntil)}</bdi></dd>` : ""}
        </dl>
        <table class="ct"><tbody>
          <tr class="${isParty() ? "" : "mine"}"><td>לאדם בחדר זוגי${range}</td><td class="num">${money(o.pricePerPerson, o.currency)}</td></tr>
          ${isParty() ? `<tr class="mine"><td>${esc(viewLabel())}</td><td class="num">${money(partyCost(o), o.currency)}</td></tr>` : `<tr><td>למשפחה של 2+3</td><td class="num">${money(o.pricePerPerson * (2 + 3 * kf()), o.currency)}</td></tr>`}
          <tr><td class="tiny">כל הקבוצה (${people})</td><td class="num tiny">${money(groupCost(o), o.currency)}</td></tr>
        </tbody></table>
        ${o.priceNote ? `<div class="tiny">${esc(o.priceNote)}</div>` : ""}
        ${o.highlights && o.highlights.length ? `<ul class="notes plus">${o.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        ${o.concerns && o.concerns.length ? `<ul class="notes minus">${o.concerns.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        <div class="tally"><span class="f">⭐ ${t.fav} מועדפת</span><span class="o">✓ ${t.ok} מתאים</span><span class="x">✗ ${t.no} לא מתאים</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto">
          <a class="btn" href="#vote">להצבעה</a>
          ${o.link ? `<a class="btn ghost" href="${esc(o.link)}" target="_blank" rel="noopener">לאתר</a>` : ""}
        </div>
      </article>`;
    }).join("");
  }

  function renderFamilies() {
    $("families-sub").textContent = `ילד מחושב ${view.kidPct === 100 ? "כמו מבוגר" : `כ-${view.kidPct}% ממבוגר`}. המחיר הזול ביותר לכל משפחה בירוק.`;
    const cols = OFF.slice().sort((a, b) => groupEur(a) - groupEur(b));
    let h = `<thead><tr><th>משפחה</th><th>נפשות</th>${cols.map((o) => `<th>${flag(o)}${esc(o.name)}</th>`).join("")}</tr></thead><tbody>`;
    FAM.forEach((f) => {
      const vals = cols.map((o) => toEur(famCost(f, o), o.currency));
      const mn = Math.min(...vals);
      h += `<tr><td><b>${esc(f.name)}</b></td><td class="num">${f.adults}+${f.kids}</td>${cols.map((o, i) => `<td class="num${vals[i] === mn ? " cheap" : ""}">${money(famCost(f, o), o.currency)}</td>`).join("")}</tr>`;
    });
    h += `</tbody><tfoot><tr><td>סה"כ</td><td class="num">${people}</td>${cols.map((o) => `<td class="num">${money(groupCost(o), o.currency)}</td>`).join("")}</tr></tfoot>`;
    $("fam-table").innerHTML = h;
  }

  /* voting form */
  let draft = null;
  function renderVoteForm() {
    const sel = (draft && draft.family) || "";
    const ch = (draft && draft.choices) || {};
    const opts = FAM.map((f) => `<option value="${esc(f.id)}"${f.id === sel ? " selected" : ""}>${esc(f.name)}${votes[f.id] ? " ✓" : ""}</option>`).join("");
    const rows = OFF.map((o) => `<div class="vrow"><span>${flag(o)}<b>${esc(o.name)}</b> <span class="tiny">${o.nights} לילות · ${money(toEur(o.pricePerPerson, o.currency))}</span></span>
      <span class="seg" role="group" aria-label="${esc(o.name)}">
        ${[["fav", "⭐ מועדפת"], ["ok", "✓ מתאים"], ["no", "✗ לא"]].map(([v, l]) => `<button type="button" data-o="${esc(o.id)}" data-v="${v}" aria-pressed="${ch[o.id] === v}"${sel ? "" : " disabled"}>${l}</button>`).join("")}
      </span></div>`).join("");
    $("vote-form").innerHTML = `
      ${api ? "" : `<div class="tag est" style="white-space:normal;align-self:flex-start">מצב הדגמה: ההצבעה נשמרת רק בדפדפן הזה עד שיחובר גיליון ההצבעות</div>`}
      <div><label class="f" for="fam">המשפחה שלנו</label><select id="fam"><option value="">בחרו משפחה…</option>${opts}</select></div>
      <div>${rows}</div>
      <div><label class="f" for="cmt">הערה (לא חובה)</label><textarea id="cmt" placeholder="למשל: חשוב לנו פנסיון מלא, או לא נוכל בתאריכים של…"${sel ? "" : " disabled"}>${esc((draft && draft.comment) || "")}</textarea></div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><button class="btn big" id="send" type="button"${sel ? "" : " disabled"}>שמירת ההצבעה</button><span class="vstatus" id="vstatus"></span></div>`;

    $("fam").onchange = (e) => {
      const id = e.target.value;
      if (id) { try { localStorage.setItem("ski2027-myfam", id); } catch (err) {} }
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
        setTimeout(renderVoteForm, 1200);
      } catch (e) {
        st.className = "vstatus err"; st.textContent = "השמירה נכשלה, נסו שוב בעוד רגע";
        $("send").disabled = false;
      }
    };
  }

  function renderResults() {
    const cols = OFF.slice().sort((a, b) => tally(b.id).score - tally(a.id).score);
    const lab = { fav: "⭐", ok: "✓", no: "✗" };
    let h = `<table class="ft"><thead><tr><th>משפחה</th>${cols.map((o) => `<th>${flag(o)}${esc(o.name)}</th>`).join("")}<th>הערה</th></tr></thead><tbody>`;
    FAM.forEach((f) => {
      const v = votes[f.id];
      h += `<tr><td><b>${esc(f.name)}</b></td>${cols.map((o) => { const c = v && v.choices[o.id]; return `<td class="${c ? "v-" + c : ""}">${c ? lab[c] : v ? "·" : ""}</td>`; }).join("")}<td class="cmt">${v ? esc(v.comment || "") : '<span class="tiny">עוד לא הצביעו</span>'}</td></tr>`;
    });
    h += `</tbody><tfoot><tr><td>ניקוד</td>${cols.map((o) => `<td class="num">${tally(o.id).score}</td>`).join("")}<td class="tiny" style="font-weight:400">מועדפת 3, מתאים 1, לא מתאים 2-</td></tr></tfoot></table>`;
    $("vote-results").innerHTML = h;
  }

  function renderAddons() {
    $("addons").innerHTML = `<thead><tr><th>תוספת</th><th>מחיר</th><th></th></tr></thead><tbody>${ADD.map((a) => `<tr><td>${esc(a.name)}</td><td class="num">${money(a.price, a.currency)}</td><td class="tiny">${esc(a.unit)}</td></tr>`).join("")}</tbody>`;
  }

  function renderTodo() {
    const items = (window.OPEN_ITEMS || []);
    $("todo").innerHTML = items.map((i) => `<div class="item${i.urgent ? " urgent" : ""}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></div>`).join("");
    $("todo-sec").hidden = !items.length;
  }

  function renderFooter() {
    $("footer").innerHTML = `<span>${esc(T.title)}</span><span>המחירים כפי שהתקבלו מהסוכנים ומהאתרים, לפני אישור סופי</span><span>${api ? "ההצבעות נשמרות בגיליון משותף" : "מצב הדגמה"}</span>`;
  }

  function renderAllButForm() { renderKpis(); renderOffers(); renderResults(); }

  async function init() {
    renderHeader(); renderDeadline(); renderCompare(); renderFamilies(); renderAddons(); renderTodo(); renderFooter();
    try { await loadVotes(); } catch (e) { console.warn("votes load failed", e); }
    renderAllButForm(); renderVoteForm();
    if (api) setInterval(async () => { try { await loadVotes(); renderAllButForm(); } catch (e) {} }, 60000);
  }
  init();
})();
