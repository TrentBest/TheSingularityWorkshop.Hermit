import { createGameActionProposal } from "./game-session.js";

export const MINESWEEPER_OBSERVATION_CONTRACT_VERSION = "1.0.0";
export const MINESWEEPER_ACTION_TYPES = Object.freeze([
  "reveal-cell",
  "toggle-flag",
  "chord-cell"
]);

const CELL_STATES = new Set(["Hidden", "Flagged", "Revealed"]);
const GAME_STATUSES = new Set(["InProgress", "Won", "Lost"]);

function requireInteger(value, label, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum)
    throw new TypeError(label + " must be a safe integer greater than or equal to " + minimum + ".");
}

function requireObservation(observation) {
  if (!observation || typeof observation !== "object" || Array.isArray(observation))
    throw new TypeError("A Mine Keeper observation object is required.");
  if (observation.contractVersion !== MINESWEEPER_OBSERVATION_CONTRACT_VERSION)
    throw new TypeError("Unsupported Mine Keeper observation contract version.");
  if (observation.gameType !== "minesweeper")
    throw new TypeError("The observation is not a Minesweeper session.");
  if (typeof observation.sessionId !== "string" || observation.sessionId.trim().length === 0)
    throw new TypeError("The observation requires a session id.");
  requireInteger(observation.revision, "Observation revision");
  requireInteger(observation.width, "Board width", 1);
  requireInteger(observation.height, "Board height", 1);
  const area = observation.width * observation.height;
  if (!Number.isSafeInteger(area) || area > 1_000_000)
    throw new RangeError("Board area is outside the supported observation limit.");
  requireInteger(observation.mineCount, "Mine count", 1);
  if (observation.mineCount >= area) throw new TypeError("Mine count must be smaller than board area.");
  requireInteger(observation.flagCount, "Flag count");
  requireInteger(observation.remainingSafeCells, "Remaining safe cells");
  if (observation.remainingSafeCells > area - observation.mineCount)
    throw new TypeError("Remaining safe cells exceed the board's safe-cell count.");
  if (!GAME_STATUSES.has(observation.status))
    throw new TypeError("Unsupported Minesweeper game status.");
  if (!Array.isArray(observation.cells) || observation.cells.length !== area)
    throw new TypeError("The observation must contain exactly one entry for every board cell.");

  const seen = new Set();
  for (const cell of observation.cells) {
    if (!cell || typeof cell !== "object" || Array.isArray(cell))
      throw new TypeError("Every observed cell must be an object.");
    requireInteger(cell.row, "Cell row");
    requireInteger(cell.column, "Cell column");
    if (cell.row >= observation.height || cell.column >= observation.width)
      throw new TypeError("An observed cell is outside the board.");
    const key = cell.row + ":" + cell.column;
    if (seen.has(key)) throw new TypeError("Observed cell coordinates must be unique.");
    seen.add(key);
    if (!CELL_STATES.has(cell.state)) throw new TypeError("Unsupported observed cell state.");

    if (cell.state === "Hidden" || cell.state === "Flagged") {
      if (cell.isMine !== null || cell.adjacentMines !== null)
        throw new TypeError("Hidden and flagged cells must not disclose mine truth or adjacent counts.");
    } else if (typeof cell.isMine !== "boolean") {
      throw new TypeError("Revealed cells must disclose whether the exposed cell is a mine.");
    } else if (cell.isMine) {
      if (cell.adjacentMines !== null)
        throw new TypeError("A revealed mine must not carry an adjacent-safe-cell count.");
    } else {
      requireInteger(cell.adjacentMines, "Revealed cell adjacent mine count");
      if (cell.adjacentMines > 8)
        throw new TypeError("A revealed cell adjacent mine count cannot exceed eight.");
    }
  }
  return observation;
}

/** Validates the exact versioned C# observation shape before Hermit reasons about it. */
export function validateMinesweeperObservation(observation) {
  return requireObservation(observation);
}

/**
 * Creates a bounded, revision-bound intent only.
 * The host still owns identity, authorization, deduplication, dispatch, and verification.
 */
export function createMinesweeperActionProposal({
  observation,
  actionId,
  participantId,
  actionType,
  row,
  column
}) {
  const current = requireObservation(observation);
  if (current.status !== "InProgress")
    throw new TypeError("Terminal Mine Keeper sessions do not accept action proposals.");
  if (!MINESWEEPER_ACTION_TYPES.includes(actionType))
    throw new TypeError("Unsupported Mine Keeper action type.");
  requireInteger(row, "Action row");
  requireInteger(column, "Action column");
  if (row >= current.height || column >= current.width)
    throw new TypeError("The proposed cell is outside the observed board.");

  const cell = current.cells.find(candidate => candidate.row === row && candidate.column === column);
  if (actionType === "reveal-cell" && cell.state !== "Hidden")
    throw new TypeError("Reveal proposals require a hidden cell.");
  if (actionType === "toggle-flag" && cell.state === "Revealed")
    throw new TypeError("Flag proposals require a hidden or flagged cell.");
  if (actionType === "chord-cell" &&
      (cell.state !== "Revealed" || cell.isMine !== false || cell.adjacentMines < 1))
    throw new TypeError("Chord proposals require a revealed numbered safe cell.");

  return createGameActionProposal({
    actionId,
    sessionId: current.sessionId,
    expectedRevision: current.revision,
    participantId,
    actionType,
    payload: { row, column }
  });
}
