// Choosing a set, the quiz, and flashcards.
import { animals, animalById, familyById, groups, families, getSet, quickSets, placeSets, setById, choices, swapped, missedIds, markAnswer, shuffle, store, search } from './data.js';
import { $, $$, icon, esc, count, tint, thumb, whole, animalRow, bigName, depthWords, dangerBlock, calm, an, howCommon, thumbUrl, wide, dot, quiet } from './ui.js';
import { saved } from './offline.js';

const say = { quiz: { verb: 'Quiz', noun: ['question', 'questions'], how: 'You get a photo and four names. Pick one.' }, cards: { verb: 'Flashcards', noun: ['card', 'cards'], how: 'See the photo, name it, flip the card.' } };
const prefs = store.get('prefs', { set: 'top50', num: 10 });
const savePrefs = () => store.set('prefs', prefs);
export const run = { quiz: null, cards: null };
const saveRun = k => store.set(k, run[k]);
// Pick up a quiz or deck left half done, unless the animals have changed since.
export function check() { for (const k of ['quiz', 'cards']) { run[k] = store.get(k, null); if (run[k] && (!run[k].items?.length || run[k].items.some(x => !animalById[x.id] || (x.opts || []).some(o => !animalById[o]) || !animalById[x.id].photos[x.p]))) run[k] = null; } }

export function choose(id) { if (id !== prefs.set && prefs.num === 'all') prefs.num = 10; prefs.set = id; savePrefs(); }
const howMany = n => (prefs.num === 'all' || prefs.num >= n ? 'all' : prefs.num);
// Narrow the chosen set to one kind or one place. "All" only carries over when the set gets smaller.
export function narrow(dim, id) {
  const s = getSet(prefs.set), to = getSet(swapped(s, dim, id));
  if (prefs.num === 'all' && to.has.length > s.has.length) prefs.num = 10; prefs.set = to.id; savePrefs();
}
export function setNum(n) { prefs.num = n; savePrefs(); }
const runName = r => r.name || getSet(r.set).name; // "Ones you missed" empties as you go, so the name is kept with the quiz
const doneSoFar = k => (run[k] && !run[k].done ? run[k].items.filter(x => (k === 'quiz' ? x.pick : x.r != null)).length : 0);
// With no signal, only the photos already on this device can be asked about.
const usable = s => s.has.filter(a => quizPhotos(a).length);

/* ---------- picking what to practice, shared by both ---------- */
export function setup(kind) {
  const s = getSet(prefs.set); if (s.id !== prefs.set) choose(s.id); // a set can run out, like the ones you missed
  const n = usable(s).length, short = n < s.has.length, opts = [10, 20, 50].filter(x => x < n), all = 'all';
  const num = howMany(n), total = num === all ? n : num, w = say[kind], r = run[kind], cont = doneSoFar(kind) > 0;
  const faces = [...new Set([s.cover, ...s.has])].slice(0, 5), isFam = s.kind === 'family', base = s.base || s.id, fam = isFam && setById[base];
  const cell = x => `<button class="cell" data-pick="${x.id}" aria-pressed="${x.id === base}"><i class="dot" style="background:${x.color[0]}"></i><b>${esc(x.name)}</b><small>${x.has.length}</small></button>`;
  const cut = [['kind', 'Kind', 'Any', s.only], ['place', 'Place', 'Anywhere', s.place]].filter(([d]) => choices(s, d).length);
  const missed = missedIds().length ? [getSet('missed')] : [];
  return {
    label: kind === 'quiz' ? 'Quiz' : 'Flashcards', tab: kind, cls: 'setup', theme: s.color, top: cont ? 'var(--ink)' : '', html: `
${cont ? `<a class="slab keep" href="#/${kind}/play"><b>Keep going</b><span>${esc(runName(r))}, ${r.i + 1}\u00a0of\u00a0${r.items.length}</span>${icon.go}</a>` : ''}
<section class="chosen field" style="${tint(s.color)}"><p class="verb">${w.verb}</p>${bigName(s.name, 60, 100)}
<div class="faces" aria-hidden="true">${faces.map(a => thumb(a)).join('')}</div>
${cut.length ? `<div class="narrower">${cut.map(([d, label, none, now]) => `<button data-narrow="${d}"><span><small>${label}</small><b>${now ? esc(setById[now].name) : none}</b></span>${icon.go}</button>`).join('')}</div>` : ''}
${n ? `<div class="many" role="group" aria-label="How many"><span>How many</span>${[...opts, all].map(o => `<button data-num="${o}" aria-pressed="${o === num}">${o === all ? 'All ' + n : o}</button>`).join('')}</div>
<button class="slab ${cont ? 'alt' : ''}" data-start="${kind}"><b>${cont ? 'Start a new one' : 'Start'}</b><span>${count(total, ...w.noun)}</span>${icon.go}</button>` : ''}${short ? `<p class="nosig">No signal right now, and ${n ? `only ${n} of these ${s.has.length} have` : 'none of these have'} a photo saved.</p>` : ''}</section>
<p class="how">${w.how}</p>
<section class="pick"><h2>Pick a set</h2><div class="cells">${[...missed, ...quickSets().slice(0, 1), setById.all, ...quickSets().slice(1)].map(cell).join('')}</div>
<h2>By place</h2><div class="cells">${placeSets().map(cell).join('')}</div>
<h2>By kind</h2><div class="cells">${groups.map(g => cell(setById[g.id])).join('')}<button class="cell" data-families aria-pressed="${isFam}"><b>${fam ? esc(fam.name) : 'Just one family'}</b>${fam ? `<small>${fam.has.length}</small>` : icon.go}</button></div></section>` };
}
export function familySheet(done) {
  const d = document.createElement('dialog'); d.className = 'sheet';
  const list = q => { const hits = q.trim() && new Set(search(q, 999).map(r => r.a.family)); return groups.map(g => { const fs = [...g.families].sort((a, b) => b.seen - a.seen).filter(f => !hits || hits.has(f.id)); return fs.length ? `<h3>${esc(g.name)}</h3>${fs.map(f => `<button data-fam="${f.id}">${thumb(f.has.find(a => a.id === f.cover) || f.has[0])}<b>${esc(f.name)}</b><small>${f.has.length}</small></button>`).join('')}` : ''; }).join('') || '<p class="none">No family with that name.</p>'; };
  d.innerHTML = `<header><h2>Pick a family</h2><button class="shut" aria-label="Close">${icon.x}</button></header><div class="search">${icon.find}<input type="search" placeholder="Find a family" aria-label="Find a family" autocomplete="off" autocorrect="off" spellcheck="false"></div><div class="sc">${list('')}</div>`;
  $('input', d).addEventListener('input', e => { $('.sc', d).innerHTML = list(e.target.value); });
  openSheet(d, e => { const b = e.target.closest('[data-fam]'); if (b) { done(b.dataset.fam); return true; } });
}
export function narrowSheet(dim, done) {
  const s = getSet(prefs.set), now = (dim === 'kind' ? s.only : s.place) || '', d = document.createElement('dialog'); d.className = 'sheet narrow';
  d.innerHTML = `<header><h2>${dim === 'kind' ? 'Pick a kind' : 'Pick a place'}</h2><button class="shut" aria-label="Close">${icon.x}</button></header><div class="sc">${choices(s, dim).map(o => `<button data-to="${o.id}" aria-pressed="${o.id === now}">${thumb(o.face)}<b>${esc(o.name)}</b><small>${o.set.has.length}</small></button>`).join('')}</div>`;
  openSheet(d, e => { const b = e.target.closest('[data-to]'); if (b) { narrow(dim, b.dataset.to); done(!e.detail); return true; } });
}
export function openSheet(d, onClick) {
  document.body.append(d); const h = $('h2', d); if (h) { h.id ||= 'st'; d.setAttribute('aria-labelledby', h.id); } else d.setAttribute('aria-label', 'Search');
  quiet.start(); d.showModal(); d.tabIndex = -1; d.focus({ preventScroll: true }); $('[aria-pressed=true]', d)?.scrollIntoView({ block: 'center' });
  const close = () => { if (d.dataset.bye) return; d.dataset.bye = 1; const end = () => { d.close(); d.remove(); quiet.start(); }; if (calm()) return end(); d.classList.add('bye'); setTimeout(end, 200); };
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  d.addEventListener('click', e => { if (e.detail > 0 && quiet.blocks(e)) return; if (e.target === d || e.target.closest('.shut') || onClick?.(e)) close(); });
  return close;
}

// Ask first when starting something new would throw away a fair amount of work.
export function startOver(kind, go, keep) {
  const r = run[kind]; if (doneSoFar(kind) < 10) return go();
  const d = document.createElement('dialog'); d.className = 'sheet ask2';
  d.innerHTML = `<header><h2>Finish the last one?</h2><button class="shut" aria-label="Close">${icon.x}</button></header><p><b>${esc(runName(r))}</b>: you’re on ${r.i + 1}\u00a0of\u00a0${r.items.length}. Starting a new one replaces it.</p><div class="pairbar"><button class="slab alt" data-new><b>Start new</b></button><button class="slab" data-keep><b>Keep going</b></button></div>`;
  openSheet(d, e => { const n = e.target.closest('[data-new]'), k = e.target.closest('[data-keep]'); if (n) go(); if (k) keep(); return !!(n || k); });
}

/* ---------- quiz ---------- */
// Wrong answers come from lookalikes first, then the same family, then the same group, leaning toward animals about as common.
function options(a) {
  const near = animals.indexOf(a), by = l => l.filter(x => x !== a).map(x => [Math.random() * (1 + Math.abs(animals.indexOf(x) - near) / 120), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const out = new Set(shuffle(a.mix.map(m => animalById[m.id])).slice(0, Math.random() < 0.5 ? 1 : 2));
  for (const pool of [familyById[a.family].has, setById[a.group].has, animals]) for (const x of by(pool)) { if (out.size >= 3) break; out.add(x); }
  return shuffle([a, ...out]).map(x => x.id);
}
const quizPhotos = a => { const have = a.photos.map((p, k) => k).filter(k => saved(a.photos[k])), ok = have.filter(k => !a.photos[k].hard); return ok.length ? ok : have.slice(0, 1); };
const pickPhoto = a => { const o = quizPhotos(a); return o[Math.floor(Math.random() * o.length)]; };
export function startQuiz(ids) {
  const s = getSet(prefs.set), pool = ids ? ids.map(i => animalById[i]) : usable(s);
  const n = ids ? pool.length : prefs.num === 'all' ? pool.length : Math.min(prefs.num, pool.length);
  run.quiz = { set: s.id, name: s.name, i: 0, items: shuffle(pool).slice(0, n).map(a => ({ id: a.id, p: pickPhoto(a) ?? 0, opts: options(a), pick: null })) };
  saveRun('quiz');
}
const progress = (items, i, ok) => {
  if (items.length > 50) { const r = items.filter(x => ok(x) === true).length, w = items.filter(x => ok(x) === false).length; return `<div class="prog long" aria-hidden="true"><i class="ok" style="flex:${r}"></i><i class="no" style="flex:${w}"></i><i style="flex:${items.length - r - w}"></i></div>`; }
  return `<div class="prog" aria-hidden="true">${items.map((x, k) => { const v = ok(x); return `<i class="${v === true ? 'ok' : v === false ? 'no' : ''} ${k === i ? 'now' : ''}"></i>`; }).join('')}</div>`;
};
const quizOk = x => (x.pick ? x.pick === x.id : null);
const playBar = (kind, i, n, prog) => `<header class="pbar"><a href="#/${kind}" data-end>${icon.x}<span>Close</span></a>${prog}<span class="n">${i + 1} of ${n}</span></header>`;

export function quiz() {
  const Q = run.quiz; if (!Q) return null; if (Q.i >= Q.items.length) return quizDone();
  const q = Q.items[Q.i], a = animalById[q.id];
  return {
    label: 'Quiz', tab: 'quiz', cls: `play quiz ${q.pick ? 'answered' : ''}`, preload: nextPhoto(), html: `${playBar('quiz', Q.i, Q.items.length, progress(Q.items, Q.i, quizOk))}
<div class="shot" style="${tint(a.color)}">${whole(a, a.photos[q.p], 'The animal to name', true)}</div>
<div class="panel"><h1 class="ask">What is this?</h1>
<div class="opts">${q.opts.map((o, k) => option(o, k, q)).join('')}</div>
<div class="after" aria-live="polite">${q.pick ? explain(q) : ''}</div></div>
<button class="slab nextq" data-next><b>${Q.i + 1 < Q.items.length ? 'Next' : 'See how you did'}</b>${icon.go}</button>` };
}
function option(o, k, q) {
  const a = animalById[o], st = !q.pick ? '' : o === q.id ? 'right' : o === q.pick ? 'wrong' : 'gone', yes = q.pick === q.id;
  return `<button data-answer="${o}" class="${st}" ${q.pick ? 'tabindex="-1"' : ''}><kbd>${k + 1}</kbd>${q.pick && st !== 'gone' ? thumb(a) : ''}<span class="tx">${st === 'right' ? `<small>${yes ? 'Yes, it’s' : 'It’s'} ${an(a.name)}</small>` : st === 'wrong' ? '<small>You said</small>' : ''}<b>${esc(a.name)}</b></span>${st === 'right' ? icon.ok : st === 'wrong' ? icon.x : ''}</button>`;
}
// The clue describes a typical adult, so say so when the photo shows a young one or another color, unless it covers both already.
const ODD = /young|chick|pup\b|hatchling|female|colors|form\b|phase/i;
const explain = q => {
  const a = animalById[q.id], note = a.photos[q.p].note || '', odd = ODD.test(note) && !/^with/i.test(note);
  return `<p class="sr">${q.pick === q.id ? 'Right' : 'Not quite'}. It’s ${an(a.name)} ${esc(a.name)}.</p><p class="lead">${odd ? `<b>This photo: ${esc(note[0].toLowerCase() + note.slice(1))}.</b> ${/\bmales?\b|females?\b|, or /i.test(a.clue) ? '' : 'Usually: '}` : ''}${dot(a.clue)}</p><a class="more" href="#/a/${a.id}">More photos and facts</a>`;
};
const nextPhoto = () => { const x = run.quiz?.items[run.quiz.i + 1]; return x ? [`photos/${animalById[x.id].photos[x.p].file}`, ...x.opts.map(o => thumbUrl(animalById[o]))] : []; };

export function answer(id) {
  const Q = run.quiz, q = Q?.items[Q.i]; if (!q || q.pick) return;
  q.pick = id; const right = id === q.id; markAnswer(q.id, right); saveRun('quiz'); quiet.start();
  const root = $('main'), before = new Map($$('[data-answer]', root).map(b => [b.dataset.answer, b.getBoundingClientRect()]));
  $('.opts', root).innerHTML = q.opts.map((o, k) => option(o, k, q)).join('');
  $('.after', root).innerHTML = explain(q); root.classList.add('answered');
  const now = $$('.prog:not(.long) i', root)[Q.i]; if (now) now.classList.add(right ? 'ok' : 'no'); else $('.prog', root).outerHTML = progress(Q.items, Q.i, quizOk);
  navigator.vibrate?.(right ? 12 : [18, 50, 18]);
  $('[data-next]', root).focus({ preventScroll: true });
  if (calm()) return;
  for (const b of $$('.right, .wrong', root)) { // each answer slides from where it was to where it ends up
    const o = before.get(b.dataset.answer), n = b.getBoundingClientRect();
    b.animate([{ transform: `translateY(${o.top - n.top}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' });
    $('.ic', b)?.animate([{ transform: 'scale(.2) rotate(-20deg)' }, { transform: 'none' }], { duration: 320, delay: 60, fill: 'backwards', easing: 'cubic-bezier(.3,1.7,.5,1)' });
    if (b.classList.contains('wrong')) $('.tx', b).animate([0, -7, 6, -3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300 });
  }
  $('.after', root).animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: 90, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
}
export function nextQuestion() { const Q = run.quiz; if (!Q?.items[Q.i]?.pick) return false; Q.i++; if (Q.i >= Q.items.length) Q.done = true; saveRun('quiz'); return Q.done ? 'done' : 'next'; }

const verdict = (k, n) => (k === n ? 'Every single one.' : k / n >= 0.8 ? 'You’d recognize most of these out there.' : k / n >= 0.5 ? 'Getting there. Another round on the ones you missed will do it.' : 'That was a tough one. Do these again while they’re fresh.');
export function quizDone() {
  const Q = run.quiz; if (!Q?.done) return null; const n = Q.items.length, miss = Q.items.filter(x => x.pick && x.pick !== x.id), k = Q.items.filter(quizOk).length;
  return done('quiz', k, n, verdict(k, n), Q.items.map(x => [x.id, quizOk(x)]), miss.map(x => animalRow(animalById[x.id], `<span class="said">${icon.x}You said ${esc(animalById[x.pick].name)}</span>${esc(animalById[x.id].clue)}`)), miss.length);
}
function done(kind, k, n, line, marks, rows, left) {
  const q = kind === 'quiz', thing = left === 1 ? 'that one' : `those ${left}`;
  return {
    label: q ? 'Your results' : 'Your cards', tab: kind, cls: 'done', html: `
<section class="score"><h1><b>${k}</b> of ${n}</h1><p class="lead">${line}</p></section>
<div class="marks" role="img" aria-label="${k} right out of ${n}">${marks.map(([id, ok], i) => `<span class="${ok ? 'ok' : 'no'}" style="--k:${Math.min(i, 24)}"><img src="${thumbUrl(animalById[id])}" alt="" decoding="async"><i>${ok ? icon.ok : icon.x}</i></span>`).join('')}</div>
${rows.length ? `<section class="missed"><h2>${q ? 'What you missed' : 'To go over'}</h2><div class="rows">${rows.join('')}</div></section>` : ''}
<div class="pairbar"><a class="slab alt" href="#/${kind}"><b>${q ? 'New quiz' : 'New set'}</b></a>${left ? `<button class="slab" data-again="${kind}"><b>${q ? `Try ${thing} again` : `Go over ${thing}`}</b></button>` : `<a class="slab" href="#/${q ? 'cards' : 'quiz'}"><b>${q ? 'Flashcards' : 'Try a quiz'}</b></a>`}</div>` };
}
export function again(kind) { const { set, name } = run[kind]; if (kind === 'quiz') startQuiz(run.quiz.items.filter(x => x.pick !== x.id).map(x => x.id)); else startCards(run.cards.items.filter(x => !x.r).map(x => x.id)); Object.assign(run[kind], { set, name }); saveRun(kind); }

/* ---------- flashcards ---------- */
export function startCards(ids) {
  const s = getSet(prefs.set), pool = ids ? ids.map(i => animalById[i]) : usable(s), n = ids ? pool.length : prefs.num === 'all' ? pool.length : Math.min(prefs.num, pool.length);
  run.cards = { set: s.id, name: s.name, i: 0, flipped: false, items: shuffle(pool).slice(0, n).map(a => ({ id: a.id, p: quizPhotos(a)[0] ?? 0, r: null })) };
  saveRun('cards');
}
// How many photos fit on the front, and whether they stack or sit side by side: whichever covers most of the card.
function arrange(photos) {
  const W = wide() ? Math.min(innerWidth - 184, 1040) : Math.min(innerWidth - 32, 560), H = innerHeight - (wide() ? 290 : 212); let best = { score: 0 };
  for (let k = 1; k <= Math.min(3, photos.length); k++) for (const dir of ['col', 'line']) {
    const use = photos.slice(0, k), r = use.map(p => p.w / p.h), fill = dir === 'col' ? r.reduce((s, x) => s + W / x, 0) / H : r.reduce((s, x) => s + H * x, 0) / W;
    if (fill > 1.05) continue; // that would cut off a face or a tail
    const score = Math.min(1, fill) - k * 0.04; if (score > best.score) best = { score, dir, use };
  }
  return best;
}
const cardOk = x => (x.r == null ? null : !!x.r);
export function cards() {
  const D = run.cards; if (!D) return null; if (D.i >= D.items.length) return cardsDone();
  const c = D.items[D.i], a = animalById[c.id], main = a.photos[c.p], nx = D.items[D.i + 1], pics = arrange([main, ...a.photos.filter((p, k) => k !== c.p && !p.hard)]);
  return {
    label: 'Flashcards', tab: 'cards', cls: `play deck ${D.flipped ? 'flipped' : ''}`, after: dragCard, preload: nx ? [`photos/${animalById[nx.id].photos[nx.p].file}`] : [], html: `${playBar('cards', D.i, D.items.length, progress(D.items, D.i, cardOk))}
<div class="stage">${D.i + 1 < D.items.length ? '<div class="under" aria-hidden="true"></div>' : ''}<div class="fc"><div class="in">
<div class="face front" role="button" tabindex="0" aria-label="Flashcard. Flip it to see what it is" ${D.flipped ? 'inert' : ''}><div class="pics ${pics.dir}">${pics.use.map((p, k) => whole(a, p, k ? '' : 'What is this?', true)).join('')}</div><p class="q"><b>What is this?</b><span>${icon.flip}Tap to flip</span></p></div>
<div class="face rear field" style="${tint(a.color)}" ${D.flipped ? '' : 'inert'}><div class="rp">${whole(a, main, '', true, 'cover')}</div><div class="rt"><div class="rs">${bigName(a.name, innerHeight < 780 ? 42 : 54, 64)}<p class="nm">${a.hawaiian ? `<b lang="haw">${esc(a.hawaiian)}</b>` : ''}<i>${esc(a.sci)}</i></p>${howCommon(a)}<p class="lead">${dot(a.clue)}</p>${dangerBlock(a, true)}<dl><div><dt>Size</dt><dd>${esc(a.size.text)}</dd></div><div><dt>Depth</dt><dd>${depthWords(a)}</dd></div><div><dt>Eats</dt><dd>${esc(a.eats)}</dd></div></dl></div><a class="more" href="#/a/${a.id}">More photos and facts${icon.go}</a></div></div>
</div><span class="tag l" aria-hidden="true">Didn’t know</span><span class="tag r" aria-hidden="true">Knew it</span></div></div>
<div class="acts"><button class="slab flipit" data-flip><b>Flip it</b><kbd>space</kbd></button><div class="pairbar"><button class="slab alt" data-know="0"><kbd>←</kbd><b>Didn’t know</b></button><button class="slab" data-know="1"><b>Knew it</b><kbd>→</kbd></button></div></div>` };
}
export function flip() {
  const D = run.cards, root = $('main.deck'); if (!D || !root) return; D.flipped = !D.flipped; saveRun('cards'); quiet.start();
  root.classList.toggle('flipped', D.flipped); $('.front', root).inert = D.flipped; $('.rear', root).inert = !D.flipped;
  // the side is hidden until halfway, a little longer on a slow phone, so try until the focus lands
  const side = D.flipped, land = tries => { const e = $(side ? '.rear .name' : '.front', root); if (!e || !root.isConnected || D.flipped !== side) return; e.tabIndex = side ? -1 : 0; e.focus({ preventScroll: true }); if (document.activeElement !== e && tries) setTimeout(land, 60, tries - 1); };
  setTimeout(land, calm() ? 0 : 200, 10);
}
let busy = false;
export async function know(v) {
  const D = run.cards, el = $('.fc'); if (!el || busy || !D.flipped) return null; busy = true;
  D.items[D.i].r = v; markAnswer(D.items[D.i].id, !!v);
  if (!calm()) await el.animate([{ transform: el.style.transform || 'none' }, { transform: `translateX(${(v ? 1 : -1) * innerWidth}px) rotate(${v ? 12 : -12}deg)` }], { duration: 220, easing: 'cubic-bezier(.4,0,.9,.6)' }).finished;
  D.i++; D.flipped = false; if (D.i >= D.items.length) D.done = true; saveRun('cards'); busy = false;
  return D.done ? 'done' : 'next';
}
export function cardsDone() {
  const D = run.cards; if (!D?.done) return null; const miss = D.items.filter(x => !x.r), k = D.items.length - miss.length;
  return done('cards', k, D.items.length, !k ? 'None yet. Go through them once more.' : miss.length ? `You knew ${k}. ${miss.length === 1 ? 'The other one is' : `The other ${miss.length} are`} worth another look.` : 'You knew every one.', D.items.map(x => [x.id, !!x.r]), miss.map(x => animalRow(animalById[x.id], esc(animalById[x.id].clue))), miss.length);
}
// Tap to turn the card over. Once it's turned, drag it right for "Knew it" or left for "Didn’t know".
function dragCard(root) {
  const el = $('.fc', root); let x0 = null, y0 = 0, dx = 0, t0 = 0, held = false; const rs = $('.rs', root), more = () => rs.classList.toggle('cut', rs.scrollHeight - rs.scrollTop - rs.clientHeight > 6);
  more(); rs.addEventListener('scroll', more, { passive: true });
  const lift = () => { el.style.transform = ''; el.style.setProperty('--l', 0); el.style.setProperty('--r', 0); };
  el.addEventListener('pointerdown', e => { if (e.target.closest('a') || busy) return; x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = e.timeStamp; held = false; });
  el.addEventListener('pointermove', e => {
    if (x0 === null || !run.cards.flipped) return; dx = e.clientX - x0;
    if (!held && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(e.clientY - y0)) { held = true; el.setPointerCapture(e.pointerId); }
    if (held) { el.style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)`; el.style.setProperty('--r', Math.min(1, Math.max(0, dx / 90))); el.style.setProperty('--l', Math.min(1, Math.max(0, -dx / 90))); }
  });
  el.addEventListener('pointerup', e => {
    if (x0 === null) return; const still = Math.abs(e.clientX - x0) < 9 && Math.abs(e.clientY - y0) < 9; x0 = null;
    if (!held) { if (still && !quiet.blocks(e)) flip(); return; }
    if (Math.abs(dx) > 90 || (Math.abs(dx) > 40 && e.timeStamp - t0 < 250)) el.dispatchEvent(new CustomEvent('know', { bubbles: true, detail: dx > 0 ? 1 : 0 }));
    else { if (!calm()) el.animate([{ transform: el.style.transform }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' }); lift(); }
  });
  el.addEventListener('pointercancel', () => { x0 = null; lift(); });
}
