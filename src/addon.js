// Jellyarr addon configure page. Builds <addon address>/c/<settings>/manifest.json, where <settings> is the
// chosen options as base64url JSON (read by the app's addon). Everything happens in this page: the address and the
// settings arrive in the #fragment (never sent to a server) and are never uploaded anywhere.

const T = {
  ar: {
    title: 'إعداد إضافة Jellyarr',
    lead: 'اختر الإعدادات ثم ثبّت. تُحفظ الإعدادات داخل رابط الإضافة نفسه كما في إضافات Stremio الأخرى، فلكل رابط إعداداته. الإضافة تعمل من هاتفك، لذا يجب أن يصل العنوان إليه (العنوان العام عبر النفق، أو عنوان الشبكة المنزلية).',
    gAddr: 'عنوان الإضافة', base: 'عنوان الإضافة من التطبيق', baseHint: 'من التطبيق: الإعدادات › Stremio › رابط الإضافة (العام). يُقبل الرابط كاملاً مع manifest.json.',
    gContent: 'المحتوى', catalogs: 'قوائم Jellyfin والقوائم الإضافية', torrents: 'تورنت من Prowlarr (عبر TorrServer)', max_torrents: 'أقصى عدد نتائج تورنت', stream_links: 'روابط التشغيل',
    sl_both: 'الاثنان: منزلي أولاً ثم عام', sl_lan: 'الشبكة المنزلية فقط', sl_public: 'العام فقط', cat_addons: 'إضافات قوائم إضافية (رابط في كل سطر)',
    gSubs: 'الترجمة', subtitles: 'الترجمة', sub_langs: 'لغات الترجمة (رموز ثلاثية: ara,eng,fre)', sub_max: 'عدد الترجمات لكل لغة', sub_verify: 'فحص أفضل N لكل لغة', sub_budget: 'مهلة الفحص (ثوانٍ)', sub_min_acc: 'إخفاء ما تطابقه أقل من (%)',
    sub_sync: 'المزامنة التلقائية', ss_auto: 'تطبيق', ss_check: 'فحص فقط', ss_off: 'إيقاف', sub_hi: 'ترجمة ضعاف السمع', hi_any: 'سماح', hi_exclude: 'إخفاء', hi_prefer: 'تفضيل',
    sub_titles: 'التفاصيل في عنوان الترجمة', sub_osv3: 'OpenSubtitles V3 (مجاني بلا مفتاح)', sub_verify_oscom: 'فحص نتائج OpenSubtitles.com', sub_addons: 'إضافات ترجمة إضافية (رابط في كل سطر)',
    gKeys: 'مفاتيح خدمات الترجمة', subdl_key: 'مفتاح SubDL', wyzie_key: 'مفتاح Wyzie', subsource_key: 'مفتاح SubSource', oscom_key: 'مفتاح OpenSubtitles.com',
    outTitle: 'رابط الإضافة', install: 'تثبيت في Stremio', web: 'تثبيت عبر Stremio Web', copy: 'نسخ الرابط', copied: 'تم النسخ',
    secret: 'الرابط يحتوي مفتاح الإضافة ومفاتيح الخدمات: من يملكه يستطيع مشاهدة مكتبتك، فاحتفظ به لنفسك.',
    needBase: 'أدخل عنوان الإضافة من التطبيق أولاً.', badBase: 'العنوان غير صالح. انسخه من التطبيق كما هو.',
    httpWarn: 'هذا عنوان الشبكة المنزلية (http): يعمل في المنزل فقط، وزر التثبيت المباشر في Stremio يحتاج https. انسخ الرابط والصقه في Stremio › الإضافات، أو استخدم العنوان العام.',
  },
  en: {
    title: 'Configure the Jellyarr addon',
    lead: 'Pick the settings, then install. The settings travel inside the addon URL, like other Stremio addons, so each URL keeps its own. The addon runs on your phone, so the address must reach it (the public address through the tunnel, or the home-network one).',
    gAddr: 'Addon address', base: 'Addon address from the app', baseHint: 'In the app: Settings › Stremio › Addon URL (Public). The full URL with manifest.json is fine.',
    gContent: 'Content', catalogs: 'Jellyfin and extra catalogs', torrents: 'Prowlarr torrents (through TorrServer)', max_torrents: 'Most torrent results', stream_links: 'Stream links',
    sl_both: 'Both: home first, then public', sl_lan: 'Home network only', sl_public: 'Public only', cat_addons: 'Extra catalog addons (one URL per line)',
    gSubs: 'Subtitles', subtitles: 'Subtitles', sub_langs: 'Subtitle languages (3-letter codes: ara,eng,fre)', sub_max: 'Subtitles per language', sub_verify: 'Check the best N per language', sub_budget: 'Checking time limit (seconds)', sub_min_acc: 'Hide checked subtitles below (%)',
    sub_sync: 'Auto sync', ss_auto: 'Apply', ss_check: 'Check only', ss_off: 'Off', sub_hi: 'Hearing-impaired', hi_any: 'Allow', hi_exclude: 'Hide', hi_prefer: 'Prefer',
    sub_titles: 'Details in the subtitle title', sub_osv3: 'OpenSubtitles V3 (free, no key)', sub_verify_oscom: 'Check OpenSubtitles.com results', sub_addons: 'Extra subtitle addons (one URL per line)',
    gKeys: 'Subtitle service keys', subdl_key: 'SubDL key', wyzie_key: 'Wyzie key', subsource_key: 'SubSource key', oscom_key: 'OpenSubtitles.com key',
    outTitle: 'Addon URL', install: 'Install in Stremio', web: 'Install with Stremio Web', copy: 'Copy URL', copied: 'Copied',
    secret: 'The URL holds the addon key and your service keys: anyone who has it can watch your library, so keep it private.',
    needBase: 'Enter the addon address from the app first.', badBase: 'This address is not valid. Copy it from the app as it is.',
    httpWarn: 'This is the home-network address (http): it works at home only, and Stremio\'s direct install needs https. Copy the URL and paste it in Stremio › Addons, or use the public address.',
  },
};

// Same names and defaults as the app (StremioBridge).
const FIELDS = [
  { g: 'gAddr', k: 'base', type: 'text', hint: 'baseHint', ltr: true },
  { g: 'gContent', k: 'catalogs', type: 'bool', def: true },
  { g: 'gContent', k: 'torrents', type: 'bool', def: true },
  { g: 'gContent', k: 'max_torrents', type: 'int', def: 15, min: 1, max: 50 },
  { g: 'gContent', k: 'stream_links', type: 'select', def: 'both', opts: [['both', 'sl_both'], ['lan', 'sl_lan'], ['public', 'sl_public']] },
  { g: 'gContent', k: 'cat_addons', type: 'area', def: '' },
  { g: 'gSubs', k: 'subtitles', type: 'bool', def: true },
  { g: 'gSubs', k: 'sub_langs', type: 'text', def: 'ara,eng', ltr: true },
  { g: 'gSubs', k: 'sub_max', type: 'int', def: 12, min: 1, max: 40 },
  { g: 'gSubs', k: 'sub_verify', type: 'int', def: 6, min: 0, max: 12 },
  { g: 'gSubs', k: 'sub_budget', type: 'int', def: 12, min: 3, max: 40 },
  { g: 'gSubs', k: 'sub_min_acc', type: 'int', def: 0, min: 0, max: 90 },
  { g: 'gSubs', k: 'sub_sync', type: 'select', def: 'auto', opts: [['auto', 'ss_auto'], ['check', 'ss_check'], ['off', 'ss_off']] },
  { g: 'gSubs', k: 'sub_hi', type: 'select', def: 'any', opts: [['any', 'hi_any'], ['exclude', 'hi_exclude'], ['prefer', 'hi_prefer']] },
  { g: 'gSubs', k: 'sub_titles', type: 'bool', def: true },
  { g: 'gSubs', k: 'sub_osv3', type: 'bool', def: true },
  { g: 'gSubs', k: 'sub_verify_oscom', type: 'bool', def: false },
  { g: 'gSubs', k: 'sub_addons', type: 'area', def: '' },
  { g: 'gKeys', k: 'subdl_key', type: 'secret', def: '' },
  { g: 'gKeys', k: 'wyzie_key', type: 'secret', def: '' },
  { g: 'gKeys', k: 'subsource_key', type: 'secret', def: '' },
  { g: 'gKeys', k: 'oscom_key', type: 'secret', def: '' },
];

const $ = (s) => document.querySelector(s);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
let lang = store.get('jellyarr-lang') || ((navigator.language || '').startsWith('ar') ? 'ar' : 'en');
const t = () => T[lang];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const b64urlEncode = (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlDecode = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
};

// Values from the #fragment (base=...&cfg=...) the app or the addon's Configure button opens this page with.
const state = {};
FIELDS.forEach((f) => { if (f.k !== 'base') state[f.k] = f.def; });
state.base = '';
(function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.get('base')) state.base = p.get('base');
  if (p.get('cfg')) {
    try {
      const o = JSON.parse(b64urlDecode(p.get('cfg')));
      FIELDS.forEach((f) => { if (f.k in o) state[f.k] = o[f.k]; });
    } catch { /* ignore a broken cfg */ }
  }
  // Keep secrets out of the address bar once read.
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
})();

/** "https://host/KEY" from whatever the user pasted (full manifest URL, configured URL, stremio:// ...). */
function normBase(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  u = u.replace(/^stremio:\/\//i, 'https://');
  u = u.replace(/\/manifest\.json$/i, '').replace(/\/+$/, '');
  u = u.replace(/\/c\/[A-Za-z0-9_-]+$/, '');
  if (!/^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?\/[A-Za-z0-9._~/-]+$/i.test(u)) return null;
  return u;
}

function renderForm() {
  const d = t();
  const groups = [...new Set(FIELDS.map((f) => f.g))];
  $('#form').innerHTML = groups.map((g) => `<fieldset class="card"><legend>${esc(d[g])}</legend>${FIELDS.filter((f) => f.g === g).map((f) => fieldHtml(f, d)).join('')}</fieldset>`).join('');
  $('#form').querySelectorAll('[data-k]').forEach((el) => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const f = FIELDS.find((x) => x.k === el.dataset.k);
    state[f.k] = f.type === 'bool' ? el.checked : f.type === 'int' ? el.value : el.value;
    update();
  }));
}

function fieldHtml(f, d) {
  const v = state[f.k];
  const id = `f-${f.k}`;
  const hint = f.hint ? `<small>${esc(d[f.hint])}</small>` : '';
  const dir = f.ltr || f.type === 'secret' || f.type === 'area' ? ' dir="ltr"' : '';
  if (f.type === 'bool') {
    return `<label class="row sw" for="${id}"><span>${esc(d[f.k])}</span><input id="${id}" type="checkbox" data-k="${f.k}"${v ? ' checked' : ''} /><i></i></label>`;
  }
  if (f.type === 'select') {
    return `<label class="field" for="${id}"><span>${esc(d[f.k])}</span><select id="${id}" data-k="${f.k}">${f.opts.map(([val, lk]) => `<option value="${val}"${val === v ? ' selected' : ''}>${esc(d[lk])}</option>`).join('')}</select></label>`;
  }
  if (f.type === 'area') {
    return `<label class="field" for="${id}"><span>${esc(d[f.k])}</span><textarea id="${id}" rows="3" data-k="${f.k}"${dir}>${esc(v || '')}</textarea></label>`;
  }
  const type = f.type === 'int' ? 'number' : f.type === 'secret' ? 'password' : 'text';
  const lim = f.type === 'int' ? ` min="${f.min}" max="${f.max}" inputmode="numeric"` : '';
  const ph = f.k === 'base' ? ' placeholder="https://stremio.example.com/…/manifest.json"' : '';
  return `<label class="field" for="${id}"><span>${esc(d[f.k])}</span><input id="${id}" type="${type}" data-k="${f.k}" value="${esc(v ?? '')}"${lim}${dir}${ph} spellcheck="false" />${hint}</label>`;
}

function settingsJson() {
  const o = {};
  FIELDS.forEach((f) => {
    if (f.k === 'base') return;
    let v = state[f.k];
    if (f.type === 'int') {
      v = parseInt(v, 10);
      if (Number.isNaN(v)) v = f.def;
      v = Math.max(f.min, Math.min(f.max, v));
    } else if (f.type === 'bool') v = !!v;
    else v = String(v ?? '').trim();
    o[f.k] = v;
  });
  return JSON.stringify(o);
}

function update() {
  const d = t();
  const base = normBase(state.base);
  const out = $('#out');
  const warn = $('#warn');
  if (!base) {
    $('#url').textContent = base === null ? d.badBase : d.needBase;
    out.classList.add('off');
    warn.textContent = '';
    return;
  }
  out.classList.remove('off');
  const url = `${base}/c/${b64urlEncode(settingsJson())}/manifest.json`;
  $('#url').textContent = url;
  const https = url.startsWith('https://');
  $('#install').href = https ? url.replace(/^https:\/\//, 'stremio://') : '#';
  $('#install').classList.toggle('disabled', !https);
  $('#web').href = `https://web.stremio.com/#/addons?addon=${encodeURIComponent(url)}`;
  warn.textContent = https ? '' : d.httpWarn;
  $('#copy').onclick = () => navigator.clipboard?.writeText(url).then(() => {
    $('#copy').textContent = d.copied;
    setTimeout(() => { $('#copy').textContent = t().copy; }, 1500);
  });
}

function renderAll() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'ع';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t()[el.dataset.t]; });
  renderForm();
  update();
}

$('#langBtn').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  store.set('jellyarr-lang', lang);
  renderAll();
});
$('#install').addEventListener('click', (e) => { if ($('#install').classList.contains('disabled')) e.preventDefault(); });

renderAll();

// Drop the one-time cache-busting parameter the 404 page may have added.
if (new URLSearchParams(location.search).has('_r')) history.replaceState(null, '', location.pathname);
