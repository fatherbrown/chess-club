import { Chess } from './chess.js';
import { loadBook, bookMoves } from './book.js';
import { evaluate, stopStrong } from './strong.js';
import { createPark } from './park.js';
import { pick as novicePick, opening as noviceOpening } from './novice.js';
import { lang, setLang } from './i18n.js';

/* ------------------------------------------------------------------ data */

// Engines and ratings as listed in Lucas Chess (bin/OS/linux/OSEngines.py).
const NOVICES = [
  { id: 'nov1', novice: 1, name: 'נוני',  elo: 400,  desc: 'רק למד איך הכלים זזים' },
  { id: 'nov2', novice: 2, name: 'טלי',   elo: 600,  desc: 'אוכלת כל כלי שאפשר לאכול' },
  { id: 'nov3', novice: 3, name: 'גיל',   elo: 800,  desc: 'סופר כלים, ולפעמים שוכח אחד' },
  { id: 'nov4', novice: 4, name: 'מיקה',  elo: 1000, desc: 'מפתחת כלים ונזהרת, לא תמיד' },
  { id: 'nov5', novice: 5, name: 'יואב',  elo: 1200, desc: 'כבר רואה תחבולה פשוטה' },
];
const ENGINES = [
  { id: 'irina',       name: 'Irina',        ver: '0.24',   elo: 1600, author: 'Lucas Monge',         url: 'https://github.com/lukasmonk/irina',                    lic: 'GPL' },
  { id: 'shallowblue', name: 'Shallow Blue', ver: '2.0.0',  elo: 1712, author: 'Rhys Rustad-Elliott', url: 'https://github.com/GunshipPenguin/shallow-blue',         lic: 'MIT' },
  { id: 'cinnamon',    name: 'Cinnamon',     ver: '1.2b',   elo: 1930, author: 'Giuseppe Cannella',   url: 'https://github.com/gekomad/Cinnamon',                   lic: 'GPL' },
  { id: 'fractal',     name: 'FracTal',      ver: '1.0',    elo: 2010, author: 'Visan Alexandru',     url: 'https://github.com/visanalexandru/FracTal-ChessEngine', lic: 'MIT' },
  { id: 'gunborg',     name: 'Gunborg',      ver: '1.35',   elo: 2086, author: 'Torbjörn Nilsson',    url: 'https://github.com/torgnil/gunborg',                    lic: 'GPL' },
  { id: 'spacedog',    name: 'SpaceDog',     ver: '0.97.7', elo: 2231, author: 'Eric Silverman',      url: 'https://github.com/thorsilver/SpaceDog',                lic: 'GPL' },
];
// The beginners are small programs written for this app (novice.js); the rest are the Lucas Chess engines.
const MEMBERS = [...NOVICES, ...ENGINES];
const byId = Object.fromEntries(MEMBERS.map((m) => [m.id, m]));
// Boris runs the endgame room. He is not a club engine: he plays with the strong engine.
byId.boris = { id: 'boris', name: 'בוריס', ver: '', elo: null };
// The young members each have a room of their own (a scene in park.js) and play like one of the beginners.
const YOUTHS = [
  { id: 'duck',    scene: 'duck',    novice: 3, name: 'הברווז', elo: 800,  desc: 'תרנגולות, קוביות ובדיחות פלוצים' },
  { id: 'reader',  scene: 'reader',  novice: 4, name: 'הקוראת', elo: 1000, desc: 'ספרים, חתולים ומדפסת תלת־ממד' },
  { id: 'shooter', scene: 'shooter', novice: 5, name: 'הקלע',   elo: 1200, desc: 'כדורסל, מוזיקה וקומיקס' },
  { id: 'tiny',     scene: 'tiny',     novice: 1, name: 'הזעירה',  elo: 400,  desc: 'ורוד, ממתקים ונטייה קלה לפשע' },
  { id: 'streamer', scene: 'streamer', novice: 3, name: 'הסטרימר', elo: 800,  desc: 'מסכים, כדורגל ומנה חמה' },
  { id: 'artist',   scene: 'artist',   novice: 4, name: 'האמנית',  elo: 1000, desc: 'מציירת, תופרת, מפסלת. לא מחשבת' },
];
for (const y of YOUTHS) byId[y.id] = y;
// A young member can be set to any of the beginner levels; g.level remembers the choice for the game.
const noviceOf = (g) => (g.level && byId[g.opp].scene ? g.level : byId[g.opp].novice);
const eloOf = (g) => (g.level && byId[g.opp].scene ? NOVICES[g.level - 1].elo : byId[g.opp].elo);
// A small pixel portrait for the club screen.
function faceIcon(id) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const look = { duck: ['#7ec8f0', '#1f8a2c'], reader: ['#e9d7b8', '#b05cc9'], shooter: ['#33415c', '#1a2a6c'], tiny: ['#f7c6d9', '#f06fa8'], streamer: ['#1b1630', '#3fbf4a'], artist: ['#f3ead6', '#2f8f3a'] }[id];
  r(0, 0, 16, 16, look[0]); r(2, 13, 12, 3, look[1]); r(7, 11, 2, 2, '#d9a57a');
  r(4, 4, 8, 8, '#f0b888'); r(5, 7, 2, 2, '#000'); r(9, 7, 2, 2, '#000'); r(5, 7, 1, 1, '#fff'); r(9, 7, 1, 1, '#fff'); r(7, 10, 2, 1, '#c0392b');
  if (id === 'duck') { r(3, 2, 10, 3, '#000'); r(3, 4, 2, 3, '#000'); r(11, 4, 1, 2, '#000'); r(7, 1, 3, 1, '#000'); r(12, 11, 3, 2, '#fff'); r(15, 12, 1, 1, '#e07b24'); }
  if (id === 'reader') { r(3, 2, 10, 3, '#000'); r(2, 4, 2, 8, '#000'); r(12, 4, 2, 8, '#000'); r(5, 5, 4, 1, '#000'); }
  if (id === 'shooter') { r(4, 2, 8, 2, '#000'); r(3, 3, 1, 3, '#000'); r(12, 3, 1, 3, '#000'); r(9, 1, 3, 1, '#000'); r(12, 12, 3, 3, '#e07b24'); r(13, 12, 1, 3, '#000'); }
  if (id === 'tiny') { r(3, 2, 10, 3, '#c9a24b'); r(3, 4, 1, 3, '#c9a24b'); r(12, 4, 1, 3, '#c9a24b'); r(1, 4, 2, 5, '#c9a24b'); r(13, 4, 2, 5, '#c9a24b'); r(12, 9, 1, 4, '#fff'); r(11, 7, 3, 3, '#e03a3a'); }
  if (id === 'streamer') { r(4, 2, 8, 2, '#000'); r(3, 3, 1, 3, '#000'); r(12, 3, 1, 3, '#000'); r(3, 1, 10, 1, '#8a8f98'); r(2, 2, 2, 6, '#8a8f98'); r(12, 2, 2, 6, '#8a8f98'); r(12, 9, 3, 1, '#8a8f98'); r(1, 12, 2, 2, '#e03a3a'); }
  if (id === 'artist') { r(3, 2, 10, 3, '#a9713d'); r(2, 4, 2, 11, '#a9713d'); r(12, 4, 2, 11, '#a9713d'); r(3, 0, 10, 3, '#d9483b'); r(11, 0, 3, 1, '#d9483b'); }
  return c.toDataURL();
}
// Chess words the young members know: a pawn move that gives the castled king air, and a smothered mate.
function isLuft(res) {
  if (res.piece !== 'p' || !'gh'.includes(res.from[0]) || res.from[0] !== res.to[0] || Math.abs(res.to[1] - res.from[1]) !== 1) return false;
  const rank = res.color === 'w' ? '1' : '8';
  return ['g', 'h'].some((f) => { const k = chess.get(f + rank); return !!k && k.type === 'k' && k.color === res.color; });
}
function isSmothered() {
  if (!chess.isCheckmate()) return false;
  const h = chess.history({ verbose: true }), last = h[h.length - 1], turn = chess.turn();
  if (!last || last.piece !== 'n') return false;
  let ks = null;
  for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) ks = p.square;
  const f = ks.charCodeAt(0) - 97, rk = +ks[1];
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    const ff = f + df, rr = rk + dr;
    if ((!df && !dr) || ff < 0 || ff > 7 || rr < 1 || rr > 8) continue;
    const p = chess.get('abcdefgh'[ff] + rr);
    if (!p || p.color !== turn) return false;
  }
  return true;
}
function applyPieces() {
  $('game').classList.toggle('realpieces', !!store.prefs.plainPieces);
  if (park) park.setPlainPieces(!!store.prefs.plainPieces);
}

// Endgame drills. Positions are from the Lucas Chess training files (Rui Grafino, Victor Perez)
// and the standard textbook positions; each was checked against the strong engine.
// me: the side the player takes. goal: what the player has to prove.
// random: the basic mates start from a different position every time (see randomMateFen).
// until: when a win counts - 'mate', 'promote' (a safe promotion) or 'resign' (Boris gives up).
const DRILLS = [
  { id: 'kqk', random: 'q', title: 'מט במלכה', fen: '8/8/6K1/8/3k4/8/8/1Q6 w - - 0 1', me: 'w', goal: 'win', until: 'mate',
    claim: 'מלכה? היא רק תרוץ סביבי עד שתיתן לי פט. ההיסטוריה תמיד חוזרת על עצמה.' },
  { id: 'krk', random: 'r', title: 'מט בצריח', fen: '3k4/8/3K4/8/8/3R4/8/8 w - - 0 1', me: 'w', goal: 'win', until: 'mate',
    claim: 'מלך בודד נגד מלך וצריח זה תיקו, אם יודעים לאן לברוח. ואני יודע. ספסקי לימד אותי איך עושים את זה.' },
  { id: 'kbbk', random: 'bb', title: 'מט בשני רצים', fen: '4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1', me: 'w', goal: 'win', until: 'mate',
    claim: 'שני רצים? עד שתצליח לתאם ביניהם יעברו חמישים מסעים ונלך הביתה.' },
  { id: 'kpk-win', title: 'מלך ורגלי: המלך לפני הרגלי', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', me: 'w', goal: 'win', until: 'promote',
    claim: 'רגלי אחד, והמלך שלי עומד בדיוק מולו. משם לא זזים. תיקו.' },
  { id: 'kpk-draw', title: 'מלך נגד מלך ורגלי: האופוזיציה', fen: '8/8/4k3/4P3/5K2/8/8/8 b - - 0 1', me: 'b', goal: 'draw', hold: 12,
    claim: 'עכשיו הרגלי אצלי. תראה איך מכתירים, ילד.' },
  { id: 'rook-pawn', title: 'רגלי צריח: הפינה', fen: '7k/8/7K/7P/8/8/8/8 b - - 0 1', me: 'b', goal: 'draw', hold: 6,
    claim: 'רגלי זה רגלי. גם בטור הקיצוני הוא מגיע לשורה השמינית.' },
  { id: 'reti', title: 'התרגיל של רטי', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', me: 'w', goal: 'draw', hold: 8,
    claim: 'הרגלי שלי רץ להכתרה, והמלך שלך בפינה הלא נכונה של הלוח. תתחיל לספור משבצות.' },
  { id: 'break', title: 'פריצת רגלים: שלושה מול שלושה', fen: '8/5ppp/8/k4PPP/8/K7/8/8 w - - 0 1', me: 'w', goal: 'win', until: 'promote',
    claim: 'שלושה רגלים מול שלושה, אחד מול אחד. אף אחד לא עובר כאן.' },
  { id: 'outside', title: 'רגלי חופשי מרוחק', fen: '8/3k1ppp/8/8/5KPP/8/P7/8 w - - 0 1', me: 'w', goal: 'win', until: 'promote',
    claim: 'הרגלי שלך בצד השני של הלוח? המלך שלי יאכל אותו ויחזור בזמן לארוחת ערב.' },
  { id: 'lucena', title: 'עמדת לוסנה: בניית הגשר', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', me: 'w', goal: 'win', until: 'promote',
    claim: 'המלך שלך תקוע לפני הרגלי של עצמו. הצריח שלי ייתן שחים עד מחר בבוקר.' },
  { id: 'philidor', title: 'עמדת פילידור: ההגנה בשורה השלישית', fen: '8/8/8/8/4pk2/R7/7r/4K3 b - - 0 1', me: 'w', goal: 'draw', hold: 14,
    claim: 'צריח, רגלי מתקדם ומלך פעיל. סיום כזה אני מנצח בעיניים עצומות.' },
  { id: 'vancura', title: 'עמדת ונצ\'ורה', fen: 'R7/6k1/P4r2/8/2K5/8/8/8 w - - 0 1', me: 'b', goal: 'draw', hold: 14,
    claim: 'רגלי בשורה השישית והצריח שלי לפניו. המלך שלי רק צריך להגיע, וזה נגמר.' },
  { id: 'saavedra', title: 'התרגיל של סאבדרה', fen: '8/8/1KP5/3r4/8/8/8/k7 w - - 0 1', me: 'w', goal: 'win', until: 'resign',
    claim: 'רגלי אחד נגד צריח שלם. הדבר היחיד שנשאר לברר הוא אם תסכים לתיקו.' },
];
const GOAL_LABEL = { win: 'המטרה: לנצח', draw: 'המטרה: להחזיק תיקו' };

function rankOf(elo) {
  if (elo < 700) return 'מתחיל';
  if (elo < 1300) return 'שחקן צעיר';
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
// Opening training: the King's Indian with Black. Each entry is the order in which White
// builds that system and `key` is the move that defines it; after the script, White carries on from the general opening book.
const KID_SYSTEMS = [
  { id: 'classical',  label: 'הקלאסית',       w: 35, key: 'Be2', moves: ['d4', 'c4', 'Nc3', 'e4', 'Nf3', 'Be2', 'O-O'] },
  { id: 'saemisch',   label: 'זמיש',           w: 15, key: 'f3', moves: ['d4', 'c4', 'Nc3', 'e4', 'f3', 'Be3'] },
  { id: 'fourpawns',  label: 'ארבעת הרגלים',  w: 12, key: 'f4', moves: ['d4', 'c4', 'Nc3', 'e4', 'f4', 'Nf3'] },
  { id: 'fianchetto', label: 'פיאנקטו',        w: 15, key: 'Bg2', moves: ['d4', 'c4', 'Nf3', 'g3', 'Bg2', 'O-O', 'Nc3'] },
  { id: 'h3',         label: 'שיטת h3',        w: 13, key: 'h3', moves: ['d4', 'c4', 'Nc3', 'e4', 'h3', 'Nf3'] },
  { id: 'averbakh',   label: 'אוורבך',         w: 10, key: 'Bg5', moves: ['d4', 'c4', 'Nc3', 'e4', 'Be2', 'Bg5'] },
  { id: 'london',     label: 'לונדון',         w: 0,  key: 'Bf4', moves: ['d4', 'Nf3', 'Bf4', 'e3', 'h3', 'Be2'] },
];
const kidSystem = (id) => KID_SYSTEMS.find((x) => x.id === id);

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
let store = { rating: 1900, records: {}, prefs: { tc: '10+5', pace: 'normal', color: 'random', volume: 'low', trainSystem: 'any', trainOpp: 'cinnamon', parkOpp: 'cinnamon' }, training: { kid: {} }, boris: {}, positions: [], game: null };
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
    store.training = { kid: {}, ...(saved.training || {}) };
    store.boris = saved.boris || {};
    store.positions = Array.isArray(saved.positions) ? saved.positions : [];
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
  else veil.dataset.keep = '1';            // must be answered: the phone's back button does not close it
  $('dialogs').append(veil);
  return veil;
}
function closeSheets() { $('dialogs').innerHTML = ''; }

// The phone's back button. While a game or a sheet is on screen, one extra entry is kept in the
// browser's history; "back" then lands in the app (close the sheet, or return to the club)
// instead of leaving it. At the club screen with nothing open, back leaves the app as usual.
let backGuard = !!(history.state && history.state.guard), backSkip = false, backQueued = false;
const atRoot = () => !game && !$('dialogs').children.length;
function syncBack() {
  if (backQueued) return;
  backQueued = true;
  setTimeout(() => {
    backQueued = false;
    if (!atRoot() && !backGuard) { history.pushState({ guard: true }, ''); backGuard = true; }
    else if (atRoot() && backGuard) { backGuard = false; backSkip = true; history.back(); }
  }, 0);
}
window.addEventListener('popstate', () => {
  if (backSkip) { backSkip = false; return; }
  backGuard = false;
  const top = $('dialogs').lastElementChild;
  if (top) { if (!top.dataset.keep) top.remove(); }
  else if (game) leaveGame();
  syncBack();
});
function seg(name, options, value) {
  return `<div class="seg" data-seg="${name}">` + options.map((o) =>
    `<button type="button" data-v="${o.id}" aria-pressed="${o.id === value}">${esc(o.label)}</button>`).join('') + '</div>';
}
// A slider over all the opponents, weakest to strongest; the line above it names the level.
function levelPick(name, value) {
  const i = Math.max(0, MEMBERS.findIndex((m) => m.id === value));
  return `<div class="level" data-level="${name}"><output class="num">${MEMBERS[i].elo}</output> <span class="level-rank">${rankOf(MEMBERS[i].elo)}</span>
    <input type="range" min="0" max="${MEMBERS.length - 1}" step="1" value="${i}" aria-label="רמה"></div>`;
}
function wireLevelPick(root, values) {
  root.querySelectorAll('[data-level]').forEach((box) => {
    box.querySelector('input').addEventListener('input', (e) => {
      const m = MEMBERS[+e.target.value];
      values[box.dataset.level] = m.id;
      box.querySelector('output').textContent = m.elo;
      box.querySelector('.level-rank').textContent = rankOf(m.elo);
    });
  });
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
const SOUND_ON = false;   // the synthesized move sound was unpleasant; off until it is replaced
function moveSound(capture) {
  if (!SOUND_ON) return;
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

async function runEngine(id, positionCommand, movetime) {
  if (!wasmCache[id]) {
    const res = await fetch(`engines/${id}.wasm`);
    if (!res.ok) throw new Error('engine file missing');
    wasmCache[id] = await res.arrayBuffer();
  }
  const script = 'uci\nsetoption name Hash value 16\nisready\nucinewgame\n' +
    positionCommand + '\n' +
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
let review = null;       // set while a finished game is being analysed
let finaleTimer = null, finaleStart = 0;   // the result sheet waits while a scene plays its closing number
let park = null;         // the scene on screen now: the park, or Boris's room
const scenes = {};       // each scene is created the first time it is needed
const sceneOf = (g) => (g.park ? g.place || 'park' : g.opp === 'boris' ? 'study' : (byId[g.opp] && byId[g.opp].scene) || null);
// In the park the opponent is the old man, whichever engine plays for him.
const oppName = (g) => (g.park ? (g.place === 'persia' ? 'החכם' : 'הזקן') : byId[g.opp].name);
// A game with a scene can also be shown on the ordinary board (game.plain) and switched back.
const inPark = () => !!(game && sceneOf(game) && !game.plain && park);
const lanMove = (lan) => ({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
const sqEls = {};

const engColor = () => (game.me === 'w' ? 'b' : 'w');
// A game normally starts from the initial position; Boris's games start from g.fen.
const startChess = (g) => (g && g.fen ? new Chess(g.fen) : new Chess());
const posCommand = (g, lans) => (g.fen ? 'position fen ' + g.fen : 'position startpos') + (lans.length ? ' moves ' + lans.join(' ') : '');
const scoreCp = (sc) => (!sc ? 0 : sc.type === 'mate' ? Math.sign(sc.value) * (10000 - Math.abs(sc.value)) : sc.value);
const hasClock = () => !!game.tc;

function newGame(oppId, setup) {
  const tc = TIME_CONTROLS.find((t) => t.id === setup.tc) || TIME_CONTROLS[1];
  let train = null;
  if (setup.train) {
    // "any" draws a system by how common it is; "least" takes the one met least often so far.
    const main = KID_SYSTEMS.filter((x) => x.w > 0);
    let system = setup.system;
    if (system === 'least') {
      const count = (x) => (store.training.kid[x.id] || { n: 0 }).n;
      const min = Math.min(...main.map(count));
      const pool = main.filter((x) => count(x) === min);
      system = pool[Math.floor(Math.random() * pool.length)].id;
    } else if (!kidSystem(system)) {
      let r = Math.random() * main.reduce((sum, x) => sum + x.w, 0);
      system = main[main.length - 1].id;
      for (const x of main) { r -= x.w; if (r <= 0) { system = x.id; break; } }
    }
    train = { id: 'kid', system, done: false, reached: false };
    store.prefs = { ...store.prefs, tc: tc.id, pace: setup.pace, trainSystem: setup.system, trainOpp: oppId };
  } else if (setup.park) store.prefs = { ...store.prefs, tc: tc.id, pace: setup.pace, color: setup.color, parkOpp: oppId };
  else store.prefs = { ...store.prefs, tc: tc.id, pace: setup.pace, color: setup.color };
  const me = train ? 'b' : setup.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : setup.color;
  store.game = {
    opp: oppId, level: byId[oppId].scene && setup.level ? +setup.level : undefined, me, pace: setup.pace, rated: !train && !setup.park && !byId[oppId].scene, train, park: !!setup.park, place: setup.place || undefined,
    tc: tc.id === 'none' ? null : { base: tc.base * 60000, inc: tc.inc * 1000, label: tc.label },
    clock: { w: tc.base * 60000, b: tc.base * 60000 },
    moves: [], over: null, bad: 0, lastScore: null, lastOffer: -99, date: new Date().toISOString().slice(0, 10),
  };
  saveStore();
  enterGame();
}

// A fresh starting position for a basic mate: king and queen, rook or two bishops against a
// bare king, White to move. The strong engine confirms it is a real win that takes some work.
async function randomMateFen(kind) {
  const file = (i) => i % 8, rank = (i) => i >> 3;
  for (let attempt = 0; attempt < 14; attempt++) {
    const picks = new Set();
    while (picks.size < (kind === 'bb' ? 4 : 3)) picks.add(Math.floor(Math.random() * 64));
    const [wk, bk, p1, p2] = [...picks];
    if (Math.abs(file(wk) - file(bk)) <= 1 && Math.abs(rank(wk) - rank(bk)) <= 1) continue;      // kings may not touch
    if (kind === 'bb' && (file(p1) + rank(p1)) % 2 === (file(p2) + rank(p2)) % 2) continue;      // bishops on both colours
    const at = { [wk]: 'K', [bk]: 'k', [p1]: kind === 'q' ? 'Q' : kind === 'r' ? 'R' : 'B' };
    if (kind === 'bb') at[p2] = 'B';
    let fen = '';
    for (let r = 7; r >= 0; r--) {
      let gap = 0;
      for (let f = 0; f < 8; f++) {
        const p = at[r * 8 + f];
        if (!p) { gap++; continue; }
        if (gap) { fen += gap; gap = 0; }
        fen += p;
      }
      if (gap) fen += gap;
      if (r) fen += '/';
    }
    fen += ' w - - 0 1';
    if (positionProblem(fen)) continue;
    let res;
    try { res = await evaluate('position fen ' + fen, 250); } catch (e) { return null; }
    const sc = res.score;
    if (!sc) continue;
    const longEnough = sc.type === 'mate' ? sc.value >= (kind === 'q' ? 5 : 8) : sc.value >= 3000;
    if (longEnough) return fen;
  }
  return null;
}

async function startBoris(spec) {
  if (spec.random) {
    toast('בוריס מסדר את הכלים…');
    const fen = await randomMateFen(spec.random);
    if (fen) spec = { ...spec, fen };
  }
  let goal = spec.goal, until = spec.until;
  if (goal === undefined) {
    // a position of the player's own: the engine decides what there is to prove
    toast('בוריס בוחן את העמדה…');
    let res = null;
    try { res = await evaluate('position fen ' + spec.fen, 900); } catch (e) {}
    const v = scoreCp(res && res.score) * (new Chess(spec.fen).turn() === spec.me ? 1 : -1);
    goal = !res ? null : v >= 150 ? 'win' : v >= -100 ? 'draw' : null;
    until = v >= 900 ? 'mate' : 'resign';
  }
  store.game = {
    opp: 'boris', me: spec.me, pace: store.prefs.pace === 'instant' ? 'instant' : 'normal', rated: false, train: null, tc: null,
    clock: { w: 0, b: 0 }, moves: [], over: null, bad: 0, lastScore: null, lastOffer: -99, date: new Date().toISOString().slice(0, 10),
    fen: spec.fen,
    drill: { id: spec.id || null, title: spec.title, goal, until: goal === 'win' ? (until || 'resign') : null, hold: spec.hold || 14 },
  };
  saveStore();
  closeSheets();
  enterGame();
  const line = spec.claim || (goal === 'win' ? 'אתה חושב שאתה יכול לנצח? תוכיח.' : goal === 'draw' ? 'אני לוחץ כאן עד שתישבר. נראה אם תחזיק.' : 'עמדה מעניינת. בוא נשחק אותה.');
  openSheet(`<h2>${esc(spec.title)}</h2>
    <p class="sub">בוריס: "${esc(line)}"</p>
    <p class="sub" style="margin:0"><b>${goal ? GOAL_LABEL[goal] : 'משחק חופשי'}</b> · אתה ב${spec.me === 'w' ? 'לבן' : 'שחור'}${goal === 'win' && until === 'mate' ? ' · עד המט' : ''}</p>
    <div class="row"><button class="btn primary" data-a="ok" type="button">קדימה</button></div>`).querySelector('[data-a=ok]').onclick = closeSheets;
}

function rememberPosition(fen, me, name) {
  store.positions = [{ fen, me, name, date: new Date().toISOString().slice(0, 10) }, ...store.positions.filter((p) => p.fen !== fen)].slice(0, 20);
  saveStore();
}

// Shows a game that has a scene either inside it or on the ordinary board.
// On a phone held upright: the stage (board or room) is sized so that it, the names, the move line,
// the status and the four buttons all fit on the screen at once, whatever the phone. The small links may sit below.
function fitStage() {
  const g = $('game');
  if (g.hidden) return;
  if (innerWidth >= 900 || matchMedia('(orientation:landscape) and (max-height:520px)').matches) { g.style.removeProperty('--rest'); return; }
  let rest = 18;
  for (const id of ['sideTop', 'sideBottom', 'moves', 'status', 'gameActions', 'reviewBar']) {
    const el = $(id);
    if (el && el.offsetParent !== null) rest += el.offsetHeight + 8;
  }
  g.style.setProperty('--rest', rest + 'px');
}
addEventListener('resize', fitStage);
function showParkView() {
  const on = !!(game && sceneOf(game) && !game.plain);
  $('game').classList.toggle('park', on);
  $('parkCanvas').hidden = !on;
  if (park) { if (on) park.start(); else park.stop(); }
  $('btnParkView').hidden = !(game && sceneOf(game));
  fitStage();
  $('btnParkView').textContent = on ? 'מעבר ללוח רגיל' : game && game.park && !game.place ? 'חזרה לפארק' : game && game.opp === 'boris' ? 'חזרה לחדר של בוריס' : 'חזרה לחדר';
}
function toggleParkView() {
  if (!game || !sceneOf(game)) return;
  game.plain = !game.plain;
  saveStore();
  showParkView();
  renderAll();
}

function enterGame() {
  game = store.game;
  chess = startChess(game);
  for (const lan of game.moves) chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
  selected = null;
  endReview();
  turnToken++;
  stopEngine();
  engineBusy = false;
  $('lobby').hidden = true;
  $('game').hidden = false;
  if (park) park.stop();
  const kind = sceneOf(game);
  park = kind ? scenes[kind] || (scenes[kind] = createPark($('parkCanvas'), $('parkBubble'), kind)) : null;
  if (park) park.newScene();
  applyPieces();
  showParkView();
  if (inPark() && !game.over && game.moves.length === 0) setTimeout(() => { if (inPark() && !game.over && !park.line('open')) park.joke(); }, 1800);
  buildBoard();
  turnStart = performance.now();
  renderAll();
  scrollTo(0, 0);                 // the club screen may have been scrolled down; the game starts at its top
  fitStage();
  syncBack();
  if (!game.over && chess.turn() === engColor()) engineTurn();
}

function leaveGame() {
  if (game && !game.over) {
    // pause: charge the running clock up to now, stop the engine
    chargeClock();
    saveStore();
  }
  endReview();
  clearTimeout(finaleTimer);
  finaleTimer = null;
  if (park) park.stop();
  $('btnParkView').hidden = true;
  turnToken++;
  stopEngine();
  engineBusy = false;
  game = null;
  $('game').hidden = true;
  $('lobby').hidden = false;
  renderLobby();
  syncBack();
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
  if (game.drill && res.promotion && side === game.me) game.drill.promoted = true;
  if (game.train && !game.train.reached && game.moves.length <= 16) {
    // the King's Indian set-up: knight f6, pawn g6, bishop g7, pawn d6
    const is = (sq, type) => { const p = chess.get(sq); return !!p && p.color === 'b' && p.type === type; };
    if (is('f6', 'n') && is('g6', 'p') && is('g7', 'b') && is('d6', 'p')) game.train.reached = true;
  }
  moveSound(!!res.captured);
  if (inPark()) park.move(res.from, res.to, res.color === 'w' ? res.piece.toUpperCase() : res.piece, chess.fen().split(' ')[0], side !== game.me);
  if (inPark() && !chess.isGameOver()) {      // the young members comment on checks and captures
    if (side !== game.me && chess.isCheck()) park.line('check');
    else if (side !== game.me && isLuft(res)) park.line('luft');
    else if (res.captured && Math.random() < 0.6) park.line(side !== game.me ? 'takes' : 'loses');
  }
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
  if (chess.isInsufficientMaterial()) return endGame('1/2-1/2', 'אין מספיק כלים על מנת לתת מט');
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
  if (game.train) {
    // the system counts only if White really got to play the move that defines it
    const white = chess.history().filter((x, i) => i % 2 === 0).map((x) => x.replace(/[+#]/g, ''));
    game.train.played = white.includes(kidSystem(game.train.system).key);
  }
  if (game.train && game.train.reached && game.train.played) {
    const rec = store.training.kid[game.train.system] || (store.training.kid[game.train.system] = { n: 0, w: 0, d: 0, l: 0 });
    rec.n++;
    if (myScore === 1) rec.w++; else if (myScore === 0.5) rec.d++; else rec.l++;
  }
  if (game.drill && game.drill.goal) {
    const dr = game.drill;
    dr.success = dr.goal === 'win' ? myScore === 1 : myScore >= 0.5;
    if (dr.id) {
      const rec = store.boris[dr.id] || (store.boris[dr.id] = { tries: 0, solved: 0 });
      rec.tries++;
      if (dr.success && !dr.failed) rec.solved++;
    }
  }
  game.over = { result, reason, myScore, delta };
  if (inPark() && game.park && !game.place) park.say(myScore === 1 ? 'טוב... גם זה היה חלק מהתוכנית.' : myScore === 0 ? 'אל תיקח ללב. מחר באותה שעה?' : 'תיקו. כמו בימים הטובים.');
  else if (inPark() && !(isSmothered() && park.line(myScore === 0 ? 'smother' : 'smothered'))) park.line(myScore === 1 ? 'lose' : myScore === 0 ? 'win' : 'draw');
  saveStore();
  renderAll();
  if (inPark()) {
    // in a scene the game ends the way an 80s game would; a tap, or a few seconds, brings the result sheet
    const dr = game.drill;
    park.ending(dr && dr.goal ? (dr.success ? 'win' : 'lose') : myScore === 1 ? 'win' : myScore === 0 ? 'lose' : 'draw');
    finaleStart = performance.now();
    clearTimeout(finaleTimer);
    finaleTimer = setTimeout(showResult, 8000);
  } else setTimeout(showResult, 500);
}

function pgnText() {
  const m = byId[game.opp];
  const c = startChess(game);
  const set = (k, v) => { try { c.setHeader ? c.setHeader(k, v) : c.header(k, v); } catch (e) {} };
  set('Event', 'Chess Club');
  if (game.fen) { set('SetUp', '1'); set('FEN', game.fen); }
  set('Date', (game.date || '').replace(/-/g, '.'));
  set('White', game.me === 'w' ? 'Player' : `${m.name} ${m.ver}`);
  set('Black', game.me === 'b' ? 'Player' : `${m.name} ${m.ver}`);
  if (game.tc) set('TimeControl', `${game.tc.base / 1000}+${game.tc.inc / 1000}`);
  set('Result', game.over ? game.over.result : '*');
  for (const lan of game.moves) c.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });
  return c.pgn();
}

/* ---------------------------------------------------------- engine's turn */

// In opening training White first builds the chosen system, one move at a time.
// The script stops for good as soon as Black leaves the King's Indian (…d5 or a capture),
// or when the next set-up move would leave something hanging.
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
function leavesSomethingHanging(c) {
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured) continue;
    if (VALUE[m.captured] > VALUE[m.piece]) return true;
    c.move({ from: m.from, to: m.to, promotion: m.promotion });
    const defended = c.moves({ verbose: true }).some((x) => x.to === m.to && x.captured);
    c.undo();
    if (!defended) return true;
  }
  return false;
}
function trainMove() {
  const t = game.train;
  if (!t || t.done || game.me !== 'b') return null;
  const sys = kidSystem(t.system);
  const hist = chess.history();
  const white = hist.filter((x, i) => i % 2 === 0).map((x) => x.replace(/[+#]/g, ''));
  const black = hist.filter((x, i) => i % 2 === 1);
  const next = sys && sys.moves.find((m) => !white.includes(m));
  if (!next || black.some((x) => x.startsWith('d5') || x.includes('x'))) { t.done = true; return null; }
  const probe = new Chess(chess.fen());
  let res;
  try { res = probe.move(next); } catch (e) { t.done = true; return null; }
  if (leavesSomethingHanging(probe)) { t.done = true; return null; }
  return res.lan;
}

// Opening moves come from fics15.bin, the Lucas Chess book built from games of club players.
// A move is chosen by how often it was played; rare oddities (under 3% of the main move) are left out.
let bookReady = null;
function bookMove() {
  if (game.fen) return null;            // no opening theory from a set-up position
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

// How long the opponent takes over a move, in ms. It follows the time control, varies from
// move to move, is quick (not instant) in known theory, slower when the search kept changing
// its mind, and is capped so the opponent neither bores the player nor risks its own flag.
function humanThinkTime(g, { avg, fromBook, forced, recapture, changes, remaining }) {
  const moveNo = Math.floor(g.moves.length / 2) + 1;
  const tempo = clamp(avg / 15000, 0.6, 1.6);            // slower time controls: a little slower everywhere
  let t;
  if (fromBook) t = (moveNo <= 3 ? 900 + Math.random() * 1300 : 1300 + Math.random() * 2600) * tempo;
  else if (forced) t = 700 + Math.random() * 900;
  else {
    let f = Math.exp(gauss() * 0.55);                    // ordinary move-to-move variety
    if (recapture) f *= 0.45;                            // an obvious recapture
    else if (moveNo >= 12 && moveNo <= 32 && Math.random() < 0.1) f *= 2.2;   // an occasional long think
    f *= 1 + 0.25 * Math.min(changes, 3);                // a complicated position
    if (moveNo <= 6) f *= 0.35; else if (moveNo <= 12) f *= 0.65;   // people play the opening quickly
    t = Math.max(avg * 0.6 * clamp(f, 0.1, 2.5), 1400);   // 0.6: a little brisker than an even split of the clock
  }
  t *= paceMul(g.pace);
  t = Math.min(t, g.tc ? 30000 : 15000);
  if (g.tc) t = Math.min(t, Math.max(200, remaining * 0.25));
  return t;
}

// Boris moves with the strong engine. The same evaluation tells whether the player's last
// move threw away the win (or the draw); if so Boris stops and says so before moving.
async function borisTurn() {
  const g = game, dr = g.drill;
  const token = ++turnToken;
  engineBusy = true;
  renderSides();
  const t0 = performance.now();
  let res;
  try { res = await evaluate(posCommand(g, g.moves), 700); } catch (e) { res = { score: null, best: null }; }
  if (token !== turnToken) return;
  const you = -scoreCp(res.score);                  // the player's view of the position
  if (dr.goal && !dr.failed) {
    if (g.moves.length > 0 && (dr.goal === 'win' ? you <= 60 : you <= -200)) {
      engineBusy = false;
      renderSides();
      return borisObjects();
    }
    if (dr.goal === 'win' && dr.until === 'promote' && dr.promoted && you >= 700) return endGame(g.me === 'w' ? '1-0' : '0-1', 'בוריס נכנע');
    if (dr.goal === 'win' && dr.until === 'resign') {
      dr.low = you >= 900 ? (dr.low || 0) + 1 : 0;
      if (dr.low >= 2) return endGame(g.me === 'w' ? '1-0' : '0-1', 'בוריס נכנע');
    }
    if (dr.goal === 'draw' && you >= -80) {
      dr.held = (dr.held || 0) + 1;
      if (dr.held >= (dr.hold || 14) && g.moves.length > 0) return endGame('1/2-1/2', 'בוריס מסכים לתיקו');
    }
  }
  const legal = chess.moves({ verbose: true });
  let mv = res.best ? lanMove(res.best) : null;
  if (!mv || !legal.some((x) => x.from === mv.from && x.to === mv.to && (x.promotion || undefined) === (mv.promotion || undefined))) {
    const pick = legal[Math.floor(Math.random() * legal.length)];
    mv = { from: pick.from, to: pick.to, promotion: pick.promotion };
  }
  if (paceMul(g.pace) > 0) {
    const wait = (700 + Math.random() * 1100) * paceMul(g.pace) - (performance.now() - t0);
    if (wait > 0) await sleep(wait);
    if (token !== turnToken) return;
  }
  engineBusy = false;
  applyMove(mv);
}

function borisObjects() {
  const dr = game.drill;
  const veil = openSheet(`<h2>בוריס: רגע אחד!</h2>
    <p class="sub">${dr.goal === 'win' ? 'המסע הזה מוותר על הניצחון. מכאן אני מחזיק תיקו לפחות.' : 'המסע הזה מפסיד. מכאן אני מנצח.'}</p>
    <div class="row"><button class="btn primary" data-a="back" type="button">להחזיר את המסע</button><button class="btn" data-a="on" type="button">להמשיך בכל זאת</button></div>`, { dismiss: false });
  veil.querySelector('[data-a=back]').onclick = () => {
    veil.remove();
    chess.undo();
    game.moves.pop();
    selected = null;
    saveStore();
    renderAll();
  };
  veil.querySelector('[data-a=on]').onclick = () => { veil.remove(); dr.failed = true; saveStore(); engineTurn(); };
}

async function engineTurn() {
  if (game.opp === 'boris') return borisTurn();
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
  const novice = noviceOf(g);
  // Beginners know no theory; the two better ones know the first few moves.
  let lan = novice ? (novice >= 4 ? (g.moves.length < (novice - 2) * 4 ? bookMove() : null) : noviceOpening(new Chess(chess.fen()), novice, chess.history()) || (novice > 1 && g.moves.length < novice * 3 ? bookMove() : null)) : trainMove() || bookMove();
  let fromBook = !!lan;
  let info = { score: null, changes: 0 };
  if (!lan && novice) {
    try { lan = await novicePick(new Chess(chess.fen()), novice); } catch (e) { console.warn(e); lan = null; }
    if (token !== turnToken) return;
  } else if (!lan) {
    let search = clamp(avg * (human ? 0.25 : 0.3), 300, human ? 2500 : 1500);
    if (remaining < 15000) search = Math.min(search, Math.max(remaining * 0.08, Math.min(300, remaining * 0.3)));
    try { info = await runEngine(g.opp, posCommand(g, g.moves), search); } catch (e) { info = { best: null, score: null, changes: 0 }; }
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
      return endGame(g.me === 'w' ? '1-0' : '0-1', `${oppName(g)} נכנע`);
    }
  }

  if (paceMul(g.pace) > 0) {   // read again here, so a change made during the search already counts
    const total = humanThinkTime(g, {
      avg, fromBook, remaining,
      forced: legal.length === 1,
      recapture: !!(prev && prev.captured && prev.to === mv.to),
      changes: info.changes,
    });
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
      const held = chess.get(drag.sq);
      const g = inPark() ? park.pieceImage(held.color === 'w' ? held.type.toUpperCase() : held.type) : img.cloneNode();
      g.className = inPark() ? 'ghost pix' : 'ghost';
      if (inPark()) park.lift(drag.sq);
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
    if (park) park.lift(null);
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
  if (!game || game.over || game.drill || chess.turn() !== game.me) return;
  if (game.moves.length - game.lastOffer < 10) return toast('אפשר להציע תיקו שוב בעוד כמה מהלכים');
  game.lastOffer = game.moves.length;
  const s = game.lastScore;
  const accept = s !== null && game.moves.length >= 40 && (s <= -150 || (Math.abs(s) <= 30 && game.moves.length >= 60));
  if (accept) endGame('1/2-1/2', 'תיקו בהסכמה');
  else toast(`${oppName(game)} דוחה את הצעת התיקו`);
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

let shownLen = -1;
function renderBoard() {
  const c = review ? review.chess : chess;       // while analysing, the board shows the reviewed position
  const hist = c.history({ verbose: true });
  const last = hist[hist.length - 1];
  // a move just made slides from its square (not a dragged one, and not where the pixel scene animates it itself)
  const slide = !review && hist.length === shownLen + 1 && performance.now() >= suppressClickUntil && (!inPark() || store.prefs.plainPieces);
  if (!review) shownLen = hist.length;
  const targets = selected && !review ? c.moves({ square: selected, verbose: true }) : [];
  const best = review && review.bestSquares ? review.bestSquares : [];
  let checkSq = null;
  if (c.inCheck()) {
    for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === c.turn()) checkSq = p.square;
  }
  for (const sq in sqEls) {
    const el = sqEls[sq];
    const p = c.get(sq);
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
        if (slide && last && sq === last.to && img.animate) {
          const a = sqEls[last.from].getBoundingClientRect(), b = el.getBoundingClientRect();
          el.style.zIndex = 5;
          img.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }).onfinish = () => { el.style.zIndex = ''; };
        }
      }
      el.dataset.p = want;
    }
    const t = targets.find((m) => m.to === sq);
    el.classList.toggle('last', !!last && !best.length && (last.from === sq || last.to === sq));
    el.classList.toggle('best', best.includes(sq));
    el.classList.toggle('sel', !review && selected === sq);
    el.classList.toggle('tgt', !!t);
    el.classList.toggle('cap', !!t && !!p);
    el.classList.toggle('chk', checkSq === sq);
  }
  if (inPark()) park.setPosition(c.fen().split(' ')[0], game.me === 'b');
}

function renderMoves() {
  const hist = chess.history();
  const cur = review ? review.idx : hist.length;
  let html = '';
  hist.forEach((san, i) => {
    if (i % 2 === 0) html += `<span class="n">${i / 2 + 1}.</span>`;
    const mark = review && review.marks[i + 1] ? ` m-${review.marks[i + 1]}` : '';
    html += `<span data-ply="${i + 1}" class="${i + 1 === cur ? 'cur' : ''}${mark}">${esc(san)}</span>`;
  });
  const el = $('moves');
  el.innerHTML = html || '<span class="n">המשחק עוד לא התחיל</span>';
  const now = el.querySelector('.cur');
  if (review && now) now.scrollIntoView({ block: 'nearest', inline: 'center' });
  else { el.scrollLeft = el.scrollWidth; el.scrollTop = el.scrollHeight; }
}

function renderSides() {
  if (!game) return;
  const m = byId[game.opp];
  $('topName').innerHTML = game.park ? `${oppName(game)} <span class="num">(${m.elo})</span>` : m.elo ? `<span class="ltr">${esc(m.name)}</span> <span class="num">(${eloOf(game)})</span>` : esc(m.name);
  $('botName').innerHTML = `אתה <span class="num">(${store.rating})</span>`;
  const engToMove = !game.over && chess.turn() === engColor();
  const top = $('topNote');
  top.textContent = game.over ? '' : engToMove ? 'חושב' : game.drill ? (GOAL_LABEL[game.drill.goal] || 'משחק חופשי') : rankOf(m.elo);
  top.classList.toggle('thinking', engToMove);
  $('botNote').textContent = game.over ? '' : game.park && !game.place ? (game.me === 'w' ? 'לבן · משחק בפארק' : 'שחור · משחק בפארק') : game.drill ? (game.me === 'w' ? 'לבן · ' : 'שחור · ') + game.drill.title : game.train ? 'שחור · אימון: ההגנה ההודית של המלך' : (game.rated ? (game.me === 'w' ? 'לבן · משחק מדורג' : 'שחור · משחק מדורג') : (game.me === 'w' ? 'לבן · משחק ידידותי' : 'שחור · משחק ידידותי'));
  if (inPark()) park.setThinking(engToMove);
  renderClocks();
}

function renderClocks() {
  if (!game) return;
  const show = hasClock();
  $('topClock').hidden = $('botClock').hidden = !show;
  $('parkClockTop').hidden = $('parkClockBot').hidden = !show || !inPark();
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
    if (game.park) $(id === 'topClock' ? 'parkClockTop' : 'parkClockBot').textContent = fmtClock(ms);
  }
}

function renderStatus() {
  $('btnAnalyze').hidden = !game.over || !!review;
  $('btnGameSettings').hidden = !!game.over;
  $('btnCloseHere').hidden = !!game.over;
  $('gameActions').hidden = !!review;
  $('reviewBar').hidden = !review;
  if (review) return renderReview();
  let text = '';
  if (game.over) {
    const o = game.over;
    text = (o.myScore === 1 ? 'ניצחת' : o.myScore === 0 ? 'הפסדת' : 'תיקו') + ' · ' + o.reason;
  } else if (chess.inCheck()) text = chess.turn() === game.me ? 'שח! תורך' : 'שח';
  else text = chess.turn() === game.me ? 'תורך' : '';
  $('status').textContent = text;
  const myTurn = !game.over && chess.turn() === game.me;
  $('btnDraw').disabled = !myTurn || !!game.drill;
  $('btnResign').disabled = !!game.over;
  $('btnUndo').disabled = !!game.over || game.moves.length < (myTurn ? 2 : 1);
}

function renderAll() { renderBoard(); renderMoves(); renderSides(); renderStatus(); }

function showDrillResult() {
  const o = game.over, dr = game.drill;
  const any = (lines) => lines[Math.floor(Math.random() * lines.length)];
  const resigned = o.reason === 'כניעה';
  let head, line;
  if (!dr.goal) {
    head = o.myScore === 1 ? 'ניצחון' : o.myScore === 0 ? 'הפסד' : 'תיקו';
    line = any(['משחק יפה. נשחק עוד אחד?', 'הבאת עמדה מעניינת. יש לך עוד כאלה?']);
  } else if (resigned) {
    head = 'נכנעת';
    line = any(['נכנעת? עוד לא הספקתי להתחמם.', 'כניעה היא לא הוכחה. חוזרים לעמדה?', 'כבר? חשבתי שנשב כאן עד הערב.']);
  } else if (dr.success && !dr.failed) {
    head = 'הוכחת את זה';
    line = dr.goal === 'win'
      ? any(['טוב, טוב. הפעם היה לך מזל. יש לי עוד עמדה בשבילך.', 'הממ. כנראה הזזתי את המלך לא נכון במסע השלישי. שוב?', 'בסדר, זה מנצח. אבל רק כשמשחקים מדויק.'])
      : any(['מזל של מתחילים.', 'תיקו?! לא האמנתי שתחזיק יותר מעשרה מסעים.', 'טוב, אז זה תיקו. אף פעם לא אמרתי אחרת.']);
  } else if (dr.success) {
    head = 'הגעת לתוצאה, עם עזרה';
    line = any(['אני חושב שאתה משתמש בשיטות של הנס ניימן.', 'זה נספר רק אם לא טועים בדרך. שוב?', 'ראיתי את המסע ההוא. גם אתה ראית. שוב, ונקי הפעם.']);
  } else if (dr.goal === 'win' && o.reason === 'פט') {
    head = 'פט';
    line = any(['פט! מאה פעם ראיתי את זה, ועכשיו מאה ואחת.', 'פט. המלך שלי מודה לך מקרב לב.']);
  } else if (dr.goal === 'win' && o.myScore === 0.5) {
    head = 'בוריס צדק הפעם';
    line = any(['תיקו. בדיוק כמו שאמרתי.', 'אמרתי לך שזה תיקו. רוצה לנסות שוב?']);
  } else if (dr.goal === 'win') {
    head = 'בוריס ניצח';
    line = any(['באת לנצח וקיבלת מט. זה אפילו יותר טוב ממה שהבטחתי.', 'לזה אפילו אני לא ציפיתי.']);
  } else {
    head = 'בוריס צדק הפעם';
    line = any(['אמרתי לך שזה מנצח. הטכניקה שלי עוד במקומה.', 'נשברת. קורה לטובים ביותר, וגם לך.']);
  }
  if (inPark()) park.say(line);
  const spec = dr.id ? DRILLS.find((x) => x.id === dr.id) : { title: dr.title, fen: game.fen, me: game.me };
  const veil = openSheet(`<h2 class="result-big">${head}</h2>
    <p class="sub">${esc(dr.title)} · ${esc(o.reason)}</p>
    <p class="sub">בוריס: "${esc(line)}"</p>
    <div class="row"><button class="btn primary" data-a="again" type="button">לנסות שוב</button><button class="btn" data-a="room" type="button">לחדר הסיומים</button></div>
    <div class="row"><button class="btn" data-a="review" type="button">ניתוח המשחק</button><button class="btn" data-a="club" type="button">למועדון</button></div>`);
  veil.querySelector('[data-a=again]').onclick = () => { veil.remove(); startBoris(spec); };
  veil.querySelector('[data-a=room]').onclick = () => { veil.remove(); leaveGame(); openBoris(); };
  veil.querySelector('[data-a=review]').onclick = () => { veil.remove(); startReview(); };
  veil.querySelector('[data-a=club]').onclick = () => { veil.remove(); leaveGame(); };
}

function showResult() {
  clearTimeout(finaleTimer);
  finaleTimer = null;
  if (!game || !game.over) return;
  if (game.drill) return showDrillResult();
  const o = game.over, m = byId[game.opp];
  const head = o.myScore === 1 ? 'ניצחון' : o.myScore === 0 ? 'הפסד' : 'תיקו';
  const d = o.delta;
  const tr = game.train;
  const rating = game.park && !game.place
    ? '<p class="sub">משחק ידידותי בפארק. הדירוג לא השתנה.</p>'
    : tr
    ? (tr.reached && tr.played
      ? `<p class="sub">הלבן שיחק: <b>${esc(kidSystem(tr.system).label)}</b>. המשחק נרשם ביומן האימון.</p>`
      : tr.reached
      ? `<p class="sub">הלבן התכוון לשיטה "${esc(kidSystem(tr.system).label)}" אבל נאלץ לסטות ממנה, ולכן המשחק לא נרשם ביומן.</p>`
      : '<p class="sub">המשחק לא הגיע למבנה של ההגנה ההודית של המלך (פרש f6, רגלי g6, רץ g7, רגלי d6), ולכן לא נרשם ביומן.</p>')
    : d === null
    ? '<p class="sub">משחק ידידותי, הדירוג לא השתנה.</p>'
    : `<p class="sub">הדירוג שלך: <b class="num">${store.rating}</b> <span class="delta num ${d >= 0 ? 'up' : 'down'}">(${d >= 0 ? '+' : ''}${d})</span></p>`;
  const veil = openSheet(`<h2 class="result-big">${head}</h2>
    <p class="sub">מול <span class="ltr">${esc(oppName(game))}</span> · ${esc(o.reason)} · <span class="num">${o.result}</span></p>${rating}
    <div class="row"><button class="btn primary" data-a="again" type="button">משחק חוזר</button><button class="btn" data-a="club" type="button">למועדון</button></div>
    <div class="row"><button class="btn" data-a="review" type="button">ניתוח המשחק</button><button class="btn" data-a="pgn" type="button">העתקת המשחק (PGN)</button></div>`);
  veil.querySelector('[data-a=again]').onclick = () => { veil.remove(); if (game.park) openPark(game.place); else if (game.train) openTraining(); else openSetup(m.id); };
  veil.querySelector('[data-a=club]').onclick = () => { veil.remove(); leaveGame(); };
  veil.querySelector('[data-a=review]').onclick = () => { veil.remove(); startReview(); };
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

/* ---------------------------------------------------------------- review */

// Chance of winning (0-100) for a centipawn score, the usual logistic curve.
const winPct = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const MARK_LABEL = { blunder: 'טעות גסה', mistake: 'טעות', inaccuracy: 'אי-דיוק' };
function evalText(ev) {
  if (!ev) return '';
  if (ev.mate !== null && ev.mate !== undefined) return ev.mate === 0 ? '#' : '#' + Math.abs(ev.mate) + (ev.mate > 0 ? ' ללבן' : ' לשחור');
  return (ev.cp > 0 ? '+' : ev.cp < 0 ? '−' : '') + (Math.abs(ev.cp) / 100).toFixed(1);
}

function startReview() {
  if (!game || !game.over || review) return;
  closeSheets();
  const lans = game.moves.slice();
  review = { lans, sans: chess.history(), idx: lans.length, evals: new Array(lans.length + 1).fill(null), marks: {}, done: 0, chess: startChess(game), bestSquares: null };
  reviewGo(review.idx);
  runReview(review);
}

function endReview() {
  if (!review) return;
  review = null;
  stopStrong();
}

async function runReview(r) {
  const c = startChess(game);
  for (let i = 0; i <= r.lans.length; i++) {
    if (i > 0) c.move(lanMove(r.lans[i - 1]));
    let ev;
    if (c.isCheckmate()) ev = { cp: c.turn() === 'w' ? -10000 : 10000, mate: 0, best: null, bestSan: null };
    else if (c.isStalemate() || c.isInsufficientMaterial()) ev = { cp: 0, mate: null, best: null, bestSan: null };
    else {
      let res;
      try { res = await evaluate(posCommand(game, r.lans.slice(0, i)), 350); }
      catch (e) { if (review === r) { r.failed = true; renderReview(); } return; }
      if (review !== r) return;
      const sign = c.turn() === 'w' ? 1 : -1;          // the engine scores for the side to move; keep White's view
      const sc = res.score || { type: 'cp', value: 0 };
      const cp = sc.type === 'mate' ? Math.sign(sc.value) * (10000 - Math.abs(sc.value)) : sc.value;
      let bestSan = null;
      try { bestSan = new Chess(c.fen()).move(lanMove(res.best)).san; } catch (e) {}
      ev = { cp: sign * cp, mate: sc.type === 'mate' ? sign * sc.value : null, best: res.best, bestSan };
    }
    r.evals[i] = ev;
    r.done = i + 1;
    if (i > 0 && r.evals[i - 1]) {
      // how much of the mover's winning chances the move gave away
      const mover = i % 2 === 1 ? 1 : -1;
      const loss = winPct(mover * r.evals[i - 1].cp) - winPct(mover * ev.cp);
      if (r.lans[i - 1] !== r.evals[i - 1].best) {
        if (loss >= 15) r.marks[i] = 'blunder'; else if (loss >= 10) r.marks[i] = 'mistake'; else if (loss >= 5) r.marks[i] = 'inaccuracy';
      }
    }
    if (i % 4 === 0 || i === r.lans.length) { renderMoves(); renderReview(); }
  }
}

function reviewGo(idx) {
  if (!review) return;
  review.idx = clamp(idx, 0, review.lans.length);
  review.bestSquares = null;
  const c = startChess(game);
  for (let i = 0; i < review.idx; i++) c.move(lanMove(review.lans[i]));
  review.chess = c;
  renderBoard(); renderMoves(); renderStatus();
}

// Shows the position before the current move with the engine's preferred move marked.
function reviewToggleBest() {
  if (!review || review.idx === 0) return;
  const before = review.evals[review.idx - 1];
  if (!before || !before.best) return;
  if (review.bestSquares) return reviewGo(review.idx);
  const c = startChess(game);
  for (let i = 0; i < review.idx - 1; i++) c.move(lanMove(review.lans[i]));
  review.chess = c;
  review.bestSquares = [before.best.slice(0, 2), before.best.slice(2, 4)];
  renderBoard(); renderStatus();
}

function renderReview() {
  const r = review, n = r.lans.length, i = r.idx;
  // status line for the move on the board
  let text = game.fen ? 'עמדת המוצא' : 'עמדת הפתיחה';
  if (i > 0) {
    const no = Math.floor((i - 1) / 2) + 1;
    text = `<span class="ltr">${no}${i % 2 === 1 ? '.' : '…'} ${esc(r.sans[i - 1])}</span>`;
    if (r.marks[i]) text += ` · <b class="m-${r.marks[i]}">${MARK_LABEL[r.marks[i]]}</b>`;
    const before = r.evals[i - 1];
    if (before && before.bestSan && before.best !== r.lans[i - 1] && (r.marks[i] || r.bestSquares)) text += ` · עדיף <span class="ltr">${esc(before.bestSan)}</span>`;
  }
  if (r.evals[i]) text += ` · הערכה <span class="num">${evalText(r.evals[i])}</span>`;
  if (r.bestSquares) text = 'העמדה לפני המסע, והמסע העדיף מסומן · ' + text;
  $('status').innerHTML = text;
  $('rvBest').disabled = !(i > 0 && r.evals[i - 1] && r.evals[i - 1].best && r.evals[i - 1].best !== r.lans[i - 1]);
  $('rvBest').textContent = r.bestSquares ? 'חזרה למסע ששוחק' : 'המסע העדיף';

  // evaluation graph: White's winning chances over the game
  const pts = [];
  for (let k = 0; k <= n; k++) if (r.evals[k]) pts.push([n ? (k / n) * 100 : 0, 30 - winPct(r.evals[k].cp) * 0.3]);
  let svg = '<rect x="0" y="0" width="100" height="30" class="g-bg"/><line x1="0" y1="15" x2="100" y2="15" class="g-mid"/>';
  if (pts.length > 1) {
    const line = pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
    svg += `<polygon class="g-area" points="0,30 ${line} ${pts[pts.length - 1][0].toFixed(2)},30"/><polyline class="g-line" points="${line}"/>`;
  }
  for (const k in r.marks) if (r.marks[k] === 'blunder' && r.evals[k]) svg += `<circle class="g-dot" cx="${((k / n) * 100).toFixed(2)}" cy="${(30 - winPct(r.evals[k].cp) * 0.3).toFixed(2)}" r="0.9"/>`;
  if (n) svg += `<line class="g-cur" x1="${((i / n) * 100).toFixed(2)}" y1="0" x2="${((i / n) * 100).toFixed(2)}" y2="30"/>`;
  $('evalGraph').innerHTML = svg;

  // summary
  const sum = $('reviewSummary');
  if (r.failed) sum.textContent = 'מנוע הניתוח לא נטען. בדוק את החיבור לרשת ונסה שוב.';
  else if (r.done <= n) sum.innerHTML = `מנתח… <span class="num">${r.done}/${n + 1}</span>`;
  else {
    const count = (mine) => {
      const t = { blunder: 0, mistake: 0, inaccuracy: 0 };
      for (const k in r.marks) if (((k % 2 === 1) === (game.me === 'w')) === mine) t[r.marks[k]]++;
      return `<span class="num">${t.blunder}</span> טעויות גסות · <span class="num">${t.mistake}</span> טעויות · <span class="num">${t.inaccuracy}</span> אי-דיוקים`;
    };
    sum.innerHTML = `אתה: ${count(true)}<br>${esc(oppName(game))}: ${count(false)}`;
  }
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
    resume.innerHTML = `חזרה למשחק הפתוח מול <span class="ltr">${esc(oppName(store.game))}</span> (מהלך <span class="num">${Math.floor(store.game.moves.length / 2) + 1}</span>)`;
  } else resume.hidden = true;
  $('btnCloseGame').hidden = resume.hidden;
  const solved = DRILLS.filter((x) => store.boris[x.id] && store.boris[x.id].solved).length;
  $('borisScore').innerHTML = `הוכחת <span class="num">${solved}/${DRILLS.length}</span>`;
  renderHall();
  $('youths').innerHTML = YOUTHS.map((m) => {
    const r = store.records[m.id];
    return `<button class="youth" type="button" data-id="${m.id}"><img class="face" src="${faces[m.id] || (faces[m.id] = faceIcon(m.id))}" alt=""><span class="name">${esc(m.name)}</span><span class="rank">${esc(m.desc)}</span><span class="score"><span class="num">${NOVICES[((store.prefs.youthLevel || {})[m.id] || m.novice) - 1].elo}</span>${r ? ' · ' : ''}${r ? `<span class="num">+${r.w} =${r.d} −${r.l}</span>` : ''}</span></button>`;
  }).join('');
}

// The games hall: one slider instead of a card per opponent.
function hallOpp() {
  if (byId[store.prefs.hallOpp] && store.prefs.hallOpp !== 'boris') return byId[store.prefs.hallOpp];
  return MEMBERS.reduce((best, m) => (Math.abs(m.elo - store.rating) < Math.abs(best.elo - store.rating) ? m : best));
}
const faces = {};
function renderHall() {
  const m = hallOpp();
  const r = store.records[m.id];
  $('hallRange').max = MEMBERS.length - 1;
  $('hallRange').value = MEMBERS.indexOf(m);
  $('hallCard').dataset.id = m.id;
  $('hallCard').innerHTML = `<span class="elo num">${m.elo}</span>
    <span><span class="name">${esc(m.name)}</span><br><span class="rank">${m.novice ? esc(m.desc) : rankOf(m.elo)}</span></span>
    <span class="score">${r ? `<span class="num">+${r.w} =${r.d} −${r.l}</span>` : 'טרם נפגשתם'}<br><b>לשחק</b></span>`;
}

function openSetup(id) {
  const m = byId[id];
  const v = { color: store.prefs.color, tc: store.prefs.tc, pace: store.prefs.pace, volume: store.prefs.volume };
  if (m.scene) v.level = String((store.prefs.youthLevel || {})[id] || m.novice);
  const open = store.game && !store.game.over;
  const veil = openSheet(`<h2>משחק מול <span class="ltr">${esc(m.name)}</span></h2>
    <p class="sub">${m.novice ? `${esc(m.desc)} · דירוג משוער <span class="num">${m.elo}</span>` : `${rankOf(m.elo)} · דירוג <span class="num">${m.elo}</span> · מנוע <span class="ltr">${esc(m.name)} ${esc(m.ver)}</span>`}</p>
    ${m.scene ? `<div class="field"><span>רמת המשחק</span>${seg('level', NOVICES.map((n) => ({ id: String(n.novice), label: String(n.elo) })), v.level)}</div>` : ''}
    <div class="field"><span>הצבע שלך</span>${seg('color', [{ id: 'w', label: 'לבן' }, { id: 'b', label: 'שחור' }, { id: 'random', label: 'הגרלה' }], v.color)}</div>
    <div class="field"><span>קצב המשחק (דקות + תוספת שניות למהלך)</span>${seg('tc', TIME_CONTROLS, v.tc)}</div>
    <div class="field"><span>קצב התגובה של היריב</span>${seg('pace', PACES, v.pace)}</div>
    ${open ? '<p class="sub" style="margin:0">יש משחק פתוח. משחק חדש יסגור אותו בלי תוצאה.</p>' : ''}
    <div class="row"><button class="btn" data-a="cancel" type="button">ביטול</button><button class="btn primary" data-a="go" type="button">התחלת המשחק</button></div>`);
  wireSegs(veil, v);
  veil.querySelector('[data-a=cancel]').onclick = () => veil.remove();
  veil.querySelector('[data-a=go]').onclick = () => {
    closeSheets();
    if (m.scene) { store.prefs.youthLevel = { ...(store.prefs.youthLevel || {}), [id]: +v.level }; }
    newGame(id, v);
  };
}

function openTraining() {
  const v = { system: store.prefs.trainSystem, opp: byId[store.prefs.trainOpp] && !byId[store.prefs.trainOpp].novice ? store.prefs.trainOpp : 'cinnamon', tc: store.prefs.tc, pace: store.prefs.pace };
  const systems = [{ id: 'any', label: 'אקראי' }, { id: 'least', label: 'הכי פחות ששיחקתי' }, ...KID_SYSTEMS];
  if (!systems.some((x) => x.id === v.system)) v.system = 'any';
  const log = KID_SYSTEMS.filter((x) => store.training.kid[x.id]).map((x) => {
    const r = store.training.kid[x.id];
    const games = r.n === 1 ? 'משחק אחד' : `<span class="num">${r.n}</span> משחקים`;
    return `<li>${esc(x.label)}: ${games}, <span class="num">+${r.w} =${r.d} −${r.l}</span></li>`;
  }).join('');
  const open = store.game && !store.game.over;
  const veil = openSheet(`<h2>אימון: ההגנה ההודית של המלך</h2>
    <p class="sub">אתה בשחור. בנה את המערך: <span class="ltr">Nf6, g6, Bg7, d6</span> והצרחה. הלבן פותח ב-<span class="ltr">d4</span> ונבנה מולך באחת השיטות. המשחק ידידותי ולא משפיע על הדירוג.</p>
    <div class="field"><span>שיטת הלבן</span>${seg('system', systems, v.system)}</div>
    <div class="field"><span>יריב האימון, לפי מד כושר</span>${seg('opp', ENGINES.map((m) => ({ id: m.id, label: String(m.elo) })), v.opp)}</div>
    <div class="field"><span>קצב המשחק (דקות + תוספת שניות למהלך)</span>${seg('tc', TIME_CONTROLS, v.tc)}</div>
    <div class="field"><span>קצב התגובה של היריב</span>${seg('pace', PACES, v.pace)}</div>
    <div class="credits"><b>יומן האימון</b>${log ? `<ul>${log}</ul>` : '<span>עוד לא שיחקת משחק אימון.</span>'}</div>
    ${open ? '<p class="sub" style="margin:0">יש משחק פתוח. משחק חדש יסגור אותו בלי תוצאה.</p>' : ''}
    <div class="row"><button class="btn" data-a="cancel" type="button">ביטול</button><button class="btn primary" data-a="go" type="button">התחלת האימון</button></div>`);
  wireSegs(veil, v);
  veil.querySelector('[data-a=cancel]').onclick = () => veil.remove();
  veil.querySelector('[data-a=go]').onclick = () => { closeSheets(); newGame(v.opp, { ...v, train: true }); };
}

function openBoris() {
  const drills = DRILLS.map((x) => {
    const r = store.boris[x.id];
    const state = r && r.solved ? `הוכח <span class="num">${r.solved}/${r.tries}</span>` : r ? `<span class="num">${r.tries}</span> ניסיונות` : 'טרם ניסית';
    return `<button class="pick" type="button" data-drill="${x.id}"><span><b>${esc(x.title)}</b><br><small>${x.goal === 'win' ? 'לנצח' : 'להחזיק תיקו'} · אתה ב${x.me === 'w' ? 'לבן' : 'שחור'}</small></span><small>${state}</small></button>`;
  }).join('');
  const mine = store.positions.map((p, i) =>
    `<div class="row"><button class="pick" style="flex:1" type="button" data-pos="${i}"><span><b>${esc(p.name)}</b><br><small class="num">${esc(p.date)}</small></span><small>אתה ב${p.me === 'w' ? 'לבן' : 'שחור'}</small></button><button class="btn" style="flex:0 0 auto" type="button" data-del="${i}" aria-label="מחיקת העמדה">✕</button></div>`).join('');
  const veil = openSheet(`<h2>חדר הסיומים של בוריס</h2>
    <p class="sub">בוריס תמיד בטוח שהוא צודק. עליך להוכיח על הלוח שהוא טועה. אם מסע שלך מקלקל את העמדה, הוא יגיד לך מיד.</p>
    <div class="picks">${drills}</div>
    <h3 style="font-size:17px">העמדות שלי</h3>
    <div class="picks">${mine || '<span class="sub" style="margin:0">עוד אין עמדות שמורות. אפשר לסדר עמדה כאן, או לשלוח אחת מלוח הניתוח.</span>'}</div>
    <div class="row"><button class="btn" data-a="close" type="button">סגירה</button><button class="btn primary" data-a="edit" type="button">לסדר עמדה משלי</button></div>`);
  veil.querySelector('[data-a=close]').onclick = () => veil.remove();
  veil.querySelector('[data-a=edit]').onclick = () => { veil.remove(); openEditor(); };
  veil.addEventListener('click', (e) => {
    const dr = e.target.closest('[data-drill]'), pos = e.target.closest('[data-pos]'), del = e.target.closest('[data-del]');
    if (dr) startBoris(DRILLS.find((x) => x.id === dr.dataset.drill));
    else if (pos) { const p = store.positions[+pos.dataset.pos]; startBoris({ title: p.name, fen: p.fen, me: p.me }); }
    else if (del) { store.positions.splice(+del.dataset.del, 1); saveStore(); veil.remove(); openBoris(); }
  });
}

// Checks a position the player set up; returns an error text in Hebrew, or '' when it is playable.
function positionProblem(fen) {
  let c;
  try { c = new Chess(fen); } catch (e) { return 'העמדה לא חוקית. צריך מלך אחד לכל צד, ואין רגלים בשורה הראשונה או האחרונה.'; }
  const kingOf = (color) => { for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === color) return p.square; return null; };
  const waiting = c.turn() === 'w' ? 'b' : 'w';
  if (c.isAttacked && c.isAttacked(kingOf(waiting), c.turn())) return 'המלך של הצד שאינו בתור נמצא בשח. החלף את הצד שבתור או הזז כלי.';
  if (c.isGameOver()) return 'בעמדה הזו המשחק כבר הסתיים.';
  return '';
}

function openEditor(startFen) {
  const board = {};                         // square -> 'wk', 'bp', ...
  const v = { turn: 'w', me: 'w' };
  const load = (fen) => {
    try {
      const c = new Chess(fen);
      for (const k in board) delete board[k];
      for (const row of c.board()) for (const p of row) if (p) board[p.square] = p.color + p.type;
      v.turn = c.turn();
      return true;
    } catch (e) { return false; }
  };
  if (!startFen || !load(startFen)) { board.e1 = 'wk'; board.e8 = 'bk'; }
  let hand = 'wk';
  const fenNow = () => {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let gap = 0;
      for (let f = 0; f < 8; f++) {
        const p = board['abcdefgh'[f] + (r + 1)];
        if (!p) { gap++; continue; }
        if (gap) { out += gap; gap = 0; }
        out += p[0] === 'w' ? p[1].toUpperCase() : p[1];
      }
      if (gap) out += gap;
      if (r) out += '/';
    }
    return `${out} ${v.turn} - - 0 1`;
  };
  const palette = ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'];
  const veil = openSheet(`<h2>לסדר עמדה</h2>
    <p class="sub">בחר כלי מהשורה ואז גע במשבצות כדי להציב אותו. נגיעה במשבצת שכבר מחזיקה את אותו כלי מנקה אותה.</p>
    <div class="ed-board" id="edBoard"></div>
    <div class="ed-pal" id="edPal">${palette.map((p) => `<button type="button" data-h="${p}" aria-label="${p}"><img src="pieces/${p}.svg" alt=""></button>`).join('')}<button type="button" data-h="x" aria-label="מחיקה">✕</button></div>
    <div class="field"><span>מי בתור</span>${seg('turn', [{ id: 'w', label: 'הלבן' }, { id: 'b', label: 'השחור' }], v.turn)}</div>
    <div class="field"><span>אני משחק ב</span>${seg('me', [{ id: 'w', label: 'לבן' }, { id: 'b', label: 'שחור' }], v.me)}</div>
    <div class="field"><span>שם העמדה</span><input type="text" id="edName" maxlength="40" value="עמדה משלי"></div>
    <div class="field"><span>או הדבקת FEN</span><div class="row"><input type="text" id="edFen" style="flex:1;direction:ltr" placeholder="8/8/8/…"><button class="btn" style="flex:0 0 auto" data-a="load" type="button">טעינה</button></div></div>
    <div class="row"><button class="btn" data-a="clear" type="button">ניקוי הלוח</button><button class="btn primary" data-a="go" type="button">לשחק מול בוריס</button></div>`);
  const draw = () => {
    let html = '';
    for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
      const sq = 'abcdefgh'[f] + (r + 1), p = board[sq];
      html += `<button type="button" class="${(f + r) % 2 === 0 ? 'd' : ''}" data-sq="${sq}" aria-label="${sq}">${p ? `<img src="pieces/${p}.svg" alt="">` : ''}</button>`;
    }
    veil.querySelector('#edBoard').innerHTML = html;
    veil.querySelectorAll('#edPal button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.h === hand)));
  };
  wireSegs(veil, v);
  draw();
  veil.querySelector('#edPal').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) { hand = b.dataset.h; draw(); } });
  veil.querySelector('#edBoard').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sq]');
    if (!b) return;
    const sq = b.dataset.sq;
    if (hand === 'x' || board[sq] === hand) delete board[sq];
    else {
      if (hand[1] === 'k') for (const k in board) if (board[k] === hand) delete board[k];   // one king a side
      board[sq] = hand;
    }
    draw();
  });
  veil.querySelector('[data-a=clear]').onclick = () => { for (const k in board) delete board[k]; draw(); };
  veil.querySelector('[data-a=load]').onclick = () => {
    const text = veil.querySelector('#edFen').value.trim();
    if (!text) return;
    if (!load(text.split(' ').length >= 2 ? text : text + ' w - - 0 1')) return toast('ה-FEN לא תקין');
    veil.querySelectorAll('[data-seg=turn] button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === v.turn)));
    draw();
  };
  veil.querySelector('[data-a=go]').onclick = () => {
    const fen = fenNow();
    const problem = positionProblem(fen);
    if (problem) return toast(problem);
    const name = veil.querySelector('#edName').value.trim() || 'עמדה משלי';
    rememberPosition(fen, v.me, name);
    startBoris({ title: name, fen, me: v.me });
  };
}

// From the analysis board: play on from the position shown, against Boris.
function reviewToBoris() {
  if (!review) return;
  const fen = review.chess.fen(), me = game.me;
  const problem = positionProblem(fen);
  if (problem) return toast(problem);
  const no = Math.floor(review.chess.history().length / 2) + 1;
  const name = `מהמשחק מול ${oppName(game)}, מסע ${no}`;
  endReview();
  rememberPosition(fen, me, name);
  startBoris({ title: name, fen, me });
}

function openPark(place) {
  const P = place === 'persia'
    ? { title: 'שולחן באיספהאן', sub: 'חצר ישנה, כיפה כחולה, תה ומשחק אחד. מה שקורה גבוה בשמיים הוא לא המשחק שלנו. המשחק ידידותי ולא משפיע על הדירוג.', level: 'באיזו רמה החכם משחק', pace: 'קצב התגובה של החכם' }
    : { title: 'משחק בפארק', sub: 'שולחן אבן, זקן עם כובע קסקט ומשחק רגיל לגמרי. העונה והשעה מוגרלות בכל משחק. המשחק ידידותי ולא משפיע על הדירוג.', level: 'באיזו רמה הזקן משחק', pace: 'קצב התגובה של הזקן' };
  const v = { opp: byId[store.prefs.parkOpp] && store.prefs.parkOpp !== 'boris' ? store.prefs.parkOpp : 'cinnamon', color: store.prefs.color, tc: store.prefs.tc, pace: store.prefs.pace };
  const open = store.game && !store.game.over;
  const veil = openSheet(`<h2>${P.title}</h2>
    <p class="sub">${P.sub}</p>
    <div class="field"><span>${P.level}</span>${levelPick('opp', v.opp)}</div>
    <div class="field"><span>הצבע שלך</span>${seg('color', [{ id: 'w', label: 'לבן' }, { id: 'b', label: 'שחור' }, { id: 'random', label: 'הגרלה' }], v.color)}</div>
    <div class="field"><span>קצב המשחק (דקות + תוספת שניות למהלך)</span>${seg('tc', TIME_CONTROLS, v.tc)}</div>
    <div class="field"><span>${P.pace}</span>${seg('pace', PACES, v.pace)}</div>
    ${open ? '<p class="sub" style="margin:0">יש משחק פתוח. משחק חדש יסגור אותו בלי תוצאה.</p>' : ''}
    <div class="row"><button class="btn" data-a="cancel" type="button">ביטול</button><button class="btn primary" data-a="go" type="button">לשבת לשולחן</button></div>`);
  wireSegs(veil, v);
  wireLevelPick(veil, v);
  veil.querySelector('[data-a=cancel]').onclick = () => veil.remove();
  veil.querySelector('[data-a=go]').onclick = () => { closeSheets(); newGame(v.opp, { ...v, park: true, place }); };
}

function openGameSettings() {
  if (!game) return;
  const v = { pace: game.pace, volume: store.prefs.volume, pieces: store.prefs.plainPieces ? 'plain' : 'pixel' };
  const veil = openSheet(`<h2>הגדרות המשחק</h2>
    <p class="sub">השינוי חל מיד, גם באמצע המשחק.</p>
    <div class="field"><span>קצב התגובה של היריב</span>${seg('pace', PACES, v.pace)}</div>
    ${sceneOf(game) ? `<div class="field"><span>הכלים בחדרים</span>${seg('pieces', [{ id: 'pixel', label: 'מפוקסלים' }, { id: 'plain', label: 'רגילים' }], v.pieces)}</div>` : ''}
    <div class="row"><button class="btn primary" data-a="ok" type="button">סגירה</button></div>`);
  wireSegs(veil, v);
  veil.addEventListener('click', () => {
    store.prefs.plainPieces = v.pieces === 'plain';
    applyPieces();
    if (game) game.pace = v.pace;
    store.prefs.pace = v.pace;
    saveStore();
  });
  veil.querySelector('[data-a=ok]').onclick = () => veil.remove();
}

function openAbout() {
  openSheet(`<h2>על המועדון</h2>
    <div class="credits">
      <p>היריבים הם מנועי שחמט מתוך האוסף של <a href="https://lucaschess.pythonanywhere.com/" target="_blank" rel="noopener">Lucas Chess</a> (Lucas Monge, רישיון GPL v3), שהומרו לריצה בדפדפן. קוד המקור והשינויים שנעשו בהמרה מפורטים בקובץ README שבמאגר האתר. הדירוגים הם אלה שמופיעים ב-Lucas Chess. בטלפון המנועים מחשבים לאט יותר מבמחשב, ולכן בפועל הם עשויים להיות מעט חלשים יותר.</p>
      <ul>${ENGINES.map((m) => `<li><a class="ltr" href="${m.url}" target="_blank" rel="noopener">${esc(m.name)} ${esc(m.ver)}</a> · <span class="ltr">${esc(m.author)}</span>${m.lic ? ` · <span class="ltr">${m.lic}</span>` : ''}</li>`).join('')}</ul>
      <p>חמשת היריבים המתחילים אינם מנועים של Lucas Chess. אלה תוכניות קטנות שנכתבו לאפליקציה הזאת, והדירוג שלהם הוא הערכה ולא מדידה.</p>
      <p>הכלים הם ערכת Cburnett (Colin M.L. Burnett) כפי שהיא מופצת עם Lucas Chess. ספר הפתיחות הוא fics15 של Lucas Chess, שנבנה ממשחקים של שחקני מועדון. מנוע הניתוח הוא Stockfish בגרסת הדפדפן stockfish.js (רישיון GPL v3). חוקי המשחק: ספריית <span class="ltr">chess.js</span>.</p>
      <p>הדירוג והתוצאות נשמרים בדפדפן הזה בלבד.</p>
    </div>
    <div class="row"><button class="btn primary" data-a="ok" type="button">סגירה</button></div>`).querySelector('[data-a=ok]').onclick = closeSheets;
}

function openRating() {
  const veil = openSheet(`<h2>הדירוג שלך</h2>
    <p class="sub">הזן את מד הכושר שלך. מכאן הוא יתעדכן אחרי כל משחק מדורג.</p>
    <div class="field"><span>דירוג</span><input type="number" id="ratingInput" min="100" max="2800" step="1" value="${store.rating}" inputmode="numeric"></div>
    <div class="row"><button class="btn" data-a="cancel" type="button">ביטול</button><button class="btn primary" data-a="save" type="button">שמירה</button></div>`);
  veil.querySelector('[data-a=cancel]').onclick = () => veil.remove();
  veil.querySelector('[data-a=save]').onclick = () => {
    const n = Math.round(+veil.querySelector('#ratingInput').value);
    if (!(n >= 100 && n <= 2800)) return toast('דירוג בין 100 ל-2800');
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
    endGame(turn === 'w' ? '0-1' : '1-0', turn === game.me ? 'נגמר לך הזמן' : game.park && !game.place ? 'לזקן נגמר הזמן' : `ל-${oppName(game)} נגמר הזמן`);
  }
}

function start(hotData) {
  loadStore(hotData);
  $('board').addEventListener('click', (e) => { if (performance.now() < suppressClickUntil) return; const b = e.target.closest('.sq'); if (b) onSquare(b.dataset.sq); });
  wireDrag();
  $('youths').addEventListener('click', (e) => { const b = e.target.closest('.youth'); if (b) openSetup(b.dataset.id); });
  $('hallCard').addEventListener('click', () => openSetup($('hallCard').dataset.id));
  $('hallRange').addEventListener('input', (e) => { store.prefs.hallOpp = MEMBERS[+e.target.value].id; saveStore(); renderHall(); });
  $('btnResume').onclick = enterGame;
  $('btnAbout').onclick = openAbout;
  $('btnLang').textContent = lang === 'en' ? 'עברית' : 'English';
  $('btnLang').onclick = () => setLang(lang === 'en' ? 'he' : 'en');
  $('btnTrainKid').onclick = openTraining;
  $('btnBoris').onclick = openBoris;
  $('btnPark').onclick = () => openPark();
  $('btnPersia').onclick = () => openPark('persia');
  $('btnParkView').onclick = toggleParkView;
  $('stage').addEventListener('click', () => { if (finaleTimer && performance.now() - finaleStart > 1500) showResult(); });
  // Closing the open game without a result: from the club screen, or from inside the game.
  const askCloseGame = () => {
    const veil = openSheet(`<h2>לסגור את המשחק הפתוח?</h2><p class="sub">המשחק יימחק בלי תוצאה, והדירוג לא ישתנה.</p>
      <div class="row"><button class="btn" data-a="no" type="button">להשאיר</button><button class="btn primary" data-a="yes" type="button">לסגור את המשחק</button></div>`);
    veil.querySelector('[data-a=no]').onclick = () => veil.remove();
    veil.querySelector('[data-a=yes]').onclick = () => { veil.remove(); store.game = null; saveStore(); if (game) leaveGame(); else renderLobby(); };
  };
  $('btnCloseGame').onclick = askCloseGame;
  $('btnCloseHere').onclick = askCloseGame;
  new MutationObserver(syncBack).observe($('dialogs'), { childList: true });
  $('rvBoris').onclick = reviewToBoris;
  $('btnRating').onclick = openRating;
  $('btnDraw').onclick = offerDraw;
  $('btnResign').onclick = resign;
  $('btnUndo').onclick = undo;
  $('btnLeave').onclick = leaveGame;
  $('btnGameSettings').onclick = openGameSettings;
  $('btnAnalyze').onclick = startReview;
  $('rvFirst').onclick = () => reviewGo(0);
  $('rvPrev').onclick = () => reviewGo(review.idx - (review.bestSquares ? 0 : 1));
  $('rvNext').onclick = () => reviewGo(review.idx + 1);
  $('rvLast').onclick = () => reviewGo(review.lans.length);
  $('rvBest').onclick = reviewToggleBest;
  $('rvClose').onclick = () => { endReview(); renderAll(); };
  $('moves').addEventListener('click', (e) => { const sp = e.target.closest('[data-ply]'); if (sp && review) reviewGo(+sp.dataset.ply); });
  $('evalGraph').addEventListener('click', (e) => {
    if (!review) return;
    const box = $('evalGraph').getBoundingClientRect();
    reviewGo(Math.round(((e.clientX - box.left) / box.width) * review.lans.length));
  });
  document.addEventListener('keydown', (e) => {
    if (!review) return;
    if (e.key === 'ArrowLeft') reviewGo(review.idx - 1); else if (e.key === 'ArrowRight') reviewGo(review.idx + 1);
  });
  bookReady = loadBook('book/fics15.bin');
  setInterval(tick, 100);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveStore(); });
  window.claude?.hot?.snapshot?.(() => store);
  window.__club = { fen: () => chess.fen(), ending: (k) => park && park.ending(k) };   // hooks used by the automated tests
  renderLobby();
}

if (window.claude?.hot?.ready) window.claude.hot.ready((d) => start(d));
else start(window.claude?.hot?.data);
