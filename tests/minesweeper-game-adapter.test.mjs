import test from "node:test";
import assert from "node:assert/strict";
import {
  createMinesweeperActionProposal,
  validateMinesweeperObservation
} from "../src/minesweeper-game-adapter.js";

function observation(overrides = {}) {
  return {
    contractVersion: "1.0.0",
    gameType: "minesweeper",
    sessionId: "session-mine-1",
    revision: 12,
    width: 2,
    height: 2,
    mineCount: 1,
    flagCount: 0,
    remainingSafeCells: 3,
    status: "InProgress",
    cells: [
      { row: 0, column: 0, state: "Revealed", isMine: false, adjacentMines: 1 },
      { row: 0, column: 1, state: "Hidden", isMine: null, adjacentMines: null },
      { row: 1, column: 0, state: "Flagged", isMine: null, adjacentMines: null },
      { row: 1, column: 1, state: "Hidden", isMine: null, adjacentMines: null }
    ],
    ...overrides
  };
}

test("validates the versioned observation and keeps hidden information redacted", () => {
  const value = observation();
  assert.equal(validateMinesweeperObservation(value), value);
  assert.throws(() => validateMinesweeperObservation(observation({
    cells: value.cells.map(cell => cell.row === 0 && cell.column === 1
      ? { ...cell, isMine: true }
      : cell)
  })), /must not disclose/);
  assert.throws(() => validateMinesweeperObservation(observation({
    cells: value.cells.slice(1)
  })), /exactly one entry/);
});

test("creates a detached proposal bound to the observed session and revision", () => {
  const proposal = createMinesweeperActionProposal({
    observation: observation(),
    actionId: "hermit-action-1",
    participantId: "hermit",
    actionType: "reveal-cell",
    row: 0,
    column: 1
  });
  assert.equal(proposal.sessionId, "session-mine-1");
  assert.equal(proposal.expectedRevision, 12);
  assert.equal(proposal.participantId, "hermit");
  assert.equal(proposal.actionType, "reveal-cell");
  assert.deepEqual(proposal.payload, { row: 0, column: 1 });
  assert.ok(Object.isFrozen(proposal.payload));
});

test("creates toggle and chord proposals only for cells whose visible state supports them", () => {
  const toggle = createMinesweeperActionProposal({
    observation: observation(),
    actionId: "flag-1",
    participantId: "hermit",
    actionType: "toggle-flag",
    row: 1,
    column: 0
  });
  assert.equal(toggle.actionType, "toggle-flag");

  const chord = createMinesweeperActionProposal({
    observation: observation(),
    actionId: "chord-1",
    participantId: "hermit",
    actionType: "chord-cell",
    row: 0,
    column: 0
  });
  assert.equal(chord.actionType, "chord-cell");
});

test("rejects unsupported actions, invalid coordinates, and incompatible visible cell states", () => {
  const base = { observation: observation(), actionId: "bad", participantId: "hermit" };
  assert.throws(() => createMinesweeperActionProposal({
    ...base, actionType: "detonate-all", row: 0, column: 1
  }), /Unsupported/);
  assert.throws(() => createMinesweeperActionProposal({
    ...base, actionType: "reveal-cell", row: 3, column: 1
  }), /outside/);
  assert.throws(() => createMinesweeperActionProposal({
    ...base, actionType: "reveal-cell", row: 1, column: 0
  }), /hidden cell/);
  assert.throws(() => createMinesweeperActionProposal({
    ...base, actionType: "chord-cell", row: 1, column: 1
  }), /revealed numbered safe cell/);
});

test("rejects terminal sessions before producing an action proposal", () => {
  const value = observation({ status: "Lost" });
  assert.throws(() => createMinesweeperActionProposal({
    observation: value,
    actionId: "after-loss",
    participantId: "hermit",
    actionType: "reveal-cell",
    row: 0,
    column: 1
  }), /Terminal/);
});
