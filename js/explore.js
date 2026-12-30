// Home, search, the lists (group, family, place) and the animal card.
import { animals, groups, animalById, familyById, groupById, getSet, mixId, quickSets, placeSets, search, plain } from './data.js';
import { $, $$, icon, esc, count, tint, thumb, whole, animalTile, animalRow, bar, bigName, depthFigure, dangerBlock, thumbUrl, dot, refs, howCommon } from './ui.js';
import { offlineLabel } from './offline.js';

export const ui = { q: '' };

/* ---------- home ---------- */
export function home() {
  return {
    label: ui.q ? 'Search' : 'Explore', tab: 'explore', cls: 'home', html: `
<header class="top"><h1 class="brand">Hawaii sea life</h1><button class="plane" data-offline>${offlineLabel()}</button></header>
${searchBox('q', ui.q)}
<div id="results">${ui.q ? results(ui.q) : browse()}</div>` };
}
export const searchBox = (id, q, hint = `Search ${animals.length} animals by name`) => `<div class="search" role="search">${icon.find}<input id="${id}" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${hint}" aria-label="Search ${animals.length} animals by name" value="${esc(q)}"><button class="clear" data-clear aria-label="Clear search" ${q ? '' : 'hidden'}>${icon.x}</button></div>`;

export function browse() {
  const q = quickSets(), ic = { top50: icon.eye, only: icon.isle, careful: icon.warn };
  return `<nav class="quick" aria-label="Good places to start">${q.map(s => `<a href="#/s/${s.id}" class="${s.id}">${ic[s.id]}<span>${s.name}</span></a>`).join('')}</nav>
<section aria-label="By kind" class="kinds">${groups.map((g, k) => `<a class="kind field ${k ? '' : 'first'}" href="#/g/${g.id}" style="${tint(g.color)}"><span class="tx"><b>${esc(g.name)}</b><small>${g.has.length}</small></span>${thumb(animalById[g.cover], 'fetchpriority="high"').replace('loading="lazy" ', '')}</a>`).join('')}</section>
<section class="places"><h2>By place</h2><div>${placeSets().map(p => `<a class="place field" href="#/s/${p.id}" style="${tint(p.color)}">${thumb(p.cover)}<span class="tx"><b>${p.name}</b><small>${p.has.length}</small></span></a>`).join('')}</div></section>
<footer class="about"><p>Every fact links to its source. Common, uncommon and rare describe Hawaiian waters and come from local guides and scientists or, where they do not say, from the number of sightings logged in Hawaii on iNaturalist. “Most seen” uses the same sightings.</p><p>Photos are cropped to show the animal. The name under each one links to the original.</p></footer>`;
}

/* ---------- search ---------- */
function mark(name, q) {
  const ks = plain(q).split(/\s+/).filter(Boolean);
  return name.split(' ').map(w => {
    const p = plain(w).trim(), k = ks.find(x => p.startsWith(x)); if (!k) return esc(w);
    let n = 0, used = 0; while (used < k.length && n < w.length) { if (plain(w[n])) used++; n++; }
    return `<mark>${esc(w.slice(0, n))}</mark>${esc(w.slice(n))}`;
  }).join(' ');
}
export function results(q) {
  const all = search(q, 999), r = all.slice(0, 100);
  if (!r.length) return `<div class="none"><p class="lead">Nothing called “${esc(q.trim())}”.</p><p>Try the first few letters, or just the kind of animal, like crab or eel.</p></div>`;
  return `<p class="sr" aria-live="polite">${count(all.length, 'match', 'matches')}</p><div class="rows">${r.map(({ a, via }) => animalRow(a, `${esc(familyById[a.family].name)}${via ? `. Also called ${mark(via, q)}` : a.hawaiian ? `, <i lang="haw">${mark(a.hawaiian, q)}</i>` : ''}`, mark(a.name, q))).join('')}</div>${all.length > r.length ? `<p class="rest">Showing ${r.length} of ${all.length}. Keep typing to narrow it down.</p>` : ''}`;
}

/* ---------- lists ---------- */
const doors = id => `<div class="doors"><button data-practice="quiz" data-set="${id}">${icon.quiz}<span>Quiz me on these</span></button><button data-practice="cards" data-set="${id}">${icon.cards}<span>Flashcards</span></button></div>`;
const partDoors = (id, name = getSet(id).name) => `<div class="mini"><button data-practice="quiz" data-set="${id}" aria-label="Quiz me on ${esc(name)}">${icon.quiz}<span>Quiz</span></button><button data-practice="cards" data-set="${id}" aria-label="Flashcards: ${esc(name)}">${icon.cards}<span>Flashcards</span></button></div>`;
const listHead = (s, sub, back, trail) => `<header class="head field" style="${tint(s.color)}">${bar(back, { trail })}<div class="ti">${bigName(s.name, 72, 124)}<p>${sub}</p></div>${doors(s.id)}</header>`;
const crumb = (...parts) => parts.length < 2 ? '' : `<nav class="trail" aria-label="Where you are">${parts.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join(icon.go)}</nav>`;

export function group(id, back) {
  const g = groupById[id]; if (!g) return null;
  const s = getSet(id), fams = [...g.families].sort((p, q) => q.seen - p.seen);
  return {
    label: g.name, tab: 'explore', cls: 'list', theme: s.color, html: `${listHead(s, `${count(g.has.length, 'kind', 'kinds')} in ${count(fams.length, 'family', 'families')}. ${esc(g.say)}`, back('#/', 'Explore'), crumb(['#/', 'Explore']))}
<div class="quilt fams">${fams.map((f, k) => { const one = f.has.length === 1, c = f.has.find(a => a.id === f.cover) || f.has[0]; return `<a class="tile ${k ? '' : 'big'}" href="${one ? '#/a/' + f.has[0].id : '#/f/' + f.id}" ${one ? `data-morph="${f.has[0].id}"` : ''}>${thumb(c)}<span class="tx"><b>${esc(f.name)}</b><small>${one ? 'Just the one' : f.has.length + ' kinds'}</small></span></a>`; }).join('')}</div>` };
}
export function family(id, back) {
  const f = familyById[id]; if (!f) return null;
  const g = groupById[f.group], s = getSet(id);
  return {
    label: f.name, tab: 'explore', cls: 'list', theme: s.color, html: `${listHead(s, `${count(f.has.length, 'kind', 'kinds')} in Hawaii, most seen first. ${esc(f.say)}`, back('#/g/' + g.id, g.name), crumb(['#/', 'Explore'], ['#/g/' + g.id, g.name]))}
<div class="quilt">${f.has.map((a, k) => animalTile(a, k === 0)).join('')}</div>` };
}
// A long list is split by kind, with buttons to jump to each part. Tide pools start with what people go there for.
const PAGE = 60, POOL = ['crustaceans', 'molluscs', 'echinoderms'];
export function place(id, back) {
  const s = getSet(id); if (!s || s.id !== id) return null;
  const risky = id === 'careful', worst = risky ? s.has.filter(a => a.danger.level === 'serious') : [], rest = s.has.filter(a => !worst.includes(a));
  const tile = (a, big) => animalTile(a, big, risky ? `<small>${esc(a.danger.title)}</small>` : undefined);
  const order = id === 'tidepool' ? [...groups].sort((p, q) => (POOL.indexOf(q.id) >= 0) - (POOL.indexOf(p.id) >= 0)) : groups;
  const parts = [['worst', 'The dangerous ones', worst, s.color], ...order.map(g => [g.id, g.name, rest.filter(a => a.group === g.id), g.color])].filter(p => p[2].length);
  const n = count(s.has.length, 'animal', 'animals'), long = s.has.length > PAGE && parts.length > 1;
  const body = long
    ? `<nav class="jump" aria-label="Jump to">${parts.map(([k, name, h, c]) => `<button data-jump="${k}"><i class="dot" style="background:${c[0]}"></i><b>${esc(name)}</b><small>${h.length}</small></button>`).join('')}</nav>${parts.map(([k, name, h]) => `<section class="part" id="part-${k}"><header><h2>${esc(name)} <small>${h.length}</small></h2>${risky || h.length < 2 ? '' : partDoors(mixId(id, k))}</header><div class="quilt">${h.map(a => tile(a, false)).join('')}</div></section>`).join('')}`
    : `<div class="quilt">${s.has.map((a, k) => tile(a, k === 0)).join('')}</div>`;
  const how = !long ? `${n}, most seen first.` : risky ? `${n}, the dangerous ones first.` : `${n} by kind, most seen first in each.`;
  return { label: s.name, tab: 'explore', cls: 'list', theme: s.color, html: `${listHead(s, `${how} ${esc(s.say)}`, back('#/', 'Explore'), crumb(['#/', 'Explore']))}${body}` };
}

/* ---------- the animal card ---------- */
const LIC = { cc0: 'CC0', 'cc-by': 'CC BY', 'cc-by-nc': 'CC BY-NC', 'cc-by-sa': 'CC BY-SA', 'cc-by-nc-sa': 'CC BY-NC-SA', pd: 'Public domain' };
const credit = p => `${esc(p.by)}, ${LIC[p.lic] || esc(p.lic)}`;
const NATIVE = { 'only-hawaii': ['Only in Hawaii', 'Found nowhere else on earth'], 'almost-only': ['Almost only in Hawaii', 'Found almost nowhere else on earth'], 'nests-only': ['Nests only in Hawaii', 'Feeds far out over the Pacific'], unsure: ['Possibly native', 'How it reached Hawaii is not known'], native: ['Native', 'Also lives in other parts of the world'], introduced: ['Introduced', 'Brought to Hawaii by people'] };

const near = (p, r) => Math.max(p.w / p.h / r, r / (p.w / p.h)) < 1.2;
export function animal(id, back) {
  const a = animalById[id]; if (!a) return null;
  const f = familyById[a.family], g = groupById[a.group], kin = f.has.length > 1 ? f.has : g.has, next = kin[(kin.indexOf(a) + 1) % kin.length];
  const parent = f.has.length > 1 ? ['#/f/' + f.id, f.name] : ['#/g/' + g.id, g.name];
  const r0 = Math.min(1.6, Math.max(0.95, a.photos[0].w / a.photos[0].h)), nat = NATIVE[a.native];
  const out = { day: [icon.sun, 'Day'], night: [icon.moon, 'Night'], both: [icon.sun + icon.moon, 'Day and night'] }[a.group === 'corals-jellies' && a.active === 'both' ? '' : a.active];
  const same = t => plain(t).replace(/ /g, ''), also = a.also.filter(n => same(n) !== same(a.name)); // skip ones that only differ by a space or hyphen
  const eats = `<div><dt>Eats</dt><dd>${esc(a.eats)}</dd></div>`, home = `<div><dt>${nat[0]}</dt><dd class="light">${nat[1]}</dd></div>`; // when it's out is left off if no source says
  const trail = crumb(['#/', 'Explore'], ['#/g/' + g.id, g.name], ...(f.has.length > 1 ? [['#/f/' + f.id, f.name]] : []));
  return {
    label: a.name, tab: 'explore', cls: 'card', theme: a.color, after: cardReady, html: `
<div class="field cbar" style="${tint(a.color)}">${bar(back(...parent), { title: a.name, trail })}</div>
<div class="field chead" style="${tint(a.color)}">
  <section class="photos" aria-label="Photos"><div class="strip n${a.photos.length}" style="--r0:${r0.toFixed(4)}">${a.photos.map((p, k) => `<figure>${whole(a, p, `${a.name}${p.note ? ', ' + p.note.toLowerCase() : ''}, photo ${k + 1} of ${a.photos.length}`, k === 0, near(p, r0) ? 'cover' : '', k ? '' : thumbUrl(a))}<figcaption>${p.note ? `<b>${esc(p.note)}.</b> ` : ''}<a href="${esc(p.url)}" target="_blank" rel="noopener">${credit(p)}</a></figcaption></figure>`).join('')}</div>
  ${a.photos.length > 1 ? `<div class="dots">${a.photos.map((p, k) => `<button data-dot="${k}" aria-label="Photo ${k + 1}" ${k ? '' : 'aria-current="true"'}></button>`).join('')}</div>` : ''}</section>
  <div class="names">${bigName(a.name, 60, 112)}<p>${a.hawaiian ? `<b lang="haw">${esc(a.hawaiian)}</b>` : ''}<i>${esc(a.sci)}</i></p>${also.length ? `<p class="also">Also called ${esc(also.join(', '))}</p>` : ''}${howCommon(a)}</div>
</div>
<div class="cbody">
  <div class="c0">
    ${dangerBlock(a)}
    <section class="spot"><h2>How to tell</h2><p>${esc(a.spot)}</p></section>
  </div>
  <div class="c2">
    <dl class="facts"><div><dt>Size</dt><dd>${esc(a.size.text)}</dd></div>${out ? `<div><dt>Active</dt><dd class="out">${out[0]}<span>${out[1]}</span></dd></div>${eats}${home}` : home + eats.replace('<div>', '<div class="full">')}<div class="full"><dt>Where to look</dt><dd>${esc(a.home)}</dd><dd class="tags">${placeSets().filter(p => a.where.includes(p.id)).map(p => `<a class="field" style="${tint(p.color)}" href="#/s/${p.id}">${p.name}</a>`).join('')}</dd></div></dl>
    ${depthFigure(a)}
  </div>
  <div class="c1">
    <section class="good"><h2>Good to know</h2>${a.facts.map(f => `<div>${f.topic ? `<h3>${esc(f.topic)}</h3>` : ''}<p>${esc(f.text)}</p>${refs(f.src)}</div>`).join('')}</section>
    ${a.eating ? `<section class="good"><h2>Food safety</h2><div><h3>${esc(a.eating.title)}</h3><p>${esc(a.eating.text)}</p>${refs(a.eating.src)}</div></section>` : ''}
    ${a.mix.length ? `<section class="mix"><h2>Similar to</h2>${a.mix.map(m => { const o = animalById[m.id]; return `<a class="pair" href="#/a/${o.id}" data-morph="${o.id}"><span class="two"><span>${thumb(a)}<small>This one</small></span><span>${thumb(o)}<small>${esc(o.name)}</small></span></span><span class="how">${dot(m.how)}${icon.go}</span></a>`; }).join('')}</section>` : ''}
  </div>
</div>
<nav class="next" aria-label="Next animal"><a class="row field" href="#/a/${next.id}" style="${tint(next.color)}" data-replace data-morph="${next.id}"><span class="tx"><small>Next in ${esc(kin === f.has ? f.name : g.name)}</small><b>${esc(next.name)}</b></span>${thumb(next)}</a></nav>` };
}
let watch;
function cardReady(root) {
  const strip = $('.strip', root), dots = $$('.dots button', root), current = k => $$('figure', strip).forEach((f, j) => f.classList.toggle('on', j === k)); current(0);
  strip?.addEventListener('scroll', () => {
    const figs = $$('figure', strip), x = strip.scrollLeft, max = strip.scrollWidth - strip.clientWidth;
    const k = x >= max - 4 ? figs.length - 1 : Math.round(x / (figs[1]?.offsetLeft - figs[0].offsetLeft || strip.clientWidth));
    current(k); dots.forEach((d, j) => (j === k ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
  }, { passive: true });
  watch?.disconnect();
  watch = new IntersectionObserver(es => es.forEach(e => {
    if (e.target.matches('.names')) $('.cbar', root)?.classList.toggle('past', !e.isIntersecting && e.boundingClientRect.top < 60);
    else if (e.isIntersecting) { e.target.classList.add('seen'); }
  }), { threshold: [0, 0.2], rootMargin: '-52px 0px 0px' });
  $$('.names, .sea', root).forEach(e => watch.observe(e));
}
