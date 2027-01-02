// Beginner opponents. They are not engines from Lucas Chess: each is a tiny search written
// for this app, weak on purpose, so that someone who has just learned the moves has a fair game.
// pick(chess, level) gets a chess.js position and answers a move as "e2e4" (or null if none).

const VAL = { p: 100, n: 300, b: 320, r: 500, q: 900, k: 0 };
const LEVELS = {
  1: { depth: 0 },                                        // moves pieces; takes something now and then
  2: { depth: 0, greedy: 0.75, mate: 0.5 },               // grabs whatever can be taken
  3: { depth: 2, noise: 120, slip: 0.28 },                // counts material, often forgets
  4: { depth: 2, noise: 55, slip: 0.1, place: true },     // develops pieces, sometimes slips
  5: { depth: 3, noise: 22, slip: 0.04, place: true },    // sees a simple tactic
};

// The search uses the quick inner move list of chess.js (squares are numbers there: file = sq & 15, row = sq >> 4).
const name = (sq) => 'abcdefgh'[sq & 15] + (8 - (sq >> 4));
const lan = (m) => name(m.from) + name(m.to) + (m.promotion || '');
const any = (list) => list[Math.floor(Math.random() * list.length)];
const pause = () => new Promise((r) => setTimeout(r, 0));

// Where a piece likes to stand, very roughly. file and rank are 0..7, rank counted from the piece's own side.
function place(type, file, rank) {
  const centre = 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5));   // 0 at the edge, 3 in the middle
  if (type === 'n') return centre * 12 - (rank === 0 ? 18 : 0);
  if (type === 'b') return centre * 7 - (rank === 0 ? 14 : 0);
  if (type === 'p') return rank * 6 + (file >= 2 && file <= 5 ? centre * 8 : 0);
  if (type === 'q') return rank === 0 ? 0 : -4;                                  // do not rush the queen out
  if (type === 'k') return rank === 0 ? (file <= 2 || file >= 6 ? 30 : 0) : -30 * rank;
  return 0;
}

// The position's worth for the side to move.
function worth(chess, usePlace) {
  let total = 0;
  const board = chess._board;
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = board[sq];
    if (!p) continue;
    let v = VAL[p.type];
    if (usePlace) v += place(p.type, sq & 15, p.color === 'w' ? 7 - (sq >> 4) : sq >> 4);
    total += p.color === 'w' ? v : -v;
  }
  return chess._turn === 'w' ? total : -total;
}

function search(chess, depth, alpha, beta, usePlace, ply) {
  if (depth === 0) return worth(chess, usePlace);
  const moves = chess._moves();
  if (!moves.length) return chess.isCheck() ? -100000 + ply : 0;
  moves.sort((a, b) => (b.captured ? VAL[b.captured] : 0) - (a.captured ? VAL[a.captured] : 0));
  let best = -Infinity;
  for (const m of moves) {
    chess._makeMove(m);
    const score = -search(chess, depth - 1, -beta, -alpha, usePlace, ply + 1);
    chess._undoMove();
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

// Does this move give mate?
function mates(chess, m) {
  chess._makeMove(m);
  const yes = chess._moves().length === 0 && chess.isCheck();
  chess._undoMove();
  return yes;
}

export async function pick(chess, level) {
  const cfg = LEVELS[level] || LEVELS[1];
  const moves = chess._moves();
  if (!moves.length) return null;
  if (moves.length === 1) return lan(moves[0]);

  if (!cfg.depth) {
    if (cfg.mate && Math.random() < cfg.mate) {
      const mate = moves.find((m) => mates(chess, m));
      if (mate) return lan(mate);
    }
    const takes = moves.filter((m) => m.captured);
    if (takes.length && Math.random() < (cfg.greedy || 0.3)) {
      if (!cfg.greedy) return lan(any(takes));
      const top = Math.max(...takes.map((m) => VAL[m.captured]));
      return lan(any(takes.filter((m) => VAL[m.captured] === top)));
    }
    return lan(any(moves));
  }

  const scored = [];
  for (const m of moves) {
    chess._makeMove(m);
    const exact = -search(chess, cfg.depth - 1, -Infinity, Infinity, cfg.place, 1);
    chess._undoMove();
    // A forced mate is never blurred: even a beginner plays the mate he sees.
    const blur = Math.abs(exact) > 50000 ? 0 : (Math.random() * 2 - 1) * cfg.noise;
    scored.push({ m, score: exact + blur });
    await pause();                      // lets the clock and the screen keep running
  }
  scored.sort((a, b) => b.score - a.score);
  if (Math.random() < cfg.slip && scored[0].score < 50000) {
    // A slip: any move from the better half, not the best one.
    const pool = scored.slice(1, Math.max(2, Math.ceil(scored.length / 2)));
    return lan(any(pool).m);
  }
  return lan(scored[0].m);
}

// A beginner's opening book: a few first moves a child learns, including the early queen raid.
// Key: the moves played so far; value: replies to pick from (a move listed twice is twice as likely).
const FIRST_MOVES = {
  '': ['e4', 'e4', 'd4', 'Nf3'],
  'e4': ['e5', 'e5', 'd5', 'c5'], 'd4': ['d5', 'd5', 'Nf6'], 'Nf3': ['d5', 'Nf6'], 'c4': ['e5', 'Nf6'],
  'e4 e5': ['Nf3', 'Nf3', 'Bc4', 'Qh5'], 'e4 c5': ['Nf3', 'Nc3'], 'e4 d5': ['exd5'], 'e4 e6': ['d4'], 'e4 c6': ['d4'],
  'd4 d5': ['c4', 'Nf3', 'Bf4'], 'd4 Nf6': ['c4', 'Nf3'],
  'e4 e5 Nf3': ['Nc6', 'Nc6', 'Nf6', 'd6'], 'e4 e5 Bc4': ['Nc6', 'Nf6', 'Bc5'], 'e4 e5 Qh5': ['Nc6', 'Nc6', 'Nf6'], 'e4 e5 Nc3': ['Nf6', 'Nc6'],
  'e4 d5 exd5': ['Qxd5'], 'd4 d5 c4': ['e6', 'c6', 'dxc4'], 'd4 d5 Nf3': ['Nf6'], 'd4 d5 Bf4': ['Nf6'],
  'e4 e5 Nf3 Nc6': ['Bc4', 'Bc4', 'Bb5', 'd4'], 'e4 e5 Bc4 Nc6': ['Qh5', 'Nf3', 'Qf3'], 'e4 e5 Qh5 Nc6': ['Bc4'], 'e4 e5 Bc4 Bc5': ['Qh5', 'Nf3'],
  'e4 e5 Nf3 Nf6': ['Nxe5', 'Nc3'], 'e4 e5 Nf3 d6': ['d4', 'Bc4'], 'e4 d5 exd5 Qxd5': ['Nc3'],
};
const BOOK_PLIES = { 2: 6, 3: 9 };      // how far each level knows it; level 1 knows nothing, 4 and 5 use the real book

// history: the game so far in short notation (chess.history()). Answers a move as "e2e4", or null.
export function opening(chess, level, history) {
  if (!(history.length < (BOOK_PLIES[level] || 0))) return null;
  const list = FIRST_MOVES[history.join(' ')];
  if (!list) return null;
  try { const m = chess.move(any(list)); return m.from + m.to + (m.promotion || ''); } catch (e) { return null; }
}
