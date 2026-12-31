// Pixel-art scenes around a chess table, in the spirit of mid-80s home computer games:
// 'park' (the old man's stone table outdoors) and 'study' (Boris's room). A scene only draws. The game itself (rules, opponent, clocks) lives in app.js,
// which tells the scene what position to show and when a piece moves.
export function createPark(cv, bubble, kind = 'park') {
let g = cv.getContext('2d');

// ---------------------------------------------------------------- canvas and palette
const W = 200, H = 320;
// sixteen base colours, in the spirit of mid-80s home computers
const BASE = { k:'#000000', n:'#1a2a6c', g:'#1f8a2c', G:'#57c84d', t:'#0c5a2a', s:'#7ec8f0', S:'#b8e4f8', w:'#ffffff',
               y:'#f4d03f', o:'#e07b24', r:'#c0392b', b:'#7a4a1e', B:'#a9743a', e:'#8a8f98', E:'#c9ccd1', f:'#f0b888', p:'#f29ac0' };
// what each season and hour changes: lawn (g, G), foliage (t and the canopy letters), sky (s, S)
const SEASONS = [
  { name: 'קיץ',  pal: {},                                            canopy: ['t', 'g', 'G'], fall: null },
  { name: 'סתיו', pal: { g: '#6f8a2c', G: '#a8b04a' },                canopy: ['b', 'o', 'y'], fall: 'oyb' },
  { name: 'חורף', pal: { g: '#dfe8ee', G: '#ffffff', t: '#5d7a86' },  canopy: null,            fall: 'w' },
  { name: 'אביב', pal: { G: '#8fe07a' },                              canopy: ['t', 'g', 'p'], fall: 'p' },
];
const TIMES = [
  { name: 'יום',    pal: {},                               tint: null },
  { name: 'שקיעה',  pal: { s: '#f08a5d', S: '#f9c784' },   tint: ['#ff7a1e', 0.13] },
  { name: 'לילה',   pal: { s: '#0b1030', S: '#1b2558' },   tint: ['#081040', 0.42] },
];
let season = 0, hour = 0, P = { ...BASE };
function applyLook() { P = { ...BASE, ...SEASONS[season].pal, ...TIMES[hour].pal }; }
const rect = (x, y, w, h, c) => { g.fillStyle = P[c] || c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const px = (x, y, c) => rect(x, y, 1, 1, c);
// draws a sprite written as rows of palette letters ('.' is transparent), optionally mirrored and enlarged
function sprite(rows, x, y, flip, scale = 1) {
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    const ch = rows[j][flip ? rows[j].length - 1 - i : i];
    if (ch !== '.') rect(x + i * scale, y + j * scale, scale, scale, ch);
  }
}
function disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); rect(cx - w, cy + y, w * 2 + 1, 1, c); } }

// ---------------------------------------------------------------- sprites
const SQUIRREL = [
  ['......bb..','.....bBBb.','.bb..bBBb.','bBBbbbBb..','bBBBBBBkb.','.bBBBBBBb.','..b.b..b..'],
  ['......bb..','.....bBBb.','.bb..bBBb.','bBBbbbBb..','bBBBBBBkb.','.bBBBBBBb.','.b...b.b..'],
];
const SQUIRREL_SIT = ['...bb.....','..bBBb.bb.','..bBBbbBkb','..bBBBBBBb','...bBBBBb.','...bBBBb..','...b..b...'];
const SAUCER = [
  '.........eEEEe.........','........eSSwSSe........','.......eSSSSSSSe.......','...eeeeEEEEEEEEEeeee...',
  '.eEEEEEEEEEEEEEEEEEEEe.','eEEyEEEErEEEEyEEEErEEEe','.eeEEEEEEEEEEEEEEEEEee.','...eeeeeeeeeeeeeeeee...'];
const MOLE = ['..yyyyyy..','.yyywyyyy.','.eeeeeeee.','ekeeeeeeke','eeeeffeeee','.eeeffeee.','..eeeeee..'];
const PIGEON = [['..ee..','.eEEek','eEEEe.','.e.e..'], ['..ee..','.eEEe.','eEEEek','.e.e..']];
// chess pieces on a 7x7 grid, drawn twice as large
const PIECE = {
  p: ['.......','..XXX..','..XXX..','...X...','..XXX..','.XXXXX.','.......'],
  r: ['.X.X.X.','.XXXXX.','..XXX..','..XXX..','..XXX..','.XXXXX.','.......'],
  n: ['..X.X..','.XXXX..','XXXXXX.','XXX.XX.','...XXX.','.XXXXX.','.......'],
  b: ['...X...','..XXX..','.XX.XX.','..XXX..','...X...','.XXXXX.','.......'],
  q: ['X.X.X.X','.XXXXX.','.XXXXX.','..XXX..','..XXX..','.XXXXX.','.......'],
  k: ['...X...','..XXX..','...X...','.XXXXX.','..XXX..','.XXXXX.','.......'],
};

// ---------------------------------------------------------------- the board on the table
// The position comes from the real game: setPosition() for a jump, move() to slide one piece.
const SQ = 16, BX = 36, BY = 118;                      // square size and board origin on the canvas
let board = {}, sig = '', flip = false, moving = null, lifted = null;
const sqXY = (sq) => { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return [BX + (flip ? 7 - f : f) * SQ, BY + (flip ? r : 7 - r) * SQ]; };
function readPlacement(placement) {
  const out = {};
  placement.split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (ch >= '1' && ch <= '8') f += +ch; else { out['abcdefgh'[f] + (8 - i)] = ch; f++; } } });
  return out;
}
function drawPiece(ch, x, y) {
  const white = ch === ch.toUpperCase(), shape = PIECE[ch.toLowerCase()];
  const on = (i, j) => j >= 0 && j < 7 && i >= 0 && i < 7 && shape[j][i] === 'X';
  x += 1; y += 1;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (on(i, j)) rect(x + i * 2 - 1, y + j * 2 - 1, 4, 4, white ? 'k' : '#e9e9ee');   // outline
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (on(i, j)) rect(x + i * 2, y + j * 2, 2, 2, white ? 'w' : 'k');
}
function stepGame() {
  if (!moving) return;
  moving.t++;
  if (moving.t >= 8) { board = readPlacement(moving.after); sig = moving.after; moving = null; }
}

// ---------------------------------------------------------------- actors and events
let T = 0;
const wind = { power: 1, gust: 0 };
const drift = [];                                       // leaves, petals or snow
const oldMan = { look: 0, blink: 0, reach: 0, note: 0, thinking: false, lift: 0, gone: false };
let finale = null;                                      // the closing number, once the game is over
const sparks = [];
const kid = { reach: 0, scratch: 0 };
const squirrel = { state: 'away', x: 30, y: 60, frame: 0, carrying: false, wait: 0 };
const saucer = { on: false, x: -30, beam: 0, done: false };
const mole = { state: 'under', t: 0, x: 176, y: 206 };
const pigeons = [{ x: 60, y: 300, dir: 1 }, { x: 118, y: 305, dir: -1 }, { x: 160, y: 298, dir: 1 }];
const flowers = [];
for (let i = 0; i < 40; i++) {
  const x = 4 + Math.random() * 192, y = 94 + Math.random() * 222;
  if (y > 104 && y < 258 && x > 26 && x < 174) continue;          // the table
  if (y > 290 && y < 316) continue;                               // the path
  flowers.push({ x: Math.round(x), y: Math.round(y), c: 'ywro'[i % 4], ph: Math.random() * 6 });
}

// Spectators come and go. Three places behind the table, seen from the front (the left corner stays free for the squirrel), and two in front of it (from behind).
const SLOTS = [{ x: 68, y: 82 }, { x: 134, y: 83 }, { x: 154, y: 80 }, { x: 148, y: 258, back: true }, { x: 170, y: 262, back: true }];
const LOOKS = [
  { body: 'n', hat: 'k' }, { body: 'y', hair: 'o' }, { body: 'r', hair: 'b' }, { body: 'G', hair: 'k' }, { body: 'p', hair: 'y' },
  { body: 'E', hat: 'r' }, { body: 'o', hair: 'e' }, { body: 'S', hat: 'b' },
  { special: 'robot' }, { special: 'furball' }, { special: 'mapkid' },
];
const guests = SLOTS.map(() => null);
function addGuest(special) {
  const free = SLOTS.map((s, i) => i).filter((i) => !guests[i] && !(special && SLOTS[i].back));
  if (!free.length) return;
  const i = free[Math.floor(Math.random() * free.length)];
  const pool = special ? LOOKS.filter((l) => l.special) : LOOKS.filter((l) => !l.special || Math.random() < 0.25);
  const look = pool[Math.floor(Math.random() * pool.length)];
  const side = SLOTS[i].x < W / 2 ? -1 : 1;
  guests[i] = { look: look.special && SLOTS[i].back ? LOOKS[0] : look, dx: side * (side < 0 ? SLOTS[i].x + 14 : W - SLOTS[i].x + 14), side, stay: 260 + Math.random() * 420, leaving: false };
}
addGuest(); addGuest();

const JOKES = kind === 'study' ? [
  'הניצחון בדרך. ההיסטוריה לא ממהרת, אבל היא בצד שלי.',
  'יחסי הכוחות עומדים להתהפך. באופן דיאלקטי, כמובן.',
  'כל רגלי הוא פרולטר. חכה שיתאגדו.',
  'הסתירות הפנימיות של העמדה שלך כבר מבשילות.',
  'ההיסטוריה בצד המדוכאים. כרגע המדוכא זה אני.',
  'פס ייצור, חבר. מסע אחרי מסע אחרי מסע.',
  'זה לא הפסד. זו נסיגה טקטית לקראת השלב הבא.',
  'רגע, אני רק מלחים משהו. תמשיך לחשוב.',
  'התנאים האובייקטיביים בשלים. חסר רק מסע אחד.',
] : [
  'בפארק הזה שיחקתי עוד לפני שנטעו את העצים.',
  'הסנאי? סתם סנאי. אל תסתכל עליו.',
  'מסע טוב. כמעט כמו שלימדו אותנו ב... לא משנה.',
  'אני רק פנסיונר שאוהב שחמט. ויונים.',
  'בזמני, על פתיחה כזאת היו שולחים אותך רחוק מאוד.',
  'אל תדאג, אף אחד לא מקשיב. חוץ מהספסל.',
  'אני מתגעגע אל יוליוס רוזנברג.',
  'מחר אני יוצא לדוג עם סמיילי.',
];
let bubbleUntil = 0;
function say(text) { bubble.textContent = text; bubble.hidden = false; bubbleUntil = T + 70; }

function startSquirrel() { if (squirrel.state === 'away') { squirrel.state = 'descending'; squirrel.x = 30; squirrel.y = 60; squirrel.carrying = false; oldMan.look = -1; } }
function startSaucer() { if (!saucer.on) { saucer.on = true; saucer.x = -30; saucer.beam = 0; saucer.done = false; } }
function startMole() { if (mole.state === 'under') { mole.state = 'up'; mole.t = 0; } }
function startWind() { wind.gust = 90; const kinds = SEASONS[season].fall || 'yob'; for (let i = 0; i < 30; i++) drift.push({ x: -Math.random() * 90, y: 30 + Math.random() * 270, vx: 1.6 + Math.random() * 1.6, vy: 0.25, ph: Math.random() * 6, c: kinds[i % kinds.length] }); }

function stepPark() {
  wind.gust = Math.max(0, wind.gust - 1);
  wind.power += ((wind.gust ? 3 : 1) - wind.power) * 0.06;
  // autumn leaves, spring petals and snow keep falling on their own
  const fall = SEASONS[season].fall;
  if (fall && T % (season === 2 ? 2 : 6) === 0) drift.push({ x: Math.random() * (W + 40) - 40, y: -4, vx: 0.3 + Math.random() * 0.5, vy: 0.8 + Math.random() * 0.6, ph: Math.random() * 6, c: fall[Math.floor(Math.random() * fall.length)] });
  for (const l of drift) { l.x += l.vx * (wind.gust ? 1.8 : 1); l.y += l.vy + Math.sin(T / 5 + l.ph) * 0.5; }
  for (let i = drift.length - 1; i >= 0; i--) if (drift[i].x > W + 10 || drift[i].y > H + 4) drift.splice(i, 1);

  if (oldMan.blink > 0) oldMan.blink--; else if (Math.random() < 0.02) oldMan.blink = 3;
  if (squirrel.state === 'away' && T % 90 === 0) oldMan.look = [0, 0, -1, 1][Math.floor(Math.random() * 4)];
  if (oldMan.reach > 0) oldMan.reach--;
  if (oldMan.note > 0) oldMan.note--;
  if (kid.reach > 0) kid.reach--;
  if (kid.scratch > 0) kid.scratch--; else if (Math.random() < 0.004) kid.scratch = 24;

  // the squirrel: down the tree, along the top edge of the table to the old man, and back with the note
  const s = squirrel;
  if (s.state === 'descending') { s.y += 2.4; s.frame = (T >> 1) & 1; if (s.y >= 100) { s.state = 'coming'; s.y = 100; } }
  else if (s.state === 'coming') { s.x += 1.2; s.frame = (T >> 1) & 1; if (s.x >= 38) { s.state = 'taking'; s.wait = 28; oldMan.note = 28; } }
  else if (s.state === 'taking') { if (--s.wait === 9) s.carrying = true; if (s.wait <= 0) { s.state = 'leaving'; oldMan.look = 1; } }
  else if (s.state === 'leaving') { s.x -= 1.6; s.frame = (T >> 1) & 1; if (s.x <= 30) { s.state = 'climbing'; s.x = 30; } }
  else if (s.state === 'climbing') { s.y -= 2.4; s.frame = (T >> 1) & 1; if (s.y < 56) { s.state = 'away'; oldMan.look = 0; say('איזה סנאי?'); } }

  if (saucer.on) {
    if (saucer.beam > 0) saucer.beam--; else saucer.x += 1.4;
    if (Math.abs(saucer.x - 89) < 0.8 && saucer.beam === 0 && !saucer.done) { saucer.beam = 34; saucer.done = true; }
    if (saucer.x > W + 30) saucer.on = false;
  }
  if (mole.state !== 'under') { mole.t++; if (mole.t > 110) { mole.state = 'under'; mole.t = 0; } }
  for (const p of pigeons) { if (Math.random() < 0.03) p.dir *= -1; if (T % 3 === 0) p.x += p.dir * (Math.random() < 0.5 ? 1 : 0); p.x = Math.max(8, Math.min(W - 14, p.x)); }

  // spectators walk in, watch for a while, and walk off
  guests.forEach((q, i) => {
    if (!q) return;
    if (!q.leaving && q.dx !== 0) { q.dx -= Math.sign(q.dx) * Math.min(1.6, Math.abs(q.dx)); return; }
    if (!q.leaving) { if (--q.stay <= 0) q.leaving = true; return; }
    q.dx += q.side * 1.6;
    if (Math.abs(q.dx) > 110) guests[i] = null;
  });
  if (T % 170 === 60 && Math.random() < 0.8) addGuest();

  // things also happen on their own
  if (T % 520 === 260) startSquirrel();
  if (T % 700 === 430) startSaucer();
  if (T % 460 === 150) startMole();
  if (T % 380 === 90) startWind();
  if (T % 260 === 200 && bubble.hidden) say(JOKES[Math.floor(Math.random() * JOKES.length)]);
  if (!bubble.hidden && T > bubbleUntil) bubble.hidden = true;
}

// ---------------------------------------------------------------- drawing
function tree(x, base, lean) {
  rect(x - 4, base - 84, 8, 84, 'b'); rect(x - 4, base - 84, 2, 84, 'B'); rect(x - 7, base - 3, 14, 3, 'b');
  const sway = (k) => Math.round(Math.sin(T / 14 + k) * wind.power * lean);
  const c = SEASONS[season].canopy;
  if (!c) {                                             // winter: bare branches with a little snow
    for (const [dx, dy, len] of [[-1, -1, 22], [1, -1, 24], [-1, -0.4, 16], [1, -0.5, 17], [0, -1, 20]]) {
      for (let i = 0; i < len; i++) { const bx = x + dx * i + sway(i / 9) * (i / len), by = base - 80 + dy * i; rect(bx, by, 2, 2, 'b'); if (i % 3 === 0) px(bx, by - 1, 'w'); }
    }
    return;
  }
  disc(x - 14 + sway(1), base - 90, 15, c[0]); disc(x + 13 + sway(2), base - 92, 16, c[0]); disc(x + sway(3), base - 108, 18, c[0]);
  disc(x - 12 + sway(1), base - 94, 11, c[1]); disc(x + 12 + sway(2), base - 97, 12, c[1]); disc(x + sway(3), base - 112, 13, c[1]);
  disc(x - 4 + sway(3), base - 116, 6, c[2]); disc(x + 14 + sway(2), base - 102, 5, c[2]);
  if (season === 3) for (let i = 0; i < 9; i++) px(x - 18 + (i * 11) % 36 + sway(i), base - 118 + (i * 7) % 30, 'w');   // blossom
}

function person(x, y, look, back, walking) {
  const bob = walking ? ((T >> 1) & 1) : (Math.sin(T / 11 + x) > 0.6 ? 1 : 0);
  y += bob - (finale && finale.kind !== 'draw' ? ((T >> 1) & 1) * 3 : 0);
  if (look.special === 'robot') {
    rect(x, y - 4, 1, 4, 'e'); px(x, y - 5, (T >> 2) & 1 ? 'r' : 'y');                                   // antenna
    rect(x - 5, y, 10, 9, 'e'); rect(x - 4, y + 3, 8, 2, 'k'); px(x - 4 + ((T >> 1) % 8), y + 3, 'r');     // head and scanning visor
    rect(x - 7, y + 10, 14, 24, 'E'); rect(x - 7, y + 10, 14, 1, 'w'); rect(x - 9, y + 11, 2, 14, 'e'); rect(x + 7, y + 11, 2, 14, 'e');
    px(x - 3, y + 14, 'y'); px(x, y + 14, 'r'); px(x + 3, y + 14, 'G'); rect(x - 4, y + 18, 8, 3, 'k');
    return;
  }
  if (look.special === 'furball') {                     // short: only ears and eyes show above the table edge
    const top = y + 14;
    rect(x - 10, top + 1, 4, 6, 'b'); rect(x + 6, top + 1, 4, 6, 'b'); rect(x - 9, top + 2, 2, 3, 'p'); rect(x + 7, top + 2, 2, 3, 'p');
    disc(x, top + 9, 7, 'B'); rect(x - 4, top + 6, 3, 3, 'w'); rect(x + 1, top + 6, 3, 3, 'w');
    px(x - 3 + oldMan.look, top + 7, 'k'); px(x + 2 + oldMan.look, top + 7, 'k'); rect(x - 1, top + 10, 2, 1, 'k');
    return;
  }
  const body = look.body || 'y';
  rect(x - 6, y + 10, 12, 24, body); rect(x - 8, y + 11, 2, 13, body); rect(x + 6, y + 11, 2, 13, body);
  if (back) { rect(x - 4, y + 1, 8, 9, look.hair || look.hat || 'k'); rect(x - 2, y + 9, 4, 2, 'f'); return; }
  rect(x - 4, y + 2, 8, 8, 'f'); px(x - 2, y + 5, 'k'); px(x + 1, y + 5, 'k');
  if (look.hat) { rect(x - 4, y, 8, 3, look.hat); rect(x - 6, y + 2, 12, 1, look.hat); } else rect(x - 4, y, 8, 3, look.hair || 'k');
  if (look.special === 'mapkid') {
    rect(x - 4, y + 1, 8, 2, 'r'); rect(x + 4, y + 2, 3, 1, 'r');                                         // bandana
    rect(x - 11, y + 16, 9, 7, 'w'); px(x - 8, y + 19, 'r'); px(x - 6, y + 18, 'k'); px(x - 9, y + 21, 'k');   // the map
  }
}

function drawKid() {
  // the young player, seen from behind, in front of the table
  const kx = 100, ky = 260;
  rect(kx - 16, ky + 12, 32, 24, 'r'); rect(kx - 16, ky + 12, 32, 2, 'o');
  rect(kx - 4, ky + 8, 8, 5, 'f');
  rect(kx - 8, ky - 3, 16, 12, 'k'); rect(kx - 9, ky, 18, 6, 'k'); rect(kx - 6, ky - 4, 12, 2, 'k');
  const kr = kid.reach > 0 ? 8 : 0;
  rect(kx + 16, ky + 6 - kr, 5, 16 + kr, 'r'); rect(kx + 16, ky + 3 - kr, 5, 3, 'f');
  if (kid.scratch > 0) { rect(kx - 21, ky + 2, 5, 18, 'r'); rect(kx - 18, ky - 4 + ((T >> 1) & 1), 6, 4, 'f'); }
  else { rect(kx - 21, ky + 8, 5, 14, 'r'); rect(kx - 21, ky + 5, 5, 3, 'f'); }
}

function drawBoard() {
  rect(BX - 2, BY - 2, SQ * 8 + 4, SQ * 8 + 4, 'k');
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) rect(BX + f * SQ, BY + r * SQ, SQ, SQ, (f + r) % 2 ? '#a9743a' : '#d6cfb8');
  for (const sq in board) { if (sq === lifted) continue; const [x, y] = sqXY(sq); drawPiece(board[sq], x, y); }
  if (moving) {
    const k = moving.t / 8;
    const [x0, y0] = sqXY(moving.from), [x1, y1] = sqXY(moving.to);
    drawPiece(moving.ch, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.round(Math.sin(k * Math.PI) * 4));
  }
}

function drawPark() {
  const night = hour === 2;
  rect(0, 0, W, 74, 's'); rect(0, 52, W, 22, 'S');
  if (night) { disc(120, 18, 7, '#f4f1d0'); disc(123, 16, 6, 's'); for (let i = 0; i < 16; i++) if ((T + i * 5) % 40 > 3) px(46 + (i * 37) % 110, 4 + (i * 13) % 44, 'w'); }
  else if (hour === 1) disc(100, 70, 12, '#fff2a8');
  else for (const [cx, cy, sp] of [[30, 16, 0.12], [120, 30, 0.07], [180, 10, 0.1]]) {
    const x = ((cx + T * sp) % (W + 60)) - 30;
    rect(x, cy, 26, 5, 'w'); rect(x + 5, cy - 3, 14, 3, 'w'); rect(x - 3, cy + 2, 32, 3, 'w');
  }
  if (saucer.on) {
    const y = 20 + Math.round(Math.sin(T / 6) * 2);
    if (saucer.beam > 0 && (T & 1)) for (let i = 0; i < 84; i += 2) rect(saucer.x + 11 - i / 9, y + 8 + i, 2 + i / 4.5, 1, 'y');
    sprite(SAUCER, Math.round(saucer.x), y);
    if ((T >> 2) & 1) { px(saucer.x + 3, y + 5, 'r'); px(saucer.x + 13, y + 5, 'y'); px(saucer.x + 8, y + 5, 'y'); px(saucer.x + 18, y + 5, 'r'); }
  }
  for (let x = -6; x < W + 6; x += 12) disc(x + 6, 76, 9, 't');
  rect(0, 80, W, 14, 't');
  rect(0, 90, W, H - 90, 'g');
  for (let y = 94; y < H; y += 5) for (let x = (y * 7) % 11; x < W; x += 11) px(x + Math.round(Math.sin(T / 9 + y) * (wind.power - 1) * 0.6), y, 'G');
  rect(0, 292, W, 24, season === 2 ? 'E' : 'B'); rect(0, 292, W, 1, 'b'); rect(0, 315, W, 1, 'b');
  for (let x = 4; x < W; x += 17) { px(x, 298 + (x % 5), 'b'); px(x + 8, 309 - (x % 4), 'E'); }
  if (season !== 2) for (const f of flowers) {
    const dx = Math.round(Math.sin(T / 8 + f.ph) * (wind.power - 0.6) * 0.5);
    px(f.x, f.y + 2, 't'); px(f.x, f.y + 1, 't'); px(f.x + dx, f.y, f.c); px(f.x + dx - 1, f.y, 'w'); px(f.x + dx + 1, f.y, 'w');
  }
  tree(22, 152, 1); tree(180, 146, 0.8);

  // bench with a reader, lower left
  rect(4, 276, 40, 3, 'b'); rect(4, 268, 40, 2, 'b'); rect(6, 279, 2, 7, 'k'); rect(40, 279, 2, 7, 'k');
  rect(19, 256, 9, 8, 'f'); rect(18, 254, 11, 3, 'b'); rect(17, 264, 13, 12, 'n'); rect(14, 267, 19, 8, 'w'); rect(23, 267, 1, 8, 'e');

  // spectators behind the table
  guests.forEach((q, i) => { if (q && !SLOTS[i].back) person(SLOTS[i].x + Math.round(q.dx), SLOTS[i].y, q.look, false, q.dx !== 0); });

  // the old man, seated behind the table
  const ox = 100, oy = 72 - Math.round(oldMan.lift);
  if (!oldMan.gone) {
  rect(ox - 14, oy + 17, 28, 26, 'b'); rect(ox - 14, oy + 17, 28, 2, 'B'); rect(ox - 2, oy + 17, 4, 12, season === 2 ? 'r' : 'E');
  rect(ox - 7, oy + 4, 14, 10, 'f');
  rect(ox - 8, oy, 16, 4, 'e'); rect(ox - 10, oy + 3, 20, 2, 'k');
  if (season === 2) { rect(ox - 10, oy + 4, 3, 7, 'e'); rect(ox + 7, oy + 4, 3, 7, 'e'); }                        // ear flaps in winter
  if (oldMan.blink > 0) { rect(ox - 5, oy + 8, 3, 1, 'k'); rect(ox + 2, oy + 8, 3, 1, 'k'); }
  else { px(ox - 4 + oldMan.look, oy + 8, 'k'); px(ox + 3 + oldMan.look, oy + 8, 'k'); }
  rect(ox - 6, oy + 6, 4, 1, 'w'); rect(ox + 2, oy + 6, 4, 1, 'w');
  rect(ox - 7, oy + 11, 14, 6, 'w'); rect(ox - 5, oy + 17, 10, 2, 'w'); rect(ox - 2, oy + 12, 4, 1, 'f');
  rect(ox + 14, oy + 22, 5, 18 + (oldMan.reach > 0 ? 6 : 0), 'b'); rect(ox + 14, oy + 40 + (oldMan.reach > 0 ? 6 : 0), 5, 3, 'f');
  const give = oldMan.note > 9 ? 9 : 0;
  if (give) { rect(ox - 19 - give, oy + 26, 5 + give, 5, 'b'); rect(ox - 22 - give, oy + 27, 3, 3, 'f'); rect(ox - 26 - give, oy + 27, 4, 3, 'w'); }
  else { rect(ox - 19, oy + 22, 5, 18, 'b'); rect(ox - 19, oy + 40, 5, 3, 'f'); }

  }
  if (oldMan.thinking && !oldMan.gone) for (let i = 0; i < 3; i++) if (((T >> 2) % 4) > i) rect(ox + 14 + i * 5, oy - 6 - i * 2, 3, 3, 'w');

  // squirrel, along the top edge of the table (drawn before the table so it never covers the board)
  const s = squirrel;
  if (s.state === 'taking') sprite(SQUIRREL_SIT, Math.round(s.x), Math.round(s.y) - 2, false, 2);
  else if (s.state === 'climbing' || s.state === 'descending') { g.save(); g.translate(Math.round(s.x), Math.round(s.y)); g.rotate(s.state === 'climbing' ? -Math.PI / 2 : Math.PI / 2); sprite(SQUIRREL[s.frame], -10, -8, false, 2); g.restore(); }
  else if (s.state !== 'away') sprite(SQUIRREL[s.frame], Math.round(s.x), Math.round(s.y) - 2, s.state === 'leaving', 2);
  if (s.carrying && s.state !== 'away' && s.state !== 'climbing' && s.state !== 'descending') rect(Math.round(s.x) + (s.state === 'leaving' ? -3 : 18), Math.round(s.y) + 4, 4, 3, 'w');

  // table: shadow, stone top, board
  rect(33, 116, 140, 140, 't'); rect(30, 112, 140, 140, 'e'); rect(30, 112, 140, 2, 'E'); rect(30, 112, 2, 140, 'E');
  drawBoard();

  drawKid();

  // spectators in front of the table
  guests.forEach((q, i) => { if (q && SLOTS[i].back) person(SLOTS[i].x + Math.round(q.dx), SLOTS[i].y, q.look, true, q.dx !== 0); });

  // mole and its mound
  const m = mole;
  for (let y = -6; y <= 0; y++) { const w = Math.round(Math.sqrt(49 - y * y)); rect(m.x + 5 - w, m.y + 8 + y, w * 2 + 1, 1, y < -3 ? 'B' : 'b'); }
  if (m.state === 'up') {
    const rise = Math.min(8, m.t / 3, (110 - m.t) / 3), shake = m.t < 12 ? ((T & 1) ? 1 : -1) : 0;
    if (rise > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, m.y + 3); g.clip(); sprite(MOLE, m.x + shake, Math.round(m.y + 3 - rise), m.t > 50 && m.t < 80); g.restore(); }
  }
  for (const p of pigeons) sprite(PIGEON[(T >> 3) & 1], p.x, p.y, p.dir < 0);

  // light of the hour, then whatever glows through it
  const tint = TIMES[hour].tint;
  if (tint) { g.globalAlpha = tint[1]; rect(0, 0, W, H, tint[0]); g.globalAlpha = 1; }
  if (tint) drawBoard();                               // the board itself stays in full light, so the pieces are always easy to read
  if (night) {
    g.globalAlpha = 0.16; disc(100, 182, 92, '#ffe9a0'); g.globalAlpha = 1;                                // lantern light over the table
    for (let i = 0; i < 7; i++) if ((T + i * 9) % 30 < 12) px((i * 53 + T / 3) % W, 250 + (i * 17) % 60 + Math.round(Math.sin(T / 7 + i) * 3), 'y');   // fireflies
  }
  for (const l of drift) { rect(l.x, l.y, season === 2 ? 1 : 2, 1, l.c); if (season !== 2) px(l.x + 1, l.y + ((T >> 1) & 1), l.c); }
  if (wind.gust > 20) for (let i = 0; i < 6; i++) rect((T * 5 + i * 47) % (W + 40) - 20, 40 + i * 50 + Math.round(Math.sin(T / 4 + i) * 2), 9, 1, 'w');
}

// ---------------------------------------------------------------- Boris's room
const boris = { blink: 0, glasses: 0 };
const smoke = [], notes = [];
const toy = { on: false, x: -12 };
const BOOK_COLOURS = ['r', 'n', 'y', 'o', 'G', 'E', 'p', 't', 'B', 's'];
function stepStudy() {
  if (boris.blink > 0) boris.blink--; else if (Math.random() < 0.02) boris.blink = 3;
  if (boris.glasses > 0) boris.glasses--; else if (Math.random() < 0.004) boris.glasses = 22;
  if (oldMan.reach > 0) oldMan.reach--;
  if (kid.reach > 0) kid.reach--;
  if (kid.scratch > 0) kid.scratch--; else if (Math.random() < 0.004) kid.scratch = 24;
  // solder smoke and steam from the tea
  if (T % 5 === 0) smoke.push({ x: 163, y: 78, life: 26 });
  if (T % 7 === 0) smoke.push({ x: 158 + (T % 2), y: 108, life: 14 });
  for (const p of smoke) { p.y -= 0.7; p.x += Math.sin((T + p.y) / 4) * 0.4; p.life--; }
  for (let i = smoke.length - 1; i >= 0; i--) if (smoke[i].life <= 0) smoke.splice(i, 1);
  // now and then the radio plays, and a wind-up robot crosses the floor
  if (T % 300 > 180 && T % 12 === 0) notes.push({ x: 180, y: 64, life: 30 });
  for (const n of notes) { n.y -= 0.8; n.x += Math.sin((T + n.life) / 3) * 0.6; n.life--; }
  for (let i = notes.length - 1; i >= 0; i--) if (notes[i].life <= 0) notes.splice(i, 1);
  if (T % 640 === 300) { toy.on = true; toy.x = -12; }
  if (toy.on) { toy.x += 0.8; if (toy.x > W + 12) toy.on = false; }
  if (T % 260 === 200 && bubble.hidden) say(JOKES[Math.floor(Math.random() * JOKES.length)]);
  if (!bubble.hidden && T > bubbleUntil) bubble.hidden = true;
}

function frame(x, y, draw) {
  rect(x, y, 24, 28, 'y'); rect(x + 1, y + 1, 22, 26, 'b'); rect(x + 3, y + 3, 18, 22, '#e8dcc0');
  draw(x + 3, y + 3);
}

function drawStudy() {
  // wall, wainscot and floorboards
  rect(0, 0, W, 104, '#6b3a3a');
  for (let y = 6; y < 96; y += 10) for (let x = (y % 20 ? 4 : 9); x < W; x += 10) px(x, y, '#804a4a');
  rect(0, 96, W, 8, 'b'); rect(0, 96, W, 1, 'B');
  rect(0, 104, W, H - 104, 'B');
  for (let y = 104; y < H; y += 12) { rect(0, y, W, 1, 'b'); for (let x = (y * 5) % 37; x < W; x += 37) rect(x, y, 1, 12, 'b'); }
  // rug under the table
  rect(14, 106, 172, 162, 'r'); rect(17, 109, 166, 156, '#8e2a20');
  for (let x = 20; x < 180; x += 8) { rect(x, 111, 4, 1, 'y'); rect(x, 262, 4, 1, 'y'); }
  for (let y = 114; y < 262; y += 8) { rect(19, y, 1, 4, 'y'); rect(180, y, 1, 4, 'y'); }

  // the bookcase: four crammed shelves and more books lying on top of the rows
  rect(2, 4, 62, 94, 'b'); rect(2, 4, 62, 2, 'B');
  for (let shelf = 0; shelf < 4; shelf++) {
    const top = 8 + shelf * 22;
    rect(4, top, 58, 20, '#2e1a0e');
    let x = 5, k = shelf * 17;
    while (x < 58) {
      const w = 3 + (k * 7) % 3, h = 12 + (k * 5) % 7;
      if ((k * 11) % 13 === 0 && x < 50) { rect(x, top + 16, 9, 4, BOOK_COLOURS[k % 10]); rect(x + 1, top + 13, 8, 3, BOOK_COLOURS[(k + 3) % 10]); x += 10; }   // a small pile lying flat
      else { rect(x, top + 20 - h, w, h, BOOK_COLOURS[k % 10]); px(x + 1, top + 22 - h, 'w'); x += w + 1; }
      k++;
    }
  }
  // three framed pictures: a red star, a factory, a car off the production line
  frame(70, 8, (x, y) => { for (const [dx, dy, w] of [[8, 3, 2], [7, 5, 4], [2, 8, 14], [4, 10, 10], [5, 12, 8], [4, 14, 4], [10, 14, 4], [3, 16, 3], [12, 16, 3]]) rect(x + dx, y + dy, w, 2, 'r'); });
  frame(98, 8, (x, y) => { rect(x + 2, y + 12, 14, 9, 'e'); rect(x + 4, y + 5, 3, 7, 'e'); rect(x + 11, y + 7, 3, 5, 'e'); rect(x + 3, y + 15, 3, 3, 'y'); rect(x + 8, y + 15, 3, 3, 'y'); px(x + 5, y + 3 - ((T >> 3) & 1), 'E'); px(x + 12, y + 5 - ((T >> 3) & 1), 'E'); });
  frame(126, 8, (x, y) => { rect(x + 2, y + 12, 14, 4, 'k'); rect(x + 5, y + 8, 7, 4, 'k'); rect(x + 6, y + 9, 2, 2, 'S'); rect(x + 9, y + 9, 2, 2, 'S'); disc(x + 5, y + 17, 2, 'k'); disc(x + 13, y + 17, 2, 'k'); px(x + 5, y + 17, 'E'); px(x + 13, y + 17, 'E'); });
  // wall clock with a pendulum
  disc(176, 14, 8, 'b'); disc(176, 14, 6, '#f1ead9'); rect(176, 10, 1, 4, 'k'); rect(176, 14, 3, 1, 'k');
  const swing = Math.round(Math.sin(T / 5) * 3); rect(176 + Math.round(swing / 2), 22, 1, 7, 'y'); disc(176 + swing, 30, 2, 'y');

  // the electronics bench: oscilloscope, soldering iron, radio
  rect(134, 84, 64, 4, 'B'); rect(136, 88, 3, 10, 'b'); rect(193, 88, 3, 10, 'b');
  rect(138, 60, 24, 24, 'e'); rect(138, 60, 24, 1, 'E'); rect(140, 62, 15, 13, '#06260f');
  for (let i = 0; i < 15; i++) px(140 + i, 68 + Math.round(Math.sin((i + T) / 2.2) * 4.5), 'G');
  px(158, 64, 'y'); px(158, 68, 'r'); px(158, 72, 'E'); rect(141, 78, 8, 2, 'k'); rect(152, 78, 6, 2, 'k');
  rect(164, 80, 8, 2, 'e'); rect(160, 78, 5, 2, 'o'); px(159, 78, (T >> 1) & 1 ? 'y' : 'w');                       // soldering iron, hot tip
  rect(174, 68, 22, 16, 'b'); rect(174, 68, 22, 1, 'B'); for (let y = 71; y < 82; y += 2) rect(176, y, 9, 1, 'k');
  disc(190, 76, 3, 'E'); px(190, 76, 'k'); px(194, 70, T % 300 > 180 && (T >> 2) & 1 ? 'r' : '#5a1a14'); rect(195, 54, 1, 14, 'E');
  disc(150, 92, 3, 'r'); px(150, 92, 'k'); disc(186, 93, 2, 'n'); for (let i = 0; i < 12; i++) px(154 + i * 2, 95 + (i % 3), 'y');   // spools and loose wire
  for (const p of smoke) px(p.x, p.y, p.life > 10 ? 'E' : 'e');
  for (const n of notes) { rect(n.x, n.y, 1, 4, 'w'); rect(n.x - 1, n.y + 3, 2, 2, 'w'); px(n.x + 1, n.y, 'w'); }

  // Boris, round and comfortable, behind the table
  const ox = 100;
  disc(ox, 104, 21, '#3d5a3a'); rect(ox - 3, 86, 6, 22, 'w'); rect(ox - 4, 86, 8, 3, 'r');                         // cardigan, shirt, bow tie
  disc(ox, 72, 10, 'f'); rect(ox - 11, 70, 2, 7, 'e'); rect(ox + 9, 70, 2, 7, 'e');                                // head, hair at the sides
  const gy = boris.glasses > 0 ? 67 : 68;
  rect(ox - 8, gy, 6, 5, 'k'); rect(ox + 2, gy, 6, 5, 'k'); rect(ox - 2, gy + 1, 4, 1, 'k');
  rect(ox - 7, gy + 1, 4, 3, 'S'); rect(ox + 3, gy + 1, 4, 3, 'S');
  if (boris.blink === 0) { px(ox - 5, gy + 2, 'k'); px(ox + 5, gy + 2, 'k'); }
  rect(ox - 6, 76, 12, 2, 'e'); rect(ox - 7, 77, 3, 2, 'e'); rect(ox + 4, 77, 3, 2, 'e');                          // moustache
  if (!bubble.hidden && (T >> 2) & 1) rect(ox - 1, 79, 3, 1, 'k');
  const reach = oldMan.reach > 0 ? 6 : 0;
  rect(ox + 16, 98, 7, 14 + reach, '#3d5a3a'); rect(ox + 17, 110 + reach, 5, 3, 'f');
  if (!bubble.hidden) { rect(ox - 24, 84, 6, 16, '#3d5a3a'); rect(ox - 23, 80, 4, 4, 'f'); rect(ox - 22, 75, 2, 5, 'f'); }   // a finger in the air while he speaks
  else if (boris.glasses > 0) { rect(ox - 20, 80, 6, 20, '#3d5a3a'); rect(ox - 14, 70, 4, 4, 'f'); rect(ox - 18, 74, 6, 6, '#3d5a3a'); }   // adjusting his glasses
  else { rect(ox - 23, 98, 7, 14, '#3d5a3a'); rect(ox - 22, 110, 5, 3, 'f'); }
  if (oldMan.thinking) for (let i = 0; i < 3; i++) if (((T >> 2) % 4) > i) rect(ox + 14 + i * 5, 58 - i * 2, 3, 3, 'w');

  // table, board, a glass of tea at the corner
  rect(33, 116, 140, 140, '#3a2212'); rect(30, 112, 140, 140, 'b'); rect(30, 112, 140, 2, 'B'); rect(30, 112, 2, 140, 'B');
  drawBoard();
  rect(155, 113, 6, 5, 'E'); rect(156, 114, 4, 3, 'o'); rect(161, 114, 2, 2, 'E');
  drawKid();

  // a pile of books with a sleeping cat, lower left
  rect(4, 284, 22, 5, 'n'); rect(6, 279, 20, 5, 'y'); rect(5, 274, 19, 5, 'r'); rect(7, 270, 16, 4, 't');
  disc(14, 264, 6, 'e'); disc(21, 262, 4, 'e'); px(19, 258, 'e'); px(23, 258, 'e'); rect(20, 262, 2, 1, 'k');
  rect(5, 266 - (((T >> 4) & 3) === 0 ? 2 : 0), 2, 4, 'e');                                                        // the tail twitches
  // the wind-up robot
  if (toy.on) {
    const x = Math.round(toy.x), step = (T >> 1) & 1;
    rect(x, 296, 8, 7, 'E'); rect(x + 1, 291, 6, 5, 'e'); px(x + 2, 293, 'r'); px(x + 5, 293, 'r'); rect(x + 3, 288, 1, 3, 'e'); px(x + 3, 287, 'y');
    rect(x + 1, 303, 2, 2 + step, 'k'); rect(x + 5, 303, 2, 3 - step, 'k'); rect(x - 2, 298, 2, 1, 'y');
  }

  // lamp over the table: shade, then a soft pool of light
  rect(100, 0, 1, 8, 'k'); rect(94, 8, 13, 2, 'y'); rect(91, 10, 19, 3, 'o'); rect(89, 13, 23, 1, 'y');
  g.globalAlpha = 0.09; disc(100, 182, 96, '#ffe9a0'); g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the closing number
// Arcade lettering, 5x7, for the few words an 80s game needs.
const FONT = {
  A: '.XXX.X...XX...XXXXXXX...XX...XX...X', C: '.XXX.X...XX....X....X....X...X.XXX.', D: 'XXXX.X...XX...XX...XX...XX...XXXXX.',
  E: 'XXXXXX....X....XXXX.X....X....XXXXX', G: '.XXX.X...XX....X.XXXX...XX...X.XXX.', H: 'X...XX...XX...XXXXXXX...XX...XX...X',
  I: 'XXXXX..X....X....X....X....X..XXXXX', L: 'X....X....X....X....X....X....XXXXX', M: 'X...XXX.XXX.X.XX.X.XX...XX...XX...X',
  N: 'X...XXX..XX.X.XX..XXX...XX...XX...X', O: '.XXX.X...XX...XX...XX...XX...X.XXX.', P: 'XXXX.X...XX...XXXXX.X....X....X....',
  R: 'XXXX.X...XX...XXXXX.X.X..X..X.X...X', S: '.XXXXX....X.....XXX.....X....XXXXX.', T: 'XXXXX..X....X....X....X....X....X..',
  U: 'X...XX...XX...XX...XX...XX...X.XXX.', V: 'X...XX...XX...XX...XX...X.X.X...X..', W: 'X...XX...XX...XX.X.XX.X.XXX.XXX...X',
  Y: 'X...XX...X.X.X...X....X....X....X..', '$': '..X...XXXXX.X...XXX...X.XXXXX...X..',
};
function text(str, y, scale, colour) {
  let x = Math.round((W - (str.length * 6 - 1) * scale) / 2);
  for (const ch of str) {
    const glyph = FONT[ch];
    if (glyph) for (let i = 0; i < 35; i++) if (glyph[i] === 'X') {
      rect(x + (i % 5) * scale + scale, y + Math.floor(i / 5) * scale + scale, scale, scale, 'k');
      rect(x + (i % 5) * scale, y + Math.floor(i / 5) * scale, scale, scale, colour);
    }
    x += 6 * scale;
  }
}
function burst(x, y, colours) {
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, v = 1 + Math.random() * 1.6; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: colours[i % colours.length], life: 16 + Math.random() * 8 }); }
}
// kind: 'win', 'lose' or 'draw', from the player's side of the table
function stepFinale() {
  const f = finale;
  f.t++;
  if (kind === 'study' && f.kind === 'win') {                       // capitalism triumphant: it rains coins
    if (f.t < 96 && f.t % 2 === 0) sparks.push({ x: 4 + Math.random() * (W - 8), y: -4, vx: 0, vy: 2.2 + Math.random() * 2, c: 'coin', life: 160 });
  } else if (kind === 'study' && f.kind === 'lose') {               // history marches on: banners, stars, the robot on parade
    if (f.t < 100 && f.t % 9 === 1) burst(24 + Math.random() * 152, 16 + Math.random() * 70, ['r', 'y', 'w']);
    if (f.t === 1) { toy.on = true; toy.x = -12; }
  } else if (kind === 'park' && f.kind === 'win') {                 // the old man is extracted
    if (f.t === 1) { saucer.on = true; saucer.x = 19; saucer.beam = 0; saucer.done = false; squirrel.state = 'away'; }
    if (saucer.beam > 0) oldMan.lift = (34 - saucer.beam) * 1.7;
    else if (saucer.done && oldMan.lift > 0) oldMan.gone = true;
  } else if (kind === 'park' && f.kind === 'lose') {                // mission accomplished: confetti, and the pigeons take off
    if (f.t < 100 && f.t % 2 === 0) sparks.push({ x: Math.random() * W, y: -3, vx: Math.random() - 0.5, vy: 1.2 + Math.random(), c: 'ryoGp'[f.t % 5], life: 200 });
    for (const p of pigeons) { p.y -= 2.2; p.x += p.dir * 1.2; }
  } else { oldMan.reach = 2; kid.reach = 2; }                        // a draw: hands meet over the board
  for (const p of sparks) {
    p.x += p.vx; p.y += p.vy; p.life--;
    if (p.c === 'coin' && p.y > 300 && p.vy > 0) { p.vy = -p.vy * 0.35; if (Math.abs(p.vy) < 0.5) { p.vy = 0; p.y = 301; } }
    else if (p.c === 'coin') p.vy += 0.25;
  }
  for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0 || sparks[i].y > H + 4) sparks.splice(i, 1);
}
function drawFinale() {
  const f = finale, t = f.t;
  if (kind === 'study' && f.kind === 'win') {
    rect(73, 11, 18, 22, '#e8dcc0');                                                            // the star gives way to a dollar
    for (let i = 0; i < 35; i++) if (FONT.$[i] === 'X') rect(77 + (i % 5) * 2, 15 + Math.floor(i / 5) * 2, 2, 2, 'g');
    const hy = Math.min(245, -20 + t * 9); rect(92, hy, 16, 10, 'k'); rect(88, hy + 10, 24, 2, 'k'); rect(92, hy + 7, 16, 1, 'y');   // a top hat for the winner
  } else if (kind === 'study' && f.kind === 'lose') {
    const drop = Math.min(92, t * 6);
    for (const x of [5, 169]) { rect(x, 0, 26, drop, 'r'); rect(x, drop, 26, 2, 'y'); if (drop > 40) for (const [dx, dy, w] of [[12, 22, 2], [11, 24, 4], [7, 27, 12], [9, 29, 8], [9, 31, 3], [14, 31, 3]]) rect(x + dx, dy, w, 2, 'y'); }
    const pump = ((T >> 1) & 1) * 3; rect(74, 76 - pump, 7, 22, '#3d5a3a'); rect(73, 70 - pump, 9, 7, 'f');   // Boris's fist in the air
  } else if (kind === 'park' && oldMan.gone) { rect(92, 104, 16, 5, '#4a4f58'); rect(89, 108, 22, 2, 'k'); }   // all that is left is the cap, on the edge of the table
  for (const p of sparks) { if (p.c === 'coin') { disc(p.x, p.y, 2, 'y'); px(p.x, p.y, 'o'); } else rect(p.x, p.y, 2, 2, p.c); }
  if (t > 18) {
    const [title, colour] = f.kind === 'draw' ? ['DRAW', 'w'] : f.kind === 'win' ? ['YOU WIN', 'y'] : kind === 'study' ? ['HISTORY WINS', '#ff5a4a'] : ['MISSION COMPLETE', '#ff5a4a'];
    g.globalAlpha = 0.74; rect(0, 150, W, 66, 'k'); g.globalAlpha = 1;
    text(title, title.length > 9 ? 162 : 157, title.length > 9 ? 2 : 3, colour);
    if (t > 40 && (t > 70 || (t >> 2) & 1)) text('GAME OVER', 186, 2, 'w');
    if (t > 70 && (t >> 3) & 1) text('TAP TO CONTINUE', 205, 1, 'E');
  }
}

function stepActors() { if (kind === 'study') stepStudy(); else stepPark(); if (finale) stepFinale(); }
function drawScene() { if (kind === 'study') drawStudy(); else drawPark(); if (finale) drawFinale(); }

// ---------------------------------------------------------------- loop, about 15 frames a second
let last = 0, running = false;
function loop(now) {
  if (!running) return;
  requestAnimationFrame(loop);
  if (now - last < 66) return;
  last = now; T++;
  stepGame(); stepActors(); drawScene();
}
// The season and the hour are drawn by lot for every game.
function randomScene() {
  season = kind === 'study' ? 0 : Math.floor(Math.random() * SEASONS.length);
  hour = kind === 'study' || Math.random() < 0.5 ? 0 : 1 + Math.floor(Math.random() * 2);
  drift.length = 0;
  applyLook();
  finale = null; sparks.length = 0; oldMan.lift = 0; oldMan.gone = false; saucer.on = false;
  pigeons.forEach((p, i) => { p.y = [300, 305, 298][i]; });
}

return {
  start() { if (!running) { running = true; requestAnimationFrame(loop); } },
  stop() { running = false; bubble.hidden = true; },
  newScene() { randomScene(); bubbleUntil = 0; bubble.hidden = true; },
  // placement: the piece part of a FEN. flipped: true when the player has Black (their side is always at the bottom).
  setPosition(placement, flipped) {
    flip = flipped;
    if (moving && moving.after === placement) return;       // the slide in progress already ends here
    moving = null; board = readPlacement(placement); sig = placement;
    if (finale) { finale = null; sparks.length = 0; }       // looking at another position ends the closing number
  },
  // slides one piece; `after` is the placement once the move is complete (captures, castling and promotion included)
  move(from, to, ch, after, byOldMan) {
    if (sig === after) return;
    delete board[from];
    moving = { ch, from, to, after, t: 0 };
    if (byOldMan) oldMan.reach = 10; else kid.reach = 10;
  },
  setThinking(on) { oldMan.thinking = on; },
  // plays the closing number for the result, seen from the player's side: 'win', 'lose' or 'draw'
  ending(result) { finale = { kind: result, t: 0 }; sparks.length = 0; },
  // a piece being dragged is hidden on the table and follows the finger as its own small picture
  lift(sq) { lifted = sq; },
  pieceImage(ch) {
    const c = document.createElement('canvas');
    c.width = c.height = SQ;
    const scene = g;
    g = c.getContext('2d');
    drawPiece(ch, 0, 0);
    g = scene;
    return c;
  },
  say,
  joke() { say(JOKES[Math.floor(Math.random() * JOKES.length)]); },
};
}
