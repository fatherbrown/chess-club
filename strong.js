// The strong engine (Stockfish, single-threaded "lite" build), used for analysis and for
// opponents that must defend accurately. Unlike the club members' engines it stays loaded
// and answers one request at a time over the usual UCI text protocol.
let worker = null;
let ready = null;
let queue = Promise.resolve();

function boot() {
  if (ready) return ready;
  ready = new Promise((resolve, reject) => {
    worker = new Worker('stockfish/stockfish-19-lite-single.js');
    worker.onerror = () => reject(new Error('strong engine failed to load'));
    const onLine = (e) => {
      if (String(e.data).includes('uciok')) { worker.removeEventListener('message', onLine); resolve(); }
    };
    worker.addEventListener('message', onLine);
    worker.postMessage('uci');
  });
  return ready;
}

function run(positionCommand, movetime) {
  return boot().then(() => new Promise((resolve) => {
    const w = worker;
    let score = null;
    const onLine = (e) => {
      const line = String(e.data);
      if (line.startsWith('info') && line.includes(' pv ')) {
        const m = /score (cp|mate) (-?\d+)/.exec(line);
        if (m && !/(lower|upper)bound/.test(line)) score = { type: m[1], value: +m[2] };
        else if (m && !score) score = { type: m[1], value: +m[2] };
      } else if (line.startsWith('bestmove')) {
        w.removeEventListener('message', onLine);
        const best = line.split(/\s+/)[1];
        resolve({ score, best: best && best !== '(none)' ? best : null });
      }
    };
    w.addEventListener('message', onLine);
    w.postMessage(positionCommand);
    w.postMessage('go movetime ' + Math.round(movetime));
  }));
}

// positionCommand is a full UCI line such as "position startpos moves e2e4" or "position fen …".
// Resolves to { score: { type: 'cp' | 'mate', value }, best } from the side to move's point of view.
export function evaluate(positionCommand, movetime = 350) {
  const job = queue.then(() => run(positionCommand, movetime));
  queue = job.catch(() => {});
  return job;
}

// Drops the engine and anything still queued.
export function stopStrong() {
  if (worker) worker.terminate();
  worker = null;
  ready = null;
  queue = Promise.resolve();
}
