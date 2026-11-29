import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { HERMIT_RIGS, getRigToys } from "../src/hermit-rig-catalog.js";

const page = await readFile(new URL("../experience.html", import.meta.url), "utf8");
const world = await readFile(new URL("../assets/hermit-world.js", import.meta.url), "utf8");

test("the inhabited Workshop exposes an accessible rig selector and toy shelf", () => {
  assert.match(page, /id="active-rig"/);
  assert.match(page, /id="toy-shelf"/);
  assert.match(page, /id="room-toys"/);
  assert.match(page, /id="toy-feedback"[^>]*role="status"/);
  assert.match(world, /import \{ HERMIT_RIGS, getRigToys \} from "\.\.\/src\/hermit-rig-catalog\.js"/);
  assert.match(world, /function renderToyShelf\(\)/);
  assert.match(world, /function placeToy\(toyId\)/);
});

test("every selectable form contributes only its own catalogued toy objects", () => {
  assert.equal(Object.keys(HERMIT_RIGS).length, 11);
  for (const [rigId, rig] of Object.entries(HERMIT_RIGS)) {
    const toys = getRigToys(rigId);
    assert.ok(toys.length >= 4, rigId);
    for (const toy of toys) {
      assert.ok(rig.toys.includes(toy.id));
      assert.match(world, new RegExp('data-room-toy'));
      assert.ok(toy.name && toy.description);
    }
  }
  assert.match(world, /if\(!HERMIT_RIGS\[activeRig\]\.toys\.includes\(toyId\)\)return/);
});

test("placed objects are keyboard-operable and play behavior follows the selected form", () => {
  assert.match(world, /object\.type="button"/);
  assert.match(world, /object\.setAttribute\("aria-label"/);
  assert.match(world, /object\.addEventListener\("click",\(\)=>playWithToy/);
  assert.match(world, /createToyInteractionRequest\(\{sessionId:session\.toySessionId,sequence:\+\+session\.toySequence,rigId:activeRig,toyId,sceneRevision:session\.revision\}\)/);
  assert.match(world, /hermit:toy-interaction-requested/);
  assert.match(world, /Request pending/);
  assert.doesNotMatch(world, /rigPlayCopy/);
  assert.doesNotMatch(world, /classList\.add\("is-played"\)/);
});

test("the browser fixture does not claim physical simulation", () => {
  assert.match(world, /deterministic local interaction fixture|Form-aware toy objects/);
  assert.match(world, /physical simulation remains a host\/Physics concern/);
});
