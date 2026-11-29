/* =========================================================
   ELEMENTS
   ========================================================= */
const historyEl      = document.getElementById('chatHistory');
const form           = document.getElementById('composer');
const input          = document.getElementById('prompt');
const attachmentIcon = document.getElementById('attachmentIcon');
const fileInput      = document.getElementById('fileInput');
const attachmentsEl  = document.getElementById('attachments');
const sidebar        = document.getElementById('sidebar');
const menuBtn        = document.getElementById('menuBtn');

const output         = document.getElementById('output');
const viewToggle     = document.getElementById('viewToggle');
const viewOpts       = viewToggle.querySelectorAll('.view-toggle__opt');

const photoImg       = document.getElementById('photoImg');
const comicSheet     = document.getElementById('comicSheet');
const comicLayouts   = document.getElementById('comicLayouts');
const gutterRange    = document.getElementById('gutterRange');
const shuffleBtn     = document.getElementById('shuffleBtn');
const downloadBtn    = document.getElementById('downloadBtn');
const panelFileInput = document.getElementById('panelFileInput');

const attachmentMenu        = document.getElementById('attachmentMenu');
const attachmentPicker      = document.getElementById('attachmentPicker');

const newDesignBtn   = document.getElementById('newDesignBtn');
const templatesToggle= document.getElementById('templatesToggle');
const templatesSub   = document.getElementById('templatesSub');
const historyNavBtn  = document.getElementById('historyNavBtn');
const historyModal   = document.getElementById('historyModal');
const historyList    = document.getElementById('historyList');
const historyCount   = document.getElementById('historyCount');

const openImageSearchBtn = document.getElementById('openImageSearch');
const imageSearchModal   = document.getElementById('imageSearchModal');
const imageSearchInput   = document.getElementById('imageSearchInput');
const imageSearchBtn     = document.getElementById('imageSearchBtn');
const imageResults       = document.getElementById('imageResults');
const sourceTabs         = document.querySelectorAll('.source-tab');

/* =========================================================
   LAYOUTS
   ========================================================= */
const LAYOUTS = {
  classic: { label:'Classic 2×2', cols:2, rows:2, panels:[
    {col:1,row:1,colSpan:1,rowSpan:1},{col:2,row:1,colSpan:1,rowSpan:1},
    {col:1,row:2,colSpan:1,rowSpan:1},{col:2,row:2,colSpan:1,rowSpan:1}
  ]},
  wideTop: { label:'Wide top + 2', cols:2, rows:2, panels:[
    {col:1,row:1,colSpan:2,rowSpan:1},
    {col:1,row:2,colSpan:1,rowSpan:1},{col:2,row:2,colSpan:1,rowSpan:1}
  ]},
  wideBottom: { label:'2 + wide bottom', cols:2, rows:2, panels:[
    {col:1,row:1,colSpan:1,rowSpan:1},{col:2,row:1,colSpan:1,rowSpan:1},
    {col:1,row:2,colSpan:2,rowSpan:1}
  ]},
  heroLeft: { label:'Hero left + 2', cols:2, rows:2, panels:[
    {col:1,row:1,colSpan:1,rowSpan:2},
    {col:2,row:1,colSpan:1,rowSpan:1},{col:2,row:2,colSpan:1,rowSpan:1}
  ]},
  heroTop: { label:'Hero top + 3', cols:3, rows:2, panels:[
    {col:1,row:1,colSpan:3,rowSpan:1},
    {col:1,row:2,colSpan:1,rowSpan:1},{col:2,row:2,colSpan:1,rowSpan:1},{col:3,row:2,colSpan:1,rowSpan:1}
  ]},
  strip3: { label:'3 strips', cols:1, rows:3, panels:[
    {col:1,row:1,colSpan:1,rowSpan:1},{col:1,row:2,colSpan:1,rowSpan:1},{col:1,row:3,colSpan:1,rowSpan:1}
  ]},
  strip4: { label:'4 columns', cols:4, rows:1, panels:[
    {col:1,row:1,colSpan:1,rowSpan:1},{col:2,row:1,colSpan:1,rowSpan:1},
    {col:3,row:1,colSpan:1,rowSpan:1},{col:4,row:1,colSpan:1,rowSpan:1}
  ]}
};

/* =========================================================
   STATE
   ========================================================= */
const DEFAULT_STATE = {
  mode: 'photo', photoRatio: '4 / 5', comicRatio: '4 / 5',
  comicLayout: 'classic', gutter: 10
};
const state = { ...DEFAULT_STATE, photoSeed: 'lumina01', photoUrl: null, photoImageRatio: null };
let panelSeeds = [];
let panelUrls  = {};
let replaceTarget = null;
let attachmentMode = 'context';
let attachments = [];

const SPARKLE = `<svg viewBox="0 0 24 24" fill="currentColor">
  <path d="M12 2.4c.65 4.6 2.75 6.7 7.35 7.35-4.6.65-6.7 2.75-7.35 7.35-.65-4.6-2.75-6.7-7.35-7.35C9.25 9.1 11.35 7 12 2.4Z"/>
</svg>`;

/* =========================================================
   HELPERS
   ========================================================= */
const formatTime = (ts) =>
  new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));

const stripHtml = (html) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return (d.textContent || '').trim();
};

const scrollDown = () => { historyEl.scrollTop = historyEl.scrollHeight; };
const randSeed   = () => Math.random().toString(36).slice(2, 9);

const PHOTO_DIMS = {
  '1 / 1': [900, 900], '4 / 5': [900, 1125], '3 / 4': [900, 1200],
  '16 / 9': [1280, 720], '9 / 16': [720, 1280]
};
const parseRatio = (r) => {
  const [w, h] = r.split('/').map(s => parseFloat(s.trim()));
  return { w, h };
};

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 320);
  }, 2200);
}

/* =========================================================
   API CLIENT  (talks to the Lumina backend; see config.js)
   ========================================================= */
const CONFIG   = window.LUMINA_CONFIG || {};
/* The API address normally comes from config.js. A free Cloudflare quick tunnel gets a new address
   every time it restarts, so the page also accepts it from a link:  https://your-site.pages.dev/?api=https://xxxx.trycloudflare.com
   It is saved in this browser. Only tunnel and local addresses are accepted. ?api=reset forgets it. */
const API_KEY = 'lumina_api_base_v1';
function resolveApiBase() {
  const isLocal = (h) => h === 'localhost' || h === '127.0.0.1';
  try {
    const wanted = new URLSearchParams(location.search).get('api');
    if (wanted === 'reset') {
      localStorage.removeItem(API_KEY);
      history.replaceState(null, '', location.pathname + location.hash);
    } else if (wanted) {
      const u = new URL(wanted);
      const trusted = /(^|\.)trycloudflare\.com$/.test(u.hostname) || isLocal(u.hostname);
      if (trusted && (u.protocol === 'https:' || isLocal(u.hostname))) {
        localStorage.setItem(API_KEY, u.origin);
        history.replaceState(null, '', location.pathname + location.hash);
      }
    }
  } catch { /* ignore a malformed ?api= value */ }
  let saved = null;
  try { saved = localStorage.getItem(API_KEY); } catch { /* storage blocked */ }
  return String(saved || CONFIG.API_BASE || '').replace(/\/+$/, '');
}
const API_BASE = resolveApiBase();
const mediaUrl = (path) => (/^https?:\/\//i.test(path) ? path : API_BASE + path);
const sleep    = (ms) => new Promise(r => setTimeout(r, ms));

const POLL_FIRST_MS = Number(CONFIG.POLL_FIRST_MS) || 1500;
const POLL_MS       = Number(CONFIG.POLL_MS) || 2000;
const POLL_LIMIT_MS = 8 * 60 * 1000;

class ApiError extends Error {
  constructor(message, status = 0) { super(message); this.name = 'ApiError'; this.status = status; }
}
const friendly = (err) =>
  (err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (CONFIG.DEMO_TOKEN) headers['X-Demo-Token'] = CONFIG.DEMO_TOKEN;
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError("Can't reach the Lumina server. Check your connection and try again.");
  }
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    let detail = '';
    if (data && typeof data.detail === 'string') detail = data.detail;
    else if (data && Array.isArray(data.detail)) detail = data.detail.map(d => d.msg).join('; ');
    throw new ApiError(detail || `The server returned an error (${res.status}).`, res.status);
  }
  return data;
}

/* ---- busy state, status line and canvas loading overlay ---- */
const sendBtn       = form.querySelector('.composer__send');
const chatStatus    = document.querySelector('.chat__status');
const genStatus     = document.getElementById('genStatus');
const genStatusText = document.getElementById('genStatusText');
const photoBox      = document.querySelector('.output__photo');
const STATUS_IDLE   = 'Online · ready to create';
let idleStatus = STATUS_IDLE;
let busy = false;

function setBusy(on, label = '') {
  busy = on;
  form.classList.toggle('is-busy', on);
  sendBtn.disabled = on;
  shuffleBtn.disabled = on;
  chatStatus.textContent = on ? (label || 'Working…') : idleStatus;
}
function showGenStatus(text) {
  genStatusText.textContent = text;
  genStatus.hidden = false;
  photoBox.classList.add('is-loading');
}
function hideGenStatus() {
  genStatus.hidden = true;
  photoBox.classList.remove('is-loading');
}

async function checkHealth() {
  try {
    const h = await api('/health');
    if (h.hermes !== 'up') idleStatus = 'Server online · planning engine offline';
    else if (h.cloudflare !== 'configured') idleStatus = 'Server online · image engine not set up';
    else idleStatus = STATUS_IDLE;
  } catch {
    idleStatus = "Offline · can't reach the server";
  }
  if (!busy) chatStatus.textContent = idleStatus;
}

/* ---- conversation, requests and generations ---- */
async function ensureConversation() {
  const s = currentSession();
  if (s && s.conversationId) return s.conversationId;
  const r = await api('/api/conversations', { method: 'POST', body: {} });
  updateSession({ conversationId: r.conversation_id });
  return r.conversation_id;
}

async function sendMessage(text) {
  const payload = { message: text, constraints: { mode: 'photo', aspect_ratio: state.photoRatio } };
  for (let attempt = 0; attempt < 2; attempt++) {
    const cid = await ensureConversation();
    try {
      return await api(`/api/conversations/${cid}/messages`, { method: 'POST', body: payload });
    } catch (err) {
      // The server may have been reset: start a fresh conversation once.
      if (err.status === 404 && attempt === 0) { updateSession({ conversationId: null }); continue; }
      throw err;
    }
  }
}

/* Polls a request until it finishes. Shows Hermes' reply as soon as it exists (while the image renders). */
async function followRequest(rid, { skipMessage = false } = {}) {
  const started = Date.now();
  let messageShown = skipMessage, blips = 0, wait = POLL_FIRST_MS;
  for (;;) {
    if (Date.now() - started > POLL_LIMIT_MS) throw new ApiError('This is taking too long. Please try again.');
    await sleep(wait);
    wait = POLL_MS;
    let v;
    try {
      v = await api(`/api/requests/${rid}`);
    } catch (err) {
      if (err.status === 0 && ++blips <= 5) continue;       // tolerate a short network blip
      throw err;
    }
    blips = 0;
    if (v.status === 'failed') throw new ApiError(v.error || 'Something went wrong. Please try again.');

    if (v.message && !messageShown) {
      messageShown = true;
      hideTyping();
      addBotMessage(v.message);
      scrollDown();
      updateSession({ pendingShown: true, ...(v.specification_id ? { lastSpecId: v.specification_id } : {}) });
    }
    const g = v.generation;
    if (g && (g.status === 'queued' || g.status === 'running')) {
      setBusy(true, 'Generating your image…');
      showGenStatus('Generating your image…');
    } else if (v.status !== 'completed') {
      setBusy(true, 'Planning your design…');
    }
    if (v.status === 'completed') return v;
  }
}

async function followGeneration(gid) {
  const started = Date.now();
  let blips = 0;
  for (;;) {
    if (Date.now() - started > 4 * 60 * 1000) throw new ApiError('This is taking too long. Please try again.');
    await sleep(POLL_MS);
    let g;
    try {
      g = await api(`/api/generations/${gid}`);
    } catch (err) {
      if (err.status === 0 && ++blips <= 5) continue;
      throw err;
    }
    blips = 0;
    if (g.status === 'completed' || g.status === 'failed') return g;
  }
}

function showGeneratedPhoto(g) {
  state.photoUrl = g.url;
  state.photoImageRatio = g.width && g.height ? `${g.width} / ${g.height}` : null;
  renderPhoto();
  persistCanvasState();
}

function applyResult(v) {
  const g = v.generation;
  if (!g) return;                                   // a question or plain reply: nothing to draw
  if (g.status === 'completed') showGeneratedPhoto(g);
  else if (g.status === 'failed') {
    addBotMessage(`I planned your design, but couldn't create the image: ${g.error}`);
    toast(g.error || "Couldn't create the image.");
  }
}

async function regenerate(specId) {
  setBusy(true, 'Generating a new version…');
  showGenStatus('Generating a new version…');
  try {
    const acc = await api(`/api/specifications/${specId}/generate`,
      { method: 'POST', body: { aspect_ratio: state.photoRatio } });
    const g = await followGeneration(acc.generation_id);
    if (g.status === 'completed') showGeneratedPhoto(g);
    else toast(g.error || "Couldn't create the image.");
  } catch (err) {
    toast(friendly(err));
  } finally {
    hideGenStatus();
    setBusy(false);
  }
}

/* Picks up a request that was still running when the page was closed or reloaded. */
async function resumePending() {
  const s = currentSession();
  if (!s || !s.pendingRequestId) return;
  setBusy(true, 'Picking up where you left off…');
  showTyping();
  try {
    applyResult(await followRequest(s.pendingRequestId, { skipMessage: !!s.pendingShown }));
  } catch (err) {
    addBotMessage(`Sorry, that didn't work: ${friendly(err)}`);
  } finally {
    updateSession({ pendingRequestId: null, pendingShown: false });
    hideTyping(); hideGenStatus(); setBusy(false); scrollDown();
  }
}

/* Hermes writes light markdown. Escape first, then add only our own tags. */
function formatBotText(text) {
  const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return escapeHtml(text || '').split(/\n{2,}/).map(block => {
    const lines = block.split('\n').map(l =>
      l.replace(/^#{1,6}\s+(.*)$/, '<strong>$1</strong>').replace(/^\s*[-*•]\s+/, '• '));
    return `<p>${inline(lines.join('<br>'))}</p>`;
  }).join('');
}

/* =========================================================
   AUTOMATIC RATIO  (reads the prompt and switches the chip)
   ========================================================= */
const SUPPORTED_RATIOS = [['1 / 1', 1], ['4 / 5', 0.8], ['3 / 4', 0.75], ['16 / 9', 16 / 9], ['9 / 16', 9 / 16]];
const COMMON_PAIRS = new Set(['1:1', '4:5', '5:4', '3:4', '4:3', '2:3', '3:2', '16:9', '9:16', '21:9', '9:21', '16:10', '10:16']);
const RATIO_KEYWORDS = [
  [/\binstagram\s+(?:story|stories|reels?)\b|\btik\s?tok\b|\bsnapchat\b|\bwhatsapp\s+status\b|\b(?:phone|mobile)\s+wallpaper\b|\bvertical\s+(?:video|format)\b|\bstory\s+format\b/i, '9 / 16', 'a story / vertical format'],
  [/\byoutube\b|\bthumbnail\b|\bwidescreen\b|\bdesktop\s+wallpaper\b|\bpresentation\s+slide\b|\b(?:website|web|facebook|linkedin)\s+(?:banner|cover)\b|\btwitter\s+header\b|\blandscape\s+(?:format|orientation|image|photo|version)\b/i, '16 / 9', 'a wide format'],
  [/\bpinterest\b/i, '3 / 4', 'Pinterest'],
  [/\binstagram\s+(?:post|feed)\b|\bportrait\s+(?:format|orientation|image|photo|version)\b/i, '4 / 5', 'a portrait format'],
  [/\bsquare\s+(?:format|image|photo|picture|crop|post|canvas|ratio|version)\b|\bprofile\s+(?:picture|photo)\b|\bavatar\b|\balbum\s+cover\b|\bapp\s+icon\b/i, '1 / 1', 'a square format'],
];

function nearestRatio(value) {
  let best = null, bestD = Infinity;
  for (const [label, r] of SUPPORTED_RATIOS) {
    const d = Math.abs(Math.log(value / r)) + (r === 1 ? 1e-9 : 0);   // on a tie prefer the non-square
    if (d < bestD) { best = label; bestD = d; }
  }
  return best;
}
const ratioText = (label) => label.replace(/\s*\/\s*/, ':');

/* Returns { ratio: '16 / 9', why: 'text for the toast' } or null. An explicit ratio beats a keyword. */
function detectRatio(text) {
  const t = String(text || '');
  const make = (a, b, exactWhy) => {
    const ratio = nearestRatio(a / b);
    const exact = SUPPORTED_RATIOS.some(([l, r]) => l === ratio && Math.abs(r - a / b) < 0.02);
    return { ratio, why: exact ? exactWhy : `${exactWhy}, the closest supported ratio` };
  };
  const num = '(\\d{1,2}(?:\\.\\d+)?)', sep = '\\s*(?::|\\/|x|×|by)\\s*';
  // 1. "aspect ratio 16:9", "ratio of 3 by 4", "16:9 aspect"
  let m = t.match(new RegExp(`(?:aspect[\\s-]*ratio|ratio)\\D{0,12}?${num}${sep}${num}`, 'i'))
       || t.match(new RegExp(`${num}${sep}${num}\\s*(?:aspect|ratio)`, 'i'));
  if (m && +m[1] > 0 && +m[2] > 0) return make(+m[1], +m[2], `${m[1]}:${m[2]}`);
  // 2. pixel sizes such as 1920x1080
  m = t.match(/\b(\d{3,5})\s*[x×]\s*(\d{3,5})\b/i);
  if (m && +m[1] >= 64 && +m[2] >= 64) return make(+m[1], +m[2], `${m[1]}×${m[2]}`);
  // 3. a bare common ratio such as 16:9 (not times like 10:30, not "3/4 view")
  for (const mm of t.matchAll(new RegExp(`\\b${num}\\s*:\\s*${num}\\b`, 'g'))) {
    if (COMMON_PAIRS.has(`${mm[1]}:${mm[2]}`)) return make(+mm[1], +mm[2], `${mm[1]}:${mm[2]}`);
  }
  // 4. keywords for common formats
  for (const [re, ratio, why] of RATIO_KEYWORDS) if (re.test(t)) return { ratio, why };
  return null;
}

function applyRatio(found) {
  state.photoRatio = found.ratio;
  document.querySelectorAll('#photoRatios .chip').forEach(c =>
    c.classList.toggle('is-active', c.dataset.ratio === found.ratio));
  renderPhoto();
  persistCanvasState();
  toast(`Switched to ${ratioText(found.ratio)} for ${found.why}.`);
}

/* =========================================================
   PERSISTENCE
   ========================================================= */
const STORAGE_KEY = 'lumina_sessions_v1';
const SESSION_KEY = 'lumina_current_session_v1';
const MAX_SESSIONS = 30;

function loadSessions() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveSessions(sessions) {
  if (sessions.length > MAX_SESSIONS) sessions = sessions.slice(-MAX_SESSIONS);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)); return true; }
  catch (e) {
    if (e.name === 'QuotaExceededError') {
      sessions = sessions.slice(Math.ceil(sessions.length / 2));
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)); return true; } catch {}
    }
    return false;
  }
}
const currentSessionId = () => localStorage.getItem(SESSION_KEY);

function ensureSession() {
  let id = currentSessionId();
  const sessions = loadSessions();
  if (!id || !sessions.find(s => s.id === id)) {
    id = 's_' + Date.now();
    sessions.push({
      id, title: 'New design', createdAt: Date.now(),
      messages: [], ...DEFAULT_STATE,
      photoSeed: randSeed(), panelSeeds: [],
      conversationId: null, lastSpecId: null, photoUrl: null, photoImageRatio: null,
      pendingRequestId: null, pendingShown: false
    });
    saveSessions(sessions);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}
function currentSession() {
  const id = currentSessionId();
  return loadSessions().find(s => s.id === id);
}
function updateSession(patch) {
  const id = currentSessionId();
  const sessions = loadSessions();
  const s = sessions.find(x => x.id === id);
  if (!s) return;
  Object.assign(s, patch);
  s.updatedAt = Date.now();
  saveSessions(sessions);
}
function pushMessageToStorage(msg) {
  const id = ensureSession();
  const sessions = loadSessions();
  const s = sessions.find(x => x.id === id);
  if (!s) return;
  s.messages.push(msg);
  if (msg.role === 'user' && (!s.title || s.title === 'New design')) {
    s.title = msg.text ? msg.text.slice(0, 42)
      : (msg.images && msg.images.length ? 'Reference image design' : 'Untitled design');
  }
  s.updatedAt = Date.now();
  saveSessions(sessions);
  updateHistoryBadge();
}
function persistCanvasState() {
  const id = currentSessionId();
  if (!id) return;
  const sessions = loadSessions();
  const s = sessions.find(x => x.id === id);
  if (!s) return;
  s.mode = state.mode;
  s.photoRatio = state.photoRatio;
  s.comicRatio = state.comicRatio;
  s.comicLayout = state.comicLayout;
  s.gutter = state.gutter;
  s.photoSeed = state.photoSeed;
  s.photoUrl = state.photoUrl;
  s.photoImageRatio = state.photoImageRatio;
  s.panelSeeds = panelSeeds.slice();
  s.updatedAt = Date.now();
  saveSessions(sessions);
}
function updateHistoryBadge() {
  const count = loadSessions().length;
  historyCount.textContent = count;
  historyCount.hidden = count === 0;
}

/* =========================================================
   PHOTO / COMIC RENDERING
   ========================================================= */
function renderPhoto() {
  if (state.photoUrl) {                       // a real generated image
    photoImg.style.aspectRatio = state.photoImageRatio || state.photoRatio;
    photoImg.src = mediaUrl(state.photoUrl);
    return;
  }
  const [w, h] = PHOTO_DIMS[state.photoRatio] || [900, 1125];
  photoImg.style.aspectRatio = state.photoRatio;
  photoImg.src = `https://picsum.photos/seed/${state.photoSeed}/${w}/${h}`;
}

const panelCount = () => LAYOUTS[state.comicLayout].panels.length;
function ensurePanelSeeds(n) { while (panelSeeds.length < n) panelSeeds.push(randSeed()); }
function panelSrc(i) {
  if (panelUrls[i]) return panelUrls[i];
  ensurePanelSeeds(i + 1);
  return `https://picsum.photos/seed/${panelSeeds[i]}/600/600`;
}

const TOOL_ICONS = {
  regenerate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 4v5h-5"/></svg>`,
  replace:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/></svg>`,
  exchange:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v13m0 0-3.5-3.5M7 17l3.5-3.5"/><path d="M17 20V7m0 0 3.5 3.5M17 7l-3.5 3.5"/></svg>`,
  download:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0 4-4m-4 4-4-4"/><path d="M5 19h14"/></svg>`
};

function renderComic() {
  const layout = LAYOUTS[state.comicLayout];
  ensurePanelSeeds(layout.panels.length);

  comicSheet.style.aspectRatio = state.comicRatio;
  comicSheet.style.gridTemplateColumns = `repeat(${layout.cols}, 1fr)`;
  comicSheet.style.gridTemplateRows = `repeat(${layout.rows}, 1fr)`;
  comicSheet.style.setProperty('--gutter', state.gutter + 'px');

  comicSheet.innerHTML = layout.panels.map((p, i) => `
    <div class="comic-panel" data-index="${i}"
         style="grid-column:${p.col} / span ${p.colSpan};grid-row:${p.row} / span ${p.rowSpan};">
      <img src="${panelSrc(i)}" alt="Comic panel ${i + 1}">
      <div class="comic-panel__tools">
        <button type="button" class="panel-tool" data-panel="${i}" data-action="regenerate" title="Regenerate this panel">${TOOL_ICONS.regenerate}</button>
        <button type="button" class="panel-tool" data-panel="${i}" data-action="replace" title="Replace with your own image">${TOOL_ICONS.replace}</button>
        <button type="button" class="panel-tool" data-panel="${i}" data-action="exchange" title="Swap with next panel">${TOOL_ICONS.exchange}</button>
        <button type="button" class="panel-tool" data-panel="${i}" data-action="download" title="Download this panel">${TOOL_ICONS.download}</button>
      </div>
    </div>
  `).join('');
}

function updatePanelImage(i) {
  const panel = comicSheet.querySelector(`.comic-panel[data-index="${i}"]`);
  if (panel) {
    panel.querySelector('img').src = panelUrls[i]
      ? panelUrls[i]
      : panelSrc(i) + `?v=${Date.now()}`;
  }
}

/* =========================================================
   DOWNLOAD
   ========================================================= */
async function downloadImage(url, baseName) {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('fetch failed');
    const blob = await res.blob();
    const rawExt = (blob.type.split('/')[1] || 'jpg').toLowerCase();
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
    saveBlob(blob, `${baseName}.${ext}`);
  } catch {
    window.open(url, '_blank', 'noopener');
  }
}
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function loadCorsImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
function drawCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const imgRatio = iw / ih, boxRatio = w / h;
  let sx, sy, sw, sh;
  if (imgRatio > boxRatio) { sh = ih; sw = ih * boxRatio; sx = (iw - sw) / 2; sy = 0; }
  else { sw = iw; sh = iw / boxRatio; sx = 0; sy = (ih - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

async function composeComicBlob() {
  const layout = LAYOUTS[state.comicLayout];
  const { w: rw, h: rh } = parseRatio(state.comicRatio);
  const BASE = 1400;
  const W = Math.round(BASE);
  const H = Math.round(BASE * rh / rw);
  const G = Math.max(6, Math.round(state.gutter * (BASE / 560)));
  const BORDER = Math.max(4, Math.round(BASE * 0.006));

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFDF4';
  ctx.fillRect(0, 0, W, H);

  const innerW = W - G * 2, innerH = H - G * 2;
  const cellW = (innerW - G * (layout.cols - 1)) / layout.cols;
  const cellH = (innerH - G * (layout.rows - 1)) / layout.rows;

  const images = await Promise.all(layout.panels.map((_, i) => loadCorsImage(panelSrc(i))));

  layout.panels.forEach((p, i) => {
    const x = G + (p.col - 1) * (cellW + G);
    const y = G + (p.row - 1) * (cellH + G);
    const w = cellW * p.colSpan + G * (p.colSpan - 1);
    const h = cellH * p.rowSpan + G * (p.rowSpan - 1);
    drawCover(ctx, images[i], x, y, w, h);
    ctx.strokeStyle = '#141428';
    ctx.lineWidth = BORDER;
    ctx.strokeRect(x, y, w, h);
  });

  ctx.strokeStyle = '#141428';
  ctx.lineWidth = BORDER;
  ctx.strokeRect(BORDER / 2, BORDER / 2, W - BORDER, H - BORDER);

  return new Promise((resolve, reject) => {
    canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), 'image/png');
  });
}

downloadBtn.addEventListener('click', async () => {
  if (state.mode === 'photo') {
    const ratioTag = state.photoRatio.replace(/\s|\//g, '-');
    await downloadImage(photoImg.src, `lumina-photo-${ratioTag}-${Date.now()}`);
    return;
  }
  const original = downloadBtn.innerHTML;
  downloadBtn.disabled = true;
  downloadBtn.textContent = 'Preparing…';
  try {
    const blob = await composeComicBlob();
    saveBlob(blob, `lumina-comic-${Date.now()}.png`);
  } catch (err) {
    console.error(err);
    alert('Could not prepare comic download. Please try again.');
  } finally {
    downloadBtn.disabled = false;
    downloadBtn.innerHTML = original;
  }
});

/* =========================================================
   LAYOUT PICKER
   ========================================================= */
function renderLayoutPicker() {
  comicLayouts.innerHTML = Object.entries(LAYOUTS).map(([key, l]) => {
    const active = key === state.comicLayout ? 'is-active' : '';
    const cells = l.panels.map(p =>
      `<i style="grid-column:${p.col} / span ${p.colSpan};grid-row:${p.row} / span ${p.rowSpan};"></i>`
    ).join('');
    return `
      <button type="button" class="layout-btn ${active}"
              data-layout="${key}" title="${l.label} · ${l.panels.length} panels"
              aria-pressed="${key === state.comicLayout}">
        <span class="layout-preview"
              style="grid-template-columns:repeat(${l.cols},1fr);grid-template-rows:repeat(${l.rows},1fr)">
          ${cells}
        </span>
      </button>`;
  }).join('');
}
comicLayouts.addEventListener('click', (e) => {
  const btn = e.target.closest('.layout-btn');
  if (!btn) return;
  state.comicLayout = btn.dataset.layout;
  comicLayouts.querySelectorAll('.layout-btn').forEach(b => {
    const on = b === btn;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  renderComic();
  persistCanvasState();
});

/* =========================================================
   PER-PANEL TOOLS
   ========================================================= */
comicSheet.addEventListener('click', (e) => {
  const tool = e.target.closest('.panel-tool');
  if (!tool) {
    const panel = e.target.closest('.comic-panel');
    comicSheet.querySelectorAll('.comic-panel').forEach(p => {
      p.classList.toggle('is-focused', p === panel);
    });
    return;
  }
  const i = Number(tool.dataset.panel);
  const action = tool.dataset.action;
  if (action === 'regenerate') {
    panelSeeds[i] = randSeed();
    delete panelUrls[i];
    updatePanelImage(i);
    persistCanvasState();
  }
  if (action === 'exchange') {
    const j = (i + 1) % panelCount();
    [panelSeeds[i], panelSeeds[j]] = [panelSeeds[j], panelSeeds[i]];
    [panelUrls[i], panelUrls[j]] = [panelUrls[j], panelUrls[i]];
    updatePanelImage(i); updatePanelImage(j);
    persistCanvasState();
  }
  if (action === 'download') {
    downloadImage(panelSrc(i), `lumina-panel-${i + 1}-${Date.now()}`);
  }
  if (action === 'replace') {
    replaceTarget = i;
    panelFileInput.value = '';
    panelFileInput.click();
  }
});
panelFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  if (panelUrls[replaceTarget]) URL.revokeObjectURL(panelUrls[replaceTarget]);
  panelUrls[replaceTarget] = URL.createObjectURL(file);
  updatePanelImage(replaceTarget);
});

/* =========================================================
   MODE + CONTROLS
   ========================================================= */
function setMode(mode) {
  state.mode = mode;
  output.dataset.mode = mode;
  viewToggle.dataset.mode = mode;
  viewOpts.forEach(opt => {
    const active = opt.dataset.mode === mode;
    opt.classList.toggle('is-active', active);
    opt.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.opt-group[data-mode]').forEach(group => {
    group.hidden = group.dataset.mode !== mode;
  });
  persistCanvasState();
}
viewOpts.forEach(opt => {
  opt.addEventListener('click', () => setMode(opt.dataset.mode));
});

document.getElementById('photoRatios').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.photoRatio = chip.dataset.ratio;
  [...e.currentTarget.children].forEach(c => c.classList.toggle('is-active', c === chip));
  renderPhoto();
  persistCanvasState();
  if (state.photoUrl) toast('New ratio applies to the next image: press Shuffle or send a prompt.');
});
document.getElementById('comicRatios').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.comicRatio = chip.dataset.ratio;
  [...e.currentTarget.children].forEach(c => c.classList.toggle('is-active', c === chip));
  comicSheet.style.aspectRatio = state.comicRatio;
  persistCanvasState();
});
gutterRange.addEventListener('input', (e) => {
  state.gutter = Number(e.target.value);
  comicSheet.style.setProperty('--gutter', state.gutter + 'px');
  persistCanvasState();
});
shuffleBtn.addEventListener('click', async () => {
  if (state.mode === 'photo') {
    if (busy) return;
    const s = currentSession();
    if (!s || !s.lastSpecId) { toast('Send a prompt first: Shuffle then makes new versions of your design.'); return; }
    await regenerate(s.lastSpecId);
    return;
  }
  Object.values(panelUrls).forEach(URL.revokeObjectURL);
  panelUrls = {};
  panelSeeds = panelSeeds.map(() => randSeed());
  renderComic();
  persistCanvasState();
});

/* =========================================================
   TEMPLATES SUB-NAV
   ========================================================= */
templatesToggle.addEventListener('click', () => {
  const open = templatesToggle.getAttribute('aria-expanded') === 'true';
  templatesToggle.setAttribute('aria-expanded', String(!open));
  templatesSub.hidden = open;
});

/* =========================================================
   ATTACHMENTS
   ========================================================= */
attachmentIcon.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = attachmentIcon.getAttribute('aria-expanded') === 'true';
  attachmentMenu.hidden = open;
  attachmentIcon.setAttribute('aria-expanded', String(!open));
});

attachmentMenu.addEventListener('click', (e) => {
  const item = e.target.closest('[data-mode]');
  if (!item) return;
  attachmentMode = item.dataset.mode;
  attachmentMenu.hidden = true;
  attachmentIcon.setAttribute('aria-expanded', 'false');
  fileInput.click();
});

document.addEventListener('click', (e) => {
  if (!attachmentPicker.contains(e.target)) {
    attachmentMenu.hidden = true;
    attachmentIcon.setAttribute('aria-expanded', 'false');
  }
});
fileInput.addEventListener('change', (e) => {
  Array.from(e.target.files).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    attachments.push({ url: URL.createObjectURL(file), name: file.name, remote: false, mode: attachmentMode });
  });
  fileInput.value = '';
  renderAttachments();
});

function renderAttachments() {
  attachmentsEl.innerHTML = attachments.map((a, i) => `
    <div class="attachment">
      <img src="${a.url}" alt="${escapeHtml(a.name)}">
      <span class="attachment__mode">${a.mode}</span>
      <button type="button" class="attachment__remove" data-index="${i}" aria-label="Remove attachment">✕</button>
    </div>
  `).join('');
}
attachmentsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.attachment__remove');
  if (!btn) return;
  const i = Number(btn.dataset.index);
  if (!attachments[i].remote) URL.revokeObjectURL(attachments[i].url);
  attachments.splice(i, 1);
  renderAttachments();
});

/* =========================================================
   IMAGE SEARCH (Commons + Openverse)
   ========================================================= */
let activeSource = 'commons';
let lastSearchResults = [];

function formatLicense(r) {
  const code = (r.license || '').toLowerCase();
  const v = r.license_version || '';
  if (code === 'cc0') return 'CC0';
  if (code === 'pdm') return 'Public Domain';
  const map = {
    'by': 'CC BY', 'by-sa': 'CC BY-SA', 'by-nc': 'CC BY-NC',
    'by-nd': 'CC BY-ND', 'by-nc-sa': 'CC BY-NC-SA', 'by-nc-nd': 'CC BY-NC-ND'
  };
  if (map[code]) return `${map[code]}${v ? ' ' + v : ''}`;
  return (r.license || 'See source').toUpperCase();
}

async function searchCommons(q) {
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${q} filetype:bitmap`,
    gsrlimit: '24',
    prop: 'imageinfo',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: '400'
  }).toString();

  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  if (!res.ok) throw new Error('Commons request failed');
  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages) return [];

  return Object.values(pages)
    .filter(p => p.imageinfo && p.imageinfo[0] && p.imageinfo[0].mime?.startsWith('image/'))
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .map(p => {
      const ii = p.imageinfo[0];
      const meta = ii.extmetadata || {};
      return {
        id: String(p.pageid),
        thumb: ii.thumburl || ii.url,
        full: ii.url,
        title: stripHtml(p.title.replace(/^File:/, '')),
        author: stripHtml(meta.Artist?.value || 'Unknown'),
        license: stripHtml(meta.LicenseShortName?.value || 'See source'),
        pageUrl: ii.descriptionurl,
        source: 'Wikimedia Commons'
      };
    })
    .filter(r => r.thumb && r.full);
}

async function searchOpenverse(q) {
  const url = new URL('https://api.openverse.org/v1/images/');
  url.search = new URLSearchParams({ q, page_size: '24' }).toString();

  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  if (!res.ok) throw new Error(`Openverse request failed (${res.status})`);
  const data = await res.json();

  return (data.results || [])
    .map(r => ({
      id: r.id,
      thumb: r.thumbnail || r.url,
      full: r.url,
      title: r.title || 'Untitled',
      author: r.creator || 'Unknown',
      license: formatLicense(r),
      pageUrl: r.foreign_landing_url || r.url,
      source: 'Openverse'
    }))
    .filter(r => r.thumb && r.full);
}

function renderImageResults(results) {
  lastSearchResults = results;
  if (!results.length) {
    imageResults.innerHTML = '<div class="empty-history">No images found. Try a different query.</div>';
    return;
  }
  imageResults.innerHTML = `<div class="img-grid">
    ${results.map((r, i) => `
      <div class="img-card" data-idx="${i}" role="button" tabindex="0" aria-label="Use ${escapeHtml(r.title)}">
        <div class="img-card__thumb">
          <img src="${escapeHtml(r.thumb)}" alt="${escapeHtml(r.title)}" loading="lazy">
          <div class="img-card__actions">
            <button type="button" class="img-card__btn" data-act="use" data-idx="${i}" title="Use as reference">+</button>
            <button type="button" class="img-card__btn" data-act="download" data-idx="${i}" title="Download">↓</button>
          </div>
        </div>
        <div class="img-card__meta">
          <div class="img-card__title">${escapeHtml(r.title)}</div>
          <div class="img-card__sub">
            <span class="lic">${escapeHtml(r.license)}</span>
            <a href="${escapeHtml(r.pageUrl)}" target="_blank" rel="noopener">${escapeHtml(r.author)}</a>
          </div>
        </div>
      </div>
    `).join('')}
  </div>`;
}

async function runImageSearch() {
  const q = imageSearchInput.value.trim();
  if (!q) { imageSearchInput.focus(); return; }

  imageSearchBtn.disabled = true;
  imageResults.innerHTML = '<div class="search-loading"><div class="spinner"></div><span>Searching…</span></div>';

  try {
    const results = activeSource === 'commons'
      ? await searchCommons(q)
      : await searchOpenverse(q);
    renderImageResults(results);
  } catch (err) {
    console.error(err);
    const name = activeSource === 'commons' ? 'Wikimedia Commons' : 'Openverse';
    imageResults.innerHTML = `<div class="empty-history">Could not reach ${name}.<br>Check your connection${activeSource === 'openverse' ? ' — Openverse also rate-limits anonymous requests.' : '.'}</div>`;
  } finally {
    imageSearchBtn.disabled = false;
  }
}

async function useReference(result) {
  try {
    const res = await fetch(result.thumb, { mode: 'cors' });
    if (!res.ok) throw new Error('fetch failed');
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) throw new Error('not an image');
    attachments.push({ url: URL.createObjectURL(blob), name: result.title, remote: false });
  } catch {
    attachments.push({ url: result.full, name: result.title, remote: true });
  }
  renderAttachments();
  closeImageSearch();
  input.focus();
  toast('Added as reference image');
}

function openImageSearch() {
  imageSearchModal.hidden = false;
  document.body.style.overflow = 'hidden';
  templatesSub.hidden = true;
  templatesToggle.setAttribute('aria-expanded', 'false');
  setTimeout(() => imageSearchInput.focus(), 40);
}
function closeImageSearch() {
  imageSearchModal.hidden = true;
  document.body.style.overflow = '';
}

openImageSearchBtn.addEventListener('click', openImageSearch);
imageSearchModal.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) closeImageSearch();
});
imageSearchBtn.addEventListener('click', runImageSearch);
imageSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); runImageSearch(); }
});

sourceTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    activeSource = tab.dataset.source;
    sourceTabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    if (imageSearchInput.value.trim()) runImageSearch();
  });
});

imageResults.addEventListener('click', async (e) => {
  const card = e.target.closest('.img-card');
  if (!card) return;
  const idx = Number(card.dataset.idx);
  const result = lastSearchResults[idx];
  if (!result) return;

  const btn = e.target.closest('.img-card__btn');
  if (btn) {
    e.stopPropagation();
    if (btn.dataset.act === 'download') {
      downloadImage(result.full, `lumina-ref-${Date.now()}`);
    } else if (btn.dataset.act === 'use') {
      await useReference(result);
    }
    return;
  }
  if (e.target.closest('a')) return;
  await useReference(result);
});

imageResults.addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.img-card');
  if (!card || e.target.closest('a,button')) return;
  e.preventDefault();
  const idx = Number(card.dataset.idx);
  if (lastSearchResults[idx]) await useReference(lastSearchResults[idx]);
});

/* =========================================================
   COMPOSER
   ========================================================= */
function autoGrow() {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
}
input.addEventListener('input', autoGrow);
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
});
document.querySelectorAll('.suggestion').forEach(chip => {
  chip.addEventListener('click', () => {
    input.value = chip.textContent.trim();
    autoGrow();
    input.focus();
  });
});

/* =========================================================
   MESSAGES
   ========================================================= */
function renderMessage(msg, persist = false) {
  if (msg.role === 'user') {
    const validImages = (msg.images || []).filter(Boolean);
    const expiredCount = (msg.images || []).filter(x => x === null).length;
    const el = document.createElement('div');
    el.className = 'msg msg--user';
    el.innerHTML = `
      <div class="avatar--user">JD</div>
      <div class="msg__content">
        ${validImages.length
          ? `<div class="msg__attachments">${validImages.map(u => `<img src="${u}" alt="Attached reference">`).join('')}</div>`
          : ''}
        ${expiredCount
          ? `<div class="msg__attachments"><div class="attachment-expired">📎 ${expiredCount} attachment${expiredCount > 1 ? 's' : ''} not persisted</div></div>`
          : ''}
        ${msg.text ? `<div class="bubble bubble--user">${escapeHtml(msg.text)}</div>` : ''}
        <span class="msg__time">${formatTime(msg.time)}</span>
      </div>`;
    historyEl.appendChild(el);
  } else {
    const el = document.createElement('div');
    el.className = 'msg msg--bot';
    el.innerHTML = `
      <div class="avatar--bot">${SPARKLE}</div>
      <div class="msg__content">
        <div class="bubble">${formatBotText(msg.text)}</div>
        <span class="msg__time">${formatTime(msg.time)}</span>
      </div>`;
    historyEl.appendChild(el);
  }
  if (persist) pushMessageToStorage(msg);
}
function addUserMessage(text, images = [], styleImages = [], contextImages = []) {
  renderMessage({
    role: 'user', text,
    images: images.map(u => u && !u.startsWith('blob:') ? u : null),
    styleImages,
    contextImages,
    time: Date.now()
  }, true);
}
function addBotMessage(text) {
  renderMessage({ role: 'bot', text, time: Date.now() }, true);
}
function showTyping() {
  const el = document.createElement('div');
  el.className = 'msg msg--bot';
  el.id = 'typingIndicator';
  el.innerHTML = `
    <div class="avatar--bot">${SPARKLE}</div>
    <div class="typing"><span></span><span></span><span></span></div>`;
  historyEl.appendChild(el);
  scrollDown();
}
function hideTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

/* =========================================================
   SUBMIT
   ========================================================= */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  const text = input.value.trim();
  if (!text) {
    if (attachments.length) toast('Add a text prompt too: reference images are not used by the generator yet.');
    return;
  }
  if (state.mode === 'comic') {
    toast('Comic mode still uses sample art. Switch to Photo to generate a real image.');
    return;
  }

  const found = detectRatio(text);                 // "YouTube thumbnail", "16:9", "1920x1080"...
  if (found && found.ratio !== state.photoRatio) applyRatio(found);

  const images = attachments.map(a => a.url);
  const styleImages = attachments.filter(a => a.mode === 'style').map(a => a.url);
  const contextImages = attachments.filter(a => a.mode === 'context').map(a => a.url);
  const hadAttachments = attachments.length > 0;

  addUserMessage(text, images, styleImages, contextImages);
  scrollDown();

  input.value = '';
  autoGrow();
  attachments.forEach(a => { if (!a.remote) URL.revokeObjectURL(a.url); });
  attachments = [];
  renderAttachments();
  if (hadAttachments) toast('Reference images are not used by the generator yet. Only your text was sent.');

  setBusy(true, 'Planning your design…');
  showTyping();
  try {
    const accepted = await sendMessage(text);
    updateSession({ pendingRequestId: accepted.request_id, pendingShown: false });
    applyResult(await followRequest(accepted.request_id));
  } catch (err) {
    hideTyping();
    addBotMessage(`Sorry, that didn't work: ${friendly(err)}`);
  } finally {
    updateSession({ pendingRequestId: null, pendingShown: false });
    hideTyping(); hideGenStatus(); setBusy(false); scrollDown();
  }
});

/* =========================================================
   NEW DESIGN
   ========================================================= */
newDesignBtn.addEventListener('click', () => {
  if (busy) { toast('Please wait for the current image to finish.'); return; }
  const current = currentSession();
  if (current && current.messages.length === 0) {
    resetCanvasAndStartFresh(current.id);
    return;
  }
  const sessions = loadSessions();
  const id = 's_' + Date.now();
  sessions.push({
    id, title: 'New design', createdAt: Date.now(),
    messages: [], ...DEFAULT_STATE,
    photoSeed: randSeed(), panelSeeds: [],
    conversationId: null, lastSpecId: null, photoUrl: null, photoImageRatio: null,
    pendingRequestId: null, pendingShown: false
  });
  saveSessions(sessions);
  localStorage.setItem(SESSION_KEY, id);
  updateHistoryBadge();
  resetCanvasAndStartFresh(id);
});

function resetCanvasAndStartFresh(id) {
  historyEl.innerHTML = '';

  Object.assign(state, DEFAULT_STATE);
  state.photoSeed = randSeed();
  state.photoUrl = null;
  state.photoImageRatio = null;
  panelSeeds = [];
  panelUrls = {};
  attachments.forEach(a => { if (!a.remote) URL.revokeObjectURL(a.url); });
  attachments = [];
  replaceTarget = null;

  document.querySelectorAll('#photoRatios .chip').forEach(c => {
    c.classList.toggle('is-active', c.dataset.ratio === DEFAULT_STATE.photoRatio);
  });
  document.querySelectorAll('#comicRatios .chip').forEach(c => {
    c.classList.toggle('is-active', c.dataset.ratio === DEFAULT_STATE.comicRatio);
  });
  gutterRange.value = DEFAULT_STATE.gutter;
  setMode('photo');
  renderLayoutPicker();
  renderPhoto();
  renderComic();
  renderAttachments();

  input.value = '';
  autoGrow();
  input.focus();

  if (window.innerWidth <= 1080) sidebar.classList.remove('is-open');
  persistCanvasState();
}

/* =========================================================
   HISTORY MODAL
   ========================================================= */
function openHistoryModal() {
  renderHistoryList();
  historyModal.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeHistoryModal() {
  historyModal.hidden = true;
  document.body.style.overflow = '';
}
historyNavBtn.addEventListener('click', openHistoryModal);
historyModal.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) closeHistoryModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!imageSearchModal.hidden) closeImageSearch();
  if (!historyModal.hidden) closeHistoryModal();
});

function renderHistoryList() {
  const sessions = loadSessions();
  const curId = currentSessionId();
  if (!sessions.length) {
    historyList.innerHTML = '<div class="empty-history">No saved designs yet.<br>Conversations save automatically — come back here to reload them.</div>';
    return;
  }
  historyList.innerHTML = sessions.slice().reverse().map(s => `
    <div class="session-item ${s.id === curId ? 'is-current' : ''}" data-id="${s.id}">
      <div class="session-item__main">
        <div class="session-item__title">${escapeHtml(s.title || 'Untitled')}</div>
        <div class="session-item__meta">
          ${s.messages.length} message${s.messages.length === 1 ? '' : 's'}
          · ${new Date(s.createdAt).toLocaleDateString()}
          ${s.mode ? `· ${s.mode}` : ''}
        </div>
      </div>
      <button class="session-item__del" data-del="${s.id}" title="Delete session">✕</button>
    </div>
  `).join('');

  historyList.querySelectorAll('.session-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.session-item__del')) return;
      loadSession(item.dataset.id);
    });
  });
  historyList.querySelectorAll('.session-item__del').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteSession(btn.dataset.del);
    });
  });
}

function loadSession(id) {
  if (busy) { toast('Please wait for the current image to finish.'); return; }
  const sessions = loadSessions();
  const s = sessions.find(x => x.id === id);
  if (!s) return;
  localStorage.setItem(SESSION_KEY, id);

  if (s.photoSeed) state.photoSeed = s.photoSeed;
  state.photoUrl = s.photoUrl || null;
  state.photoImageRatio = s.photoImageRatio || null;
  if (Array.isArray(s.panelSeeds)) panelSeeds = s.panelSeeds.slice();
  if (s.photoRatio) state.photoRatio = s.photoRatio;
  if (s.comicRatio) state.comicRatio = s.comicRatio;
  if (s.comicLayout && LAYOUTS[s.comicLayout]) state.comicLayout = s.comicLayout;
  if (typeof s.gutter === 'number') state.gutter = s.gutter;
  if (s.mode) state.mode = s.mode;

  output.dataset.mode = state.mode;
  viewToggle.dataset.mode = state.mode;
  viewOpts.forEach(opt => {
    const active = opt.dataset.mode === state.mode;
    opt.classList.toggle('is-active', active);
    opt.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.opt-group[data-mode]').forEach(group => {
    group.hidden = group.dataset.mode !== state.mode;
  });
  document.querySelectorAll('#photoRatios .chip').forEach(c => {
    c.classList.toggle('is-active', c.dataset.ratio === state.photoRatio);
  });
  document.querySelectorAll('#comicRatios .chip').forEach(c => {
    c.classList.toggle('is-active', c.dataset.ratio === state.comicRatio);
  });
  gutterRange.value = state.gutter;
  renderLayoutPicker();
  renderPhoto();
  renderComic();

  historyEl.innerHTML = '';
  (s.messages || []).forEach(m => renderMessage(m, false));
  scrollDown();

  closeHistoryModal();
  updateHistoryBadge();
}

function deleteSession(id) {
  if (busy && id === currentSessionId()) { toast('Please wait for the current image to finish.'); return; }
  const sessions = loadSessions().filter(s => s.id !== id);
  saveSessions(sessions);
  if (id === currentSessionId()) {
    localStorage.removeItem(SESSION_KEY);
    ensureSession();
    resetCanvasAndStartFresh(currentSessionId());
  }
  renderHistoryList();
  updateHistoryBadge();
}

/* =========================================================
   MOBILE MENU
   ========================================================= */
menuBtn.addEventListener('click', () => sidebar.classList.toggle('is-open'));
document.addEventListener('click', (e) => {
  if (window.innerWidth > 1080) return;
  if (!sidebar.contains(e.target) && !menuBtn.contains(e.target)) {
    sidebar.classList.remove('is-open');
  }
});

/* =========================================================
   INIT
   ========================================================= */
function init() {
  autoGrow();
  renderLayoutPicker();
  ensureSession();
  const s = currentSession();

  if (s) {
    if (s.photoSeed) state.photoSeed = s.photoSeed;
    state.photoUrl = s.photoUrl || null;
    state.photoImageRatio = s.photoImageRatio || null;
    if (Array.isArray(s.panelSeeds)) panelSeeds = s.panelSeeds.slice();
    if (s.photoRatio) state.photoRatio = s.photoRatio;
    if (s.comicRatio) state.comicRatio = s.comicRatio;
    if (s.comicLayout && LAYOUTS[s.comicLayout]) state.comicLayout = s.comicLayout;
    if (typeof s.gutter === 'number') state.gutter = s.gutter;
    if (s.mode) state.mode = s.mode;

    output.dataset.mode = state.mode;
    viewToggle.dataset.mode = state.mode;
    viewOpts.forEach(opt => {
      const active = opt.dataset.mode === state.mode;
      opt.classList.toggle('is-active', active);
      opt.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.opt-group[data-mode]').forEach(group => {
      group.hidden = group.dataset.mode !== state.mode;
    });
    document.querySelectorAll('#photoRatios .chip').forEach(c => {
      c.classList.toggle('is-active', c.dataset.ratio === state.photoRatio);
    });
    document.querySelectorAll('#comicRatios .chip').forEach(c => {
      c.classList.toggle('is-active', c.dataset.ratio === state.comicRatio);
    });
    gutterRange.value = state.gutter;

    (s.messages || []).forEach(m => renderMessage(m, false));
    scrollDown();
  }

  renderPhoto();
  renderComic();
  updateHistoryBadge();
  checkHealth();
  resumePending();
}
init();