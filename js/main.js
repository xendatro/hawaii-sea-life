// Startup, moving between screens, and every tap and key.
import { load, animalById } from './data.js';
import { $, $$, fitAll, calm, quiet } from './ui.js';
import * as ex from './explore.js';
import * as pr from './practice.js';
import * as off from './offline.js';

const main = $('#main');
history.scrollRestoration = 'manual';

/* ---------- where you are, and where "back" goes ---------- */
// Each history entry gets a number, so back always returns to the screen you came from, scrolled where you left it.
const trail = { i: 0, list: [] };
try { trail.list = JSON.parse(sessionStorage.getItem('trail')) || []; } catch { /* start fresh */ }
trail.i = history.state?.i ?? 0;
if (history.state?.i == null) { trail.list = []; history.replaceState({ i: 0 }, ''); }
const here = () => (trail.list[trail.i] ||= {});
const keep = () => { try { sessionStorage.setItem('trail', JSON.stringify(trail.list)); } catch { /* fine */ } };
const backTo = (href, label) => { const p = trail.list[trail.i - 1]; if (here().fresh) return { href, label }; return p?.label && p.hash !== location.hash ? { href: p.hash || '#/', label: p.label } : { href, label }; };

function view() {
  const [, a = '', b = ''] = decodeURIComponent(location.hash.replace(/^#/, '') || '/').split('/');
  const v = a === 'g' ? ex.group(b, backTo) : a === 'f' ? ex.family(b, backTo) : a === 's' ? ex.place(b, backTo) : a === 'a' ? ex.animal(b, backTo)
    : a === 'quiz' ? (b === 'play' ? pr.quiz() : b === 'done' ? pr.quizDone() : null) || pr.setup('quiz')
    : a === 'cards' ? (b === 'play' ? pr.cards() : b === 'done' ? pr.cardsDone() : null) || pr.setup('cards') : null;
  return v || ex.home();
}
let shown = '', ready = false;
// Where you were in Explore, so its tab brings you back there from the quiz or the flashcards.
const spot = { hash: '#/', y: 0 }; let returning = false;
function paint(top = true, y = 0) {
  if (!ready) return; // a tab tapped before the animals have loaded; it's drawn as soon as they have
  const v = view(); shown = location.hash; here().hash = location.hash || '#/'; here().label = v.label; keep(); if (v.tab === 'explore') Object.assign(spot, { hash: location.hash || '#/', y });
  const f = document.activeElement?.dataset, at = f?.num ? `[data-num="${f.num}"]` : f?.pick ? `[data-pick="${f.pick}"]` : '';
  last = ''; main.className = v.cls; main.innerHTML = v.html; main.style.cssText = v.theme ? `--f:${v.theme[0]};--i:${v.theme[1]}` : '';
  document.body.classList.toggle('playing', v.cls.startsWith('play'));
  for (const t of $$('.tabs a')) if (t.dataset.tab === v.tab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  $('meta[name=theme-color]').content = v.top ? getComputedStyle(document.body).color : v.theme?.[0] || getComputedStyle(document.body).backgroundColor;
  document.title = v.label === 'Explore' ? 'Hawaii sea life' : `${v.label} | Hawaii sea life`;
  document.body.style.setProperty('--top', v.top || v.theme?.[0] || 'var(--bg)');
  fitAll(main); v.after?.(main); if (at) $(at, main)?.focus({ preventScroll: true });
  if (top) scrollTo(0, y);
  v.preload?.forEach(u => { new Image().src = u; });
}

/* ---------- moving between screens ---------- */
// Done by hand rather than with view transitions: those crash Safari's engine after a few screens, and older iPhones don't have them.
let tapped = null, replacing = false;
const photoIn = el => el && $(el.matches('.pair') ? '.two > :last-child .ph' : '.ph', el);
const place = el => { const r = el?.getBoundingClientRect(); return r && r.width && r.bottom > 20 && r.top < innerHeight - 20 && r.right > 0 && r.left < innerWidth ? r : null; };
function go() {
  const st = history.state?.i, from = trail.i, fromHash = shown;
  if (st == null) { trail.i = replacing ? from : from + 1; trail.list.length = trail.i; history.replaceState({ i: trail.i }, ''); } else trail.i = st;
  if (returning) here().fresh = true;
  const back = st != null && st < from, y = returning ? spot.y : back || st > from ? here().y || 0 : 0, tap = tapped; tapped = null; replacing = returning = false;
  // the tapped photo grows into the card, and shrinks back into the list on the way out
  const id = tap?.dataset.morph || (back && fromHash.startsWith('#/a/') ? fromHash.slice(4) : null);
  const a = id && !calm() ? place(tap?.dataset.morph ? photoIn(tap) : $('.strip .ph', main)) : null;
  $$('dialog, .fly, .curtain').forEach(e => e.remove());
  paint(true, y); main.focus({ preventScroll: true }); if (main.matches('.play, .done')) quiet.start();
  if (calm() || document.hidden) return;
  const c = document.createElement('div'); c.className = 'curtain'; document.body.append(c);
  c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).onfinish = () => c.remove();
  if (!back) for (const e of $$('.ti, .names, .score, .chosen > .name', main)) e.animate([{ transform: 'translateY(16px)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const el = a && (tap?.dataset.morph ? $('.strip .ph', main) : $$(`[data-morph="${CSS.escape(id)}"]`, main).map(photoIn).find(place)), b = place(el);
  if (b) fly(id, a, b, el);
}
function fly(id, a, b, el) {
  const d = document.createElement('div'), box = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); d.className = 'fly';
  d.innerHTML = `<img src="photos/${animalById[id].thumb}" alt="">`; document.body.append(d); el.style.visibility = 'hidden';
  const end = () => { el.style.visibility = ''; d.remove(); }, m = d.animate([box(a), box(b)], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); m.onfinish = m.oncancel = end;
}
addEventListener('hashchange', () => { if (location.hash !== shown || history.state?.i !== trail.i) go(); });
addEventListener('scroll', () => { if (location.hash === shown) { here().y = scrollY; if (spot.hash === (shown || '#/')) spot.y = scrollY; } }, { passive: true });
addEventListener('pagehide', keep);
const to = h => { if (location.hash === h) paint(); else location.hash = h; };
const swap = h => { if (location.hash === h) return paint(); replacing = true; location.replace(h); };

/* ---------- taps ---------- */
let last = '';
function typed(q) { ex.ui.q = q; const html = q ? ex.results(q) : ex.browse(); if (html !== last) $('#results').innerHTML = last = html; const c = $('[data-clear]', main); if (c) c.hidden = !q; here().label = q ? 'Search' : 'Explore'; keep(); scrollTo(0, 0); }
function openSearch() {
  const d = document.createElement('dialog'); d.className = 'sheet searcher';
  d.innerHTML = `<header>${ex.searchBox('sq', '', 'Search by name')}<button class="shut">Cancel</button></header><div class="sc"><div class="none"><p>Type a few letters. Hawaiian and scientific names work too.</p></div></div>`;
  pr.openSheet(d, e => { if (e.target.closest('[data-clear]')) { const i = $('input', d); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } return e.target.closest('a.row')?.getAttribute('href') === location.hash; });
  const input = $('input', d); input.focus();
  input.addEventListener('input', () => { $('.sc', d).innerHTML = input.value.trim() ? ex.results(input.value) : ''; $('[data-clear]', d).hidden = !input.value; });
}
const play = kind => to(`#/${kind}/play`);
const rerun = (kind, set) => pr.startOver(kind, () => { if (set) pr.choose(set); kind === 'quiz' ? pr.startQuiz() : pr.startCards(); play(kind); }, () => play(kind));
async function know(v) { const r = await pr.know(v); if (!r) return; quiet.start(); if (r === 'done') return swap('#/cards/done'); paint(); if (!calm()) $('.fc').animate([{ transform: 'translateY(10px) scale(.95)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.6,1)' }); }
function next() { const r = pr.nextQuestion(); if (!r) return; quiet.start(); if (r === 'done') return swap('#/quiz/done'); paint(); if (!calm()) for (const e of $$('.shot .ph, .opts button', main)) e.animate([{ transform: 'translateX(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); }

document.addEventListener('click', e => {
  if (e.defaultPrevented) return;
  if (e.detail > 0 && quiet.blocks(e)) return e.preventDefault();
  const c = s => e.target.closest(s), plainClick = !(e.metaKey || e.ctrlKey || e.shiftKey || e.button); let b;
  if ((b = c('a[data-find]')) && plainClick) { e.preventDefault(); return openSearch(); }
  if ((b = c('a[data-back]')) && plainClick) { e.preventDefault(); if (here().fresh) { returning = true; spot.y = 0; return swap(b.getAttribute('href')); } return trail.i > 0 && trail.list[trail.i - 1]?.label ? history.back() : swap(b.getAttribute('href')); }
  if ((b = c('a[data-end]')) && plainClick) { e.preventDefault(); const p = trail.i > 0 && trail.list[trail.i - 1]?.hash; return p && (p === b.getAttribute('href') || /^#\/[gfs]\//.test(p)) ? history.back() : swap(b.getAttribute('href')); }
  if ((b = c('a[data-replace]')) && plainClick) { e.preventDefault(); tapped = b; const p = trail.list[trail.i - 1]; if (p?.hash === b.getAttribute('href')) { p.y = 0; return history.back(); } return swap(b.getAttribute('href')); }
  if ((b = c('.tabs a')) && b.dataset.tab === 'explore') {
    if (!$('.tabs [data-tab=explore][aria-current]') && plainClick) { e.preventDefault(); returning = true; return to(spot.hash); }
    ex.ui.q = ''; if (/^(#\/)?$/.test(location.hash)) { e.preventDefault(); paint(); return; }
  }
  if (c('.trail a[href="#/"]') && plainClick) ex.ui.q = '';
  if ((b = c('a[data-morph]'))) tapped = b;
  if (c('[data-offline]')) return void off.openOffline();
  if ((b = c('[data-clear]')) && main.contains(b)) { const q = $('#q'); q.value = ''; typed(''); return q.focus(); }
  if ((b = c('[data-jump]'))) { const s = $(`#part-${b.dataset.jump}`); s.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); s.tabIndex = -1; return s.focus({ preventScroll: true }); }
  if ((b = c('[data-dot]'))) { const s = $('.strip'), f = $$('figure', s); return s.scrollTo({ left: f[b.dataset.dot].offsetLeft - f[0].offsetLeft, behavior: calm() ? 'auto' : 'smooth' }); }
  if ((b = c('[data-practice]'))) return rerun(b.dataset.practice, b.dataset.set);
  if ((b = c('[data-pick]'))) { pr.choose(b.dataset.pick); paint(false); return scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
  if ((b = c('[data-narrow]'))) { const dim = b.dataset.narrow; return pr.narrowSheet(dim, keyed => {
    paint(false); if (keyed) $('dialog.narrow')?.addEventListener('close', () => $(`[data-narrow="${dim}"]`, main)?.focus({ preventScroll: true }));
    if (!calm()) for (const x of $$('.chosen > .name, .faces', main)) x.animate([{ transform: 'translateY(12px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }); }
  if (c('[data-families]')) return pr.familySheet(id => { pr.choose(id); paint(); });
  if ((b = c('[data-num]'))) { pr.setNum(b.dataset.num === 'all' ? 'all' : +b.dataset.num); return paint(false); }
  if ((b = c('[data-start]'))) return rerun(b.dataset.start);
  if ((b = c('[data-again]'))) { const k = b.dataset.again; pr.again(k); return swap(`#/${k}/play`); }
  if ((b = c('[data-answer]'))) return pr.answer(b.dataset.answer);
  if (c('[data-next]')) return next();
  if (c('[data-flip]')) return pr.flip();
  if ((b = c('[data-know]'))) return know(+b.dataset.know);
});
document.addEventListener('touchstart', () => {}, { passive: true }); // lets iPhones show the pressed look
document.addEventListener('know', e => know(e.detail));
document.addEventListener('input', e => { if (e.target.id === 'q') typed(e.target.value); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing && e.target.matches?.('input[type=search]')) return e.target.blur(); // puts the phone's keyboard away
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const typing = e.target.matches?.('input'), k = e.key;
  if (k === '/' && !typing) { e.preventDefault(); const q = $('#q'); return q ? q.focus() : openSearch(); }
  if (typing) { if (k === 'Escape' && e.target.id === 'q') { e.target.value = ''; typed(''); } return; }
  if (e.repeat && $('main.play')) return; // a key held down shouldn't race through the cards
  if ($('main.quiz')) {
    if (/^[1-4]$/.test(k)) { const o = $$('[data-answer]')[k - 1]; if (o && !$('main.answered')) pr.answer(o.dataset.answer); }
    else if ((k === 'Enter' || k === ' ' || k === 'ArrowRight') && $('main.answered') && !e.target.closest?.('a')) { e.preventDefault(); next(); }
  } else if ($('main.deck')) {
    if (k === ' ' && e.target.closest?.('button')) return;
    if (k === ' ' || (k === 'Enter' && e.target.matches('.front'))) { e.preventDefault(); pr.flip(); } else if (k === 'ArrowLeft') know(0); else if (k === 'ArrowRight') { $('main.flipped') ? know(1) : pr.flip(); }
  } else if ((k === 'ArrowRight' || k === 'ArrowLeft') && $('main.card .dots')) {
    const d = $$('.dots button'), n = d.findIndex(x => x.hasAttribute('aria-current')) + (k === 'ArrowRight' ? 1 : -1); e.preventDefault(); d[n]?.click();
  }
});
document.addEventListener('error', e => { if (e.target.matches?.('.ph img, .marks img')) e.target.style.visibility = 'hidden'; }, true); // no broken picture icons when a photo isn't there
const signal = () => { if ($('main.setup')) paint(false); }; addEventListener('online', signal); addEventListener('offline', signal);
let wait; addEventListener('resize', () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => fitAll()); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { const m = $('meta[name=theme-color]'); if (!main.querySelector('.chosen,.head,.chead')) m.content = getComputedStyle(document.body).backgroundColor; });

/* ---------- when a new version comes out ---------- */
// sw.js downloads it in the background. Then the app reopens itself on the same screen, as soon as that doesn't interrupt anything.
const sw = isSecureContext && navigator.serviceWorker; let newer = false, touched = 0, asked = Date.now();
if (sw) {
  let had = !!sw.controller; // the very first visit gets one too, and that's not an update
  sw.addEventListener('controllerchange', () => { if (had && !newer) { newer = true; reopen(); } had = true; });
  for (const t of ['pointerdown', 'scroll', 'keydown']) addEventListener(t, () => { touched = performance.now(); }, { passive: true, capture: true });
  // A home screen app can stay open for days, so it also looks when you come back to it.
  document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - asked < 60000) return; asked = Date.now(); sw.getRegistration().then(r => r?.update()).catch(() => {}); });
}
function reopen() {
  const inUse = !document.hidden && (main.matches('.play') || $('dialog[open]') || ex.ui.q || performance.now() - touched < 1200);
  if (!ready || off.state.on || inUse) return void setTimeout(reopen, 500);
  here().y = scrollY; keep(); location.reload();
}

/* ---------- start ---------- */
if (/^\?app-/.test(location.search)) history.replaceState(history.state, '', location.pathname + location.hash); // left there by sw.js
try {
  await load(); ready = true; pr.check(); paint(true, here().y || 0);
  document.fonts?.ready.then(() => fitAll());
  if (sw) sw.register('sw.js').catch(() => {});
  off.setup().then(() => { if (!navigator.onLine) signal(); off.offerOnce(); }).catch(() => {});
} catch (e) {
  console.error(e);
  main.innerHTML = '<div class="none"><p class="lead">The app didn’t load.</p><p>Check your signal and open it again. It only needs a connection the first time.</p></div>';
}
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { pr, ex, off, animalById });
