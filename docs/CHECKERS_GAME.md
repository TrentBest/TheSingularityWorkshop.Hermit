# Hermit Checkers

**Status:** implemented as a local browser-playable deterministic game; the current opponent is search-based, not a live language-model agent.

## Play

Open the [Hermit Checkers table](../checkers.html) from the Hermit Pages site. The visitor plays red and Hermit plays black. The game is local to the browser and requires no account or network service.

## Rules engine

The pure module is `src/checkers-game.js`. It owns:
- the initial 8×8 board and turn identity;
- legal diagonal moves for men and kings;
- mandatory captures;
- recursive multi-jump generation;
- promotion to king, ending the capture sequence on promotion;
- immutable next-state creation and illegal-move rejection;
- win detection when a side has no pieces or no legal move.

The browser interface does not directly edit the board. It submits a proposed move to the rules engine, which checks the move against the current legal-action set before returning a new immutable state.

## Hermit's opponent

`chooseHermitCheckersMove` uses bounded alpha-beta minimax search over engine-generated legal moves. The current evaluation considers material, king value, advancement, center control, and edge safety. The result includes the selected legal move, search depth, position score, and a short explanation.

The evaluation is deliberately simple. It is a first working opponent, not a claim of expert tournament strength. Search is deterministic and uses no live LLM. The move explanation is a compact strategy summary, not hidden chain-of-thought.

## Verification

`tests/checkers-game.test.mjs` covers:
- the 12-piece opening setup and seven legal opening moves;
- turn alternation and immutable state;
- illegal move rejection;
- mandatory capture and multi-jump behavior;
- promotion and backward king movement;
- legal Hermit move selection and terminal winner detection.

The Pages workflow runs the full Node test suite, assembles the game page and runtime modules, and validates the browser entry point before uploading the artifact. Deployment is delegated to the shared CiAi reusable workflow.

## Deliberate next work

1. Add repetition and no-progress draw rules.
2. Improve evaluation and search performance with transposition caching and move ordering.
3. Add difficulty settings and a narrated move-by-move analysis panel.
4. Extract a versioned game observation/action contract for other Experiences.
5. Implement chess using a separately tested rules engine.
