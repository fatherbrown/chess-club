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
let board = {}, sig = '', flip = false, moving = null, lifted = null, plainPieces = false;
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

// What the three young members say. idle: now and then; the rest: when it happens in the game.
const ROOM_LINES = {
  park: { open: 'נשחק את המשחק הגדול?' },
  duck: {
    open: 'קוואק. מי שמריח ראשון, מתחיל.', check: 'I fart in your general direction!', takes: 'פרררט. סליחה, זה היה הכלי שלך.', loses: ['זה לא אני, זה הסוס.', 'זה לא אני, זו המלכה.'], smother: 'מט חנק! אמרתי לך: שקט אבל קטלני.', smothered: 'חנקת אותי! אין פה אוויר בכלל.', luft: 'כולנו צריכים לופט.',
    win: 'שקט אבל קטלני.', lose: 'ניצחת. עכשיו תפתח חלון.', draw: 'תיקו. שנינו מריחים אותו דבר.',
    idle: ['אני לא חושב, אני מתאפק.', 'התרנגולות אומרות שאתה בצרות.', 'בניתי טירה מקוביות. אתה לא מוזמן.', 'מי שהריח, הוא שהפריח.'],
  },
  reader: {
    open: 'מזל שהיום לא יום שבת.', check: 'שח. רגע, אני באמצע פרק.', takes: 'החתול אומר תודה.', loses: 'לא נורא, אדפיס חדש.', wait: 'תעיר אותי כשתזוז.',
    win: 'מט. אפשר לחזור לקרוא?', lose: 'קח צב. הדפסתי אותו בשבילך.', draw: 'תיקו. בספר זה נגמר יותר טוב.',
    idle: ['בגדים זה לחלשים.', 'כן, אני מכינה לך עוד צב.', 'החתול ישן על הצריח שלי. לא מזיזים חתול.', 'עוד פרק אחד ואני איתך.'],
  },
  shooter: {
    open: 'נשחק עד 21?', check: '将军! ג\'יאנג ג\'ון.', takes: 'חטיפה!', loses: 'עבירה! איפה השופט?',
    win: 'סל על הבאזר.', lose: 'מי שהפסיד מדליק את הגריל. אז אני.', draw: 'הארכה?',
    idle: ['אחרי המשחק, ברביקיו.', 'רגע, השיר הזה טוב.', 'קראת את החוברת החדשה?', 'הגנה! הגנה!'],
  },
  tiny: {
    open: 'רוצה סוכריה? זה יעלה לך צריח.', check: 'שח! ולא אני התחלתי.', takes: 'לא ראית כלום.', loses: 'הוא לקח לי! תעצרו אותו!',
    win: 'ניצחתי. עכשיו תן סוכריה.', lose: 'אח שלי הזיז את הכלים כשלא הסתכלת.', draw: 'חצי חצי. כמו שוקולד.',
    idle: ['זה לא אני אכלתי. זה אח שלי.', 'ורוד זה הצבע הכי טוב.', 'מי לקח את הסוכריה? תבדוק בכיס של אח שלי.', 'אני רק שומרת עליהן. בפה.'],
  },
  streamer: {
    open: 'מה קורה חברים! היום משחקים שחמט. תעשו לייק.', check: 'או מיי גאד! שח!', takes: 'וואו וואו וואו. זה נכנס לקליפ.', loses: "צ'אט, ראיתם את זה?!", wait: 'אני משחק איתך עכשיו באפליקציה.',
    win: "ג'י ג'י. אל תשכחו להירשם לערוץ.", lose: 'את זה אני מוריד בעריכה.', draw: 'תיקו? תוכן זה תוכן.',
    idle: ['אוי מיי גוד, זו הפתיחה הכי מפחידה אבר.', 'רגע, אני בלייב.', 'מישהו רוצה מנה חמה? ראיתי בסרטון.', 'אחרי זה כדורגל.', 'תעשו לייק אם גם אתם הייתם משחקים ככה.'],
  },
  artist: {
    open: 'רגע, אני מסיימת לצייר אותך.', check: 'שח. וגם קומפוזיציה יפה.', takes: 'אני אפסל ממנו משהו.', loses: 'לא נורא, הוא ממילא לא התאים לצבעים.',
    win: 'יצירת מופת.', lose: 'אמנות לא מודדים בנקודות.', draw: 'תיקו. סימטרי. אוהבת.',
    idle: ['כמה שווה צריח? אל תענה, זה חשבון.', 'שלוש ועוד חמש? אני מציירת, לא מחשבת.', 'אל תזוז, האור עליך מושלם.', 'תפרתי כיסוי ללוח. רוצה לראות?'],
  },
  persia: {
    open: 'שב, בבקשה. מעל הראש שלנו משחקים משחק אחר. כאן לפחות יש חוקים.', check: 'שח. המילה שלנו, דרך אגב.', takes: 'סליחה. על הלוח זה לא אישי.', loses: 'קח. הלוואי שכל האבדות היו מעץ.',
    win: 'שח מט! בפרסית זה אומר: המלך נתקע. רוצה תה?', lose: 'ניצחת, ואף אחד לא נפגע. ככה צריך.', draw: 'תיקו. אף אחד לא הפסיד. זה הכי טוב.',
    idle: ['גם אצלנו יורדים למקלטים.', 'כששני מלכים רבים, הרגלים משלמים.', 'קצת קשה להתרכז עם כל הרעש הזה ברקע.', 'התה מתקרר. המשחק לא בורח.', 'הרדיו אומר דבר אחד. הלוח אומר אמת.', 'הנכדה שלי משחקת טוב ממני.',
      'המלכה הייתה במקור וזיר. אצלנו לא הייתה אישה במערכת השלטון.', 'באירופה הפכו את המלכה לכלי החזק ביותר.', 'הרץ שלך היה אצלנו פיל. הוא קפץ שתי משבצות באלכסון, גם מעל כלים.', 'הצריח היה אצלנו מרכבת מלחמה. באירופה הפכו אותו למגדל של טירה.', 'הלוח שלנו היה בצבע אחד. המשבצות הכהות הן המצאה אירופית.', 'אצלנו לא הייתה הצרחה, והרגלי צעד תמיד צעד אחד.', 'במשחק הישן, מי שנשאר עם מלך לבדו הפסיד. פשוט יותר, לא?', 'הצלב על כתר המלך הוא גם המצאה אירופית.', 'הרץ אצלם הוא איש דת. מלבושים חדשים, אבל זה משחק שהוא גם שלנו.', 'זה לא פרש טורקי.', 'חנוך לוין כתב עלינו שיר.', 'זה הסיבוב השלישי שלהם, לא?', 'גם בוב דילן כתב עלינו משהו.', 'הם יורים גם בסוסים.'],
  },
};
const JOKES = ROOM_LINES[kind] && ROOM_LINES[kind].idle ? ROOM_LINES[kind].idle : kind === 'study' ? [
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
  'מחר אני יוצא לדוג עם ג\'ורג\' סמיילי.',
  'הייתי אחראי על ההיפנוט של בובי פישר. זה לא עבד.',
  'הייתי רק חייל.',
  'הוא התיישב בטעות על רץ מורעל.',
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
  // a stool, and legs: the player is a whole person
  rect(kx - 15, ky + 40, 3, 13, 'b'); rect(kx + 12, ky + 40, 3, 13, 'b'); rect(kx - 17, ky + 36, 34, 5, 'B');
  rect(kx - 12, ky + 41, 9, 10, 'n'); rect(kx + 3, ky + 41, 9, 10, 'n'); rect(kx - 13, ky + 51, 11, 4, 'k'); rect(kx + 2, ky + 51, 11, 4, 'k');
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
  if (plainPieces) return;                     // the regular pieces are shown over the board instead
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
  if (oldMan.lift > 0) { rect(ox - 11, oy + 43, 9, 15, 'n'); rect(ox + 2, oy + 43, 9, 15, 'n'); rect(ox - 12, oy + 58, 11, 4, 'k'); rect(ox + 1, oy + 58, 11, 4, 'k'); }   // his legs, once the beam lifts him clear of the table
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
  } else if (ROOM_DRAW[kind] && f.kind !== 'draw') {                 // the young members: fireworks either way
    if (f.t < 100 && f.t % 9 === 1) burst(24 + Math.random() * 152, 16 + Math.random() * 90, f.kind === 'win' ? ['y', 'w', 'G'] : ['r', 'p', 's']);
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
    const [title, colour] = f.kind === 'draw' ? ['DRAW', 'w'] : f.kind === 'win' ? ['YOU WIN', 'y'] : kind === 'study' ? ['HISTORY WINS', '#ff5a4a'] : ROOM_DRAW[kind] ? [{ duck: 'PHEW', reader: 'THE END', shooter: 'SWISH', tiny: 'YUM', streamer: 'GG', artist: 'ART WINS', persia: 'SHAH MAT' }[kind], '#ff5a4a'] : ['MISSION COMPLETE', '#ff5a4a'];
    g.globalAlpha = 0.74; rect(0, 150, W, 66, 'k'); g.globalAlpha = 1;
    text(title, title.length > 9 ? 162 : 157, title.length > 9 ? 2 : 3, colour);
    if (t > 40 && (t > 70 || (t >> 2) & 1)) text('GAME OVER', 186, 2, 'w');
    if (t > 70 && (t >> 3) & 1) text('TAP TO CONTINUE', 205, 1, 'E');
  }
}

// ---------------------------------------------------------------- the three young members: a world of cubes, a reader's room, a ball player's room
const room = { idle: 0, puff: 0, hens: [{ x: 8, y: 268, d: 1 }, { x: 150, y: 300, d: -1 }, { x: 182, y: 150, d: 1 }], duck: 40, turtle: -16, art: 0 };
// One of the kind's lines for what just happened (see ROOM_LINES); false if it has nothing to say.
function line(event) {
  const set = ROOM_LINES[kind] && ROOM_LINES[kind][event];
  if (!set) return false;
  say(Array.isArray(set) ? set[Math.floor(Math.random() * set.length)] : set);
  if (kind === 'duck' && event === 'check') room.puff = 45;
  return true;
}
function stepRoom() {
  if (boris.blink > 0) boris.blink--; else if (Math.random() < 0.02) boris.blink = 3;
  if (oldMan.reach > 0) oldMan.reach--;
  if (kid.reach > 0) kid.reach--;
  if (kid.scratch > 0) kid.scratch--; else if (Math.random() < 0.004) kid.scratch = 24;
  room.idle = oldMan.thinking || moving || finale ? 0 : room.idle + 1;     // how long the player has been thinking
  if (room.puff > 0) room.puff--;
  if (room.idle === 170) line('wait');
  if (GINGER) stepGinger();
  if (kind === 'duck') {
    for (const h of room.hens) { if (Math.random() < 0.02) h.d = -h.d; if ((T & 1) && Math.random() < 0.7) h.x += h.d * 0.8; }
    const lanes = [[2, 18], [126, 186], [174, 188]];
    room.hens.forEach((h, i) => { if (h.x < lanes[i][0]) { h.x = lanes[i][0]; h.d = 1; } if (h.x > lanes[i][1]) { h.x = lanes[i][1]; h.d = -1; } });
    room.duck += 0.25; if (room.duck > 70) room.duck = 2;
  }
  if (kind === 'reader') { room.turtle += 0.12; if (room.turtle > 84) room.turtle = -16; }
  if (kind === 'shooter') {
    if (T % 6 === 0) smoke.push({ x: 12 + (T % 3) * 5, y: 270, life: 22 });
    if (T % 300 > 150 && T % 14 === 0) notes.push({ x: 188, y: 262, life: 28 });
  }
  for (const p of smoke) { p.y -= 0.7; p.x += Math.sin((T + p.y) / 4) * 0.4; p.life--; }
  for (let i = smoke.length - 1; i >= 0; i--) if (smoke[i].life <= 0) smoke.splice(i, 1);
  for (const n of notes) { n.y -= 0.8; n.x += Math.sin((T + n.life) / 3) * 0.6; n.life--; }
  for (let i = notes.length - 1; i >= 0; i--) if (notes[i].life <= 0) notes.splice(i, 1);
  if (T % 280 === 200 && bubble.hidden && !finale) line('idle');
  if (!bubble.hidden && T > bubbleUntil) bubble.hidden = true;
}
const box = (x, y, w, h, c, edge = 'k') => { rect(x, y, w, h, edge); rect(x + 1, y + 1, w - 2, h - 2, c); };
// the opponent, seen from the front behind the table
function youth(o) {
  const ox = 100, talk = !bubble.hidden && (T >> 2) & 1;
  rect(ox - 15, 84, 30, 30, o.shirt); rect(ox - 15, 84, 30, 2, o.trim);
  rect(ox - 3, 79, 6, 6, 'f');
  disc(ox, 70, 9, 'f');
  o.hair(ox);
  if (o.asleep) { rect(ox - 5, 70, 3, 1, 'k'); rect(ox + 3, 70, 3, 1, 'k'); }
  else if (boris.blink === 0) { rect(ox - 5, 69, 2, 2, 'k'); rect(ox + 3, 69, 2, 2, 'k'); px(ox - 5, 69, 'w'); px(ox + 3, 69, 'w'); }
  else { rect(ox - 5, 70, 2, 1, 'k'); rect(ox + 3, 70, 2, 1, 'k'); }
  rect(ox - 2, 75, 4, talk ? 2 : 1, talk ? 'k' : 'r');
  if (o.badge) o.badge(ox);
  const reach = oldMan.reach > 0 ? 6 : 0;
  // an arm that is busy (holding a book, a sweet, a phone) is drawn by the room, not here: two hands, never more
  if (!o.rightUp) { rect(ox + 15, 88, 6, 22 + reach, o.shirt); rect(ox + 15, 110 + reach, 6, 3, 'f'); }
  if (!o.leftUp) { rect(ox - 21, 88, 6, 22, o.shirt); rect(ox - 21, 110, 6, 3, 'f'); }
  if (oldMan.thinking) for (let i = 0; i < 3; i++) if (((T >> 2) % 4) > i) rect(ox + 14 + i * 5, 56 - i * 2, 3, 3, 'w');
}
function tableAndPlayers() {
  rect(33, 116, 140, 140, '#3a2212'); rect(30, 112, 140, 140, 'b'); rect(30, 112, 140, 2, 'B'); rect(30, 112, 2, 140, 'B');
  drawBoard();
  drawKid();
}
function hen(x, y, d) {
  x = Math.round(x); const f = d < 0, step = (T >> 2) & 1;
  box(x, y, 11, 8, 'w'); box(f ? x - 5 : x + 8, y - 6, 8, 8, 'w');
  rect(f ? x - 8 : x + 16, y - 3, 3, 2, 'y'); rect(f ? x - 3 : x + 10, y - 8, 4, 2, 'r'); rect(f ? x - 3 : x + 12, y - 4, 2, 2, 'k');
  rect(x + 2, y + 8, 2, 2 + step, 'y'); rect(x + 7, y + 8, 2, 3 - step, 'y');
}
function drawDuckWorld() {
  rect(0, 0, W, 104, 's');
  box(166, 8, 18, 18, 'y', '#ffe9a8');
  for (const [x, y, w] of [[10, 12, 34], [96, 6, 26], [128, 26, 18]]) { const dx = ((T / 12) | 0) % 12; rect(x + dx, y, w, 8, 'w'); rect(x + dx + 6, y - 5, w - 14, 5, 'w'); }
  const cube = (x, y) => { rect(x, y, 16, 16, 'k'); rect(x + 1, y + 1, 14, 4, 'G'); rect(x + 1, y + 5, 14, 10, 'e'); rect(x + 4, y + 8, 2, 2, '#5a5f68'); rect(x + 10, y + 11, 2, 2, '#5a5f68'); };
  for (let i = 0; i < 13; i++) cube(i * 16 - 4, 88);
  cube(-4, 72); cube(12, 72); cube(-4, 56); cube(172, 72); cube(188, 72); cube(188, 56);
  box(142, 50, 10, 38, 'b'); box(128, 22, 38, 30, 'g'); rect(134, 28, 5, 5, 'G'); rect(150, 38, 5, 5, 'G'); rect(156, 26, 4, 4, 'G');   // a cube tree
  box(34, 60, 30, 28, 'B'); box(31, 52, 36, 10, 'r'); box(44, 72, 9, 16, 'b'); box(56, 64, 6, 6, 's');                                // a small hut
  rect(0, 104, W, H - 104, 'G');
  for (let i = 0; i < 46; i++) rect((i * 53) % W, 106 + (i * 37) % 212, 2, 2, 'g');
  youth({ shirt: 'g', trim: 't', hair: (ox) => { rect(ox - 9, 60, 18, 6, 'k'); rect(ox - 9, 64, 3, 5, 'k'); rect(ox + 6, 64, 3, 4, 'k'); rect(ox - 2, 58, 6, 2, 'k'); },
    badge: (ox) => { box(ox - 5, 92, 10, 10, 'B'); rect(ox - 3, 94, 6, 2, 'G'); } });
  if (room.puff > 0) for (const [dx, dy, w] of [[26, 92, 8], [34, 86, 7], [40, 94, 5], [30, 80, 5]]) { const up = (45 - room.puff) / 5; rect(100 + dx + up, dy - up, w, w - 1, '#c9e08a'); rect(101 + dx + up, dy + 1 - up, w - 2, w - 3, '#e2f0b5'); }
  tableAndPlayers();
  // pickaxe in the ground, a tower of cubes, loose cubes
  rect(186, 210, 2, 26, 'b'); rect(178, 207, 18, 4, 'e'); rect(176, 210, 3, 4, 'e'); rect(195, 210, 3, 4, 'e');
  [['r', 4, 240], ['n', 4, 230], ['y', 4, 220], ['o', 4, 210]].forEach(([c, x, y]) => box(x, y, 12, 11, c));
  [['p', 20, 296], ['o', 34, 304], ['r', 64, 300], ['y', 136, 262], ['n', 176, 250]].forEach(([c, x, y]) => box(x, y, 10, 10, c));
  rect(60, 286, 4, 4, '#f1ead9'); rect(128, 312, 4, 4, '#f1ead9'); rect(190, 176, 4, 4, '#f1ead9');                                  // eggs
  // the duck waddles along the bottom
  const dx = Math.round(room.duck), dy = 276 + ((T >> 2) & 1);
  box(dx, dy, 14, 10, 'w'); box(dx + 10, dy - 8, 9, 9, 'w'); rect(dx + 19, dy - 4, 5, 3, 'o'); rect(dx + 14, dy - 5, 2, 2, 'k'); rect(dx + 3, dy + 10, 2, 3, 'o'); rect(dx + 9, dy + 10, 2, 3, 'o');
  hen(room.hens[0].x, 256, room.hens[0].d); hen(room.hens[1].x, 300, room.hens[1].d); hen(room.hens[2].x, 150, room.hens[2].d);
}
function drawReaderRoom() {
  rect(0, 0, W, 104, '#e9d7b8');
  for (let x = 12; x < W; x += 24) rect(x, 0, 1, 96, '#dcc7a2');
  rect(0, 96, W, 8, 'b'); rect(0, 96, W, 1, 'B');
  rect(0, 104, W, H - 104, '#b98b5e');
  for (let y = 104; y < H; y += 12) { rect(0, y, W, 1, '#a87a4f'); for (let x = (y * 5) % 37; x < W; x += 37) rect(x, y, 1, 12, '#a87a4f'); }
  // an overfull bookcase
  rect(2, 6, 56, 92, 'b'); rect(2, 6, 56, 2, 'B');
  for (let shelf = 0; shelf < 4; shelf++) {
    const top = 10 + shelf * 22; rect(4, top, 52, 20, '#2e1a0e');
    for (let i = 0, x = 5; x < 53; i++) { const k = shelf * 13 + i, w = 3 + (k * 7) % 3, h = 11 + (k * 5) % 8; rect(x, top + 20 - h, w, h, BOOK_COLOURS[k % 10]); px(x + 1, top + 22 - h, 'w'); x += w + 1; }
  }
  rect(6, 2, 18, 4, 'n'); rect(10, -1, 16, 3, 'r'); rect(32, 3, 20, 3, 'g');
  // window, with a cat on the sill outside
  box(64, 8, 30, 28, 's'); rect(78, 8, 2, 28, 'k'); rect(64, 21, 30, 2, 'k');
  rect(67, 27, 9, 8, '#5a5f68'); rect(67, 24, 2, 3, '#5a5f68'); rect(74, 24, 2, 3, '#5a5f68'); rect(76, 31 - ((T >> 4) & 1) * 2, 2, 4, '#5a5f68');
  // shelves of prints and the printer at work
  rect(134, 14, 62, 2, 'b'); [['g', 136], ['o', 145], ['n', 154], ['p', 163], ['y', 172], ['r', 181], ['s', 189]].forEach(([c, x], i) => { rect(x, 8 - (i % 3) * 2, 6, 6 + (i % 3) * 2, c); px(x + 1, 9 - (i % 3) * 2, 'w'); });
  rect(134, 40, 62, 2, 'b'); rect(138, 33, 10, 7, 'g'); rect(140, 30, 6, 3, 'G'); rect(148, 35, 3, 3, 'G'); rect(156, 30, 7, 10, 'w'); rect(170, 34, 12, 6, 'p'); rect(173, 30, 6, 4, 'p'); rect(186, 32, 6, 8, 'o');
  box(142, 50, 48, 38, 'e'); rect(146, 54, 40, 28, '#1c2733'); rect(146, 59, 40, 1, 'E');
  const head = 150 + Math.round((Math.sin(T / 6) + 1) * 14), grown = 2 + ((T >> 5) % 6);
  rect(head, 60, 5, 5, 'o'); px(head + 2, 65, 'y'); rect(158, 80 - grown, 16, grown, 'G'); rect(162, 78 - grown, 8, 2, 'g'); rect(178, 84, 4, 2, T % 20 < 10 ? 'r' : '#5a1a14');
  const reading = room.idle > 150;
  youth({ shirt: '#b05cc9', trim: '#8a3fa3', asleep: false, leftUp: reading, rightUp: reading,
    hair: (ox) => { rect(ox - 10, 60, 20, 7, 'k'); rect(ox - 11, 64, 4, 13, 'k'); rect(ox + 7, 64, 4, 13, 'k'); rect(ox - 6, 66, 8, 1, 'k'); },
    badge: (ox) => { rect(ox - 4, 94, 2, 2, 'w'); rect(ox + 2, 94, 2, 2, 'w'); rect(ox - 2, 96, 4, 3, 'w'); } });
  if (reading) {                                                                                                   // the book comes up when the player takes too long
    box(82, 70, 19, 15, 'w'); box(100, 70, 19, 15, 'w'); rect(100, 70, 1, 15, 'r');
    for (let i = 0; i < 4; i++) { rect(85, 73 + i * 3, 13, 1, 'e'); rect(103, 73 + i * 3, 13, 1, 'e'); }
    rect(79, 84, 6, 9, '#b05cc9'); rect(116, 84, 6, 9, '#b05cc9'); rect(79, 80, 4, 4, 'f'); rect(118, 80, 4, 4, 'f');
  } else { box(120, 104, 14, 5, 'r'); rect(121, 105, 2, 3, 'w'); }                                                   // otherwise it waits on the table edge
  tableAndPlayers();
  // the floor: books, clothes, prints
  const bk = (x, y, c, open) => { if (open) { box(x, y, 11, 8, 'w'); box(x + 10, y, 11, 8, 'w'); rect(x + 2, y + 3, 6, 1, 'e'); rect(x + 12, y + 3, 6, 1, 'e'); } else { box(x, y, 14, 5, c); rect(x + 1, y + 1, 2, 3, 'w'); } };
  bk(3, 130, 'r'); bk(5, 125, 'n'); bk(2, 135, 'g'); bk(4, 170, '', true); bk(8, 205, 'y'); bk(176, 190, 'n'); bk(180, 185, 'o'); bk(174, 220, '', true);
  bk(6, 262, 'p'); bk(30, 306, 'r'); bk(34, 301, 's'); bk(130, 300, '', true); bk(160, 270, 'g'); bk(56, 268, 'o');
  rect(12, 282, 18, 7, 'p'); rect(9, 285, 5, 7, 'p'); rect(28, 285, 5, 6, 'p'); rect(17, 282, 6, 2, '#c45a86');                        // a shirt
  rect(142, 280, 13, 5, 'n'); rect(142, 285, 4, 12, 'n'); rect(151, 285, 4, 12, 'n');                                                // trousers
  rect(176, 300, 6, 7, 'w'); rect(184, 302, 6, 7, 'w'); rect(176, 300, 6, 1, 'r'); rect(184, 302, 6, 1, 'r');                        // socks
  [['g', 6, 240], ['o', 182, 160], ['y', 190, 250], ['s', 20, 150], ['r', 186, 130], ['p', 66, 306]].forEach(([c, x, y]) => { rect(x, y + 3, 7, 4, c); rect(x + 2, y, 3, 3, c); });
  const tx = Math.round(room.turtle), ty = 312;                                                                   // a printed turtle that somehow walks
  rect(tx, ty, 12, 5, 'g'); rect(tx + 2, ty - 2, 8, 2, 'G'); rect(tx + 12, ty + 1, 4, 3, 'G'); px(tx + 15, ty + 1, 'k'); rect(tx + 1 + ((T >> 3) & 1), ty + 5, 2, 2, 'G'); rect(tx + 8 - ((T >> 3) & 1), ty + 5, 2, 2, 'G');
}
function drawShooterRoom() {
  rect(0, 0, W, 104, '#33415c');
  for (let x = 6; x < W; x += 24) rect(x, 0, 1, 96, '#2c3951');
  rect(0, 96, W, 8, 'b'); rect(0, 96, W, 1, 'B');
  rect(0, 104, W, H - 104, '#8a6a4a');
  for (let y = 104; y < H; y += 12) { rect(0, y, W, 1, '#7a5c3f'); for (let x = (y * 5) % 37; x < W; x += 37) rect(x, y, 1, 12, '#7a5c3f'); }
  // a band on stage, lights flashing
  box(4, 6, 38, 52, '#1a1a2e', 'w'); rect(7, 40, 32, 15, '#3a1f5c');
  [[11, 'r'], [21, 'y'], [31, 's']].forEach(([x, c], i) => { const hop = ((T >> 2) + i) % 3 === 0 ? 1 : 0; rect(x, 24 - hop, 4, 4, 'f'); rect(x - 1, 28 - hop, 6, 12, c); rect(x + 4, 31 - hop, 6, 1, 'w'); });
  rect(20, 9, 6, 3, 'y'); rect(17, 12, 6, 3, 'y'); rect(20, 15, 6, 3, 'y'); rect(9, 46, 24, 1, 'w'); rect(12, 49, 18, 1, 'p');
  if ((T >> 3) & 1) { px(8, 9, 'w'); px(37, 12, 'w'); } else { px(10, 14, 'y'); px(35, 8, 'y'); }
  // a second poster, taped on crooked
  box(46, 14, 26, 36, 'o', 'w'); rect(52, 21, 14, 14, 'k'); rect(55, 24, 8, 8, 'o'); rect(58, 27, 2, 2, 'k'); rect(49, 40, 20, 1, 'k'); rect(52, 43, 14, 1, 'k'); rect(44, 12, 6, 3, '#ffe9a8'); rect(68, 12, 6, 3, '#ffe9a8');
  // the dunk
  box(130, 4, 32, 48, 'y', 'w'); rect(153, 10, 6, 1, 'r'); rect(150, 11, 2, 9, 'w'); rect(142, 14, 4, 4, 'k'); rect(141, 18, 7, 12, 'r'); rect(147, 13, 4, 3, 'k'); rect(150, 9, 4, 4, 'o'); rect(140, 30, 3, 9, 'k'); rect(146, 30, 3, 7, 'k'); rect(134, 43, 24, 1, 'k'); rect(137, 46, 18, 1, 'k');
  // pennant, and a hoop on the wall
  for (let i = 0; i < 5; i++) rect(166, 6 + i * 2, 30 - i * 6, 2, 'n'); rect(169, 8, 6, 2, 'w');
  box(168, 24, 28, 20, 'w'); box(176, 30, 12, 9, 'w', 'r'); rect(171, 45, 22, 3, 'o'); for (let i = 0; i < 9; i++) rect(173 + i * 2 + (i % 2), 48, 1, 10, 'w');
  for (const [x, c, l] of [[82, 'y', 14], [90, 'E', 10], [110, 'o', 12], [118, 'y', 9]]) { rect(x, 0, 1, l, c); disc(x, l + 3, 3, c); }     // medals
  youth({ shirt: 'n', trim: 'w', hair: (ox) => { rect(ox - 8, 60, 16, 5, 'k'); rect(ox - 9, 63, 2, 4, 'k'); rect(ox + 7, 63, 2, 4, 'k'); rect(ox + 2, 58, 5, 2, 'k'); },
    badge: (ox) => { rect(ox - 6, 92, 3, 10, 'w'); rect(ox, 92, 6, 2, 'w'); rect(ox + 4, 92, 2, 5, 'w'); rect(ox, 96, 6, 2, 'w'); rect(ox, 96, 2, 6, 'w'); rect(ox, 100, 6, 2, 'w'); rect(ox - 12, 84, 5, 4, 'e'); rect(ox + 7, 84, 5, 4, 'e'); rect(ox - 10, 83, 20, 1, 'E'); } });
  tableAndPlayers();
  // a ball that will not stay still
  const ball = (x, y) => { disc(x, y, 7, 'o'); rect(x, y - 7, 1, 15, 'k'); rect(x - 7, y, 15, 1, 'k'); px(x - 4, y - 4, '#f4a55a'); };
  ball(15, 180 - (T % 600 < 30 ? Math.round(Math.abs(Math.sin((T % 600) / 30 * Math.PI * 2)) * 8) : 0)); rect(9, 189, 12, 1, '#6a4f35');   // it rests; a small bounce now and then
  ball(186, 300);
  // sneakers, comics, a hoodie, the Chinese exercise book, cans
  rect(4, 300, 14, 5, 'w'); rect(4, 305, 16, 2, 'r'); rect(12, 297, 6, 3, 'w'); rect(24, 306, 14, 5, 'w'); rect(24, 311, 16, 2, 'r'); rect(32, 303, 6, 3, 'w');
  const comic = (x, y, a, b2) => { box(x, y, 16, 20, 'w'); rect(x + 1, y + 1, 7, 7, a); rect(x + 8, y + 1, 7, 7, b2); rect(x + 1, y + 9, 14, 10, 's'); rect(x + 4, y + 12, 3, 3, 'k'); rect(x + 9, y + 14, 4, 1, 'k'); };
  comic(176, 120, 'y', 'r'); comic(180, 146, 'p', 'G'); comic(134, 262, 'r', 'n'); comic(152, 284, 'y', 'G');
  rect(46, 270, 18, 9, 'r'); rect(43, 273, 5, 9, 'r'); rect(62, 273, 5, 9, 'r'); rect(51, 270, 8, 3, '#8e2a20');
  box(50, 296, 18, 14, 'w'); rect(54, 299, 10, 1, 'k'); rect(58, 299, 1, 8, 'k'); rect(54, 302, 10, 1, 'k'); rect(54, 306, 10, 1, 'k');
  rect(6, 216, 6, 10, 'G'); rect(6, 216, 6, 1, 'E'); rect(14, 222, 10, 6, 'E'); rect(184, 236, 6, 10, 'r'); rect(184, 236, 6, 1, 'E');
  // a table grill, and a speaker
  box(4, 276, 26, 7, 'e'); rect(6, 273, 22, 3, 'k'); rect(8, 271, 5, 2, 'r'); rect(15, 271, 5, 2, '#8a3b1c'); rect(22, 271, 4, 2, 'r'); rect(6, 283, 3, 6, 'E'); rect(25, 283, 3, 6, 'E');
  for (const p of smoke) px(p.x, p.y, p.life > 10 ? 'E' : 'e');
  box(178, 264, 18, 24, 'k', 'e'); disc(187, 271, 3, 'e'); disc(187, 281, 5, 'e'); px(187, 281, 'k');
  for (const n of notes) { rect(n.x, n.y, 1, 4, 'w'); rect(n.x - 1, n.y + 3, 2, 2, 'w'); px(n.x + 1, n.y, 'w'); }
}
// More clutter for the three rooms: drawn last, in the places the table and the players leave free.
function duckExtras() {
  for (let i = 0; i < 3; i++) { const x = (T / 3 + i * 70) % 230 - 15, y = 34 + i * 7 + ((T >> 3) & 1); px(x, y, 'k'); px(x + 1, y + 1, 'k'); px(x + 2, y, 'k'); }   // birds
  for (let i = 0; i < 13; i++) if (i !== 5 && i !== 6) { rect(i * 16 + 2, 84, 2, 3, 'ryp'[i % 3]); rect(i * 16 + 9, 85, 2, 2, 'ypw'[i % 3]); }                       // flowers on the wall of cubes
  for (let y = 112; y < 204; y += 12) rect(1, y, 3, 9, 'B'); rect(2, 114, 1, 88, 'b');                                                                                  // fence
  box(8, 118, 18, 13, 'B'); rect(8, 123, 18, 1, 'k'); rect(16, 122, 2, 3, 'y');                                                                                     // chest
  rect(14, 160, 2, 12, 'b'); box(6, 148, 18, 12, 'B'); rect(9, 152, 12, 1, 'k'); rect(9, 155, 8, 1, 'k');                                                           // sign
  for (const [x, y, c] of [[22, 138, 'r'], [8, 182, 'y'], [20, 196, 'p'], [178, 112, 'y'], [194, 134, 'r'], [176, 196, 'p'], [46, 262, 'r'], [90, 306, 'y'], [112, 300, 'p'], [196, 296, 'r'], [24, 312, 'y'], [124, 280, 'w']]) { rect(x, y, 3, 3, c); px(x + 1, y + 1, 'y'); rect(x + 1, y + 3, 1, 3, 't'); }
  rect(192, 120, 2, 9, 'b'); rect(191, 115 - ((T >> 2) & 1), 4, 5, (T >> 1) & 1 ? 'y' : 'o');                                                                       // torch
  box(176, 224, 15, 10, 'p'); box(187, 219, 9, 9, 'p'); rect(192, 223, 3, 2, '#c45a86'); rect(189, 221, 1, 1, 'k'); rect(178, 234, 2, 3, 'p'); rect(186, 234, 2, 3, 'p');   // a square pig
  rect(150, 270, 44, 22, 'n'); rect(152, 268, 40, 26, 'n'); rect(153, 270, 38, 22, 's'); rect(158, 274, 10, 1, 'S'); rect(174, 284, 12, 1, 'S');                       // pond
  for (let i = 0; i < 2; i++) { const x = 160 + i * 14 + Math.round(Math.sin(T / 9 + i) * 3), y = 278 + i * 5; box(x, y, 7, 5, 'y'); rect(x + 6, y + 1, 2, 2, 'o'); px(x + 4, y + 1, 'k'); }
  for (const [x, y, c] of [[70, 262, 'e'], [74, 252, 'B'], [138, 300, 'G'], [112, 262, 'b'], [2, 300, 's']]) box(x, y, 10, 10, c);
  for (const [x, y] of [[28, 290], [196, 202], [84, 314]]) { rect(x, y, 5, 3, 'r'); px(x + 1, y, 'w'); px(x + 3, y + 1, 'w'); rect(x + 2, y + 3, 1, 3, 'w'); }              // mushrooms
}
function readerExtras() {
  for (let x = 60; x < 134; x += 6) { px(x, 3 + ((x / 6) & 1), 'k'); rect(x, 4 + ((x / 6) & 1), 2, 2, ((T >> 3) + x) % 3 ? 'ryGps'[(x / 6) % 5] : 'w'); }              // fairy lights
  box(99, 9, 30, 22, 'p', 'w'); rect(108, 18, 12, 9, 'k'); rect(108, 15, 3, 3, 'k'); rect(117, 15, 3, 3, 'k'); px(111, 21, 'y'); px(116, 21, 'y'); rect(120, 22, 4, 2, 'k');   // a cat poster
  box(103, 35, 22, 16, 'w'); rect(104, 36, 20, 3, 'r'); for (let i = 0; i < 12; i++) px(106 + (i % 6) * 3, 42 + Math.floor(i / 6) * 4, 'e'); box(119, 40, 5, 5, 'w', 'r');   // calendar, Saturday circled
  for (const [y, c] of [[160, 'r'], [155, 's'], [150, 'y'], [145, 'g'], [140, 'p']]) { box(2, y, 16, 5, c); rect(3, y + 1, 2, 3, 'w'); }                               // a tower of books
  rect(6, 230, 12, 10, 'o'); rect(5, 228, 14, 3, '#b5611c'); rect(9, 214, 3, 14, 'g'); rect(4, 216, 6, 4, 'G'); rect(12, 212, 7, 5, 'G'); rect(10, 208, 4, 5, 'G');        // a plant
  for (const [x, y, c] of [[18, 190, 'r'], [10, 252, 'n'], [188, 206, 'y'], [192, 172, 'g']]) { disc(x, y, 5, c); disc(x, y, 2, '#2e1a0e'); rect(x + 4, y + 4, 4, 1, c); }   // filament spools
  for (let i = 0; i < 14; i++) px(178 + (i * 5) % 17, 236 + (i * 7) % 11, 'G'); rect(182, 240, 8, 1, 'G'); rect(180, 244, 6, 1, 'g');                               // a print gone wrong
  box(40, 282, 24, 13, 's'); rect(42, 284, 20, 1, 'S'); rect(47, 288, 10, 1, 'w');                                                                                  // pillow
  const tail = (T >> 3) & 1;
  rect(68, 284, 11, 10, 'k'); rect(70, 277, 8, 8, 'k'); rect(70, 275, 2, 2, 'k'); rect(76, 275, 2, 2, 'k'); px(72, 280, 'y'); px(75, 280, 'y'); rect(79, 290 - tail * 2, 5, 2, 'k');   // the other cat, awake
  box(180, 266, 17, 20, 'r'); rect(183, 274, 11, 8, '#8e2a20'); rect(186, 264, 5, 3, 'k');                                                                          // school bag
  for (const [x, y, c] of [[122, 264, 'y'], [128, 270, 'p'], [168, 310, 's'], [116, 312, 'o'], [196, 228, 'r'], [24, 226, 'n'], [26, 180, 'y']]) { rect(x, y + 3, 6, 4, c); rect(x + 1, y, 4, 3, c); px(x + 2, y + 1, 'k'); }
  rect(24, 246, 7, 6, 'w'); rect(31, 247, 2, 3, 'w'); rect(25, 247, 5, 1, 'b');                                                                                     // a mug of cocoa
  for (const [x, y] of [[92, 300], [150, 258], [60, 314], [194, 292]]) rect(x, y, 4, 3, 'w');                                                                       // scraps of paper
}
function shooterExtras() {
  box(84, 22, 32, 16, 'k', 'e');                                                                                                                                     // scoreboard
  const digit = (x, rows) => rows.forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === 'X') rect(x + i * 2, 25 + j * 2, 2, 2, 'r'); });
  digit(87, ['XX.', '..X', '.X.', 'X..', 'XXX']); digit(94, ['.X.', 'XX.', '.X.', '.X.', 'XXX']); digit(104, ['.X.', 'XX.', '.X.', '.X.', 'XXX']); digit(110, ['XXX', 'X.X', 'XXX', '..X', 'XXX']);
  if ((T >> 3) & 1) { px(101, 28, 'y'); px(101, 32, 'y'); }
  rect(4, 86, 68, 2, 'b'); rect(6, 88, 2, 5, 'b'); rect(68, 88, 2, 5, 'b');                                                                                          // a shelf of trophies
  for (const [x, h] of [[9, 14], [22, 10], [34, 17]]) { rect(x + 2, 84 - 3, 6, 3, 'y'); rect(x + 4, 84 - h + 4, 2, h - 6, 'y'); rect(x, 84 - h, 10, 5, 'y'); rect(x - 1, 84 - h + 1, 1, 3, 'y'); rect(x + 10, 84 - h + 1, 1, 3, 'y'); }
  disc(56, 79, 6, 'o'); rect(56, 73, 1, 13, 'k'); rect(50, 79, 13, 1, 'k'); rect(44, 62, 14, 8, 'w'); rect(46, 64, 10, 1, 'n'); rect(46, 67, 6, 1, 'r');
  rect(130, 84, 66, 2, 'b');
  for (let i = 0, x = 132; x < 172; i++) { const w = 3 + (i % 2), h = 14 + (i * 5) % 6; rect(x, 84 - h, w, h, 'rysGpow'[i % 7]); px(x + 1, 86 - h, 'k'); x += w + 1; }   // comics, upright
  rect(176, 66, 7, 18, 'e'); rect(177, 68, 5, 12, 'p'); rect(178, 70 + ((T >> 2) % 6), 3, 3, 'r'); rect(186, 74, 9, 10, 'k'); rect(187, 76, 7, 5, 'r');               // lava lamp, alarm clock
  for (let x = 126; x < 200; x += 7) rect(x, 58 + ((x / 7) & 1) * 2, 2, 2, ((T >> 2) + x) % 4 ? 'yrs'[(x / 7) % 3] : 'w');
  rect(6, 124, 16, 2, 'e'); rect(4, 120, 4, 10, 'k'); rect(20, 120, 4, 10, 'k');                                                                                   // dumbbell
  box(2, 196, 26, 15, 'B'); rect(4, 198, 22, 11, '#d9b38c'); disc(15, 203, 4, 'r'); px(13, 202, 'y'); px(16, 204, 'y'); px(15, 201, 'G');                              // pizza box
  rect(4, 240, 22, 4, 'r'); rect(2, 241, 2, 2, 'r'); rect(26, 241, 2, 2, 'r'); disc(8, 246, 2, 'w'); disc(22, 246, 2, 'w');                                            // skateboard
  box(176, 176, 22, 13, 'n'); rect(178, 180, 18, 1, 'w'); rect(182, 172, 10, 4, 'k');                                                                               // gym bag
  rect(178, 202, 16, 14, 'y'); rect(175, 204, 4, 7, 'y'); rect(193, 204, 4, 7, 'y'); rect(183, 206, 2, 7, 'n'); rect(187, 206, 4, 2, 'n'); rect(189, 208, 2, 5, 'n');     // a game shirt on the floor
  rect(192, 252, 5, 11, 's'); rect(193, 249, 3, 3, 'w');                                                                                                           // water bottle
  disc(40, 292, 5, 'w'); disc(40, 292, 3, '#8a3b1c'); rect(34, 284, 12, 1, 'B'); rect(35, 286, 12, 1, 'B');                                                           // a bowl and chopsticks
  box(124, 306, 16, 9, 'e'); px(127, 310, 'k'); rect(134, 309, 2, 2, 'r'); rect(137, 311, 2, 2, 'G');                                                               // game pad
  for (const [x, y] of [[72, 300], [76, 312], [128, 296], [170, 312], [26, 262]]) { rect(x, y, 4, 4, 'w'); px(x + 1, y + 1, 'E'); }                                    // paper balls
  for (let i = 0; i < 18; i++) px(176 - i, 288 + Math.round(Math.sin(i / 2) * 2), 'k');                                                                            // speaker cable
  rect(70, 262, 6, 7, 'w'); rect(78, 264, 6, 7, 'w'); rect(70, 262, 6, 1, 'n'); rect(78, 264, 6, 1, 'n');                                                             // socks
}
// ---------------------------------------------------------------- three more young members: a candy room, a streamer's den, a studio
function drawCandyRoom() {
  rect(0, 0, W, 104, '#f7c6d9'); for (let x = 0; x < W; x += 16) rect(x, 0, 8, 96, '#f4b3cc');
  rect(0, 96, W, 8, 'w'); rect(0, 96, W, 1, '#e79bb8');
  for (let y = 104; y < H; y += 12) for (let x = 0; x < W; x += 12) rect(x, y, 12, 12, ((x + y) / 12) & 1 ? '#efe0f6' : '#e3cdee');
  for (let x = 3; x < W; x += 14) { const c = ['r', 'y', 's', 'g', 'p'][(x / 14 | 0) % 5]; rect(x, 2, 9, 2, c); rect(x + 1, 4, 7, 2, c); rect(x + 3, 6, 3, 2, c); }   // bunting
  rect(4, 44, 66, 2, 'w'); rect(4, 46, 66, 1, '#e79bb8');                                                                                  // a shelf of sweet jars
  [['r', 6], ['y', 22], ['g', 38], ['p', 54]].forEach(([c, x], j) => { box(x, 24, 13, 20, '#eaf6ff', 'w'); rect(x + 2, 21, 9, 3, c); for (let i = 0; i < 9; i++) rect(x + 2 + (i % 3) * 3, 30 + ((i / 3) | 0) * 4 + ((i + j) & 1), 2, 2, i % 2 ? c : 'w'); });
  rect(4, 84, 66, 2, 'w'); box(8, 68, 16, 16, '#ffd1e3', 'w'); rect(12, 72, 8, 8, 'r'); rect(14, 66, 4, 3, 'r'); box(30, 72, 12, 12, 'y', 'w'); rect(48, 74, 18, 10, '#8a5a2b'); rect(48, 74, 18, 3, '#5a3a1a'); rect(51, 79, 3, 3, 'w');   // a present, a cake
  box(128, 8, 30, 34, 'w', '#e79bb8'); rect(140, 14, 6, 6, 'k'); rect(142, 20, 2, 10, 'k'); rect(137, 23, 12, 1, 'k'); rect(140, 30, 1, 6, 'k'); rect(145, 30, 1, 6, 'k'); rect(149, 21, 4, 4, 'r');   // a crayon drawing: HIM, with the sweet
  rect(131, 12, 6, 1, 'r'); rect(135, 11, 1, 3, 'r'); rect(136, 12, 2, 1, 'r'); rect(132, 37, 22, 1, 'r'); rect(134, 39, 18, 1, 'r');
  rect(176, 60, 12, 36, 'r'); rect(172, 92, 20, 4, '#8e2a20'); disc(182, 44, 17, '#eaf6ff'); disc(182, 44, 15, '#f4fbff');                    // gumball machine
  for (let i = 0; i < 16; i++) disc(172 + (i * 7) % 21, 36 + (i * 5) % 18, 2, ['r', 'y', 'g', 'p', 's', 'o'][i % 6]); rect(179, 72, 6, 5, 'k'); rect(180, 82, 4, 3, 'y');
  youth({ shirt: '#f06fa8', trim: 'w', rightUp: true,
    hair: (ox) => { rect(ox - 9, 60, 18, 6, '#c9a24b'); rect(ox - 10, 63, 3, 6, '#c9a24b'); rect(ox + 7, 63, 3, 6, '#c9a24b'); rect(ox - 15, 64, 5, 9, '#c9a24b'); rect(ox + 10, 64, 5, 9, '#c9a24b'); rect(ox - 11, 64, 2, 2, 'r'); rect(ox + 9, 64, 2, 2, 'r'); },
    badge: (ox) => { rect(ox - 4, 93, 3, 3, 'w'); rect(ox + 1, 93, 3, 3, 'w'); rect(ox - 4, 95, 8, 3, 'w'); rect(ox - 2, 98, 4, 2, 'w'); rect(ox - 1, 100, 2, 1, 'w'); } });
  const lick = (T >> 3) & 1;                                                                                                               // always a sweet on the go
  rect(108, 78 - lick, 1, 12, 'w'); disc(108, 75 - lick, 4, ['r', 'g', 'y', 'p'][(T >> 7) % 4]); px(107, 74 - lick, 'w'); px(109, 76 - lick, 'w'); rect(105, 88, 5, 4, 'f'); rect(115, 88, 6, 8, '#f06fa8'); rect(109, 91, 8, 4, '#f06fa8');
  tableAndPlayers();
}
function candyExtras() {
  const wrap = (x, y, c) => { rect(x + 2, y, 5, 4, c); rect(x, y, 2, 1, c); rect(x, y + 3, 2, 1, c); rect(x + 7, y, 2, 1, c); rect(x + 7, y + 3, 2, 1, c); px(x + 4, y + 1, 'w'); };
  [[4, 116, 'r'], [16, 128, 'y'], [6, 150, 'g'], [20, 170, 'p'], [3, 192, 's'], [14, 214, 'o'], [178, 114, 'p'], [188, 136, 'r'], [176, 160, 'y'], [190, 186, 'g'], [180, 210, 's'], [186, 240, 'r'],
    [8, 262, 'y'], [30, 274, 'r'], [58, 262, 'g'], [70, 300, 'p'], [130, 266, 's'], [150, 300, 'r'], [170, 276, 'y'], [190, 262, 'g'], [46, 310, 's'], [126, 312, 'o']].forEach((w) => wrap(...w));
  disc(14, 240, 8, '#b98b5e'); disc(9, 232, 3, '#b98b5e'); disc(19, 232, 3, '#b98b5e'); px(11, 239, 'k'); px(16, 239, 'k'); rect(12, 242, 4, 2, '#e9d7b8'); rect(8, 247, 12, 8, '#b98b5e'); rect(11, 249, 6, 4, 'r');   // teddy, holding the evidence
  box(24, 284, 26, 14, 'w', '#e79bb8'); rect(28, 280, 3, 5, 'r'); rect(33, 281, 3, 4, 'y'); rect(38, 280, 3, 5, 'g'); rect(43, 281, 3, 4, 's'); rect(22, 296, 30, 3, '#f06fa8');   // a pillow that hides a stash
  for (const [x, c] of [[134, 'r'], [138, 'y'], [142, 'g'], [146, 's'], [150, 'p']]) { rect(x, 284, 3, 10, c); px(x + 1, 283, 'k'); }                 // crayons
  box(160, 284, 20, 14, 'w'); rect(163, 288, 6, 6, 'y'); rect(171, 287, 6, 1, 'r'); rect(171, 290, 4, 1, 'g');
  disc(188, 300, 6, 'k'); disc(188, 300, 4, '#eaf6ff'); rect(192, 304, 6, 2, 'k');                                                                  // magnifying glass
  rect(178, 226, 3, 8, 'w'); disc(179, 222, 5, 'p'); px(178, 221, 'w'); rect(8, 176, 3, 8, 'w'); disc(9, 172, 5, 'y'); px(8, 171, 'w');                 // lollipops
  box(60, 280, 14, 12, 'p', 'w'); rect(62, 276, 10, 4, 'w'); rect(66, 274, 2, 2, 'r');                                                             // cupcake
  for (let i = 0; i < 7; i++) rect(84 + i * 6, 304 + (i & 1) * 2, 3, 2, ['r', 'y', 'g', 'p', 's', 'o', 'w'][i]);                                      // a trail of sweets
}
function drawStreamRoom() {
  rect(0, 0, W, 104, '#1b1630'); for (let x = 10; x < W; x += 20) rect(x, 0, 1, 96, '#231d3d');
  for (let i = 0; i < 25; i++) rect(i * 8, 0, 8, 3, ['r', 'p', 's', 'g', 'y'][((T >> 3) + i) % 5]);                                                  // a strip of lights
  rect(0, 96, W, 8, 'k');
  rect(0, 104, W, H - 104, '#2a2440'); for (let y = 104; y < H; y += 16) rect(0, y, W, 1, '#342c50');
  disc(30, 40, 16, 'w'); disc(30, 40, 12, '#1b1630'); rect(29, 56, 2, 40, 'e'); rect(22, 94, 16, 2, 'e'); box(26, 32, 8, 15, '#243b6b', 'k'); px(32, 34, (T >> 3) & 1 ? 'r' : 'k');   // ring light and phone
  box(52, 10, 22, 30, 'G', 'w'); rect(60, 15, 4, 4, 'k'); rect(59, 19, 6, 9, 'w'); rect(56, 28, 3, 7, 'k'); rect(63, 26, 7, 3, 'k'); disc(70, 31, 3, 'w'); px(70, 31, 'k');           // the football poster
  rect(50, 60, 26, 2, 'e'); rect(53, 48, 6, 12, 'y'); rect(51, 46, 10, 3, 'y'); disc(68, 54, 5, 'w'); px(68, 54, 'k'); px(65, 52, 'k'); px(71, 56, 'k');                           // a cup, a ball
  box(128, 12, 68, 46, '#0c1222', 'e'); rect(158, 58, 8, 6, 'e'); rect(148, 64, 28, 2, 'e');                                                       // the monitor: the stream of this very game
  for (let r = 0; r < 5; r++) for (let f = 0; f < 5; f++) rect(132 + f * 6, 16 + r * 6, 6, 6, (f + r) % 2 ? '#a9743a' : '#d6cfb8');
  rect(166, 16, 14, 5, (T >> 3) & 1 ? 'r' : '#6a1a14'); rect(168, 18, 2, 1, 'w'); rect(172, 18, 2, 1, 'w'); rect(176, 18, 2, 1, 'w');
  for (let i = 0; i < 6; i++) { const y = 26 + ((i * 6 - (T >> 2)) % 30 + 30) % 30; rect(166, y, 3, 2, ['s', 'g', 'y', 'p', 'r', 'o'][i]); rect(170, y, 8 + (i * 5) % 14, 2, 'E'); }
  for (let i = 0; i < 3; i++) { const t = (T + i * 37) % 110; if (t < 40) { const x = 138 + i * 10, y = 52 - t; rect(x, y, 2, 2, 'r'); rect(x + 3, y, 2, 2, 'r'); rect(x, y + 1, 5, 2, 'r'); rect(x + 1, y + 3, 3, 1, 'r'); px(x + 2, y + 4, 'r'); } }   // hearts
  rect(82, 56, 36, 56, 'r'); rect(82, 56, 4, 56, 'k'); rect(114, 56, 4, 56, 'k'); rect(94, 52, 12, 6, 'r');                                           // the big chair
  youth({ shirt: 'g', trim: 'w', leftUp: room.idle > 150, rightUp: room.idle > 150,
    hair: (ox) => { rect(ox - 8, 60, 16, 5, 'k'); rect(ox - 9, 63, 2, 4, 'k'); rect(ox + 7, 63, 2, 4, 'k'); rect(ox - 10, 58, 20, 2, 'e'); rect(ox - 12, 60, 3, 10, 'e'); rect(ox + 9, 60, 3, 10, 'e'); rect(ox + 9, 70, 1, 6, 'e'); rect(ox + 5, 76, 5, 2, 'e'); },
    badge: (ox) => { rect(ox - 5, 94, 3, 6, 'w'); rect(ox - 2, 96, 3, 2, 'w'); rect(ox + 1, 94, 3, 6, 'w'); } });
  if (room.idle > 150) { box(92, 64, 16, 24, (T >> 2) & 1 ? '#9fd3f2' : '#c7e6fb', 'k'); rect(96, 70, 8, 6, 'r'); rect(95, 80, 10, 1, 'w'); rect(80, 86, 9, 6, 'g'); rect(111, 86, 9, 6, 'g'); rect(88, 82, 5, 5, 'f'); rect(107, 82, 5, 5, 'f'); }   // the player is slow: out comes the phone
  tableAndPlayers();
}
function streamExtras() {
  const cup = (x, y) => { rect(x, y, 10, 3, 'w'); rect(x + 1, y + 3, 8, 8, 'r'); rect(x + 1, y + 5, 8, 2, 'y'); const s = (T >> 3) % 4; px(x + 3, y - 2 - s, 'E'); px(x + 6, y - 4 - s, 'E'); };
  cup(6, 118); cup(16, 236); cup(182, 116); cup(150, 300); rect(4, 132, 12, 2, 'B'); rect(5, 135, 12, 2, 'B');
  disc(14, 160, 8, 'w'); px(14, 160, 'k'); rect(12, 158, 5, 5, 'k'); px(9, 155, 'k'); px(19, 156, 'k'); px(10, 165, 'k'); px(19, 165, 'k');               // football
  box(2, 184, 24, 10, 'e'); for (let i = 0; i < 10; i++) rect(4 + (i % 5) * 4, 186 + ((i / 5) | 0) * 4, 3, 3, ((T >> 3) + i) % 7 === 0 ? 'g' : 'k');            // keyboard, glowing
  rect(6, 208, 5, 11, 'g'); rect(6, 208, 5, 1, 'E'); rect(14, 210, 5, 11, 's'); rect(14, 210, 5, 1, 'E'); rect(20, 216, 9, 5, 'E');                     // cans
  box(176, 140, 20, 26, 'k', 'e'); rect(179, 143, 14, 14, '#243b6b'); disc(186, 162, 2, 'e'); for (let i = 0; i < 16; i++) px(186 + Math.round(Math.sin(i / 2) * 3), 166 + i, 'k');   // tablet on charge
  rect(178, 196, 18, 12, 'G'); rect(175, 198, 4, 6, 'G'); rect(195, 198, 4, 6, 'G'); rect(184, 198, 2, 8, 'w'); rect(188, 198, 4, 2, 'w'); rect(188, 201, 4, 2, 'w'); rect(190, 203, 2, 3, 'w'); rect(188, 205, 4, 1, 'w');   // football shirt
  box(178, 226, 18, 11, 'e'); px(182, 231, 'k'); rect(189, 229, 2, 2, 'r'); rect(192, 232, 2, 2, 's');
  rect(4, 262, 16, 24, 'e'); rect(6, 264, 12, 14, 'k'); for (let i = 0; i < 5; i++) rect(7, 276 - i * 3, 2 + ((T >> 2) + i * 3) % 9, 2, i > 2 ? 'r' : 'g');   // a little mixer
  box(26, 296, 22, 14, 'B'); rect(28, 298, 18, 10, '#d9b38c'); disc(37, 303, 4, 'y');
  rect(56, 264, 14, 5, 'w'); rect(56, 269, 16, 2, 'g'); rect(64, 261, 6, 3, 'w'); rect(130, 262, 14, 5, 'w'); rect(130, 267, 16, 2, 'g');               // football boots
  for (const [x, y] of [[60, 304], [76, 288], [128, 284], [168, 268], [192, 290], [140, 312]]) { rect(x, y, 4, 4, 'w'); px(x + 1, y + 1, 'E'); }
  rect(170, 296, 24, 16, 'k'); rect(172, 298, 20, 12, '#243b6b'); rect(176, 302, 5, 5, 'r'); rect(184, 303, 6, 1, 'w'); rect(184, 306, 4, 1, 'w');        // a second screen on the floor
}
function drawStudio() {
  rect(0, 0, W, 104, '#f3ead6'); rect(0, 96, W, 8, '#c9b28a');
  rect(0, 104, W, H - 104, '#d8b98a'); for (let y = 104; y < H; y += 12) { rect(0, y, W, 1, '#c4a373'); for (let x = (y * 7) % 41; x < W; x += 41) rect(x, y, 1, 12, '#c4a373'); }
  for (let i = 0; i < 26; i++) { const c = ['r', 's', 'y', 'g', 'p', 'o', 'w'][i % 7]; rect((i * 47) % 196, 108 + (i * 61) % 206, 3 + i % 3, 2 + i % 2, c); }     // splashes of paint
  if (room.art === 2) {                                                                                                                       // a ceiling with two hands that nearly touch
    rect(0, 0, W, 26, '#9fb7c9'); rect(0, 26, W, 2, '#c9a24b'); rect(20, 4, 40, 6, '#e8eef2'); rect(140, 14, 36, 6, '#e8eef2');
    rect(30, 12, 58, 6, 'f'); rect(88, 12, 8, 2, 'f'); rect(88, 15, 5, 2, 'f'); rect(24, 8, 12, 14, '#b05cc9');
    rect(108, 13, 62, 6, 'f'); rect(100, 13, 8, 2, 'f'); rect(103, 16, 5, 2, 'f'); rect(164, 6, 16, 18, '#e8eef2'); rect(170, 4, 8, 6, 'f');
  }
  if (room.art === 0) {                                                                                                                       // a famous smile, in a gold frame
    box(132, 30, 40, 54, '#5b6b4a', 'y'); rect(134, 32, 36, 2, '#c9a24b'); rect(136, 36, 32, 18, '#8fa58a'); rect(136, 50, 14, 6, '#6f8a6a');
    rect(144, 40, 16, 22, '#2a1a10'); rect(147, 42, 10, 12, 'f'); px(150, 46, 'k'); px(154, 46, 'k'); rect(150, 50, 4, 1, '#8e2a20'); px(154, 49, '#8e2a20');
    rect(140, 60, 24, 22, '#2a2418'); rect(146, 72, 12, 4, 'f');
  } else if (room.art === 1) {                                                                                                                // a marble hero on a plinth
    rect(138, 82, 30, 14, '#b8b0a0'); rect(141, 78, 24, 4, '#d8d0c0');
    rect(147, 56, 5, 22, '#efeadd'); rect(155, 56, 5, 22, '#efeadd'); rect(146, 38, 15, 20, '#efeadd'); rect(143, 38, 3, 14, '#efeadd'); rect(161, 34, 3, 10, '#efeadd'); rect(159, 32, 4, 3, '#efeadd');
    rect(149, 28, 9, 9, '#efeadd'); rect(148, 26, 11, 4, '#d8d0c0'); px(151, 32, '#b8b0a0'); px(155, 32, '#b8b0a0'); rect(148, 56, 12, 3, '#d8d0c0');
  } else { box(140, 34, 26, 48, '#efe6d2', 'w'); rect(146, 30, 14, 5, '#8a5a2b'); rect(152, 82, 2, 14, '#5a3a1a'); rect(146, 94, 14, 2, '#5a3a1a'); rect(142, 44, 22, 2, 'r'); rect(144, 60, 18, 1, 'k'); for (let i = 0; i < 5; i++) px(148 + i * 2, 50 + (i & 1), 'k'); }   // a dress form
  rect(8, 96, 2, -70, 'b'); rect(40, 96, 2, -70, 'b'); rect(24, 96, 2, -30, 'b'); box(6, 30, 38, 44, 'w', '#8a5a2b');                                   // the easel: a turtle, for her uncle
  rect(14, 52, 20, 10, 'G'); rect(18, 46, 12, 6, 'g'); rect(34, 54, 6, 5, 'g'); px(38, 55, 'k'); rect(16, 62, 4, 4, 'g'); rect(28, 62, 4, 4, 'g'); rect(8, 32, 34, 8, 's'); disc(36, 36, 3, 'y');
  rect(52, 40, 22, 2, 'b'); for (let i = 0; i < 6; i++) { rect(53 + i * 3 + (i > 2 ? 2 : 0), 30, 3, 10, ['r', 'y', 's', 'g', 'p', 'w'][i]); }          // paints
  rect(52, 74, 22, 2, 'b'); rect(55, 62, 8, 12, 's'); for (let i = 0; i < 4; i++) rect(56 + i * 2, 54 - (i & 1) * 3, 1, 9, 'B'); disc(68, 68, 5, '#b8b0a0'); rect(66, 60, 4, 4, '#b8b0a0');   // brushes in a jar, a clay head
  box(176, 30, 20, 20, 'w', 'k'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; disc(186 + Math.cos(a) * 5, 40 + Math.sin(a) * 5, 2, ['r', 'o', 'y', 'g', 's', 'p'][i]); }   // colour wheel
  youth({ shirt: 'w', trim: 'G',
    hair: (ox) => { rect(ox - 10, 60, 20, 7, '#a9713d'); rect(ox - 12, 64, 5, 36, '#a9713d'); rect(ox + 7, 64, 5, 36, '#a9713d'); rect(ox - 6, 66, 9, 1, '#a9713d'); rect(ox - 9, 56, 18, 5, 'r'); rect(ox + 6, 54, 5, 3, 'r'); },
    badge: (ox) => { rect(ox - 10, 90, 20, 24, 'G'); rect(ox - 6, 94, 3, 3, 'r'); rect(ox + 2, 100, 3, 3, 'y'); rect(ox - 2, 106, 3, 3, 's'); } });
  rect(120, 80 + ((T >> 4) & 1), 2, 14, 'B'); rect(120, 76 + ((T >> 4) & 1), 2, 4, 'r');                                                           // a brush in hand
  tableAndPlayers();
}
function studioExtras() {
  disc(14, 126, 10, '#d9b38c'); disc(10, 122, 2, 'r'); disc(16, 120, 2, 'y'); disc(20, 125, 2, 's'); disc(18, 131, 2, 'g'); disc(11, 130, 3, '#d8b98a');   // palette
  for (const [x, y, c] of [[4, 146, 'r'], [12, 152, 's'], [20, 146, 'y'], [178, 118, 'g'], [188, 124, 'p'], [8, 300, 'o'], [66, 310, 's']]) { rect(x, y, 4, 9, 'E'); rect(x, y + 3, 4, 6, c); rect(x + 1, y - 2, 2, 2, 'k'); }   // tubes
  box(2, 170, 24, 16, 'w', 'e'); rect(6, 166, 14, 5, 'e'); rect(20, 174, 2, 8, 'e'); rect(21, 181 + ((T >> 1) & 1), 1, 3, 'E'); rect(4, 186, 22, 4, 'p'); rect(4, 190, 18, 3, 'p');   // sewing machine at work
  for (const [x, y, c] of [[8, 206, 'r'], [18, 212, 's'], [6, 222, 'y']]) { rect(x, y, 7, 8, c); rect(x - 1, y, 9, 1, 'w'); rect(x - 1, y + 7, 9, 1, 'w'); }   // spools
  rect(4, 238, 22, 6, 'g'); disc(4, 241, 3, 'G'); rect(6, 248, 20, 6, 'o'); disc(6, 251, 3, '#b5611c');                                             // rolls of cloth
  rect(178, 146, 3, 40, 'B'); rect(190, 146, 3, 40, 'B'); rect(184, 170, 3, 24, 'B'); rect(176, 150, 20, 2, 'B'); disc(186, 140, 8, '#b8b0a0'); rect(182, 146, 8, 6, '#b8b0a0'); px(183, 138, 'k'); px(188, 138, 'k'); rect(184, 143, 4, 1, '#8a8276');   // a bust on a stand
  rect(180, 206, 2, 12, 'e'); rect(186, 206, 2, 12, 'e'); disc(180, 220, 3, 'r'); disc(187, 220, 3, 'r'); px(180, 220, '#d8b98a'); px(187, 220, '#d8b98a');   // scissors
  box(176, 234, 20, 16, 'w'); rect(179, 238, 3, 1, 'k'); rect(180, 237, 1, 3, 'k'); rect(184, 238, 3, 1, 'k'); rect(189, 237, 4, 1, 'k'); rect(189, 240, 4, 1, 'k'); rect(178, 243, 16, 2, 'r'); rect(184, 240, 4, 8, 'r');   // arithmetic homework, crossed out
  box(150, 270, 22, 26, 'e'); rect(148, 268, 26, 4, 'E'); box(154, 262, 12, 9, 'w'); rect(157, 265, 6, 1, 'k'); rect(160, 263, 1, 5, 'k');               // ...and a maths book in the bin
  box(6, 264, 30, 22, 'w', '#8a5a2b'); rect(9, 267, 24, 8, 's'); rect(9, 275, 24, 8, 'g'); disc(28, 270, 2, 'y'); box(40, 272, 18, 24, 'w', '#8a5a2b'); disc(49, 282, 5, 'o'); rect(47, 288, 4, 5, 'G');
  rect(62, 270, 3, 18, 'B'); rect(61, 266, 5, 5, 'k'); rect(68, 274, 3, 16, 'B'); rect(67, 270, 5, 5, 's');
  rect(128, 300, 14, 10, 's'); rect(128, 300, 14, 2, 'w'); for (let i = 0; i < 3; i++) rect(130 + i * 4, 292, 1, 9, 'B');                                // water jar
  for (let i = 0; i < 10; i++) px(180 + (i * 3) % 16, 300 + (i * 5) % 14, 'r'); rect(178, 296, 18, 2, 'r'); disc(186, 306, 5, 'r'); px(186, 306, 'w');      // a ball of wool
}
// The ginger cat walks through the first three rooms. In the world of cubes it cannot resist the hens.
const ginger = { x: -30, d: 1, sit: 0, away: 200 };
function stepGinger() {
  const g = ginger;
  if (g.away > 0) { g.away--; if (g.away === 0) { g.d = Math.random() < 0.5 ? 1 : -1; g.x = g.d > 0 ? -20 : W + 6; } return; }
  if (g.sit > 0) { g.sit--; return; }
  let speed = 0.6;
  if (kind === 'duck') { const h = room.hens[1]; if (Math.abs(h.x - g.x) < 46) { speed = 1.5; g.d = h.x > g.x ? 1 : -1; h.d = g.d; h.x += g.d * 1.6; } }
  g.x += g.d * speed;
  if (speed < 1 && Math.random() < 0.004 && g.x > 10 && g.x < 170) g.sit = 90 + Math.floor(Math.random() * 120);
  if (g.x < -24 || g.x > W + 10) g.away = 240 + Math.floor(Math.random() * 500);
}
function drawGinger() {
  const g = ginger; if (g.away > 0) return;
  const x = Math.round(g.x), y = 302, f = g.d < 0, step = g.sit ? 0 : (T >> 2) & 1, hx = f ? x - 5 : x + 11;
  if (g.sit) { rect(x + 2, y - 3, 9, 11, 'o'); rect(hx + (f ? 5 : -4), y - 9, 7, 7, 'o'); rect(hx + (f ? 5 : -4), y - 11, 2, 2, 'o'); rect(hx + (f ? 10 : 1), y - 11, 2, 2, 'o'); px(hx + (f ? 6 : -2), y - 6, 'k'); px(hx + (f ? 9 : 1), y - 6, 'k'); rect(f ? x + 11 : x - 3, y + 6, 5, 2, 'o'); rect(x + 4, y, 2, 4, '#b5611c'); return; }
  rect(x, y, 13, 6, 'o'); rect(hx, y - 4, 7, 7, 'o'); rect(hx, y - 6, 2, 2, 'o'); rect(hx + 5, y - 6, 2, 2, 'o'); px(hx + (f ? 1 : 5), y - 2, 'k');
  rect(f ? x + 13 : x - 4, y - 3 - step, 4, 2, 'o'); rect(f ? x + 15 : x - 4, y - 6 - step, 2, 4, 'o');
  for (const sx of [3, 6, 9]) rect(x + sx, y, 1, 3, '#b5611c');
  rect(x + 1, y + 6, 2, 2 + step, 'o'); rect(x + 10, y + 6, 2, 3 - step, 'o'); rect(x + 4, y + 6, 2, 3 - step, 'o'); rect(x + 8, y + 6, 2, 2 + step, 'o');
}
// ---------------------------------------------------------------- a table in Isfahan: one game under the same sky
function drawPersia() {
  ['#2a2f5e', '#3d3a73', '#6a4a86', '#a85f8a', '#e08a6e', '#f2b872'].forEach((c, i) => rect(0, i * 14, W, 14, c));
  rect(0, 84, W, 20, '#f2b872');
  for (let i = 0; i < 16; i++) if (((T >> 5) + i) % 7) px((i * 37) % W, (i * 23) % 38, 'w');
  // high above, other people's game: two aircraft cross slowly, and far arcs rise and fade. Nobody at the table looks up.
  const p1 = (T * 0.35) % 270 - 35, p2 = W + 35 - (T * 0.27) % 270;
  rect(p1 - 46, 14, 46, 1, '#9fa6cf'); rect(p1, 13, 7, 2, 'w'); px(p1 + 2, 12, 'w'); px(p1 + 2, 15, 'w');
  rect(p2 + 7, 31, 40, 1, '#b79ac0'); rect(p2, 30, 7, 2, 'w'); px(p2 + 4, 29, 'w'); px(p2 + 4, 32, 'w');
  for (let k = 0; k < 2; k++) {
    const t = (T / 3 + k * 110) % 220, dir = k ? -1 : 1, x0 = k ? 196 : 4;
    for (let i = 0; i < Math.min(t, 120); i += 5) px(x0 + dir * i, 78 - i * 0.62 + i * i * 0.0031, t > 170 ? '#c98f7a' : '#ffe1b0');
  }
  for (let x = 0; x < W; x += 2) { const h = 20 + Math.round(10 * Math.sin(x / 23) + 5 * Math.sin(x / 9 + 2)); rect(x, 92 - h, 2, h, '#5b5a86'); if (h > 27) rect(x, 92 - h, 2, 3, '#e8e6f2'); }
  // the old town: a tiled dome, two minarets, a wind tower, cypresses
  rect(0, 84, W, 20, '#c9a06a'); rect(0, 84, W, 1, '#e3c48f');
  rect(118, 66, 26, 30, '#d9b77c'); rect(124, 56, 10, 10, '#d9b77c'); rect(126, 58, 2, 6, '#7a5a3a'); rect(130, 58, 2, 6, '#7a5a3a'); rect(122, 76, 5, 6, T % 300 < 200 ? 'y' : '#7a5a3a'); rect(134, 76, 5, 6, 'y');
  for (const mx of [12, 72]) { rect(mx, 42, 6, 54, '#d9b77c'); rect(mx - 1, 50, 8, 3, '#2a8fb3'); rect(mx - 1, 70, 8, 2, '#2a8fb3'); rect(mx + 1, 36, 4, 6, '#2a8fb3'); px(mx + 2, 34, 'y'); px(mx + 3, 34, 'y'); }
  disc(45, 68, 21, '#2a8fb3'); for (let i = 0; i < 26; i++) px(27 + (i * 7) % 36, 50 + (i * 5) % 16, '#7fd0e0'); rect(44, 42, 2, 6, 'y'); px(44, 40, 'y'); px(45, 40, 'y');
  rect(22, 68, 46, 28, '#d9b77c'); rect(22, 68, 46, 3, '#2a8fb3'); for (let x = 24; x < 66; x += 4) px(x, 69, '#7fd0e0');
  rect(35, 76, 20, 20, '#2a7f9e'); rect(39, 82, 12, 14, '#1b3f5e'); disc(45, 82, 6, '#1b3f5e'); rect(24, 78, 6, 10, '#1b3f5e'); rect(60, 78, 6, 10, '#1b3f5e');
  for (const cx of [152, 168, 188]) { rect(cx - 3, 54, 7, 42, '#1f5a3a'); rect(cx - 2, 48, 5, 6, '#1f5a3a'); rect(cx - 1, 44, 3, 4, '#1f5a3a'); px(cx + 2, 60, '#2f7a4f'); px(cx - 2, 74, '#2f7a4f'); }
  rect(0, 96, W, 8, '#2a7f9e'); for (let x = 2; x < W; x += 8) { rect(x, 98, 4, 4, '#7fd0e0'); px(x + 1, 99, 'y'); }
  // the courtyard
  rect(0, 104, W, H - 104, '#d8c29a');
  for (let y = 104; y < H; y += 16) { rect(0, y, W, 1, '#c4aa7e'); for (let x = 0; x < W; x += 16) { rect(x, y, 1, 16, '#c4aa7e'); rect(x - 1, y - 1, 3, 3, '#2a8fb3'); } }
  rect(20, 244, 160, 20, '#8e2a20'); rect(22, 246, 156, 16, '#b8433a'); for (let x = 26; x < 176; x += 10) { rect(x, 250, 4, 4, 'y'); px(x + 1, 251, '#2a8fb3'); } rect(20, 262, 160, 2, '#e9dfc4');   // the carpet's near edge
  youth({ shirt: '#4a3a2a', trim: '#6b553c',
    hair: (ox) => { rect(ox - 10, 57, 20, 7, '#f4efe2'); rect(ox - 8, 54, 16, 4, '#f4efe2'); rect(ox - 11, 60, 22, 3, '#f4efe2'); rect(ox - 8, 58, 14, 1, '#d8d0bd'); rect(ox - 4, 55, 10, 1, '#d8d0bd'); rect(ox - 10, 63, 2, 4, '#b8b8c0'); rect(ox + 8, 63, 2, 4, '#b8b8c0'); rect(ox - 7, 73, 14, 6, '#d8d8e0'); rect(ox - 5, 79, 10, 2, '#d8d8e0');
      rect(ox - 8, 67, 7, 1, 'k'); rect(ox - 8, 71, 7, 1, 'k'); rect(ox - 8, 67, 1, 5, 'k'); rect(ox - 2, 67, 1, 5, 'k'); rect(ox + 1, 67, 7, 1, 'k'); rect(ox + 1, 71, 7, 1, 'k'); rect(ox + 1, 67, 1, 5, 'k'); rect(ox + 7, 67, 1, 5, 'k'); rect(ox - 1, 69, 2, 1, 'k'); },
    badge: (ox) => { rect(ox - 4, 86, 8, 26, '#e9dfc4'); rect(ox - 1, 86, 2, 26, '#d8d0bd'); } });
  rect(126, 103, 7, 8, '#c0552a'); rect(125, 102, 9, 1, 'w'); rect(124, 111, 11, 1, 'w'); const st = (T >> 3) % 4; px(128, 99 - st, 'w'); px(131, 97 - st, 'w');   // a glass of tea
  tableAndPlayers();
}
function persiaExtras() {
  // samovar, books of poetry, a bowl of pomegranates
  rect(8, 124, 14, 18, 'y'); rect(6, 122, 18, 3, '#c9a24b'); rect(10, 116, 10, 6, 'y'); rect(12, 112, 6, 4, '#c9a24b'); rect(22, 132, 5, 2, '#c9a24b'); rect(6, 142, 18, 3, '#c9a24b'); rect(9, 145, 2, 4, '#c9a24b'); rect(19, 145, 2, 4, '#c9a24b'); px(12, 128, 'w'); px(12, 132, 'w');
  const sm = (T >> 3) % 5; px(14, 108 - sm, 'w'); px(16, 106 - sm, 'w');
  for (const [y, c] of [[176, '#2a7f9e'], [171, 'r'], [166, '#1f5a3a']]) { box(4, y, 20, 5, c); rect(5, y + 1, 2, 3, 'y'); }
  disc(14, 206, 8, '#2a8fb3'); rect(6, 200, 16, 4, '#d8c29a'); disc(10, 200, 4, 'r'); disc(17, 199, 4, '#b8433a'); disc(14, 196, 4, 'r'); px(14, 192, '#1f5a3a'); px(10, 196, 'y');
  // a small pool with a fountain, geraniums, the radio
  rect(174, 116, 24, 40, '#2a7f9e'); rect(176, 118, 20, 36, '#7fd0e0'); rect(185, 128, 2, 12, '#e9dfc4'); const f = (T >> 2) % 3; px(184 - f, 126 + f, 'w'); px(188 + f, 126 + f, 'w'); px(186, 124, 'w'); rect(178, 146 + f, 5, 1, 'w'); rect(189, 136 - f, 4, 1, 'w');
  for (const [x, y] of [[176, 170], [188, 176]]) { rect(x, y + 6, 8, 7, '#b5611c'); rect(x - 1, y + 5, 10, 2, '#8e4a14'); rect(x + 1, y, 3, 4, 'r'); rect(x + 4, y + 1, 3, 4, 'r'); rect(x + 3, y + 4, 2, 2, '#1f5a3a'); }
  box(176, 204, 20, 13, '#6b4423', 'k'); rect(178, 206, 9, 9, '#c9a24b'); for (let i = 0; i < 3; i++) rect(179, 207 + i * 3, 7, 1, 'k'); disc(191, 210, 2, 'y'); rect(194, 192, 1, 12, 'e');
  if (T % 120 < 70) { px(170, 206 - ((T >> 3) % 3), 'E'); px(167, 209, 'E'); }
  // a grey cat asleep, slippers, doves, a lantern, a pomegranate tree in a pot
  const br = (T >> 4) & 1;
  rect(176, 232 - br, 18, 8 + br, 'e'); rect(190, 228, 8, 8, 'e'); rect(190, 226, 2, 2, 'e'); rect(196, 226, 2, 2, 'e'); rect(192, 232, 2, 1, 'k'); rect(195, 232, 2, 1, 'k'); rect(172, 238, 5, 2, 'e');
  rect(60, 272, 9, 4, '#2a7f9e'); rect(60, 276, 11, 2, 'k'); rect(72, 276, 9, 4, '#2a7f9e'); rect(72, 280, 11, 2, 'k');
  for (let i = 0; i < 2; i++) { const x = 136 + i * 22 + Math.round(Math.sin(T / 40 + i * 2) * 4), y = 300 + i * 6, peck = ((T >> 3) + i) % 6 === 0 ? 2 : 0; rect(x, y, 9, 5, 'w'); rect(x + 7, y - 3 + peck, 4, 4, 'w'); px(x + 11, y - 1 + peck, 'o'); px(x + 9, y - 2 + peck, 'k'); rect(x + 2, y + 5, 1, 2, 'o'); rect(x + 6, y + 5, 1, 2, 'o'); rect(x - 2, y + 1, 3, 2, 'E'); }
  rect(12, 268, 10, 14, '#c9a24b'); rect(14, 270, 6, 10, (T >> 3) & 1 ? '#ffe9a8' : '#ffd36b'); rect(14, 264, 6, 4, '#c9a24b'); rect(16, 260, 2, 4, '#c9a24b');
  rect(176, 288, 16, 14, '#b5611c'); rect(174, 286, 20, 3, '#8e4a14'); rect(183, 262, 2, 24, '#6b4423'); disc(184, 258, 10, '#1f5a3a'); disc(176, 264, 6, '#2f7a4f'); disc(192, 262, 6, '#2f7a4f'); disc(180, 256, 2, 'r'); disc(190, 260, 2, 'r'); disc(184, 266, 2, 'r');
  box(30, 298, 26, 14, '#6b4423', 'k'); for (let i = 0; i < 6; i++) rect(32 + i * 4, 300, 2, 5, i % 2 ? 'r' : '#e9dfc4'); for (let i = 0; i < 6; i++) rect(32 + i * 4, 306, 2, 4, i % 2 ? '#e9dfc4' : 'r');   // a backgammon board
  rect(4, 300, 18, 2, 'y'); rect(6, 294, 5, 6, '#c0552a'); rect(13, 294, 5, 6, '#c0552a'); rect(5, 293, 7, 1, 'w'); rect(12, 293, 7, 1, 'w');                                                       // two more glasses on a tray
  for (const [x, y] of [[40, 270], [150, 276], [100, 312], [26, 232], [168, 258]]) { px(x, y, 'r'); px(x + 2, y + 1, 'p'); px(x + 1, y + 3, 'r'); }                                               // fallen petals
}
const ROOM_EXTRAS = { persia: persiaExtras, duck: duckExtras, reader: readerExtras, shooter: shooterExtras, tiny: candyExtras, streamer: streamExtras, artist: studioExtras };
const GINGER = ['duck', 'reader', 'shooter'].includes(kind);
const ROOM_DRAW = { persia: drawPersia, duck: drawDuckWorld, reader: drawReaderRoom, shooter: drawShooterRoom, tiny: drawCandyRoom, streamer: drawStreamRoom, artist: drawStudio };

function stepActors() { if (ROOM_DRAW[kind]) stepRoom(); else if (kind === 'study') stepStudy(); else stepPark(); if (finale) stepFinale(); }
function drawScene() { if (ROOM_DRAW[kind]) { ROOM_DRAW[kind](); ROOM_EXTRAS[kind](); if (GINGER) drawGinger(); } else if (kind === 'study') drawStudy(); else drawPark(); if (finale) drawFinale(); }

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
  season = kind !== 'park' ? 0 : Math.floor(Math.random() * SEASONS.length);
  hour = kind !== 'park' || Math.random() < 0.5 ? 0 : 1 + Math.floor(Math.random() * 2);
  drift.length = 0;
  applyLook();
  finale = null; sparks.length = 0; oldMan.lift = 0; oldMan.gone = false; saucer.on = false;
  pigeons.forEach((p, i) => { p.y = [300, 305, 298][i]; });
}

return {
  start() { if (!running) { running = true; requestAnimationFrame(loop); } },
  stop() { running = false; bubble.hidden = true; },
  newScene() { randomScene(); room.art = Math.floor(Math.random() * 3); bubbleUntil = 0; bubble.hidden = true; },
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
  line,
  setPlainPieces(on) { plainPieces = !!on; },
  joke() { say(JOKES[Math.floor(Math.random() * JOKES.length)]); },
};
}
