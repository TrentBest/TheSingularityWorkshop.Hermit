# Provider-neutral game session contract

Hermit coordinates participation; each game engine remains the authority for its own rules and state transitions. This contract supplies a common envelope so a host can present chess, checkers, or another activity through the same participant/turn/action lifecycle.

## Ownership

- **Hermit** proposes an intention and can explain why it wants to act.
- **The host** owns identity, authorization, participant presence, approval, persistence, and durable action deduplication.
- **The game engine** validates legality and computes the authoritative next game state and outcome.
- **The adapter** translates between the shared envelope and the game-specific engine; it does not become a second rules engine.
- **The observation adapter** reports the resulting state/revision so the host can verify what actually happened.

A proposal is never permission to execute. A browser or desktop host must authorize every consequential action, pass it to the correct domain engine, and reconcile the returned observation. This module contains no network transport, persistence, or authorization logic.

## Version 1.0.0 — shared records

The `src/game-session.js` module exports three immutable record factories:

- `createGameSessionSnapshot`: session identity, game/rules versions, participant roster, active participant, lifecycle status, revision, and optional terminal outcome.
- `createGameActionProposal`: action identity, session identity, expected revision, requesting participant, action type, and detached JSON payload (maximum 16 KiB).
- `createGameActionResult`: host/engine decision status, resulting revision, optional reason, and optional observation identifier.

Participant kinds are `human`, `hermit`, `host`, and `remote`. Session states are `ready`, `active`, `completed`, and `abandoned`. Action statuses distinguish `proposed`, `accepted`, `rejected`, `applied`, and `verified`.

## Chess and checkers adapters

The `src/game-session-adapters.js` module supplies:

- `createChessGameSession` and `createCheckersGameSession` to project authoritative domain state into a common participant/turn/lifecycle snapshot.
- `applyChessGameAction` and `applyCheckersGameAction` to validate session identity, action type, optimistic revision, and turn ownership before invoking the appropriate domain engine.

Move payloads remain game-specific. The chess engine decides chess legality (including special moves); the checkers engine decides mandatory captures, complete jump sequences, and promotion. An illegal move becomes a rejected action result, not a partially applied state. The adapters return a resulting revision of current revision + 1 when the engine applies a move.

These are local deterministic adapters, not a complete host transaction system. The host still must authorize proposals, perform atomic revision compare-and-swap, deduplicate action IDs, persist the resulting state, and verify the observed state before reporting `verified`. The adapter's `applied` result means only that the local domain function returned a next state.

## Optimistic revision and trust boundary

The expected revision is an optimistic-concurrency guard, not a substitute for durable compare-and-swap or idempotency. The host must reject stale proposals and deduplicate action IDs using its own trusted storage. The game engine must reject illegal moves regardless of who proposed them. A session revision is supplied by the host; it is not inferred from chess fullmove numbers or checkers ply counts.

## Deliberate non-goals

No generic move schema, turn scheduler, player matchmaking, score system, clocks, AI policy, replay log, persistence adapter, or remote protocol is prescribed. Game-specific payloads remain owned by their game. The contract can describe a single-player creative activity as well as a competitive game without forcing either into a chess-shaped abstraction.

## Verification

Run `npm test`. Contract tests cover immutability, participant membership, lifecycle consistency, bounded payloads, optimistic revisions, and the distinction between intent, application, and verification. Adapter tests cover chess/checkers projections, turn ownership, stale proposals, legal-engine enforcement, and rejected illegal moves.


## Mine Keeper participant adapter — 2026-12-19

Hermit now has a game-specific proposal adapter in `src/minesweeper-game-adapter.js`. It consumes GitHackforFun's versioned `MinesweeperObservation` contract `1.0.0` and emits the existing immutable `createGameActionProposal` envelope. It does not implement Minesweeper rules or execute actions.

The observation JSON uses camel-case field names and these values:

- Session: `contractVersion`, `gameType` (`minesweeper`), `sessionId`, `revision`, `width`, `height`, `mineCount`, `flagCount`, `remainingSafeCells`, and `status` (`InProgress`, `Won`, or `Lost`).
- Cell: `row`, `column`, `state` (`Hidden`, `Flagged`, or `Revealed`), nullable `isMine`, and nullable `adjacentMines`.
- Hidden and flagged cells must carry null for both mine truth and adjacent count. A revealed cell must state whether it is a mine; a revealed safe cell carries its visible adjacent count. The adapter rejects observations that violate these redaction rules, contain duplicate/missing/out-of-range coordinates, or use an unsupported contract version.

Supported action types are `reveal-cell`, `toggle-flag`, and `chord-cell`, each with a `{ row, column }` payload. The adapter checks only the visible preconditions: reveal a hidden cell, toggle a hidden/flagged cell, or chord a revealed numbered safe cell. Every proposal copies the observation's `sessionId` and `revision` into the shared envelope.

This is proposal construction and validation only. The host must still authenticate and bind the participant, authorize every invocation, atomically compare the expected revision, deduplicate action IDs, dispatch through GitHackforFun's existing FSM_UserIO authorizer/dispatcher, and reconcile a fresh C# observation. No live transport or gameplay connection is claimed. Tests are in `tests/minesweeper-game-adapter.test.mjs`; run `npm test`.


## C# proposal dispatch boundary — 2026-12-19

GitHackforFun now provides an in-process C# consumer for the exact proposal envelope produced here: `MinesweeperParticipantActionProposal` and `MinesweeperParticipantActionDispatcher`. The DTO carries `contractVersion`, `actionId`, `sessionId`, `expectedRevision`, `participantId`, `actionType`, and nested `payload: { row, column }`.

The C# adapter checks the contract version, session identity, and expected revision; requires a host-supplied participant authorizer; maps only the three supported action types into the existing FSM_UserIO semantic intent names; then invokes the existing dispatcher with its separate host policy authorizer. It returns the fresh redacted observation after the decision. The session's synchronous mutation gate serializes compare-and-dispatch for callers using these dispatchers.

The host must still authenticate and bind the participant, durably deduplicate `actionId` before dispatch, own session lifecycle/persistence, and reconcile the returned observation before reporting `verified`. Direct mutation of the public Core game object bypasses the dispatcher gate and is not a supported host path. No network transport or live Hermit runtime connection exists yet. The adapter's `applied` result is not the shared envelope's `verified` status.


**Verification evidence (2026-12-19):** Verify Hermit run [#1128](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/50549777191) passed on development revision `c1ad7ea3509cd13e0b4b4c5b849c7c9cd885b1a1`, including the new Mine Keeper observation/proposal adapter tests. This verifies Hermit's local contract tests only; it does not prove a live host connection or remote gameplay.
