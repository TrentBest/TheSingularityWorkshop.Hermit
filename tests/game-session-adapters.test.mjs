import test from "node:test";
import assert from "node:assert/strict";
import { createGameActionProposal } from "../src/game-session.js";
import {
  createChessGameSession,
  applyChessGameAction,
  createCheckersGameSession,
  applyCheckersGameAction
} from "../src/game-session-adapters.js";
import { createInitialChessState } from "../src/chess-game.js";
import { createInitialCheckersState } from "../src/checkers-game.js";

const white = { id: "human", kind: "human", displayName: "Player" };
const blackChess = { id: "hermit", kind: "hermit", displayName: "Hermit" };
const red = { id: "human", kind: "human", displayName: "Player" };
const blackCheckers = { id: "hermit", kind: "hermit", displayName: "Hermit" };

function proposal({ id = "a1", sessionId = "game-1", revision = 0, participantId = "human", move }) {
  return createGameActionProposal({
    actionId: id, sessionId, expectedRevision: revision,
    participantId, actionType: "move", payload: { move }
  });
}

test("chess session projection preserves participant turn and revision", () => {
  const snapshot = createChessGameSession({
    sessionId: "game-1", rulesVersion: "1.0.0", revision: 7,
    state: createInitialChessState(), white, black: blackChess
  });
  assert.equal(snapshot.gameType, "chess");
  assert.equal(snapshot.turnParticipantId, "human");
  assert.equal(snapshot.revision, 7);
  assert.equal(snapshot.status, "active");
});

test("chess adapter applies only current participant proposals through chess rules", () => {
  const state = createInitialChessState();
  const accepted = applyChessGameAction({
    state, revision: 0, sessionId: "game-1", white, black: blackChess,
    proposal: proposal({ move: { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } } })
  });
  assert.equal(accepted.result.status, "applied");
  assert.equal(accepted.result.revision, 1);
  assert.equal(accepted.state.turn, "black");

  const illegal = applyChessGameAction({
    state, revision: 0, sessionId: "game-1", white, black: blackChess,
    proposal: proposal({ id: "a2", move: { from: { row: 6, col: 4 }, to: { row: 3, col: 4 } } })
  });
  assert.equal(illegal.result.status, "rejected");
  assert.equal(illegal.state, null);
});

test("chess adapter rejects stale proposals and proposals from the wrong participant", () => {
  const state = createInitialChessState();
  const stale = applyChessGameAction({
    state, revision: 2, sessionId: "game-1", white, black: blackChess,
    proposal: proposal({ revision: 1, move: { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } } })
  });
  assert.equal(stale.result.status, "rejected");
  const wrongTurn = applyChessGameAction({
    state, revision: 0, sessionId: "game-1", white, black: blackChess,
    proposal: proposal({ participantId: "hermit", move: { from: { row: 6, col: 4 }, to: { row: 4, col: 4 } } })
  });
  assert.equal(wrongTurn.result.status, "rejected");
});

test("checkers session projection and action adapter use checkers domain rules", () => {
  const state = createInitialCheckersState();
  const snapshot = createCheckersGameSession({
    sessionId: "game-1", rulesVersion: "1.0.0", state, red, black: blackCheckers
  });
  assert.equal(snapshot.gameType, "checkers");
  assert.equal(snapshot.turnParticipantId, "human");

  const applied = applyCheckersGameAction({
    state, revision: 0, sessionId: "game-1", red, black: blackCheckers,
    proposal: proposal({ move: { from: { row: 2, col: 1 }, to: { row: 3, col: 0 }, captures: [] } })
  });
  assert.equal(applied.result.status, "applied");
  assert.equal(applied.result.revision, 1);
  assert.equal(applied.state.turn, "black");
});

test("checkers adapter rejects illegal moves rather than trusting the proposal", () => {
  const state = createInitialCheckersState();
  const rejected = applyCheckersGameAction({
    state, revision: 0, sessionId: "game-1", red, black: blackCheckers,
    proposal: proposal({ move: { from: { row: 2, col: 1 }, to: { row: 5, col: 0 }, captures: [] } })
  });
  assert.equal(rejected.result.status, "rejected");
  assert.equal(rejected.state, null);
});
