// Everything the app knows, loaded once from data/animals.json, plus the sets you can browse and practice.
export let animals = [], groups = [], families = [];
export const animalById = {}, groupById = {}, familyById = {}, setById = {};

export const store = { // the prefix keeps these apart from other sites on the same address
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('sealife.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('sealife.' + key, JSON.stringify(value)); } catch { /* private mode: just don't remember */ } },
};

// Places keep one color everywhere in the app.
const PLACES = [
  { id: 'tidepool', name: 'Tide pools', cover: 'left-handed-hermit-crab', color: ['#B7D79C', '#152208'], say: 'Go at low tide, walk on bare rock, and give each pool a full minute. Things come out once you stop moving.' },
  { id: 'shore', name: 'Rocks and beach', cover: 'aama-crab', color: ['#D9C6A5', '#231A0A'], say: 'Up out of the water, on wet rock and sand. Watch the waves as much as the animals.' },
  { id: 'reef', name: 'Reef', cover: 'raccoon-butterflyfish', color: ['#8FCDEB', '#04202E'], say: 'Where you’ll spend most of your time with a mask on.' },
  { id: 'sand', name: 'Sand', color: ['#F3DC96', '#221A03'], say: 'Looks empty until something moves. Check for eyes, bumps and drag marks.' },
  { id: 'openwater', name: 'Open water', cover: 'spinner-dolphin', color: ['#1B4FA3', '#FFFFFF'], say: 'Off the reef edge and out in the blue: bait balls, the things that chase them, and big slow visitors.' },
  { id: 'night', name: 'Out at night', cover: 'green-spiny-lobster', color: ['#23264A', '#E9EBFF'], say: 'Mostly hidden in the day. Bring a light, or look deep under ledges.' },
];
const QUICK = [
  { id: 'top50', name: '50 most seen', color: ['#FFD400', '#1B1600'], say: 'The fifty animals people report most in Hawaii, birds left out. If you only learn one set, learn this one.' },
  { id: 'only', name: 'Only in Hawaii', color: ['#F39A2B', '#241200'], say: 'These live here and nowhere else on earth, or almost nowhere.' },
  { id: 'careful', name: 'Be careful', color: ['#C4162C', '#FFFFFF'], say: 'They can sting, bite, cut or make you sick. Look all you want, just don’t touch, and watch where you put your hands and feet.' },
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
  add(QUICK[1], animals.filter(a => a.native === 'only-hawaii' || a.native === 'almost-only'));
  add(QUICK[2], animals.filter(a => a.danger));
  for (const p of PLACES) add(p, animals.filter(a => a.where.includes(p.id)));
  for (const g of groups) add({ id: g.id, name: g.name, color: g.color, say: g.say, kind: 'group' }, g.has);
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
  if (id === 'missed') {
    const has = missedIds().map(i => animalById[i]);
    return has.length ? { id, name: 'Ones you missed', color: ['#E6E0F5', '#1D1433'], say: '', has, cover: has[0] } : setById.top50;
  }
  return setById[id] || setById.top50;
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
