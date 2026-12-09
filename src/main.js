import { T, SERVICES, LINKS, FALLBACK_RELEASE, API_RELEASES, RELEASES } from './i18n.js';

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

/** The service's own logo, the same image the app shows. */
function logo(s, extra = '') {
  return `<span class="glyph logo${extra}" style="--c:${s.color}"><img src="icons/${s.id}.png" alt="" width="64" height="64" loading="lazy" decoding="async" /></span>`;
}
let activeTab = 0;
let release = { ...FALLBACK_RELEASE, live: false };
let syncState = { running: false, step: -1, done: false };

const t = () => T[lang];
const get = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), t());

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
  $('#langBtn').textContent = d.switchTo;
  $('#heroPills').innerHTML = d.heroPills.map((p) => `<li><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11-1.4-1.4z"/></svg>${esc(p)}</li>`).join('');
  $('#stats').innerHTML = d.stats.map(([v, l]) => `<div class="stat reveal"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
}

/* ---------- phone preview ---------- */
function renderPhone() {
  $('#phoneGlyphs').innerHTML = SERVICES.map((s) => logo(s)).join('');
  const glyphs = [...document.querySelectorAll('#phoneGlyphs .glyph')];
  let n = 0;
  const light = () => {
    if (n < glyphs.length) {
      glyphs[n].classList.add('on');
      n++;
      $('#svcCount').textContent = n;
      setTimeout(light, reduceMotion ? 0 : 450);
    }
  };
  setTimeout(light, reduceMotion ? 0 : 700);
  const start = Date.now();
  const fmt = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);
  const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');
  setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    $('#uptime').textContent = fmt(s);
    $('#wClock').textContent = clock(s + 23);
  }, 1000);
}

/* ---------- stack explorer (accordion: the details open in place) ---------- */
function panelHtml(s, info, d) {
  return `<div class="svc-panel">
    <p class="panel-about">${esc(info.about)}</p>
    <div class="addr mono" dir="ltr"><span class="muted">${esc(d.stackLan)}</span><code>http://192.168.1.20:<b>${s.port}</b></code></div>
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
    return `<div class="svc-item${open ? ' open' : ''}" style="--c:${s.color}">
      <button type="button" class="svc-tab${open ? ' active' : ''}" data-id="${s.id}" aria-expanded="${open}" aria-controls="svc-${s.id}">
        ${logo(s, ' on')}
        <span class="svc-tab-txt"><b>${s.name}</b><small>${esc(d.svc[s.id].role)}</small></span>
        <span class="port mono">:${s.port}</span>
        <span class="chev" aria-hidden="true"></span>
      </button>
      <div class="svc-body" id="svc-${s.id}" role="region"><div class="svc-body-in">${panelHtml(s, d.svc[s.id], d)}</div></div>
    </div>`;
  }).join('');
}
/** Opens one service (closing the others) without rebuilding, so the height animates. */
function toggleSvc(id) {
  activeSvc = activeSvc === id ? null : id;
  document.querySelectorAll('#svcTabs .svc-item').forEach((it) => {
    const tab = it.querySelector('.svc-tab');
    const open = tab.dataset.id === activeSvc;
    it.classList.toggle('open', open);
    tab.classList.toggle('active', open);
    tab.setAttribute('aria-expanded', String(open));
  });
}

/* ---------- FULL SYNC diagram ---------- */
// Services each sync step works on: lit in the diagram while that step's sentence is shown.
const STEP_NODES = [
  ['jellyfin', 'sonarr', 'radarr', 'transmission'],
  ['jellyfin', 'sonarr', 'radarr', 'prowlarr', 'transmission'],
  ['sonarr', 'radarr', 'transmission'],
  ['prowlarr', 'sonarr', 'radarr'],
  ['sonarr', 'radarr'],
  ['jellyfin', 'sonarr', 'radarr'],
];
const POS = { jellyfin: [50, 8], sonarr: [12, 38], radarr: [88, 38], prowlarr: [50, 92], transmission: [50, 62] };
function buildDiagram() {
  const dia = $('#diagram');
  dia.querySelectorAll('.node').forEach((n) => n.remove());
  SERVICES.forEach((s) => {
    const el = document.createElement('div');
    el.className = 'node';
    el.dataset.id = s.id;
    el.style.cssText = `--c:${s.color};left:${POS[s.id][0]}%;top:${POS[s.id][1]}%`;
    el.innerHTML = `${logo(s, ' on')}<span class="mono small">:${s.port}</span>`;
    dia.appendChild(el);
  });
  // hub sits between nodes; it's positioned via CSS
  drawLinks();
}
function drawLinks() {
  const svg = $('#links');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = LINKS.map(([a, b, step], i) => {
    const [x1, y1] = POS[a];
    const [x2, y2] = POS[b];
    const lit = syncState.step >= step || syncState.done;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ln${lit ? ' lit' : ''}" style="--d:${i * 0.15}s" vector-effect="non-scaling-stroke"/>`;
  }).join('');
}
function renderSync() {
  const d = t();
  $('#syncSteps').innerHTML = d.syncSteps
    .map((s, i) => {
      const st = syncState.done || i < syncState.step ? 'done' : i === syncState.step ? 'run' : '';
      return `<li class="${st}"><span class="tick" aria-hidden="true"></span><span>${esc(s)}</span></li>`;
    })
    .join('');
  const total = d.syncSteps.length;
  const pct = syncState.done ? 100 : Math.max(0, (syncState.step / total) * 100);
  $('#syncBar').style.width = `${pct}%`;
  $('#syncBtnLabel').textContent = syncState.done ? d.syncAgain : d.syncBtn;
  $('#syncBtn').disabled = syncState.running;
  $('#syncStatus').textContent = syncState.done ? `✓ ${d.syncDone}` : syncState.running ? `${syncState.step + 1}/${total}` : '';
  const cur = syncState.running ? STEP_NODES[syncState.step] || [] : [];
  document.querySelectorAll('#diagram .node').forEach((n) => {
    n.classList.toggle('live', syncState.done || syncState.step >= 1);
    n.classList.toggle('focus', cur.includes(n.dataset.id));
  });
  // The current sentence is also shown inside the diagram, so the animation and its explanation are on screen together.
  const cap = $('#diaCap');
  const text = syncState.done ? `✓ ${d.syncDone}` : syncState.running ? d.syncSteps[syncState.step] || '' : '';
  if (cap.dataset.text !== text) {
    cap.dataset.text = text;
    cap.innerHTML = text ? `<span class="mono">${syncState.done ? '' : `${syncState.step + 1}/${total}`}</span><b>${esc(text)}</b>` : '';
    cap.classList.toggle('show', !!text);
    cap.classList.remove('pop');
    void cap.offsetWidth;
    cap.classList.add('pop');
  }
  drawLinks();
}
function runSync() {
  if (syncState.running) return;
  syncState = { running: true, step: 0, done: false };
  renderSync();
  const total = t().syncSteps.length;
  const tick = () => {
    syncState.step++;
    if (syncState.step >= total) {
      syncState = { running: false, step: total, done: true };
    }
    renderSync();
    if (syncState.running) setTimeout(tick, reduceMotion ? 120 : 850);
  };
  setTimeout(tick, reduceMotion ? 120 : 850);
}

/* ---------- features ---------- */
const FEAT_ICONS = [
  'M12 2a5 5 0 0 1 5 5v2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v2h6V7a3 3 0 0 0-3-3Zm0 9a2 2 0 0 0-1 3.7V18h2v-1.3A2 2 0 0 0 12 13Z',
  'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  'M3 17h8v2H3zm0-6h4v2H3zm0-6h12v2H3zm12 6h6v2h-6zm-4 6h10v2H11zM13 3h2v6h-2zM9 9h2v6H9zm8 6h2v6h-2z',
  'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v8h12V4zm2 11a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  'M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm6 6h6v2H9z',
  'M13 2 4 14h6l-1 8 9-12h-6z',
  'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-1.8-4.3L14 10h6V4l-2.4 2.4A8 8 0 0 0 12 4Zm-1 4h2v5h-4v-2h2z',
  'M12 2C7 2 3 3.8 3 6v12c0 2.2 4 4 9 4s9-1.8 9-4V6c0-2.2-4-4-9-4Zm0 2c4.4 0 7 1.5 7 2s-2.6 2-7 2-7-1.5-7-2 2.6-2 7-2Zm-7 5c1.7 1 4.2 1.5 7 1.5s5.3-.5 7-1.5v3c0 .5-2.6 2-7 2s-7-1.5-7-2zm0 6c1.7 1 4.2 1.5 7 1.5s5.3-.5 7-1.5v3c0 .5-2.6 2-7 2s-7-1.5-7-2z',
  'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-3a15 15 0 0 0-1.3-3.9A8 8 0 0 1 18.9 8ZM12 4c.8 1.1 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.9 1.9-4ZM4.3 14a8 8 0 0 1 0-4h3.4a16 16 0 0 0 0 4zm.8 2h3a15 15 0 0 0 1.3 3.9A8 8 0 0 1 5.1 16Zm3-8h-3a8 8 0 0 1 4.3-3.9C8.8 5.3 8.4 6.6 8.1 8ZM12 20c-.8-1.1-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.9-1.9 4Zm2.3-6H9.7a14 14 0 0 1 0-4h4.6a14 14 0 0 1 0 4Zm.3 5.9c.6-1.2 1-2.5 1.3-3.9h3a8 8 0 0 1-4.3 3.9ZM16.3 14a16 16 0 0 0 0-4h3.4a8 8 0 0 1 0 4z',
  'M4 4h7v5H4zm9 0h7v9h-7zM4 11h7v9H4zm9 4h7v5h-7z',
  // discover
  'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm4.5 3.5-6 3-3 6 6-3zM12 11a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  // stremio / nuvio addon (play)
  'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 5v8l6-4z',
  // trakt live sync
  'M12 4a8 8 0 0 1 7.4 5H17v2h6V5h-2v2.3A10 10 0 0 0 2.1 11h2A8 8 0 0 1 12 4Zm7.9 9A8 8 0 0 1 4.6 15H7v-2H1v6h2v-2.3A10 10 0 0 0 21.9 13Z',
  // trakt lists
  'M3 5h2v2H3zm4 0h14v2H7zM3 11h2v2H3zm4 0h14v2H7zm-4 6h2v2H3zm4 0h8v2H7zm10-1 2 2 3-3 1.4 1.4L19 20.8 15.6 17.4z',
  // optional services
  'M7 7h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 7Zm10 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  // auto import & recovery
  'M11 3h2v9l3-3 1.4 1.4L12 15.8 6.6 10.4 8 9l3 3zM4 17h16v4H4z',
];
function renderFeatures() {
  const feats = t().feats;
  // the first two and, when the last row would be half empty, the last two cards are double width
  const wideLast = (feats.length - 2) % 4 === 2;
  $('#bento').innerHTML = feats
    .map(([title, body], i) => `<article class="feat card reveal${i < 2 || (wideLast && i >= feats.length - 2) ? ' wide' : ''}">
      <span class="feat-ic"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${FEAT_ICONS[i]}"/></svg></span>
      <span class="feat-n mono">${String(i + 1).padStart(2, '0')}</span>
      <h3>${esc(title)}</h3><p>${esc(body)}</p></article>`)
    .join('');
  $('#wList').innerHTML = SERVICES.map((s, i) => `<span>● ${s.name}:${s.port} <span class="dim">(${i === 0 ? 'up' : `0m ${String(8 + i * 4).padStart(2, '0')}s`})</span></span>`).join('');
  $('#wTiles').innerHTML = SERVICES.map((s) => `<span class="w-tile" style="--c:${s.color}"><i></i><img src="icons/${s.id}.png" alt="${s.name}" width="40" height="40" loading="lazy" /></span>`).join('');
}

/* ---------- storage ---------- */
function renderStorage() {
  const d = t();
  const icons = { Movies: '🎬', TV: '📺', Downloads: '⬇', Backups: '🗄' };
  $('#tree').innerHTML = Object.entries(d.storageNodes)
    .map(([k, v], i, a) => `<li><span class="mono branch">${i === a.length - 1 ? '└──' : '├──'}</span><span class="folder mono"><span aria-hidden="true">${icons[k]}</span> ${k}/</span><span class="muted tree-desc" dir="${d.dir}">${esc(v)}</span></li>`)
    .join('');
  const driveIc = [
    'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v14h12V4z',
    'M8 2h8l4 4v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zm1 3v4h2V5zm4 0v4h2V5z',
    'M9 2h6v6h2v10a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4V8h2zm2 2v4h2V4z',
  ];
  $('#drives').innerHTML = d.drives
    .map(([a, b], i) => `<div class="drive card"><span class="drive-ic"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${driveIc[i]}"/></svg></span><div><b>${esc(a)}</b><small class="muted">${esc(b)}</small></div>${i ? '<span class="drive-arrow" aria-hidden="true">⇄</span>' : '<span class="drive-arrow ok-t" aria-hidden="true">●</span>'}</div>`)
    .join('');
}

/* ---------- install ---------- */
function codeBlock(cmd) {
  return `<div class="code" dir="ltr"><pre><code>${esc(cmd)}</code></pre><button class="copy" type="button" data-copy="${esc(cmd)}">${esc(t().copy)}</button></div>`;
}
function renderInstall() {
  const d = t();
  $('#tabs').innerHTML = d.tabs.map((x, i) => `<button type="button" role="tab" class="tab${i === activeTab ? ' active' : ''}" aria-selected="${i === activeTab}" data-i="${i}">${esc(x)}</button>`).join('');
  let html = '';
  if (activeTab === 0) {
    html = `<ol class="timeline">${d.fresh.map(([a, b]) => `<li><b>${esc(a)}</b><p class="muted">${esc(b)}</p></li>`).join('')}</ol>`;
  } else {
    html = `${codeBlock('git clone https://github.com/MedRAM-RAM/Jellyarr.git\ncd Jellyarr')}${codeBlock('./gradlew testDebugUnitTest   # unit tests\n./gradlew assembleDebug       # debug APK (arm64-v8a)')}<p class="muted mono small">${esc(d.buildReq)}</p>`;
  }
  $('#tabBody').innerHTML = html;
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
      .filter((a) => a.name.endsWith('.apk') && /-(arm64-v8a|armeabi-v7a|x86_64)\.apk$/.test(a.name))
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
  } catch {
    /* keep fallback */
  }
}
function renderRelease() {
  const d = t();
  const r = release;
  $('#heroMeta').textContent = `${r.tag} · arm64-v8a · armeabi-v7a · x86_64 · GPLv3`;
  $('#release').innerHTML = `
    <div class="rel-head">
      <img src="${import.meta.env.BASE_URL}logo.svg" alt="" width="56" height="56" />
      <div>
        <div class="rel-tags">
          <span class="tag ${r.live ? 'tag-live' : ''}">${r.live ? '● ' : ''}${esc(r.live ? d.dlLive : d.dlCached)}</span>
          <span class="tag ${r.prerelease ? 'tag-pre' : 'tag-stable'}">${esc(r.prerelease ? d.dlPre : d.dlStable)}</span>
        </div>
        <h3>${esc(r.name)}</h3>
      </div>
    </div>
    <dl class="rel-meta">
      <div><dt class="muted small">${esc(d.dlFile)}</dt><dd class="mono" dir="ltr">${esc(r.apkName)}</dd></div>
      <div><dt class="muted small">${esc(d.dlSize)}</dt><dd class="mono" dir="ltr">${esc(r.sizeMb)} MB</dd></div>
      <div><dt class="muted small">${esc(d.dlDate)}</dt><dd class="mono" dir="ltr">${esc(r.date)}</dd></div>
    </dl>
    <div class="cta-row">
      <a class="btn btn-primary" href="${esc(r.apkUrl)}" rel="noopener">${esc(d.dlApk)}</a>
      ${r.shaUrl ? `<a class="btn btn-ghost" href="${esc(r.shaUrl)}" target="_blank" rel="noopener">${esc(d.dlSha)}</a>` : ''}
      <a class="btn btn-ghost" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(d.dlNotes)}</a>
      <a class="btn btn-link" href="${RELEASES}" target="_blank" rel="noopener">${esc(d.dlAll)} →</a>
    </div>
    ${r.builds?.length ? `<p class="muted small" style="margin-top:14px">${esc(d.dlBuilds)}</p>
    <div class="cta-row">${r.builds.map((b) => `<a class="btn btn-ghost" href="${esc(b.url)}" rel="noopener" dir="ltr">${esc(b.abi)} · ${esc(b.sizeMb)} MB</a>`).join('')}</div>` : ''}
    ${codeBlock(`sha256sum -c ${r.apkName}.sha256`)}`;
}

/* ---------- reveal on scroll ---------- */
let io;
function observeReveals() {
  if (reduceMotion || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
    return;
  }
  io ||= new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));
}

function renderAll() {
  applyStatic();
  renderStack();
  renderSync();
  renderFeatures();
  renderStorage();
  renderInstall();
  renderRelease();
  observeReveals();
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
  if (e.target.closest('#navLinks a')) closeMenu();
});
$('#syncBtn').addEventListener('click', runSync);
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  store.set('jellyarr-lang', lang);
  renderAll();
});
const burger = $('#burger');
function closeMenu() { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  burger.setAttribute('aria-expanded', String(open));
});
window.addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', window.scrollY > 12), { passive: true });

// keyboard nav for service tabs
$('#svcTabs').addEventListener('keydown', (e) => {
  if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const focused = document.activeElement?.closest?.('.svc-tab')?.dataset.id || activeSvc || SERVICES[0].id;
  const i = SERVICES.findIndex((s) => s.id === focused);
  const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
  $(`.svc-tab[data-id="${SERVICES[(i + dir + SERVICES.length) % SERVICES.length].id}"]`).focus();
});

buildDiagram();
renderAll();
renderPhone();
loadRelease();

// auto-run the sync demo once when it scrolls into view
if ('IntersectionObserver' in window) {
  const so = new IntersectionObserver((en) => {
    if (en[0].isIntersecting) { so.disconnect(); setTimeout(runSync, 400); }
  }, { threshold: 0.4 });
  so.observe($('#diagram'));
}
