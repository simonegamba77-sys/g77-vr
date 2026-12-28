/* G77 Video 2.0 per Android e browser · by Simone Gamba · G77 Corp */
'use strict';

const AUTHOR = 'by Simone Gamba';
const VERSION = '2.0';
const A = window.G77Android || null;          // ponte nativo Android (null nel browser)
const $ = id => document.getElementById(id);
const VEXT = /\.(mp4|m4v|mkv|webm|mov|avi|wmv|flv|3gp|3g2|ts|m2ts|mts|mpg|mpeg|ogv|vob)$/i;
const AEXT = /\.(mp3|m4a|aac|flac|wav|ogg|oga|opus|wma|aiff?|alac|amr|mka)$/i;
const SEXT = /\.(srt|vtt|ass|ssa|sub)$/i;
const PEXT = /\.(m3u8?|pls)$/i;
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];

/* ------------------------------------------------------------------ icone */
const P = {
  play: 'M8 5.1v13.8a1 1 0 0 0 1.5.9l10.9-6.9a1 1 0 0 0 0-1.7L9.5 4.2A1 1 0 0 0 8 5.1z',
  pause: 'M6.5 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm8 0h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
  prev: 'M6 5h2v14H6zM20 5.9v12.2a.9.9 0 0 1-1.4.8L9.8 12.8a1 1 0 0 1 0-1.6l8.8-6.1a.9.9 0 0 1 1.4.8z',
  next: 'M16 5h2v14h-2zM4 5.9v12.2a.9.9 0 0 0 1.4.8l8.8-6.1a1 1 0 0 0 0-1.6L5.4 5.1A.9.9 0 0 0 4 5.9z',
  rew: 'M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z',
  fwd: 'M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z',
  shuffle: 'M10.6 9.2L5.4 4 4 5.4l5.2 5.2 1.4-1.4zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4h-5.5zm.3 9.4l-1.4 1.4 3.1 3.1-2 2H20v-5.5l-2 2-3.2-3z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeat1: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4z',
  down: 'M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z',
  back: 'M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z',
  more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  dots: 'M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  lock: 'M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9V6zm3 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4z',
  unlock: 'M18 8h-9V6a3 3 0 0 1 5.8-1.1l1.9-.6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4z',
  rotate: 'M16.5 2.5l-1.4 1.4A9 9 0 0 1 21 12h2A11 11 0 0 0 16.5 2.5zM3 12a9 9 0 0 1 5.9-8.1L7.5 2.5A11 11 0 0 0 1 12zm11-7h-4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 12h-4V7h4z',
  aspect: 'M19 12h-2v3h-3v2h5v-5zM7 9h3V7H5v5h2V9zm14-6H3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H3V5h18v14z',
  cc: 'M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1z',
  pip: 'M19 7h-8v6h8V7zm2-4H3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H3V5h18v14z',
  video: 'M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z',
  music: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z',
  list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
  menu: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z',
  search: 'M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z',
  add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  close: 'M19 6.4L17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z',
  drag: 'M3 15h18v-2H3v2zm0 4h18v-2H3v2zm0-8h18V9H3v2zm0-6v2h18V5H3z',
  sort: 'M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z',
  folder: 'M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z',
  eq: 'M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z',
  speed: 'M20.4 8.6l-1.2 1.9A8 8 0 0 1 19 18H5A8 8 0 0 1 15.5 6.8l1.9-1.2A10 10 0 0 0 3.3 19a2 2 0 0 0 1.7 1h14a2 2 0 0 0 1.7-1 10 10 0 0 0-.3-10.4zM10.6 15.4a2 2 0 0 0 2.8 0l5.7-8.5-8.5 5.7a2 2 0 0 0 0 2.8z',
  timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8-6.6l1.4-1.4-1.4-1.4-1.4 1.4A9 9 0 1 0 21 13a9 9 0 0 0-2-5.6zM12 20a7 7 0 1 1 0-14 7 7 0 0 1 0 14z',
  info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z',
  bookmark: 'M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z',
  camera: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM9 2L7.2 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.2L15 2H9z',
  link: 'M3.9 12A3.1 3.1 0 0 1 7 8.9h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8v2zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z',
  trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  save: 'M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm3-10H5V5h10v4z',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2 13h2a1 1 0 0 0 0-2H2a1 1 0 0 0 0 2zm18 0h2a1 1 0 0 0 0-2h-2a1 1 0 0 0 0 2zM11 2v2a1 1 0 0 0 2 0V2a1 1 0 0 0-2 0zm0 18v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-2 0zM5.99 4.58a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41L5.99 4.58zm12.37 12.37a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41l-1.06-1.06zm1.06-10.96a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06zM7.05 18.36a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06z',
  vol: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
  playnext: 'M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z',
  hist: 'M13 3a9 9 0 0 0-9 9H1l3.9 3.9L9 12H6a7 7 0 1 1 2.1 5l-1.4 1.4A9 9 0 1 0 13 3zm-1 5v5l4.3 2.5.7-1.2-3.5-2.1V8z',
  share: 'M18 16.1c-.8 0-1.4.3-2 .8l-7.1-4.2c.1-.2.1-.5.1-.7s0-.5-.1-.7L16 7.2a3 3 0 1 0-1-2.2c0 .2 0 .5.1.7L8 9.8A3 3 0 1 0 8 14.2l7.1 4.2c-.1.2-.1.4-.1.6a2.9 2.9 0 1 0 2.9-2.9z',
  stop: 'M6 6h12v12H6z',
  upload: 'M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z',
};
const ico = (n, extra = '') => `<svg viewBox="0 0 24 24" ${extra}><path d="${P[n] || ''}"/></svg>`;

/* ------------------------------------------------------------------ utilità */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function fmt(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
const fmtMs = ms => fmt((ms || 0) / 1000);
function fmtSize(b) {
  if (!b) return '';
  if (b > 1073741824) return (b / 1073741824).toFixed(2).replace('.', ',') + ' GB';
  if (b > 1048576) return (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  return Math.round(b / 1024) + ' KB';
}
const speedTxt = r => (String(r).replace('.', ',')) + 'x';
const isUrl = s => /^(https?|rtsp|rtmp|mms):\/\//i.test(s);
const load = (k, d) => { try { const v = localStorage.getItem('g77v.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('g77v.' + k, JSON.stringify(v)); } catch (e) { /* spazio pieno */ } };
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* */ } };

/* ------------------------------------------------------------------ impostazioni */
const DEF = {
  theme: 'dark', repeat: 0, shuffle: false, resume: true, autoRotate: true, autoPip: true, gestures: true,
  skip: 10, vis: 0, subk: 1, bgVideo: false, sortV: 'date', sortA: 'title', vFolder: '', aSeg: 'songs',
  keepSpeed: false, speed: 1, eqOn: false, eqGains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], eqPreset: 'Normale',
};
const S = Object.assign({}, DEF, load('set', {}));
const saveSet = () => save('set', S);

/* ------------------------------------------------------------------ stato */
const lib = { video: [], audio: [], loaded: false };
let queue = load('queue', []);            // [{uri,title,sub,dur,kind,size,folder,artist,album}]
let cur = load('cur', -1);
let resumeMap = load('resume', {});
let bookmarks = load('bm', {});
let recent = load('recent', []);
let saved = load('playlists', {});
const thumbs = new Map();
let view = 'video', query = '', group = null;
let hist = [];
let wantOpen = false;
let ab = [null, null];
let subs = null, subDelay = 0, subsOn = true;
let sleep = null, sleepTimer = 0;
let inPip = false, locked = false, rot = 'auto', aspect = 0;
let uiTimer = 0, lastSaveResume = 0, pendingSeek = null;
let media = $('mA');
const mA = $('mA'), mB = $('mB');

/* ------------------------------------------------------------------ splash */
(function splash() {
  const by = $('by');
  [...AUTHOR].forEach((ch, i) => {
    const s = document.createElement('span');
    if (ch === ' ') s.className = 'sp';
    s.textContent = ch === ' ' ? ' ' : ch;
    s.style.animationDelay = (0.75 + i * 0.045) + 's';
    by.appendChild(s);
  });
  setTimeout(() => by.classList.add('glow'), 1500);
  setTimeout(() => { by.innerHTML = AUTHOR; by.classList.add('glow'); }, 1520);
  setTimeout(() => $('splash').classList.add('out'), 2600);
  setTimeout(() => $('splash').remove(), 3300);
})();

/* ------------------------------------------------------------------ sottotitoli */
function tsMs(s) {
  const m = s.trim().replace(',', '.').match(/(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/);
  if (!m) return null;
  return ((+(m[1] || 0)) * 3600 + (+m[2]) * 60 + parseFloat(m[3])) * 1000;
}
function cleanTags(t) {
  return t.replace(/\{\\[^}]*\}/g, '').replace(/<[^>]+>/g, '').replace(/\\N/gi, '\n').replace(/\\h/g, ' ').trim();
}
function parseSubs(text) {
  const cues = [];
  text = text.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  if (/^\s*\[Script Info\]/i.test(text) || /^Dialogue:/m.test(text)) {
    let fmtCols = null;
    for (const line of text.split('\n')) {
      if (/^Format:/i.test(line) && !fmtCols) fmtCols = line.slice(7).split(',').map(x => x.trim().toLowerCase());
      if (!/^Dialogue:/i.test(line)) continue;
      const cols = fmtCols || ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
      const parts = line.slice(9).split(',');
      const head = parts.slice(0, cols.length - 1), body = parts.slice(cols.length - 1).join(',');
      const a = tsMs(head[cols.indexOf('start')] || ''), b = tsMs(head[cols.indexOf('end')] || '');
      const t = cleanTags(body);
      if (a != null && b != null && t) cues.push([a, b, t]);
    }
  } else {
    for (const block of text.split(/\n\s*\n/)) {
      const lines = block.split('\n');
      const k = lines.findIndex(l => l.includes('-->'));
      if (k < 0) continue;
      const [x, y] = lines[k].split('-->');
      const a = tsMs(x), b = tsMs((y || '').trim().split(/\s+/)[0]);
      const t = cleanTags(lines.slice(k + 1).join('\n'));
      if (a != null && b != null && t) cues.push([a, b, t]);
    }
  }
  cues.sort((p, q) => p[0] - q[0]);
  return cues;
}
function subAt(ms) {
  if (!subs || !subs.cues.length) return '';
  const c = subs.cues;
  let lo = 0, hi = c.length - 1, i = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (c[mid][0] <= ms) { i = mid; lo = mid + 1; } else hi = mid - 1; }
  const out = [];
  for (let j = i; j >= 0 && j > i - 6; j--) if (c[j][0] <= ms && ms < c[j][1]) out.unshift(c[j][2]);
  return out.join('\n');
}
function setSubs(name, text) {
  const cues = parseSubs(text || '');
  if (!cues.length) { toast('Nessun sottotitolo riconosciuto nel file'); return; }
  subs = { name, cues };
  subDelay = 0;
  subsOn = true;
  updateCC();
  osd(ico('cc') + 'Sottotitoli: ' + esc(name));
}

/* ------------------------------------------------------------------ playlist file */
function parsePlaylist(text, baseName) {
  const out = [];
  text = text.replace(/\r\n?/g, '\n');
  if (/^\s*\[playlist\]/i.test(text)) {
    const files = {}, titles = {};
    for (const l of text.split('\n')) {
      let m = l.match(/^File(\d+)=(.+)$/i);
      if (m) files[m[1]] = m[2].trim();
      m = l.match(/^Title(\d+)=(.+)$/i);
      if (m) titles[m[1]] = m[2].trim();
    }
    Object.keys(files).sort((a, b) => a - b).forEach(k => out.push({ uri: files[k], title: titles[k] }));
  } else {
    let title = null;
    for (const l of text.split('\n').map(x => x.trim())) {
      if (!l) continue;
      if (l.startsWith('#EXTINF')) { title = l.split(',').slice(1).join(',').trim() || null; continue; }
      if (l.startsWith('#')) continue;
      out.push({ uri: l, title });
      title = null;
    }
  }
  return out.filter(x => isUrl(x.uri) || /^content:|^file:/.test(x.uri)).map(x => mkItem({
    uri: x.uri, title: x.title || x.uri.split('/').pop() || x.uri,
    kind: AEXT.test(x.uri) ? 'audio' : (VEXT.test(x.uri) ? 'video' : 'stream'), sub: baseName || '',
  }));
}

function mkItem(o) {
  return {
    uri: o.uri, title: o.title || o.name || '?', kind: o.kind || 'video', dur: o.dur || 0, size: o.size || 0,
    folder: o.folder || '', artist: o.artist || '', album: o.album || '', sub: o.sub || '', date: o.date || 0,
  };
}
const itemSub = it => it.kind === 'audio'
  ? ([it.artist, it.album].filter(Boolean).join(' · ') || it.folder || 'Audio')
  : (it.kind === 'stream' ? 'Flusso di rete' : [it.folder, fmtSize(it.size)].filter(Boolean).join(' · '));

/* ------------------------------------------------------------------ libreria */
function loadLibrary() {
  if (!A) { renderView(); return; }
  if (!A.hasPerm()) { lib.loaded = false; renderView(); return; }
  try {
    lib.video = JSON.parse(A.library('video')).map(mkItem);
    lib.audio = JSON.parse(A.library('audio')).map(mkItem);
  } catch (e) { lib.video = []; lib.audio = []; }
  lib.loaded = true;
  lib.time = Date.now();
  renderView();
}

function sortItems(arr, how) {
  const a = arr.slice();
  const by = {
    date: (x, y) => (y.date || 0) - (x.date || 0),
    title: (x, y) => x.title.localeCompare(y.title, 'it', { numeric: true, sensitivity: 'base' }),
    titleZ: (x, y) => y.title.localeCompare(x.title, 'it', { numeric: true, sensitivity: 'base' }),
    dur: (x, y) => (y.dur || 0) - (x.dur || 0),
    size: (x, y) => (y.size || 0) - (x.size || 0),
    artist: (x, y) => (x.artist || '~').localeCompare(y.artist || '~', 'it') || x.title.localeCompare(y.title, 'it'),
  }[how];
  return by ? a.sort(by) : a;
}
const matchQ = it => !query || (it.title + ' ' + it.artist + ' ' + it.album + ' ' + it.folder).toLowerCase().includes(query);

/* ------------------------------------------------------------------ rendering viste */
const TITLES = { video: 'Video', music: 'Musica', list: 'In coda', more: 'Altro' };
function setView(v) {
  view = v;
  group = null;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  ['video', 'music', 'list', 'more'].forEach(k => $('v-' + k).classList.toggle('hidden', k !== v));
  $('vtitle').textContent = TITLES[v];
  renderView();
  $('v-' + v).scrollTop = 0;
}
function renderView() {
  ({ video: renderVideo, music: renderMusic, list: renderQueue, more: renderMore })[view]();
}

function permCard(kind) {
  return `<div class="empty">${ico(kind === 'video' ? 'video' : 'music')}
    <div><b>Consenti l'accesso a ${kind === 'video' ? 'video' : 'musica'}</b></div>
    <div style="margin:8px 0 14px">G77 Video ha bisogno del permesso per mostrarti i file del telefono.</div>
    <button class="btn" data-act="perm">Consenti accesso</button>
    <div><button class="btn gray" data-act="pick">${ico('folder')}Scegli file</button></div></div>`;
}
function browserCard(kind) {
  return `<div class="empty">${ico(kind === 'video' ? 'video' : 'music')}
    <div><b>Apri i tuoi ${kind === 'video' ? 'video' : 'brani'}</b></div>
    <div style="margin:8px 0 14px">Scegli file o un'intera cartella, oppure trascinali qui.</div>
    <button class="btn" data-act="pick">${ico('add')}Apri file</button>
    <button class="btn gray" data-act="dir">${ico('folder')}Apri cartella</button></div>`;
}

function rowHtml(it, i, opts = {}) {
  const p = resumeMap[it.uri], prog = p && it.dur ? clamp(p / it.dur * 100, 0, 100) : 0;
  const isCur = queue[cur] && queue[cur].uri === it.uri;
  const th = thumbs.get(it.uri);
  const thStyle = th ? ` style="background-image:url('${th}')"` : '';
  const isV = it.kind === 'video';
  const lead = opts.num != null ? `<div class="num">${opts.num}</div>` : '';
  return `<div class="row${isCur ? ' cur' : ''}" data-i="${i}" data-uri="${esc(it.uri)}">
    ${opts.handle ? `<div class="handle">${ico('drag')}</div>` : ''}${lead}
    <div class="th${isV ? '' : ' sq'}" data-th="${isV ? 'v' : 'a'}"${thStyle}>${th ? '' : ico(isV ? 'video' : (it.kind === 'stream' ? 'link' : 'music'))}
      ${isV && it.dur ? `<span class="d">${fmtMs(it.dur)}</span>` : ''}${prog ? `<i class="pg" style="width:${prog}%"></i>` : ''}</div>
    <div class="tx"><div class="t1">${esc(it.title)}</div><div class="t2">${esc(opts.sub || itemSub(it))}${!isV && it.dur ? ' · ' + fmtMs(it.dur) : ''}</div></div>
    <button class="more" data-more="${i}">${ico('more')}</button></div>`;
}

let visList = [];           // elementi mostrati nella vista corrente (per "tocca e riproduci")
function renderVideo() {
  const el = $('v-video');
  if (A && !A.hasPerm()) { el.innerHTML = permCard('video'); return; }
  if (!A && !lib.video.length) { el.innerHTML = browserCard('video'); return; }
  const folders = [...new Set(lib.video.map(x => x.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  if (S.vFolder && !folders.includes(S.vFolder)) S.vFolder = '';
  visList = sortItems(lib.video.filter(x => (!S.vFolder || x.folder === S.vFolder) && matchQ(x)), S.sortV);
  let h = '';
  if (folders.length > 1) {
    h += `<div class="chips"><button class="chip${S.vFolder ? '' : ' on'}" data-folder="">Tutti · ${lib.video.length}</button>` +
      folders.map(f => `<button class="chip${S.vFolder === f ? ' on' : ''}" data-folder="${esc(f)}">${esc(f)}</button>`).join('') + '</div>';
  }
  const cont = Object.keys(resumeMap).length && !query && !S.vFolder
    ? lib.video.filter(x => resumeMap[x.uri]).slice(0, 8) : [];
  if (cont.length) {
    h += `<div class="section">Continua a guardare</div>` + cont.map(it => rowHtml(it, 'c' + lib.video.indexOf(it))).join('');
    h += `<div class="section">Tutti i video</div>`;
  }
  h += `<div class="count">${visList.length} video${A ? '' : ' · <a href="#" data-act="pick" style="color:var(--acc)">aggiungi</a>'}</div>`;
  h += visList.map((it, i) => rowHtml(it, i)).join('') || `<div class="empty">Nessun video trovato</div>`;
  el.innerHTML = h;
  lazyThumbs(el);
}

function renderMusic() {
  const el = $('v-music');
  if (A && !A.hasPerm()) { el.innerHTML = permCard('audio'); return; }
  if (!A && !lib.audio.length) { el.innerHTML = browserCard('audio'); return; }
  const songs = lib.audio.filter(matchQ);
  let h = `<div class="seg">${[['songs', 'Brani'], ['albums', 'Album'], ['artists', 'Artisti'], ['folders', 'Cartelle']]
    .map(([k, l]) => `<button data-seg="${k}" class="${S.aSeg === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (S.aSeg === 'songs' || group) {
    let list = songs, title = '';
    if (group) {
      const key = { albums: 'album', artists: 'artist', folders: 'folder' }[S.aSeg];
      list = songs.filter(x => (x[key] || 'Sconosciuto') === group);
      title = group;
      list = S.aSeg === 'albums' ? list : sortItems(list, S.sortA);
    } else list = sortItems(list, S.sortA);
    visList = list;
    if (group) h += `<div class="grouphead"><button class="ib" data-act="ungroup">${ico('back')}</button><h3>${esc(title)}</h3></div>`;
    h += `<div class="bar"><button class="btn" data-act="playall">${ico('play')}Riproduci</button>
      <button class="btn gray" data-act="shuffleall">${ico('shuffle')}Casuale</button></div>`;
    h += `<div class="count">${list.length} brani · ${fmtMs(list.reduce((s, x) => s + (x.dur || 0), 0))}</div>`;
    h += list.map((it, i) => rowHtml(it, i)).join('') || `<div class="empty">Nessun brano trovato</div>`;
  } else {
    const key = { albums: 'album', artists: 'artist', folders: 'folder' }[S.aSeg];
    const map = new Map();
    for (const s of songs) { const k = s[key] || 'Sconosciuto'; if (!map.has(k)) map.set(k, []); map.get(k).push(s); }
    const keys = [...map.keys()].sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' }));
    visList = [];
    h += `<div class="count">${keys.length} ${({ albums: 'album', artists: 'artisti', folders: 'cartelle' })[S.aSeg]}</div>`;
    h += keys.map(k => {
      const arr = map.get(k), first = arr[0], th = thumbs.get(first.uri);
      const sub = S.aSeg === 'albums' ? (first.artist || '') + ' · ' + arr.length + ' brani' : arr.length + ' brani';
      return `<div class="row" data-group="${esc(k)}" data-uri="${esc(first.uri)}">
        <div class="th sq" data-th="a"${th ? ` style="background-image:url('${th}')"` : ''}>${th ? '' : ico(S.aSeg === 'folders' ? 'folder' : 'music')}</div>
        <div class="tx"><div class="t1">${esc(k)}</div><div class="t2">${esc(sub)}</div></div></div>`;
    }).join('');
  }
  el.innerHTML = h;
  lazyThumbs(el);
}

function renderQueue() {
  const el = $('v-list');
  if (!queue.length) {
    el.innerHTML = `<div class="empty">${ico('list')}<div><b>La coda è vuota</b></div>
      <div style="margin:8px 0 14px">Tocca un video o un brano per iniziare, oppure aggiungi file e indirizzi di rete.</div>
      <button class="btn" data-act="pick">${ico('add')}Aggiungi file</button>
      <button class="btn gray" data-act="url">${ico('link')}Indirizzo di rete</button></div>`;
    return;
  }
  const tot = queue.reduce((s, x) => s + (x.dur || 0), 0);
  let h = `<div class="bar">
    <button class="btn gray" data-act="pick">${ico('add')}Aggiungi</button>
    <button class="btn gray" data-act="qsort">${ico('sort')}Ordina</button>
    <button class="btn gray" data-act="qsave">${ico('save')}Salva</button>
    <button class="btn gray" data-act="qclear">${ico('trash')}Svuota</button></div>
    <div class="count">${queue.length === 1 ? '1 elemento' : queue.length + ' elementi'}${tot ? ' · ' + fmtMs(tot) : ''} · tieni premuto ≡ per spostare</div>`;
  const vis = queue.map((it, i) => [it, i]).filter(([it]) => matchQ(it));
  h += vis.map(([it, i]) => rowHtml(it, i, { handle: !query, num: i + 1 })).join('');
  el.innerHTML = h;
  visList = queue;
  lazyThumbs(el);
}

function sw(on) { return `<span class="switch${on ? ' on' : ''}"></span>`; }
function renderMore() {
  const el = $('v-more');
  const pls = Object.keys(saved);
  const rec = recent.filter(r => r && r.uri).slice(0, 8);
  el.innerHTML = `
  <div class="section">Apri</div>
  <div class="card">
    <div class="row" data-act="pick">${ico('folder', 'class="lead"')}<div class="tx"><div class="t1">Apri file</div><div class="t2">Video, musica e playlist M3U / PLS</div></div></div>
    ${A ? '' : `<div class="row" data-act="dir">${ico('folder', 'class="lead"')}<div class="tx"><div class="t1">Apri cartella</div></div></div>`}
    <div class="row" data-act="url">${ico('link', 'class="lead"')}<div class="tx"><div class="t1">Indirizzo di rete</div><div class="t2">Video online, radio e flussi http / https</div></div></div>
  </div>
  ${rec.length ? `<div class="section">Recenti</div><div class="card">${rec.map((r, i) =>
    `<div class="row" data-recent="${i}">${ico('history', 'class="lead"')}<div class="tx"><div class="t1">${esc(r.title)}</div><div class="t2">${esc(itemSub(r))}</div></div></div>`).join('')}
    <div class="row" data-act="clearrecent">${ico('trash', 'class="lead"')}<div class="tx"><div class="t1">Cancella i recenti</div></div></div></div>` : ''}
  <div class="section">Playlist salvate</div>
  <div class="card">${pls.length ? pls.map(n =>
    `<div class="row" data-pl="${esc(n)}">${ico('list', 'class="lead"')}<div class="tx"><div class="t1">${esc(n)}</div><div class="t2">${saved[n].length === 1 ? '1 elemento' : saved[n].length + ' elementi'}</div></div>
     <button class="more" data-pldel="${esc(n)}">${ico('trash')}</button></div>`).join('')
    : `<div class="row"><div class="tx"><div class="t2">Nessuna. Dalla scheda "In coda" premi Salva.</div></div></div>`}</div>
  <div class="section">Riproduzione</div>
  <div class="card">
    <div class="row" data-tog="resume"><div class="tx"><div class="t1">Riprendi dal punto lasciato</div></div>${sw(S.resume)}</div>
    <div class="row" data-tog="keepSpeed"><div class="tx"><div class="t1">Ricorda la velocità</div></div>${sw(S.keepSpeed)}</div>
    <div class="row" data-act="skip"><div class="tx"><div class="t1">Salto con doppio tocco</div></div><span class="val">${S.skip} s</span></div>
    <div class="row" data-act="sleep"><div class="tx"><div class="t1">Timer di spegnimento</div></div><span class="val">${sleepLabel()}</span></div>
    <div class="row" data-act="eq"><div class="tx"><div class="t1">Equalizzatore</div></div><span class="val">${S.eqOn ? 'attivo' : 'spento'}</span></div>
  </div>
  <div class="section">Video</div>
  <div class="card">
    ${A ? `<div class="row" data-tog="autoRotate"><div class="tx"><div class="t1">Rotazione automatica</div><div class="t2">Gira in orizzontale i video larghi</div></div>${sw(S.autoRotate)}</div>
    <div class="row" data-tog="autoPip"><div class="tx"><div class="t1">Picture-in-picture uscendo</div><div class="t2">Il video continua in una finestrella</div></div>${sw(S.autoPip)}</div>
    <div class="row" data-tog="gestures"><div class="tx"><div class="t1">Gesti volume e luminosità</div><div class="t2">Scorri a destra (volume) o a sinistra (luce)</div></div>${sw(S.gestures)}</div>` : ''}
    <div class="row" data-tog="bgVideo"><div class="tx"><div class="t1">Audio del video in background</div><div class="t2">Continua ad ascoltare a schermo spento</div></div>${sw(S.bgVideo)}</div>
    <div class="row" data-act="subk"><div class="tx"><div class="t1">Dimensione sottotitoli</div></div><span class="val">${Math.round(S.subk * 100)}%</span></div>
  </div>
  <div class="section">Aspetto</div>
  <div class="card">
    <div class="row" data-tog="light"><div class="tx"><div class="t1">Tema chiaro</div></div>${sw(S.theme === 'light')}</div>
    <div class="row" data-act="vis"><div class="tx"><div class="t1">Visualizzatore musica</div></div><span class="val">${VIS[S.vis]}</span></div>
  </div>
  <div class="section">Informazioni</div>
  <div class="card">
    ${A ? '' : `<div class="row" data-act="keys">${ico('info', 'class="lead"')}<div class="tx"><div class="t1">Scorciatoie da tastiera</div></div></div>`}
    <div class="row" data-act="about">${ico('info', 'class="lead"')}<div class="tx"><div class="t1">G77 Video ${VERSION}</div><div class="t2">${AUTHOR} · G77 Corp</div></div></div>
  </div>
  ${A ? `<div style="padding:20px 16px"><button class="btn gray" style="width:100%" data-act="exit">${ico('close')}Chiudi G77 Video</button></div>` : ''}`;
}

/* miniature caricate solo quando la riga è visibile */
let thumbObs = null;
function lazyThumbs(root) {
  if (!A) return;
  if (!thumbObs) {
    thumbObs = new IntersectionObserver(ents => {
      for (const e of ents) {
        if (!e.isIntersecting) continue;
        const row = e.target.closest('.row'), uri = row && row.dataset.uri;
        thumbObs.unobserve(e.target);
        if (!uri || thumbs.has(uri)) continue;
        thumbs.set(uri, '');
        A.thumb(uri, e.target.dataset.th === 'a');
      }
    }, { rootMargin: '300px' });
  }
  root.querySelectorAll('.th[data-th]').forEach(t => {
    const u = t.closest('.row').dataset.uri;
    if (u && !thumbs.has(u) && !/^https?:/.test(u)) thumbObs.observe(t);
  });
}

/* ------------------------------------------------------------------ coda e riproduzione */
const saveQueue = () => { save('queue', queue.filter(x => !String(x.uri).startsWith('blob:'))); save('cur', cur); };
function playList(list, idx, shuffled) {
  queue = list.map(x => Object.assign({}, x));
  if (shuffled) {
    S.shuffle = true;
    saveSet();
    idx = Math.floor(Math.random() * queue.length);
  }
  hist = [];
  playIndex(idx);
}
function enqueue(items, mode) {           // mode: 'end' | 'next' | 'play'
  if (!items.length) return;
  if (mode === 'next' && cur >= 0) queue.splice(cur + 1, 0, ...items);
  else if (mode === 'play' && cur >= 0) { queue.splice(cur + 1, 0, ...items); playIndex(cur + 1); return; }
  else queue.push(...items);
  saveQueue();
  if (mode === 'play' || cur < 0 || !media.src) playIndex(queue.indexOf(items[0]));
  else toast(items.length === 1 ? 'Aggiunto alla coda' : `${items.length} elementi aggiunti alla coda`);
  if (view === 'list') renderQueue();
}

function useGraph(uri) {   // nel browser i file locali passano per Web Audio (equalizzatore e spettro veri)
  return !A && String(uri).startsWith('blob:') && !!(window.AudioContext || window.webkitAudioContext);
}

function playIndex(i, startAt) {
  if (i < 0 || i >= queue.length) return;
  saveResumeNow();
  const it = queue[i];
  cur = i;
  hist.push(i);
  if (hist.length > 200) hist.shift();
  ab = [null, null];
  updateAB();
  subs = null;
  subDelay = 0;
  $('subs').textContent = '';
  updateCC();
  const nm = useGraph(it.uri) ? mB : mA;
  if (nm !== media) { media.pause(); media.removeAttribute('src'); media.load(); }
  media = nm;
  mA.classList.toggle('hidden', media !== mA);
  mB.classList.toggle('hidden', media !== mB);
  if (media === mB) ensureGraph();
  media.src = it.uri;
  pendingSeek = startAt != null ? startAt : (S.resume && resumeMap[it.uri] ? resumeMap[it.uri] / 1000 : null);
  media.playbackRate = S.keepSpeed ? S.speed : 1;
  if (!S.keepSpeed) S.speed = 1;
  updateSpeed();
  const p = media.play();
  if (p && p.catch) p.catch(() => { /* richiede un tocco */ });
  pushRecent(it);
  saveQueue();
  showTrack();
  wantOpen = true;
  if (it.kind === 'video' || it.kind === 'stream') openPlayer();
  refreshRows();
}

function pushRecent(it) {
  if (String(it.uri).startsWith('blob:')) return;
  recent = [it, ...recent.filter(r => r.uri !== it.uri)].slice(0, 30);
  save('recent', recent);
}

function isVideoNow() {
  const it = queue[cur];
  if (!it) return false;
  if (media.videoWidth > 0) return true;
  return it.kind === 'video' && media.readyState < 1;
}

function showTrack() {
  const it = queue[cur];
  if (!it) return;
  const sub = itemSub(it);
  $('pT1').textContent = it.title;
  $('pT2').textContent = sub;
  $('artT1').textContent = it.title;
  $('artT2').textContent = it.kind === 'audio' ? ([it.artist, it.album].filter(Boolean).join(' — ') || AUTHOR) : sub;
  $('miniT1').textContent = it.title;
  $('miniT2').textContent = sub;
  $('mini').classList.remove('hidden');
  const th = thumbs.get(it.uri);
  setCover(th || '');
  if (A && it.kind === 'audio' && !th && !/^https?:/.test(it.uri)) { thumbs.set(it.uri, ''); A.thumb(it.uri, true); }
  layoutStage();
  notify();
}
function setCover(url) {
  const c = $('cover'), bg = $('artBg'), mt = $('miniTh');
  if (url) {
    c.style.backgroundImage = `url('${url}')`; c.innerHTML = '';
    bg.style.backgroundImage = `url('${url}')`; bg.style.opacity = 1;
    mt.style.backgroundImage = `url('${url}')`; mt.innerHTML = '';
  } else {
    c.style.backgroundImage = ''; c.innerHTML = '<img src="icon.png" alt="">';
    bg.style.opacity = 0;
    mt.style.backgroundImage = ''; mt.innerHTML = ico(queue[cur] && queue[cur].kind === 'audio' ? 'music' : 'video');
  }
}
function layoutStage() {
  const v = isVideoNow();
  $('art').classList.toggle('hidden', v);
  $('pPip').classList.toggle('hidden', !v);
  $('pRot').classList.toggle('hidden', !v || !A);
  $('pAsp').classList.toggle('hidden', !v);
  $('pLock').classList.toggle('hidden', !v);
  if (A) A.setAutoPip(v && S.autoPip && !media.paused);
}

function togglePlay() {
  if (!media.src) { if (queue.length) playIndex(Math.max(0, cur)); else setView('video'); return; }
  if (media.paused) {
    if (isVideoNow() && !$('player').classList.contains('open')) openPlayer();
    if (media.ended) media.currentTime = 0;
    resumeGraph();
    media.play().catch(() => {});
  } else media.pause();
}
function next(auto) {
  const n = queue.length;
  if (!n) return;
  if (auto && S.repeat === 2) { media.currentTime = 0; media.play().catch(() => {}); return; }
  let j;
  if (S.shuffle && n > 1) {
    do { j = Math.floor(Math.random() * n); } while (j === cur);
  } else {
    j = cur + 1;
    if (j >= n) {
      if (S.repeat === 1 || !auto) j = 0;
      else { media.pause(); if (sleep && sleep.mode === 'list') sleepFire(); return; }
    }
  }
  playIndex(j, 0);
}
function prev() {
  if (!queue.length) return;
  if (media.currentTime > 4) { media.currentTime = 0; return; }
  if (S.shuffle && hist.length > 1) {
    hist.pop();
    const j = hist.pop();
    if (j != null && j < queue.length) { playIndex(j, 0); return; }
  }
  playIndex((cur - 1 + queue.length) % queue.length, 0);
}
function seekBy(sec, quiet) {
  if (!media.src || !isFinite(media.duration || 0)) return;
  const t = clamp(media.currentTime + sec, 0, Math.max(0, (media.duration || 0) - 0.2));
  media.currentTime = t;
  if (!quiet) osd(ico(sec > 0 ? 'fwd' : 'rew') + fmt(t) + ' / ' + fmt(media.duration));
}
function setSpeed(r) {
  S.speed = r;
  media.playbackRate = r;
  saveSet();
  updateSpeed();
  osd(ico('speed') + 'Velocità ' + speedTxt(r));
}
function speedStep(d) {
  let i = SPEEDS.findIndex(x => Math.abs(x - S.speed) < 0.01);
  if (i < 0) i = 3;
  setSpeed(SPEEDS[clamp(i + d, 0, SPEEDS.length - 1)]);
}
function updateSpeed() {
  const b = $('pSpeed');
  b.textContent = speedTxt(S.speed);
  b.classList.toggle('on', Math.abs(S.speed - 1) > 0.01);
}
function abLoop() {
  if (!media.src) return;
  const t = media.currentTime;
  if (ab[0] == null) { ab = [t, null]; osd('Punto A: ' + fmt(t)); }
  else if (ab[1] == null && t > ab[0] + 0.3) { ab[1] = t; media.currentTime = ab[0]; osd(`Ripetizione A-B: ${fmt(ab[0])} → ${fmt(t)}`); }
  else { ab = [null, null]; osd('Ripetizione A-B disattivata'); }
  updateAB();
}
function updateAB() {
  $('pAB').classList.toggle('on', ab[0] != null);
  $('pAB').textContent = ab[0] == null ? 'A-B' : (ab[1] == null ? 'A-…' : 'A-B ✓');
  const el = $('sAB'), d = media.duration;
  if (ab[0] != null && ab[1] != null && d) {
    el.classList.remove('hidden');
    el.style.left = (ab[0] / d * 100) + '%';
    el.style.width = ((ab[1] - ab[0]) / d * 100) + '%';
  } else el.classList.add('hidden');
}
function toggleShuffle() {
  S.shuffle = !S.shuffle; saveSet(); updateModes();
  osd(ico('shuffle') + 'Casuale ' + (S.shuffle ? 'attivo' : 'disattivato'));
}
function cycleRepeat() {
  S.repeat = (S.repeat + 1) % 3; saveSet(); updateModes();
  osd(ico(S.repeat === 2 ? 'repeat1' : 'repeat') + ['Ripeti: spento', 'Ripeti tutta la coda', 'Ripeti il brano'][S.repeat]);
}
function updateModes() {
  $('pShuf').classList.toggle('on', S.shuffle);
  $('pRep').innerHTML = ico(S.repeat === 2 ? 'repeat1' : 'repeat');
  $('pRep').classList.toggle('on', S.repeat > 0);
}

/* riprendi dal punto */
function saveResumeNow() {
  const it = queue[cur];
  if (!it || !media.src || String(it.uri).startsWith('blob:')) return;
  const t = media.currentTime, d = media.duration;
  if (d > 120 && t > 15 && t < d - 20) resumeMap[it.uri] = Math.round(t * 1000);
  else delete resumeMap[it.uri];
  const keys = Object.keys(resumeMap);
  if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => delete resumeMap[k]);
  save('resume', resumeMap);
}

/* ------------------------------------------------------------------ eventi media */
function bindMedia(m) {
  const act = f => function (e) { if (m === media) f(e); };
  m.addEventListener('loadedmetadata', act(() => {
    const it = queue[cur];
    if (it && isFinite(m.duration) && m.duration > 0) {
      it.dur = Math.round(m.duration * 1000);
      if (m.videoWidth && it.kind !== 'video') it.kind = 'video';
      if (!m.videoWidth && it.kind === 'video' && m.duration) it.kind = 'audio';
      saveQueue();
    }
    if (pendingSeek && m.duration && pendingSeek < m.duration - 5) {
      m.currentTime = pendingSeek;
      osd(ico('history') + 'Ripreso da ' + fmt(pendingSeek) + ' · tocca ⏮ per l\'inizio', 2600);
    }
    pendingSeek = null;
    layoutStage();
    if (isVideoNow() && wantOpen) openPlayer();
    if (!isVideoNow() && wantOpen && queue[cur] && queue[cur].kind === 'stream') closePlayerIfAudio();
    wantOpen = false;
    applyOrientation();
    updateAB();
  }));
  m.addEventListener('timeupdate', act(() => {
    const t = m.currentTime;
    if (ab[0] != null && ab[1] != null && t >= ab[1]) m.currentTime = ab[0];
    if (subs && subsOn) $('subs').textContent = subAt(t * 1000 - subDelay);
    if (!seekDrag) drawSeek();
    const d = m.duration;
    $('miniPg').style.width = d ? (t / d * 100) + '%' : '0';
    if (Date.now() - lastSaveResume > 5000) { lastSaveResume = Date.now(); saveResumeNow(); }
  }));
  m.addEventListener('progress', act(drawSeek));
  m.addEventListener('play', act(onPlayState));
  m.addEventListener('pause', act(onPlayState));
  m.addEventListener('ended', act(() => {
    const it = queue[cur];
    if (it) { delete resumeMap[it.uri]; save('resume', resumeMap); }
    if (sleep && sleep.mode === 'track') { sleepFire(); return; }
    next(true);
  }));
  m.addEventListener('error', act(() => {
    if (!m.getAttribute('src')) return;
    const it = queue[cur];
    osd('Impossibile riprodurre questo file', 2600);
    toast('Formato non supportato: ' + (it ? it.title : ''));
    if (queue.length > 1 && cur < queue.length - 1) setTimeout(() => next(true), 1500);
  }));
  m.addEventListener('waiting', act(() => osd('Caricamento…', 900)));
}
bindMedia(mA);
bindMedia(mB);

function onPlayState() {
  const playing = !media.paused;
  const i = ico(playing ? 'pause' : 'play');
  $('pPlay').innerHTML = i;
  $('miniPlay').innerHTML = i;
  $('cover').classList.toggle('paused', !playing);
  if (A) A.keepScreenOn(playing && isVideoNow());
  layoutStage();
  if (!playing) saveResumeNow();
  if (playing) armUi();
  else showUi(true);
  notify();
}
function notify() {
  const it = queue[cur];
  if (!A || !it) return;
  try { A.nowPlaying(it.title, itemSub(it), !media.paused, true); } catch (e) { /* */ }
}

/* ------------------------------------------------------------------ barra di avanzamento */
let seekDrag = false;
function drawSeek(tOverride) {
  const d = media.duration || 0, t = tOverride != null ? tOverride : media.currentTime;
  const k = d ? clamp(t / d, 0, 1) : 0;
  $('sFil').style.width = (k * 100) + '%';
  $('sKnob').style.left = (k * 100) + '%';
  $('tCur').textContent = fmt(t);
  $('tTot').textContent = isFinite(d) && d ? (S.remain ? '-' + fmt(d - t) : fmt(d)) : (media.src ? '∞' : '0:00');
  try {
    const b = media.buffered;
    if (b.length && d) $('sBuf').style.width = (b.end(b.length - 1) / d * 100) + '%';
  } catch (e) { /* */ }
}
(function seekBar() {
  const w = $('seekwrap'), tip = $('seektip');
  const pos = e => { const r = w.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
  w.addEventListener('pointerdown', e => {
    if (!media.duration || !isFinite(media.duration)) return;
    seekDrag = true; w.classList.add('drag'); w.setPointerCapture(e.pointerId);
    move(e); armUi();
  });
  const move = e => {
    if (!seekDrag) return;
    const t = pos(e) * media.duration;
    drawSeek(t);
    tip.classList.remove('hidden');
    tip.textContent = fmt(t);
    tip.style.left = (pos(e) * 100) + '%';
  };
  w.addEventListener('pointermove', move);
  const up = e => {
    if (!seekDrag) return;
    seekDrag = false; w.classList.remove('drag'); tip.classList.add('hidden');
    media.currentTime = pos(e) * media.duration;
    armUi();
  };
  w.addEventListener('pointerup', up);
  w.addEventListener('pointercancel', () => { seekDrag = false; w.classList.remove('drag'); tip.classList.add('hidden'); });
  $('tTot').addEventListener('click', () => { S.remain = !S.remain; saveSet(); drawSeek(); });
})();

/* ------------------------------------------------------------------ lettore a schermo intero */
function openPlayer() {
  const p = $('player');
  if (p.classList.contains('open')) return;
  p.classList.add('open');
  showUi(true);
  if (A && isVideoNow()) { A.immersive(true); applyOrientation(); }
}
function closePlayerIfAudio() { /* un flusso solo audio (radio) resta nella pagina musica */ layoutStage(); }
function closePlayer() {
  const p = $('player');
  p.classList.remove('open');
  locked = false;
  p.classList.remove('locked');
  if (A) { A.immersive(false); A.orientation('auto'); }
  rot = 'auto';
  if (isVideoNow() && !S.bgVideo && !media.paused) { /* il video continua nel mini-player */ }
}
function applyOrientation() {
  if (!A || !$('player').classList.contains('open')) return;
  if (rot !== 'auto') { A.orientation(rot); return; }
  if (!isVideoNow()) { A.orientation('auto'); return; }
  const w = media.videoWidth, h = media.videoHeight;
  if (S.autoRotate && w && h) A.orientation(w > h * 1.05 ? 'landscape' : (h > w * 1.05 ? 'portrait' : 'sensor'));
  else A.orientation('sensor');
}
function cycleRot() {
  rot = { auto: 'landscape', landscape: 'portrait', portrait: 'auto' }[rot];
  A && A.orientation(rot === 'auto' ? 'sensor' : rot);
  if (rot === 'auto') applyOrientation();
  osd(ico('rotate') + ({ auto: 'Rotazione automatica', landscape: 'Bloccato in orizzontale', portrait: 'Bloccato in verticale' })[rot]);
}
function cycleAspect() {
  aspect = (aspect + 1) % 3;
  [mA, mB].forEach(v => { v.classList.toggle('fill', aspect === 1); v.classList.toggle('stretch', aspect === 2); });
  osd(ico('aspect') + ['Adatta allo schermo', 'Riempi lo schermo', 'Stira'][aspect]);
}
function setLock(on) {
  locked = on;
  $('player').classList.toggle('locked', on);
  $('lockbtn').innerHTML = ico(on ? 'lock' : 'unlock');
  osd(ico(on ? 'lock' : 'unlock') + (on ? 'Schermo bloccato · tocca il lucchetto' : 'Sbloccato'));
  showUi(true);
}
function showUi(stay) {
  $('player').classList.add('ui');
  document.documentElement.style.setProperty('--pbh', $('pbot').offsetHeight + 'px');
  clearTimeout(uiTimer);
  if (!stay) armUi();
}
function armUi() {
  clearTimeout(uiTimer);
  uiTimer = setTimeout(() => {
    if (!media.paused && isVideoNow() && !seekDrag && !$('sheet').classList.contains('show')) $('player').classList.remove('ui');
  }, 3200);
}
function hideUi() { clearTimeout(uiTimer); if (isVideoNow()) $('player').classList.remove('ui'); }

/* OSD */
let osdTimer = 0;
function osd(html, ms = 1300) {
  const o = $('osd');
  o.innerHTML = html;
  o.classList.add('show');
  clearTimeout(osdTimer);
  osdTimer = setTimeout(() => o.classList.remove('show'), ms);
}
function osdLevel(icon, k, label) {
  osd(ico(icon) + `<div class="lv"><i style="width:${Math.round(k * 100)}%"></i></div>${label}`, 900);
}

/* gesti: tocco, doppio tocco, scorrimento, pressione lunga */
(function gestures() {
  const g = $('gest');
  let st = null, lastTap = 0, lastX = 0, tapT = 0, longT = 0, longOn = false, prevRate = 1, ripT = 0, skipAcc = 0;
  g.addEventListener('pointerdown', e => {
    if (locked) { showUi(); return; }
    g.setPointerCapture(e.pointerId);
    const r = g.getBoundingClientRect();
    st = { x: e.clientX, y: e.clientY, t: Date.now(), w: r.width, h: r.height, mode: null, side: e.clientX < r.left + r.width / 2 ? 'l' : 'r',
      v0: A ? A.getVolume() : media.volume, b0: A ? A.getBrightness() : 1, t0: media.currentTime };
    clearTimeout(longT);
    longT = setTimeout(() => {
      if (st && !st.mode && !media.paused) { longOn = true; prevRate = media.playbackRate; media.playbackRate = 2; osd(ico('fwd') + '2x', 60000); vibrate(15); }
    }, 550);
  });
  g.addEventListener('pointermove', e => {
    if (!st || locked) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.mode && (Math.abs(dx) > 14 || Math.abs(dy) > 14)) {
      clearTimeout(longT);
      if (longOn) return;
      st.mode = Math.abs(dx) > Math.abs(dy) ? 'seek' : (st.side === 'r' ? 'vol' : 'bri');
      if (st.mode !== 'seek' && (!S.gestures && A)) st.mode = 'none';
      if (st.mode !== 'seek' && !A && st.mode === 'bri') st.mode = 'none';
      if (st.mode === 'seek' && (!media.duration || !isFinite(media.duration))) st.mode = 'none';
    }
    if (st.mode === 'vol') {
      const v = clamp(st.v0 - dy / (st.h * 0.7), 0, 1);
      const real = A ? A.setVolume(v) : (media.volume = v, v);
      osdLevel('vol', real, Math.round(real * 100) + '%');
    } else if (st.mode === 'bri') {
      const b = clamp(st.b0 - dy / (st.h * 0.7), 0.01, 1);
      A.brightness(b);
      osdLevel('sun', b, Math.round(b * 100) + '%');
    } else if (st.mode === 'seek') {
      const d = media.duration, delta = dx / st.w * Math.min(d, 600) * 0.9;
      st.target = clamp(st.t0 + delta, 0, d);
      osd(`${fmt(st.target)} / ${fmt(d)}<span style="opacity:.7;margin-left:6px">${delta >= 0 ? '+' : '−'}${fmt(Math.abs(delta))}</span>`, 900);
      drawSeek(st.target);
    }
  });
  const end = e => {
    clearTimeout(longT);
    if (longOn) { longOn = false; media.playbackRate = prevRate; osd(speedTxt(prevRate), 600); st = null; return; }
    if (!st) return;
    const s = st; st = null;
    if (s.mode === 'seek' && s.target != null) { media.currentTime = s.target; return; }
    if (s.mode) return;
    if (Date.now() - s.t > 400) return;
    const now = Date.now(), x = e.clientX - g.getBoundingClientRect().left, third = s.w / 3;
    if (now - lastTap < 300 && Math.abs(e.clientX - lastX) < 120) {       // doppio tocco
      clearTimeout(tapT);
      if (!isVideoNow()) { togglePlay(); lastTap = 0; return; }
      if (x < third || x > 2 * third) {
        const dir = x < third ? -1 : 1;
        skipAcc = (now - ripT < 900 && Math.sign(skipAcc) === dir) ? skipAcc + dir * S.skip : dir * S.skip;
        ripT = now;
        seekBy(dir * S.skip, true);
        const rp = $(dir < 0 ? 'ripL' : 'ripR');
        rp.textContent = (dir < 0 ? '« ' : '') + Math.abs(skipAcc) + ' s' + (dir > 0 ? ' »' : '');
        rp.classList.add('show');
        clearTimeout(rp._t);
        rp._t = setTimeout(() => rp.classList.remove('show'), 650);
        lastTap = now;         // tocchi ripetuti continuano a saltare
      } else { togglePlay(); lastTap = 0; }
      return;
    }
    lastTap = now; lastX = e.clientX;
    tapT = setTimeout(() => {
      if ($('player').classList.contains('ui') && isVideoNow()) hideUi(); else showUi();
    }, 260);
  };
  g.addEventListener('pointerup', end);
  g.addEventListener('pointercancel', () => { clearTimeout(longT); if (longOn) { longOn = false; media.playbackRate = prevRate; } st = null; });
  g.addEventListener('wheel', e => {
    e.preventDefault();
    const v = clamp((A ? A.getVolume() : media.volume) + (e.deltaY < 0 ? 0.05 : -0.05), 0, 1);
    const real = A ? A.setVolume(v) : (media.volume = v, v);
    osdLevel('vol', real, Math.round(real * 100) + '%');
  }, { passive: false });
})();

/* ------------------------------------------------------------------ Web Audio (browser): equalizzatore e spettro */
let actx = null, analyser = null, eqNodes = [];
const EQF = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const EQ_PRESETS = {
  'Normale': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'Bassi potenti': [7, 6, 5, 3, 1, 0, 0, 0, 0, 0],
  'Rock': [5, 4, 3, 1, -1, -1, 1, 3, 4, 5], 'Pop': [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2],
  'Dance': [6, 5, 2, 0, 0, -2, -1, 0, 4, 5], 'Jazz': [3, 2, 1, 2, -1, -1, 0, 1, 2, 3],
  'Classica': [4, 3, 2, 1, -1, -1, 0, 2, 3, 4], 'Voce': [-2, -2, -1, 1, 4, 5, 4, 2, 0, -1],
  'Acuti brillanti': [0, 0, 0, 0, 0, 1, 2, 4, 6, 7], 'Cuffie': [4, 3, 1, 0, -1, 0, 1, 2, 3, 2],
};
function ensureGraph() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const src = actx.createMediaElementSource(mB);
    let node = src;
    eqNodes = EQF.map((f, i) => {
      const b = actx.createBiquadFilter();
      b.type = i === 0 ? 'lowshelf' : (i === EQF.length - 1 ? 'highshelf' : 'peaking');
      b.frequency.value = f; b.Q.value = 1.1;
      b.gain.value = S.eqOn ? (S.eqGains[i] || 0) : 0;
      node.connect(b); node = b; return b;
    });
    analyser = actx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.72;
    node.connect(analyser);
    analyser.connect(actx.destination);
  } catch (e) { actx = null; analyser = null; }
}
function resumeGraph() { if (actx && actx.state === 'suspended') actx.resume(); }
function applyEq() {
  if (A) return;
  eqNodes.forEach((b, i) => { b.gain.value = S.eqOn ? (S.eqGains[i] || 0) : 0; });
}

/* ------------------------------------------------------------------ visualizzatore */
const VIS = ['Barre', 'Barre a specchio', 'Onda', 'Cerchio'];
const NB = 48;
const vis = { lev: new Float32Array(NB), peak: new Float32Array(NB), t: 0 };
let fbuf = null, tbuf = null;
function drawVis() {
  requestAnimationFrame(drawVis);
  const cv = $('vis');
  if ($('art').classList.contains('hidden') || !$('player').classList.contains('open') || document.hidden) return;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const playing = !media.paused;
  vis.t += 1 / 60;
  const real = analyser && media === mB && playing;
  if (real) {
    if (!fbuf) { fbuf = new Uint8Array(analyser.frequencyBinCount); tbuf = new Uint8Array(analyser.fftSize); }
    analyser.getByteFrequencyData(fbuf);
    const n = fbuf.length, nyq = actx.sampleRate / 2;
    for (let i = 0; i < NB; i++) {
      const f0 = 40 * Math.pow(16000 / 40, i / NB), f1 = 40 * Math.pow(16000 / 40, (i + 1) / NB);
      const a = Math.floor(f0 / nyq * n), b = Math.max(a + 1, Math.floor(f1 / nyq * n));
      let m = 0;
      for (let k = a; k < b && k < n; k++) m = Math.max(m, fbuf[k]);
      vis.lev[i] += ((m / 255) - vis.lev[i]) * 0.5;
    }
  } else {
    for (let i = 0; i < NB; i++) {
      const x = i / NB;
      const target = playing ? (0.25 + 0.55 * Math.abs(Math.sin(vis.t * (1.3 + x * 2.1) + i * 0.7)) * (1 - x * 0.45)
        * (0.6 + 0.4 * Math.abs(Math.sin(vis.t * 0.9 + x * 5)))) : 0.04;
      vis.lev[i] += (target - vis.lev[i]) * 0.12;
    }
  }
  for (let i = 0; i < NB; i++) vis.peak[i] = Math.max(vis.lev[i], vis.peak[i] - 0.012);
  const grad = c.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, '#0a84ff'); grad.addColorStop(1, '#bf5af2');
  c.fillStyle = grad; c.strokeStyle = grad;
  const mode = S.vis;
  if (mode === 0 || mode === 1) {
    const bw = W / NB;
    for (let i = 0; i < NB; i++) {
      const h = Math.max(2, vis.lev[i] * (mode === 1 ? H / 2 : H));
      const x = i * bw + bw * 0.18, w = bw * 0.64;
      if (mode === 0) {
        c.fillRect(x, H - h, w, h);
        c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x, H - vis.peak[i] * H - 2, w, 2); c.fillStyle = grad;
      } else c.fillRect(x, H / 2 - h, w, h * 2);
    }
  } else if (mode === 2) {
    c.lineWidth = 2.4; c.beginPath();
    if (real) {
      analyser.getByteTimeDomainData(tbuf);
      const step = tbuf.length / W;
      for (let x = 0; x < W; x++) { const y = (tbuf[Math.floor(x * step)] / 128 - 1) * H * 0.45 + H / 2; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    } else {
      for (let x = 0; x <= W; x += 3) {
        const k = x / W, a = playing ? vis.lev[Math.floor(k * (NB - 1))] : 0.02;
        const y = H / 2 + Math.sin(k * 26 + vis.t * 7) * a * H * 0.42 * Math.sin(k * Math.PI);
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
    }
    c.stroke();
  } else {
    const cx = W / 2, cy = H / 2, R = H * 0.22;
    c.lineWidth = 2.2;
    for (let i = 0; i < NB; i++) {
      const ang = i / NB * Math.PI * 2 - Math.PI / 2, l = R + vis.lev[i] * H * 0.3;
      c.beginPath(); c.moveTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); c.lineTo(cx + Math.cos(ang) * l, cy + Math.sin(ang) * l); c.stroke();
    }
  }
}
requestAnimationFrame(drawVis);

/* ------------------------------------------------------------------ foglio (menu dal basso) */
let sheetClose = null;
function sheet(title, items, onClose) {
  const sh = $('sheet');
  let h = '<div class="grab"></div>' + (title ? `<h4>${esc(title)}</h4>` : '');
  items.forEach((it, i) => {
    if (it === '-') { h += '<div class="sep"></div>'; return; }
    if (it.html) { h += it.html; return; }
    h += `<button class="opt${it.dis ? ' dis' : ''}${it.red ? ' red' : ''}" data-o="${i}">${it.icon ? ico(it.icon) : ''}<span>${esc(it.label)}</span>${it.check ? '<span class="chk">✓</span>' : (it.val ? `<span class="chk" style="color:var(--fg2);font-weight:500">${esc(it.val)}</span>` : '')}</button>`;
  });
  sh.innerHTML = h;
  sh.onclick = e => {
    const b = e.target.closest('[data-o]');
    if (!b) return;
    const it = items[+b.dataset.o];
    if (!it.keep) closeSheet();
    if (it.fn) it.fn();
  };
  sheetClose = onClose || null;
  $('scrim').classList.add('show');
  sh.classList.add('show');
  sh.scrollTop = 0;
  if ($('player').classList.contains('open')) showUi(true);
  return sh;
}
function closeSheet() {
  $('sheet').classList.remove('show');
  $('scrim').classList.remove('show');
  if (sheetClose) { const f = sheetClose; sheetClose = null; f(); }
  if ($('player').classList.contains('open')) armUi();
}
$('scrim').addEventListener('click', closeSheet);

function promptSheet(title, placeholder, value, okLabel, cb) {
  const sh = sheet(title, [{ html: `<div class="pad"><input class="field" id="pIn" placeholder="${esc(placeholder)}" value="${esc(value || '')}" autocomplete="off"></div>
    <div class="bar"><button class="btn gray" id="pNo">Annulla</button><button class="btn" id="pOk">${esc(okLabel)}</button></div>` }]);
  const inp = sh.querySelector('#pIn');
  setTimeout(() => { inp.focus(); inp.select(); }, 250);
  const ok = () => { const v = inp.value.trim(); closeSheet(); if (v) cb(v); };
  sh.querySelector('#pOk').onclick = ok;
  sh.querySelector('#pNo').onclick = closeSheet;
  inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
}
function infoSheet(title, text) {
  sheet(title, [{ html: `<div class="pad"><pre>${esc(text)}</pre></div>` }, '-', { label: 'Chiudi', icon: 'close' }]);
}

/* ------------------------------------------------------------------ menu */
function itemMenu(it, fromQueue, qi) {
  const items = [
    { label: 'Riproduci', icon: 'play', fn: () => fromQueue ? playIndex(qi) : enqueue([mkItem(it)], 'play') },
    { label: 'Riproduci dopo', icon: 'playnext', fn: () => { if (fromQueue) { const x = queue.splice(qi, 1)[0]; if (qi < cur) cur--; queue.splice(cur + 1, 0, x); saveQueue(); renderQueue(); toast('Riprodotto dopo quello attuale'); } else enqueue([mkItem(it)], 'next'); } },
  ];
  if (!fromQueue) items.push({ label: 'Aggiungi alla coda', icon: 'add', fn: () => enqueue([mkItem(it)], 'end') });
  if (fromQueue) {
    items.push({ label: 'Sposta in cima', icon: 'upload', fn: () => moveQueue(qi, 0) });
    items.push({ label: 'Rimuovi dalla coda', icon: 'close', red: true, fn: () => removeFromQueue(qi) });
  }
  if (resumeMap[it.uri]) items.push({ label: 'Ricomincia dall\'inizio', icon: 'rew', fn: () => { delete resumeMap[it.uri]; save('resume', resumeMap); fromQueue ? playIndex(qi, 0) : enqueue([mkItem(it)], 'play'); } });
  items.push('-', { label: 'Informazioni', icon: 'info', fn: () => fileInfo(it) });
  sheet(it.title, items);
}
function fileInfo(it) {
  const lines = [
    'Titolo:     ' + it.title,
    it.artist ? 'Artista:    ' + it.artist : '', it.album ? 'Album:      ' + it.album : '',
    it.folder ? 'Cartella:   ' + it.folder : '', it.dur ? 'Durata:     ' + fmtMs(it.dur) : '',
    it.size ? 'Dimensione: ' + fmtSize(it.size) : '', 'Tipo:       ' + ({ video: 'Video', audio: 'Audio', stream: 'Flusso di rete' })[it.kind],
  ];
  if (queue[cur] && queue[cur].uri === it.uri && media.videoWidth) lines.push('Risoluzione: ' + media.videoWidth + ' × ' + media.videoHeight);
  if (resumeMap[it.uri]) lines.push('Ripresa da: ' + fmtMs(resumeMap[it.uri]));
  if (subs && queue[cur] && queue[cur].uri === it.uri) lines.push('Sottotitoli: ' + subs.name + ' (' + subs.cues.length + ' righe)');
  lines.push('', 'Indirizzo:', it.uri.startsWith('blob:') ? '(file aperto dal dispositivo)' : it.uri);
  infoSheet('Informazioni', lines.filter(x => x !== '').join('\n'));
}
function moveQueue(from, to) {
  if (from === to) return;
  const curItem = queue[cur];
  const x = queue.splice(from, 1)[0];
  queue.splice(to, 0, x);
  cur = curItem ? queue.indexOf(curItem) : -1;
  saveQueue();
  renderQueue();
}
function removeFromQueue(i) {
  const wasCur = i === cur;
  queue.splice(i, 1);
  if (i < cur) cur--;
  if (wasCur) {
    if (queue.length) { cur = Math.min(i, queue.length - 1); playIndex(cur, null); }
    else stopAll();
  }
  saveQueue();
  renderQueue();
}
function stopAll() {
  saveResumeNow();
  media.pause();
  media.removeAttribute('src');
  media.load();
  cur = -1;
  $('mini').classList.add('hidden');
  closePlayer();
  if (A) { A.nowPlaying('', '', false, false); A.keepScreenOn(false); }
}

function playerMenu() {
  const it = queue[cur];
  const v = isVideoNow();
  sheet(it ? it.title : 'G77 Video', [
    { label: 'Velocità', icon: 'speed', val: speedTxt(S.speed), fn: speedMenu },
    { label: 'Ripetizione A-B', icon: 'repeat', val: ab[0] == null ? '' : 'attiva', fn: abLoop },
    { label: 'Sottotitoli', icon: 'cc', val: subs ? (subsOn ? 'attivi' : 'nascosti') : '', fn: subsMenu },
    { label: 'Equalizzatore', icon: 'eq', val: S.eqOn ? 'attivo' : '', fn: eqSheet },
    { label: 'Timer di spegnimento', icon: 'timer', val: sleepLabel(), fn: sleepMenu },
    '-',
    { label: 'Aggiungi segnalibro', icon: 'bookmark', fn: addBookmark },
    { label: 'Segnalibri', icon: 'bookmark', fn: bookmarkMenu, dis: !it || !(bookmarks[it.uri] || []).length },
    { label: 'Vai al minuto…', icon: 'history', fn: gotoTime },
    v ? { label: 'Istantanea del fotogramma', icon: 'camera', fn: snapshot } : null,
    v ? { label: 'Proporzioni', icon: 'aspect', val: ['Adatta', 'Riempi', 'Stira'][aspect], fn: cycleAspect } : null,
    !v ? { label: 'Stile visualizzatore', icon: 'eq', val: VIS[S.vis], fn: () => { S.vis = (S.vis + 1) % VIS.length; saveSet(); osd(VIS[S.vis]); } } : null,
    '-',
    { label: 'Informazioni sul file', icon: 'info', fn: () => it && fileInfo(it), dis: !it },
    { label: 'Ferma e chiudi', icon: 'stop', red: true, fn: stopAll },
  ].filter(Boolean));
}
function speedMenu() {
  sheet('Velocità', SPEEDS.map(r => ({ label: r === 1 ? 'Normale' : speedTxt(r), check: Math.abs(r - S.speed) < 0.01, fn: () => setSpeed(r) })));
}
function subsMenu() {
  const k = S.subk;
  sheet('Sottotitoli', [
    { label: 'Carica file di sottotitoli (SRT, VTT, ASS)…', icon: 'add', fn: pickSubs },
    { label: subsOn ? 'Nascondi sottotitoli' : 'Mostra sottotitoli', icon: 'cc', dis: !subs, fn: () => { subsOn = !subsOn; if (!subsOn) $('subs').textContent = ''; updateCC(); } },
    { label: 'Anticipa 0,1 s', icon: 'rew', dis: !subs, keep: true, fn: () => subShift(-100) },
    { label: 'Ritarda 0,1 s', icon: 'fwd', dis: !subs, keep: true, fn: () => subShift(100) },
    { label: 'Azzera ritardo', dis: !subs, fn: () => subShift(null) },
    '-',
    ...[[0.75, 'Piccoli'], [1, 'Normali'], [1.3, 'Grandi'], [1.6, 'Molto grandi']].map(([x, l]) => ({ label: l, check: Math.abs(k - x) < 0.01, fn: () => { S.subk = x; saveSet(); applySubk(); } })),
    subs ? { label: 'Rimuovi sottotitoli', icon: 'close', red: true, fn: () => { subs = null; $('subs').textContent = ''; updateCC(); } } : null,
  ].filter(Boolean));
}
function subShift(d) {
  subDelay = d == null ? 0 : subDelay + d;
  osd(ico('cc') + 'Ritardo sottotitoli ' + (subDelay >= 0 ? '+' : '') + (subDelay / 1000).toFixed(1).replace('.', ',') + ' s');
}
function applySubk() { document.documentElement.style.setProperty('--subk', S.subk); }
function updateCC() { $('pCC').classList.toggle('on', !!subs && subsOn); }
function pickSubs() { if (A) A.pickSubs(); else $('subIn').click(); }

function sleepLabel() {
  if (!sleep) return 'spento';
  if (sleep.mode === 'time') { const m = Math.max(0, Math.ceil((sleep.at - Date.now()) / 60000)); return m + ' min'; }
  return sleep.mode === 'track' ? 'fine brano' : 'fine coda';
}
function sleepMenu() {
  const set = s => {
    sleep = s;
    clearInterval(sleepTimer);
    if (s && s.mode === 'time') sleepTimer = setInterval(() => { if (Date.now() >= sleep.at) sleepFire(); }, 1000);
    osd(ico('timer') + (s ? 'Timer: ' + sleepLabel() : 'Timer annullato'));
    if (view === 'more') renderMore();
  };
  sheet('Timer di spegnimento', [
    sleep ? { label: 'Annulla timer (' + sleepLabel() + ')', icon: 'close', red: true, fn: () => set(null) } : null,
    ...[5, 10, 15, 30, 45, 60, 90, 120].map(m => ({ label: `Tra ${m} minuti`, fn: () => set({ mode: 'time', at: Date.now() + m * 60000 }) })),
    { label: 'Alla fine del brano / video', fn: () => set({ mode: 'track' }) },
    { label: 'Alla fine della coda', fn: () => set({ mode: 'list' }) },
  ].filter(Boolean));
}
function sleepFire() {
  sleep = null;
  clearInterval(sleepTimer);
  saveResumeNow();
  let v = media.volume;
  const fade = setInterval(() => {           // dissolvenza dolce
    v -= 0.08;
    if (v <= 0) { clearInterval(fade); media.pause(); media.volume = 1; osd(ico('timer') + 'Buonanotte · riproduzione in pausa', 3000); }
    else media.volume = Math.max(0, v);
  }, 120);
}

function addBookmark() {
  const it = queue[cur];
  if (!it) return;
  const t = media.currentTime;
  promptSheet('Nuovo segnalibro', 'Nome', fmt(t), 'Salva', name => {
    (bookmarks[it.uri] = bookmarks[it.uri] || []).push([Math.round(t * 1000), name]);
    bookmarks[it.uri].sort((a, b) => a[0] - b[0]);
    save('bm', bookmarks);
    toast('Segnalibro salvato');
  });
}
function bookmarkMenu() {
  const it = queue[cur];
  const lst = (it && bookmarks[it.uri]) || [];
  sheet('Segnalibri', [
    ...lst.map(([ms, n]) => ({ label: fmtMs(ms) + '   ' + n, icon: 'bookmark', fn: () => { media.currentTime = ms / 1000; } })),
    '-', { label: 'Elimina i segnalibri di questo file', icon: 'trash', red: true, fn: () => { delete bookmarks[it.uri]; save('bm', bookmarks); } },
  ]);
}
function gotoTime() {
  if (!media.duration) return;
  promptSheet('Vai al minuto', 'es. 12:30 oppure 1:02:15', fmt(media.currentTime), 'Vai', v => {
    const parts = v.split(/[:.,\s]+/).filter(Boolean).map(Number);
    if (parts.some(isNaN)) { toast('Tempo non valido'); return; }
    const sec = parts.reduce((s, x) => s * 60 + x, 0);
    media.currentTime = clamp(sec, 0, media.duration);
  });
}
function snapshot() {
  try {
    const cv = document.createElement('canvas');
    cv.width = media.videoWidth; cv.height = media.videoHeight;
    cv.getContext('2d').drawImage(media, 0, 0);
    const url = cv.toDataURL('image/png');
    const a = document.createElement('a');
    const it = queue[cur];
    a.href = url;
    a.download = (it ? it.title : 'video').replace(/[\\/:*?"<>|]/g, '_') + '_' + fmt(media.currentTime).replace(/:/g, '-') + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    osd(ico('camera') + 'Istantanea salvata');
  } catch (e) {
    osd(ico('camera') + 'Istantanea non disponibile per questo file', 2000);
  }
}

/* equalizzatore */
function eqSheet() {
  if (A) {
    let info = {};
    try { info = JSON.parse(A.eqInfo() || '{}'); } catch (e) { info = {}; }
    if (!info.bands || !info.bands.length) { infoSheet('Equalizzatore', 'L\'equalizzatore di sistema non è disponibile su questo telefono.'); return; }
    const sh = sheet('Equalizzatore', [
      { html: `<div class="row" id="eqTog"><div class="tx"><div class="t1">Attivo</div></div>${sw(S.eqOn)}</div>` },
      { html: `<div class="chips" id="eqPre">${(info.presets || []).map((p, i) => `<button class="chip" data-p="${i}">${esc(p)}</button>`).join('')}<button class="chip" data-p="-1">Piatto</button></div>` },
      { html: `<div class="eq">${info.bands.map((b, i) => `<div class="band"><b id="eqv${i}">${(b.level / 100).toFixed(0)} dB</b>
        <input type="range" min="${info.min}" max="${info.max}" step="50" value="${b.level}" data-b="${i}">
        <span>${b.freq >= 1000 ? (b.freq / 1000).toFixed(b.freq % 1000 ? 1 : 0) + 'k' : b.freq}</span></div>`).join('')}</div>` },
      { html: `<div class="pad" style="color:var(--fg2);font-size:13px">Agisce su tutto l'audio del telefono finché G77 Video è aperto.</div>` },
    ]);
    sh.querySelector('#eqTog').onclick = e => { S.eqOn = !S.eqOn; saveSet(); A.eqEnable(S.eqOn); e.currentTarget.querySelector('.switch').classList.toggle('on', S.eqOn); };
    sh.querySelectorAll('input[data-b]').forEach(r => r.oninput = () => {
      A.eqBand(+r.dataset.b, +r.value); $('eqv' + r.dataset.b).textContent = (r.value / 100).toFixed(0) + ' dB';
      if (!S.eqOn) { S.eqOn = true; saveSet(); A.eqEnable(true); sh.querySelector('#eqTog .switch').classList.add('on'); }
    });
    sh.querySelector('#eqPre').onclick = e => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      const p = +b.dataset.p;
      if (p >= 0) A.eqPreset(p); else info.bands.forEach((_, i) => A.eqBand(i, 0));
      S.eqOn = true; saveSet(); A.eqEnable(true);
      closeSheet(); setTimeout(eqSheet, 320);
    };
    return;
  }
  const sh = sheet('Equalizzatore', [
    { html: `<div class="row" id="eqTog"><div class="tx"><div class="t1">Attivo</div><div class="t2">10 bande · per i file aperti da questo dispositivo</div></div>${sw(S.eqOn)}</div>` },
    { html: `<div class="chips" id="eqPre">${Object.keys(EQ_PRESETS).map(p => `<button class="chip${S.eqPreset === p ? ' on' : ''}" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>` },
    { html: `<div class="eq">${EQF.map((f, i) => `<div class="band"><b id="eqv${i}">${S.eqGains[i] > 0 ? '+' : ''}${S.eqGains[i]}</b>
      <input type="range" min="-12" max="12" step="1" value="${S.eqGains[i]}" data-b="${i}"><span>${f >= 1000 ? f / 1000 + 'k' : f}</span></div>`).join('')}</div>` },
  ]);
  sh.querySelector('#eqTog').onclick = e => { S.eqOn = !S.eqOn; saveSet(); applyEq(); e.currentTarget.querySelector('.switch').classList.toggle('on', S.eqOn); };
  sh.querySelectorAll('input[data-b]').forEach(r => r.oninput = () => {
    const i = +r.dataset.b; S.eqGains[i] = +r.value; S.eqPreset = ''; S.eqOn = true; saveSet(); applyEq();
    $('eqv' + i).textContent = (r.value > 0 ? '+' : '') + r.value;
    sh.querySelector('#eqTog .switch').classList.add('on');
    sh.querySelectorAll('#eqPre .chip').forEach(c => c.classList.remove('on'));
  });
  sh.querySelector('#eqPre').onclick = e => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    S.eqPreset = b.dataset.p; S.eqGains = EQ_PRESETS[S.eqPreset].slice(); S.eqOn = true; saveSet(); applyEq();
    closeSheet(); setTimeout(eqSheet, 320);
  };
}

/* ordina / salva coda */
function queueSortMenu() {
  const sortQ = fn => { const c = queue[cur]; queue.sort(fn); cur = c ? queue.indexOf(c) : -1; saveQueue(); renderQueue(); };
  sheet('Ordina la coda', [
    { label: 'Per titolo (A → Z)', fn: () => sortQ((a, b) => a.title.localeCompare(b.title, 'it', { numeric: true })) },
    { label: 'Per titolo (Z → A)', fn: () => sortQ((a, b) => b.title.localeCompare(a.title, 'it', { numeric: true })) },
    { label: 'Per artista', fn: () => sortQ((a, b) => (a.artist || '~').localeCompare(b.artist || '~', 'it')) },
    { label: 'Per cartella', fn: () => sortQ((a, b) => (a.folder || '').localeCompare(b.folder || '', 'it') || a.title.localeCompare(b.title, 'it')) },
    { label: 'Per durata', fn: () => sortQ((a, b) => (a.dur || 0) - (b.dur || 0)) },
    { label: 'Inverti l\'ordine', fn: () => { const c = queue[cur]; queue.reverse(); cur = c ? queue.indexOf(c) : -1; saveQueue(); renderQueue(); } },
    { label: 'Mescola', icon: 'shuffle', fn: () => { const c = queue[cur]; for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } cur = c ? queue.indexOf(c) : -1; saveQueue(); renderQueue(); } },
    '-',
    { label: 'Rimuovi i doppioni', icon: 'close', fn: () => { const c = queue[cur], seen = new Set(); queue = queue.filter(x => (x === c || !seen.has(x.uri)) && seen.add(x.uri)); cur = c ? queue.indexOf(c) : -1; saveQueue(); renderQueue(); toast('Doppioni rimossi'); } },
  ]);
}
function queueSave() {
  if (!queue.length) return;
  promptSheet('Salva la coda come playlist', 'Nome della playlist', 'Playlist ' + (Object.keys(saved).length + 1), 'Salva', name => {
    saved[name] = queue.filter(x => !String(x.uri).startsWith('blob:'));
    save('playlists', saved);
    toast('Playlist "' + name + '" salvata');
    if (!A) {                     // nel browser scarica anche il file M3U
      const txt = '#EXTM3U\n' + queue.map(x => `#EXTINF:${Math.round((x.dur || 0) / 1000) || -1},${x.title}\n${x.uri}`).join('\n') + '\n';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'audio/x-mpegurl' }));
      a.download = name.replace(/[\\/:*?"<>|]/g, '_') + '.m3u8';
      document.body.appendChild(a); a.click(); a.remove();
    }
  });
}

/* ------------------------------------------------------------------ apertura file */
function pickFiles() { if (A) A.pickFiles(); else $('fileIn').click(); }
function openUrl() {
  promptSheet('Indirizzo di rete', 'https://… (video, radio, flusso)', '', 'Apri', u => {
    if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
    enqueue([mkItem({ uri: u, title: decodeURIComponent(u.split('/').pop().split('?')[0]) || u, kind: AEXT.test(u.split('?')[0]) ? 'audio' : 'stream' })], 'play');
  });
}
function filesFromBrowser(fileList) {
  const files = [...fileList];
  const media_ = [], lists = [];
  for (const f of files) {
    const n = f.name;
    if (SEXT.test(n)) { f.text().then(t => setSubs(n, t)); continue; }
    if (PEXT.test(n)) { lists.push(f); continue; }
    const isA = (f.type || '').startsWith('audio') || AEXT.test(n);
    const isV = (f.type || '').startsWith('video') || VEXT.test(n);
    if (!isA && !isV) continue;
    const folder = (f.webkitRelativePath || '').split('/').slice(-2, -1)[0] || '';
    media_.push(mkItem({ uri: URL.createObjectURL(f), title: n.replace(/\.[^.]+$/, ''), kind: isA ? 'audio' : 'video', size: f.size, folder, date: f.lastModified / 1000 }));
  }
  if (files.some(f => f.webkitRelativePath)) media_.sort((a, b) => (a.folder + a.title).localeCompare(b.folder + b.title, 'it', { numeric: true }));
  for (const it of media_) (it.kind === 'audio' ? lib.audio : lib.video).push(it);
  lists.forEach(f => f.text().then(t => { const its = parsePlaylist(t, f.name); if (its.length) enqueue(its, 'end'); else toast('La playlist contiene solo file locali: aprili insieme alla playlist'); }));
  if (media_.length) enqueue(media_, cur < 0 || media.paused ? 'play' : 'end');
  renderView();
}
$('fileIn').onchange = e => { filesFromBrowser(e.target.files); e.target.value = ''; };
$('dirIn').onchange = e => { filesFromBrowser(e.target.files); e.target.value = ''; };
$('subIn').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(t => setSubs(f.name, t)); e.target.value = ''; };
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) filesFromBrowser(e.dataTransfer.files); });

/* ------------------------------------------------------------------ trascina per riordinare la coda */
(function queueDrag() {
  const root = $('v-list');
  let d = null;
  root.addEventListener('pointerdown', e => {
    const h = e.target.closest('.handle');
    if (!h) return;
    const row = h.closest('.row');
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    const rows = [...root.querySelectorAll('.row[data-i]')];
    d = { row, from: +row.dataset.i, y0: e.clientY, rh: row.offsetHeight, rows, to: +row.dataset.i, h };
    row.classList.add('drag');
    vibrate(10);
  });
  root.addEventListener('pointermove', e => {
    if (!d) return;
    const dy = e.clientY - d.y0;
    d.row.style.transform = `translateY(${dy}px)`;
    const shift = Math.round(dy / d.rh);
    const idx = d.rows.indexOf(d.row);
    const tgt = clamp(idx + shift, 0, d.rows.length - 1);
    d.rows.forEach((r, k) => {
      if (r === d.row) return;
      let off = 0;
      if (k > idx && k <= tgt) off = -d.rh;
      if (k < idx && k >= tgt) off = d.rh;
      r.style.transform = off ? `translateY(${off}px)` : '';
      r.style.transition = 'transform .15s';
    });
    d.to = +d.rows[tgt].dataset.i;
    const vr = root.getBoundingClientRect();
    if (e.clientY < vr.top + 50) root.scrollTop -= 8;
    if (e.clientY > vr.bottom - 120) root.scrollTop += 8;
  });
  const up = () => {
    if (!d) return;
    const { from, to } = d;
    d = null;
    moveQueue(from, to);
  };
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
})();

/* ------------------------------------------------------------------ clic nelle viste */
let pressT = 0, pressed = false;
document.querySelector('main').addEventListener('pointerdown', e => {
  const row = e.target.closest('.row[data-i]');
  pressed = false;
  clearTimeout(pressT);
  if (!row || e.target.closest('.handle, .more')) return;
  pressT = setTimeout(() => { pressed = true; vibrate(12); openRowMenu(row); }, 520);
});
document.querySelector('main').addEventListener('pointerup', () => clearTimeout(pressT));
document.querySelector('main').addEventListener('pointercancel', () => clearTimeout(pressT));
document.querySelector('main').addEventListener('scroll', () => clearTimeout(pressT), true);

function rowItem(row) {
  const i = row.dataset.i;
  if (view === 'list') return { it: queue[+i], q: true, qi: +i };
  if (String(i).startsWith('c')) return { it: lib.video[+i.slice(1)], q: false };
  return { it: visList[+i], q: false };
}
function openRowMenu(row) {
  const { it, q, qi } = rowItem(row);
  if (it) itemMenu(it, q, qi);
}
document.querySelector('main').addEventListener('click', e => {
  if (pressed) { pressed = false; return; }
  const t = e.target;
  const more = t.closest('[data-more]');
  if (more) { openRowMenu(more.closest('.row')); return; }
  const act = t.closest('[data-act]');
  if (act) { e.preventDefault(); doAct(act.dataset.act); return; }
  const tog = t.closest('[data-tog]');
  if (tog) { toggleSetting(tog.dataset.tog); return; }
  const fo = t.closest('[data-folder]');
  if (fo) { S.vFolder = fo.dataset.folder; saveSet(); renderVideo(); return; }
  const sg = t.closest('[data-seg]');
  if (sg) { S.aSeg = sg.dataset.seg; group = null; saveSet(); renderMusic(); return; }
  const gr = t.closest('[data-group]');
  if (gr) { group = gr.dataset.group; renderMusic(); $('v-music').scrollTop = 0; return; }
  const rc = t.closest('[data-recent]');
  if (rc) { const r = recent.filter(x => x && x.uri)[+rc.dataset.recent]; if (r) enqueue([mkItem(r)], 'play'); return; }
  const pd = t.closest('[data-pldel]');
  if (pd) { const n = pd.dataset.pldel; sheet('Eliminare "' + n + '"?', [{ label: 'Elimina playlist', icon: 'trash', red: true, fn: () => { delete saved[n]; save('playlists', saved); renderMore(); } }, { label: 'Annulla' }]); return; }
  const pl = t.closest('[data-pl]');
  if (pl) { const l = saved[pl.dataset.pl]; if (l && l.length) { playList(l, 0); setView('list'); } return; }
  const row = t.closest('.row[data-i]');
  if (row) {
    const { it, q, qi } = rowItem(row);
    if (!it) return;
    if (q) { if (qi === cur) openPlayer(); else playIndex(qi); return; }
    if (String(row.dataset.i).startsWith('c')) { enqueue([mkItem(it)], 'play'); return; }
    const idx = +row.dataset.i;
    if (queue[cur] && queue[cur].uri === it.uri) { openPlayer(); return; }
    if (it.kind === 'video') enqueue([mkItem(it)], 'play');     // i video si aprono singolarmente
    else playList(visList, idx);
  }
});
function doAct(a) {
  ({
    perm: () => A && A.requestPerm(),
    pick: pickFiles,
    dir: () => $('dirIn').click(),
    url: openUrl,
    playall: () => visList.length && playList(visList, 0),
    shuffleall: () => visList.length && playList(visList, 0, true),
    ungroup: () => { group = null; renderMusic(); },
    qsort: queueSortMenu,
    qsave: queueSave,
    qclear: () => sheet('Svuotare la coda?', [{ label: 'Svuota la coda', icon: 'trash', red: true, fn: () => { stopAll(); queue = []; saveQueue(); renderQueue(); } }, { label: 'Annulla' }]),
    clearrecent: () => { recent = []; save('recent', recent); renderMore(); },
    skip: () => sheet('Salto con doppio tocco', [5, 10, 15, 30].map(s => ({ label: s + ' secondi', check: S.skip === s, fn: () => { S.skip = s; saveSet(); document.querySelectorAll('.lab').forEach(l => l.textContent = s); renderMore(); } }))),
    sleep: sleepMenu,
    eq: eqSheet,
    subk: () => sheet('Dimensione sottotitoli', [[0.75, 'Piccoli'], [1, 'Normali'], [1.3, 'Grandi'], [1.6, 'Molto grandi']].map(([x, l]) => ({ label: l, check: Math.abs(S.subk - x) < 0.01, fn: () => { S.subk = x; saveSet(); applySubk(); renderMore(); } }))),
    vis: () => sheet('Visualizzatore musica', VIS.map((l, i) => ({ label: l, check: S.vis === i, fn: () => { S.vis = i; saveSet(); renderMore(); } }))),
    keys: () => infoSheet('Scorciatoie da tastiera', KEYS),
    about: () => infoSheet('G77 Video ' + VERSION, `G77 Video ${VERSION}\n${AUTHOR} · G77 Corp\n\nLettore video e musica completo:\nlibreria del telefono, coda e playlist,\nriprendi dal punto lasciato, sottotitoli SRT/VTT/ASS,\nvelocità 0,25x–4x, ripetizione A-B, segnalibri,\ngesti per volume, luminosità e avanzamento,\ndoppio tocco per saltare, picture-in-picture,\nequalizzatore, visualizzatore, timer di spegnimento,\nflussi di rete e radio, riproduzione in background.`),
    exit: () => { saveResumeNow(); A && A.exitApp(); },
  }[a] || (() => {}))();
}
function toggleSetting(k) {
  if (k === 'light') { S.theme = S.theme === 'light' ? 'dark' : 'light'; applyTheme(); }
  else S[k] = !S[k];
  saveSet();
  if (k === 'autoPip') layoutStage();
  renderMore();
}
function applyTheme() {
  document.body.classList.toggle('light', S.theme === 'light');
  document.querySelector('meta[name=theme-color]').content = S.theme === 'light' ? '#f2f2f7' : '#111113';
}
function refreshRows() {
  if (view === 'list') renderQueue();
  else document.querySelectorAll('main .row[data-uri]').forEach(r => r.classList.toggle('cur', !!queue[cur] && r.dataset.uri === queue[cur].uri && !r.dataset.group));
}

/* ------------------------------------------------------------------ pulsanti fissi */
function setBtn(id, icon, fn) { const b = $(id); b.innerHTML = ico(icon); b.onclick = e => { e.stopPropagation(); fn(); if ($('player').classList.contains('open')) armUi(); }; }
setBtn('bSearch', 'search', () => {
  const sb = $('searchbar');
  sb.classList.toggle('hidden');
  if (!sb.classList.contains('hidden')) $('q').focus(); else { $('q').value = ''; query = ''; renderView(); }
});
setBtn('bMenu', 'sort', () => {
  if (view === 'video') sheet('Ordina i video', [['date', 'Più recenti'], ['title', 'Nome (A → Z)'], ['titleZ', 'Nome (Z → A)'], ['dur', 'Più lunghi'], ['size', 'Più grandi']]
    .map(([k, l]) => ({ label: l, check: S.sortV === k, fn: () => { S.sortV = k; saveSet(); renderVideo(); } })).concat(['-', { label: 'Aggiorna la libreria', icon: 'history', fn: loadLibrary }]));
  else if (view === 'music') sheet('Ordina i brani', [['title', 'Titolo'], ['artist', 'Artista'], ['date', 'Aggiunti di recente'], ['dur', 'Durata']]
    .map(([k, l]) => ({ label: l, check: S.sortA === k, fn: () => { S.sortA = k; saveSet(); renderMusic(); } })).concat(['-', { label: 'Aggiorna la libreria', icon: 'history', fn: loadLibrary }]));
  else if (view === 'list') queueSortMenu();
  else doAct('about');
});
$('q').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); renderView(); });
document.querySelectorAll('#tabs button').forEach(b => {
  const icn = { video: 'video', music: 'music', list: 'list', more: 'menu' }[b.dataset.v];
  b.innerHTML = ico(icn) + TITLES[b.dataset.v];
  b.onclick = () => setView(b.dataset.v);
});
$('mini').addEventListener('click', e => { if (!e.target.closest('button')) openPlayer(); });
setBtn('miniPlay', 'play', togglePlay);
setBtn('miniNext', 'next', () => next(false));
setBtn('pBack', 'down', closePlayer);
setBtn('pMenu', 'more', playerMenu);
setBtn('pCC', 'cc', () => subs ? (subsOn = !subsOn, $('subs').textContent = '', updateCC(), osd(ico('cc') + (subsOn ? 'Sottotitoli visibili' : 'Sottotitoli nascosti'))) : subsMenu());
setBtn('pPip', 'pip', enterPip);
setBtn('pLock', 'lock', () => setLock(true));
setBtn('pPrev', 'prev', prev);
setBtn('pRew', 'rew', () => seekBy(-S.skip));
setBtn('pPlay', 'play', togglePlay);
setBtn('pFwd', 'fwd', () => seekBy(S.skip));
setBtn('pNext', 'next', () => next(false));
setBtn('pRot', 'rotate', cycleRot);
setBtn('pShuf', 'shuffle', toggleShuffle);
setBtn('pAsp', 'aspect', cycleAspect);
setBtn('pEq', 'eq', eqSheet);
setBtn('pList', 'list', () => { closePlayer(); setView('list'); });
setBtn('pRep', 'repeat', cycleRepeat);
$('pSpeed').onclick = e => { e.stopPropagation(); speedMenu(); };
$('pAB').onclick = e => { e.stopPropagation(); abLoop(); };
$('lockbtn').innerHTML = ico('lock');
$('lockbtn').onclick = () => setLock(false);
function skipLabels() { $('pRew').insertAdjacentHTML('beforeend', `<span class="lab">${S.skip}</span>`); $('pFwd').insertAdjacentHTML('beforeend', `<span class="lab">${S.skip}</span>`); }
skipLabels();

function enterPip() {
  if (!isVideoNow()) return;
  if (A) { A.pip(media.videoWidth, media.videoHeight); return; }
  if (document.pictureInPictureEnabled && media.requestPictureInPicture) media.requestPictureInPicture().catch(() => toast('Picture-in-picture non disponibile'));
  else toast('Picture-in-picture non disponibile in questo browser');
}

/* ------------------------------------------------------------------ tastiera (browser e tastiere Bluetooth) */
const KEYS = `Spazio / K     Play / pausa
← / →          −/+ ${S.skip} secondi   (Shift: 3 s,  Ctrl: 1 min)
↑ / ↓          Volume
N / P          Successivo / precedente
F              Apri o chiudi il lettore
M              Muto
[  ]  =        Più lenta / più veloce / normale
B              Ripetizione A-B
V              Mostra o nascondi i sottotitoli
G / H          Sottotitoli −/+ 0,1 s
S              Mescola       R   Ripeti
Home           Dall'inizio
Esc            Chiudi menu o lettore`;
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); return; }
  const k = e.key;
  const map = {
    ' ': togglePlay, k: togglePlay, K: togglePlay,
    ArrowLeft: () => seekBy(e.ctrlKey ? -60 : (e.shiftKey ? -3 : -S.skip)),
    ArrowRight: () => seekBy(e.ctrlKey ? 60 : (e.shiftKey ? 3 : S.skip)),
    ArrowUp: () => { media.volume = clamp(media.volume + 0.05, 0, 1); osdLevel('vol', media.volume, Math.round(media.volume * 100) + '%'); },
    ArrowDown: () => { media.volume = clamp(media.volume - 0.05, 0, 1); osdLevel('vol', media.volume, Math.round(media.volume * 100) + '%'); },
    n: () => next(false), N: () => next(false), p: prev, P: prev,
    f: () => $('player').classList.contains('open') ? closePlayer() : openPlayer(),
    m: () => { media.muted = !media.muted; osd(ico('vol') + (media.muted ? 'Muto' : 'Audio attivo')); },
    '[': () => speedStep(-1), ']': () => speedStep(1), '=': () => setSpeed(1),
    b: abLoop, v: () => { if (subs) { subsOn = !subsOn; $('subs').textContent = ''; updateCC(); } },
    g: () => subShift(-100), h: () => subShift(100), s: toggleShuffle, r: cycleRepeat,
    Home: () => { media.currentTime = 0; }, Escape: () => G77Back(),
    MediaPlayPause: togglePlay, MediaTrackNext: () => next(false), MediaTrackPrevious: prev,
  };
  if (map[k]) { e.preventDefault(); map[k](); if ($('player').classList.contains('open')) showUi(); }
});
$('player').addEventListener('mousemove', () => { if (!A) showUi(); });

/* ------------------------------------------------------------------ Media Session (cuffie Bluetooth, tasti) */
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  try {
    ms.setActionHandler('play', togglePlay);
    ms.setActionHandler('pause', togglePlay);
    ms.setActionHandler('nexttrack', () => next(false));
    ms.setActionHandler('previoustrack', prev);
    ms.setActionHandler('seekbackward', () => seekBy(-S.skip));
    ms.setActionHandler('seekforward', () => seekBy(S.skip));
  } catch (e) { /* */ }
}

/* ------------------------------------------------------------------ interfaccia per Android */
window.G77 = {
  onPerm(ok) { if (ok) loadLibrary(); else { toast('Senza permesso puoi comunque aprire i file con "Scegli file"'); renderView(); } },
  onThumb(uri, data) {
    thumbs.set(uri, data || '');
    if (!data) return;
    document.querySelectorAll('.row[data-uri]').forEach(r => {
      if (r.dataset.uri !== uri) return;
      const th = r.querySelector('.th');
      if (!th) return;
      th.style.backgroundImage = `url('${data}')`;
      const s = th.querySelector('svg');
      if (s) s.remove();
    });
    if (queue[cur] && queue[cur].uri === uri) setCover(data);
  },
  onPicked(arr) {
    const items = [];
    for (const o of arr) {
      if (o.kind === 'playlist') { items.push(...parsePlaylist(o.text || '', o.title)); continue; }
      if (SEXT.test(o.title || '')) continue;
      items.push(mkItem({ uri: o.uri, title: (o.title || '').replace(/\.[^.]+$/, ''), kind: AEXT.test(o.title || '') ? 'audio' : o.kind, size: o.size }));
    }
    if (items.length) enqueue(items, media.paused || cur < 0 ? 'play' : 'end');
  },
  onSubText(name, text) { setSubs(name, text); },
  openExternal(arr) {
    const items = arr.map(o => mkItem({ uri: o.uri, title: (o.title || '').replace(/\.[^.]+$/, ''), kind: AEXT.test(o.title || '') ? 'audio' : o.kind, size: o.size }));
    if (items.length) enqueue(items, 'play');
  },
  command(c) {
    if (c === 'toggle') togglePlay();
    else if (c === 'next') next(false);
    else if (c === 'prev') prev();
    else if (c === 'pause') { media.pause(); saveResumeNow(); }
  },
  pipRequest() { if (isVideoNow() && !media.paused && S.autoPip) enterPip(); },
  onPip(on) {
    inPip = on;
    $('player').classList.toggle('pip', on);
    if (on) { openPlayer(); hideUi(); } else showUi();
  },
  onResume() {
    if (A && A.hasPerm() && (!lib.loaded || Date.now() - (lib.time || 0) > 60000)) loadLibrary();
  },
};
window.G77Back = function () {
  if ($('sheet').classList.contains('show')) { closeSheet(); return 'ok'; }
  if (locked) { showUi(); osd(ico('lock') + 'Schermo bloccato · tocca il lucchetto'); return 'ok'; }
  if ($('player').classList.contains('open')) { closePlayer(); return 'ok'; }
  if (!$('searchbar').classList.contains('hidden')) { $('searchbar').classList.add('hidden'); $('q').value = ''; query = ''; renderView(); return 'ok'; }
  if (group) { group = null; renderMusic(); return 'ok'; }
  if (view !== 'video') { setView('video'); return 'ok'; }
  saveResumeNow();
  return 'exit';
};

/* il video in background: si ferma se l'utente esce (salvo PiP o opzione "audio in background") */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveResumeNow();
    if (isVideoNow() && !media.paused && !inPip && !S.bgVideo) setTimeout(() => { if (document.hidden && !inPip) media.pause(); }, 700);
  }
});
window.addEventListener('pagehide', saveResumeNow);
window.addEventListener('resize', () => { if ($('player').classList.contains('open')) layoutStage(); });

/* ------------------------------------------------------------------ avvio */
applyTheme();
applySubk();
updateModes();
updateSpeed();
updateCC();
onPlayState();
if (A && S.eqOn) { try { A.eqEnable(true); } catch (e) { /* */ } }
if (queue.length && cur >= 0 && cur < queue.length) {
  const it = queue[cur];
  if (!String(it.uri).startsWith('blob:')) {
    media.src = it.uri;
    pendingSeek = S.resume && resumeMap[it.uri] ? resumeMap[it.uri] / 1000 : null;
    showTrack();
    $('miniT2').textContent = 'Tocca ▶ per riprendere';
  }
} else cur = -1;
if (A) {
  if (A.hasPerm()) loadLibrary();
  else { renderView(); setTimeout(() => A.requestPerm(), 2800); }
} else renderView();
