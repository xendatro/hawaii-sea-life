// Small shared pieces: icons, photo frames, tiles, fitted names, the depth picture.
import { groupById } from './data.js';

export const $ = (s, e = document) => e.querySelector(s);
export const $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wide = () => innerWidth >= 900 && innerHeight > 500; // same as the wide block in style.css
export const dot = t => esc(t) + (/[.!?]$/.test(t) ? '' : '.');
// A second tap right after the screen changed is a slip, not a choice.
export const quiet = { until: 0, start: () => { quiet.until = performance.now() + 300; }, blocks: e => e.timeStamp < quiet.until }; // when the tap was made, not when a slow phone got to it
export const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const count = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
export const an = n => (/^[ʻ']?[aeiouāēīōū]/i.test(n) ? 'an' : 'a');

const ic = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const icon = {
  back: ic('M14.500 5l-7 7 7 7'), go: ic('M9.500 5l7 7-7 7'), x: ic('M5.500 5.500l13 13M18.500 5.500l-13 13'), ok: ic('M4.500 12.500l5 5 10-11'),
  out: ic('M8 16L17 7M9.500 7H17v7.500'), find: ic('M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21'),
  down: ic('M12 4v11M7 10.500l5 5 5-5M4.500 20h15'), warn: ic('M12 3.500L22 20.500H2zM12 10v5M12 17.800v.01'),
  eye: ic('M2 12c2.700-4.300 6-6.500 10-6.500s7.300 2.200 10 6.500c-2.700 4.300-6 6.500-10 6.500S4.700 16.300 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
  isle: ic('M2.500 19.500h19M5 19.500c1.500-4.500 4-7 7-7s5.500 2.500 7 7M12 12.500c0-3 .500-5 1.500-7M13.500 5.500c-2-1.500-4-1.500-6 0M13.500 5.500c2-1.500 4-1 5.500 1'),
  sun: ic('M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400'),
  moon: ic('M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z'),
  quiz: ic('M3.500 6.500l1.600 1.600L8 5M3.500 12.500l1.600 1.600L8 11M12 7h8.500M12 13h8.500M12 19h8.500M4.800 19v.01'), cards: ic('M7.500 7.500h13v13h-13zM3.500 16.500v-13h13'),
  flip: ic('M4 9.500h13a3.500 3.500 0 0 1 0 7h-5M8 5.500l-4 4 4 4'), share: ic('M12 15V3.500M8 7l4-4 4 4M7 10.500H5v10h14v-10h-2'),
};

export const tint = c => `--f:${c[0]};--i:${c[1]}`;
export const thumbUrl = a => `photos/${a.thumb}`;
export const photoUrl = p => `photos/${p.file}`;
export const thumb = (a, extra = '') => `<span class="ph"><img src="${thumbUrl(a)}" alt="" loading="lazy" decoding="async" draggable="false" ${extra}></span>`;
// A whole photo, never cropped. The small version sits behind it so there is something to see at once.
export const whole = (a, p, alt = '', eager = false, cls = '', under = '') => `<span class="ph whole ${cls}" style="${under ? `background-image:url(${under});` : ''}--r:${(p.w / p.h).toFixed(4)}"><img src="${photoUrl(p)}" width="${p.w}" height="${p.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false"></span>`;

// the state fish's Hawaiian name is wider than half a phone, so let it break where the words inside it meet
const soft = t => esc(t).replace(/(humuhumu)(nukunuku)(āpuaʻa)/i, '$1&shy;$2&shy;$3');
export const animalTile = (a, big = false, sub) => `<a class="tile field ${big ? 'big' : ''}" href="#/a/${a.id}" style="${tint(a.color)}" data-morph="${a.id}">${thumb(a)}<span class="tx"><b>${esc(a.name)}</b>${sub ?? (a.hawaiian ? `<small lang="haw">${soft(a.hawaiian)}</small>` : `<small><i>${esc(a.sci)}</i></small>`)}</span></a>`;
export const animalRow = (a, sub, title) => `<a class="row field" href="#/a/${a.id}" style="${tint(a.color)}" data-morph="${a.id}"><span class="tx"><b>${title || esc(a.name)}</b><small>${sub}</small></span>${thumb(a)}</a>`;

export const bar = (back, { title = '', trail = '' } = {}) => `<div class="bar"><a class="back" href="${back.href}" data-back aria-label="Back to ${esc(back.label)}">${icon.back}<span>${esc(back.label)}</span></a>${title ? `<span class="stuck" aria-hidden="true">${esc(title)}</span>` : ''}${trail}<a class="find" href="#/" data-find aria-label="Search all animals">${icon.find}</a></div>`;

/* ---------- names set wider or narrower so they fill the line ---------- */
export const bigName = (n, max, wideMax, tag = 'h1') => `<${tag} class="name" data-n="${esc(n)}" data-max="${max}" data-wide="${wideMax}"><span class="sr">${esc(n)}</span><span class="lines" aria-hidden="true"></span></${tag}>`;
function splitLines(words, k) { // the split into k lines whose longest line is shortest
  if (k === 1) return [words.join(' ')];
  let best = null;
  for (let i = 1; i <= words.length - k + 1; i++) {
    const cand = [words.slice(0, i).join(' '), ...splitLines(words.slice(i), k - 1)], len = Math.max(...cand.map(s => s.length));
    if (!best || len < best.len) best = { len, cand };
  }
  return best.cand;
}
export function fitName(el) {
  const box = $('.lines', el), W = el.clientWidth, isWide = wide(); if (!W) return;
  const n = el.dataset.n, ws = n.replace(/ & /g, ' &\u00a0').split(' '), max = +(isWide ? el.dataset.wide : el.dataset.max) * (innerHeight <= 500 && el.closest('.chosen') ? 0.66 : 1);
  const want = isWide ? (n.length > 26 ? 2 : 1) : n.length <= 11 ? 1 : n.length <= 26 ? 2 : 3;
  const lines = splitLines(ws, Math.min(want, ws.length));
  box.innerHTML = lines.map(t => `<span>${esc(t)}</span>`).join('');
  const s = [...box.children], set = (e, w) => { e.style.fontVariationSettings = `"wdth" ${w}`; };
  let fs = max; el.style.fontSize = fs + 'px'; s.forEach(e => set(e, 74));
  const m = Math.max(...s.map(e => e.offsetWidth));
  if (m > W) { fs = Math.floor(fs * W / m); el.style.fontSize = fs + 'px'; }
  for (const e of s) { let a = 62, b = 118; for (let k = 0; k < 7; k++) { const c = (a + b) / 2; set(e, c); if (e.offsetWidth > W) b = c; else a = c; } set(e, a.toFixed(1)); }
}
export const fitAll = (e = document) => $$('.name', e).forEach(fitName);

/* ---------- how deep ---------- */
const BANDS = [[0, 5, 'Wading', 'to 5 ft', 40], [5, 20, 'Snorkeling', 'to 20 ft', 54], [20, 60, 'Easy scuba', 'to 60 ft', 54], [60, 130, 'Deep scuba', 'to 130 ft', 50], [130, 1000, 'Past scuba', 'over 130 ft', 46]];
const yOf = ft => { let y = 0; for (const [a, b, , , h] of BANDS) { if (ft <= b) return y + h * Math.max(0, ft - a) / (b - a); y += h; } return y; };
export function depthWords(a) {
  if (!a.depth) return a.group === 'birds' ? 'In the air and on shore' : 'Out of the water';
  const { min_ft: lo, max_ft: hi } = a.depth, n = v => v.toLocaleString('en-US');
  if (hi <= 1) return 'At the surface';
  return lo <= 0 ? `0 to ${n(hi)} ft` : `${n(lo)} to ${n(hi)} ft`;
}
export function depthFigure(a) {
  if (!a.depth) return '';
  const { min_ft: lo, max_ft: hi, usual_ft: u, note } = a.depth, n = v => v.toLocaleString('en-US'), H = BANDS.reduce((s, b) => s + b[4], 0);
  const top = yOf(lo), bot = Math.max(yOf(hi), top + 10), pct = v => (v / H * 100).toFixed(2) + '%';
  const useTop = u ? yOf(u[0]) : top, useBot = u ? Math.max(yOf(u[1]), useTop + 10) : bot;
  let y = 0;
  const bands = BANDS.map(([, , name, range, h], k) => { const s = `<div class="band b${k}" style="top:${pct(y)};height:${pct(h)}"><b>${name}</b><span>${range}</span></div>`; y += h; return s; }).join('');
  const say = [u && (u[0] !== lo || u[1] !== hi) ? `Usually ${u[0] <= 0 ? 'the surface' : u[0]} to ${u[1].toLocaleString('en-US')} ft.` : '', note ? (/[.]$/.test(note) ? note : note + '.') : ''].filter(Boolean).join(' ');
  return `<section class="depth"><h2>How deep</h2><p class="fig">${depthWords(a)}</p>${say ? `<p class="say">${esc(say)}</p>` : ''}
<div class="sea" style="height:${H}px" aria-hidden="true">${bands}<span class="range" style="top:${pct(top)};height:${pct(bot - top)}"></span><span class="range usual" style="top:${pct(useTop)};height:${pct(useBot - useTop)}">${useBot - useTop > 46 ? `<i>${(u ? u[0] : lo) || 'Surface'}${(u ? u[0] : lo) ? ' ft' : ''}</i>` : ''}${useBot - useTop > 24 ? `<i>${n(u ? u[1] : hi)} ft</i>` : ''}</span></div></section>`;
}
// Where a fact came from, as links right after it.
export const refs = src => (src?.length ? `<span class="refs">${src.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name).replace(/(\S+)$/, `<span class="nw">$1${icon.out}</span>`)}</a>`).join('')}</span>` : '');
const LEVELS = ['Rare', 'Uncommon', 'Common', 'Very common'];
export const howCommon = a => { if (!a.common) return ''; const n = LEVELS.indexOf(a.common.level) + 1; return `<p class="often"><span aria-hidden="true">${LEVELS.map((_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span><b>${a.common.level}</b> ${esc(a.common.note || 'in Hawaii')}</p>`; };
export const dangerBlock = (a, short = false) => a.danger ? `<section class="danger ${a.danger.level}"><h2>${icon.warn}<span>${esc(a.danger.title)}</span></h2>${short ? '' : `<p>${esc(a.danger.text)}</p>${refs(a.danger.src)}`}</section>` : '';
export const groupOf = a => groupById[a.group];
