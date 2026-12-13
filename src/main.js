import { T, SERVICES, FALLBACK_RELEASE, API_RELEASES, RELEASES } from './i18n.js';
import { startScroll, drive, range, clamp, easeOutCubic, watchReveals, fitText, scrollToTarget } from './engine.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

const urlLang = new URLSearchParams(location.search).get('lang');
const savedLang = store.get('jellyarr-lang');
let lang = urlLang === 'en' || urlLang === 'ar' ? urlLang : savedLang === 'en' ? 'en' : 'ar';
let activeSvc = 'jellyfin';
let activeTab = 0;
let release = { ...FALLBACK_RELEASE, live: false };

const t = () => T[lang];
const get = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), t());
const icon = (id) => `icons/${id}.png`;
const versionOf = (tag) => (tag.match(/(\d+\.\d+\.\d+)/) || [, tag])[1];

/* ---------- static text ---------- */
function applyStatic() {
  const d = t();
  document.documentElement.lang = lang;
  document.documentElement.dir = d.dir;
  document.title = d.title;
  $('meta[name="description"]').setAttribute('content', d.metaDesc);
  document.querySelectorAll('[data-t]').forEach((el) => {
    const v = get(el.dataset.t);
    if (typeof v === 'string') el.textContent = v;
  });
  document.querySelectorAll('[data-t-label]').forEach((el) => el.setAttribute('aria-label', get(el.dataset.tLabel)));
  $('#langBtn').textContent = d.switchTo;
  $('#heroPills').innerHTML = d.heroPills.map((p) => `<li><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11-1.4-1.4z"/></svg>${esc(p)}</li>`).join('');
  $('#stats').innerHTML = d.stats.map(([v, l], i) => `<div class="stat" data-reveal style="--i:${i}"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
  $('#phoneTabs').innerHTML = d.phone.tabs.map((x, i) => `<span class="${i === 1 ? 'on' : ''}"><svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="${TAB_ICONS[i]}"/></svg>${esc(x)}</span>`).join('');
  const vals = ['23%', '61%', '41°', '2.4M'];
  $('#stat4').innerHTML = d.phone.stats.map((m, i) => `<div><b class="mono" dir="ltr">${vals[i]}</b><span>${esc(m)}</span></div>`).join('');
  const bars = [[d.phone.ram, '5.61 / 7.47 GB', 75, ''], [d.phone.storage, '214 / 227 GB', 94, 'hot']];
  $('#bars').innerHTML = bars.map(([l, v, p, c]) => `<div class="meter ${c}"><span>${esc(l)}</span><span class="mono" dir="ltr">${v}</span><i><b style="--v:${p}%"></b></i></div>`).join('');
  document.querySelectorAll('#phoneTiles .tile em').forEach((el) => { el.textContent = d.phone.on; });
  $('#devices').innerHTML = d.devices.map((x, i) => `<li><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${DEVICE_ICONS[i]}"/></svg>${esc(x)}</li>`).join('');
  renderBadge();
}

// Menu, Home, Discover, Downloads, Settings: the app's own bottom-bar icons.
const TAB_ICONS = [
  'M3 18h18v-2H3zm0-5h18v-2H3zm0-7v2h18V6z',
  'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  'M12 10.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm2.19 12.19L6 18l3.81-8.19L18 6z',
  'M19 9h-4V3H9v6H5l7 7zM5 18v2h14v-2z',
  'M19.14 12.94a7 7 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.5.5 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.48-.41h-3.84a.5.5 0 0 0-.47.41l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.5.5 0 0 0-.59.22L2.74 8.87a.5.5 0 0 0 .12.61l2.03 1.58a7 7 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54a7 7 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.5.5 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2Z',
];

const DEVICE_ICONS = [
  'M3 5h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8v2h4v2H7v-2h4v-2H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 2v8h16V7z',
  'M5 5h14a1 1 0 0 1 1 1v9h2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2h2V6a1 1 0 0 1 1-1Zm1 2v8h12V7z',
  'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 3v13h8V5zm4 14.5a1 1 0 1 0 0 .01Z',
];

function renderBadge() {
  const v = versionOf(release.tag);
  $('#heroBadge').textContent = t().heroBadge.replace('{v}', v);
  $('#roBuild').textContent = release.tag;
  $('#roSize').textContent = `${release.sizeMb} MB`;
}

/* ---------- phone preview: the app's home screen ---------- */
function renderPhone() {
  const tiles6 = [...SERVICES.map((s) => [icon(s.id), s.name]), ['icons/stremio.svg', 'Stremio']];
  $('#phoneTiles').innerHTML = tiles6.map(([src, name]) => `<span class="tile"><img src="${src}" alt="" width="26" height="26" /><b>${name}</b><span class="st"><i></i><em>${esc(t().phone.on)}</em></span></span>`).join('');
  drawSpark();
  const tiles = [...document.querySelectorAll('#phoneTiles .tile')];
  let n = 0;
  const light = () => {
    if (n >= tiles.length) return;
    tiles[n].classList.add('on');
    n++;
    $('#svcCount').textContent = n;
    setTimeout(light, reduceMotion ? 0 : 380);
  };
  setTimeout(light, reduceMotion ? 0 : 900);
  const start = Date.now();
  const fmt = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);
  const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');
  setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    $('#uptime').textContent = fmt(s);
    $('#roUptime').textContent = clock(s);
  }, 1000);
}

/* The CPU line of the stats card: a calm random walk that draws itself once. */
function drawSpark() {
  const pts = [];
  let y = 26;
  for (let i = 0; i <= 24; i++) {
    y = Math.max(6, Math.min(34, y + Math.sin(i * 1.7) * 6 + (i % 5 === 0 ? -7 : 2)));
    pts.push([i * 10, y]);
  }
  const line = pts.map(([x, v], i) => `${i ? 'L' : 'M'}${x} ${v.toFixed(1)}`).join(' ');
  $('#sparkLine').setAttribute('d', line);
  $('#sparkFill').setAttribute('d', `${line} L240 40 L0 40 Z`);
}

/* ---------- the stage: one phone becomes a home server ---------- */
// 0.00–0.14  the house outline inks itself
// 0.08–0.22  the house fills faintly
// 0.12–0.52  five server units slide in, one per slice
// 0.04–0.84  the six Full Sync steps, one caption at a time
// 0.44–0.70  the units power on one by one; the counter follows
// 0.68–0.86  the LAN: three screens appear and their lines draw
// 0.86–1.00  hold on the finished server before the page moves on
const BEATS = { ink: [0, 0.14], fill: [0.08, 0.22], units: [0.12, 0.52], steps: [0.04, 0.84], power: [0.44, 0.7], lan: [0.68, 0.86] };

function buildStage() {
  $('#units').innerHTML = SERVICES.map((s) => `<div class="unit"><span class="led" aria-hidden="true"></span><img src="${icon(s.id)}" alt="" width="26" height="26" /><b>${s.name}</b><span class="port mono"><bdi dir="ltr">:${s.port}</bdi></span></div>`).join('');
  $('#stepBars').innerHTML = t().syncSteps.map(() => '<li></li>').join('');
}

function startStage() {
  const stage = $('#build');
  const ink = $('#houseInk');
  const lan = $('#lan');
  const lanLines = ['#lanL1', '#lanL2', '#lanL3'].map((s) => $(s));
  let currentStep = -1;
  let currentOnline = -1;
  let lastP = 0;

  const render = (p) => {
    lastP = p;
    const units = [...document.querySelectorAll('#units .unit')];
    const bars = [...document.querySelectorAll('#stepBars li')];
    const steps = t().syncSteps;
    const side = document.documentElement.dir === 'rtl' ? -1 : 1;

    ink.style.strokeDashoffset = String(1 - easeOutCubic(range(p, ...BEATS.ink)));
    ink.style.fillOpacity = String(0.08 * range(p, ...BEATS.fill));

    const u = range(p, ...BEATS.units) * units.length;
    units.forEach((el, i) => {
      const k = easeOutCubic(clamp(u - i));
      el.style.opacity = String(k);
      el.style.transform = `translate3d(${(1 - k) * 46 * side}px, 0, 0)`;
    });

    const online = Math.min(units.length, Math.floor(range(p, ...BEATS.power) * (units.length + 0.999)));
    if (online !== currentOnline) {
      currentOnline = online;
      units.forEach((el, i) => el.classList.toggle('on', i < online));
      $('#onlineN').textContent = online;
    }

    const step = Math.min(steps.length - 1, Math.floor(range(p, ...BEATS.steps) * steps.length));
    if (step !== currentStep) {
      currentStep = step;
      const el = $('#stepT');
      el.textContent = steps[step];
      el.classList.remove('swap');
      void el.offsetWidth;
      el.classList.add('swap');
      $('#stepN').textContent = `${String(step + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`;
      bars.forEach((b, i) => b.classList.toggle('on', i <= step));
    }

    const l = range(p, ...BEATS.lan);
    lan.style.opacity = String(easeOutCubic(clamp(l * 2)));
    lan.style.transform = `translate3d(0, ${(1 - easeOutCubic(clamp(l * 2))) * 16}px, 0)`;
    lanLines.forEach((path, i) => { path.style.strokeDashoffset = String(1 - easeOutCubic(clamp(l * 1.6 - i * 0.15))); });
  };
  drive(stage, render);
  // After a language switch the units and captions are rebuilt: draw them again at the current position.
  refreshStage = () => { currentStep = -1; currentOnline = -1; render(lastP); };
}
let refreshStage = () => {};

/* ---------- services accordion ---------- */
function panelHtml(s, info, d) {
  return `<div class="svc-panel">
    <p class="panel-about">${esc(info.about)}</p>
    <div class="addr mono small" dir="ltr"><span class="muted">${esc(d.stackLan)}</span><code>http://192.168.1.20:<b>${s.port}</b></code></div>
    <h4>${esc(d.stackScreens)}</h4>
    <ul class="chips">${info.screens.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <h4>${esc(d.stackSync)}</h4>
    <p class="muted">${esc(info.sync)}</p>
  </div>`;
}
function renderStack() {
  const d = t();
  $('#svcTabs').innerHTML = SERVICES.map((s) => {
    const open = s.id === activeSvc;
    return `<div class="svc-item${open ? ' open' : ''}">
      <button type="button" class="svc-tab" data-id="${s.id}" aria-expanded="${open}" aria-controls="svc-${s.id}">
        <span class="glyph"><img src="${icon(s.id)}" alt="" width="44" height="44" loading="lazy" /></span>
        <span class="svc-tab-txt"><b>${s.name}</b><small>${esc(d.svc[s.id].role)}</small></span>
        <span class="port mono"><bdi dir="ltr">:${s.port}</bdi></span>
        <span class="chev" aria-hidden="true"></span>
      </button>
      <div class="svc-body" id="svc-${s.id}" role="region"><div class="svc-body-in">${panelHtml(s, d.svc[s.id], d)}</div></div>
    </div>`;
  }).join('');
}
function toggleSvc(id) {
  activeSvc = activeSvc === id ? null : id;
  document.querySelectorAll('#svcTabs .svc-item').forEach((it) => {
    const tab = it.querySelector('.svc-tab');
    const open = tab.dataset.id === activeSvc;
    it.classList.toggle('open', open);
    tab.setAttribute('aria-expanded', String(open));
  });
}

/* ---------- features ---------- */
const FEAT_ICONS = [
  'M12 2a5 5 0 0 1 5 5v2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v2h6V7a3 3 0 0 0-3-3Zm0 9a2 2 0 0 0-1 3.7V18h2v-1.3A2 2 0 0 0 12 13Z',
  'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  'M3 17h8v2H3zm0-6h4v2H3zm0-6h12v2H3zm12 6h6v2h-6zm-4 6h10v2H11zM13 3h2v6h-2zM9 9h2v6H9zm8 6h2v6h-2z',
  'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v8h12V4zm2 11a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  'M11 3h2v9l3-3 1.4 1.4L12 15.8 6.6 10.4 8 9l3 3zM4 17h16v4H4z',
  'M13 2 4 14h6l-1 8 9-12h-6z',
  'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-1.8-4.3L14 10h6V4l-2.4 2.4A8 8 0 0 0 12 4Zm-1 4h2v5h-4v-2h2z',
  'M12 2C7 2 3 3.8 3 6v12c0 2.2 4 4 9 4s9-1.8 9-4V6c0-2.2-4-4-9-4Zm0 2c4.4 0 7 1.5 7 2s-2.6 2-7 2-7-1.5-7-2 2.6-2 7-2Zm-7 5c1.7 1 4.2 1.5 7 1.5s5.3-.5 7-1.5v3c0 .5-2.6 2-7 2s-7-1.5-7-2zm0 6c1.7 1 4.2 1.5 7 1.5s5.3-.5 7-1.5v3c0 .5-2.6 2-7 2s-7-1.5-7-2z',
  'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-3a15 15 0 0 0-1.3-3.9A8 8 0 0 1 18.9 8ZM12 4c.8 1.1 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.9 1.9-4ZM4.3 14a8 8 0 0 1 0-4h3.4a16 16 0 0 0 0 4zm.8 2h3a15 15 0 0 0 1.3 3.9A8 8 0 0 1 5.1 16Zm3-8h-3a8 8 0 0 1 4.3-3.9C8.8 5.3 8.4 6.6 8.1 8ZM12 20c-.8-1.1-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.9-1.9 4Zm2.3-6H9.7a14 14 0 0 1 0-4h4.6a14 14 0 0 1 0 4Zm.3 5.9c.6-1.2 1-2.5 1.3-3.9h3a8 8 0 0 1-4.3 3.9ZM16.3 14a16 16 0 0 0 0-4h3.4a8 8 0 0 1 0 4z',
  'M4 4h7v5H4zm9 0h7v9h-7zM4 11h7v9H4zm9 4h7v5h-7z',
  'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm4.5 3.5-6 3-3 6 6-3zM12 11a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 5v8l6-4z',
  'M12 4a8 8 0 0 1 7.4 5H17v2h6V5h-2v2.3A10 10 0 0 0 2.1 11h2A8 8 0 0 1 12 4Zm7.9 9A8 8 0 0 1 4.6 15H7v-2H1v6h2v-2.3A10 10 0 0 0 21.9 13Z',
  'M3 5h2v2H3zm4 0h14v2H7zM3 11h2v2H3zm4 0h14v2H7zm-4 6h2v2H3zm4 0h8v2H7zm10-1 2 2 3-3 1.4 1.4L19 20.8 15.6 17.4z',
  'M7 7h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 7Zm10 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  'M12 3a9 9 0 0 1 8.5 6H18l3 4 3-4h-1.4A11 11 0 0 0 1 12h2a9 9 0 0 1 9-9Zm9 9a9 9 0 0 1-17.5 3H6l-3-4-3 4h1.4A11 11 0 0 0 23 12z',
  'M12 4a8 8 0 0 1 7.4 5H17v2h6V5h-2v2.3A10 10 0 0 0 2.1 11h2A8 8 0 0 1 12 4Zm7.9 9A8 8 0 0 1 4.6 15H7v-2H1v6h2v-2.3A10 10 0 0 0 21.9 13Z',
];
function renderFeatures() {
  const feats = t().feats;
  const wideLast = (feats.length - 2) % 4 === 2;
  $('#bento').innerHTML = feats
    .map(([title, body], i) => `<article class="feat card${i < 2 || (wideLast && i >= feats.length - 2) ? ' wide' : ''}" data-reveal style="--i:${i % 4}">
      <span class="feat-ic"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${FEAT_ICONS[i % FEAT_ICONS.length]}"/></svg></span>
      <span class="feat-n mono" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <h3>${esc(title)}</h3><p>${esc(body)}</p></article>`)
    .join('');
}

/* ---------- storage ---------- */
function renderStorage() {
  const d = t();
  $('#tree').innerHTML = Object.entries(d.storageNodes)
    .map(([k, v], i, a) => `<li><span class="mono branch">${i === a.length - 1 ? '└──' : '├──'}</span><span class="mono">${k}/</span><span class="tree-desc" dir="${d.dir}">${esc(v)}</span></li>`)
    .join('');
  const driveIc = [
    'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v14h12V4z',
    'M8 2h8l4 4v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zm1 3v4h2V5zm4 0v4h2V5z',
    'M9 2h6v6h2v10a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4V8h2zm2 2v4h2V4z',
  ];
  $('#drives').innerHTML = d.drives
    .map(([a, b], i) => `<div class="drive"><span class="drive-ic"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${driveIc[i]}"/></svg></span><div><b>${esc(a)}</b><small>${esc(b)}</small></div></div>`)
    .join('');
}

/* ---------- install ---------- */
function codeBlock(cmd) {
  return `<div class="code" dir="ltr"><pre><code>${esc(cmd)}</code></pre><button class="copy" type="button" data-copy="${esc(cmd)}">${esc(t().copy)}</button></div>`;
}
function renderInstall() {
  const d = t();
  $('#tabs').innerHTML = d.tabs.map((x, i) => `<button type="button" role="tab" class="tab${i === activeTab ? ' active' : ''}" aria-selected="${i === activeTab}" data-i="${i}">${esc(x)}</button>`).join('');
  $('#tabBody').innerHTML = activeTab === 0
    ? `<ol class="timeline">${d.fresh.map(([a, b]) => `<li><b>${esc(a)}</b><p class="muted">${esc(b)}</p></li>`).join('')}</ol>`
    : `${codeBlock('git clone https://github.com/MedRAM-RAM/Jellyarr.git\ncd Jellyarr')}${codeBlock('./gradlew testDebugUnitTest   # unit tests\n./gradlew assembleDebug       # debug APK (arm64-v8a)')}<p class="muted mono small">${esc(d.buildReq)}</p>`;
  $('#reqs').innerHTML = d.reqs.map(([a, b]) => `<div><dt class="muted small">${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
}

/* ---------- release ---------- */
async function loadRelease() {
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(API_RELEASES, { signal: ctrl.signal, headers: { Accept: 'application/vnd.github+json' } });
    clearTimeout(to);
    if (!res.ok) throw new Error(res.status);
    const list = await res.json();
    const r = list.find((x) => !x.draft && x.assets?.some((a) => a.name.endsWith('.apk')));
    if (!r) throw new Error('no apk');
    const apk = r.assets.find((a) => a.name.endsWith('.apk') && /universal/i.test(a.name)) || r.assets.find((a) => a.name.endsWith('.apk'));
    const sha = r.assets.find((a) => a.name === `${apk.name}.sha256`) || r.assets.find((a) => a.name.endsWith('.sha256'));
    const builds = r.assets
      .filter((a) => /-(arm64-v8a|armeabi-v7a|x86_64)\.apk$/.test(a.name))
      .map((a) => ({ abi: a.name.match(/-(arm64-v8a|armeabi-v7a|x86_64)\.apk$/)[1], url: a.browser_download_url, sizeMb: (a.size / 1048576).toFixed(1) }));
    release = {
      builds,
      tag: r.tag_name,
      name: r.name || r.tag_name,
      date: (r.published_at || '').slice(0, 10),
      apkName: apk.name,
      apkUrl: apk.browser_download_url,
      sizeMb: (apk.size / 1048576).toFixed(1),
      shaUrl: sha ? sha.browser_download_url : '',
      prerelease: r.prerelease,
      url: r.html_url,
      live: true,
    };
    renderRelease();
    renderBadge();
  } catch {
    /* keep the fallback */
  }
}
function renderRelease() {
  const d = t();
  const r = release;
  $('#release').innerHTML = `
    <div class="rel-head">
      <img src="${import.meta.env.BASE_URL}logo.svg" alt="" width="56" height="56" />
      <div>
        <div class="rel-tags">
          <span class="tag ${r.live ? 'tag-live' : ''}">${r.live ? '● ' : ''}${esc(r.live ? d.dlLive : d.dlCached)}</span>
          <span class="tag ${r.prerelease ? '' : 'tag-stable'}">${esc(r.prerelease ? d.dlPre : d.dlStable)}</span>
        </div>
        <h3>${esc(r.name)}</h3>
      </div>
    </div>
    <dl class="rel-meta">
      <div><dt class="muted small">${esc(d.dlFile)}</dt><dd class="mono small" dir="ltr">${esc(r.apkName)}</dd></div>
      <div><dt class="muted small">${esc(d.dlSize)}</dt><dd class="mono small" dir="ltr">${esc(r.sizeMb)} MB</dd></div>
      <div><dt class="muted small">${esc(d.dlDate)}</dt><dd class="mono small" dir="ltr">${esc(r.date)}</dd></div>
    </dl>
    <div class="cta-row">
      <a class="btn btn-primary" href="${esc(r.apkUrl)}" rel="noopener">${esc(d.dlApk)}</a>
      ${r.shaUrl ? `<a class="btn btn-ghost" href="${esc(r.shaUrl)}" target="_blank" rel="noopener">${esc(d.dlSha)}</a>` : ''}
      <a class="btn btn-ghost" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(d.dlNotes)}</a>
      <a class="btn btn-link" href="${RELEASES}" target="_blank" rel="noopener">${esc(d.dlAll)} →</a>
    </div>
    ${r.builds?.length ? `<p class="muted small" style="margin-top:18px">${esc(d.dlBuilds)}</p>
    <div class="cta-row" style="margin-top:10px">${r.builds.map((b) => `<a class="btn btn-ghost btn-sm" href="${esc(b.url)}" rel="noopener" dir="ltr">${esc(b.abi)} · ${esc(b.sizeMb)} MB</a>`).join('')}</div>` : ''}
    ${codeBlock(`sha256sum -c ${r.apkName}.sha256`)}`;
}

function renderAll() {
  applyStatic();
  buildStage();
  renderStack();
  renderFeatures();
  renderStorage();
  renderInstall();
  renderRelease();
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const tab = e.target.closest('.svc-tab');
  if (tab) { toggleSvc(tab.dataset.id); return; }
  const itab = e.target.closest('.tab');
  if (itab) { activeTab = +itab.dataset.i; renderInstall(); return; }
  const cp = e.target.closest('.copy');
  if (cp) {
    navigator.clipboard?.writeText(cp.dataset.copy).then(() => {
      cp.textContent = t().copied;
      cp.classList.add('ok');
      setTimeout(() => { cp.textContent = t().copy; cp.classList.remove('ok'); }, 1600);
    });
    return;
  }
  const link = e.target.closest('a[href^="#"]');
  if (link && link.getAttribute('href').length > 1) {
    e.preventDefault();
    closeMenu();
    scrollToTarget(link.getAttribute('href'));
  }
});
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  store.set('jellyarr-lang', lang);
  renderAll();
  refreshStage();
});
const burger = $('#burger');
function closeMenu() { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  burger.setAttribute('aria-expanded', String(open));
});
window.addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', window.scrollY > 12), { passive: true });

$('#svcTabs').addEventListener('keydown', (e) => {
  if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const focused = document.activeElement?.closest?.('.svc-tab')?.dataset.id || SERVICES[0].id;
  const i = SERVICES.findIndex((s) => s.id === focused);
  const dir = e.key === 'ArrowDown' ? 1 : -1;
  $(`.svc-tab[data-id="${SERVICES[(i + dir + SERVICES.length) % SERVICES.length].id}"]`).focus();
});

renderAll();
renderPhone();
startScroll();
startStage();
watchReveals();
fitText($('#wordmark'));
loadRelease();
