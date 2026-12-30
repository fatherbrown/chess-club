import { Chess } from './chess.js';
import { loadBook, bookMoves } from './book.js';

/* ------------------------------------------------------------------ data */

// Engines and ratings as listed in Lucas Chess (bin/OS/linux/OSEngines.py).
const MEMBERS = [
  { id: 'irina',       name: 'Irina',        ver: '0.24',   elo: 1600, author: 'Lucas Monge',         url: 'https://github.com/lukasmonk/irina',                    lic: 'GPL' },
  { id: 'shallowblue', name: 'Shallow Blue', ver: '2.0.0',  elo: 1712, author: 'Rhys Rustad-Elliott', url: 'https://github.com/GunshipPenguin/shallow-blue',         lic: 'MIT' },
  { id: 'cinnamon',    name: 'Cinnamon',     ver: '1.2b',   elo: 1930, author: 'Giuseppe Cannella',   url: 'https://github.com/gekomad/Cinnamon',                   lic: 'GPL' },
  { id: 'fractal',     name: 'FracTal',      ver: '1.0',    elo: 2010, author: 'Visan Alexandru',     url: 'https://github.com/visanalexandru/FracTal-ChessEngine', lic: 'MIT' },
  { id: 'gunborg',     name: 'Gunborg',      ver: '1.35',   elo: 2086, author: 'Torbjörn Nilsson',    url: 'https://github.com/torgnil/gunborg',                    lic: 'GPL' },
  { id: 'spacedog',    name: 'SpaceDog',     ver: '0.97.7', elo: 2231, author: 'Eric Silverman',      url: 'https://github.com/thorsilver/SpaceDog',                lic: 'GPL' },
];
const byId = Object.fromEntries(MEMBERS.map((m) => [m.id, m]));

function rankOf(elo) {
  if (elo < 1700) return 'חבר חדש במועדון';
  if (elo < 1900) return 'שחקן מועדון';
  if (elo < 2100) return 'שחקן מועדון חזק';
  if (elo < 2200) return 'מומחה';
  return 'מועמד לאמן';
}

const TIME_CONTROLS = [
  { id: '5+3', label: '5+3', base: 5, inc: 3 },
  { id: '10+5', label: '10+5', base: 10, inc: 5 },
  { id: '15+10', label: '15+10', base: 15, inc: 10 },
  { id: '30+0', label: '30+0', base: 30, inc: 0 },
  { id: 'none', label: 'ללא שעון', base: 0, inc: 0 },
];

// A small opening repertoire so that games do not all start the same way.
const BOOK_SAN = [
  'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6',
  'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6', 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5',
  'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4', 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
  'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
  'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7', 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4', 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7', 'e4 e6 d4 d5 Nc3 Bb4 e5 c5',
  'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6', 'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6',
  'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5', 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6', 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6',
  'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7', 'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O',
  'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7', 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5',
  'd4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6', 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6', 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5',
  'd4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7', 'd4 Nf6 c4 e6 Nf3 d5 Nc3 Be7 Bg5 O-O', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O',
  'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3', 'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6', 'd4 Nf6 Nf3 g6 g3 Bg7 Bg2 O-O',
  'd4 f5 g3 Nf6 Bg2 e6 Nf3 Be7', 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5', 'c4 Nf6 Nc3 e6 Nf3 d5 d4 Be7', 'c4 c5 Nf3 Nf6 Nc3 Nc6 g3 g6',
  'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bf5', 'Nf3 Nf6 c4 g6 Nc3 Bg7 e4 d6', 'Nf3 d5 d4 Nf6 c4 e6 Nc3 Be7',
];
const PACES = [
  { id: 'instant', label: 'מיידי', mul: 0 },
  { id: 'fast', label: 'מהיר', mul: 0.5 },
  { id: 'normal', label: 'רגיל', mul: 1 },
  { id: 'slow', label: 'איטי', mul: 1.7 },
];
const VOLUMES = [
  { id: 'off', label: 'כבוי', gain: 0 },
  { id: 'low', label: 'חלש', gain: 0.25 },
  { id: 'mid', label: 'בינוני', gain: 0.6 },
  { id: 'high', label: 'חזק', gain: 1 },
];
const paceMul = (p) => (PACES.find((x) => x.id === p) || PACES[2]).mul;
const BOOK = [];
for (const line of BOOK_SAN) {
  const c = new Chess();
  const lans = [];
  try {
    for (const san of line.split(' ')) lans.push(c.move(san).lan);
    BOOK.push(lans);
  } catch (e) { console.warn('book line skipped:', line); }
}

/* ----------------------------------------------------------------- store */

const KEY = 'chess-club-v1';
let store = { rating: 1900, records: {}, prefs: { tc: '10+5', pace: 'normal', color: 'random', volume: 'low' }, game: null };
function loadStore(extra) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (extra && extra.rating) saved = extra;
  if (saved && typeof saved === 'object') {
    // Settings saved by the first version used other names: pace human/fast and sound on/off.
    const old = saved.prefs || {};
    const legacy = !('volume' in old);
    const fixPace = (p) => (legacy && p === 'human' ? 'normal' : legacy && p === 'fast' ? 'instant' : PACES.some((x) => x.id === p) ? p : 'normal');
    store = { ...store, ...saved, prefs: { ...store.prefs, ...old }, records: saved.records || {} };
    if (legacy) store.prefs.volume = old.sound === false ? 'off' : 'low';
    if (!VOLUMES.some((x) => x.id === store.prefs.volume)) store.prefs.volume = 'low';
    store.prefs.pace = fixPace(old.pace);
    delete store.prefs.sound; delete store.prefs.tick;
    if (store.game) store.game.pace = fixPace(store.game.pace);
  }
}
function saveStore() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
}

/* ----------------------------------------------------------------- utils */

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function esc(s) { return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function fmtClock(ms) {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  if (ms < 20000) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
let toastTimer = null;
function toast(text) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 2600);
}

/* --------------------------------------------------------------- dialogs */

function openSheet(html, { dismiss = true } = {}) {
  const veil = document.createElement('div');
  veil.className = 'veil';
  veil.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  if (dismiss) veil.addEventListener('click', (e) => { if (e.target === veil) veil.remove(); });
  $('dialogs').append(veil);
  return veil;
}
function closeSheets() { $('dialogs').innerHTML = ''; }
function seg(name, options, value) {
  return `<div class="seg" data-seg="${name}">` + options.map((o) =>
    `<button type="button" data-v="${o.id}" aria-pressed="${o.id === value}">${esc(o.label)}</button>`).join('') + '</div>';
}
function wireSegs(root, values) {
  root.querySelectorAll('[data-seg]').forEach((box) => {
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      values[box.dataset.seg] = b.dataset.v;
      box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
  });
}

/* ----------------------------------------------------------------- sound */

let audio = null;
function ensureAudio() {
  if (audio) return;
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; }
}
function blip(freq, dur, vol, type = 'triangle') {
  if (!audio) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch (e) {}
}
function moveSound(capture) {
  const v = (VOLUMES.find((x) => x.id === store.prefs.volume) || VOLUMES[1]).gain;
  if (!v) return;
  blip(capture ? 150 : 210, 0.09, 0.25 * v);
  blip(capture ? 90 : 120, 0.06, 0.2 * v, 'square');
}
document.addEventListener('pointerdown', ensureAudio, { passive: true });

/* ---------------------------------------------------------------- engine */

const wasmCache = {};
let activeWorker = null;
function stopEngine() { if (activeWorker) { activeWorker.terminate(); activeWorker = null; } }

async function runEngine(id, lans, movetime) {
  if (!wasmCache[id]) {
    const res = await fetch(`engines/${id}.wasm`);
    if (!res.ok) throw new Error('engine file missing');
    wasmCache[id] = await res.arrayBuffer();
  }
  const script = 'uci\nsetoption name Hash value 16\nisready\nucinewgame\n' +
    'position startpos' + (lans.length ? ' moves ' + lans.join(' ') : '') + '\n' +
    `go movetime ${Math.round(movetime)}\nquit\n`;
  return new Promise((resolve) => {
    const out = { best: null, score: null, changes: 0 };
    let lastPv = null;
    const w = new Worker('worker.js');
    activeWorker = w;
    const finish = () => { clearTimeout(guard); w.terminate(); if (activeWorker === w) activeWorker = null; resolve(out); };
    const guard = setTimeout(finish, movetime + 15000);
    w.onmessage = (e) => {
      const d = e.data;
      if (d.line) {
        const line = d.line.trim();
        if (line.startsWith('info')) {
          const sc = /score (cp|mate) (-?\d+)/.exec(line);
          if (sc) out.score = sc[1] === 'cp' ? +sc[2] : (+sc[2] > 0 ? 10000 : -10000);
          const pv = / pv (\S+)/.exec(line);
          if (pv) { if (lastPv && pv[1] !== lastPv) out.changes++; lastPv = pv[1]; }
        } else if (line.startsWith('bestmove')) {
          out.best = line.split(/\s+/)[1] || null;
          finish();
        }
      } else if (d.done) finish();
    };
    w.onerror = finish;
    w.postMessage({ engine: id, wasm: wasmCache[id], script });
  });
}

/* ------------------------------------------------------------------ game */

let chess = new Chess();
let game = null;         // = store.game while a game is on screen
let turnStart = 0;       // performance.now() when the side to move started thinking
let selected = null;
let turnToken = 0;       // invalidates a pending engine turn
let engineBusy = false;
let lastTickSec = -1;
const sqEls = {};

const engColor = () => (game.me === 'w' ? 'b' : 'w');
const hasClock = () => !!game.tc;

function newGame(oppId, setup) {
  const tc = TIME_CONTROLS.find((t) => t.id === setup.tc) || TIME_CONTROLS[1];
  const me = setup.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : setup.color;
  store.prefs = { ...store.prefs, tc: tc.id, pace: setup.pace, color: setup.color };
  store.game = {
    opp: oppId, me, pace: setup.pace, rated: true,
    tc: tc.id === 'none' ? null : { base: tc.base * 60000, inc: tc.inc * 1000, label: tc.label },
    clock: { w: tc.base * 60000, b: tc.base * 60000 },
    moves: [], over: null, bad: 0, lastScore: null, lastOffer: -99, date: new Date().toISOString().slice(0, 10),
  };
  saveStore();
  enterGame();
}

function enterGame() {
  game = store.game;
  chess = new Chess();
  for (const lan of game.moves) chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
  selected = null;
  turnToken++;
  stopEngine();
  engineBusy = false;
  $('lobby').hidden = true;
  $('game').hidden = false;
  buildBoard();
  turnStart = performance.now();
  renderAll();
  if (!game.over && chess.turn() === engColor()) engineTurn();
}

function leaveGame() {
  if (game && !game.over) {
    // pause: charge the running clock up to now, stop the engine
    chargeClock();
    saveStore();
  }
  turnToken++;
  stopEngine();
  engineBusy = false;
  game = null;
  $('game').hidden = true;
  $('lobby').hidden = false;
  renderLobby();
}

function chargeClock() {
  if (!game || game.over || !hasClock()) return;
  const now = performance.now();
  game.clock[chess.turn()] -= now - turnStart;
  turnStart = now;
}

function applyMove(mv) {
  // mv: {from,to,promotion}
  const side = chess.turn();
  let res;
  try { res = chess.move(mv); } catch (e) { return null; }
  if (hasClock()) {
    game.clock[side] -= performance.now() - turnStart;
    if (game.clock[side] < 0) game.clock[side] = 0;
    game.clock[side] += game.tc.inc;
  }
  turnStart = performance.now();
  game.moves.push(res.lan);
  moveSound(!!res.captured);
  selected = null;
  checkEnd();
  saveStore();
  renderAll();
  return res;
}

function checkEnd() {
  if (game.over) return;
  if (chess.isCheckmate()) return endGame(chess.turn() === 'w' ? '0-1' : '1-0', 'מט');
  if (chess.isStalemate()) return endGame('1/2-1/2', 'פט');
  if (chess.isInsufficientMaterial()) return endGame('1/2-1/2', 'אין מספיק חומר למט');
  if (chess.isThreefoldRepetition()) return endGame('1/2-1/2', 'חזרה משולשת על העמדה');
  if (chess.isDraw()) return endGame('1/2-1/2', 'כלל 50 המהלכים');
}

function endGame(result, reason) {
  if (game.over) return;
  turnToken++;
  stopEngine();
  engineBusy = false;
  const m = byId[game.opp];
  const myScore = result === '1/2-1/2' ? 0.5 : ((result === '1-0') === (game.me === 'w') ? 1 : 0);
  let delta = null;
  if (game.rated) {
    const expected = 1 / (1 + Math.pow(10, (m.elo - store.rating) / 400));
    delta = Math.round(24 * (myScore - expected));
    store.rating += delta;
    const rec = store.records[m.id] || (store.records[m.id] = { w: 0, d: 0, l: 0 });
    if (myScore === 1) rec.w++; else if (myScore === 0.5) rec.d++; else rec.l++;
  }
  game.over = { result, reason, myScore, delta };
  saveStore();
  renderAll();
  setTimeout(showResult, 500);
}

function pgnText() {
  const m = byId[game.opp];
  const c = new Chess();
  const set = (k, v) => { try { c.setHeader ? c.setHeader(k, v) : c.header(k, v); } catch (e) {} };
  set('Event', 'Chess Club');
  set('Date', (game.date || '').replace(/-/g, '.'));
  set('White', game.me === 'w' ? 'Player' : `${m.name} ${m.ver}`);
  set('Black', game.me === 'b' ? 'Player' : `${m.name} ${m.ver}`);
  if (game.tc) set('TimeControl', `${game.tc.base / 1000}+${game.tc.inc / 1000}`);
  set('Result', game.over ? game.over.result : '*');
  for (const lan of game.moves) c.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
  return c.pgn();
}

/* ---------------------------------------------------------- engine's turn */

// Opening moves come from fics15.bin, the Lucas Chess book built from games of club players.
// A move is chosen by how often it was played; rare oddities (under 3% of the main move) are left out.
let bookReady = null;
function bookMove() {
  const n = game.moves.length;
  if (n < 30) {
    const found = bookMoves(chess.fen());
    if (found.length) {
      const top = Math.max(...found.map((m) => m.weight));
      const usual = found.filter((m) => m.weight >= top * 0.03);
      let r = Math.random() * usual.reduce((sum, m) => sum + m.weight, 0);
      for (const m of usual) { r -= m.weight; if (r <= 0) return m.lan; }
      return usual[0].lan;
    }
  }
  // If the book file could not be loaded, a few built-in lines still give some variety.
  if (n >= 10) return null;
  const options = [];
  for (const line of BOOK) {
    if (line.length <= n) continue;
    let ok = true;
    for (let i = 0; i < n; i++) if (line[i] !== game.moves[i]) { ok = false; break; }
    if (ok) options.push(line[n]);
  }
  return options.length ? options[Math.floor(Math.random() * options.length)] : null;
}

// How long a person of this strength might spend on the move, in ms.
function averageMoveTime() {
  if (!hasClock()) return 9000;
  const moveNo = Math.floor(game.moves.length / 2) + 1;
  return game.clock[engColor()] / Math.max(20, 50 - moveNo) + game.tc.inc * 0.6;
}

async function engineTurn() {
  const g = game;
  const token = ++turnToken;
  engineBusy = true;
  renderSides();
  const t0 = performance.now();
  const avg = averageMoveTime();
  const human = paceMul(g.pace) > 0;
  const legal = chess.moves({ verbose: true });
  const prev = chess.history({ verbose: true }).pop();
  const remaining = hasClock() ? g.clock[engColor()] : Infinity;

  await bookReady;
  if (token !== turnToken) return;
  let lan = bookMove();
  let fromBook = !!lan;
  let info = { score: null, changes: 0 };
  if (!lan) {
    let search = clamp(avg * (human ? 0.25 : 0.3), 300, human ? 2500 : 1500);
    if (remaining < 15000) search = clamp(remaining * 0.08, 300, search);
    try { info = await runEngine(g.opp, g.moves, search); } catch (e) { info = { best: null, score: null, changes: 0 }; }
    if (token !== turnToken) return;
    lan = info.best;
  }
  let mv = lan ? { from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] } : null;
  if (!mv || !legal.some((x) => x.from === mv.from && x.to === mv.to && (x.promotion || undefined) === (mv.promotion || undefined))) {
    // The engine failed to answer or answered something illegal: play any legal move so the game goes on.
    console.warn('engine gave no usable move:', lan);
    const pick = legal[Math.floor(Math.random() * legal.length)];
    mv = { from: pick.from, to: pick.to, promotion: pick.promotion };
  }

  if (info.score !== null) {
    g.lastScore = info.score;
    g.bad = info.score <= -900 ? g.bad + 1 : 0;
    if (g.bad >= 3 && g.moves.length > 30) {
      if (paceMul(g.pace) > 0) await sleep(1500);
      if (token !== turnToken) return;
      return endGame(g.me === 'w' ? '1-0' : '0-1', `${byId[g.opp].name} נכנע`);
    }
  }

  if (paceMul(g.pace) > 0) {   // read again here, so a change made during the search already counts
    let f;
    if (fromBook) f = 0.12 + Math.random() * 0.2;
    else if (legal.length === 1) f = 0.1;
    else {
      f = Math.exp(gauss() * 0.55);
      const moveNo = Math.floor(g.moves.length / 2) + 1;
      if (prev && prev.captured && prev.to === mv.to) f *= 0.45;            // obvious recapture
      else if (moveNo >= 12 && moveNo <= 32 && Math.random() < 0.1) f *= 2.2; // an occasional long think
      f *= 1 + 0.25 * Math.min(info.changes, 3);                             // changed its mind while searching
      if (moveNo <= 6) f *= 0.3; else if (moveNo <= 12) f *= 0.6;            // people play the opening quickly
    }
    let total = Math.max(avg * clamp(f, 0.08, 2.5), fromBook ? 900 : 1400) * paceMul(g.pace);
    if (hasClock()) total = Math.min(total, Math.max(500, remaining * 0.3));
    const wait = total - (performance.now() - t0);
    if (wait > 0) await sleep(wait);
    if (token !== turnToken) return;
  }
  engineBusy = false;
  applyMove(mv);
}

/* ---------------------------------------------------------------- player */

function onSquare(sq) {
  if (!game || game.over) return;
  if (chess.turn() !== game.me) return;
  const piece = chess.get(sq);
  if (selected) {
    const options = chess.moves({ square: selected, verbose: true }).filter((m) => m.to === sq);
    if (options.length) {
      if (options.some((m) => m.promotion)) return askPromotion(selected, sq);
      return playerMove({ from: selected, to: sq });
    }
  }
  selected = piece && piece.color === game.me && sq !== selected ? sq : null;
  renderBoard();
}

// Dragging a piece with a finger or the mouse. A plain tap is left to the click handler.
let drag = null;
let suppressClickUntil = 0;
function wireDrag() {
  const board = $('board');
  board.addEventListener('pointerdown', (e) => {
    if (!game || game.over || chess.turn() !== game.me || e.button > 0) return;
    const el = e.target.closest('.sq');
    if (!el) return;
    const p = chess.get(el.dataset.sq);
    if (!p || p.color !== game.me) return;
    drag = { sq: el.dataset.sq, el, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null, touch: e.pointerType === 'touch' };
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const img = drag.el.querySelector('img');
      if (!img) { drag = null; return; }
      selected = drag.sq;
      renderBoard();
      drag.size = drag.el.getBoundingClientRect().width * (drag.touch ? 1.6 : 1.15);
      const g = img.cloneNode();
      g.className = 'ghost';
      g.style.width = g.style.height = drag.size + 'px';
      document.body.append(g);
      drag.ghost = g;
      drag.el.classList.add('lifting');
      try { board.setPointerCapture(e.pointerId); } catch (err) {}
    }
    drag.ghost.style.left = e.clientX - drag.size / 2 + 'px';
    drag.ghost.style.top = e.clientY - drag.size * (drag.touch ? 0.95 : 0.5) + 'px';   // above the finger, so it stays visible
    e.preventDefault();
  });
  const end = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.ghost) return;
    d.ghost.remove();
    d.el.classList.remove('lifting');
    suppressClickUntil = performance.now() + 60;
    const under = cancelled ? null : document.elementFromPoint(e.clientX, e.clientY);
    const to = under && under.closest && under.closest('.sq') ? under.closest('.sq').dataset.sq : null;
    const options = to && game && !game.over ? chess.moves({ square: d.sq, verbose: true }).filter((m) => m.to === to) : [];
    if (!options.length) return renderBoard();           // dropped elsewhere: the piece stays selected
    if (options.some((m) => m.promotion)) return askPromotion(d.sq, to);
    playerMove({ from: d.sq, to });
  };
  board.addEventListener('pointerup', (e) => end(e, false));
  board.addEventListener('pointercancel', (e) => end(e, true));
}

function playerMove(mv) {
  const res = applyMove(mv);
  if (res && !game.over) engineTurn();
}

function askPromotion(from, to) {
  const c = game.me;
  const veil = openSheet(`<h2>הכתרה</h2><div class="promo">` +
    ['q', 'r', 'b', 'n'].map((p) => `<button type="button" data-p="${p}" aria-label="${p}"><img src="pieces/${c}${p}.svg" alt=""></button>`).join('') +
    `</div>`);
  veil.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
    veil.remove();
    playerMove({ from, to, promotion: b.dataset.p });
  }));
}

function offerDraw() {
  if (!game || game.over || chess.turn() !== game.me) return;
  if (game.moves.length - game.lastOffer < 10) return toast('אפשר להציע תיקו שוב בעוד כמה מהלכים');
  game.lastOffer = game.moves.length;
  const s = game.lastScore;
  const accept = s !== null && game.moves.length >= 40 && (s <= -150 || (Math.abs(s) <= 30 && game.moves.length >= 60));
  if (accept) endGame('1/2-1/2', 'תיקו בהסכמה');
  else toast(`${byId[game.opp].name} דוחה את הצעת התיקו`);
}

function resign() {
  if (!game || game.over) return;
  const veil = openSheet(`<h2>להיכנע?</h2><p class="sub">המשחק יירשם כהפסד.</p>
    <div class="row"><button class="btn" data-a="no" type="button">להמשיך לשחק</button><button class="btn primary" data-a="yes" type="button">כניעה</button></div>`);
  veil.querySelector('[data-a=no]').onclick = () => veil.remove();
  veil.querySelector('[data-a=yes]').onclick = () => { veil.remove(); endGame(game.me === 'w' ? '0-1' : '1-0', 'כניעה'); };
}

function undo() {
  if (!game || game.over || !game.moves.length) return;
  const myTurn = chess.turn() === game.me;
  const n = myTurn ? 2 : 1;
  if (game.moves.length < n) return;
  turnToken++;
  stopEngine();
  engineBusy = false;
  for (let i = 0; i < n; i++) { chess.undo(); game.moves.pop(); }
  if (game.rated) { game.rated = false; toast('המשחק הפך לידידותי ולא ישפיע על הדירוג'); }
  selected = null;
  turnStart = performance.now();
  saveStore();
  renderAll();
  if (chess.turn() !== game.me) engineTurn();
}

/* ---------------------------------------------------------------- render */

function buildBoard() {
  const el = $('board');
  el.innerHTML = '';
  const flip = game.me === 'b';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const file = flip ? 7 - c : c, rank = flip ? r : 7 - r;
      const sq = 'abcdefgh'[file] + (rank + 1);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sq' + ((file + rank) % 2 === 0 ? ' d' : '');
      b.dataset.sq = sq;
      b.setAttribute('aria-label', sq);
      if (c === 0) b.insertAdjacentHTML('beforeend', `<i class="r">${rank + 1}</i>`);
      if (r === 7) b.insertAdjacentHTML('beforeend', `<i class="f">${'abcdefgh'[file]}</i>`);
      el.append(b);
      sqEls[sq] = b;
    }
  }
}

function renderBoard() {
  const hist = chess.history({ verbose: true });
  const last = hist[hist.length - 1];
  const targets = selected ? chess.moves({ square: selected, verbose: true }) : [];
  let checkSq = null;
  if (chess.inCheck()) {
    for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === chess.turn()) checkSq = p.square;
  }
  for (const sq in sqEls) {
    const el = sqEls[sq];
    const p = chess.get(sq);
    const want = p ? p.color + p.type : '';
    if (el.dataset.p !== want) {
      const old = el.querySelector('img');
      if (old) old.remove();
      if (p) {
        const img = document.createElement('img');
        img.src = `pieces/${want}.svg`;
        img.alt = '';
        img.draggable = false;
        el.append(img);
      }
      el.dataset.p = want;
    }
    const t = targets.find((m) => m.to === sq);
    el.classList.toggle('last', !!last && (last.from === sq || last.to === sq));
    el.classList.toggle('sel', selected === sq);
    el.classList.toggle('tgt', !!t);
    el.classList.toggle('cap', !!t && !!p);
    el.classList.toggle('chk', checkSq === sq);
  }
}

function renderMoves() {
  const hist = chess.history();
  let html = '';
  hist.forEach((san, i) => {
    if (i % 2 === 0) html += `<span class="n">${i / 2 + 1}.</span>`;
    html += `<span class="${i === hist.length - 1 ? 'cur' : ''}">${esc(san)}</span>`;
  });
  const el = $('moves');
  el.innerHTML = html || '<span class="n">המשחק עוד לא התחיל</span>';
  el.scrollLeft = el.scrollWidth;
}

function renderSides() {
  if (!game) return;
  const m = byId[game.opp];
  $('topName').innerHTML = `<span class="ltr">${esc(m.name)}</span> <span class="num">(${m.elo})</span>`;
  $('botName').innerHTML = `אתה <span class="num">(${store.rating})</span>`;
  const engToMove = !game.over && chess.turn() === engColor();
  const top = $('topNote');
  top.textContent = game.over ? '' : (engToMove ? 'חושב' : rankOf(m.elo));
  top.classList.toggle('thinking', engToMove);
  $('botNote').textContent = game.over ? '' : (game.rated ? (game.me === 'w' ? 'לבן · משחק מדורג' : 'שחור · משחק מדורג') : (game.me === 'w' ? 'לבן · משחק ידידותי' : 'שחור · משחק ידידותי'));
  renderClocks();
}

function renderClocks() {
  if (!game) return;
  const show = hasClock();
  $('topClock').hidden = $('botClock').hidden = !show;
  if (!show) return;
  const turn = chess.turn();
  const running = !game.over;
  const now = performance.now();
  for (const [id, color] of [['topClock', engColor()], ['botClock', game.me]]) {
    let ms = game.clock[color];
    if (running && color === turn) ms -= now - turnStart;
    const el = $(id);
    el.textContent = fmtClock(ms);
    el.classList.toggle('run', running && color === turn);
    el.classList.toggle('low', ms < 30000);
  }
}

function renderStatus() {
  let text = '';
  if (game.over) {
    const o = game.over;
    text = (o.myScore === 1 ? 'ניצחת' : o.myScore === 0 ? 'הפסדת' : 'תיקו') + ' · ' + o.reason;
  } else if (chess.inCheck()) text = chess.turn() === game.me ? 'שח! תורך' : 'שח';
  else text = chess.turn() === game.me ? 'תורך' : '';
  $('status').textContent = text;
  const myTurn = !game.over && chess.turn() === game.me;
  $('btnDraw').disabled = !myTurn;
  $('btnResign').disabled = !!game.over;
  $('btnUndo').disabled = !!game.over || game.moves.length < (myTurn ? 2 : 1);
}

function renderAll() { renderBoard(); renderMoves(); renderSides(); renderStatus(); }

function showResult() {
  if (!game || !game.over) return;
  const o = game.over, m = byId[game.opp];
  const head = o.myScore === 1 ? 'ניצחון' : o.myScore === 0 ? 'הפסד' : 'תיקו';
  const d = o.delta;
  const rating = d === null
    ? '<p class="sub">משחק ידידותי, הדירוג לא השתנה.</p>'
    : `<p class="sub">הדירוג שלך: <b class="num">${store.rating}</b> <span class="delta num ${d >= 0 ? 'up' : 'down'}">(${d >= 0 ? '+' : ''}${d})</span></p>`;
  const veil = openSheet(`<h2 class="result-big">${head}</h2>
    <p class="sub">מול <span class="ltr">${esc(m.name)}</span> · ${esc(o.reason)} · <span class="num">${o.result}</span></p>${rating}
    <div class="row"><button class="btn primary" data-a="again" type="button">משחק חוזר</button><button class="btn" data-a="club" type="button">למועדון</button></div>
    <div class="row"><button class="btn" data-a="pgn" type="button">העתקת המשחק (PGN)</button><button class="btn" data-a="look" type="button">הצגת הלוח</button></div>`);
  veil.querySelector('[data-a=again]').onclick = () => { veil.remove(); openSetup(m.id); };
  veil.querySelector('[data-a=club]').onclick = () => { veil.remove(); leaveGame(); };
  veil.querySelector('[data-a=look]').onclick = () => veil.remove();
  veil.querySelector('[data-a=pgn]').onclick = async () => {
    const text = pgnText();
    try { await navigator.clipboard.writeText(text); toast('המשחק הועתק'); }
    catch (e) {
      const v2 = openSheet(`<h2>PGN</h2><p class="sub">ההעתקה נחסמה. אפשר לסמן ולהעתיק מכאן:</p>
        <textarea id="pgnBox" readonly style="width:100%;height:180px;direction:ltr;font:13px monospace">${esc(text)}</textarea>`);
      v2.querySelector('textarea').select();
    }
  };
}

/* ----------------------------------------------------------------- lobby */

function renderLobby() {
  $('myRating').textContent = store.rating;
  let w = 0, d = 0, l = 0;
  for (const r of Object.values(store.records)) { w += r.w; d += r.d; l += r.l; }
  $('myRecord').innerHTML = w + d + l ? `<span class="num">${w}</span> ניצחונות · <span class="num">${d}</span> תיקו · <span class="num">${l}</span> הפסדים` : 'עוד לא שיחקת כאן';
  const resume = $('btnResume');
  if (store.game && !store.game.over && byId[store.game.opp]) {
    resume.hidden = false;
    resume.innerHTML = `חזרה למשחק הפתוח מול <span class="ltr">${esc(byId[store.game.opp].name)}</span> (מהלך <span class="num">${Math.floor(store.game.moves.length / 2) + 1}</span>)`;
  } else resume.hidden = true;
  $('members').innerHTML = MEMBERS.map((m) => {
    const r = store.records[m.id];
    const score = r ? `<span class="num">+${r.w} =${r.d} −${r.l}</span>` : 'טרם נפגשתם';
    return `<li><button class="member" type="button" data-id="${m.id}">
      <span class="elo num">${m.elo}</span>
      <span><span class="name">${esc(m.name)}</span><br><span class="rank">${rankOf(m.elo)}</span></span>
      <span class="score">${score}</span></button></li>`;
  }).join('');
}

function openSetup(id) {
  const m = byId[id];
  const v = { color: store.prefs.color, tc: store.prefs.tc, pace: store.prefs.pace, volume: store.prefs.volume };
  const open = store.game && !store.game.over;
  const veil = openSheet(`<h2>משחק מול <span class="ltr">${esc(m.name)}</span></h2>
    <p class="sub">${rankOf(m.elo)} · דירוג <span class="num">${m.elo}</span> · מנוע <span class="ltr">${esc(m.name)} ${esc(m.ver)}</span></p>
    <div class="field"><span>הצבע שלך</span>${seg('color', [{ id: 'w', label: 'לבן' }, { id: 'b', label: 'שחור' }, { id: 'random', label: 'הגרלה' }], v.color)}</div>
    <div class="field"><span>קצב המשחק (דקות + תוספת שניות למהלך)</span>${seg('tc', TIME_CONTROLS, v.tc)}</div>
    <div class="field"><span>קצב התגובה של היריב</span>${seg('pace', PACES, v.pace)}</div>
    <div class="field"><span>עוצמת צליל המהלך</span>${seg('volume', VOLUMES, v.volume)}</div>
    ${open ? '<p class="sub" style="margin:0">יש משחק פתוח. משחק חדש יסגור אותו בלי תוצאה.</p>' : ''}
    <div class="row"><button class="btn" data-a="cancel" type="button">ביטול</button><button class="btn primary" data-a="go" type="button">התחלת המשחק</button></div>`);
  wireSegs(veil, v);
  veil.querySelector('[data-a=cancel]').onclick = () => veil.remove();
  veil.querySelector('[data-a=go]').onclick = () => {
    store.prefs.volume = v.volume;
    closeSheets();
    newGame(id, v);
  };
}

function openGameSettings() {
  if (!game) return;
  const v = { pace: game.pace, volume: store.prefs.volume };
  const veil = openSheet(`<h2>קצב וצליל</h2>
    <p class="sub">השינוי חל מיד, גם באמצע המשחק.</p>
    <div class="field"><span>קצב התגובה של היריב</span>${seg('pace', PACES, v.pace)}</div>
    <div class="field"><span>עוצמת צליל המהלך</span>${seg('volume', VOLUMES, v.volume)}</div>
    <div class="row"><button class="btn primary" data-a="ok" type="button">סגירה</button></div>`);
  wireSegs(veil, v);
  veil.addEventListener('click', () => {
    if (game) game.pace = v.pace;
    store.prefs.pace = v.pace;
    if (store.prefs.volume !== v.volume) { store.prefs.volume = v.volume; moveSound(false); }
    saveStore();
  });
  veil.querySelector('[data-a=ok]').onclick = () => veil.remove();
}

function openAbout() {
  openSheet(`<h2>על המועדון</h2>
    <div class="credits">
      <p>היריבים הם מנועי שחמט מתוך האוסף של <a href="https://lucaschess.pythonanywhere.com/" target="_blank" rel="noopener">Lucas Chess</a> (Lucas Monge, רישיון GPL v3), שהומרו לריצה בדפדפן. קוד המקור והשינויים שנעשו בהמרה מפורטים בקובץ README שבמאגר האתר. הדירוגים הם אלה שמופיעים ב-Lucas Chess. בטלפון המנועים מחשבים לאט יותר מבמחשב, ולכן בפועל הם עשויים להיות מעט חלשים יותר.</p>
      <ul>${MEMBERS.map((m) => `<li><a class="ltr" href="${m.url}" target="_blank" rel="noopener">${esc(m.name)} ${esc(m.ver)}</a> · <span class="ltr">${esc(m.author)}</span>${m.lic ? ` · <span class="ltr">${m.lic}</span>` : ''}</li>`).join('')}</ul>
      <p>הכלים הם ערכת Cburnett (Colin M.L. Burnett) כפי שהיא מופצת עם Lucas Chess. ספר הפתיחות הוא fics15 של Lucas Chess, שנבנה ממשחקים של שחקני מועדון. חוקי המשחק: ספריית <span class="ltr">chess.js</span>.</p>
      <p>הדירוג והתוצאות נשמרים בדפדפן הזה בלבד.</p>
    </div>
    <div class="row"><button class="btn primary" data-a="ok" type="button">סגירה</button></div>`).querySelector('[data-a=ok]').onclick = closeSheets;
}

function openRating() {
  const veil = openSheet(`<h2>הדירוג שלך</h2>
    <p class="sub">הזן את מד הכושר שלך. מכאן הוא יתעדכן אחרי כל משחק מדורג.</p>
    <div class="field"><span>דירוג</span><input type="number" id="ratingInput" min="800" max="2800" step="1" value="${store.rating}" inputmode="numeric"></div>
    <div class="row"><button class="btn" data-a="cancel" type="button">ביטול</button><button class="btn primary" data-a="save" type="button">שמירה</button></div>`);
  veil.querySelector('[data-a=cancel]').onclick = () => veil.remove();
  veil.querySelector('[data-a=save]').onclick = () => {
    const n = Math.round(+veil.querySelector('#ratingInput').value);
    if (!(n >= 800 && n <= 2800)) return toast('דירוג בין 800 ל-2800');
    store.rating = n;
    saveStore();
    veil.remove();
    renderLobby();
  };
}

/* ------------------------------------------------------------------ boot */

function tick() {
  if (!game || game.over) return;
  renderClocks();
  if (!hasClock()) return;
  const turn = chess.turn();
  const left = game.clock[turn] - (performance.now() - turnStart);
  if (left <= 0) {
    game.clock[turn] = 0;
    turnStart = performance.now();
    endGame(turn === 'w' ? '0-1' : '1-0', turn === game.me ? 'נגמר לך הזמן' : `ל-${byId[game.opp].name} נגמר הזמן`);
  }
}

function start(hotData) {
  loadStore(hotData);
  $('board').addEventListener('click', (e) => { if (performance.now() < suppressClickUntil) return; const b = e.target.closest('.sq'); if (b) onSquare(b.dataset.sq); });
  wireDrag();
  $('members').addEventListener('click', (e) => { const b = e.target.closest('.member'); if (b) openSetup(b.dataset.id); });
  $('btnResume').onclick = enterGame;
  $('btnAbout').onclick = openAbout;
  $('btnRating').onclick = openRating;
  $('btnDraw').onclick = offerDraw;
  $('btnResign').onclick = resign;
  $('btnUndo').onclick = undo;
  $('btnLeave').onclick = leaveGame;
  $('btnGameSettings').onclick = openGameSettings;
  bookReady = loadBook('book/fics15.bin');
  setInterval(tick, 100);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveStore(); });
  window.claude?.hot?.snapshot?.(() => store);
  renderLobby();
}

if (window.claude?.hot?.ready) window.claude.hot.ready((d) => start(d));
else start(window.claude?.hot?.data);
