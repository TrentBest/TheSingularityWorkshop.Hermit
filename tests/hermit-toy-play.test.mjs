import test from "node:test";
import assert from "node:assert/strict";
import { createToyPlaySession, RIG_PLAY_STYLES } from "../src/hermit-toy-play.js";
import { getRigToys } from "../src/hermit-rig-catalog.js";

test("each form has its own distinct toy-play movement style", () => {
  const ids = ["snake","dog","bird","humanoid","horse","cat","fox","wolf","rabbit","deer","dragon"];
  assert.equal(new Set(ids.map(id => RIG_PLAY_STYLES[id].action)).size, ids.length);
  for (const id of ids) {
    assert.ok(RIG_PLAY_STYLES[id].action.length > 4);
    assert.ok(RIG_PLAY_STYLES[id].result.length > 30);
    assert.ok(getRigToys(id).length >= 4);
  }
});

test("toy play session enforces rig-specific toy compatibility and emits deterministic play events", () => {
  const events = [];
  const session = createToyPlaySession({ onPlay: event => events.push(event) });
  assert.equal(session.play().reason, "select-rig-and-toy-first");
  assert.equal(session.selectRig("dragon").status, "selected");
  assert.equal(session.selectToy("fetch-ball").reason, "toy-not-available-for-rig");
  assert.equal(session.selectToy("treasure-sort").status, "selected");
  const first = session.play();
  assert.equal(first.status, "played");
  assert.equal(first.event.schema, "hermit.toy-play.v1");
  assert.equal(first.event.action, RIG_PLAY_STYLES.dragon.action);
  assert.match(first.event.result, /great wings/);
  assert.equal(first.event.sequence, 1);
  assert.equal(events.length, 1);
  session.selectRig("dog");
  assert.equal(session.snapshot.activeToy, null);
  assert.equal(session.selectToy("fetch-ball").status, "selected");
  assert.equal(session.play().event.sequence, 2);
  assert.match(events[1].result, /brings it back/);
  assert.equal(session.selectRig("unknown").status, "rejected");
});

test("toy play callback failures do not corrupt the session sequence or selection", () => {
  const session = createToyPlaySession({ onPlay: () => { throw new Error("fixture failure"); } });
  session.selectRig("cat");
  session.selectToy("rolling-mouse");
  assert.throws(() => session.play(), /fixture failure/);
  assert.equal(session.snapshot.sequence, 1);
  assert.equal(session.snapshot.activeToy, "rolling-mouse");
});
