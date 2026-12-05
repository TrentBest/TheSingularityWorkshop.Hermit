# Chess: deterministic rules and Hermit's bounded opponent

Hermit now has a dependency-free chess rules module in `src/chess-game.js`. It is deliberately separate from the browser presentation and from any live model provider.

## Executable contract

- Immutable 8×8 position snapshots with side to move, castling rights, en-passant target, halfmove clock and fullmove number.
- Legal move generation for pawns, knights, bishops, rooks, queens and kings.
- King-safety filtering: a move that leaves the moving side's king in check is rejected.
- Castling with rights, rook-presence, empty-path and attacked-square checks.
- En-passant capture, including removal of the captured pawn.
- Promotion choices: queen, rook, bishop and knight.
- Check, checkmate and stalemate classification.
- Fifty-move and basic insufficient-material draw detection.
- A bounded deterministic alpha-beta opponent (`chooseHermitChessMove`) with a maximum search depth of three plies and a short human-readable explanation.

The public functions are `createInitialChessState`, `getLegalChessMoves`, `applyChessMove`, `isChessInCheck`, `getChessGameStatus`, `getChessDrawReason` and `chooseHermitChessMove`.

Moves use zero-based `{ row, col }` coordinates. Row 0 is rank 8 and row 7 is rank 1. White pieces are uppercase; black pieces are lowercase. Promotion is explicit: callers must select one of `q`, `r`, `b` or `n`.

## Verification

Run `npm test`. `tests/chess-game.test.mjs` covers the initial position, en-passant, castling and attacked transit squares, all promotion choices, king safety, Fool's Mate, stalemate, insufficient material and a legal explained Hermit move.

## Deliberate limits

This is a tested rules-and-opponent foundation, not a tournament-strength chess engine or a complete chess product. It does not yet implement threefold-repetition claims, the automatic seventy-five-move rule, SAN/PGN import/export, clocks, opening books, tablebases or a browser chess board. The opponent uses a deliberately small search budget and material/position evaluation; it is not a substitute for a specialist engine.

The next integration is a host-owned chess surface that renders legal moves, asks the player to choose a promotion piece, shows Hermit's explanation and keeps all game state local and deterministic. Any future model may comment on or propose a move, but the rules engine remains authoritative and only a legal move can be applied.
