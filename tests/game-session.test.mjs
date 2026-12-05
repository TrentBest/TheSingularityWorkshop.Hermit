import test from "node:test";
import assert from "node:assert/strict";
import { GAME_SESSION_CONTRACT_VERSION, createGameSessionSnapshot, createGameActionProposal, createGameActionResult } from "../src/game-session.js";
const participants = [{id:"player",kind:"human",displayName:"Player"},{id:"hermit",kind:"hermit",displayName:"Hermit"}];
const session = overrides => createGameSessionSnapshot({sessionId:"session-1",gameType:"chess",rulesVersion:"1.0.0",participants,turnParticipantId:"player",status:"active",...overrides});

test("session snapshot is versioned, detached, and immutable", () => {
  const source=participants.map(p=>({...p}));
  const snapshot=createGameSessionSnapshot({sessionId:"s1",gameType:"checkers",rulesVersion:"1.0.0",participants:source,turnParticipantId:"hermit",status:"active"});
  source[0].displayName="tampered";
  assert.equal(snapshot.contractVersion,GAME_SESSION_CONTRACT_VERSION);
  assert.equal(snapshot.participants[0].displayName,"Player");
  assert.ok(Object.isFrozen(snapshot)); assert.ok(Object.isFrozen(snapshot.participants[0]));
});
test("session rejects duplicate or foreign participants and invalid lifecycle states", () => {
  assert.throws(()=>session({participants:[participants[0],participants[0]]}),/unique/);
  assert.throws(()=>session({turnParticipantId:"intruder"}),/belong/);
  assert.throws(()=>session({status:"active",turnParticipantId:null}),/require an active/);
  assert.throws(()=>session({status:"completed"}),/require an outcome/);
});
test("completed session requires a valid outcome and in-session winner", () => {
  const completed=session({status:"completed",turnParticipantId:null,outcome:{type:"win",winnerParticipantId:"hermit",reason:"Checkmate"},revision:12});
  assert.equal(completed.outcome.winnerParticipantId,"hermit");
  assert.throws(()=>session({status:"completed",turnParticipantId:null,outcome:{type:"win",winnerParticipantId:"outsider"}}),/winner must belong/);
  assert.throws(()=>session({status:"active",outcome:{type:"draw"}}),/non-completed/);
});
test("action proposal is a detached immutable intent with optimistic revision", () => {
  const payload={move:{from:"e2",to:"e4"}};
  const proposal=createGameActionProposal({actionId:"action-1",sessionId:"session-1",expectedRevision:4,participantId:"player",actionType:"move",payload});
  payload.move.to="e5";
  assert.equal(proposal.payload.move.to,"e4"); assert.ok(Object.isFrozen(proposal.payload.move));
  assert.equal(proposal.expectedRevision,4);
  assert.throws(()=>createGameActionProposal({actionId:"bad",sessionId:"s1",expectedRevision:-1,participantId:"player",actionType:"move",payload:{}}),/non-negative/);
});
test("action proposal rejects non-object and oversized payloads", () => {
  const base={actionId:"a",sessionId:"s",expectedRevision:0,participantId:"p",actionType:"move"};
  assert.throws(()=>createGameActionProposal({...base,payload:[]}),/JSON object/);
  assert.throws(()=>createGameActionProposal({...base,payload:{data:"x".repeat(17_000)}}),/16 KiB/);
  const circular={}; circular.self=circular;
  assert.throws(()=>createGameActionProposal({...base,payload:circular}),/serializable/);
});
test("action result distinguishes proposal, rejection, application, and verification", () => {
  const rejected=createGameActionResult({actionId:"a",sessionId:"s",status:"rejected",revision:3,reason:"Stale revision"});
  const verified=createGameActionResult({actionId:"b",sessionId:"s",status:"verified",revision:4,observationId:"obs-4"});
  assert.equal(rejected.revision,3); assert.equal(verified.observationId,"obs-4");
  assert.throws(()=>createGameActionResult({actionId:"c",sessionId:"s",status:"applied",revision:0}),/positive resulting revision/);
});
