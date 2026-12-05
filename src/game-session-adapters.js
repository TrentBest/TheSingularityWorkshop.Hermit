import {
  createGameSessionSnapshot,
  createGameActionResult
} from "./game-session.js";
import {
  applyChessMove,
  getChessDrawReason,
  getChessGameStatus
} from "./chess-game.js";
import {
  applyCheckersMove,
  getCheckersWinner
} from "./checkers-game.js";

function participantsFor(sides) {
  if (!sides || !sides.first || !sides.second) throw new TypeError("Both game-side participants are required.");
  return [
    { id: sides.first.id, kind: sides.first.kind, displayName: sides.first.displayName },
    { id: sides.second.id, kind: sides.second.kind, displayName: sides.second.displayName }
  ];
}

function reject(proposal, revision, reason) {
  return Object.freeze({
    state: null,
    result: createGameActionResult({
      actionId: proposal.actionId,
      sessionId: proposal.sessionId,
      status: "rejected",
      revision,
      reason
    })
  });
}

function applyMove({ state, proposal, revision, sessionId, activeParticipantId, apply }) {
  if (!proposal || proposal.sessionId !== sessionId)
    return reject(proposal, revision, "The proposal belongs to a different session.");
  if (proposal.actionType !== "move")
    return reject(proposal, revision, "This game adapter accepts move actions only.");
  if (proposal.expectedRevision !== revision)
    return reject(proposal, revision, "The proposal is stale; refresh the game observation.");
  if (proposal.participantId !== activeParticipantId)
    return reject(proposal, revision, "The proposing participant does not own the current turn.");
  try {
    const nextState = apply(state, proposal.payload?.move);
    return Object.freeze({
      state: nextState,
      result: createGameActionResult({
        actionId: proposal.actionId,
        sessionId,
        status: "applied",
        revision: revision + 1
      })
    });
  } catch (error) {
    return reject(proposal, revision, error instanceof Error ? error.message : "The game engine rejected the move.");
  }
}

/** Projects the chess engine's authoritative state into the shared session envelope. */
export function createChessGameSession({ sessionId, rulesVersion, revision = 0, state, white, black }) {
  const status = getChessGameStatus(state);
  const drawReason = getChessDrawReason(state);
  const completed = status.status === "checkmate" || Boolean(drawReason);
  const winner = status.status === "checkmate" ? status.winner : null;
  const sideParticipants = { white, black };
  const roster = participantsFor({ first: white, second: black });
  const turnParticipantId = completed ? null : sideParticipants[state.turn].id;
  return createGameSessionSnapshot({
    sessionId,
    gameType: "chess",
    rulesVersion,
    revision,
    participants: roster,
    turnParticipantId,
    status: completed ? "completed" : "active",
    outcome: completed ? {
      type: winner ? "win" : "draw",
      winnerParticipantId: winner ? sideParticipants[winner].id : null,
      reason: winner ? "checkmate" : drawReason
    } : null
  });
}

/** The chess engine remains the sole authority on move legality. */
export function applyChessGameAction({ state, proposal, revision, sessionId, white, black }) {
  const active = state?.turn === "white" ? white?.id : state?.turn === "black" ? black?.id : null;
  return applyMove({ state, proposal, revision, sessionId, activeParticipantId: active, apply: applyChessMove });
}

/** Projects the checkers engine's authoritative state into the shared session envelope. */
export function createCheckersGameSession({ sessionId, rulesVersion, revision = 0, state, red, black }) {
  const winner = getCheckersWinner(state);
  const completed = Boolean(winner);
  const sideParticipants = { red, black };
  return createGameSessionSnapshot({
    sessionId,
    gameType: "checkers",
    rulesVersion,
    revision,
    participants: participantsFor({ first: red, second: black }),
    turnParticipantId: completed ? null : sideParticipants[state.turn].id,
    status: completed ? "completed" : "active",
    outcome: completed ? {
      type: "win",
      winnerParticipantId: sideParticipants[winner].id,
      reason: "No legal moves remain or all opposing pieces were captured"
    } : null
  });
}

/** Mandatory captures, multi-jumps, promotion, and all legality stay in checkers-game.js. */
export function applyCheckersGameAction({ state, proposal, revision, sessionId, red, black }) {
  const active = state?.turn === "red" ? red?.id : state?.turn === "black" ? black?.id : null;
  return applyMove({ state, proposal, revision, sessionId, activeParticipantId: active, apply: applyCheckersMove });
}
