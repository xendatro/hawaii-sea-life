// Everything the app knows, loaded once from data/animals.json, plus the sets you can browse and practice.
export let animals = [], groups = [], families = [];
export const animalById = {}, groupById = {}, familyById = {}, setById = {};

export const store = { // the prefix keeps these apart from other sites on the same address
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('sealife.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('sealife.' + key, JSON.stringify(value)); } catch { /* private mode: just don't remember */ } },
};

// Places keep one color everywhere in the app.
const PLACES = [
  { id: 'tidepool', name: 'Tide pools', cover: 'left-handed-hermit-crab', at: 'in tide pools', color: ['#B7D79C', '#152208'], say: 'Best visited at low tide. Walk on bare rock, and watch each pool for a full minute, since most animals come out only when nothing is moving.' },
  { id: 'shore', name: 'Rocks and beach', cover: 'aama-crab', at: 'on the shore', color: ['#D9C6A5', '#231A0A'], say: 'Animals found out of the water, on wet rock and sand. Keep an eye on the waves.' },
  { id: 'reef', name: 'Reef', cover: 'raccoon-butterflyfish', at: 'on the reef', color: ['#8FCDEB', '#04202E'], say: 'Coral and rock in shallow water, where most snorkeling and diving takes place.' },
  { id: 'sand', name: 'Sand', at: 'on the sand', color: ['#F3DC96', '#221A03'], say: 'Many of these animals lie buried, with only eyes, a bump or a trail showing.' },
  { id: 'openwater', name: 'Open water', cover: 'spinner-dolphin', at: 'in open water', color: ['#1B4FA3', '#FFFFFF'], say: 'Beyond the reef edge: schools of small fish, the hunters that follow them, and large visitors such as whales and manta rays.' },
  { id: 'night', name: 'Out at night', cover: 'green-spiny-lobster', at: 'out at night', color: ['#23264A', '#E9EBFF'], say: 'Mostly hidden by day, deep under ledges and in holes. A light is needed to see them after dark.' },
];
const QUICK = [
  { id: 'top50', name: '50 most seen', color: ['#FFD400', '#1B1600'], say: 'The fifty animals reported most often in Hawaii, not counting birds.' },
  { id: 'only', name: 'Only in Hawaii', color: ['#F39A2B', '#241200'], say: 'Animals found nowhere else on earth, or almost nowhere else.' },
  { id: 'careful', name: 'Be careful', color: ['#C4162C', '#FFFFFF'], say: 'These can sting, bite, cut or cause illness. Do not touch them, and take care where you place your hands and feet.' },
];

export async function load() {
  const res = await fetch('data/animals.json');
  if (!res.ok) throw new Error('Could not load the animals');
  const d = await res.json();
  ({ animals, groups, families } = d);
  for (const a of animals) animalById[a.id] = a;
  for (const g of groups) { groupById[g.id] = g; g.families = []; g.has = []; }
  for (const f of families) { familyById[f.id] = f; f.has = []; groupById[f.group].families.push(f); }
  for (const a of animals) { familyById[a.family].has.push(a); groupById[a.group].has.push(a); }
  // animals.json is sorted by how often people see each animal, so every list already runs from common to rare
  const add = (s, has) => { setById[s.id] = { ...s, has, cover: has.find(a => a.id === s.cover) || has[0] }; };
  add(QUICK[0], animals.filter(a => a.group !== 'birds').slice(0, 50));
  add({ id: 'all', name: 'Everything', color: ['#14171A', '#FFFFFF'], say: '' }, animals);
  add(QUICK[1], animals.filter(a => ['only-hawaii', 'almost-only', 'nests-only'].includes(a.native)));
  add(QUICK[2], animals.filter(a => a.danger));
  for (const p of PLACES) add({ ...p, kind: 'place', place: p.id }, animals.filter(a => a.where.includes(p.id)));
  for (const g of groups) add({ id: g.id, name: g.name, color: g.color, say: g.say, kind: 'group', only: g.id }, g.has);
  for (const f of families) add({ id: f.id, name: f.name, color: groupById[f.group].color, say: f.say, kind: 'family' }, f.has);
  return d;
}
export const quickSets = () => QUICK.map(s => setById[s.id]);
export const placeSets = () => PLACES.map(s => setById[s.id]).filter(s => s.has.length);

// Animals you got wrong lately. One right answer takes an animal off the list.
export const missedIds = () => store.get('missed', []).filter(id => animalById[id]);
export function markAnswer(id, right) {
  const m = missedIds().filter(x => x !== id);
  if (!right) m.unshift(id);
  store.set('missed', m.slice(0, 200));
}
export function getSet(id) {
  if (id.includes('+')) return narrowed(id);
  if (id === 'missed') {
    const has = missedIds().map(i => animalById[i]);
    return has.length ? { id, name: 'Ones you missed', color: ['#E6E0F5', '#1D1433'], say: '', has, cover: has[0] } : setById.top50;
  }
  return setById[id] || setById.top50;
}

/* ---------- one kind in one place ---------- */
// Any set can be narrowed to a kind of animal, a place, or both. The id says how: "tidepool+fish", "top50+fish+reef".
export const mixId = (base, kind, place) => [base, kind, place].filter(Boolean).join('+');
function narrowed(id) {
  const [b, ...more] = id.split('+'), base = getSet(b), isKind = base.kind === 'group' || base.kind === 'family';
  const kind = isKind ? null : groupById[more.find(x => groupById[x])], place = base.kind === 'place' ? null : setById[more.find(x => setById[x]?.kind === 'place')];
  const fits = a => (!kind || a.group === kind.id) && (!place || a.where.includes(place.id));
  // "50 most seen" plus fish means the 50 most seen fish, not whichever fish made the 50
  const has = base.id === 'top50' ? animals.filter(a => fits(a) && (kind || a.group !== 'birds')).slice(0, 50) : base.has.filter(fits);
  if (!has.length || !(kind || place)) return base;
  return { ...base, id: mixId(base.id, kind?.id, place?.id), base: base.id, only: kind?.id || base.only, place: place?.id || base.place, name: mixName(base, kind, place, has.length), has, cover: [base.cover, kind && setById[kind.id].cover, place?.cover].find(a => has.includes(a)) || has[0] };
}
function mixName(base, kind, place, n) {
  const what = kind?.name, low = what?.toLowerCase(), at = place?.at, join = (...t) => t.filter(Boolean).join(' ');
  if (base.id === 'top50' && n === 50) return join('50 most seen', low, at);
  if (base.id === 'top50' && !what) return `Most seen ${at}`; // fewer than 50 there, birds still left out
  if (base.id === 'only') return [what ? `${what} found only in Hawaii` : base.name, at].filter(Boolean).join(', ');
  if (base.id === 'careful') return what ? join(what, 'to watch out for', at?.replace('out at', 'at')) : `Be careful ${at}`;
  if (base.id === 'missed') return [join(what || 'Ones', 'you missed'), at].filter(Boolean).join(', ');
  if (base.kind === 'place') return `${what} ${base.at}`;
  if (base.kind) return `${base.name} ${at}`;
  return what ? join(what, at) : place.name;
}
// The id of a set with its kind or place changed. In "Fish in tide pools" either half can be swapped for another.
export function swapped(s, dim, x) {
  const b = getSet(s.base || s.id), kind = dim === 'kind' ? x : s.only, place = dim === 'place' ? x : s.place;
  if (b.kind !== 'place' && b.kind !== 'group') return mixId(b.id, kind, place);
  return (b.kind === 'place' ? mixId(place, kind) : mixId(kind, place)) || 'all';
}
// What a set can be narrowed to, leaving out anything with fewer than two animals. Small sets aren't worth splitting.
export function choices(s, dim) {
  const b = getSet(s.base || s.id), isKind = dim === 'kind', now = isKind ? s.only : s.place;
  if (isKind ? b.kind === 'family' || (b.kind === 'group' && !s.base) : b.kind === 'place' && !s.base) return [];
  const mix = x => getSet(swapped(s, dim, x)), all = mix('');
  const list = (isKind ? groups : PLACES).map(x => ({ id: x.id, name: x.name, set: mix(x.id) })).filter(o => o.set.id === swapped(s, dim, o.id) && (o.set.has.length > 1 || o.id === now));
  if (!now && (b.has.length < 10 || list.length < 2)) return [];
  const out = [{ id: '', name: isKind ? 'Any kind' : 'Anywhere', set: all }, ...list], used = new Set();
  for (const o of out) { const own = o.id ? setById[o.id].cover : all.cover; o.face = [own, ...o.set.has].find(a => a && o.set.has.includes(a) && !used.has(a)) || o.set.cover; used.add(o.face); } // a different photo on each row
  return out;
}

/* ---------- search ---------- */
export const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ʻʼ‘’'`]/g, '').replace(/[-]/g, ' ').toLowerCase();
const words = t => plain(t).split(/\s+/).filter(Boolean);
function near(a, b) { // one typo apart, comparing b against the start of a
  if (b.length < 5) return false;
  for (const n of [b.length - 1, b.length, b.length + 1]) {
    const s = a.slice(0, n);
    if (Math.abs(s.length - b.length) > 1) continue;
    let i = 0; while (i < s.length && i < b.length && s[i] === b[i]) i++;
    const x = s.slice(i), y = b.slice(i);
    if (x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))) return true;
  }
  return false;
}
// Names people type for things that are called something else here, and spellings too far off for near().
const ALSO = { starfish: 'sea star', seastar: 'sea star', blowfish: 'puffer', anenome: 'anemone', anemonie: 'anemone', hummuhummu: 'humuhumu', humahuma: 'humuhumu', slug: 'nudibranch', seaslug: 'nudibranch', jellies: 'jelly', manowar: 'man of war', stingrays: 'stingray', sandfish: 'sand', baitball: 'scad', baitfish: 'scad' };
let index;
function find(ks) {
  const all = (ws, test) => ks.every(k => ws.some(w => test(w, k))), starts = (w, k) => w.startsWith(k), glued = ks.join('');
  const ends = ws => ks.length <= ws.length && ks.every((k, i) => ws[ws.length - ks.length + i].startsWith(k)); // "shark" should mean sharks, not a sharksucker
  const out = [];
  for (const x of index) {
    let rank = 99, via = '';
    if (glued.length > 2 && (ends(x.name) || (x.oneFam && ends(x.fam)))) rank = -1;
    else if (glued.length > 2 && x.oneFam && x.fam.join(' ').startsWith(ks.join(' '))) rank = -0.5;
    else if (x.name.join(' ').startsWith(ks.join(' '))) rank = 0;
    else if (all(x.name, starts)) rank = 1;
    else if (x.haw.join('').startsWith(glued)) rank = 2;
    else if (x.haw.length && all(x.haw, starts)) rank = 2.5;
    else {
      const other = x.also.find(o => all(o.w, starts));
      if (other) { rank = 3; via = other.n; }
      else if (all([...x.name, ...x.fam], starts)) rank = 4;
      else if (all(x.sci, starts)) rank = 5;
      else if (glued.length > 4 && x.name.join('').startsWith(glued)) rank = 5;
      else if (all([...x.name, ...x.fam, ...x.haw], (w, k) => starts(w, k) || near(w, k))) rank = 6;
    }
    if (rank < 99) out.push({ a: x.a, rank, seen: x.seen, via });
  }
  return out;
}
export function search(q, limit = 40) {
  const ks = words(q);
  if (!ks.length) return [];
  index ||= animals.map((a, seen) => { const f = familyById[a.family].name; return { a, seen, name: words(a.name), also: [...a.also, ...(a.sciAlso || [])].map(n => ({ n, w: words(n) })), haw: words(a.hawaiian), fam: words(f), oneFam: !/[&,]/.test(f), sci: words(a.sci) }; });
  // as typed, then with two neighboring words run together ("parrot fish"), then with a word swapped for what it's called here
  const other = k => ALSO[k] || (k.length > 4 && ALSO[Object.keys(ALSO).find(n => n.startsWith(k))]);
  const tries = [ks, ...ks.slice(1).map((k, i) => [...ks.slice(0, i), ks[i] + k, ...ks.slice(i + 2)])];
  for (const t of [...tries]) if (t.some(other)) tries.push(t.flatMap(k => words(other(k) || k)));
  const best = new Map();
  for (const t of tries) for (const r of find(t)) if (!best.has(r.a) || r.rank < best.get(r.a).rank) best.set(r.a, r);
  const out = [...best.values()], top = Math.min(...out.map(o => o.rank)); // guesses at a typo only count when nothing else fits
  return out.filter(o => o.rank < 6 || top === 6).sort((p, r) => p.rank - r.rank || p.seen - r.seen).slice(0, limit);
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
