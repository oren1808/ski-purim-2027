(function () {
  "use strict";
  const T = window.TRIP, D = window.DEAL, A = window.AGENT;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = (n) => `<bdi dir="ltr">€${Math.round(n).toLocaleString("en-US")}</bdi>`;
  const dm = (iso) => { const d = new Date(iso + "T12:00:00"); return `${d.getDate()}.${d.getMonth() + 1}`; };
  const DOW = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const dow = (iso) => DOW[new Date(iso + "T12:00:00").getDay()];
  const DEADLINE = new Date(T.deadline);
  const pad = (n) => String(n).padStart(2, "0");
  // deadline parts in Israel time, whatever the viewer's time zone
  const DL = (() => { const o = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(DEADLINE).forEach((x) => (o[x.type] = x.value)); return { dow: DOW[["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday)], d: +o.day, m: +o.month, hm: `${o.hour}:${o.minute}` }; })();
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.9-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>';

  /* ---------------- RSVP storage ----------------
     Shared sheet via Apps Script. Each save appends a row; the family name is free text,
     kept in the comment JSON ({n, a, k, ages, eq, note}). choices = { deal id: "fav" (coming) | "no" (cancelled) }.
     The latest row per normalized name wins. */
  const api = (T.votesApi || "").trim();
  const LS = "ski2027-rsvp2", ME = "ski2027-myname";
  const FALLBACK_FAMILY = "brandt"; // the current script only accepts its old family ids
  let rsvps = {}; // key -> {name, status: "yes"|"no", a, k, ages, eq, note, ts}

  const clean = (n) => String(n || "").replace(/\s+/g, " ").trim().replace(/^משפחת\s+/, "").slice(0, 40);
  const keyOf = (n) => clean(n).toLowerCase().replace(/["'`׳״\-]/g, "");

  function decode(v) {
    const c = v.choices && v.choices[D.id];
    if (!c) return null;
    let d = {};
    try { d = JSON.parse(v.comment || "{}"); } catch (e) { return null; }
    const name = clean(d.n);
    if (!name) return null;
    return { name, status: c === "no" ? "no" : "yes", a: d.a || 0, k: d.k || 0, ages: d.ages || "", eq: d.eq || 0, note: d.note || "", ts: v.ts };
  }
  async function loadRsvps() {
    if (!api) { rsvps = store.get(LS, {}); return; }
    const r = await fetch(api + (api.includes("?") ? "&" : "?") + "action=list&t=" + Date.now());
    const j = await r.json();
    const next = {};
    (j.votes || []).forEach((v) => { const x = decode(v); if (!x) return; const k = keyOf(x.name); if (!next[k] || next[k].ts <= x.ts) next[k] = x; });
    rsvps = next;
  }
  async function post(v) {
    const r = await fetch(api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(v) });
    return r.json();
  }
  async function saveRsvp(x) {
    const name = clean(x.name);
    const detail = JSON.stringify({ n: name, a: x.a, k: x.k, ages: x.ages.slice(0, 80), eq: x.eq, note: x.note.slice(0, 250) });
    const v = { family: name, choices: { [D.id]: x.status === "no" ? "no" : "fav" }, comment: detail };
    if (api) {
      // text/plain avoids a CORS preflight, which Apps Script does not answer
      let j = await post(v);
      if (!j.ok && /unknown family/.test(j.error || "")) j = await post(Object.assign({}, v, { family: FALLBACK_FAMILY }));
      if (!j.ok) throw new Error(j.error || "save failed");
    }
    rsvps[keyOf(name)] = Object.assign({}, x, { name, ts: Date.now() });
    if (!api) store.set(LS, rsvps);
    store.set(ME, name);
  }

  /* ---------------- WhatsApp ---------------- */
  function waText(x) {
    const lines = [
      `היי ${A.name.split(" ")[0]}, ${x && x.name ? `כאן משפחת ${clean(x.name)} ` : ""}מקבוצת הסקי של פורים (ההצעה שנשלחה לניר הורוביץ).`,
      `אנחנו רוצים להצטרף לחופשה ב${D.resort}, ${D.hotel}, ${dm(D.from)}–${dm(D.to)}.2027.`,
      `מספר הצעה: ${D.id}`,
    ];
    if (x) {
      lines.push(`אנחנו ${x.a} מבוגרים${x.k ? ` ו-${x.k} ילדים` : ""}${x.ages ? ` (גילאי הילדים: ${x.ages})` : ""}.`);
      if (x.eq) lines.push(`נצטרך השכרת ציוד ל-${x.eq} אנשים.`);
      if (x.note) lines.push(x.note);
    }
    lines.push("נשמח להתקדם להזמנה. תודה!");
    return lines.join("\n");
  }
  const waLink = (text) => `https://wa.me/${A.whatsapp}?text=${encodeURIComponent(text)}`;

  /* ---------------- countdown ---------------- */
  function left() {
    const ms = DEADLINE - Date.now();
    const s = Math.max(0, Math.floor(ms / 1000));
    return { ms, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
  }
  const dl = () => `יום ${DL.dow} ${DL.d}.${DL.m} בשעה ${DL.hm}`;
  function tick() {
    const t = left(), el = $("timer"), mini = $("mini-timer");
    if (t.ms <= 0) {
      el.className = "timer over";
      el.innerHTML = `<div class="t-head">ההרשמה נסגרה</div><div class="t-sub">אם עוד לא סגרתם, דברו עם ${esc(A.name)} בוואטסאפ: <bdi dir="ltr">${A.phoneDisplay}</bdi></div>`;
      mini.textContent = "ההרשמה נסגרה";
      return;
    }
    const urgency = t.ms < 864e5 ? " u3" : t.ms < 2 * 864e5 ? " u2" : " u1";
    el.className = "timer" + urgency;
    const cell = (n, l) => `<div class="t-cell"><b class="num">${pad(n)}</b><span>${l}</span></div>`;
    el.innerHTML = `<div class="t-head">נשאר לאשר מול ${esc(A.name)}</div>
      <div class="t-cells" dir="ltr">${cell(t.d, "ימים")}<i>:</i>${cell(t.h, "שעות")}<i>:</i>${cell(t.m, "דקות")}<i>:</i>${cell(t.s, "שניות")}</div>
      <div class="t-sub">הדדליין: ${dl()}. אחרי זה המקומות והמחיר לא מובטחים.</div>`;
    mini.innerHTML = `⏳ <bdi dir="ltr" class="num">${t.d ? t.d + "d " : ""}${pad(t.h)}:${pad(t.m)}:${pad(t.s)}</bdi>`;
    mini.className = "mini-timer" + urgency;
  }

  /* ---------------- render ---------------- */
  function totals() {
    const coming = Object.values(rsvps).filter((x) => x.status === "yes").sort((a, b) => a.ts - b.ts);
    const adults = coming.reduce((s, x) => s + (x.a || 0), 0), kids = coming.reduce((s, x) => s + (x.k || 0), 0);
    return { coming, adults, kids, ppl: adults + kids };
  }

  function renderHero() {
    $("eyebrow").innerHTML = `${esc(D.resort)} · ${esc(D.hotel)}`;
    $("hero-sub").innerHTML = `שבוע סקי בפורים, <bdi dir="ltr">${dm(D.from)}–${dm(D.to)}.2027</bdi>, ${dow(D.from)} עד ${dow(D.to)}. טיסה ישירה, חצי פנסיון וסקי פס, מ-${eur(D.price)} לאדם.`;
    $("chips").innerHTML = [
      `<span class="chip">✈ ${D.flights.map((f) => `${f.dir} ${dm(f.date)} <bdi dir="ltr">${f.dep}</bdi>`).join(" · ")}</span>`,
      `<span class="chip">⛷ ${esc(D.skiArea)}, ${D.km} ק"מ מסלולים</span>`,
      `<span class="chip">🍽 חצי פנסיון</span>`,
    ].join("");
  }

  function renderKpis() {
    const t = totals();
    $("kpis").innerHTML = `
      <a class="kpi ok" href="#who"><span class="l">משפחות שאישרו</span><span class="n num">${t.coming.length}</span><span class="d">${t.coming.length ? "ראו מי ברשימה" : "היו הראשונים לאשר"}</span></a>
      <a class="kpi gold" href="#who"><span class="l">נוסעים</span><span class="n num">${t.ppl}</span><span class="d">${t.ppl ? `${t.adults} מבוגרים, ${t.kids} ילדים` : "—"}</span></a>
      <a class="kpi hot" href="#rsvp"><span class="l">הדדליין</span><span class="n">יום ${DL.dow}</span><span class="d"><bdi dir="ltr">${DL.d}.${DL.m}</bdi> בשעה <bdi dir="ltr">${DL.hm}</bdi></span></a>
      <a class="kpi" href="#deal"><span class="l">מחיר לאדם</span><span class="n num">${eur(D.price)}</span><span class="d">7 לילות, הכל כלול חוץ מציוד</span></a>`;
  }

  function renderSteps() {
    $("how-sub").innerHTML = `עד ${dl()}. כל משפחה סוגרת מול ${esc(A.name)} מ-Skideal בעצמה.`;
    $("steps").innerHTML = `
      <li class="step"><span class="sn">1</span><div><h3>מאשרים הגעה כאן באתר</h3><p>כותבים את שם המשפחה, כמה אנשים וגילאי הילדים, ולוחצים "מאשרים הגעה". ככה כולם רואים מי בפנים.</p><a class="btn" href="#rsvp">לסימון הגעה</a></div></li>
      <li class="step"><span class="sn">2</span><div><h3>שולחים וואטסאפ ל${esc(A.name)}</h3><p>אחרי האישור נפתחת הודעה מוכנה עם כל הפרטים ומספר ההצעה. רק לוחצים "שליחה" בוואטסאפ.</p><a class="btn wa" href="${waLink(waText(null))}" target="_blank" rel="noopener">${WA_ICON} וואטסאפ ל${esc(A.name.split(" ")[0])}, <bdi dir="ltr">${A.phoneDisplay}</bdi></a></div></li>
      <li class="step"><span class="sn">3</span><div><h3>סוגרים את ההזמנה מול ${esc(A.name.split(" ")[0])}</h3><p>${esc(A.name.split(" ")[0])} חוזר אליכם עם פרטי ההזמנה, מחיר לילדים והתשלום. כשההזמנה נסגרה, חוזרים לכאן ומעדכנים בהערה "הזמנו".</p></div></li>`;
  }

  /* RSVP form */
  let draft = { name: "", a: 2, k: 0, ages: "", eq: 0, note: "" };
  let saved = null; // the entry this browser saved or picked
  function loadMine() {
    const mine = rsvps[keyOf(store.get(ME, ""))];
    if (mine) { saved = mine; draft = JSON.parse(JSON.stringify(mine)); }
  }
  function renderForm() {
    const stepper = (key, label, val) => `<span class="stepper"><span class="sl">${label}</span><button type="button" data-step="${key}" data-d="-1" aria-label="פחות ${label}">−</button><output class="num">${val}</output><button type="button" data-step="${key}" data-d="1" aria-label="עוד ${label}">+</button></span>`;
    const isIn = saved && saved.status === "yes";
    $("rsvp-form").innerHTML = `
      ${api ? "" : '<div class="demo">מצב הדגמה: נשמר רק בדפדפן הזה.</div>'}
      ${isIn ? `<div class="in-banner">✓ משפחת ${esc(saved.name)} ברשימת המגיעים. אפשר לעדכן פרטים ולשמור שוב.</div>` : ""}
      <div><label class="f" for="fname">שם המשפחה</label>
        <input id="fname" type="text" maxlength="40" autocomplete="family-name" placeholder="למשל: ברנט" value="${esc(draft.name)}"></div>
      <div>
        <span class="f">כמה אנחנו</span>
        <div class="vb-row">${stepper("a", "מבוגרים", draft.a)}${stepper("k", "ילדים", draft.k)}</div>
        <label class="f sm" for="ages">גילאי הילדים</label>
        <input id="ages" type="text" placeholder="למשל: 6, 9, 13" value="${esc(draft.ages)}"${draft.k ? "" : " disabled"}>
        <label class="f sm" for="eq">כמה צריכים השכרת ציוד (€99 לאדם)</label>
        <input id="eq" type="number" min="0" max="20" value="${draft.eq}" inputmode="numeric" class="num">
      </div>
      <div><label class="f sm" for="note">הערה (לא חובה)</label><textarea id="note" placeholder="למשל: צריכים חדר משפחתי, או 'הזמנו!'">${esc(draft.note)}</textarea></div>
      <div class="send-row"><button class="btn big confirm" id="save" type="button">${isIn ? "עדכון הפרטים" : "✓ מאשרים הגעה"}</button><span class="vstatus" id="vstatus" role="status"></span></div>
      ${isIn ? '<button type="button" class="linkbtn danger" id="cancel">לא מגיעים בסוף? ביטול ההגעה</button>' : ""}`;

    const sync = () => { draft.name = $("fname").value; draft.ages = $("ages").value.trim(); draft.eq = Math.max(0, Math.min(20, Number($("eq").value) || 0)); draft.note = $("note").value.trim(); };
    $("rsvp-form").querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => { sync(); const k = b.dataset.step; draft[k] = Math.max(k === "a" ? 1 : 0, Math.min(12, draft[k] + Number(b.dataset.d))); if (!draft.k) draft.ages = ""; renderForm(); }));
    const submit = async (status) => {
      sync();
      const st = $("vstatus");
      if (!clean(draft.name)) { st.className = "vstatus err"; st.textContent = "כתבו את שם המשפחה"; $("fname").focus(); return; }
      if (status === "yes" && draft.k > 0 && !draft.ages) { st.className = "vstatus err"; st.textContent = "חסרים גילאי הילדים (בשביל המחיר מבבי)"; $("ages").focus(); return; }
      const prev = rsvps[keyOf(draft.name)];
      if (status === "yes" && prev && prev.status === "yes" && (!saved || keyOf(saved.name) !== keyOf(draft.name)) && !confirm(`משפחת ${clean(draft.name)} כבר אישרה. לעדכן את הפרטים שלה?`)) return;
      $("save").disabled = true; st.className = "vstatus"; st.textContent = "שומר…";
      try {
        const x = Object.assign({}, draft, { status });
        await saveRsvp(x);
        saved = rsvps[keyOf(draft.name)]; draft.name = saved.name;
        st.className = "vstatus good"; st.textContent = status === "yes" ? "אושר! עכשיו וואטסאפ לבבי" : "ההגעה בוטלה";
        renderKpis(); renderBoard(); renderNext(status === "yes");
        if (status === "yes" && window.matchMedia("(max-width:860px)").matches) $("rsvp-next").scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(renderForm, 1400);
      } catch (e) {
        st.className = "vstatus err"; st.textContent = "השמירה נכשלה, נסו שוב בעוד רגע"; $("save").disabled = false;
      }
    };
    $("save").onclick = () => submit("yes");
    if ($("cancel")) $("cancel").onclick = () => { if (confirm("לבטל את ההגעה של משפחת " + saved.name + "?")) submit("no"); };
  }

  function renderNext(justSaved) {
    const x = saved;
    const el = $("rsvp-next");
    if (!x) {
      el.className = "panel next idle";
      el.innerHTML = `<span class="sn">2</span><h3>אחרי האישור: וואטסאפ ל${esc(A.name)}</h3><p>כאן תופיע הודעה מוכנה עם כל הפרטים שלכם ומספר ההצעה. לחיצה אחת פותחת אותה בוואטסאפ.</p>`;
      return;
    }
    if (x.status === "no") {
      el.className = "panel next";
      el.innerHTML = `<h3>ההגעה בוטלה</h3><p>חבל שלא הפעם. אם משהו משתנה, אפשר לאשר שוב כאן עד ${dl()}.</p>`;
      return;
    }
    const text = waText(x);
    el.className = "panel next ready" + (justSaved ? " pop" : "");
    el.innerHTML = `<span class="sn">2</span><h3>מעולה! עכשיו שולחים ל${esc(A.name)}</h3>
      <p>האישור כאן הוא רק בשביל הקבוצה. המקום נשמר רק אחרי שסוגרים מול ${esc(A.name.split(" ")[0])}. זו ההודעה שתישלח, ואפשר לערוך אותה בוואטסאפ לפני השליחה.</p>
      <pre class="wa-preview">${esc(text)}</pre>
      <a class="btn wa big" href="${waLink(text)}" target="_blank" rel="noopener">${WA_ICON} פתיחה בוואטסאפ ושליחה ל${esc(A.name.split(" ")[0])}</a>
      <div class="tiny">לא נפתח? שמרו את המספר <bdi dir="ltr">${A.phoneDisplay}</bdi> והדביקו את ההודעה. <button type="button" class="linkbtn" id="copy">העתקת ההודעה</button></div>
      <p class="tiny">צעד 3: ${esc(A.name.split(" ")[0])} חוזר אליכם עם ההזמנה והתשלום. כשסגרתם, עדכנו כאן בהערה "הזמנו".</p>`;
    $("copy").onclick = async () => { try { await navigator.clipboard.writeText(text); $("copy").textContent = "הועתק ✓"; } catch (e) { $("copy").textContent = "לא הצלחתי להעתיק"; } };
  }

  function renderBoard() {
    const t = totals();
    $("who-sub").innerHTML = t.coming.length
      ? `${t.coming.length} משפחות אישרו הגעה, ${t.ppl} נוסעים (${t.adults} מבוגרים, ${t.kids} ילדים).`
      : "עוד אף משפחה לא אישרה. היו הראשונים.";
    if (!t.coming.length) {
      $("board").innerHTML = `<div class="panel empty"><p>הרשימה ריקה כרגע. משפחה שמאשרת הגעה מופיעה כאן מיד.</p><a class="btn" href="#rsvp">לאישור הגעה</a></div>`;
      return;
    }
    $("board").innerHTML = t.coming.map((x) => {
      const booked = /הזמנו|סגרנו|שילמנו/.test(x.note || "");
      const mine = saved && keyOf(saved.name) === keyOf(x.name);
      return `<div class="fam yes${mine ? " mine" : ""}"><div class="fam-top"><b>משפחת ${esc(x.name)}</b>${booked ? '<span class="st booked">הזמינו ✓</span>' : '<span class="st yes">מגיעים</span>'}</div>
        <div class="tiny">${x.a} מבוגרים${x.k ? `, ${x.k} ילדים` : ""}${x.ages ? ` (${esc(x.ages)})` : ""}${x.eq ? ` · ציוד ל-${x.eq}` : ""}</div>
        ${x.note && !booked ? `<div class="fam-note">${esc(x.note)}</div>` : ""}
        ${mine ? "" : `<button type="button" class="linkbtn" data-pick="${esc(keyOf(x.name))}">זו המשפחה שלנו, לעדכון ←</button>`}</div>`;
    }).join("");
    $("board").querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => { const x = rsvps[b.dataset.pick]; saved = x; draft = JSON.parse(JSON.stringify(x)); store.set(ME, x.name); renderForm(); renderNext(); renderBoard(); $("rsvp").scrollIntoView({ behavior: "smooth" }); }));
  }

  function renderDeal() {
    $("deal-sub").innerHTML = `${esc(D.receivedNote)} · מספר הצעה <bdi dir="ltr">${esc(D.id)}</bdi>`;
    $("deal-body").innerHTML = `
      <div class="panel price-card">
        <div class="pc-top"><div><div class="tiny">מחיר החבילה</div><div class="big num">${eur(D.price)}</div><div class="tiny">${esc(D.priceNote)}</div></div>
          <div class="pc-when"><b><bdi dir="ltr">${dm(D.from)}–${dm(D.to)}</bdi></b><span>${dow(D.from)} עד ${dow(D.to)} · ${D.nights} לילות</span></div></div>
        <h3>מה כלול</h3>
        <ul class="incl-list">${D.includes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
        <a class="btn ghost" href="${esc(D.quoteUrl)}" target="_blank" rel="noopener">להצעה המלאה באתר Skideal</a>
      </div>
      <div class="deal-side">
        <div class="panel place">
          <h3>המלון</h3><p><b>${esc(D.hotel)}</b>, בכפר קניו שבעמק Grandvalira. חצי פנסיון, ספא בתשלום.</p>
          <a class="btn ghost" href="${esc(D.hotelUrl)}" target="_blank" rel="noopener">לעמוד המלון</a>
        </div>
        <div class="panel place">
          <h3>אתר הסקי</h3><p><b>${esc(D.skiArea)}</b>, אתר הסקי הגדול בפירנאים: ${D.km} ק"מ מסלולים, בגובה <bdi dir="ltr">${D.lo.toLocaleString("en-US")}–${D.hi.toLocaleString("en-US")}</bdi> מ'. הפס כולל 6 ימי גלישה.</p>
          <a class="btn ghost" href="${esc(D.skiAreaUrl)}" target="_blank" rel="noopener">לאתר של Grandvalira</a>
        </div>
        <div class="panel">
          <h3>לא כלול</h3>
          <table class="ex">${D.excludes.map((e) => `<tr><td>${esc(e.t)}</td><td>${esc(e.v)}</td></tr>`).join("")}</table>
        </div>
      </div>`;
  }

  function renderFlights() {
    const plane = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
    $("flight-cards").innerHTML = D.flights.map((f) => `<div class="panel flight">
      <div class="fl-dir">${plane}<b>${esc(f.dir)}</b><span>יום ${dow(f.date)}, <bdi dir="ltr">${dm(f.date)}.2027</bdi></span></div>
      <div class="fl-route"><div><span class="tiny">המראה</span><b class="num"><bdi dir="ltr">${esc(f.dep)}</bdi></b><span>${esc(f.from)}</span></div><i aria-hidden="true"></i><div><span class="tiny">נחיתה</span><b>${esc(f.to)}</b></div></div>
    </div>`).join("") + `<div class="panel bag"><b>כבודה:</b> עד 25 ק"ג לנוסע כולל ציוד סקי או סנובורד (הטסת ציוד חינם), ועוד תיק גב עד 5 ק"ג.</div>`;
  }

  /* cost calculator */
  let calc = store.get("ski2027-calc", { a: 2, k: 3, kidPct: 100, eq: 0 });
  function renderCalc() {
    const c = calc;
    const people = c.a + c.k;
    const pkg = c.a * D.price + c.k * D.price * (c.kidPct / 100);
    const tax = 2.09 * D.nights * people;
    const eqc = 99 * c.eq;
    const total = pkg + tax + eqc;
    const stepper = (key, label, val) => `<span class="stepper"><span class="sl">${label}</span><button type="button" data-c="${key}" data-d="-1" aria-label="פחות ${label}">−</button><output class="num">${val}</output><button type="button" data-c="${key}" data-d="1" aria-label="עוד ${label}">+</button></span>`;
    $("calc").innerHTML = `
      <div class="vb-row">${stepper("a", "מבוגרים", c.a)}${stepper("k", "ילדים", c.k)}${stepper("eq", "ציוד ל-", c.eq)}</div>
      <label class="kidpct">מחיר ילד = <input type="number" id="kidpct" min="0" max="100" step="5" value="${c.kidPct}" class="num" inputmode="numeric"> % ממבוגר <span class="tiny">(עד שבבי ייתן מחיר)</span></label>
      <table class="ex sum">
        <tr><td>חבילה: ${c.a} × ${eur(D.price)}${c.k ? ` + ${c.k} ילדים × ${eur(D.price * c.kidPct / 100)}` : ""}</td><td>${eur(pkg)}</td></tr>
        <tr><td>מס תיירות: ${people} × 7 לילות × €2.09</td><td>${eur(tax)}</td></tr>
        ${c.eq ? `<tr><td>השכרת ציוד: ${c.eq} × €99</td><td>${eur(eqc)}</td></tr>` : ""}
        <tr class="tot"><td>סה"כ משוער למשפחה</td><td>${eur(total)}</td></tr>
      </table>`;
    $("calc").querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { const k = b.dataset.c; calc[k] = Math.max(k === "a" ? 1 : 0, Math.min(15, calc[k] + Number(b.dataset.d))); store.set("ski2027-calc", calc); renderCalc(); }));
    $("kidpct").onchange = (e) => { calc.kidPct = Math.max(0, Math.min(100, Number(e.target.value) || 0)); store.set("ski2027-calc", calc); renderCalc(); };
  }

  function renderFine() {
    $("fine-list").innerHTML = D.fine.map((x) => `<li>${esc(x)}</li>`).join("") + `<li>אנשי קשר: ${esc(A.name)}, ${esc(A.role)} · וואטסאפ <a href="https://wa.me/${A.whatsapp}" target="_blank" rel="noopener"><bdi dir="ltr">${A.phoneDisplay}</bdi></a> · <a href="mailto:${esc(A.email)}">${esc(A.email)}</a></li>`;
    $("footer").innerHTML = `<span>סקי פורים 2027 · ${esc(D.resort)}</span><span>עודכן <bdi dir="ltr">${dm(T.lastUpdated)}.${T.lastUpdated.slice(0, 4)}</bdi></span><span>${api ? "הסימונים נשמרים בגיליון משותף" : "מצב הדגמה"}</span>`;
  }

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
    const on = () => { bar.classList.toggle("scrolled", window.scrollY > 8); bar.classList.toggle("past-hero", window.scrollY > 380); };
    window.addEventListener("scroll", on, { passive: true }); on();
  }

  async function init() {
    renderHero(); tick(); setInterval(tick, 1000);
    renderSteps(); renderDeal(); renderFlights(); renderCalc(); renderFine();
    try { await loadRsvps(); } catch (e) { console.warn("rsvp load failed", e); }
    loadMine();
    renderKpis(); renderBoard(); renderForm(); renderNext();
    watchToc(); watchScroll();
    if (location.hash) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
    if (api) setInterval(async () => { try { await loadRsvps(); renderKpis(); renderBoard(); } catch (e) {} }, 60000);
  }
  init();
})();
