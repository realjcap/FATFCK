'use strict';

const VERSION = '1.1.0';
const KEY = 'fatfck.v1';

/* ---------- Teksty ---------- */
const R = {
  setup: [
    'Ustaw wagę startową i cel. Bez liczb nic się nie zmieni.',
    'Wpisz dane w Ustawieniach. Wymówki odpadają.',
  ],
  noWeighToday: [
    'Nie zważony dziś? Właź na wagę, tchórzu.',
    'Waga sama się nie zważy. Rusz dupę.',
    'Boisz się liczby? Liczba boi się ciebie mniej.',
    'Zero ważenia dziś. Udawanie, że problemu nie ma, nie działa.',
    'Wskakuj na wagę, kurwa. Już.',
  ],
  missedDays: [
    'Ile dni bez ważenia? Chowasz głowę w piasek jak tłusty struś.',
    'Kolejny dzień ucieczki od wagi. Wiadomo, co to znaczy.',
    'Nie ważysz się, bo wiesz, że jest źle. Właź na wagę.',
  ],
  up: [
    'W górę. Brawo, tłusta świnio. Co znowu wpierdalasz?',
    'Waga rośnie. Twój brzuch też. Ogarnij się, kurwa.',
    'Więcej niż wczoraj. Lodówka wygrała z tobą rundę.',
    'Plus. Na serio? Odłóż żarcie i idź się przejść.',
    'Przytyte. Przestań się okłamywać.',
  ],
  same: [
    'Stoi w miejscu. Ty też. Rusz się, kurwa.',
    'Zero zmian. Leżenie na kanapie nie spala tłuszczu.',
    'Bez ruchu. Dorzuć spacer i odpuść podjadanie.',
  ],
  down: [
    'W dół. Dobra robota. Nie spierdol tego wieczorem.',
    'Mniej. Tak trzymać, tłuściochu-w-trakcie-naprawy.',
    'Spada. Nie nagradzaj się żarciem, to nie pies.',
    'Minus. Widzisz? Da się, jak przestajesz pierdolić.',
    'Leci w dół. Jutro to samo. I pojutrze.',
  ],
  goal: [
    'CEL ZROBIONY. Kurwa, szacun. Teraz utrzymaj.',
    'Cel osiągnięty. Nie wracaj do starych nawyków, bo cię znajdę.',
  ],
  tooFast: [
    'Za szybko chudniesz. Jedz normalnie, głodówka to też gówniany plan.',
    'Ponad 1,5 kg tygodniowo. Zwolnij, bo zgubisz mięśnie, nie tłuszcz.',
  ],
  kcalOver: [
    'Limit kalorii przebity. Zamknij mordę i lodówkę.',
    'Ponad limit. Każdy kęs teraz to cofanie się.',
    'Nażarte ponad normę. Dziś już nic, kurwa.',
  ],
  kcalLow: [
    'Za mało kalorii. Głodzenie się to nie dieta. Zjedz porządny posiłek.',
    'Poniżej 1200 kcal. Jedz, do cholery, białko i warzywa.',
  ],
};

const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Dane ---------- */
const today = () => isoDate(new Date());
function isoDate(d) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.settings && Array.isArray(s.weights)) return { kcal: {}, ...s };
  } catch (e) { /* uszkodzone dane, start od zera */ }
  return { settings: { startWeight: null, goalWeight: null, heightCm: null, kcalLimit: 2000 }, weights: [], kcal: {} };
}
let S = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

function setWeight(d, w) {
  S.weights = S.weights.filter(x => x.d !== d);
  S.weights.push({ d, w: Math.round(w * 10) / 10 });
  S.weights.sort((a, b) => a.d.localeCompare(b.d));
  if (!S.settings.startWeight) S.settings.startWeight = S.weights[0].w;
  save();
}

/* Liczba z tekstu ze Skrótów, np. "95,2 kg" albo "1 850 kcal". */
function num(v) {
  if (v == null) return NaN;
  const m = String(v).replace(/\s| /g, '').replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}

/* ---------- Statystyki ---------- */
function stats() {
  const ws = S.weights, st = S.settings;
  const last = ws[ws.length - 1];
  const prev = ws[ws.length - 2];
  const o = { last, prev };
  if (!last) return o;
  o.now = last.w;
  if (st.startWeight) o.lost = st.startWeight - last.w;
  if (st.goalWeight) o.togo = last.w - st.goalWeight;
  if (st.startWeight && st.goalWeight && st.startWeight !== st.goalWeight) {
    o.pct = Math.max(0, Math.min(1, (st.startWeight - last.w) / (st.startWeight - st.goalWeight)));
  }
  if (st.heightCm) o.bmi = last.w / Math.pow(st.heightCm / 100, 2);
  // tempo: regresja liniowa z ostatnich 14 dni (min. 2 pomiary, min. 4 dni rozpiętości)
  const from = isoDate(new Date(Date.now() - 14 * 864e5));
  const pts = ws.filter(x => x.d >= from).map(x => [dayDiff(from, x.d), x.w]);
  if (pts.length >= 2 && pts[pts.length - 1][0] - pts[0][0] >= 4) {
    const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
    const sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
    o.rate = ((n * sxy - sx * sy) / (n * sxx - sx * sx)) * 7;
  }
  o.daysSince = dayDiff(last.d, today());
  return o;
}

function roast() {
  const st = S.settings, s = stats(), k = S.kcal[today()];
  const out = (cls, txt, sub) => ({ cls, txt, sub });
  if (!s.last && !st.startWeight) return out('warn', pick(R.setup));
  if (k != null && k > 0 && k < 1200 && new Date().getHours() >= 20) return out('warn', pick(R.kcalLow), `${k} kcal dziś.`);
  if (k != null && st.kcalLimit && k > st.kcalLimit) return out('bad', pick(R.kcalOver), `${k} / ${st.kcalLimit} kcal.`);
  if (s.togo != null && s.togo <= 0) return out('good', pick(R.goal));
  if (s.rate != null && s.rate < -1.5) return out('warn', pick(R.tooFast), `${fmt(s.rate)} kg/tydz.`);
  if (!s.last || s.daysSince >= 2) return out('bad', pick(R.missedDays), s.last ? `Ostatnie ważenie: ${s.daysSince} dni temu.` : '');
  if (s.daysSince === 1) return out('bad', pick(R.noWeighToday));
  if (s.prev) {
    const d = s.last.w - s.prev.w;
    if (d > 0.05) return out('bad', pick(R.up), `${fmt(d)} kg od ostatniego ważenia.`);
    if (d < -0.05) return out('good', pick(R.down), `${fmt(d)} kg od ostatniego ważenia.`);
    return out('warn', pick(R.same));
  }
  return out('good', 'Pierwsze ważenie zapisane. Teraz codziennie, kurwa.');
}

/* ---------- UI ---------- */
const $ = id => document.getElementById(id);
const fmt = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d).replace('.', ',');
const kg = n => n == null ? '–' : n.toFixed(1).replace('.', ',');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function toast(msg, cls = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + cls;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('show'), 3000);
}

/* Wibracje. iOS 18+ Safari: przełączenie <input switch> daje haptic.
   Android: navigator.vibrate. Wzorce: light (1 stuk), success (2), error (3). */
function haptic(kind = 'light') {
  const n = { light: 1, success: 2, error: 3 }[kind] || 1;
  if (navigator.vibrate) { navigator.vibrate(kind === 'error' ? [40, 60, 40, 60, 40] : kind === 'success' ? [20, 60, 20] : 15); return; }
  const l = $('haptic');
  for (let i = 0; i < n; i++) setTimeout(() => l.click(), i * 110);
}

function animate(el, cls) {
  if (reduced || !el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}

function sparks(fromEl, color) {
  if (reduced) return;
  const r = fromEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('div'), a = (i / 18) * Math.PI * 2, dist = 90 + Math.random() * 60;
    s.className = 'spark';
    s.style.cssText = `left:${cx - 4}px;top:${cy - 4}px;background:${color};--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist}px`;
    document.body.appendChild(s);
    s.addEventListener('animationend', () => s.remove(), { once: true });
  }
}

function countUp(el, to, dec = 1) {
  const from = parseFloat((el.dataset.v || '').replace(',', '.'));
  el.dataset.v = to;
  if (reduced || isNaN(from) || from === to) { el.textContent = to.toFixed(dec).replace('.', ','); return; }
  const t0 = performance.now(), dur = 700;
  const step = t => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = (from + (to - from) * e).toFixed(dec).replace('.', ',');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const RING = 2 * Math.PI * 86;
function bmiCat(b) {
  return b < 18.5 ? 'niedowaga' : b < 25 ? 'norma' : b < 30 ? 'nadwaga' : b < 35 ? 'otyłość I' : b < 40 ? 'otyłość II' : 'otyłość III';
}

function renderToday() {
  const s = stats(), st = S.settings, r = roast();
  $('today-date').textContent = new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });

  const el = $('roast');
  el.className = 'roast card ' + r.cls;
  el.textContent = r.txt;
  if (r.sub) { const sm = document.createElement('small'); sm.textContent = r.sub; el.appendChild(sm); }

  const now = $('s-now');
  if (s.now != null) countUp(now, s.now); else { now.textContent = '–'; delete now.dataset.v; }
  const lost = $('s-lost');
  lost.textContent = s.lost != null ? `${fmt(-s.lost)} kg od startu` : 'brak pomiarów';
  lost.className = 'hero-sub ' + (s.lost > 0 ? 'down' : s.lost < 0 ? 'up' : '');
  const pct = s.pct || 0;
  $('goal-pct').textContent = st.startWeight && st.goalWeight ? `${Math.round(pct * 100)}% drogi do ${kg(st.goalWeight)} kg` : 'Ustaw cel w Ustawieniach';
  $('ring-fill').style.strokeDashoffset = RING * (1 - Math.max(pct, 0.001));

  $('s-togo').textContent = s.togo != null ? kg(Math.max(0, s.togo)) : '–';
  const rate = $('s-rate');
  rate.textContent = s.rate != null ? fmt(s.rate, 2) : '–';
  rate.className = 'val ' + (s.rate < 0 ? 'down' : s.rate > 0 ? 'up' : '');
  $('s-bmi').textContent = s.bmi ? s.bmi.toFixed(1).replace('.', ',') : '–';
  $('s-bmi-cat').textContent = s.bmi ? bmiCat(s.bmi) : ' ';

  const k = S.kcal[today()], lim = st.kcalLimit || 0;
  $('kcal-num').textContent = k != null ? k.toLocaleString('pl-PL') : '–';
  $('kcal-of').textContent = lim ? `z ${lim.toLocaleString('pl-PL')} kcal` : 'kcal';
  const left = $('kcal-left');
  left.textContent = k != null && lim ? (k > lim ? `+${(k - lim).toLocaleString('pl-PL')} ponad` : `zostało ${(lim - k).toLocaleString('pl-PL')}`) : '';
  left.className = 'kcal-left' + (k > lim ? ' over' : '');
  const kb = $('kcal-bar'), ratio = k && lim ? k / lim : 0;
  kb.style.width = Math.min(100, ratio * 100) + '%';
  kb.className = ratio > 1 ? 'over' : ratio > 0.9 ? 'near' : '';

  $('w-last').textContent = s.last
    ? `Ostatnio ${kg(s.last.w)} kg, ${s.daysSince === 0 ? 'dziś' : s.daysSince === 1 ? 'wczoraj' : s.daysSince + ' dni temu'}.`
    : 'Brak pomiarów.';
}

let range = 30;
function renderChart() {
  const svg = $('chart');
  const W = 360, H = 220, P = { l: 30, r: 10, t: 12, b: 20 };
  let ws = S.weights;
  if (range) {
    const from = isoDate(new Date(Date.now() - range * 864e5));
    ws = ws.filter(x => x.d >= from);
  }
  if (ws.length < 2) {
    svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Za mało pomiarów. Waż się codziennie.</text>`;
    return;
  }
  const d0 = ws[0].d, span = Math.max(1, dayDiff(d0, ws[ws.length - 1].d));
  const goal = S.settings.goalWeight;
  let lo = Math.min(...ws.map(x => x.w)), hi = Math.max(...ws.map(x => x.w));
  if (goal && goal >= lo - 3) lo = Math.min(lo, goal);
  lo = Math.floor(lo - 0.5); hi = Math.ceil(hi + 0.5);
  const steps = 4;
  hi = lo + Math.ceil((hi - lo) / steps) * steps;
  const X = d => P.l + (dayDiff(d0, d) / span) * (W - P.l - P.r);
  const Y = w => P.t + (1 - (w - lo) / (hi - lo)) * (H - P.t - P.b);

  let g = `<defs><linearGradient id="area-g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--red)" stop-opacity=".22"/><stop offset="1" stop-color="var(--red)" stop-opacity="0"/></linearGradient></defs>`;
  for (let i = 0; i <= steps; i++) {
    const v = lo + (hi - lo) * i / steps, y = Y(v);
    g += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}"/>`;
    g += `<text x="${P.l - 5}" y="${y + 3}" text-anchor="end">${v.toFixed(0)}</text>`;
  }
  const dlab = d => d.slice(5).split('-').reverse().join('.');
  g += `<text x="${P.l}" y="${H - 4}">${dlab(d0)}</text>`;
  g += `<text x="${W - P.r}" y="${H - 4}" text-anchor="end">${dlab(ws[ws.length - 1].d)}</text>`;
  if (goal && goal >= lo && goal <= hi) g += `<line class="goal" x1="${P.l}" x2="${W - P.r}" y1="${Y(goal)}" y2="${Y(goal)}"/>`;
  // średnia krocząca 7 dni (po dacie, nie po liczbie pomiarów)
  const avg = ws.map(p => {
    const win = ws.filter(q => { const dd = dayDiff(q.d, p.d); return dd >= 0 && dd < 7; });
    return [p.d, win.reduce((a, q) => a + q.w, 0) / win.length];
  });
  const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  const avgPath = path(avg);
  g += `<path class="area" d="${avgPath}L${X(avg[avg.length - 1][0]).toFixed(1)},${H - P.b}L${X(avg[0][0]).toFixed(1)},${H - P.b}Z"/>`;
  g += `<path class="raw" d="${path(ws.map(p => [p.d, p.w]))}"/>`;
  g += `<path class="avg draw" d="${avgPath}"/>`;
  if (ws.length <= 60) g += ws.slice(0, -1).map(p => `<circle class="dot" cx="${X(p.d)}" cy="${Y(p.w)}" r="2.2"/>`).join('');
  const L = ws[ws.length - 1];
  g += `<circle class="last" cx="${X(L.d)}" cy="${Y(L.w)}" r="4.5"/>`;
  svg.innerHTML = g;
}

function renderHist() {
  const ul = $('hist');
  ul.innerHTML = '';
  const ws = S.weights;
  for (let i = ws.length - 1; i >= 0; i--) {
    const p = ws[i], prev = ws[i - 1];
    const li = document.createElement('li');
    const d = prev ? p.w - prev.w : null;
    const label = new Date(p.d + 'T12:00').toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short', year: p.d.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
    li.innerHTML = `<span class="d">${label}</span><span class="w">${kg(p.w)} kg</span>` +
      `<span class="delta ${d > 0.05 ? 'up' : d < -0.05 ? 'down' : ''}">${d != null ? fmt(d) : ''}</span>` +
      `<button class="del" aria-label="Usuń" data-d="${p.d}">×</button>`;
    ul.appendChild(li);
  }
  if (!ws.length) ul.innerHTML = '<li class="empty">Pusto. Nawet tego nie umiesz?</li>';
}

function renderSettings() {
  const st = S.settings;
  $('set-start').value = st.startWeight ?? '';
  $('set-goal').value = st.goalWeight ?? '';
  $('set-height').value = st.heightCm ?? '';
  $('set-kcal').value = st.kcalLimit ?? '';
  $('ver').textContent = VERSION;
}

function renderShortcuts() {
  const base = location.origin + location.pathname.replace(/index\.html$/, '');
  const files = [
    ['Rano 7:30 · ważenie', 'roasts/rano.txt'],
    ['Południe 12:30 · obiad', 'roasts/poludnie.txt'],
    ['Popołudnie 16:00 · ruch', 'roasts/ruch.txt'],
    ['Wieczór 20:00 · koniec żarcia', 'roasts/wieczor.txt'],
    ['Noc 22:30 · podjadanie', 'roasts/noc.txt'],
  ];
  $('roast-urls').innerHTML = files.map(([n, f]) => `<li data-copy="${base}${f}"><b>${n}</b><code>${base}${f}</code></li>`).join('');
}

function render() {
  renderToday();
  renderChart();
  renderHist();
  renderSettings();
  renderShortcuts();
}

/* ---------- Import ze Skrótów ----------
   Schowek: "FATFCK kcal=1 850 kcal w=95,2 kg"
   URL (gdy używane w Safari): ?w=95.2&kcal=1850&d=2026-12-04 */
function importData(get) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(get('d') || '') ? get('d') : today();
  const msgs = [];
  const w = num(get('w'));
  if (w >= 30 && w <= 400) {
    const old = S.weights.find(x => x.d === d);
    setWeight(d, w);
    if (!old || Math.abs(old.w - w) > 0.05) msgs.push(`Waga ${kg(w)} kg`);
  }
  const k = num(get('kcal'));
  if (k >= 0 && k < 20000) {
    S.kcal[d] = Math.round(k);
    save();
    msgs.push(`${Math.round(k)} kcal`);
  }
  return msgs;
}

function importFromUrl() {
  const q = new URLSearchParams(location.search);
  if (![...q.keys()].length) return;
  const msgs = importData(k => q.get(k));
  history.replaceState(null, '', location.pathname);
  if (msgs.length) setTimeout(() => toast('Zsynchronizowane: ' + msgs.join(' · ')), 300);
}

function parseClip(txt) {
  const out = {};
  const re = /\b(kcal|w|d)\s*=\s*([^=]*?)(?=\s+\b(?:kcal|w|d)\s*=|$)/gi;
  let m;
  while ((m = re.exec(txt))) out[m[1].toLowerCase()] = m[2].trim();
  return out;
}

$('paste').addEventListener('click', async () => {
  let txt;
  try { txt = await navigator.clipboard.readText(); } catch (e) { haptic('error'); return toast('Brak dostępu do schowka.', 'bad'); }
  if (!/FATFCK/i.test(txt || '')) { haptic('error'); return toast('Schowek pusty. Odpal skrót „FATFCK Sync”.', 'bad'); }
  const p = parseClip(txt);
  const msgs = importData(k => p[k]);
  render();
  haptic(msgs.length ? 'success' : 'error');
  toast(msgs.length ? 'Zsynchronizowane: ' + msgs.join(' · ') : 'Puste dane. Yazio nie zapisuje do Zdrowia?', msgs.length ? 'good' : 'bad');
  const lim = S.settings.kcalLimit, k = S.kcal[today()];
  if (lim && k > lim) animate($('roast'), 'shake');
});

/* ---------- Zdarzenia ---------- */
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + b.dataset.t));
  window.scrollTo(0, 0);
  haptic('light');
  if (b.dataset.t === 'waga') renderChart();
}));

$('w-save').addEventListener('click', () => {
  const w = num($('w-in').value);
  if (!(w >= 30 && w <= 400)) { haptic('error'); animate($('w-in').closest('.card'), 'shake'); return toast('To nie jest waga. Wpisz liczbę.', 'bad'); }
  const prev = S.weights.filter(x => x.d < today()).pop();
  setWeight(today(), w);
  $('w-in').value = '';
  $('w-in').blur();
  render();
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  const hero = $('hero');
  if (prev && w > prev.w + 0.05) {
    haptic('error');
    animate(hero, 'shake'); animate(hero, 'flash-bad'); animate($('roast'), 'shake');
    toast(`${fmt(w - prev.w)} kg. Wstyd.`, 'bad');
  } else if (prev && w < prev.w - 0.05) {
    haptic('success');
    animate(hero, 'pop');
    setTimeout(() => sparks($('ring-fill'), getComputedStyle(document.documentElement).getPropertyValue('--green')), 250);
    toast(`${fmt(w - prev.w)} kg. Dobrze.`, 'good');
  } else {
    haptic('light');
    toast(prev ? 'Bez zmian. Słabo.' : 'Zapisane.');
  }
});

$('kcal-save').addEventListener('click', () => {
  const k = num($('kcal-in').value);
  if (!(k >= 0 && k < 20000)) { haptic('error'); return toast('Wpisz liczbę kalorii.', 'bad'); }
  S.kcal[today()] = Math.round(k);
  save();
  $('kcal-in').value = '';
  $('kcal-in').blur();
  render();
  const lim = S.settings.kcalLimit;
  if (lim && k > lim) { haptic('error'); animate($('roast'), 'shake'); } else haptic('light');
});

$('range').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  range = +b.dataset.r;
  haptic('light');
  $('range').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderChart();
});

$('hist').addEventListener('click', e => {
  const b = e.target.closest('button[data-d]');
  if (!b || !confirm(`Usunąć pomiar z ${b.dataset.d}?`)) return;
  S.weights = S.weights.filter(x => x.d !== b.dataset.d);
  save();
  render();
});

$('set-save').addEventListener('click', () => {
  const v = id => { const n = num($(id).value); return isNaN(n) ? null : n; };
  S.settings.startWeight = v('set-start');
  S.settings.goalWeight = v('set-goal');
  S.settings.heightCm = v('set-height');
  S.settings.kcalLimit = v('set-kcal');
  save();
  render();
  haptic('success');
  toast('Zapisane. Teraz do roboty.', 'good');
});

$('exp').addEventListener('click', async () => {
  const name = `fatfck-${today()}.json`;
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); } catch (e) { /* anulowane */ }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$('imp').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.settings || !Array.isArray(d.weights)) throw new Error('format');
    if (!confirm(`Nadpisać obecne dane? (${d.weights.length} pomiarów w kopii)`)) return;
    S = { kcal: {}, ...d };
    save();
    render();
    toast('Kopia wczytana.');
  } catch (err) {
    toast('To nie jest kopia FATFCK.');
  }
  e.target.value = '';
});

$('wipe').addEventListener('click', () => {
  if (!confirm('Usunąć WSZYSTKIE dane? Nie da się cofnąć.')) return;
  localStorage.removeItem(KEY);
  S = load();
  render();
  toast('Wyczyszczone.');
});

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-copy], code.copy');
  if (!el) return;
  const txt = el.dataset.copy || el.textContent;
  try { await navigator.clipboard.writeText(txt); haptic('light'); toast('Skopiowane.'); } catch (err) { toast('Nie da się skopiować, zaznacz ręcznie.'); }
});

document.addEventListener('visibilitychange', () => { if (!document.hidden) renderToday(); });

/* ---------- Start ---------- */
importFromUrl();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
