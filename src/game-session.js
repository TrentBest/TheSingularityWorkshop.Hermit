const CONTRACT_VERSION = "1.0.0";
const SESSION_STATUSES = Object.freeze(["ready", "active", "completed", "abandoned"]);
const PARTICIPANT_KINDS = Object.freeze(["human", "hermit", "host", "remote"]);
const ACTION_STATUSES = Object.freeze(["proposed", "accepted", "rejected", "applied", "verified"]);
const OUTCOME_TYPES = Object.freeze(["win", "draw", "abandoned"]);

function requireText(value, label, max = 128) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max)
    throw new TypeError(label + " must be a non-empty string of at most " + max + " characters.");
  return value;
}
function requireRevision(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + " must be a non-negative safe integer.");
}
function freezeParticipant(participant) {
  if (!participant || typeof participant !== "object") throw new TypeError("Invalid game participant.");
  const id = requireText(participant.id, "Participant id");
  const kind = participant.kind;
  if (!PARTICIPANT_KINDS.includes(kind)) throw new TypeError("Unsupported participant kind.");
  const displayName = requireText(participant.displayName, "Participant display name");
  return Object.freeze({ id, kind, displayName });
}
function freezeOutcome(outcome) {
  if (outcome === null || outcome === undefined) return null;
  if (!outcome || !OUTCOME_TYPES.includes(outcome.type)) throw new TypeError("Invalid game outcome type.");
  return Object.freeze({
    type: outcome.type,
    winnerParticipantId: outcome.winnerParticipantId == null ? null : requireText(outcome.winnerParticipantId, "Winner participant id"),
    reason: outcome.reason == null ? null : requireText(outcome.reason, "Outcome reason", 512)
  });
}

/** Provider-neutral participants and turn ownership; no board, rules, legality, or authority. */
export function createGameSessionSnapshot(input) {
  if (!input || typeof input !== "object") throw new TypeError("A game session is required.");
  const participants = input.participants;
  if (!Array.isArray(participants) || participants.length < 1 || participants.length > 32)
    throw new TypeError("A game session requires between 1 and 32 participants.");
  const normalized = participants.map(freezeParticipant);
  const ids = normalized.map(p => p.id);
  if (new Set(ids).size !== ids.length) throw new TypeError("Participant ids must be unique.");
  const turnParticipantId = input.turnParticipantId == null ? null : requireText(input.turnParticipantId, "Turn participant id");
  if (turnParticipantId && !ids.includes(turnParticipantId)) throw new TypeError("The active participant must belong to the session.");
  const status = input.status ?? "ready";
  if (!SESSION_STATUSES.includes(status)) throw new TypeError("Unsupported game session status.");
  const revision = input.revision ?? 0;
  requireRevision(revision, "Session revision");
  const outcome = freezeOutcome(input.outcome);
  if ((status === "completed") !== Boolean(outcome))
    throw new TypeError("Completed sessions require an outcome; non-completed sessions must not have one.");
  if (status === "active" && !turnParticipantId) throw new TypeError("Active sessions require an active participant.");
  if (outcome?.winnerParticipantId && !ids.includes(outcome.winnerParticipantId))
    throw new TypeError("The winner must belong to the session.");
  return Object.freeze({
    contractVersion: CONTRACT_VERSION,
    sessionId: requireText(input.sessionId, "Session id"),
    gameType: requireText(input.gameType, "Game type"),
    rulesVersion: requireText(input.rulesVersion, "Rules version", 64),
    revision, status, participants: Object.freeze(normalized), turnParticipantId, outcome
  });
}

/** Intent only. The host/domain engine must authorize and adjudicate it. */
export function createGameActionProposal(input) {
  if (!input || typeof input !== "object") throw new TypeError("A game action proposal is required.");
  const payload = input.payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new TypeError("Action payload must be a JSON object.");
  let serialized;
  try { serialized = JSON.stringify(payload); } catch { throw new TypeError("Action payload must be serializable JSON."); }
  if (serialized === undefined || serialized.length > 16_384) throw new RangeError("Action payload exceeds the 16 KiB contract limit.");
  const detached = JSON.parse(serialized);
  const expectedRevision = input.expectedRevision;
  requireRevision(expectedRevision, "Expected revision");
  return Object.freeze({
    contractVersion: CONTRACT_VERSION,
    actionId: requireText(input.actionId, "Action id"),
    sessionId: requireText(input.sessionId, "Session id"),
    expectedRevision,
    participantId: requireText(input.participantId, "Participant id"),
    actionType: requireText(input.actionType, "Action type"),
    payload: deepFreeze(detached)
  });
}
function deepFreeze(value) {
  if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/** Records a host/domain decision without treating a proposal as authority. */
export function createGameActionResult(input) {
  if (!input || typeof input !== "object") throw new TypeError("A game action result is required.");
  const status = input.status;
  if (!ACTION_STATUSES.includes(status)) throw new TypeError("Unsupported game action status.");
  requireRevision(input.revision, "Result revision");
  if ((status === "applied" || status === "verified") && input.revision < 1)
    throw new TypeError("Applied actions require a positive resulting revision.");
  return Object.freeze({
    contractVersion: CONTRACT_VERSION,
    actionId: requireText(input.actionId, "Action id"),
    sessionId: requireText(input.sessionId, "Session id"),
    status, revision: input.revision,
    reason: input.reason == null ? null : requireText(input.reason, "Result reason", 512),
    observationId: input.observationId == null ? null : requireText(input.observationId, "Observation id")
  });
}
export const GAME_SESSION_CONTRACT_VERSION = CONTRACT_VERSION;
