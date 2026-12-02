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
  const LS = "ski2027-rsvp2", ME = "ski2027-myname", CACHE = "ski2027-cache-" + D.id;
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
    return { name, status: c === "no" ? "no" : "yes", a: d.a || 0, k: d.k || 0, ages: d.ages || "", ad: d.ad || [], kd: d.kd || [], eq: d.eq || 0, note: d.note || "", ts: v.ts };
  }
  async function loadRsvps() {
    if (!api) { rsvps = store.get(LS, {}); return; }
    const r = await fetch(api + (api.includes("?") ? "&" : "?") + "action=list&t=" + Date.now());
    const j = await r.json();
    const next = {};
    (j.votes || []).forEach((v) => { const x = decode(v); if (!x) return; const k = keyOf(x.name); if (!next[k] || next[k].ts <= x.ts) next[k] = x; });
    rsvps = next;
    store.set(CACHE, next);
  }
  async function post(v) {
    const r = await fetch(api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(v) });
    return r.json();
  }
  async function saveRsvp(x) {
    const name = clean(x.name);
    const nm = (t) => String(t || "").trim().slice(0, 20);
    const ad = (x.ad || []).slice(0, x.a).map(nm), kd = (x.kd || []).slice(0, x.k).map((c) => [nm(c[0]), String(c[1] || "").trim().slice(0, 3)]);
    const base = { n: name, a: x.a, k: x.k, ages: x.ages.slice(0, 80), ad, kd, eq: x.eq };
    const room = 495 - JSON.stringify(Object.assign({ note: "" }, base)).length;
    const detail = JSON.stringify(Object.assign(base, { note: x.note.slice(0, Math.max(0, Math.min(250, room))) }));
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
      el.innerHTML = `<div class="t-head">ההרשמה נסגרה</div><div class="t-sub">מי שעוד לא נרשם, כתבו בקבוצה.</div>`;
      mini.textContent = "ההרשמה נסגרה";
      return;
    }
    const urgency = t.ms < 864e5 ? " u3" : t.ms < 2 * 864e5 ? " u2" : " u1";
    el.className = "timer" + urgency;
    const cell = (n, l) => `<div class="t-cell"><b class="num">${pad(n)}</b><span>${l}</span></div>`;
    el.innerHTML = `<div class="t-head">⏳ נשאר להירשם</div>
      <div class="t-cells" dir="ltr">${cell(t.d, "ימים")}<i>:</i>${cell(t.h, "שעות")}<i>:</i>${cell(t.m, "דקות")}<i>:</i>${cell(t.s, "שניות")}</div>
      <div class="t-sub">עד ${dl()}. אחרי זה ההנחה והמקומות לא מובטחים.</div>`;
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
    $("eyebrow").innerHTML = `${esc(D.valley)}, ${esc(D.country)} · ${esc(D.hotel)}`;
    $("hero-sub").innerHTML = `${dm(D.from)} עד ${dm(D.to)}.2027 · ${D.nights} לילות · טיסה ישירה, מלון ספא וסקי פס לכל העמק`;
    $("price-tag").innerHTML = `<span class="pt-was"><s>${eur(D.listPrice)}</s> <span class="pt-off">€${D.discount} הנחה לקבוצה 🎉</span></span>
      <span class="pt-now num">${eur(D.price)}</span><span class="pt-for">לאדם מעל גיל 12 בחדר זוגי</span>`;
  }
  function renderPlace() {
    const P = D.photos || {};
    if (P.hero) document.querySelector(".hero").style.setProperty("--hero-img", `url("${P.hero}")`);
    const card = (img, alt, tag, title, lead, pts, links) => `<article class="show">
      <div class="show-img"${img ? ` style="background-image:url('${img}')"` : ""} role="img" aria-label="${esc(alt)}"><span class="show-tag">${tag}</span></div>
      <div class="show-body"><h2>${title}</h2><p class="lead">${lead}</p>
        <ul class="pts">${pts.map(([i, t]) => `<li><span aria-hidden="true">${i}</span>${t}</li>`).join("")}</ul>
        <div class="links">${links}</div></div></article>`;
    $("place").innerHTML =
      card(P.town, "העיירה מאירהופן בחורף", "🏨 המלון", esc(D.hotel),
        "מלון בוטיק 4 כוכבים בלב מאירהופן, ליד הרכבל. Skideal מגדירים אותו המלון הטוב בעיירה.",
        [["🏊", "בריכה על הגג וג'קוזי חיצוני, עם נוף להרים"], ["🧖", "ספא חינם: סאונות, מקלחות ארומטיות וחדר כושר"], ["🪟", "50 חדרים בלבד, עם חלונות פנורמיים"], ["🥐", "ארוחת בוקר כל יום, ובערב מסעדות בעיירה במרחק הליכה"]],
        `<a class="btn" href="${esc(D.hotelUrl)}" target="_blank" rel="noopener">לתמונות המלון</a>`) +
      card(P.ahorn, "משפחה ליד הרכבל בהר אהורן", "⛷ אתר הסקי", "מאירהופן והצילרטל",
        `סקי פס ${esc(D.skiArea)} ל-6 ימים: ${D.km} ק"מ מסלולים בכל העמק, כולל הקרחון.`,
        [["🏔", "קרחון הינטרטוקס עד 3,250 מ', שלג אמין גם בסוף מרץ"], ["😱", "הארקירי: המסלול התלול באוסטריה, שיפוע 78%"], ["🏂", "PenkenPark, פארק סנובורד ברמה עולמית"], ["🧒", "גן סקי לילדים בפנקן, ומסלול עמק של 5.5 ק\"מ באהורן"]],
        `<a class="btn" href="${esc(D.skiAreaUrl)}" target="_blank" rel="noopener">לאתר הסקי</a>`) +
      (P.kids ? `<figure class="strip"><div style="background-image:url('${P.kids}')" role="img" aria-label="גן הסקי לילדים בפנקן"></div><div style="background-image:url('${P.hero}')" role="img" aria-label="גולשים על מסלול רחב במאירהופן"></div><figcaption>${esc(P.credit || "")}</figcaption></figure>` : "");
  }
  function renderWhoMini() {
    const t = totals();
    const el = $("joined");
    if (loading && !t.coming.length) { el.innerHTML = `<div class="j-head">🔥 מי כבר בפנים? <span class="j-load">בודקים…</span></div><div class="j-list">${'<span class="j-chip sk"><span class="j-av"></span><i></i></span>'.repeat(3)}</div>`; return; }
    if (!t.coming.length) { el.innerHTML = `<div class="j-head">🔥 מי כבר בפנים?</div><div class="j-empty">עוד אף משפחה לא נרשמה. תהיו הראשונים!</div>`; return; }
    const recent = t.coming.slice().reverse();
    el.innerHTML = `<div class="j-head">🔥 ${t.coming.length === 1 ? "משפחה אחת כבר בפנים" : t.coming.length + " משפחות כבר בפנים"} · ${t.ppl} נוסעים</div>
      <div class="j-list">${recent.map((x, i) => `<a class="j-chip${i === 0 ? " new" : ""}" href="#who"><span class="j-av" aria-hidden="true">${esc(x.name.trim().charAt(0))}</span>${esc(x.name)}${i === 0 ? '<small>חדש!</small>' : ""}</a>`).join("")}
      <a class="j-chip you" href="#rsvp"><span class="j-av" aria-hidden="true">?</span>ואתם?</a></div>`;
  }

  function renderSteps() {
    $("steps").innerHTML = `
      <li class="step"><span class="sn">1</span><div><h3>בודקים כמה זה יוצא</h3><p>במחשבון למעלה, לפי מספר הנפשות.</p></div></li>
      <li class="step"><span class="sn">2</span><div><h3>נרשמים כאן</h3><p>שם המשפחה, כמה אנחנו ומה צריך. לוקח דקה.</p></div></li>
      <li class="step"><span class="sn">3</span><div><h3>מחכים לעדכון</h3><p>נעדכן את כל הרשומים לגבי ההזמנה והתשלום.</p></div></li>`;
  }

  /* RSVP form */
  let draft = { name: "", a: 2, k: 0, ages: "", ad: [], kd: [], eq: 0, note: "" };
  let saved = null; // the entry this browser saved or picked
  function loadMine() {
    const mine = rsvps[keyOf(store.get(ME, ""))];
    if (mine) { saved = mine; draft = JSON.parse(JSON.stringify(mine)); }
    fixPeople();
  }
  function fixPeople() {
    draft.ad = (draft.ad || []).slice(0, draft.a); while (draft.ad.length < draft.a) draft.ad.push("");
    const old = (draft.ages || "").split(/[,\s]+/).filter(Boolean);
    draft.kd = (draft.kd || []).slice(0, draft.k); while (draft.kd.length < draft.k) draft.kd.push(["", old[draft.kd.length] || ""]);
  }
  function renderForm() {
    fixPeople();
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
        <span class="f sm">מי נוסע? <small>שם פרטי לכל אחד${draft.k ? ", וגיל לילדים" : ""}</small></span>
        <div class="people">
          ${draft.ad.map((n, i) => `<div class="prow"><span class="pl">מבוגר ${i + 1}</span><input type="text" data-ad="${i}" maxlength="20" autocomplete="off" placeholder="שם פרטי" value="${esc(n)}"></div>`).join("")}
          ${draft.kd.map((c, i) => `<div class="prow kid"><span class="pl">ילד/ה ${i + 1}</span><input type="text" data-kd="${i}" maxlength="20" autocomplete="off" placeholder="שם פרטי" value="${esc(c[0])}"><input type="number" data-kage="${i}" min="0" max="17" inputmode="numeric" class="num age" placeholder="גיל" aria-label="גיל ילד/ה ${i + 1}" value="${esc(c[1])}"></div>`).join("")}
        </div>
        <label class="f sm" for="eq">כמה צריכים השכרת ציוד (€99 לאדם)</label>
        <input id="eq" type="number" min="0" max="20" value="${draft.eq}" inputmode="numeric" class="num">
      </div>
      <div class="estimate" id="estimate"></div>
      <div><label class="f sm" for="note">הערה (לא חובה)</label><textarea id="note" placeholder="למשל: צריכים חדר משפחתי">${esc(draft.note)}</textarea></div>
      <div class="send-row"><button class="btn big confirm" id="save" type="button">${isIn ? "עדכון הפרטים" : "אנחנו בפנים! 🎿"}</button><span class="vstatus" id="vstatus" role="status"></span></div>
      ${isIn ? '<button type="button" class="linkbtn danger" id="cancel">לא מגיעים בסוף? ביטול ההרשמה</button>' : ""}`;
    renderEstimate();

    $("eq").oninput = () => { sync(); renderEstimate(); };
    const sync = () => { draft.name = $("fname").value;
      $("rsvp-form").querySelectorAll("[data-ad]").forEach((e) => (draft.ad[+e.dataset.ad] = e.value.trim()));
      $("rsvp-form").querySelectorAll("[data-kd]").forEach((e) => (draft.kd[+e.dataset.kd][0] = e.value.trim()));
      $("rsvp-form").querySelectorAll("[data-kage]").forEach((e) => (draft.kd[+e.dataset.kage][1] = e.value.trim()));
      draft.ages = draft.kd.map((c) => c[1]).filter(Boolean).join(", "); draft.eq = Math.max(0, Math.min(20, Number($("eq").value) || 0)); draft.note = $("note").value.trim(); };
    $("rsvp-form").querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => { sync(); const k = b.dataset.step; draft[k] = Math.max(k === "a" ? 1 : 0, Math.min(12, draft[k] + Number(b.dataset.d))); fixPeople(); renderForm(); }));
    const submit = async (status) => {
      sync();
      const st = $("vstatus");
      if (!clean(draft.name)) { st.className = "vstatus err"; st.textContent = "כתבו את שם המשפחה"; $("fname").focus(); return; }
      const missAge = draft.kd.findIndex((c) => !c[1]);
      if (status === "yes" && missAge >= 0) { st.className = "vstatus err"; st.textContent = "חסר גיל לילד/ה " + (missAge + 1); $("rsvp-form").querySelector(`[data-kage="${missAge}"]`).focus(); return; }
      const prev = rsvps[keyOf(draft.name)];
      if (status === "yes" && prev && prev.status === "yes" && (!saved || keyOf(saved.name) !== keyOf(draft.name)) && !confirm(`משפחת ${clean(draft.name)} כבר אישרה. לעדכן את הפרטים שלה?`)) return;
      $("save").disabled = true; st.className = "vstatus"; st.textContent = "שומר…";
      try {
        const x = Object.assign({}, draft, { status });
        await saveRsvp(x);
        saved = rsvps[keyOf(draft.name)]; draft.name = saved.name;
        st.className = "vstatus good"; st.textContent = status === "yes" ? "יש! אתם בפנים 🎉" : "ההגעה בוטלה";
        if (status === "yes") confetti();
        renderWhoMini(); renderBoard(); renderNext(status === "yes");
        if (status === "yes" && window.matchMedia("(max-width:860px)").matches) $("rsvp-next").scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(renderForm, 1400);
      } catch (e) {
        st.className = "vstatus err"; st.textContent = "השמירה נכשלה, נסו שוב בעוד רגע"; $("save").disabled = false;
      }
    };
    $("save").onclick = () => submit("yes");
    if ($("cancel")) $("cancel").onclick = () => { if (confirm("לבטל את ההרשמה של משפחת " + saved.name + "?")) submit("no"); };
  }

  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
    const bits = ["❄", "🎿", "⛷", "🏂", "🎉", "❄", "🎭", "❄"];
    for (let i = 0; i < 46; i++) {
      const b = document.createElement("i");
      b.textContent = bits[i % bits.length];
      b.style.left = Math.random() * 100 + "vw";
      b.style.animationDelay = Math.random() * 0.6 + "s";
      b.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
      b.style.fontSize = 16 + Math.random() * 18 + "px";
      box.appendChild(b);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4200);
  }

  /* family cost calculator (kids priced like adults until Bebe gives a kids price) */
  let calc = (() => { const c = store.get("ski2027-calc2", null); return c && c.a ? c : { a: 2, k: 2, eq: 0 }; })();
  function renderCalc() {
    const c = calc, n = c.a + c.k;
    const pkg = n * D.price, saved = n * D.discount, tax = D.cityTax * D.nights * n, eqc = c.eq * D.rental;
    const total = pkg + tax + eqc;
    const st = (key, label, val, sub) => `<div class="cstep"><span class="cl">${label}${sub ? `<small>${sub}</small>` : ""}</span><div class="stepper"><button type="button" data-c="${key}" data-d="-1" aria-label="פחות ${label}">−</button><output class="num">${val}</output><button type="button" data-c="${key}" data-d="1" aria-label="עוד ${label}">+</button></div></div>`;
    $("calc").innerHTML = `
      <div class="calc-in">${st("a", "מבוגרים", c.a, "")}${st("k", "ילדים", c.k, "")}${st("eq", "השכרת ציוד", c.eq, "€99 לאדם")}</div>
      <div class="calc-out">
        <div class="co-total"><span>סה"כ למשפחה של ${n}</span><b class="num">${eur(total)}</b><span class="co-save">חסכתם ${eur(saved)} בזכות הנחת הקבוצה 🎉</span></div>
        <table class="ex sum">
          <tr><td>חבילה: ${n} × ${eur(D.price)}</td><td>${eur(pkg)}</td></tr>
          ${eqc ? `<tr><td>השכרת ציוד: ${c.eq} × ${eur(D.rental)}</td><td>${eur(eqc)}</td></tr>` : ""}
          <tr><td>מס עירוני: ${n} × ${D.nights} לילות × €2.20</td><td>${eur(tax)}</td></tr>
        </table>
        <p class="tiny">${c.k ? "הילדים מחושבים כמו מבוגרים. אם יהיה מחיר ילד נמוך יותר, הסכום ירד. " : ""}לא כולל ארוחות ערב, שיעורים וקייטנה.</p>
        <button type="button" class="btn big confirm" id="calc-go">אלה אנחנו! להרשמה</button>
      </div>`;
    $("calc").querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { const k = b.dataset.c; calc[k] = Math.max(k === "a" ? 1 : 0, Math.min(k === "eq" ? 20 : 12, calc[k] + Number(b.dataset.d))); if (calc.eq > calc.a + calc.k) calc.eq = calc.a + calc.k; store.set("ski2027-calc2", calc); renderCalc(); }));
    $("calc-go").onclick = () => {
      draft.a = calc.a; draft.k = calc.k; draft.eq = calc.eq; fixPeople();
      renderForm(); $("rsvp").scrollIntoView({ behavior: "smooth" });
      setTimeout(() => { const f = $("fname"); if (f && !f.value) f.focus({ preventScroll: true }); }, 600);
    };
  }

  function renderEstimate() {
    const a = draft.a, k = draft.k, eq = Math.max(0, Math.min(20, Number(($("eq") || {}).value) || 0));
    const tax = D.cityTax * D.nights * (a + k);
    const total = (a + k) * D.price + eq * D.rental + tax;
    $("estimate").innerHTML = `<div class="est-top"><span>הערכה למשפחה</span><b class="num">${eur(total)}</b></div>
      <div class="tiny">${a + k} × ${eur(D.price)}${eq ? ` + ציוד ${eq} × ${eur(D.rental)}` : ""} + מס עירוני ${eur(tax)}${k ? ". ילדים מחושבים כמו מבוגרים" : ""}</div>`;
  }

  function renderNext(justSaved) {
    const x = saved;
    const el = $("rsvp-next");
    if (!x) {
      el.className = "panel next idle";
      el.innerHTML = `<span class="sn">✓</span><h3>אחרי ההרשמה</h3><p>תופיעו ברשימת "מי כבר בפנים", ונעדכן את כל הרשומים לגבי ההזמנה והתשלום.</p>`;
      return;
    }
    if (x.status === "no") {
      el.className = "panel next";
      el.innerHTML = `<h3>ההרשמה בוטלה</h3><p>חבל שלא הפעם. אם משהו משתנה, אפשר להירשם שוב כאן עד ${dl()}.</p>`;
      return;
    }
    const n = (x.a || 0) + (x.k || 0);
    const total = n * D.price + (x.eq || 0) * D.rental + D.cityTax * D.nights * n;
    const share = `נרשמנו לסקי פורים במאירהופן 🎿 מי מצטרף? ${location.origin && location.origin.startsWith("http") ? location.origin : "https://ski.brandt.best"}`;
    el.className = "panel next ready" + (justSaved ? " pop" : "");
    el.innerHTML = `<span class="sn">✓</span><h3>יש! משפחת ${esc(x.name)} בפנים 🎉</h3>
      <p>${x.a} מבוגרים${x.k ? `, ${x.k} ילדים` : ""}${x.eq ? ` · ציוד ל-${x.eq}` : ""} · הערכה: ${eur(total)}</p>
      <p>נעדכן את כל הרשומים לגבי ההזמנה והתשלום. אפשר לחזור ולעדכן פרטים כאן בכל רגע.</p>
      <a class="btn wa big" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener">${WA_ICON} שתפו בקבוצה ותזרזו את השאר</a>`;
  }

  function renderBoard() {
    const t = totals();
    $("who-sub").innerHTML = t.coming.length
      ? `${t.coming.length === 1 ? "משפחה אחת" : t.coming.length + " משפחות"} כבר בפנים: ${t.ppl} נוסעים (${t.adults} מבוגרים, ${t.kids} ילדים). חסרים רק אתם?`
      : "עוד אף משפחה לא אישרה. תהיו הראשונים.";
    if (loading && !t.coming.length) { $("who-sub").textContent = "טוענים את הרשימה…"; $("board").innerHTML = '<div class="fam sk"></div>'.repeat(2); return; }
    if (!t.coming.length) {
      $("board").innerHTML = `<div class="panel empty"><p>הרשימה ריקה כרגע. משפחה שנרשמת מופיעה כאן מיד.</p><a class="btn" href="#rsvp">לאישור הגעה</a></div>`;
      return;
    }
    $("board").innerHTML = t.coming.map((x) => {
      const booked = /הזמנו|סגרנו|שילמנו/.test(x.note || "");
      const mine = saved && keyOf(saved.name) === keyOf(x.name);
      return `<div class="fam yes${mine ? " mine" : ""}"><div class="fam-top"><b>משפחת ${esc(x.name)}</b>${booked ? '<span class="st booked">הזמינו ✓</span>' : '<span class="st yes">מגיעים</span>'}</div>
        <div class="tiny">${x.a} מבוגרים${x.k ? `, ${x.k} ילדים` : ""}${x.ages ? ` (${esc(x.ages)})` : ""}${x.eq ? ` · ציוד ל-${x.eq}` : ""}</div>
        ${(x.ad || []).some(Boolean) || (x.kd || []).some((c) => c[0]) ? `<div class="names">${(x.ad || []).filter(Boolean).map((n) => `<span>${esc(n)}</span>`).join("")}${(x.kd || []).filter((c) => c[0]).map((c) => `<span class="kid">${esc(c[0])}${c[1] ? ` <small>${esc(c[1])}</small>` : ""}</span>`).join("")}</div>` : ""}
        ${x.note && !booked ? `<div class="fam-note">${esc(x.note)}</div>` : ""}
        ${mine ? "" : `<button type="button" class="linkbtn" data-pick="${esc(keyOf(x.name))}">זו המשפחה שלנו, לעדכון ←</button>`}</div>`;
    }).join("");
    $("board").querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => { const x = rsvps[b.dataset.pick]; saved = x; draft = JSON.parse(JSON.stringify(x)); store.set(ME, x.name); renderForm(); renderNext(); renderBoard(); $("rsvp").scrollIntoView({ behavior: "smooth" }); }));
  }

  function renderDeal() {
    $("deal-sub").innerHTML = `${esc(D.receivedNote)} · מספר הצעה <bdi dir="ltr">${esc(D.id)}</bdi>`;
    $("deal-body").innerHTML = `
      <div class="panel price-card">
        <div class="pc-top"><div><div class="tiny">מחיר החבילה לאדם</div><div class="pc-price"><s class="num">${eur(D.listPrice)}</s> <span class="big num">${eur(D.price)}</span></div><div class="tiny">${esc(D.priceNote)}, אחרי הנחה של €${D.discount}</div></div>
          <div class="pc-when"><b><bdi dir="ltr">${dm(D.from)}–${dm(D.to)}</bdi></b><span>${dow(D.from)} עד ${dow(D.to)} · ${D.nights} לילות</span></div></div>
        <h3>מה כלול</h3>
        <ul class="incl-list">${D.includes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
        <div class="links"><a class="btn ghost" href="${esc(D.hotelUrl)}" target="_blank" rel="noopener">המלון</a><a class="btn ghost" href="${esc(D.skiAreaUrl)}" target="_blank" rel="noopener">אתר הסקי</a><a class="btn ghost" href="${esc(D.quoteUrl)}" target="_blank" rel="noopener">ההצעה המלאה</a></div>
      </div>
      <div class="panel">
        <h3>תוספות ומה לא כלול</h3>
        <table class="ex">${D.excludes.map((e) => `<tr><td>${esc(e.t)}</td><td>${esc(e.v)}</td></tr>`).join("")}</table>
      </div>`;
  }

  function renderFaq() {
    const q = [
      ["כמה עולה לילדים?", "בינתיים המחשבון מחשב ילדים כמו מבוגרים. אם יהיה מחיר ילד נמוך יותר, נעדכן. כתבו את גילאי הילדים בהרשמה."],
      ["יש חדרים למשפחה עם 3 ילדים?", "תלוי בזמינות במלון, ולכן כדאי להירשם מוקדם. המחיר שבדף הוא לאדם בחדר זוגי."],
      ["מה עם ארוחת ערב?", "כלולה רק ארוחת בוקר. בערב יוצאים למסעדות בעיירה, במרחק הליכה מהמלון."],
      ["שיעורים וקייטנה לילדים?", `יש שיעורי סקי וסנובורד (מ-€179). קייטנת סקי בעברית פועלת בתאריכים נבחרים, ונבדוק אם היא פועלת בשבוע שלנו.`],
      ["לאן טסים ומתי?", `טיסה ישירה במטוס הסקי של Skideal ל${esc(D.flightsTo)}, הלוך ביום ${dow(D.from)} <bdi dir="ltr">${dm(D.from)}</bdi> וחזור ביום ${dow(D.to)} <bdi dir="ltr">${dm(D.to)}</bdi>. השעות והשדה הסופי עשויים להשתנות. מאינסברוק הנסיעה לעיירה כשעה, ממינכן כשעתיים.`],
      ["מה עם הכבודה והציוד?", "25 ק\"ג לנוסע כולל ציוד סקי או סנובורד, ועוד תיק גב עד 5 ק\"ג. מי שמביא ציוד משלו לא משלם על הטסה. השכרה במקום: €99 ל-6 ימים."],
      ["האותיות הקטנות", `<ul class="fine">${D.fine.map((x) => `<li>${esc(x)}</li>`).join("")}<li>מס תיירות עירוני €2.20 לאדם ללילה, משלמים במלון.</li></ul>`],
    ];
    $("faq-list").innerHTML = q.map(([h, b]) => `<details class="qa"><summary>${h}</summary><div>${b}</div></details>`).join("");
    $("footer").innerHTML = `<span>סקי פורים 2027 · ${esc(D.resort)}</span><span>חבילה של Skideal</span><span>עודכן <bdi dir="ltr">${dm(T.lastUpdated)}.${T.lastUpdated.slice(0, 4)}</bdi></span>`;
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

  let loading = true;
  async function init() {
    const pending = loadRsvps(); // start the slow request first
    if (api) rsvps = store.get(CACHE, {}); // show the last known list right away
    renderHero(); tick(); setInterval(tick, 1000);
    loadMine();
    renderWhoMini(); renderBoard(); renderForm(); renderNext();
    renderPlace(); renderSteps(); renderDeal(); renderFaq(); renderCalc();
    watchToc(); watchScroll();
    try { await pending; } catch (e) { console.warn("rsvp load failed", e); }
    loading = false;
    const typing = $("rsvp-form").contains(document.activeElement);
    if (!saved) loadMine();
    renderWhoMini(); renderBoard();
    if (!typing) { renderForm(); renderNext(); }
    if (location.hash) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
    if (api) setInterval(async () => { try { await loadRsvps(); renderWhoMini(); renderBoard(); } catch (e) {} }, 60000);
  }
  init();
})();
