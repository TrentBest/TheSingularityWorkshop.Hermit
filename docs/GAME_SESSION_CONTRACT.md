# Provider-neutral game session contract

Hermit coordinates participation; each game engine remains the authority for its own rules and state transitions. This contract supplies a common envelope so a host can present chess, checkers, or another activity through the same participant/turn/action lifecycle.

## Ownership

- **Hermit** proposes an intention and can explain why it wants to act.
- **The host** owns identity, authorization, participant presence, and any required approval.
- **The game engine** validates legality and computes the authoritative next game state and outcome.
- **The observation adapter** reports the resulting state/revision so the host can verify what actually happened.

A proposal is never permission to execute. A browser or desktop host must authorize every consequential action, pass it to the correct domain engine, and reconcile the returned observation. This module contains no rules, board representation, network transport, persistence, or authorization logic.

## Version 1.0.0

The src/game-session.js module exports three immutable record factories:

- createGameSessionSnapshot: session identity, game/rules versions, participant roster, active participant, lifecycle status, revision, and optional terminal outcome.
- createGameActionProposal: action identity, session identity, expected revision, requesting participant, action type, and detached JSON payload (maximum 16 KiB).
- createGameActionResult: host/engine decision status, resulting revision, optional reason, and optional observation identifier.

Participant kinds are human, hermit, host, and remote. Session states are ready, active, completed, and abandoned. Action statuses distinguish proposed, accepted, rejected, applied, and verified.

The expected revision is an optimistic-concurrency guard, not a substitute for durable compare-and-swap or idempotency. The host must reject stale proposals and deduplicate action IDs using its own trusted storage. The game engine must reject illegal moves regardless of who proposed them.

## Deliberate non-goals

No generic move schema, turn scheduler, player matchmaking, score system, clocks, AI policy, replay log, persistence adapter, or remote protocol is prescribed. Game-specific payloads remain owned by their game. The contract can describe a single-player creative activity as well as a competitive game without forcing either into a chess-shaped abstraction.

## Verification

Run npm test. Contract tests cover immutability, participant membership, lifecycle consistency, bounded payloads, optimistic revisions, and the distinction between intent, application, and verification.
