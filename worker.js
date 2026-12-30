// Runs one engine for one move. The page starts a fresh worker for every move
// and terminates it afterwards, so engine memory is always released.
// Each engine is the original UCI program compiled to WebAssembly: it reads the
// whole command script from "stdin", searches, prints "bestmove", then quits.
onmessage = async (e) => {
  const { engine, wasm, script } = e.data;
  try {
    importScripts('engines/' + engine + '.js');
    let i = 0;
    await EngineModule({
      wasmBinary: new Uint8Array(wasm),
      stdin: () => (i < script.length ? script.charCodeAt(i++) : null),
      print: (s) => postMessage({ line: s }),
      printErr: () => {},
      quit: (status, ex) => { throw ex; },
    });
  } catch (err) {
    postMessage({ note: String(err).slice(0, 200) });
  }
  postMessage({ done: true });
};
