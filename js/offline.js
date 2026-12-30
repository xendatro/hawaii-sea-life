// Saving every photo to the device, with real progress. The pages, facts and fonts are saved by sw.js on the first visit.
import { animals, animalById, store } from './data.js';
import { $, icon, esc, wide } from './ui.js';
import { openSheet } from './practice.js';

const CACHE = 'photos';
const canSave = 'caches' in window && 'serviceWorker' in navigator && window.isSecureContext;
export const state = { files: [], have: new Set(), bytes: 0, got: 0, on: false, ready: false, note: '' };
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const key = f => new URL(`photos/${f}`, document.baseURI).href;
const all = key('.all'); // left in the cache once everything is saved, so sw.js keeps it complete when the app updates
const mb = b => Math.round(b / 1048576);

export async function setup() {
  // covers first, so lists look right as early as possible
  state.files = [...animals.map(a => ({ f: a.thumb, b: a.thumbBytes, a: a.id })), ...animals.flatMap(a => a.photos.map(p => ({ f: p.file, b: p.bytes, a: a.id })))];
  state.bytes = state.files.reduce((s, x) => s + x.b, 0);
  if (!canSave) return;
  const cache = await caches.open(CACHE), want = new Set(state.files.map(x => key(x.f)));
  for (const r of await cache.keys()) if (r.url === all) continue; else if (want.has(r.url)) state.have.add(r.url); else cache.delete(r);
  state.got = state.files.reduce((s, x) => s + (state.have.has(key(x.f)) ? x.b : 0), 0);
  await checkShell(); state.ready = true; await finish(cache); paint();
}
const finish = async cache => { store.set('saved', isDone() ? animals.length : 0); if (isDone()) await cache.put(all, new Response('1')).catch(() => {}); };
// Ready means the photos and the app itself, because without the app nothing opens.
let shell = false;
const checkShell = async () => { try { shell = !!(await navigator.serviceWorker.getRegistration())?.active && !!(await caches.match(new URL('./', document.baseURI).href)); } catch { shell = false; } return shell; };
const gotPhotos = () => state.files.length > 0 && state.have.size >= state.files.length;
const isDone = () => shell && gotPhotos();
export const saved = p => navigator.onLine || !canSave || !state.ready || state.have.has(key(p.file));
const needHome = () => iPhone() && !installed(); // photos saved in Safari don't carry over to the home screen icon
const pct = () => Math.min(99, Math.floor(state.got / state.bytes * 100));
export function offlineLabel() {
  if (needHome()) return `${icon.down}<span>Save for the plane</span>`;
  return isDone() || (!state.ready && store.get('saved') === animals.length) ? `${icon.ok}<span>Ready for the plane</span>` : state.on ? `${icon.down}<span>Saving, ${pct()}%</span>` : `${icon.down}<span>${state.got ? `Partly saved, ${pct()}%` : 'Save for the plane'}</span>`;
}

const awake = () => navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state.on) awake(); }); // the phone drops it when you leave the app
let lock = null, started = 0, startGot = 0, run = 0;
async function save() {
  if (state.on || isDone()) return;
  // each run has its own number, so one that was paused can't wake up again next to the new one
  const me = ++run, going = () => state.on && run === me;
  state.on = true; state.note = ''; started = performance.now(); startGot = state.got; paint();
  navigator.storage?.persist?.().catch(() => {});
  awake();
  const cache = await caches.open(CACHE), todo = state.files.filter(x => !state.have.has(key(x.f)));
  let k = 0, fails = 0; const tries = new Map();
  const worker = async () => {
    while (going() && k < todo.length && fails < 12) {
      const x = todo[k++], url = key(x.f);
      try {
        const r = await fetch(url, { cache: 'no-cache' });
        if (!r.ok) throw new Error(r.status);
        await cache.put(url, r); fails = 0;
        if (!state.have.has(url)) { state.have.add(url); state.got += x.b; tick(x.a); }
      } catch (e) {
        if (e?.name === 'QuotaExceededError') { state.note = 'There’s not enough free space. Clear some room, then keep going.'; state.on = false; return; }
        // one hiccup shouldn't leave a hole, so it goes to the back of the line
        const n = (tries.get(x) || 0) + 1; tries.set(x, n); if (n < 5) todo.push(x);
        fails++; await new Promise(r => setTimeout(r, 400 * fails));
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (run !== me) return;
  for (let n = 1; n < 6 && state.on && gotPhotos() && !(await checkShell()); n++) { await navigator.serviceWorker.register('sw.js').catch(() => {}); await new Promise(r => setTimeout(r, 700 * n)); }
  if (state.on && gotPhotos() && !shell) state.note = 'The photos are in, but the app itself isn’t yet. Tap to finish.';
  else if (state.on && !isDone()) state.note = navigator.onLine ? 'A few photos didn’t come through. Tap to try them again.' : 'You’ve lost signal. What’s saved so far stays saved.';
  state.on = false; await finish(cache); lock?.release?.().catch(() => {}); lock = null; paint();
}
const pause = () => { state.on = false; };

/* ---------- the sheet ---------- */
let sheet = null, frame = 0;
const left = () => { const t = (performance.now() - started) / 1000, d = state.got - startGot; if (t < 4 || d < 1e6) return ''; const s = (state.bytes - state.got) / (d / t); return s < 50 ? 'Less than a minute left.' : `About ${Math.round(s / 60) || 1} ${Math.round(s / 60) > 1 ? 'minutes' : 'minute'} left.`; };
function texts() {
  const place = iPhone() ? 'phone' : wide() ? 'computer' : 'phone';
  if (!canSave) return { h: 'Save for the plane', p: 'This browser can’t save photos from this address. Open the app from its https address and try again.', b: '', n: '' };
  if (isDone()) return { h: 'Ready for the plane', p: `All ${animals.length} animals and every photo are on this ${place}. Turn on airplane mode and it all still works.`, b: 'Done', n: '' };
  if (state.on) return { h: 'Saving for the plane', p: `You can close this and look around while it runs. Keep the app open and the screen on. ${left()}`, b: 'Pause', n: `${mb(state.got)} of ${mb(state.bytes)} MB` };
  if (state.got) return { h: 'Partly saved', p: state.note || 'Paused. It picks up right where it stopped.', b: 'Keep going', n: `${mb(state.got)} of ${mb(state.bytes)} MB` };
  return { h: 'Save for the plane', p: state.note || `Puts all ${animals.length} animals and their photos on this ${place}, so nothing needs a signal. Do it on wifi before you leave. Each square is one animal.`, b: 'Save all photos', n: `${mb(state.bytes)} MB` };
}
export function openOffline() {
  const d = document.createElement('dialog'); d.className = 'sheet offline';
  if (needHome()) {
    d.innerHTML = `<header><h2>Add it to your home screen</h2><button class="shut" aria-label="Close">${icon.x}</button></header>
<div class="sc"><p class="why">Then it opens like any other app, and it can keep every photo for when there’s no signal.</p>
<ol class="steps"><li><p>Tap ${icon.share} <b>Share</b>. If you don’t see it, tap the button next to the web address first.</p></li><li><p>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</p></li><li><p>Open the new icon while you still have wifi. It will offer to save everything.</p></li></ol></div>`;
    return openSheet(d);
  }
  sheet = d;
  d.innerHTML = `<header><h2 id="oh"></h2><button class="shut" aria-label="Close">${icon.x}</button></header>
<div class="sc"><p id="op" aria-live="polite"></p>
<div class="mosaic" role="progressbar" aria-label="Animals saved" aria-valuemin="0" aria-valuemax="${animals.length}">${animals.map(a => `<i data-id="${a.id}" style="--c:${a.color[0]}"></i>`).join('')}</div></div>
<button class="slab" id="ob"><b></b><span></span></button>`;
  const close = openSheet(d, e => { if (!e.target.closest('#ob')) return false; if (isDone() || !canSave) return true; if (state.on) pause(); else save(); return false; });
  d.addEventListener('close', () => { if (sheet === d) sheet = null; });
  perAnimal(); for (const [id, n] of leftFor) square(id, n);
  paint(); return close;
}
const leftFor = new Map();
function perAnimal() { leftFor.clear(); for (const x of state.files) leftFor.set(x.a, (leftFor.get(x.a) || 0) + (state.have.has(key(x.f)) ? 0 : 1)); }
// a square grows as that animal's photos arrive
function square(id, n) { const e = sheet && $(`[data-id="${id}"]`, sheet); if (!e) return; const all = animalById[id].photos.length + 1; e.style.setProperty('--s', n ? (all - n) / all * 0.8 : 1.02); e.classList.toggle('on', !n); }
function tick(id) {
  if (leftFor.size) { const n = leftFor.get(id) - 1; leftFor.set(id, n); square(id, n); }
  frame ||= requestAnimationFrame(() => { frame = 0; paint(); });
}
function paint() {
  const b = $('.plane'); if (b) b.innerHTML = offlineLabel();
  if (!sheet) return;
  const t = texts(), btn = $('#ob', sheet);
  $('#oh', sheet).textContent = t.h; $('#op', sheet).textContent = t.p; btn.hidden = !t.b; $('b', btn).textContent = t.b; $('span', btn).textContent = t.n;
  $('.mosaic', sheet).setAttribute('aria-valuenow', $('.mosaic', sheet).querySelectorAll('.on').length);
}
// The first time it's opened from the home screen icon, offer to save straight away.
export function offerOnce() { if (canSave && installed() && !isDone() && !store.get('offered', false)) { store.set('offered', true); openOffline(); } }
