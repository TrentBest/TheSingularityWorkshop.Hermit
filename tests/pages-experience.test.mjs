import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";

const page = await readFile(new URL("../guide.html", import.meta.url), "utf8");
const stagePage = await readFile(new URL("../stage.html", import.meta.url), "utf8");
const firstPersonPage = await readFile(new URL("../first-person.html", import.meta.url), "utf8");
const rootPage = await readFile(new URL("../index.html", import.meta.url), "utf8");
const browserProject = await readFile(new URL("../integration/embodied-reach/browser/Hermit.EmbodiedReach.Browser.csproj", import.meta.url), "utf8");
const rigArtwork = await readFile(new URL("../assets/hermit-rigs.svg", import.meta.url), "utf8");
const stageScript = await readFile(new URL("../assets/hermit-stage.js", import.meta.url), "utf8");
const experience = await readFile(new URL("../experience.html", import.meta.url), "utf8");
const world = await readFile(new URL("../assets/hermit-world.js", import.meta.url), "utf8");
const hostObservation = await readFile(new URL("../assets/hermit-host-observation.js", import.meta.url), "utf8");
const sceneObservation = await import("../src/hermit-scene-observation.js");
const sceneObservationSource = await readFile(new URL("../src/hermit-scene-observation.js", import.meta.url), "utf8");
const playground = await readFile(new URL("../assets/hermit-playground.js", import.meta.url), "utf8");
const voice = await readFile(new URL("../assets/hermit-voice.js", import.meta.url), "utf8");
const playgroundCore = await readFile(new URL("../src/hermit-playground.js", import.meta.url), "utf8");
const catalog = await readFile(new URL("../src/playground-capabilities.js", import.meta.url), "utf8");
const party = await readFile(new URL("../assets/hermit-party.js", import.meta.url), "utf8");
const presence = await readFile(new URL("../assets/hermit-presence.js", import.meta.url), "utf8");
const surpsObservation = await readFile(new URL("../src/surps-observation.js", import.meta.url), "utf8");
const surpsRoleContext = await readFile(new URL("../src/surps-role-context.js", import.meta.url), "utf8");
const roleProfiles = JSON.parse(await readFile(new URL("../assets/embassy-reception-role-profiles.json", import.meta.url), "utf8"));
const sessionFixture = JSON.parse(await readFile(new URL("../assets/embassy-reception-session.fixture.json", import.meta.url), "utf8"));
const roadmap = await readFile(new URL("../docs/ROADMAP.md", import.meta.url), "utf8");
const pagesWorkflow = await readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
const portableIntentSchema = JSON.parse(await readFile(new URL("../schemas/portable-bot-intent.schema.json", import.meta.url), "utf8"));
const portableBuildBrowser = await readFile(new URL("../assets/hermit-portable-build.js", import.meta.url), "utf8");
const portablePackageSource = await readFile(new URL("../src/portable-bot-package.js", import.meta.url), "utf8");
const portablePackageDocs = await readFile(new URL("../docs/PORTABLE_BOT_PACKAGE.md", import.meta.url), "utf8");
const surpsIntegration = await readFile(new URL("../docs/SURPS_INTEGRATION.md", import.meta.url), "utf8");

test("Hermit documentation uses the renamed FSM_Execution domain consistently", () => {
  assert.doesNotMatch(roadmap, /Foundry/i);
  assert.doesNotMatch(surpsIntegration, /Foundry/i);
  assert.match(roadmap, /FSM_Execution/);
  assert.match(surpsIntegration, /FSM_Execution/);
});

test("Pages experience introduces Hermit before the learning modules", () => {
  const moniker = page.indexOf("TheSingularityWorkshop.Visualize/development/docs/assets/moniker.svg");
  const heading = page.indexOf("<h1>Meet Hermit in the Workshop</h1>");
  const scene = page.indexOf('id="hermit-playground"');
  assert.notEqual(moniker, -1);
  assert.ok(moniker < heading);
  assert.ok(heading < scene);
});

test("Pages experience retains the canonical Workshop footer image and neural lesson", () => {
  assert.match(page, /https:\/\/raw\.githubusercontent\.com\/TrentBest\/FSM_API\/master\/Documentation\/Branding\/TheSingularityWorkshop\.png/);
  assert.match(page, /<svg id="network-visual"/);
  assert.match(page, /<script type="module" src="\.\/assets\/neural-network-demo\.js"><\/script>/);
});

test("Hermit playground is wired to the deterministic runtime module", () => {
  assert.match(page, /<script type="module" src="\.\/assets\/hermit-playground\.js"><\/script>/);
  assert.match(playground, /createHermitPlayground/);
  assert.match(playground, /approvalGranted/);
  assert.match(playground, /step-verified/);
  assert.match(voice, /createSpeechSynthesisAdapter/);
  assert.match(voice, /createSpeechRecognitionAdapter/);
  assert.match(voice, /window\.webkitSpeechRecognition/);
  assert.match(voice, /approval-required/);
});

test("the architecture map explains intent, trust, environment, and current integration limits", () => {
  assert.match(page, /id="domain-map"/);
  assert.match(page, /Intent and planning/);
  assert.match(page, /Capability and trust/);
  assert.match(page, /Environment and evidence/);
  assert.match(page, /Gestures\/Physics adapters/);
});

test("the page has unique IDs and one top-level heading", () => {
  const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, "HTML id attributes must be unique");
  assert.equal((page.match(/<h1\b/g) ?? []).length, 1);
  assert.match(page, /aria-labelledby="neural-lesson-title"/);
});

test("the Pages scene exposes keyboard-operable object selection and host approval", () => {
  assert.match(page, /id="scene-map"/);
  assert.match(playground, /function renderScene\(snapshot\)/);
  assert.match(playground, /createElementNS/);
  assert.match(page, /Top-down scene preview/);
  assert.match(page, /id="world-objects"/);
  assert.match(page, /id="object-creator"/);
  assert.match(page, /Add to scene/);
  assert.match(page, /new-object-shape/);
  assert.match(page, /new-object-material/);
  assert.match(page, /new-object-width/);
  assert.match(page, /new-object-x/);
  assert.match(playground, /playground\.addObject/);
  assert.match(playground, /shape-preview shape-/);
  assert.match(page, /id="workbench-objects"/);
  assert.match(page, /id="approval-granted"/);
  assert.match(page, /id="activity-trace"/);
});

test("Pages exposes speech output, optional recognition, and a typed intent fallback", () => {
  assert.match(page, /id="voice-interface"/);
  assert.match(page, /id="voice-speak"/);
  assert.match(page, /id="voice-listen"/);
  assert.match(page, /id="voice-request"/);
  assert.match(page, /id="voice-capabilities"/);
  assert.match(page, /id="voice-help-example"/);
  assert.match(voice, /status === "discovery"/);
  assert.match(page, /<script type="module" src="\.\/assets\/hermit-voice\.js"><\/script>/);
  assert.match(playground, /approvalGranted/);
});


test("the browser shell supplies its own validated capability catalog to voice discovery", () => {
  assert.match(playgroundCore, /PLAYGROUND_CAPABILITY_CATALOG/);
  assert.match(playgroundCore, /capabilityCatalog: \(\) => PLAYGROUND_CAPABILITY_CATALOG/);
  assert.match(catalog, /id: "inspect-object"/);
  assert.match(catalog, /id: "move-object"/);
  assert.match(playground, /window\.hermitCapabilityCatalog = playground\.capabilityCatalog\(\)/);
  assert.match(voice, /window\.hermitCapabilityCatalog/);
});

test("Hermit presents a diegetic party scene using versioned, participant-scoped context", () => {
  assert.match(page, /id="party-presence"/);
  assert.match(page, /id="party-roster"/);
  assert.match(page, /id="hermit-party-response"/);
  assert.match(page, /<script type="module" src="\.\/assets\/hermit-party\.js"><\/script>/);
  assert.match(party, /createSurpsObservationAdapter/);
  assert.match(party, /createSurpsRoleContext/);
  assert.match(surpsRoleContext, /permittedKnowledgeIds/);
  assert.match(page, /data-party-member="kitchen-contact"/);
  assert.equal(roleProfiles.profiles.filter(profile => profile.mode === "npc-portrayal").length, 2);
  assert.equal(new Set(roleProfiles.profiles.map(profile => profile.agentId)).size, 1);
  assert.equal(sessionFixture.sourceId, "surps.microbundle.core.spying");
  assert.match(surpsObservation, /session revision moved backwards/);
  assert.match(surpsObservation, /participant's authorized portrayal context/);
});

test("the first encounter presents an expressive Hermit character and direct conversation", () => {
  assert.match(page, /id="hermit-meet"/);
  assert.match(page, /id="hermit-avatar-title"/);
  assert.match(page, /class="hermit-character"/);
  assert.match(page, /class="hermit-eyes"/);
  assert.match(page, /id="hermit-direct-request"/);
  assert.match(page, /id="hermit-direct-send"/);
  assert.ok(page.includes("hermit-presence.js"));
  assert.match(presence, /listening: "Listening/);
  assert.match(presence, /thinking: "Thinking/);
  assert.match(presence, /speaking: "Speaking/);
  assert.match(voice, /hermit-direct-send/);
  assert.match(playground, /setHermitPresence/);
  assert.match(page, /class="hermit-pupils"/);

});


test("Hermit's gaze responds gently to pointer and keyboard focus", () => {
  assert.match(presence, /pointermove/);
  assert.match(presence, /pointerleave/);
  assert.match(presence, /focusin/);
  assert.match(presence, /focusout/);
  assert.match(presence, /Math\.max\(-6/);
  assert.match(page, /class="hermit-pupils"/);
  assert.match(page, /prefers-reduced-motion: reduce/);
});


test("conversation turns can interrupt stale speech and recover from host failures", () => {
  assert.match(voice, /let activeTurn = 0/);
  assert.match(voice, /const turn = \+\+activeTurn/);
  assert.match(voice, /speechOutput\.cancel\(\)/);
  assert.match(voice, /if \(turn !== activeTurn\) return/);
  assert.match(voice, /setPresence\("concerned"/);
  assert.match(voice, /setListeningControls\(\)/);
  assert.match(voice, /Speech output is not available in this browser/);
  assert.match(voice, /You can still talk to me by typing/);
});


test("task lifecycle events drive Hermit's live presence and honest interruption response", () => {
  assert.match(playground, /function presentTaskEvent\(event\)/);
  assert.match(playground, /window\.hermitTaskActive = true/);
  assert.match(playground, /window\.hermitTaskActive = false/);
  assert.match(playground, /execution-completed/);
  assert.match(playground, /step-verified/);
  assert.match(voice, /if \(window\.hermitTaskActive\)/);
  assert.match(voice, /I can't safely interrupt it here/);
  assert.match(playgroundCore, /onEvent/);
});


test("voice listening controls update from support and active-listening state without recursion", () => {
  assert.match(voice, /function setListeningControls\(\) \{\s*\$\("voice-listen"\)\.disabled = !speechInput\.supported \|\| listening;\s*\$\("voice-stop-listening"\)\.disabled = !speechInput\.supported \|\| !listening;\s*\}/);
  assert.doesNotMatch(voice, /function setListeningControls\(\) \{\s*setListeningControls\(\);/);
});


test("the inhabited Workshop is a viewport-filling primary encounter with Hermit anchored in the room", () => {
  assert.match(page, /href="\.\/experience\.html">Enter the inhabited Workshop/);
  assert.match(experience, /id="world"/);
  assert.match(experience, /height:100dvh/);
  assert.match(experience, /overflow:hidden/);
  assert.match(experience, /id="hermit-anchor"/);
  assert.match(experience, /id="hermit-speech"/);
  assert.match(experience, /id="composer"/);
  assert.match(experience, /prefers-reduced-motion:reduce/);
  assert.match(experience, /href="\.\/index\.html">Open the guide/);
});

test("Workshop scene focus updates bounded session context and Hermit's response from actual selected entities", () => {
  assert.match(world, /focusedEntity:null/);
  assert.match(world, /session\.revision\+\+/);
  assert.match(world, /function focusEntity\(id\)/);
  assert.match(world, /button\.addEventListener\("click",\(\)=>focusEntity/);
  assert.match(world, /session\.lastIntent=message/);
  assert.match(world, /session\.turns\+\+/);
  assert.match(experience, /data-prop="workbench"/);
  assert.match(experience, /data-prop="lamp"/);
  assert.match(experience, /data-prop="book"/);
});


test("host scene observations are versioned, provenance-checked, allowlisted, and revision-monotonic", () => {
  assert.match(experience, /hermit-host-observation\.js/);
  assert.match(sceneObservationSource, /hermit\.scene-observation\.v1/);
  assert.match(sceneObservationSource, /value\.source !== "host"/);
  assert.match(sceneObservationSource, /value\.revision <= latestRevision/);
  assert.match(sceneObservationSource, /acceptedKinds/);
  assert.match(sceneObservationSource, /allowedEntities/);
  assert.match(hostObservation, /hermit:host-observation-accepted/);
  assert.match(hostObservation, /hermit:host-observation-rejected/);
  assert.match(world, /hermit:host-observation-accepted/);
  assert.match(world, /session\.hostRevision/);
  assert.match(world, /focusEntity\(observation\.entityId\)/);
});


test("scene observation validator rejects forged, malformed, unknown, and stale host events", () => {
  const validate = sceneObservation.createSceneObservationValidator(["workbench", "lamp"]);
  const valid = {
    schema: "hermit.scene-observation.v1",
    source: "host",
    revision: 1,
    kind: "entity-focused",
    entityId: "workbench",
    observedAt: "2026-11-26T04:00:00.000Z"
  };
  const accepted = validate(valid);
  assert.equal(accepted.revision, 1);
  assert.equal(accepted.entityId, "workbench");
  assert.ok(Object.isFrozen(accepted));
  assert.equal(validate({ ...valid, revision: 1 }), null);
  assert.equal(validate({ ...valid, revision: 2, source: "visitor" }), null);
  assert.equal(validate({ ...valid, revision: 2, entityId: "untrusted-object" }), null);
  assert.equal(validate({ ...valid, revision: 2, observedAt: "not-a-date" }), null);
  assert.equal(validate({ ...valid, revision: 2, kind: "execute-command", entityId: null }), null);
  assert.equal(validate({ ...valid, revision: 2.5 }), null);
  assert.equal(validate({ ...valid, revision: 3, kind: "scene-changed", entityId: null }).revision, 3);
});


test("Hermit's identity is independent of replaceable shells and rigs", async () => {
  const embodiment = await import("../src/hermit-embodiment.js");
  assert.equal(embodiment.HERMIT_IDENTITY.id, "hermit");
  assert.equal(embodiment.HERMIT_IDENTITY.shellPolicy, "replaceable");
  assert.equal(embodiment.HERMIT_IDENTITY.rigPolicy, "host-selected");
  const request = embodiment.createRigExpressionRequest({ expression: "dance", intensity: 0.9, reason: "music" });
  assert.equal(request.target, "active-rig");
  assert.equal(request.expression, "dance");
  assert.ok(Object.isFrozen(request));
  let executed = false;
  const adapter = embodiment.createHermitEmbodimentAdapter({
    getActiveRig: async () => ({ id: "orb", expressions: ["idle", "greet"] }),
    requestExpression: async () => { executed = true; }
  });
  const unsupported = await adapter.express(request);
  assert.equal(unsupported.status, "unsupported");
  assert.equal(unsupported.rigId, "orb");
  assert.equal(executed, false);
});

test("music response policy requests a dance only from trusted, confident groove evidence", async () => {
  const { createMusicResponsePolicy } = await import("../src/hermit-music-response.js");
  const policy = createMusicResponsePolicy();
  const base = {
    schema: "hermit.music-observation.v1",
    source: "host",
    revision: 4,
    observedAt: "2026-11-26T04:00:00.000Z",
    bpm: 118,
    energy: 0.95,
    groove: 0.96,
    confidence: 0.95
  };
  const dance = policy.evaluate(base);
  assert.equal(dance.expression, "dance");
  assert.equal(dance.utterance, "DANCE PARTY!!!!!!!");
  assert.ok(Object.isFrozen(dance));
  assert.equal(policy.evaluate({ ...base, revision: 5, source: "visitor" }), null);
  assert.equal(policy.evaluate({ ...base, revision: 5, groove: 4 }), null);
  assert.equal(policy.evaluate({ ...base, revision: 5, confidence: 0.2 }).expression, "attend");
  assert.equal(policy.evaluate({ ...base, revision: 5, bpm: 900 }), null);
  assert.equal(policy.evaluate({ ...base, revision: 5 }), null);
  assert.equal(policy.latestRevision, 5);
});


test("embodiment adapter submits only validated requests and distinguishes host failures from movement", async () => {
  const { createRigExpressionRequest, createHermitEmbodimentAdapter } = await import("../src/hermit-embodiment.js");
  const request = createRigExpressionRequest({ expression: "greet" });
  let submitted = 0;
  const adapter = createHermitEmbodimentAdapter({
    getActiveRig: async () => ({ id: "avatar-rig", expressions: ["idle", "greet"] }),
    requestExpression: async ({ rigId, request: received }) => {
      submitted++;
      assert.equal(rigId, "avatar-rig");
      assert.equal(received, request);
      return { accepted: true };
    }
  });
  const result = await adapter.express(request);
  assert.equal(result.status, "submitted");
  assert.equal(result.result.accepted, true);
  assert.equal(submitted, 1);

  const forged = await adapter.express({ ...request, intensity: 4 });
  assert.equal(forged.status, "rejected");
  assert.equal(submitted, 1);

  const lookupFailure = createHermitEmbodimentAdapter({
    getActiveRig: async () => { throw new Error("private host detail"); },
    requestExpression: async () => { throw new Error("must not run"); }
  });
  assert.deepEqual(await lookupFailure.express(request), { status: "failed", stage: "resolve-rig" });

  const submitFailure = createHermitEmbodimentAdapter({
    getActiveRig: async () => ({ id: "avatar-rig", expressions: ["greet"] }),
    requestExpression: async () => { throw new Error("private host detail"); }
  });
  assert.deepEqual(await submitFailure.express(request), {
    status: "failed", stage: "submit-expression", rigId: "avatar-rig"
  });
});


test("Pages publishes the portable bot intent schema at its declared public path", () => {
  assert.match(pagesWorkflow, /cp -R schemas _site\/schemas/);
  assert.match(pagesWorkflow, /test -s _site\/schemas\/portable-bot-intent\.schema\.json/);
  assert.equal(
    portableIntentSchema.$id,
    "https://thesingularityworkshop.github.io/TheSingularityWorkshop.Hermit/schemas/portable-bot-intent.schema.json"
  );
  assert.equal(portableIntentSchema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.equal(portableIntentSchema.properties.schema.const, "hermit.portable-bot-intent");
});


test("Pages explains the portable multi-bot build boundary without overstating implementation", () => {
  assert.match(page, /href="#portable-builds">Portable bot builds/);
  assert.match(page, /id="portable-builds"/);
  assert.match(page, /One authored build\. Multiple bot runtimes\./);
  assert.match(page, /href="\.\/schemas\/portable-bot-intent\.schema\.json"/);
  assert.match(page, /href="\.\/docs\/PORTABLE_BOT_BUILDS\.md"/);
  assert.match(page, /target-specific/);
  assert.match(page, /a second independent bot consumer remain future proof gates/);
  assert.match(page, /id="portable-build-studio"/);
  assert.match(page, /id="assemble-portable-build"/);
  assert.match(page, /id="portable-build-digest"/);
  assert.match(page, /id="portable-build-output"/);
  assert.match(page, /the bot, adapter and manifest values are illustrative/);
  assert.match(page, /Target manifests, negotiation, authenticated approval/);
  assert.match(page, /<script type="module" src="\.\/assets\/hermit-portable-build\.js"><\/script>/);
  assert.match(portableBuildBrowser, /createHermitPortableBotPackage/);
  assert.match(portableBuildBrowser, /verifyHermitPortableBotPackage/);
  assert.match(portablePackageSource, /canonicalJson/);
  assert.match(portablePackageSource, /INTEGRITY_MISMATCH/);
  assert.match(portablePackageDocs, /not a digital signature/);
});


test("root encounter stages Hermit behind curtains and supports a reveal",()=>{assert.match(stagePage,/id="theatre-stage"/);assert.match(stagePage,/class="curtain left"/);assert.match(stagePage,/id="reveal-skip"/);assert.match(stagePage,/hermit-stage.css/);assert.match(stagePage,/hermit-stage.js/)});
test("curiosity demonstration labels its authored scene changes",()=>{assert.match(stagePage,/data-prop="workbench"/);assert.match(stagePage,/data-prop="tool"/);assert.match(stagePage,/data-prop="prototype"/);assert.match(stagePage,/scripted demonstration/) });

test("root stage provides eleven distinct original SVG character rigs",()=>{const rigs=["snake","dog","bird","humanoid","horse","cat","fox","wolf","rabbit","deer","dragon"];for(const rig of rigs){assert.match(stagePage,new RegExp('data-choice="'+rig+'"'));assert.match(rigArtwork,new RegExp('id="rig-'+rig+'"'));}assert.equal((stagePage.match(/data-choice="/g)||[]).length,11);assert.match(stagePage,/id="chosen-hermit"/);assert.match(stageScript,/function setRig\(element,name\)/);assert.match(stagePage,/hand-authored 2D SVG character illustrations/)});

test("Hermit's rig catalog has eleven forms and each has valid form-specific toys", async () => {
  const { HERMIT_RIGS, getRigToys, validateRigCatalog } = await import("../src/hermit-rig-catalog.js");
  const validation = validateRigCatalog();
  assert.equal(validation.valid, true, validation.errors.join("; "));
  assert.equal(validation.rigCount, 11);
  assert.equal(HERMIT_RIGS.dragon.label, "Golden Dragon");
  assert.equal(getRigToys("dragon").length, 5);
  for (const [id, rig] of Object.entries(HERMIT_RIGS)) {
    assert.ok(rig.toys.length >= 4, id + " should have a meaningful toy set");
    assert.equal(getRigToys(id).length, rig.toys.length);
    assert.ok(getRigToys(id).every(toy => toy.name && toy.description));
  }
  assert.deepEqual(getRigToys("unknown"), []);
});

test("the stage lets visitors select the western golden dragon and see its toy shelf", () => {
  assert.match(stagePage, /data-choice="dragon"[^>]*>Golden Dragon/);
  assert.match(rigArtwork, /id="rig-dragon"/);
  assert.match(rigArtwork, /dragon-wing/);
  assert.match(stagePage, /id="toy-shelf"/);
  assert.match(stagePage, /id="rig-toys"/);
  assert.match(stageScript, /getRigToys/);
  assert.match(stageScript, /function renderToys\(name\)/);
});

const chessPage = await readFile(new URL("../chess.html", import.meta.url), "utf8");
const chessBrowser = await readFile(new URL("../assets/hermit-chess.js", import.meta.url), "utf8");
const chessRules = await readFile(new URL("../src/chess-game.js", import.meta.url), "utf8");

test("the public stage links to the playable chess table", () => {
  assert.match(stagePage, /href="\.\/chess\.html">Play chess with Hermit/);
  assert.match(chessPage, /<h1>Hermit plays chess\.<\/h1>/);
  assert.match(chessPage, /id="board"/);
  assert.match(chessPage, /id="promotion"/);
  assert.match(chessPage, /id="difficulty"/);
  assert.match(chessPage, /id="history"/);
  assert.match(chessPage, /<script type="module" src="\.\/assets\/hermit-chess\.js"><\/script>/);
  assert.match(chessBrowser, /chooseHermitChessMove/);
  assert.match(chessBrowser, /getLegalChessMoves/);
  assert.match(chessBrowser, /applyChessMove/);
  assert.match(chessRules, /export function getLegalChessMoves/);
  assert.match(chessRules, /export function chooseHermitChessMove/);
  assert.match(pagesWorkflow, /cp chess\.html _site\/chess\.html/);
  assert.match(pagesWorkflow, /test -s _site\/assets\/hermit-chess\.js/);
  assert.match(pagesWorkflow, /test -s _site\/src\/chess-game\.js/);
});


test("the public Pages entry begins with a first-person encounter rather than a detached stage", () => {
  assert.match(rootPage, /url=\.\/first-person\.html/);
  assert.match(firstPersonPage, /Come meet Hermit/);
  assert.match(firstPersonPage, /Enter the Workshop/);
  assert.match(firstPersonPage, /id="view"/);
  assert.match(firstPersonPage, /type:"window"/);
  assert.match(firstPersonPage, /type:"shelf"/);
  assert.match(firstPersonPage, /type:"plant"/);
  assert.match(firstPersonPage, /type:"lantern"/);
  assert.match(firstPersonPage, /requestPointerLock/);
  assert.match(firstPersonPage, /KeyW/);
  assert.match(firstPersonPage, /KeyA/);
  assert.match(firstPersonPage, /KeyS/);
  assert.match(firstPersonPage, /KeyD/);
  assert.match(firstPersonPage, /Press <span class="key">E<\/span> to sit down with Hermit/);
  assert.match(firstPersonPage, /from "\.\/src\/checkers-game\.js"/);
  assert.match(firstPersonPage, /chooseHermitCheckersMove/);
  assert.match(firstPersonPage, /revision!==gameRevision/);
  assert.match(firstPersonPage, /gameRevision\+\+/);
  assert.match(firstPersonPage, /id="dialogue"/);
  assert.match(firstPersonPage, /deterministic checkers opponent—not a live language model/);
  assert.match(pagesWorkflow, /cp first-person\.html _site\/first-person\.html/);
  assert.match(pagesWorkflow, /cp stage\.html _site\/stage\.html/);
});


test("the first-person scene module parses before browser execution", () => {
  const match = firstPersonPage.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(match, "the first-person module script must exist");
  const source = match[1].trimStart().replace(/^import .*;\s*/, "");
  assert.doesNotThrow(() => new Script(source), "the inline scene module must be valid JavaScript");
});

test("the browser-hosted .NET 10 consumer pins the patched validation package line", () => {
  assert.match(browserProject, /Microsoft\.AspNetCore\.Components\.WebAssembly" Version="10\.0\.16"/);
});
