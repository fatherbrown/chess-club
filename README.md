# מועדון השחמט / Chess Club

A phone-friendly web app for playing chess against engines from the
[Lucas Chess](https://lucaschess.pythonanywhere.com/) collection (Lucas Monge, GPL v3).
The engines run inside the browser as WebAssembly; nothing runs on a server.

## Engines

Each engine is the original UCI program, compiled with Emscripten 3.1.6.
Ratings are the ones listed in Lucas Chess.

| Engine | Version | Rating | Author | Source | Licence |
|---|---|---|---|---|---|
| Irina | 0.24 | 1600 | Lucas Monge | https://github.com/lukasmonk/irina | GPL |
| Shallow Blue | 2.0.0 | 1712 | Rhys Rustad-Elliott | https://github.com/GunshipPenguin/shallow-blue | MIT |
| Cinnamon | 1.2b | 1930 | Giuseppe Cannella | https://github.com/gekomad/Cinnamon | GPL |
| FracTal | 1.0 | 2010 | Visan Alexandru | https://github.com/visanalexandru/FracTal-ChessEngine | MIT |
| Gunborg | 1.35 | 2086 | Torbjörn Nilsson | https://github.com/torgnil/gunborg | GPL |
| SpaceDog | 0.97.7 | 2231 | Eric Silverman | https://github.com/thorsilver/SpaceDog | GPL |

## Changes made to the engine sources

The sources are unmodified except for what a single-threaded browser build needs:

- All engines: `main` is called through a small wrapper; the engine reads its whole
  command script from standard input, searches once, prints `bestmove` and quits.
- Irina, SpaceDog: the `select()` poll for pending input during search always reports "no input".
- Shallow Blue, Gunborg, Cinnamon: the search runs on the calling thread instead of a new thread.
- Gunborg: one `abs()` call given explicit `int` arguments.
- Cinnamon: built without Gaviota tablebase support.
- FracTal: transposition table set to 16 MB instead of 128 MB.

Build flags: `-O3 -DNDEBUG -sMODULARIZE=1 -sEXPORT_NAME=EngineModule -sALLOW_MEMORY_GROWTH=1
-sINITIAL_MEMORY=67108864 -sTOTAL_STACK=8388608 -sEXIT_RUNTIME=1 -sENVIRONMENT=worker,node`.

## Other parts

- Piece images: the Cburnett set by Colin M.L. Burnett, as distributed with Lucas Chess.
- Analysis engine: Stockfish 19, the single-threaded "lite" build of [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL v3), unmodified.
- Opening book: `fics15.bin` from Lucas Chess (Polyglot format), built from games of club players.
- Rules and move generation: [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 (BSD 2-Clause).
- App code (`index.html`, `app.js`, `worker.js`, `sw.js`): GPL v3, see `COPYING-GPL3.txt`.
