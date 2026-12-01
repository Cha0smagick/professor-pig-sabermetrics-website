/* Professor Pigskin's Sports Predictor — cálculo íntegro en el navegador. */
"use strict";

const MAXG = 15;
const LOGFACT = [0];
for (let i = 1; i <= MAXG; i++) LOGFACT[i] = LOGFACT[i - 1] + Math.log(i);

const $ = (id) => document.getElementById(id);
const pct = (value, digits = 1) => `${(value * 100).toFixed(digits)}%`;
const num = (value, digits = 2) => Number(value).toFixed(digits);
const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const signed = (value, digits = 2) => `${value > 0 ? "+" : ""}${Number(value).toFixed(digits)}`;
const fmtP = (value) => value === null || value === undefined ? "—" : Number(value) < 0.001 ? "<0.001" : Number(value).toFixed(3);
const fmtCI = (ci, digits = 3) => ci ? `${Number(ci[0]).toFixed(digits)}–${Number(ci[1]).toFixed(digits)}` : "—";
const fmtPctCI = (ci) => ci ? `${pct(ci[0], 0)}–${pct(ci[1], 0)}` : "—";
const state = {
  league: null,
  home: null,
  away: null,
  neutral: false,
  twoLegs: false,
  fixtureLeague: "en.1",
  sabLeague: "co.1",
  sabTeam: "",
  odds: { home: null, draw: null, away: null },
  lab: null,
  labCode: null,
  labView: null,
  labViewCode: null,
  labCache: new Map(),
  labSort: { key: "pts", dir: -1 },
  labScope: "all",
  team: null,
  rival: null,
};
const DATA = { leagues: [], ratings: null, metrics: null, labIndex: null, hybrid: null, live: null, sources: null, fixtures: null, colombia: null, colombiaHistory: null };

/* ---------- matemática del modelo ---------- */
const poisson = (k, lam) => Math.exp(-lam + k * Math.log(lam) - LOGFACT[k]);

function teamRow(league, name) {
  const row = league.teams.find((t) => t[0] === name);
  if (!row) throw new Error(`Equipo desconocido: ${name}`);
  return [row[1], row[2]];
}

function lambdas(league, home, away, neutral) {
  const [attH, defH] = teamRow(league, home);
  const [attA, defA] = teamRow(league, away);
  const venue = neutral ? 0 : league.home_adv;
  return [
    Math.min(Math.max(Math.exp(league.mu + venue + attH - defA), 0.05), 8),
    Math.min(Math.max(Math.exp(league.mu + attA - defH), 0.05), 8),
  ];
}

function normalizeMatrix(matrix) {
  let total = 0;
  for (const row of matrix) for (const value of row) total += Math.max(value, 1e-12);
  return matrix.map((row) => row.map((value) => Math.max(value, 1e-12) / total));
}

function rawMatrix(league, home, away, neutral) {
  const [lh, la] = lambdas(league, home, away, neutral);
  const m = [];
  for (let x = 0; x <= MAXG; x++) {
    m.push([]);
    for (let y = 0; y <= MAXG; y++) m[x].push(poisson(x, lh) * poisson(y, la));
  }
  m[0][0] *= 1 - lh * la * league.rho;
  m[1][0] *= 1 + la * league.rho;
  m[0][1] *= 1 + lh * league.rho;
  m[1][1] *= 1 - league.rho;
  return normalizeMatrix(m);
}

function outcomeProbs(matrix) {
  let home = 0, draw = 0, away = 0;
  for (let x = 0; x <= MAXG; x++) {
    for (let y = 0; y <= MAXG; y++) {
      if (x > y) home += matrix[x][y];
      else if (x === y) draw += matrix[x][y];
      else away += matrix[x][y];
    }
  }
  const total = home + draw + away;
  return { home: home / total, draw: draw / total, away: away / total };
}

function blendMatrix(matrix, league) {
  const alpha = league.alpha || 0;
  if (!alpha) return matrix;
  const current = outcomeProbs(matrix);
  const base = { home: league.base[0], draw: league.base[1], away: league.base[2] };
  const target = {};
  for (const key of ["home", "draw", "away"]) target[key] = (1 - alpha) * current[key] + alpha * base[key];
  return calibrateMatrix(matrix, target);
}

function calibrateMatrix(matrix, target) {
  const current = outcomeProbs(matrix);
  const factor = {
    home: current.home > 1e-9 ? target.home / current.home : 1,
    draw: current.draw > 1e-9 ? target.draw / current.draw : 1,
    away: current.away > 1e-9 ? target.away / current.away : 1,
  };
  const scaled = matrix.map((row, x) => row.map((value, y) => value * (x > y ? factor.home : x === y ? factor.draw : factor.away)));
  return normalizeMatrix(scaled);
}

function hybridProbs(code, home, away) {
  const hybrid = DATA.hybrid;
  if (!hybrid) return null;
  if (hybrid.data_through && DATA.metrics && hybrid.data_through < DATA.metrics.data_through) return null;
  const league = hybrid.leagues[code];
  if (!league) return null;
  if (!Array.isArray(league.teams) || league.teams.length !== league.n) return null;
  if (!Array.isArray(league.pairs) || league.pairs.length !== league.n * league.n * 3) return null;
  const hi = league.teams.indexOf(home);
  const ai = league.teams.indexOf(away);
  if (hi < 0 || ai < 0) return null;
  const index = (hi * league.n + ai) * 3;
  const values = [league.pairs[index], league.pairs[index + 1], league.pairs[index + 2]].map((value) => value / 1000);
  const total = values[0] + values[1] + values[2];
  if (!(total > 0)) return null;
  return { home: values[0] / total, draw: values[1] / total, away: values[2] / total };
}

function markets(matrix) {
  const probs = outcomeProbs(matrix);
  const dc = { "1X": probs.home + probs.draw, "12": probs.home + probs.away, "X2": probs.draw + probs.away };
  let goalsHome = 0, goalsAway = 0, btts = 0;
  const scores = [];
  const over = { 0.5: 0, 1.5: 0, 2.5: 0, 3.5: 0, 4.5: 0 };
  for (let x = 0; x <= MAXG; x++) {
    for (let y = 0; y <= MAXG; y++) {
      const p = matrix[x][y];
      goalsHome += x * p; goalsAway += y * p;
      if (x > 0 && y > 0) btts += p;
      scores.push([x, y, p]);
      for (const line of Object.keys(over)) if (x + y > Number(line)) over[line] += p;
    }
  }
  scores.sort((a, b) => b[2] - a[2]);
  const handicap = {};
  for (const line of [-1, -0.5, 0.5, 1]) {
    let win = 0, push = 0, lose = 0;
    for (let x = 0; x <= MAXG; x++)
      for (let y = 0; y <= MAXG; y++) {
        const d = x - y + line;
        if (d > 0) win += matrix[x][y]; else if (d === 0) push += matrix[x][y]; else lose += matrix[x][y];
      }
    handicap[line] = { win, push, lose };
  }
  const ordered = [probs.home, probs.draw, probs.away].sort((a, b) => b - a);
  return { probs, dc, btts, goalsHome, goalsAway, scores: scores.slice(0, 5), over, handicap, margin: ordered[0] - ordered[1] };
}

function valueRows(probs, odds) {
  const labels = { home: "Gana local", draw: "Empate", away: "Gana visitante" };
  return ["home", "draw", "away"].map((key) => {
    const price = odds[key];
    const p = probs[key];
    const ev = price ? p * price - 1 : null;
    const kelly = price && price > 1 ? Math.min(Math.max((p * price - 1) / (price - 1), 0) * 0.25, 0.05) : null;
    return { key, label: labels[key], p, fair: 1 / p, price, ev, kelly };
  });
}

/* ---------- helpers de datos ---------- */
const CREST_COLORS = ["#4fa3e3", "#f2a65a", "#5ed6a0", "#e3a6b7", "#d9b26a", "#8fa79c"];

function crest(name) {
  const clean = String(name || "").replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  if (!clean) return "";
  const words = clean.split(/\s+/).filter(Boolean);
  const initials = (words.length > 1 ? words[0][0] + words[words.length - 1][0] : clean.slice(0, 2)).toUpperCase();
  let hash = 0;
  for (const char of clean) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  const color = CREST_COLORS[hash % CREST_COLORS.length];
  return `<span class="crest" style="--crest:${color}" aria-hidden="true">${esc(initials)}</span>`;
}

const leagueByCode = (code) => DATA.ratings.leagues[code];
const metaByCode = (code) => DATA.leagues.find((item) => item.code === code);
const labMetaByCode = (code) => DATA.labIndex.leagues.find((item) => item.code === code);
const playableLeagues = () => {
  const latest = DATA.ratings.data_through;
  const cutoff = new Date(Date.parse(latest) - 450 * 86400000).toISOString().slice(0, 10);
  return DATA.leagues.filter((item) => item.validated && leagueByCode(item.code) && item.teams >= 8 && item.last && item.last >= cutoff);
};

function sortedTeams(code) {
  return leagueByCode(code).teams.slice().sort((a, b) => a[0].localeCompare(b[0], "es"));
}

function defaultPair(code) {
  const league = leagueByCode(code);
  const maxLast = league.teams.reduce((latest, row) => (row[4] > latest ? row[4] : latest), "");
  const cutoff = new Date(maxLast);
  cutoff.setDate(cutoff.getDate() - 400);
  let pool = league.teams.filter((row) => row[4] && new Date(row[4]) >= cutoff);
  if (pool.length < 2) pool = league.teams;
  const ranked = pool.slice().sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]));
  return [ranked[0][0], ranked[1][0]];
}

function daysBetween(a, b) { return Math.abs(new Date(b) - new Date(a)) / 86400000; }

function fillLeagueSelect(select, list) {
  select.innerHTML = "";
  for (const league of list) {
    const option = document.createElement("option");
    option.value = league.code;
    option.textContent = `${league.country} · ${league.name}`;
    select.appendChild(option);
  }
}

function fillTeamSelect(select, code, selected) {
  const teams = sortedTeams(code);
  const latest = DATA.ratings.data_through;
  select.innerHTML = "";
  for (const row of teams) {
    const option = document.createElement("option");
    option.value = row[0];
    const stale = row[4] && daysBetween(row[4], latest) > 400;
    option.textContent = stale ? `${row[0]} · histórico` : row[0];
    select.appendChild(option);
  }
  if (selected && teams.some((t) => t[0] === selected)) select.value = selected;
}

async function fetchJSON(path) {
  const response = await fetch(path, { signal: AbortSignal.timeout(15000), cache: "no-cache" });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  return response.json();
}

async function loadLab(code) {
  if (state.labCache.has(code)) return state.labCache.get(code);
  const promise = fetchJSON(`data/lab/${code}.json`);
  state.labCache.set(code, promise);
  promise.catch(() => state.labCache.delete(code));
  return promise;
}

/* ---------- idioma (Google Translate bajo consentimiento) ---------- */
const LANG_META = {
  es: { short: "ES", flag: "es", name: "Español" },
  en: { short: "EN", flag: "en", name: "English" },
  pt: { short: "PT", flag: "pt", name: "Português" },
  fr: { short: "FR", flag: "fr", name: "Français" },
  de: { short: "DE", flag: "de", name: "Deutsch" },
  it: { short: "IT", flag: "it", name: "Italiano" },
  nl: { short: "NL", flag: "nl", name: "Nederlands" },
  tr: { short: "TR", flag: "tr", name: "Türkçe" },
  ru: { short: "RU", flag: "ru", name: "Русский" },
  ar: { short: "AR", flag: "ar", name: "العربية" },
  "zh-CN": { short: "ZH", flag: "zh", name: "中文" },
  ja: { short: "JA", flag: "ja", name: "日本語" },
};
let googleState = "idle";
let pendingLang = null;
let langTries = 0;

function readStore(key) {
  try { return localStorage.getItem(key); } catch (error) { return null; }
}

function writeStore(key, value) {
  try { localStorage.setItem(key, value); } catch (error) { /* modo privado */ }
}

function updateLangUI(code) {
  const meta = LANG_META[code] || LANG_META.es;
  $("langCurrent").textContent = meta.short;
  $("langFlag").className = `flag ${meta.flag}`;
}

function applyLang(code) {
  const current = readStore("pp_lang") || "es";
  const scope = location.pathname.startsWith("/professor-pig-sabermetrics-website/")
    ? "/professor-pig-sabermetrics-website/"
    : "/";
  if (code === "es") {
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${scope}`;
    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  } else {
    document.cookie = `googtrans=/es/${code};path=${scope}`;
  }
  writeStore("pp_lang", code);
  updateLangUI(code);
  if (current !== code) location.reload();
}

function retranslate() {
  // Google traduce al cargar; el contenido que se renderiza después puede
  // quedar sin traducir. No forzamos eventos sintéticos: no funcionan.
}

function loadGoogleTranslate() {
  if (googleState === "loading" || googleState === "ready") return;
  googleState = "loading";
  window.googleTranslateElementInit = () => {
    new google.translate.TranslateElement(
      {
        pageLanguage: "es",
        includedLanguages: "en,pt,fr,de,it,nl,tr,ru,ar,zh-CN,ja",
        autoDisplay: false,
      },
      "google_translate_element"
    );
    googleState = "ready";
  };
  const script = document.createElement("script");
  script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.onerror = () => {
    googleState = "error";
    $("langCurrent").textContent = "—";
  };
  document.head.appendChild(script);
}

function setupLanguage() {
  const button = $("langBtn");
  const menu = $("langMenu");
  const dialog = $("langDialog");
  const closeMenu = () => {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  };
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    button.setAttribute("aria-expanded", String(!menu.hidden));
  });
  document.addEventListener("click", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });
  $("langGrid").addEventListener("click", (event) => {
    const target = event.target.closest("button[data-lang]");
    if (!target) return;
    closeMenu();
    pendingLang = target.dataset.lang;
    langTries = 0;
    if (pendingLang === "es") { applyLang("es"); return; }
    if (readStore("pp_translate_consent") === "1") applyLang(pendingLang);
    else dialog.showModal();
  });
  $("langCancel").addEventListener("click", () => dialog.close());
  $("langAccept").addEventListener("click", () => {
    writeStore("pp_translate_consent", "1");
    dialog.close();
    applyLang(pendingLang || "es");
  });
  updateLangUI(readStore("pp_lang") || "es");
}

/* ---------- pestañas ---------- */
function setupTabs() {
  const tabs = [
    ["tab-predict", "panel-predict", "#predecir"],
    ["tab-colombia", "panel-colombia", "#colombia"],
    ["tab-sabermetrics", "panel-sabermetrics", "#sabermetria"],
    ["tab-lab", "panel-lab", "#laboratorio"],
    ["tab-data", "panel-data", "#datos"],
    ["tab-model", "panel-model", "#modelo"],
  ];
  const buttons = tabs.map(([buttonId]) => $(buttonId));
  const activate = (tabId) => {
    for (const [buttonId, panelId] of tabs) {
      const selected = buttonId === tabId;
      $(buttonId).setAttribute("aria-selected", String(selected));
      $(buttonId).tabIndex = selected ? 0 : -1;
      $(panelId).hidden = !selected;
    }
  };
  for (const [buttonId, , hash] of tabs) {
    $(buttonId).addEventListener("click", () => {
      activate(buttonId);
      history.replaceState(null, "", hash);
    });
  }
  buttons.forEach((button) => { button.tabIndex = button.getAttribute("aria-selected") === "true" ? 0 : -1; });
  document.querySelector("nav.tabs").addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = buttons[(index + step + buttons.length) % buttons.length];
    next.focus();
    next.click();
  });
  const fromHash = tabs.find(([, , hash]) => hash === location.hash);
  if (fromHash) activate(fromHash[0]);
  window.addEventListener("hashchange", () => {
    const match = tabs.find(([, , hash]) => hash === location.hash);
    if (match) activate(match[0]);
  });
}

/* ---------- predecir ---------- */
function resetOdds() {
  state.odds = { home: null, draw: null, away: null };
  for (const key of ["home", "draw", "away"]) {
    $("odds" + key[0].toUpperCase() + key.slice(1)).value = "";
  }
}

function setLeague(code, home, away) {
  resetOdds();
  state.league = code;
  const league = leagueByCode(code);
  const pair = defaultPair(code);
  state.home = home && league.teams.some((t) => t[0] === home) ? home : pair[0];
  state.away = away && league.teams.some((t) => t[0] === away) ? away : pair[1];
  $("league").value = code;
  fillTeamSelect($("home"), code, state.home);
  fillTeamSelect($("away"), code, state.away);
  state.home = $("home").value;
  state.away = $("away").value;
  if (state.home === state.away) {
    state.away = league.teams.find((t) => t[0] !== state.home)[0];
    $("away").value = state.away;
  }
  renderPrediction();
  syncContext();
}

function syncContext() {
  if (!state.league) return;
  $("contextTag").textContent = "cargando…";
  loadLab(state.league)
    .then((lab) => {
      if (state.league === lab.code) {
        state.lab = lab;
        state.labCode = lab.code;
        renderContext();
      }
    })
    .catch(() => {
      $("contextTag").textContent = "sin datos";
      $("contextBody").innerHTML = `<p class="note">No se pudo cargar el historial de la competición.</p>`;
    });
}

function renderPrediction() {
  const empty = $("predictEmpty");
  const result = $("predictResult");
  if (!state.league || !state.home || !state.away) {
    empty.hidden = false; result.hidden = true;
    const read = $("heroRead"); if (read) read.textContent = "";
    return;
  }
  let matrix, stats, target;
  try {
    const league = leagueByCode(state.league);
    const dc = rawMatrix(league, state.home, state.away, state.neutral);
    target = state.neutral ? null : hybridProbs(state.league, state.home, state.away);
    matrix = target ? calibrateMatrix(dc, target) : blendMatrix(dc, league);
    stats = markets(matrix);
  } catch (error) {
    empty.hidden = false; result.hidden = true;
    empty.textContent = `No se pudo calcular: ${error.message}`;
    const read = $("heroRead"); if (read) read.textContent = "";
    return;
  }
  empty.hidden = true; result.hidden = false;

  const meta = metaByCode(state.league);
  const league = leagueByCode(state.league);
  $("matchTitle").innerHTML = `${crest(state.home)}${esc(state.home)} <span class="muted">vs</span> ${crest(state.away)}${esc(state.away)}`;
  const mode = state.neutral ? "sede neutral · Dixon-Coles" : (target ? "1X2 híbrido 50/50 · forma DC" : "Dixon-Coles");
  const formatSuffix = meta.format === "league+playoffs" ? " · liga + playoff" : " · liga de puntos";
  $("leagueTag").textContent = `${meta.country} · ${meta.name} · ${mode}${formatSuffix}`;

  const probs = stats.probs;
  const read = $("heroRead");
  if (read) {
    read.innerHTML = `${esc(state.home)} <b>${pct(probs.home)}</b> · empate <b>${pct(probs.draw)}</b> · ${esc(state.away)} <b>${pct(probs.away)}</b>`;
  }
  $("outcomes").innerHTML = [["Local", probs.home, "home"], ["Empate", probs.draw, "draw"], ["Visitante", probs.away, "away"]]
    .map(([label, value, key]) => `
      <div class="outcome ${key}">
        <span class="label">${label}</span>
        <strong>${pct(value)}</strong>
        <div class="bar"><i data-width="${(value * 100).toFixed(1)}"></i></div>
      </div>`).join("");
  document.querySelectorAll("#outcomes .bar i").forEach((bar) => { bar.style.width = `${bar.dataset.width}%`; });

  $("xg").textContent = `${num(stats.goalsHome)} — ${num(stats.goalsAway)}`;
  $("confidence").textContent = `${(stats.margin * 100).toFixed(1)} pts`;
  $("homeAdv").textContent = state.neutral ? "neutralizada" : `+${Math.round(100 * (Math.exp(league.home_adv) - 1))}% goles`;
  $("fairOdds").innerHTML = `<span>Cuota justa</span><b>1 · Local</b> ${num(1 / probs.home)}<b>X · Empate</b> ${num(1 / probs.draw)}<b>2 · Visitante</b> ${num(1 / probs.away)}`;
  $("confidenceNote").textContent = target
    ? "El 1X2 mezcla 50% Dixon-Coles y 50% XGBoost. Marcadores, goles y hándicap conservan la forma de Dixon-Coles. Margen = diferencia entre el resultado más probable y el segundo; un margen bajo indica un partido abierto."
    : "Margen = diferencia entre el resultado más probable y el segundo. Un margen bajo indica un partido abierto.";

  $("scores").innerHTML = stats.scores.map(([x, y, p]) => `<li><span class="score">${x} — ${y}</span><span class="p">${pct(p)}</span></li>`).join("");
  $("doubleChance").innerHTML = Object.entries(stats.dc).map(([label, value]) => {
    const name = { "1X": "Local o empate", "12": "Local o visitante", "X2": "Empate o visitante" }[label] || label;
    return `<span class="chip"><b>${label}</b> ${pct(value)} · <span class="muted">${name}</span></span>`;
  }).join("");
  $("btts").innerHTML = `<span class="chip"><b>Sí</b> ${pct(stats.btts)}</span><span class="chip"><b>No</b> ${pct(1 - stats.btts)}</span>`;

  $("ouBody").innerHTML = Object.entries(stats.over).map(([line, value]) => `<tr><td>${line}</td><td>${pct(value)}</td><td>${pct(1 - value)}</td><td>${num(1 / value)}</td></tr>`).join("");
  $("ahBody").innerHTML = ["-1", "-0.5", "0.5", "1"].map((line) => {
    const h = stats.handicap[line];
    const fair = h.win > 0 ? (1 - h.push) / h.win : null;
    return `<tr><td>${Number(line) > 0 ? "+" : ""}${line}</td><td>${pct(h.win)}</td><td>${pct(h.push)}</td><td>${pct(h.lose)}</td><td>${fair ? num(fair) : "—"}</td></tr>`;
  }).join("");

  renderValue(probs);
  renderContext();
  renderSeries();
  retranslate();
}

function renderValue(probs) {
  $("valueBody").innerHTML = valueRows(probs, state.odds).map((row) => {
    const evClass = row.ev === null ? "" : row.ev > 0 ? "pos" : "neg";
    return `<tr><td>${row.label}</td><td>${pct(row.p)}</td><td>${num(row.fair)}</td><td>${row.price ? num(row.price) : "—"}</td><td class="${evClass}">${row.ev === null ? "—" : (row.ev > 0 ? "+" : "") + pct(row.ev)}</td><td>${row.kelly === null ? "—" : pct(row.kelly, 2)}</td></tr>`;
  }).join("");
}

function teamLab(lab, name) { return lab.teams.find((team) => team.name === name); }

function h2h(lab, team, rival, limit = 6) {
  const ti = lab.teamNames.indexOf(team);
  const ri = lab.teamNames.indexOf(rival);
  if (ti < 0 || ri < 0) return { rows: [], w: 0, d: 0, l: 0, gf: 0, ga: 0, n: 0 };
  const all = lab.matches.filter((m) => (m[1] === ti && m[2] === ri) || (m[1] === ri && m[2] === ti));
  let w = 0, d = 0, l = 0, gf = 0, ga = 0;
  for (const m of all) {
    const home = m[1] === ti;
    const mine = home ? m[3] : m[4];
    const theirs = home ? m[4] : m[3];
    gf += mine; ga += theirs;
    if (mine > theirs) w++; else if (mine === theirs) d++; else l++;
  }
  const rows = all.slice(-limit).reverse().map((m) => {
    const home = m[1] === ti;
    return { date: m[0], home: lab.teamNames[m[1]], away: lab.teamNames[m[2]], hg: m[3], ag: m[4], mine: home ? m[3] : m[4], theirs: home ? m[4] : m[3] };
  });
  return { rows, w, d, l, gf, ga, n: all.length };
}

function renderContext() {
  if (!state.lab || state.labCode !== state.league) {
    $("contextBody").innerHTML = `<p class="note">Cargando historial…</p>`;
    return;
  }
  const lab = state.lab;
  const home = teamLab(lab, state.home);
  const away = teamLab(lab, state.away);
  if (!home || !away) { $("contextBody").innerHTML = `<p class="note">Sin historial para este cruce.</p>`; return; }
  $("contextTag").textContent = `${lab.totals.matches} partidos · ${lab.teams.length} equipos`;
  const formRow = (team) => `
    <div class="ctx-team">
      <div><strong translate="no">${crest(team.name)}${esc(team.name)}</strong><span class="note">${team.m} PJ · ${team.pts} pts · Elo ${team.elo}</span></div>
      <div class="form">${team.form.split("").map((r) => `<i class="${esc(r)}">${esc(formEs(r))}</i>`).join("") || "—"}</div>
      <div class="ctx-metrics">
        <span>Local ${team.home.pts} pts</span>
        <span>Visitante ${team.away.pts} pts</span>
        <span>+2.5 ${pct(team.over25_rate)}</span>
        <span>BTTS ${pct(team.btts_rate)}</span>
        <span>Suerte ${signed(team.luck, 1)}</span>
      </div>
    </div>`;
  const record = h2h(lab, state.home, state.away, 4);
  const rows = record.rows.map((r) => `<li><span class="h2h-date">${esc(r.date)}</span><span>${esc(r.home)}</span><b>${r.hg}–${r.ag}</b><span>${esc(r.away)}</span></li>`).join("");
  $("contextBody").innerHTML = `
    <div>
      <h3>Forma y perfil</h3>
      ${formRow(home)}${formRow(away)}
    </div>
    <div>
      <h3>Historial directo</h3>
      <p class="note">${record.n} partidos: ${record.w}V ${record.d}E ${record.l}D para ${esc(state.home)} · goles ${record.gf}–${record.ga}</p>
      <ul class="h2h">${rows || "<li class='note'>Sin enfrentamientos previos en la base.</li>"}</ul>
    </div>`;
}

/* ---------- laboratorio ---------- */
function scopedTeams(lab) { return state.labScope === "recent" && lab.recent ? lab.recent.teams : lab.teams; }
function scopedTotals(lab) { return state.labScope === "recent" && lab.recent ? lab.recent.totals : lab.totals; }

function renderLabKpis(lab) {
  const t = scopedTotals(lab);
  const items = [
    ["Partidos", t.matches, ""],
    ["Goles por partido", t.avg_goals, ""],
    ["Victoria local", pct(t.home_win), `IC95 ${fmtPctCI(t.home_win_ci)}`],
    ["Empate", pct(t.draw), `IC95 ${fmtPctCI(t.draw_ci)}`],
    ["Victoria visitante", pct(t.away_win), ""],
    ["Over 2.5", pct(t.over25), ""],
    ["Ambos marcan", pct(t.btts), ""],
    ["Remontadas", pct(t.comeback_rate), ""],
  ];
  $("labKpis").innerHTML = items.map(([label, value, note]) => `<div class="card metric"><span class="k">${label}</span><strong>${value}</strong>${note ? `<span class="note">${note}</span>` : ""}</div>`).join("");
  $("labScopeNote").textContent = state.labScope === "recent" && lab.recent
    ? `Vista: temporada ${lab.recent.season} · ${t.matches} partidos.`
    : `Vista: histórico completo · ${t.matches} partidos.`;
}

function renderSeasonChart(lab) {
  const seasons = lab.seasons;
  if (!seasons.length) { $("seasonChart").textContent = "Sin temporadas"; return; }
  const w = 520, h = 280, padL = 34, padB = 42, padT = 12;
  const bw = (w - padL - 10) / seasons.length;
  const bars = seasons.map((s, i) => {
    const x = padL + i * bw;
    const total = s.home_win + s.draw + s.away_win || 1;
    let y = h - padB;
    const seg = (value, cls) => {
      const height = (value / total) * (h - padB - padT);
      y -= height;
      return `<rect x="${x + 2}" y="${y}" width="${bw - 4}" height="${height}" class="${cls}"/>`;
    };
    return seg(s.home_win, "bar-home") + seg(s.draw, "bar-draw") + seg(s.away_win, "bar-away");
  }).join("");
  const labels = seasons.map((s, i) => {
    const every = seasons.length > 12 ? 3 : seasons.length > 8 ? 2 : 1;
    if (i % every !== 0 && i !== seasons.length - 1) return "";
    const x = padL + i * bw + bw / 2;
    const short = s.season.includes("-") ? s.season.slice(2).replace("-", "–") : s.season.slice(2);
    return `<text x="${x}" y="${h - padB + 14}" class="tick" text-anchor="middle">${esc(short)}</text>`;
  }).join("");
  $("seasonChart").innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Reparto de resultados por temporada">
      ${bars}
      <line x1="${padL}" y1="${h - padB}" x2="${w - 6}" y2="${h - padB}" class="axis"/>
      ${labels}
    </svg>
    <div class="legend"><span class="sw home"></span>Local<span class="sw draw"></span>Empate<span class="sw away"></span>Visitante</div>`;
}

function renderGoalsChart(lab) {
  const dist = lab.goals_distribution;
  const total = dist.reduce((a, b) => a + b, 0) || 1;
  const max = Math.max(...dist) || 1;
  const w = 520, h = 250, padL = 34, padB = 34, padT = 12;
  const bw = (w - padL - 10) / dist.length;
  const bars = dist.map((count, i) => {
    const height = (count / max) * (h - padB - padT);
    const x = padL + i * bw + 3;
    const y = h - padB - height;
    return `<rect x="${x}" y="${y}" width="${bw - 6}" height="${height}" class="bar-total"/><text x="${x + (bw - 6) / 2}" y="${y - 4}" class="tick" text-anchor="middle">${count}</text>`;
  }).join("");
  const labels = dist.map((_, i) => `<text x="${padL + i * bw + bw / 2}" y="${h - padB + 16}" class="tick" text-anchor="middle">${i === dist.length - 1 ? "8+" : i}</text>`).join("");
  $("goalsChart").innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Distribución de goles">
    ${bars}${labels}
    <line x1="${padL}" y1="${h - padB}" x2="${w - 6}" y2="${h - padB}" class="axis"/>
  </svg><div class="legend"><span class="sw goals"></span>Partidos por total de goles (n=${total})</div>`;
}

function renderSeasonTable(lab) {
  $("seasonBody").innerHTML = lab.seasons.map((s) => `<tr>
    <td>${esc(s.season)}</td><td>${s.matches}</td><td>${num(s.avg_goals, 2)}</td>
    <td>${pct(s.home_win)}</td><td>${pct(s.draw)}</td><td>${pct(s.away_win)}</td>
    <td>${pct(s.over25)}</td><td>${pct(s.btts)}</td>
    <td>${num(s.avg_goals_1h, 2)}</td><td>${num(s.avg_goals_2h, 2)}</td>
  </tr>`).join("");
  const trend = lab.trend ? lab.trend.avg_goals : null;
  $("trendNote").textContent = trend && trend.rho !== null
    ? `Tendencia de goles por temporada: Spearman ρ = ${trend.rho}, p = ${fmtP(trend.p)} (${trend.n} temporadas). No implica causalidad.`
    : "Sin temporadas suficientes para estimar tendencia.";
  const t = lab.totals;
  $("timeStats").innerHTML = [
    ["Cobertura ht (observada)", pct(t.ht_observed_coverage)],
    ["Cobertura ht (con 0-0 imputado)", pct(t.ht_coverage)],
    ["0-0 imputados", t.ht_imputed ?? 0],
    ["Empate al descanso", pct(t.ht_draw)],
    ["Over 0.5 al descanso", pct(t.ht_over05)],
    ["Goles 1ª parte", num(t.avg_goals_1h, 2)],
    ["Goles 2ª parte", num(t.avg_goals_2h, 2)],
    ["Remontadas", `${t.comebacks} (${pct(t.comeback_rate)})`],
    ["Ventajas perdidas", `${t.leads_lost} (${pct(t.lead_lost_rate)})`],
    ["0-0", pct(t.nil_nil)],
  ].map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("");
  const total = lab.totals.matches || 1;
  $("scorelines").innerHTML = lab.scorelines.slice(0, 12).map(([hg, ag, count]) => `<span class="chip"><b>${hg}–${ag}</b> ${pct(count / total)}</span>`).join("");
}

function labTeamRows(lab) {
  const query = $("labSearch").value.trim().toLowerCase();
  const rows = scopedTeams(lab)
    .map((team) => ({ ...team, rank: 0 }))
    .filter((team) => !query || team.name.toLowerCase().includes(query));
  const key = state.labSort.key === "rank" ? "pts" : state.labSort.key;
  const dir = state.labSort.dir;
  rows.sort((a, b) => {
    if (key === "name") return a.name.localeCompare(b.name, "es") * dir;
    if (key === "form") return (a.form || "").localeCompare(b.form || "") * dir;
    return ((a[key] ?? 0) - (b[key] ?? 0)) * dir;
  });
  rows.forEach((row, index) => { row.rank = index + 1; });
  return rows;
}

function formEs(form) {
  return String(form || "").replace(/W/g, "V").replace(/D/g, "E").replace(/L/g, "D");
}

function renderLabTeams(lab) {
  const rows = labTeamRows(lab);
  $("labTeamCount").textContent = `${rows.length} de ${scopedTeams(lab).length} equipos`;
  const head = $("labTeamsTable").querySelector("thead");
  for (const th of head.querySelectorAll("th[data-sort]")) {
    const active = th.dataset.sort === state.labSort.key;
    th.setAttribute("aria-sort", active ? (state.labSort.dir === 1 ? "ascending" : "descending") : "none");
  }
  $("labTeams").innerHTML = rows.map((team) => `
    <tr>
      <td class="rank">${team.rank}</td>
      <td><span class="team-name" translate="no">${crest(team.name)}<button class="link" type="button" data-team="${esc(team.name)}">${esc(team.name)}</button></span></td>
      <td>${team.m}</td><td>${team.w}</td><td>${team.d}</td><td>${team.l}</td>
      <td>${team.gf}</td><td>${team.ga}</td><td class="${team.gd >= 0 ? "pos" : "neg"}">${signed(team.gd, 0)}</td>
      <td><strong>${team.pts}</strong></td><td>${num(team.ppg, 2)}</td>
      <td>${pct(team.over25_rate)}</td><td>${pct(team.btts_rate)}</td>
      <td>${team.elo}</td><td class="${team.luck >= 0 ? "pos" : "neg"}">${signed(team.luck, 1)}</td>
      <td><span class="form" translate="no">${(team.form || "").slice(-5).split("").map((r) => `<i class="${esc(r)}">${esc(formEs(r))}</i>`).join("")}</span></td>
    </tr>`).join("") || `<tr><td colspan="16" class="muted">Sin resultados</td></tr>`;
}

function renderTeamDetail(lab, name) {
  const scoped = scopedTeams(lab);
  const team = scoped.find((t) => t.name === name) || lab.teams.find((t) => t.name === name);
  const card = $("teamDetail");
  if (!team) { card.hidden = true; return; }
  const rivals = scoped.filter((t) => t.name !== name);
  if (!state.rival || !rivals.some((r) => r.name === state.rival)) state.rival = rivals[0]?.name;
  const record = state.rival ? h2h(lab, name, state.rival, 8) : { rows: [], w: 0, d: 0, l: 0, gf: 0, ga: 0, n: 0 };
  const rows = record.rows.map((r) => `<li><span class="h2h-date">${esc(r.date)}</span><span>${esc(r.home)}</span><b>${r.hg}–${r.ag}</b><span>${esc(r.away)}</span></li>`).join("");
  const inScope = scoped.some((t) => t.name === name);
  const scopeLabel = inScope && state.labScope === "recent" && lab.recent ? `Temporada ${lab.recent.season}` : "Histórico completo";
  card.hidden = false;
  card.innerHTML = `
    <div class="card-head"><h2 translate="no">${crest(team.name)}${esc(team.name)}</h2><span class="tag">${esc(scopeLabel)} · Elo ${team.elo} · ${team.m} PJ</span></div>
    <div class="grid four">
      <div class="metric"><span class="k">Puntos</span><strong>${team.pts}</strong><span class="note">${num(team.ppg, 2)} por partido</span></div>
      <div class="metric"><span class="k">Goles</span><strong>${team.gf}–${team.ga}</strong><span class="note">DG ${signed(team.gd, 0)}</span></div>
      <div class="metric"><span class="k">Pythagorean</span><strong>${num(team.pyth, 1)}</strong><span class="note">Suerte ${signed(team.luck, 1)} pts</span></div>
      <div class="metric"><span class="k">Forma</span><strong>${esc(formEs(team.streak) || "—")}</strong><span class="note">${esc(team.form ? formEs(team.form) : "sin partidos")}</span></div>
    </div>
    <div class="grid two">
      <div>
        <h3>Local / visitante</h3>
        <table class="mini"><thead><tr><th></th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>Pts</th></tr></thead><tbody>
          ${["home", "away"].map((side) => `<tr><td>${side === "home" ? "Local" : "Visitante"}</td><td>${team[side].m}</td><td>${team[side].w}</td><td>${team[side].d}</td><td>${team[side].l}</td><td>${team[side].gf}</td><td>${team[side].ga}</td><td>${team[side].pts}</td></tr>`).join("")}
        </tbody></table>
        <h3>Perfil</h3>
        <div class="chips">
          <span class="chip"><b>+2.5</b> ${pct(team.over25_rate)}</span>
          <span class="chip"><b>BTTS</b> ${pct(team.btts_rate)}</span>
          <span class="chip"><b>Portería a cero</b> ${pct(team.cs_rate)}</span>
          <span class="chip"><b>Sin marcar</b> ${pct(team.fts_rate)}</span>
          <span class="chip"><b>Remontadas</b> ${pct(team.comeback_rate)}</span>
          <span class="chip"><b>Colapsos</b> ${pct(team.collapse_rate)}</span>
          <span class="chip"><b>1ª parte</b> ${team.gf1h}–${team.ga1h}</span>
          <span class="chip"><b>2ª parte</b> ${team.gf2h}–${team.ga2h}</span>
        </div>
        <p class="note">Pythagorean = puntos esperados por goles a favor y en contra (exponente 1.7). Suerte = puntos reales − esperados.</p>
      </div>
      <div>
        <h3>Historial contra</h3>
        <div class="field"><select id="rivalSelect">${rivals.map((r) => `<option value="${esc(r.name)}" ${r.name === state.rival ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></div>
        <p class="note">${record.n} partidos: ${record.w}V ${record.d}E ${record.l}D · goles ${record.gf}–${record.ga}</p>
        <ul class="h2h">${rows || "<li class='note'>Sin enfrentamientos.</li>"}</ul>
      </div>
    </div>
    <h3>Jugadores</h3>
    <div class="players">
      <p class="player-empty">Sin datos de jugadores para este equipo. Se mostrarán cuando exista una fuente con licencia (API-Football o Wikidata).</p>
    </div>`;
  card.querySelectorAll("th").forEach((th) => { th.scope = "col"; });
  $("rivalSelect").addEventListener("change", (event) => {
    state.rival = event.target.value;
    renderTeamDetail(lab, name);
  });
}

function renderReferees(lab) {
  const card = $("refCard");
  if (!lab.referees || !lab.referees.length) { card.hidden = true; return; }
  card.hidden = false;
  $("refBody").innerHTML = lab.referees.map((ref) => `<tr>
    <td>${esc(ref.name)}</td><td>${ref.matches}</td><td>${num(ref.avg_goals, 2)}</td>
    <td>${pct(ref.home_win)} <span class="note">[${fmtPctCI(ref.home_win_ci)}]</span></td>
    <td>${pct(ref.draw)}</td>
    <td>${pct(ref.over25)} <span class="note">[${fmtPctCI(ref.over25_ci)}]</span></td>
  </tr>`).join("");
}

function renderDiagnostics(lab) {
  const diagnostics = lab.diagnostics;
  if (!diagnostics) {
    $("diagTag").textContent = "sin datos";
    $("diagnostics").innerHTML = `<p class="note">No hay diagnóstico disponible.</p>`;
    return;
  }
  const gof = diagnostics.goals_gof || {};
  const pearson = diagnostics.pearson_dispersion || {};
  const ratios = diagnostics.goals_ratios || [];
  const dispersion = diagnostics.dispersion_total || {};
  $("diagTag").textContent = "descriptivo";
  $("diagTag").className = "tag";
  $("diagnostics").innerHTML = [
    ["Chi-cuadrado", gof.chi2 ?? "—"],
    ["Grados de libertad", gof.df ?? "—"],
    ["p (no ajustada por parámetros)", fmtP(gof.p)],
    ["Dispersión Pearson", pearson.ratio ?? "—"],
    ["1 gol: observado/esperado", ratios[1] ?? "—"],
    ["8+ goles: observado/esperado", ratios[8] ?? "—"],
    ["Varianza / media", dispersion.index ?? "—"],
    ["Media de goles", dispersion.mean ?? "—"],
  ].map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("");
}

function renderLab(lab) {
  const meta = labMetaByCode(lab.code);
  $("labTag").textContent = meta && meta.validated ? "liga validada" : "sin ventaja demostrada";
  $("labTag").className = `tag ${meta && meta.validated ? "ok" : "warn"}`;
  renderLabKpis(lab);
  renderSeasonChart(lab);
  renderGoalsChart(lab);
  renderSeasonTable(lab);
  renderLabTeams(lab);
  renderReferees(lab);
  renderDiagnostics(lab);
  if (state.team && scopedTeams(lab).some((t) => t.name === state.team)) renderTeamDetail(lab, state.team);
  else if (state.team && lab.teams.some((t) => t.name === state.team)) renderTeamDetail(lab, state.team);
  else { state.team = null; $("teamDetail").hidden = true; }
}

async function setLabLeague(code) {
  $("labTag").textContent = "cargando…";
  $("labTag").className = "tag";
  try {
    const lab = await loadLab(code);
    const recentOption = $("labScope").querySelector('option[value="recent"]');
    recentOption.textContent = lab.recent ? `Temporada ${lab.recent.season}` : "Última temporada";
    state.labView = lab;
    state.labViewCode = code;
    renderLab(lab);
  } catch (error) {
    $("labTag").textContent = "error";
    $("labKpis").innerHTML = `<p class="note">No se pudo cargar ${esc(code)}: ${esc(error.message)}</p>`;
  }
}

function setupLab() {
  const list = DATA.labIndex.leagues.slice().sort((a, b) => a.priority - b.priority);
  fillLeagueSelect($("labLeague"), list);
  $("labLeague").addEventListener("change", () => {
    state.team = null; state.rival = null;
    setLabLeague($("labLeague").value);
  });
  $("labSearch").addEventListener("input", () => {
    if (state.labView) renderLabTeams(state.labView);
  });
  $("labScope").addEventListener("change", () => {
    state.labScope = $("labScope").value;
    state.rival = null;
    if (state.labView) {
      renderLabKpis(state.labView);
      renderLabTeams(state.labView);
      if (state.team) renderTeamDetail(state.labView, state.team);
    }
  });
  const table = $("labTeamsTable");
  const head = table.querySelector("thead");
  for (const th of table.querySelectorAll("th")) {
    th.scope = "col";
    if (th.dataset.sort) th.tabIndex = 0;
  }
  head.addEventListener("click", (event) => {
    const th = event.target.closest("th[data-sort]");
    if (!th) return;
    const key = th.dataset.sort;
    if (state.labSort.key === key) state.labSort.dir *= -1;
    else state.labSort = { key, dir: key === "name" ? 1 : -1 };
    if (state.labView) renderLabTeams(state.labView);
  });
  head.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const th = event.target.closest("th[data-sort]");
    if (!th) return;
    event.preventDefault();
    th.click();
  });
  $("labTeams").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-team]");
    if (!button || !state.labView) return;
    state.team = button.dataset.team;
    state.rival = null;
    renderTeamDetail(state.labView, state.team);
    $("teamDetail").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  if (list.length) setLabLeague(list[0].code);
}

/* ---------- datos ---------- */
function renderData() {
  const index = DATA.labIndex;
  const live = DATA.live;
  const summary = (live && live.summary) || {};
  const liveSports = summary.sports || {};
  $("sportsGrid").innerHTML = index.sports.map((sport) => {
    const count = liveSports[String(sport.name).toLowerCase()] || 0;
    const active = sport.status === "active";
    return `<div class="card metric">
      <span class="k">${esc(sport.name)}</span>
      <strong class="${active ? "pos" : count ? "warn" : "muted"}">${active ? "activo" : count ? "datos diarios" : "sin datos"}</strong>
      <span class="note">${active ? esc(sport.reason) : count ? `${count} eventos descargados; modelo pendiente` : esc(sport.reason)}</span>
    </div>`;
  }).join("");

  $("liveTag").textContent = live && live.generated_at ? `actualizado ${live.generated_at}` : "sin actualización";
  $("liveSummary").innerHTML = [
    ["Partidos de fútbol en vivo", summary.matches ?? 0],
    ["Eventos de otros deportes", summary.events ?? 0],
    ["Último partido", summary.last_match_date ?? "—"],
    ["Último evento", summary.last_event_date ?? "—"],
    ["Fuentes usadas", Object.keys(summary.sources || {}).length],
    ["Deportes con datos", Object.keys(liveSports).length],
  ].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("");

  const other = index.sports.filter((sport) => sport.status !== "active");
  $("otherSports").innerHTML = other.map((sport) => {
    const count = liveSports[String(sport.name).toLowerCase()] || 0;
    return `<div><span>${esc(sport.name)}</span><strong class="${count ? "pos" : "muted"}">${count ? `${count} eventos` : "sin datos"}</strong></div>`;
  }).join("");

  const catalog = (DATA.sources && DATA.sources.sources) || (live && live.sources) || [];
  $("sourcesCount").textContent = `${catalog.length} fuentes catalogadas`;
  $("sourcesBody").innerHTML = catalog.map((source) => {
    const status = source.status === "wired" ? ["cableada", "ok"] : source.status === "available" ? ["disponible", "warn"] : ["manual", ""];
    return `<tr>
      <td><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)}</a></td>
      <td>${esc((source.sports || []).join(", "))}</td>
      <td>${esc(source.auth)}</td>
      <td>${esc(source.cadence)}</td>
      <td>${esc(source.license)}</td>
      <td><span class="tag ${status[1]}">${status[0]}</span></td>
    </tr>`;
  }).join("");

  const latest = summary.latest || [];
  $("liveEvents").innerHTML = latest.map((row) => `<tr>
    <td>${esc(row.date)}</td><td>${esc(row.sport)}</td><td>${esc(row.league)}</td>
    <td>${esc(row.home)}</td><td>${esc(row.away)}</td>
    <td>${row.hg ?? "—"}–${row.ag ?? "—"}</td><td>${esc(row.source)}</td>
  </tr>`).join("") || `<tr><td colspan="7" class="muted">Sin eventos descargados todavía.</td></tr>`;

  const t = index.totals;
  $("dataKpis").innerHTML = [
    ["Partidos", t.matches.toLocaleString("es-ES")],
    ["Competiciones", t.leagues],
    ["Equipos", t.teams],
    ["Goles", t.goals.toLocaleString("es-ES")],
    ["Media", num(t.avg_goals, 2)],
    ["Medio tiempo", pct(t.ht_coverage)],
    ["Over 2.5", pct(t.over25)],
    ["Remontadas", pct(t.comeback_rate)],
  ].map(([label, value]) => `<div class="card metric"><span class="k">${label}</span><strong>${value}</strong></div>`).join("");

  $("coverageBody").innerHTML = index.leagues.map((league) => {
    const status = { predictable: "suficiente", limited: "muestra corta", insufficient: "insuficiente" }[league.status] || "—";
    return `<tr>
      <td>${esc(league.country)} · ${esc(league.name)}</td>
      <td>${status}</td><td>${league.seasons}</td><td>${league.matches}</td><td>${league.teams}</td>
      <td>${esc(league.first)}</td><td>${esc(league.last)}</td><td>${pct(league.ht_coverage)}</td>
      <td><span class="tag ${league.validated ? "ok" : "warn"}">${league.validated ? "validado" : "no"}</span></td>
    </tr>`;
  }).join("");

  const rejected = index.data_quality.rejected || {};
  const rejectedRows = Object.entries(rejected).map(([key, value]) => `<tr><td>${esc(key)}</td><td>${value}</td></tr>`).join("");
  $("quality").innerHTML = `
    <div class="meta-list">
      <div><span>Fuente principal</span><strong>openfootball</strong></div>
      <div><span>Fuente extra</span><strong>API-Football</strong></div>
      <div><span>Competiciones</span><strong>${t.leagues}</strong></div>
      <div><span>Partidos válidos</span><strong>${t.matches.toLocaleString("es-ES")}</strong></div>
    </div>
    <h3>Registros descartados</h3>
    <table class="mini"><thead><tr><th scope="col">Motivo</th><th scope="col">N</th></tr></thead><tbody>${rejectedRows}</tbody></table>
    <p class="note">Se descartan partidos sin marcador final, con goles fuera de rango, fechas inválidas o duplicados.</p>`;

  const advanced = index.data_quality.advanced_sample || { n: 0, rows: [] };
  $("advancedTag").textContent = `n=${advanced.n}`;
  const correlationText = advanced.correlation_sot_goals === null || advanced.correlation_sot_goals === undefined
    ? "sin datos"
    : `${advanced.correlation_sot_goals} (IC95% ${fmtCI(advanced.correlation_ci, 3)}; p=${fmtP(advanced.correlation_p)})`;
  $("advancedSummary").innerHTML = `
    <div class="meta-list">
      <div><span>Partidos con estadísticas</span><strong>${advanced.n}</strong></div>
      <div><span>Correlación tiros a puerta − goles</span><strong>${correlationText}</strong></div>
      <div><span>xG disponible</span><strong>no</strong></div>
      <div><span>Lectura</span><strong>${advanced.correlation_p !== null && advanced.correlation_p !== undefined && advanced.correlation_p < 0.05 ? "asociación exploratoria" : "sin evidencia"}</strong></div>
    </div>
    <p class="note">${esc(advanced.note || "")} n=24: describe, no infiere. La correlación es descriptiva y su intervalo es muy amplio.</p>`;
  $("advancedBody").innerHTML = advanced.rows.map((row) => `<tr>
    <td>${esc(row.date)}</td><td>${esc(row.home)}</td><td>${esc(row.away)}</td>
    <td>${row.hg ?? "—"}–${row.ag ?? "—"}</td>
    <td>${row.shots_home ?? "—"}</td><td>${row.shots_away ?? "—"}</td>
    <td>${row.sot_home ?? "—"}</td><td>${row.sot_away ?? "—"}</td>
    <td>${row.pos_home !== null ? `${row.pos_home}%` : "—"}</td>
    <td>${row.pass_home !== null ? `${row.pass_home}%` : "—"}</td>
  </tr>`).join("");
}

/* ---------- modelo ---------- */
function drawReliability(container, bins, label) {
  const points = (bins || []).filter((b) => b.predicted !== null && b.count > 0);
  if (!points.length) { container.textContent = "Sin datos"; return; }
  const w = 340, h = 260, pad = 40;
  const scaleX = (v) => pad + v * (w - pad - 12);
  const scaleY = (v) => h - pad - v * (h - pad - 12);
  const groups = {};
  for (const point of points) (groups[point.class || "all"] ||= []).push(point);
  const colors = { home: "var(--home)", draw: "var(--draw)", away: "var(--away)", all: "var(--green)" };
  const names = { home: "local", draw: "empate", away: "visitante", all: "mixta" };
  const series = Object.entries(groups).map(([key, items]) => {
    const ordered = items.slice().sort((a, b) => a.predicted - b.predicted);
    const path = ordered.map((b, i) => `${i ? "L" : "M"}${scaleX(b.predicted).toFixed(1)},${scaleY(b.observed).toFixed(1)}`).join(" ");
    const dots = ordered.map((b) => `<circle cx="${scaleX(b.predicted).toFixed(1)}" cy="${scaleY(b.observed).toFixed(1)}" r="${Math.min(3 + Math.sqrt(b.count) / 18, 8).toFixed(1)}" style="fill:${colors[key] || colors.all}"><title>${esc(names[key] || key)} ${esc(b.bin)}: pred ${pct(b.predicted)} · obs ${pct(b.observed)} · n=${b.count}</title></circle>`).join("");
    return { key, path, dots, color: colors[key] || colors.all, name: names[key] || key };
  });
  const legend = series.map((s, i) => `<g transform="translate(${pad + i * 72}, ${h - 12})"><rect width="9" height="9" rx="2" style="fill:${s.color}"/><text x="14" y="8" class="tick">${esc(s.name)}</text></g>`).join("");
  container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Curva de fiabilidad ${label}">
    <line x1="${pad}" y1="${h - pad}" x2="${w - 12}" y2="${h - pad}" class="axis"/>
    <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" class="axis"/>
    <line x1="${pad}" y1="${h - pad}" x2="${w - 12}" y2="${pad}" class="diag"/>
    ${series.map((s) => `<path d="${s.path}" class="line" style="stroke:${s.color}"/>${s.dots}`).join("")}
    ${legend}
    <text x="${w / 2}" y="${h - 30}" class="axis-label">probabilidad predicha</text>
    <text x="12" y="${h / 2}" transform="rotate(-90 12 ${h / 2})" class="axis-label">frecuencia observada</text>
    <text x="${pad}" y="${h - pad + 14}" class="tick">0</text>
    <text x="${w - 24}" y="${h - pad + 14}" class="tick">1</text>
    <text x="${pad - 10}" y="${pad + 4}" class="tick">1</text>
  </svg>`;
}

function renderModel() {
  const metrics = DATA.metrics;
  const agg = metrics.aggregate;
  const inf = agg.inference || {};
  const delta = agg.brier !== null && agg.base_brier !== null ? agg.base_brier - agg.brier : null;

  $("metricCards").innerHTML = [
    ["Brier", agg.brier !== null ? agg.brier.toFixed(4) : "—", "menor es mejor"],
    ["Log-loss", agg.logloss !== null ? agg.logloss.toFixed(4) : "—", "menor es mejor"],
    ["Acierto 1X2", agg.accuracy !== null ? pct(agg.accuracy) : "—", "resultado más probable"],
    ["Brier Skill Score", inf.bss !== null && inf.bss !== undefined ? pct(inf.bss) : "—", "1 − Brier/Brier baseline"],
  ].map(([label, value, note]) => `<div class="card metric"><span class="k">${label}</span><strong>${value}</strong><span class="note">${note}</span></div>`).join("");

  $("mMatches").textContent = metrics.totals ? metrics.totals.matches.toLocaleString("es-ES") : "—";
  $("mLeagues").textContent = metrics.totals ? metrics.totals.leagues : DATA.leagues.length;

  const bench = metrics.benchmark || {};
  if (bench.available) {
    const labels = { baseline: "Baseline (frecuencias)", dc: "Dixon-Coles", xgboost: "XGBoost", hybrid: "Híbrido 50/50" };
    $("benchmarkBody").innerHTML = ["baseline", "dc", "xgboost", "hybrid"].map((key) => {
      const model = bench.models[key] || {};
      const modelInf = model.inference || {};
      const gap = modelInf.delta_brier;
      return `<tr>
        <td>${labels[key]}</td><td>${model.n ?? "—"}</td>
        <td>${model.brier !== null ? model.brier.toFixed(4) : "—"}</td>
        <td>${fmtCI(modelInf.brier_ci, 4)}</td>
        <td>${model.logloss !== null ? model.logloss.toFixed(4) : "—"}</td>
        <td>${model.accuracy !== null ? pct(model.accuracy) : "—"}</td>
        <td class="${gap > 0 ? "pos" : "neg"}">${gap !== null && gap !== undefined ? signed(gap, 4) : "—"}</td>
        <td>${gap !== null && gap !== undefined ? fmtP(modelInf.p_value) : "—"}</td>
      </tr>`;
    }).join("");
  } else {
    $("benchmarkBody").innerHTML = `<tr><td colspan="8" class="muted">XGBoost no disponible; solo Dixon-Coles.</td></tr>`;
  }

  const decomposition = inf.brier_decomposition || {};
  $("inferenceCards").innerHTML = [
    ["Brier IC95%", fmtCI(inf.brier_ci, 4)],
    ["BSS IC95%", inf.bss_ci ? fmtCI(inf.bss_ci.map((value) => value * 100), 1) + "%" : "—"],
    ["ECE", inf.ece !== null && inf.ece !== undefined ? `${(inf.ece * 100).toFixed(2)}%` : "—"],
    ["Fiabilidad", decomposition.reliability ?? "—"],
    ["Resolución", decomposition.resolution ?? "—"],
    ["Incertidumbre", decomposition.uncertainty ?? "—"],
    ["Bloques bootstrap", inf.blocks ?? "—"],
    ["p vs baseline", fmtP(inf.p_value)],
  ].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("");

  const vsDc = bench.models ? bench.models.hybrid_vs_dc?.inference : null;
  $("inferenceNote").textContent = (vsDc
    ? `IC95% por bootstrap de bloques liga-temporada. BSS = 1 − Brier/Brier baseline. Híbrido frente a Dixon-Coles: Δ Brier ${signed(vsDc.delta_brier, 4)} (${fmtCI(vsDc.delta_brier_ci, 4)}), p ${fmtP(vsDc.p_value)}. `
    : "IC95% por bootstrap de bloques liga-temporada. BSS = 1 − Brier/Brier baseline. ")
    + "El agregado incluye todas las ligas evaluadas. El subconjunto validado se usa solo para decidir qué ligas publicar y está seleccionado por resultado: no es una estimación insesgada.";

  drawReliability($("relChartModel"), metrics.aggregate.reliability, "agregada");

  $("metricsBody").innerHTML = DATA.leagues.map((league) => {
    const m = metrics.leagues[league.code] || {};
    if (!m.n) return null;
    const gap = m.brier !== null && m.base_brier !== null ? m.base_brier - m.brier : null;
    const ci = m.inference ? m.inference.brier_ci : null;
    return `<tr>
      <td>${esc(league.country)} · ${esc(league.name)}</td>
      <td>${esc(league.last)}</td>
      <td><span class="tag ${m.validated ? "ok" : "warn"}">${m.validated ? "validada" : "sin evidencia"}</span></td>
      <td>${m.n}</td>
      <td>${m.brier !== null ? m.brier.toFixed(4) : "—"}</td>
      <td>${m.dc_brier !== null && m.dc_brier !== undefined ? Number(m.dc_brier).toFixed(4) : "—"}</td>
      <td>${fmtCI(ci, 4)}</td>
      <td class="${gap !== null && gap > 0 ? "pos" : "neg"}">${gap !== null ? signed(gap, 4) : "—"}</td>
      <td>${fmtP(m.p_value)}</td>
      <td>${fmtP(m.q_value)}</td>
      <td>${m.accuracy !== null ? pct(m.accuracy) : "—"}</td>
      <td>${m.coverage !== null ? pct(m.coverage) : "—"}</td>
    </tr>`;
  }).filter(Boolean).join("");
}

/* ---------- próximas fechas, Colombia y series ---------- */
function fixtureProbs(code, home, away) {
  const league = leagueByCode(code);
  if (!league) return null;
  if (!league.teams.some((team) => team[0] === home) || !league.teams.some((team) => team[0] === away)) return null;
  try {
    const dc = rawMatrix(league, home, away, false);
    const target = hybridProbs(code, home, away);
    const matrix = target ? calibrateMatrix(dc, target) : blendMatrix(dc, league);
    return markets(matrix).probs;
  } catch (error) {
    return null;
  }
}

function kickoff(row) {
  if (row.source === "ESPN" && row.time) {
    const date = new Date(`${row.date}T${row.time}:00Z`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("es-CO", {
        timeZone: "America/Bogota", weekday: "short", day: "numeric", month: "short",
        hour: "2-digit", minute: "2-digit",
      }).format(date);
    }
  }
  return `${row.date}${row.time ? ` · ${row.time} local` : ""}`;
}

function fixtureRow(code, row) {
  const probs = row.resolved ? fixtureProbs(code, row.home, row.away) : null;
  const detail = [row.round, row.venue].filter(Boolean).join(" · ");
  const teams = `<span class="fx-team" translate="no">${crest(row.home)}${esc(row.home)}</span><span class="fx-vs">vs</span><span class="fx-team" translate="no">${crest(row.away)}${esc(row.away)}</span>`;
  const values = probs
    ? `<b class="fx-h" title="Local">${pct(probs.home, 0)}</b><b class="fx-d" title="Empate">${pct(probs.draw, 0)}</b><b class="fx-a" title="Visitante">${pct(probs.away, 0)}</b>`
    : `<span class="muted">sin historial</span>`;
  if (!probs) {
    return `<div class="fixture" title="${esc(detail)}"><span class="fx-date">${esc(kickoff(row))}</span>${teams}<span class="fx-probs">${values}</span></div>`;
  }
  return `<button class="fixture" type="button" data-code="${esc(code)}" data-home="${esc(row.home)}" data-away="${esc(row.away)}" title="${esc(detail)}"><span class="fx-date">${esc(kickoff(row))}</span>${teams}<span class="fx-probs">${values}</span></button>`;
}

function renderFixtureRows(code, rows, container) {
  if (!rows || !rows.length) {
    container.innerHTML = `<p class="note">No hay calendario disponible para esta competición en los próximos días.</p>`;
    return;
  }
  container.innerHTML = rows.map((row) => fixtureRow(code, row)).join("");
}

function renderFixtures() {
  const data = DATA.fixtures;
  const tabs = $("fixtureTabs");
  const list = $("fixtureList");
  if (!data || !data.leagues) {
    tabs.innerHTML = "";
    list.innerHTML = `<p class="note">Calendario no disponible. Se genera en el build diario.</p>`;
    $("fixtureNote").textContent = "";
    return;
  }
  const order = ["en.1", "co.1", "it.1", "es.1"].filter((code) => data.leagues[code]);
  if (!order.length) { list.innerHTML = `<p class="note">Sin competiciones con calendario.</p>`; return; }
  if (!order.includes(state.fixtureLeague)) state.fixtureLeague = order[0];
  tabs.innerHTML = order.map((code) => {
    const league = data.leagues[code];
    const active = code === state.fixtureLeague ? " active" : "";
    return `<button type="button" class="fx-tab${active}" data-fixture-league="${code}">${esc(league.country)} · ${esc(league.name)}</button>`;
  }).join("");
  const league = data.leagues[state.fixtureLeague];
  renderFixtureRows(state.fixtureLeague, league.fixtures, list);
  $("fixtureNote").textContent = `Fuente: ${data.source}. Actualizado ${data.generated_at}. Openfootball da hora local del estadio; Colombia va en hora de Bogotá.`;
}

function openFixture(code, home, away) {
  document.getElementById("tab-predict").click();
  setLeague(code, home, away);
  const target = document.getElementById("predictControls");
  if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setupFixtures() {
  const tabs = $("fixtureTabs");
  const list = $("fixtureList");
  if (tabs) {
    tabs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-fixture-league]");
      if (!button) return;
      state.fixtureLeague = button.dataset.fixtureLeague;
      renderFixtures();
    });
  }
  const handler = (event) => {
    const button = event.target.closest("button.fixture[data-code]");
    if (!button) return;
    openFixture(button.dataset.code, button.dataset.home, button.dataset.away);
  };
  if (list) list.addEventListener("click", handler);
  const col = $("colFixtures");
  if (col) col.addEventListener("click", handler);
}

function renderColombia() {
  const data = DATA.colombia;
  if (!data) {
    $("colTitle").textContent = "Colombia · Primera A";
    $("colSub").textContent = "Snapshot no disponible. Se genera en el build diario.";
    return;
  }
  $("colTitle").textContent = `${data.season} · Primera A`;
  $("colSub").textContent = `${data.phase || "fase por confirmar"} · ${data.format} · Fuente: ${data.source}${data.generated_at ? ` · ${data.generated_at}` : ""}`;
  $("colGroups").innerHTML = (data.groups || []).map((group) => `
    <div class="card">
      <h2>${esc(group.name)}</h2>
      <div class="table-scroll"><table class="data group-table"><caption class="sr-only">${esc(group.name)}</caption><thead><tr><th>#</th><th>Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead><tbody>
        ${group.standings.map((row, index) => `<tr><td class="rank">${index + 1}</td><td><span class="team-name" translate="no">${crest(row.team)}${esc(row.team)}</span></td><td>${row.played}</td><td>${row.goal_diff > 0 ? "+" : ""}${row.goal_diff}</td><td><strong>${row.points}</strong></td></tr>`).join("")}
      </tbody></table></div>
    </div>`).join("");
  renderFixtureRows("co.1", data.fixtures, $("colFixtures"));
  const history = DATA.colombiaHistory;
  if (history && history.seasons) {
    const rows = Object.entries(history.seasons)
      .filter(([, season]) => season.champion || season.key?.startsWith("202"))
      .sort(([a], [b]) => a.localeCompare(b));
    $("colPalmares").innerHTML = rows.map(([key, season]) => {
      const scorer = (season.top_scorers || [])[0];
      return `<tr><td>${esc(season.name || key)}</td><td>${season.champion ? `<span class="team-name" translate="no">${crest(season.champion)}${esc(season.champion)}</span>` : "—"}</td><td>${season.runner_up ? esc(season.runner_up) : "—"}</td><td>${esc(season.final_score || "—")}</td><td>${scorer ? `${esc(scorer.player)} (${scorer.goles})` : "—"}</td></tr>`;
    }).join("") || `<tr><td colspan="5" class="muted">Sin palmarés disponible.</td></tr>`;
  }
  $("colScorers").innerHTML = (data.top_scorers || []).map((row) => `<li><span>${esc(row.player)}</span><span class="muted">${esc(row.team || "")}</span><strong>${row.goals}</strong></li>`).join("") || `<li class="muted">Sin goleadores en el snapshot.</li>`;
  if (history && history.seasons) {
    const keys = Object.keys(history.seasons).sort();
    const select = $("colSeason");
    if (select) {
      select.innerHTML = keys.map((key) => `<option value="${esc(key)}">${esc(history.seasons[key].name || key)}</option>`).join("");
      const preferred = keys.includes("2026-F") ? "2026-F" : keys[keys.length - 1];
      select.value = preferred;
      select.onchange = () => renderColStandings(select.value);
      renderColStandings(preferred);
    }
  }
  loadLab("co.1").then(renderColHistory).catch(() => {
    $("colHistory").innerHTML = `<p class="note">Histórico no disponible.</p>`;
  });
}

function renderColStandings(key) {
  const season = DATA.colombiaHistory?.seasons?.[key];
  if (!season || !season.standings || !season.standings.length) {
    $("colStandings").innerHTML = `<tr><td colspan="10" class="muted">Sin tabla para este torneo.</td></tr>`;
    return;
  }
  $("colStandings").innerHTML = season.standings.map((row) => `<tr>
    <td class="rank">${row.pos}</td>
    <td><span class="team-name" translate="no">${crest(row.team)}${esc(row.team)}</span></td>
    <td>${row.played}</td><td>${row.wins}</td><td>${row.draws}</td><td>${row.losses}</td>
    <td>${row.goals_for}</td><td>${row.goals_against}</td>
    <td>${row.goal_diff > 0 ? "+" : ""}${row.goal_diff}</td><td><strong>${row.points}</strong></td>
  </tr>`).join("");
}

function renderColHistory(lab) {
  const totals = lab.totals || {};
  $("colHistory").innerHTML = `
    <div class="metric"><span class="k">Partidos</span><strong>${(totals.matches || 0).toLocaleString("es-ES")}</strong><span class="note">2022-2025</span></div>
    <div class="metric"><span class="k">Victoria local</span><strong>${pct(totals.home_win || 0)}</strong><span class="note">IC ${fmtPctCI(totals.home_win_ci)}</span></div>
    <div class="metric"><span class="k">Goles por partido</span><strong>${num(totals.avg_goals, 2)}</strong><span class="note">${num(totals.avg_home, 2)} local · ${num(totals.avg_away, 2)} visita</span></div>
    <div class="metric"><span class="k">Remontadas</span><strong>${pct(totals.comeback_rate || 0)}</strong><span class="note">tras ir perdiendo al descanso</span></div>
    <div class="metric"><span class="k">Empate al descanso</span><strong>${pct(totals.ht_draw || 0)}</strong><span class="note">${totals.ht_observed || 0} partidos con HT</span></div>
    <div class="metric"><span class="k">BTTS</span><strong>${pct(totals.btts || 0)}</strong><span class="note">ambos marcan</span></div>`;
}

function goalDist(matrix, side) {
  const dist = new Array(MAXG + 1).fill(0);
  for (let x = 0; x <= MAXG; x++) {
    for (let y = 0; y <= MAXG; y++) {
      dist[side === "home" ? x : y] += matrix[x][y];
    }
  }
  return dist;
}

function convolve(a, b) {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
}

function seriesProbs(code, home, away) {
  const league = leagueByCode(code);
  if (!league) return null;
  const first = rawMatrix(league, home, away, state.neutral);
  const firstTarget = hybridProbs(code, home, away);
  const leg1 = firstTarget ? calibrateMatrix(first, firstTarget) : blendMatrix(first, league);
  const second = rawMatrix(league, away, home, state.neutral);
  const secondTarget = hybridProbs(code, away, home);
  const leg2 = secondTarget ? calibrateMatrix(second, secondTarget) : blendMatrix(second, league);
  const homeGoals = convolve(goalDist(leg1, "home"), goalDist(leg2, "away"));
  const awayGoals = convolve(goalDist(leg1, "away"), goalDist(leg2, "home"));
  let win = 0, tie = 0;
  for (let h = 0; h < homeGoals.length; h++) {
    for (let a = 0; a < awayGoals.length; a++) {
      const p = homeGoals[h] * awayGoals[a];
      if (h > a) win += p;
      else if (h === a) tie += p;
    }
  }
  const advance = win + tie / 2;
  return { home: advance, away: 1 - advance, tie };
}

function renderSeries() {
  const card = $("seriesCard");
  if (!card) return;
  if (!state.twoLegs || !state.league || !state.home || !state.away) {
    card.hidden = true;
    return;
  }
  const probs = seriesProbs(state.league, state.home, state.away);
  if (!probs) { card.hidden = true; return; }
  card.hidden = false;
  $("seriesBody").innerHTML = `
    <div class="series-team"><span>${crest(state.home)}${esc(state.home)}</span><strong>${pct(probs.home)}</strong></div>
    <div class="series-team"><span>${crest(state.away)}${esc(state.away)}</span><strong>${pct(probs.away)}</strong></div>
    <p class="note">Empate global ${pct(probs.tie)}: se decide en penales con 50/50.</p>`;
}

/* ---------- sabermetría ---------- */
function setupSabermetrics() {
  const select = $("sabLeague");
  const list = (DATA.labIndex && DATA.labIndex.leagues ? DATA.labIndex.leagues : [])
    .slice()
    .sort((a, b) => (a.priority || 999) - (b.priority || 999));
  select.innerHTML = list.map((league) => `<option value="${esc(league.code)}"${league.code === "co.1" ? " selected" : ""}>${esc(league.country)} · ${esc(league.name)}</option>`).join("");
  if (!list.some((league) => league.code === state.sabLeague)) state.sabLeague = list[0]?.code || "co.1";
  select.value = state.sabLeague;
  select.addEventListener("change", () => {
    state.sabLeague = select.value;
    renderSabermetrics();
  });
  const teams = [...new Set((DATA.colombiaHistory?.players || []).map((player) => player.team))].sort((a, b) => a.localeCompare(b, "es"));
  $("sabTeamFilter").innerHTML = `<option value="">Todos los equipos</option>` + teams.map((team) => `<option value="${esc(team)}">${esc(team)}</option>`).join("");
  $("sabTeamFilter").addEventListener("change", () => {
    state.sabTeam = $("sabTeamFilter").value;
    renderSabPlayers();
  });
}

function renderSabermetrics() {
  const code = state.sabLeague;
  loadLab(code)
    .then((lab) => {
      if (lab.code === state.sabLeague) renderSabTeams(lab);
    })
    .catch(() => {
      $("sabTeamsBody").innerHTML = `<tr><td colspan="17" class="muted">No se pudieron cargar las métricas de esta competición.</td></tr>`;
    });
  renderSabPlayers();
}

function renderSabTeams(lab) {
  const teams = (lab.teams || []).filter((team) => team.m > 0).sort((a, b) => b.pts - a.pts);
  if (!teams.length) {
    $("sabTeamsBody").innerHTML = `<tr><td colspan="12" class="muted">Sin equipos.</td></tr>`;
    $("sabStyleBody").innerHTML = `<tr><td colspan="6" class="muted">Sin equipos.</td></tr>`;
    return;
  }
  const elos = teams.map((team) => team.elo);
  const minElo = Math.min(...elos);
  const maxElo = Math.max(...elos);
  const span = Math.max(maxElo - minElo, 1);
  $("sabTeamsBody").innerHTML = teams.map((team, index) => {
    const luck = team.luck || 0;
    const rawForm = (team.form || "").slice(-5);
    const form = formEs(rawForm);
    const width = Math.round(8 + 92 * ((team.elo - minElo) / span));
    return `<tr>
      <td class="rank">${index + 1}</td>
      <td><span class="team-name" translate="no">${crest(team.name)}${esc(team.name)}</span></td>
      <td>${team.m}</td><td><strong>${team.pts}</strong></td><td>${num(team.ppg, 2)}</td>
      <td><span class="elo-cell"><span class="elo-bar"><i style="width:${width}%"></i></span><b>${team.elo}</b></span></td>
      <td>${num(team.pyth, 1)}</td>
      <td><span class="luck ${luck >= 0 ? "pos" : "neg"}">${signed(luck, 1)}</span></td>
      <td>${num(team.gf / team.m, 2)}</td><td>${num(team.ga / team.m, 2)}</td>
      <td>${num(team.gd / team.m, 2)}</td>
      <td><span class="form" translate="no">${form.split("").map((letter, i) => `<i class="${esc(rawForm[i] || "")}">${esc(letter)}</i>`).join("")}</span></td>
    </tr>`;
  }).join("");
  $("sabStyleBody").innerHTML = teams.map((team) => `<tr>
    <td><span class="team-name" translate="no">${crest(team.name)}${esc(team.name)}</span></td>
    <td>${pct(team.home.m ? team.home.w / team.home.m : 0, 0)}</td>
    <td>${pct(team.away.m ? team.away.w / team.away.m : 0, 0)}</td>
    <td>${pct(team.d / team.m, 0)}</td>
    <td>${pct(team.over25_rate || 0, 0)}</td>
    <td>${pct(team.btts_rate || 0, 0)}</td>
    <td>${pct(team.cs_rate || 0, 0)}</td>
    <td>${pct(team.comeback_rate || 0, 0)}</td>
    <td>${pct(team.collapse_rate || 0, 0)}</td>
  </tr>`).join("");
  $("sabTeamNote").textContent = `${teams.length} equipos · ${lab.totals?.matches || 0} partidos · ${lab.name || lab.code} · Elo, xPts y suerte calculados con el histórico disponible.`;
}

function renderSabPlayers() {
  const all = DATA.colombiaHistory?.players || [];
  const filtered = state.sabTeam ? all.filter((player) => player.team === state.sabTeam) : all;
  const rows = filtered
    .slice()
    .sort((a, b) => (b.goals_2026 - a.goals_2026) || (a.name || "").localeCompare(b.name || "", "es"))
    .filter((player) => state.sabTeam || player.goals_2026 > 0)
    .slice(0, 40);
  if (!rows.length) {
    $("sabPlayersBody").innerHTML = `<tr><td colspan="11" class="muted">Sin jugadores con goles en 2026 para este filtro.</td></tr>`;
    $("sabPlayerNote").textContent = all.length ? `${all.length} jugadores activos en plantillas 2026.` : "Plantillas activas no disponibles.";
    return;
  }
  $("sabPlayersBody").innerHTML = rows.map((player, index) => `<tr>
    <td class="rank">${index + 1}</td>
    <td><strong>${esc(player.name)}</strong></td>
    <td><span class="team-name" translate="no">${crest(player.team)}${esc(player.team)}</span></td>
    <td><span class="pos-chip pos-${esc((player.position || "").toLowerCase())}" translate="no">${esc(player.position || "—")}</span></td>
    <td>${player.age ?? "—"}</td>
    <td><strong>${player.goals_2026 || 0}</strong></td>
    <td>${player.assists_2026 ?? "—"}</td>
    <td>${player.apps_2026 ?? "—"}</td>
    <td>${player.goals_per_match != null ? num(player.goals_per_match, 2) : "—"}</td>
    <td>${player.contributions_per_match != null ? num(player.contributions_per_match, 2) : "—"}</td>
    <td>${player.goal_share != null ? pct(player.goal_share, 1) : "—"}</td>
  </tr>`).join("");
  const total = all.length;
  const withGoals = all.filter((player) => player.goals_2026 > 0).length;
  $("sabPlayerNote").textContent = `${total} jugadores activos en plantillas 2026-II · ${withGoals} con goles en la Finalización · solo se muestran jugadores en plantilla; los históricos inactivos quedan fuera.`;
}

function renderMarketing() {
  const metrics = DATA.metrics;
  const agg = metrics.aggregate || {};
  const totals = metrics.totals || {};
  const lab = (DATA.labIndex && DATA.labIndex.totals) || {};
  const ci = agg.inference && agg.inference.brier_ci;
  const evaluated = agg.n || 0;
  const evalLeagues = Object.values(metrics.leagues || {}).filter((item) => (item.n || 0) > 0).length;
  const matches = evaluated.toLocaleString("es-ES");
  const total = (totals.matches || 0).toLocaleString("es-ES");
  const leagues = evalLeagues || totals.leagues || 0;
  const teams = (lab.teams || 0).toLocaleString("es-ES");
  const brier = agg.brier !== null && agg.brier !== undefined ? Number(agg.brier).toFixed(3) : "—";

  const micro = document.querySelector(".hero-micro");
  if (micro && metrics.data_through) {
    micro.textContent = `Datos hasta ${metrics.data_through} · sin registro · 0 cookies propias. Traducción opcional con Google.`;
  }

  $("proofMatches").textContent = matches;
  $("proofTotal").textContent = total;
  $("proofLeagues").textContent = leagues;
  $("proofTeams").textContent = teams;
  $("proofBrier").textContent = `Brier ${brier}`;
  $("proofCI").textContent = ci ? `[${Number(ci[0]).toFixed(3)}–${Number(ci[1]).toFixed(3)}]` : "—";
  $("proofEce").textContent = agg.inference && agg.inference.ece !== undefined
    ? `ECE ${(agg.inference.ece * 100).toFixed(2)} pp: desviación media entre la probabilidad publicada y la frecuencia observada.`
    : "";
}

function scrollToSection(id, focusId) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  if (focusId) {
    const field = document.getElementById(focusId);
    if (field) setTimeout(() => field.focus({ preventScroll: true }), 350);
  }
}

function setupMarketing() {
  $("heroCta").addEventListener("click", () => scrollToSection("predictControls", "league"));
  $("heroHow").addEventListener("click", () => scrollToSection("como-se-mide"));
  $("finalCta").addEventListener("click", () => scrollToSection("predictControls", "league"));
}

/* ---------- arranque ---------- */
function setupPredict() {
  fillLeagueSelect($("league"), playableLeagues());
  $("league").addEventListener("change", () => setLeague($("league").value));
  $("home").addEventListener("change", () => { state.home = $("home").value; resetOdds(); renderPrediction(); });
  $("away").addEventListener("change", () => { state.away = $("away").value; resetOdds(); renderPrediction(); });
  $("swap").addEventListener("click", () => setLeague(state.league, state.away, state.home));
  $("neutral").addEventListener("change", () => { state.neutral = $("neutral").checked; renderPrediction(); });
  $("twoLegs").addEventListener("change", () => { state.twoLegs = $("twoLegs").checked; renderPrediction(); });
  for (const key of ["home", "draw", "away"]) {
    const input = $("odds" + key[0].toUpperCase() + key.slice(1));
    input.addEventListener("input", () => {
      const value = Number(input.value);
      state.odds[key] = Number.isFinite(value) && value > 1 ? value : null;
      if (state.league) renderPrediction();
    });
  }
  $("clearOdds").addEventListener("click", () => {
    resetOdds();
    if (state.league) renderPrediction();
  });
  const playable = playableLeagues();
  if (playable.length) setLeague(playable[0].code);
  else {
    $("predictEmpty").hidden = false;
    $("predictEmpty").textContent = "Aún no hay competiciones validadas. Solo se publican ligas con evidencia suficiente.";
  }
}

async function boot() {
  setupLanguage();
  document.querySelectorAll("th").forEach((th) => { if (!th.scope) th.scope = "col"; });
  setupTabs();
  try {
    const [leagues, ratings, metrics, labIndex, hybrid, live, sources, fixtures, colombia, colombiaHistory] = await Promise.all([
      fetchJSON("data/leagues.json"),
      fetchJSON("data/ratings.json"),
      fetchJSON("data/metrics.json"),
      fetchJSON("data/lab/index.json"),
      fetchJSON("data/hybrid.json").catch(() => null),
      fetchJSON("data/live.json").catch(() => null),
      fetchJSON("data/sources.json").catch(() => null),
      fetchJSON("data/fixtures.json").catch(() => null),
      fetchJSON("data/colombia.json").catch(() => null),
      fetchJSON("data/colombia_history.json").catch(() => null),
    ]);
    DATA.leagues = leagues;
    DATA.ratings = ratings;
    DATA.metrics = metrics;
    DATA.labIndex = labIndex;
    DATA.hybrid = hybrid;
    DATA.live = live;
    DATA.sources = sources;
    DATA.fixtures = fixtures;
    DATA.colombia = colombia;
    DATA.colombiaHistory = colombiaHistory;
    $("dataStamp").textContent = `datos hasta ${ratings.data_through}`;

    setupPredict();
    setupLab();
    setupMarketing();
    setupFixtures();
    setupSabermetrics();
    renderMarketing();
    renderData();
    renderModel();
    renderFixtures();
    renderColombia();
    renderSabermetrics();
    const saved = readStore("pp_lang");
    if (saved && saved !== "es" && readStore("pp_translate_consent") === "1") {
      pendingLang = saved;
      loadGoogleTranslate();
    }
  } catch (error) {
    $("dataStamp").textContent = "datos no disponibles · recarga";
    const panel = document.getElementById("panel-predict");
    if (panel && panel.hidden) {
      document.getElementById("tab-predict").click();
    }
    $("predictEmpty").hidden = false;
    $("predictEmpty").textContent = "No se pudieron cargar los datos. Revisa tu conexión y recarga la página.";
    console.error(error);
  }
}

boot();
