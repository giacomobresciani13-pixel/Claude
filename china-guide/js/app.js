(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CHECK = "Check before you go";

  // localStorage can throw (private mode, storage full): never let it break the app.
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cr2:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("cr2:" + k, JSON.stringify(v)); } catch {} }
  };

  const D = { meta: null, setup: [], cities: [], phrases: [], emergency: null };
  const state = {
    done: store.get("done", {}),
    setupMode: store.get("setupMode", "time"),
    city: null, cat: "all", query: "", cityView: "list"
  };

  // ---------------- Small helpers ----------------
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2200);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("Copied: " + text); }
    catch { toast("Copy not available"); }
  }
  function speak(text, cantonese) {
    if (!("speechSynthesis" in window)) return toast("Speech not available on this device");
    const u = new SpeechSynthesisUtterance(text);
    u.lang = cantonese ? "zh-HK" : "zh-CN"; u.rate = 0.8;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  function showCard(zh, py, en) {
    $("#showZh").textContent = zh; $("#showPy").textContent = py || ""; $("#showEn").textContent = en || "";
    $("#showCard").hidden = false;
  }
  $("#showCard").addEventListener("click", () => ($("#showCard").hidden = true));

  function checkedLabel(lastChecked) {
    return lastChecked
      ? `<p class="checked ok">✓ Last checked: ${esc(lastChecked)}</p>`
      : `<p class="checked warn">⚠️ Not yet checked — ${CHECK.toLowerCase()}</p>`;
  }
  const orCheck = (v) => (v ? esc(v) : `<span class="check">${CHECK}</span>`);

  // ---------------- Tabs ----------------
  function showView(name) {
    $$(".tabbar button").forEach((x) => x.classList.toggle("active", x.dataset.view === name));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
    updateTopbar();
  }
  $$(".tabbar button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.view === "places" && state.city) location.hash = "";
    showView(b.dataset.view);
  }));

  function updateTopbar() {
    const inCity = $("#view-places").classList.contains("active") && state.city;
    $("#backBtn").hidden = !inCity;
    $("#topTitle").textContent = inCity ? state.city.name : "China Ready";
  }
  $("#backBtn").addEventListener("click", () => { location.hash = ""; });

  // ================= PART 1: SET UP YOUR TRIP =================
  const taskKey = (s, i) => `${s.id}:${i}`;
  const allTasks = () => D.setup.flatMap((s) => s.tasks.map((t, i) => ({ s, t, k: taskKey(s, i) })));

  function taskHtml({ s, t, k }, showSection) {
    const on = !!state.done[k];
    const whenLabel = D.meta.timeline.find((x) => x.id === t.when)?.label || "";
    return `<label class="task ${on ? "checked" : ""}">
      <input type="checkbox" data-k="${k}" ${on ? "checked" : ""}>
      <span>${esc(t.text)}<small>${showSection ? `${s.icon} ${esc(s.title)}` : esc(whenLabel)}</small></span>
    </label>`;
  }

  function renderSetup() {
    $$("#setupMode button").forEach((b) => b.classList.toggle("on", b.dataset.mode === state.setupMode));
    const open = $$("#setupList details[open]").map((d) => d.dataset.id);
    let html = "";
    if (state.setupMode === "time") {
      const tasks = allTasks();
      D.meta.timeline.forEach((ph) => {
        const list = tasks.filter((x) => x.t.when === ph.id);
        if (!list.length) return;
        html += `<h3 class="phase-title">${esc(ph.label)}</h3><div class="card">${list.map((x) => taskHtml(x, true)).join("")}</div>`;
      });
      html += `<p class="muted center">Tap "By topic" for the details and common problems of each step.</p>`;
    } else {
      D.setup.forEach((s) => {
        const n = s.tasks.filter((_, i) => state.done[taskKey(s, i)]).length;
        const complete = n === s.tasks.length;
        html += `<details class="step ${complete ? "done" : ""}" data-id="${s.id}">
          <summary><span class="step-ico">${s.icon}</span>
            <span class="step-title">${s.order}. ${esc(s.title)}</span>
            <span class="step-count">${complete ? "✓ Done" : `${n}/${s.tasks.length}`}</span></summary>
          <div class="step-body">
            <p class="why">${esc(s.why)}</p>
            ${checkedLabel(s.lastChecked)}
            ${s.tasks.map((t, i) => taskHtml({ s, t, k: taskKey(s, i) }, false)).join("")}
            ${s.id === "phrases" ? `<button class="btn wide" data-goto="phrases">Open Phrases 💬</button>` : ""}
            ${s.tips.length ? `<div class="problems"><h4>Common problems</h4>
              ${s.tips.map((p) => `<div class="problem"><b>${esc(p.q)}</b>${esc(p.a)}</div>`).join("")}</div>` : ""}
            ${s.note ? `<p class="note-line">${esc(s.note)}</p>` : ""}
          </div></details>`;
      });
    }
    $("#setupList").innerHTML = html;
    open.forEach((id) => { const d = $(`#setupList details[data-id="${id}"]`); if (d) d.open = true; });
    updateProgress();
  }

  $("#setupMode").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.setupMode = b.dataset.mode; store.set("setupMode", state.setupMode); renderSetup();
  });
  $("#setupList").addEventListener("change", (e) => {
    const k = e.target.dataset.k; if (!k) return;
    if (e.target.checked) state.done[k] = true; else delete state.done[k];
    store.set("done", state.done);
    renderSetup();
  });
  $("#setupList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-goto]"); if (b) showView(b.dataset.goto);
  });

  function updateProgress() {
    const tasks = allTasks();
    const n = tasks.filter((x) => state.done[x.k]).length;
    const pct = tasks.length ? Math.round((n / tasks.length) * 100) : 0;
    $("#progressPct").textContent = pct + "%";
    $("#progressBar").style.width = pct + "%";
    const order = D.meta.timeline.map((x) => x.id);
    const next = tasks.filter((x) => !state.done[x.k]).sort((a, b) => order.indexOf(a.t.when) - order.indexOf(b.t.when))[0];
    $("#progressNext").textContent = next ? `Next: ${next.t.text}` : "You're ready for China! 一路顺风 (yílù shùnfēng — have a good trip)";
  }

  // ================= PART 2: PLACES =================
  const statusBadge = { "coming-soon": ["soon", "Coming soon"], draft: ["draft", "Draft"], complete: ["ok", "Complete"] };

  function renderCityIndex() {
    $("#cityIndex").innerHTML = `
      <h2 class="section-h first">Places</h2>
      <p class="muted">Cities in the order we suggest for a first trip. Tap a city to see what to do there.</p>
      <div class="city-grid">${D.cities.map((c) => {
        const [cls, label] = statusBadge[c.status] || statusBadge.draft;
        return `<a class="city-card" href="#city=${c.id}">
          <div><b>${esc(c.name)}</b><span class="zh">${esc(c.zh)}</span><small>${esc(c.intro)}</small></div>
          <span class="badge ${cls}">${label}</span></a>`;
      }).join("")}</div>
      <p class="muted small">${esc(D.meta.holidays)}</p>`;
  }

  function overviewHtml(c) {
    const o = c.overview || {};
    const rows = [["Why go", o.whyGo], ["How many days", o.days], ["Best season", o.bestSeason],
      ["Where to stay", o.whereToStay], ["Getting around", o.gettingAround]];
    const getThere = (o.gettingThere || []).map((g) => `<li>${esc(g)}</li>`).join("");
    const filled = rows.some(([, v]) => v) || getThere;
    return `<details class="card pad overview" ${filled ? "open" : ""}>
      <summary class="card-h">City overview: why go, days, season, getting there${filled ? "" : " <span class=\"check\">(not written yet)</span>"}</summary>
      ${checkedLabel(o.lastChecked)}
      <dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${orCheck(v)}</dd>`).join("")}
        <dt>Getting there</dt><dd>${getThere ? `<ul>${getThere}</ul>` : orCheck(null)}</dd></dl>
    </details>`;
  }

  function cityPlaces() {
    const q = state.query.trim().toLowerCase();
    return state.city.places
      .filter((p) => state.cat === "all" || p.cat === state.cat)
      .filter((p) => !q || [p.name, p.zh, p.py, p.why, p.area, ...(p.tips || [])].join(" ").toLowerCase().includes(q));
  }

  function renderCity() {
    const c = state.city;
    const page = $("#cityPage");
    if (c.status === "coming-soon") {
      page.innerHTML = `<div class="scroll">${cityHead(c)}
        <div class="card pad center"><p class="big">🚧</p><p><b>Coming soon.</b> We're writing this city now.</p></div></div>`;
      return;
    }
    const cats = D.meta.categories;
    const used = Object.keys(cats).filter((k) => c.places.some((p) => p.cat === k));
    page.innerHTML = `<div class="scroll">
      ${cityHead(c)}
      ${c.status === "draft" ? `<div class="draft-note">📝 Draft: this city is not finished. Prices, opening hours and routes are not checked yet.</div>` : ""}
      ${overviewHtml(c)}
      ${c.goodToKnow.length ? `<div class="card pad"><h3 class="card-h">Good to know</h3><ul class="plain">${c.goodToKnow.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></div>` : ""}
      <h3 class="phase-title">Places to go</h3>
      <div class="segmented" id="cityViewMode"><button data-v="list">List</button><button data-v="map">Map</button></div>
      <div class="chips" id="catChips">
        <button class="chip" data-cat="all">All</button>
        ${used.map((k) => `<button class="chip" data-cat="${k}">${cats[k].icon} ${cats[k].label}</button>`).join("")}
      </div>
      <input id="search" type="search" placeholder="Search a place, dish, 中文…" autocomplete="off" value="${esc(state.query)}">
      <ul class="place-list" id="placeList"></ul>
      <div class="map-box" id="mapBox" hidden>
        <div id="map"></div>
        <div class="map-fallback" id="mapFallback" hidden>The map didn't load (slow or blocked network). The list works without it.</div>
      </div>
      <p class="muted small">The map needs internet; everything else works offline. Map labels in English are automatic translations: always use the Chinese name to show drivers.</p>
    </div>`;
    $("#catChips").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      state.cat = b.dataset.cat; refreshPlaces();
    });
    $("#search").addEventListener("input", (e) => { state.query = e.target.value; refreshPlaces(); });
    $("#cityViewMode").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.cityView = b.dataset.v; refreshPlaces();
    });
    refreshPlaces();
  }

  function cityHead(c) {
    return `<div class="city-head"><h2>${esc(c.name)}</h2><p class="zh-big">${esc(c.zh)}</p><p class="py">${esc(c.py)}</p>
      <p>${esc(c.intro)}</p></div>`;
  }

  function refreshPlaces() {
    const cats = D.meta.categories;
    $$("#catChips .chip").forEach((x) => x.classList.toggle("on", x.dataset.cat === state.cat));
    $$("#cityViewMode button").forEach((x) => x.classList.toggle("on", x.dataset.v === state.cityView));
    const list = cityPlaces();
    const isMap = state.cityView === "map";
    $("#placeList").hidden = isMap;
    $("#mapBox").hidden = !isMap;
    if (isMap) {
      $("#mapFallback").hidden = true;
      CityMap.show($("#map"), state.city, list, cats, openSheet, () => ($("#mapFallback").hidden = false));
    } else {
      CityMap.hide();
      $("#placeList").innerHTML = list.length ? list.map((p) => {
        const c = cats[p.cat];
        return `<li data-id="${p.id}"><div class="place-ico" style="background:${c.color}22">${c.icon}</div>
          <div class="place-txt"><b>${esc(p.name)}</b><small>${esc(p.zh)}${p.area ? " · " + esc(p.area) : ""}</small>
          <small class="why-line">${esc(p.why || "")}</small></div><span class="chev">›</span></li>`;
      }).join("") : `<li class="muted">No results.</li>`;
    }
  }
  $("#cityPage").addEventListener("click", (e) => {
    const li = e.target.closest("li[data-id]"); if (!li) return;
    openSheet(state.city.places.find((p) => p.id === li.dataset.id));
  });

  // ---------------- Place details (fixed template) ----------------
  function openSheet(p) {
    const city = state.city;
    const c = D.meta.categories[p.cat];
    const g = p.getThere || {};
    const metro = g.metro ? `🚇 ${esc(g.metro)}${g.exit ? `, exit ${esc(g.exit)}` : ` <span class="check">(exit: ${CHECK.toLowerCase()})</span>`}` : "";
    const listOrCheck = (arr) => (arr && arr.length ? `<ul class="plain">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : orCheck(null));
    $("#placeBody").innerHTML = `
      <span class="tag">${c.icon} ${c.label}</span>${p.area ? `<span class="tag">${esc(p.area)}</span>` : ""}
      <h3>${esc(p.name)}</h3>
      <p class="zh-big">${esc(p.zh)}</p>
      <p class="py">${esc(p.py)}</p>
      ${p.why ? `<p class="why-go">${esc(p.why)}</p>` : ""}
      ${checkedLabel(p.lastChecked)}
      <div class="actions">
        <button class="btn primary" data-act="show">🚕 Show to driver</button>
        <a class="btn" href="${Geo.navUrl(p, city)}" target="_blank" rel="noopener">🧭 Navigate (Amap)</a>
        <a class="btn" href="${Geo.amapUrl(p, city)}" target="_blank" rel="noopener">📍 Open in Amap</a>
        <button class="btn" data-act="copy">📋 Copy 中文 name</button>
        <button class="btn" data-act="speak">🔊 Hear it</button>
      </div>
      <dl class="facts">
        <dt>How to get there</dt><dd>${metro || g.taxi ? `${metro}${g.taxi ? `<br>🚕 ${esc(g.taxi)}` : ""}` : orCheck(null)}
          <div class="addr">Address for the driver: ${g.addressZh ? `<b>${esc(g.addressZh)}</b>` : orCheck(null)}</div></dd>
        <dt>Tickets</dt><dd>${orCheck(p.tickets)}</dd>
        <dt>Opening hours</dt><dd>${orCheck(p.hours)}</dd>
        <dt>Time needed</dt><dd>${orCheck(p.timeNeeded)}</dd>
        <dt>Best time to visit</dt><dd>${orCheck(p.bestTime)}<br><small class="muted">Avoid Chinese public holidays if you can: Spring Festival, the May 1st week, and Golden Week (1–7 Oct).</small></dd>
        <dt>Insider tips</dt><dd>${listOrCheck(p.tips)}</dd>
        <dt>Nearby</dt><dd>${listOrCheck(p.nearby)}</dd>
      </dl>
      <p class="note">${city.mainland
        ? "For Didi: paste the Chinese name as your destination. Coordinates for Amap are already converted for Chinese maps."
        : "In Hong Kong, Google Maps and other Western apps work normally."}</p>`;
    const body = $("#placeBody");
    body.querySelector('[data-act="show"]').onclick = () =>
      showCard(`请带我去\n${(g.addressZh || p.zh)}`, `qǐng dài wǒ qù · ${p.py}`, `Please take me to: ${p.name}`);
    body.querySelector('[data-act="copy"]').onclick = () => copy(p.zh);
    body.querySelector('[data-act="speak"]').onclick = () => speak(p.zh, !city.mainland);
    $("#placeSheet").hidden = false;
    $(".sheet-card").scrollTop = 0;
  }
  $("#placeSheet").addEventListener("click", (e) => {
    if (e.target.id === "placeSheet" || e.target.closest("[data-close]")) $("#placeSheet").hidden = true;
  });

  // Simple routing with the URL hash (#city=xian), so the phone's back gesture works.
  function route() {
    const m = location.hash.match(/city=([\w-]+)/);
    const city = m && D.cities.find((c) => c.id === m[1]);
    $("#placeSheet").hidden = true;
    if (city) {
      if (state.city !== city) { state.cat = "all"; state.query = ""; state.cityView = "list"; }
      state.city = city;
      $("#cityIndex").hidden = true; $("#cityPage").hidden = false;
      renderCity(); showView("places");
      $("#cityPage .scroll").scrollTop = 0;
    } else {
      state.city = null; CityMap.hide();
      $("#cityIndex").hidden = false; $("#cityPage").hidden = true;
      updateTopbar();
    }
  }
  window.addEventListener("hashchange", route);

  // ================= PHRASES =================
  function renderPhrases() {
    $("#phraseList").innerHTML = D.phrases.map((g, gi) => `
      <div class="phrase-group"><h3>${esc(g.group)}</h3>
        ${g.items.map((p, i) => `<div class="phrase" data-g="${gi}" data-i="${i}" role="button" tabindex="0">
          <div class="phrase-txt"><div class="zh">${esc(p.zh)}</div><p class="py">${esc(p.py)}</p><div class="en">${esc(p.en)}</div></div>
          <button class="speak" aria-label="Listen">🔊</button></div>`).join("")}
      </div>`).join("");
  }
  $("#phraseList").addEventListener("click", (e) => {
    const row = e.target.closest(".phrase"); if (!row) return;
    const g = D.phrases[row.dataset.g], p = g.items[row.dataset.i];
    if (e.target.closest(".speak")) speak(p.zh, g.cantonese); else showCard(p.zh, p.py, p.en);
  });

  // ================= SOS =================
  function renderSos() {
    const E = D.emergency;
    const nums = (list) => list.map((x) => `<a class="sos-btn" href="tel:${x.n}"><b>${x.n}</b>${esc(x.label)}</a>`).join("");
    $("#sosContent").innerHTML = `
      <h2 class="section-h first">Emergency numbers · mainland China</h2>
      <div class="sos-grid">${nums(E.mainland)}</div>
      <h2 class="section-h">Hong Kong</h2>
      <div class="sos-grid">${nums(E.hk)}</div>
      ${checkedLabel(E.lastChecked)}
      <h2 class="section-h">Show this</h2>
      <div class="sos-grid">${E.quick.map((q, i) => `<button class="sos-btn" data-q="${i}"><b>${q.icon}</b>${esc(q.en)}</button>`).join("")}</div>
      <h2 class="section-h">Your embassy</h2>
      <p class="muted">${esc(E.embassyNote)}</p>`;
  }
  $("#sosContent").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]"); if (!b) return;
    const q = D.emergency.quick[b.dataset.q]; showCard(q.zh, q.py, q.en);
  });

  // ================= Boot =================
  const getJSON = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });

  async function boot() {
    try {
      const m = await getJSON("data/manifest.json");
      [D.meta, D.phrases, D.emergency, D.setup, D.cities] = await Promise.all([
        getJSON(m.meta), getJSON(m.phrases), getJSON(m.emergency),
        Promise.all(m.setup.map(getJSON)), Promise.all(m.cities.map(getJSON))
      ]);
      D.setup.sort((a, b) => a.order - b.order);
    } catch (err) {
      $("#loading").textContent = "Couldn't load the guide. Connect to the internet once, then it works offline.";
      return;
    }
    $("#loading").hidden = true;
    renderSetup(); renderCityIndex(); renderPhrases(); renderSos();
    route();
  }
  boot();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
