# Hermit 3D first-contact experience brief

**Status:** required direction; implementation not yet complete.  
**Owner:** Hermit.  
**Narrative authority:** StoryBuilder.  
**Primary navigation:** first-person (FPS).

## Why the current experience is insufficient

The current root route redirects to `first-person.html`. That page is a browser canvas raycast-style 2.5D portrayal with a hand-drawn Hermit character cue and a DOM checkers overlay. It establishes useful movement, look, approach, sit, play and stand interaction, but it is not a true 3D world. The separate .NET WebAssembly embodied-reach lab demonstrates a deterministic two-joint planar kinematic controller; it is not a 3D body, locomotion system, or integrated scene. Neither exhibit satisfies the new primary Pages requirement.

## Experience promise

The visitor does not browse a Hermit webpage. The visitor enters the Workshop and meets Hermit in a shared spatial environment. The scene should create a lasting impression through scale, craft, warmth, intelligence and meaningful interaction—not shock tactics or cheap horror.

The first encounter should communicate three things without a conventional marketing page:

1. Hermit is present as an embodied character in the same world as the visitor.
2. Hermit can attend to real visitor interaction and collaborate on a task, while accurately distinguishing observation, inference and unknown state.
3. Hermit is an orchestrator of capabilities and creative work, not merely a chat interface or an omnipotent agent.

## Opening sequence (pending StoryBuilder canon)

1. **Threshold:** enter a fully navigable Workshop with a strong sense of depth, scale, material, lighting and spatial audio. The environment itself is the introduction.
2. **Awakening:** scene elements respond to real input and host-confirmed observations. No fabricated awareness or invisible sensor claims.
3. **First contact:** Hermit is revealed in world space, with a readable silhouette, posture, idle motion and grounded attention cues. A temporary procedural 3D proxy may be used during development, but it must be clearly labelled as a proxy and cannot be the final character treatment.
4. **Invitation:** Hermit invites the visitor to approach a shared table. The checkers board is physically situated in the scene; joining, playing and leaving are spatial interactions. Keep `src/checkers-game.js` as the authoritative rules engine.
5. **Possibility:** spatial work surfaces hint at making, narration, learning and environment interaction. Each demonstration labels live implementation, deterministic fixture, simulation and planned integration accurately.
6. **Continuity:** visitor can replay, return to the Workshop, or follow a relevant ecosystem destination.

StoryBuilder issue [#48](https://github.com/TrentBest/StoryBuilder/issues/48) requests the canonical, versioned scene/beat plan and continuity decisions. Hermit implements the accepted plan; it does not invent competing canon.

## Technical direction

- Use a true perspective 3D presentation path. Prefer the existing Visualize-owned browser WebGPU runner and its host-controlled observer API over a second Experience-owned renderer. A raycast corridor, 2.5D billboard world, CSS perspective stage, or flat illustration does not pass.
- Use world-space geometry and depth, a perspective camera, material/lighting treatment, spatially anchored objects and interaction affordances.
- Support desktop keyboard/mouse and touch navigation; pointer lock remains optional and escapable.
- Establish collision/bounds and world-space focus/interaction checks. Physics owns physical outcomes if and when integrated; a browser collision proxy must be labelled as such.
- Render Hermit as world-space 3D geometry/rig. Renderer owns observer-relative representation selection and renderer-neutral frame semantics; Visualize owns scene manifestation, resource validation and backend execution. Gestures owns motion procedures/evaluation; Physics owns physical state and outcomes. The Experience host owns camera/input lifecycle, FPS navigation, accessibility and interaction authority. Hermit composes the scene and coordinates these owners; it does not impersonate them.
- Keep the scene full viewport. Contextual conversation, task and evidence surfaces should be compact, collapsible and diegetic rather than a dashboard.
- Provide skip/replay, reduced-motion behavior, captions, keyboard access, mobile controls and a no-audio path to all essential meaning.
- Respect explicit consent for audio input/output and any capture. No automatic microphone or screen capture.

## Reference implementation and boundaries

[FSM_UserIO BLACKOUT PROTOCOL](https://github.com/TrentBest/FSM_UserIO/blob/development/docs/demos/blackout-protocol.html) is the technical reference for a custom WebGL first-person renderer, camera movement, world-space prompts, scene progression and inspectable interaction traces. Its mission fiction, hostile tone, content and narrative are not Hermit's story and must not be copied. FSM_UserIO remains the semantic input/output contract owner; the demo is not a runtime dependency.

The Hermit .NET WebAssembly embodied-reach exhibit is a separate proof of bounded planar kinematics and NeuralNetworks proposal evaluation. It must not be presented as a 3D avatar or live connection to the Pages shell.

## Ownership

| Domain | Owner |
|---|---|
| Goals, capability orchestration, interaction/session semantics, technical truth | Hermit |
| Canon, beats, character intent, continuity, destination placement | StoryBuilder |
| Source-neutral semantic interaction contracts | FSM_UserIO |
| Observer-relative representation policy and frame semantics | Renderer |
| Scene manifestation, resource validation and backend execution | Visualize |
| Browser/desktop host surfaces, camera/input lifecycle and accessibility | Experience host |
| Pose/motion procedures and evaluation | Gestures |
| Physical state, collision and physical outcomes | Physics |
| Lifecycle, permissions, authoritative observations and execution | Host / FSM_Execution |
| Human review, creative direction and publication authorization | Visitor / repository owner |

## Acceptance gates

- [ ] Root route opens the true 3D first-contact scene; old 2.5D entry is no longer the primary experience.
- [ ] Automated validation confirms a WebGL context and perspective camera path.
- [ ] Scene uses world-space geometry with visible depth, camera movement and spatially anchored interactables.
- [ ] Hermit has a world-space 3D body/rig; no flat portrait, billboard or DOM mascot.
- [ ] Visitor can approach Hermit and the table; focus and interaction prompts reflect actual scene state.
- [ ] Collision/bounds prevent traversal through solid room geometry.
- [ ] Checkers behavior remains authoritative and existing game tests pass.
- [ ] Cinematic matches an owner-reviewed StoryBuilder plan revision.
- [ ] Skip/replay, reduced motion, captions, keyboard/touch access and no-audio comprehension pass.
- [ ] Live, fixture, simulated and planned capabilities are distinguished in-scene and in documentation.
- [ ] Exact-source Pages artifact and automated tests pass; desktop and mobile manual inspection is recorded.
- [ ] Deployment remains behind the existing explicit manual gate. No automatic release, publication, or master mutation.

## Delivery sequence

1. **Completed:** adopt StoryBuilder's canonical `storybuilder.authored-scene-beat.v1` contract through Hermit's strict, read-only, file-mediated consumer. The consumer preserves exact manifest bytes/digest, trusted source commit, workspace/scene/revision identity, beat UUIDs and authored order, text alternatives, and the distinct `storySceneRef` through production/journal validation. See [consumer contract](STORYBUILDER_SCENE_BEAT_CONSUMER.md) and its deterministic tests.
2. **Awaiting StoryBuilder authoring handoff:** [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48) requests a Hermit-specific six-beat first-contact proposal in the v1 manifest shape, with scene status `readyForReview` and every beat `proposed`. The requested status describes the deliverable StoryBuilder is being asked to author; it is not evidence that a Hermit manifest has been delivered. At the latest handoff check, the issue still contains the request but no authored Hermit manifest, scene/revision IDs, beat IDs, source commit, or digest. The proposal will remain unaccepted until owner review. Hermit will pin and map only the exact exported bytes after that handoff.
3. **Completed audit:** inspect BLACKOUT PROTOCOL as an input/accessibility reference and inspect Renderer/Visualize contracts and browser samples. No duplicate renderer is being added to Hermit.
4. **Blocked on shared owner seam:** Visualize must provide the reusable browser WebGPU backend/host path that consumes a Renderer-adapted `VisualizerFrame`, logical resource catalog and provenance sidecar. Visualize issue [#62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62) tracks this. The current Starbase 01 and Soldier Field runners are browser 3D samples, not that generic frame path.
5. Build the true-3D Workshop vertical slice through the approved Visualize path, while the Experience host owns FPS input/camera lifecycle, focus, collision/reachability and accessibility.
6. Bring Hermit's character representation and the checkers table into world space; retain `src/checkers-game.js` as the authoritative rules engine.
7. Add canonical cinematic beats, diegetic context, captions, mobile controls and accessibility paths; align all documentation to verified behavior.
8. Build and inspect the exact Pages artifact. Do not deploy until the artifact and manual review satisfy the gates.


## Current cross-repository renderer audit — 2026-12-13

This audit narrows the integration choice to the existing Workshop owners. It does not claim that Hermit's Pages route has already changed.

### Renderer: observer policy and frame semantics

Renderer is graphics-API-independent. Its current public contracts include `RenderView` (observer position plus view/projection matrices), `RenderDrawCommand` (geometry/material identities, world transform, draw ranges, representation and optional semantic entity/part IDs), and `RenderFrame` (ordered immutable commands plus optional source revision provenance). Renderer does not create WebGPU/WebGL/Vulkan objects or present pixels. See [Renderer's GPU boundary](https://github.com/TrentBest/TheSingularityWorkshop.Renderer/blob/development/docs/GPU_BOUNDARY.md).

### Visualize: manifestation and backend execution

Visualize already has the C# `RendererFrameAdapter` and `IVisualizerBackend` contracts. The adapter maps Renderer commands into a backend-neutral `VisualizerFrame` and carries source provenance in a sidecar. Its static SVG backend is CPU artifact generation; its optional Vulkan proof is offscreen software-Vulkan execution on Mesa lavapipe. Neither is browser-hosted interactive presentation.

Visualize also owns real browser WebGPU samples: [Starbase 01 WebGPU Runner](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/tree/development/samples/Starbase01/WebGpuRunner), [Soldier Field WebGPU Runner](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/tree/development/samples/SoldierField/WebGpuRunner), and [Array-First workload](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/tree/development/samples/ArrayFirstWorkload/WebGpuRunner). Starbase 01 has procedural 3D geometry, depth testing, a perspective camera and a bounded camera-only walkabout. Soldier Field adds a versioned observer API with readiness/capability reporting, coordinate-space identity, validated position/quaternion, perspective projection, logical viewport and immutable observer snapshots. Array-First consumes shared binary arrays and a versioned Renderer policy trace to gate synthetic upload cohorts; it does not consume a live cross-process Renderer frame. These samples demonstrate browser WebGPU execution and increasingly useful host-controlled observer/data seams, but none establishes the generic `RendererFrameAdapter` → `VisualizerFrame` + resource catalog + provenance sidecar → browser WebGPU backend path. The camera samples do not establish Physics locomotion/collision.

Hermit's Pages workflow currently pins Visualize source at `4f0ad4a7762b860459455416dbc45d52c9e88611` for the existing static-SVG authoring path. That pinned source includes the earlier Starbase exterior sample; it is not the current development runner revision and is not currently wired into Hermit's Pages route. Any future reuse must update the pin to an explicitly reviewed exact commit and add artifact/source assertions.

### FSM_UserIO: input reference, not a renderer dependency

[FSM_UserIO BLACKOUT PROTOCOL](https://github.com/TrentBest/FSM_UserIO/blob/development/docs/demos/blackout-protocol.html) is a separate custom WebGL implementation. It demonstrates a perspective camera, world-space prompts, desktop pointer-lock and keyboard input, independent mobile movement/look surfaces, captions, reduced-motion handling and a no-WebGL fallback. Its browser scene is not a Visualize backend and does not load the compiled FSM_UserIO assembly. Hermit uses it as an input/accessibility reference only; it does not copy its mission fiction or depend on its runtime.

### Selected integration direction and remaining gates

- Keep Renderer and Visualize as the owners of representation policy and manifestation respectively. Do not add a parallel WebGL/WebGPU engine to Hermit.
- Coordinate with Visualize issue [#62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62) to generalize the existing browser WebGPU path so it can consume a Renderer-adapted `VisualizerFrame`, resource catalog and provenance sidecar.
- Hermit supplies Experience-owned scene meaning, stable scene identities, authored content mapping, and the host-level first-contact composition. The host owns FPS camera/input lifecycle, focus, interaction range, accessibility and collision authority.
- Physics-backed collision and Gestures-backed character motion remain separate future integrations. A bounded browser camera is not Physics locomotion; a procedural character proxy is not a Gestures rig.
- StoryBuilder issue [#48](https://github.com/TrentBest/StoryBuilder/issues/48) remains the canonical first-contact scene/beat plan dependency. The plan must be owner-reviewed before Hermit maps its beats into the Pages sequence.

Until the Visualize browser frame/backend handoff and StoryBuilder plan are available, the root route remains the existing 2.5D prototype and the true-3D gate remains open. This is an explicit implementation blocker, not a claim of completed 3D integration.


## Current delivery checkpoint — 2026-12-14

- Hermit's latest Pages build [run #817](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628922), at source `148d16e0c19a829488fadbf576527da3635c1b67`, completed successfully. The assembly, exact-source stamping, browser-hosted embodied-reach build, runtime/learning checks, static showcase assembly and artifact upload all passed. The separate deploy job was **skipped** by the manual gate. This is an artifact build, not a public deployment.
- Exact-head [Verify #885](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628624), [Sith Policy #929](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628910), and the [CreatorNetwork local creator/origin proof #21](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628628) succeeded at the same source commit.
- The StoryBuilder v1 consumer is implemented; the Hermit-specific authored scene is still a requested proposal. The proposal request is recorded in [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48#issuecomment-7684818281).
- The primary Pages route remains the raycast-style 2.5D prototype. The true-3D gate is still open. No WebGPU renderer handoff, production Hermit 3D rig, Physics-backed locomotion/collision, or approved canonical first-contact plan is claimed.
- No deployment, release, package publication, merge, branch deletion, or `master` mutation was performed.

## Latest verified artifact checkpoint — 2026-12-14

The latest exact-source Pages artifact is [build #820](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979831), from `development` source `75c30e8a00c21b5e44c3ad2f8b30e9e5d3a8e054`. Exact-source [Verify #888](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979478), [Sith Policy #932](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979502), and [CreatorNetwork proof #24](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979479) passed. The `github-pages` artifact uploaded successfully (11,504,877 bytes; SHA-256 `779fd007d0572a41819a03065d5df2fa408cd71ae146b45ece0b8f011bec85a4`); deployment was skipped by the manual gate. This is not a public deployment. The 2.5D primary route, unreviewed StoryBuilder plan, missing generic Visualize browser frame/backend handoff, and host/Physics locomotion and collision integration remain open. See [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48), [Visualize #62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62), and [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14).

## Shared browser submission checkpoint — 2026-12-15

Visualize has added the versioned `visualize.browser-submission.v1` CPU export seam on its `development` branch ([exporter commit](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/commit/f5e58251cbd07e8a793de2cf5733a3fff8ff5dd3)). The envelope carries observer/view matrices, ordered draw commands, logical geometry/material/instance snapshots, selected representation, entity/part identity, image-composition provenance, and source revision metadata. It serializes logical resource IDs and CPU snapshots, not GPU handles.

The exporter implementation's initial exact-commit Build/Test passed ([Visualize run #2214](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49695257477)). Follow-up test commits currently fail to compile because three assertions pass `JsonElement` values to an enumerable assertion overload ([run #2218](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49695356678), `VisualizerFrameSubmissionExporterTests.cs` lines 77, 83 and 84). Therefore the current follow-up contract is not yet green and is not ready to be treated as a verified consumer baseline. The browser decoder/backend, actual Renderer-driven WebGPU submission, host canvas lifecycle, and pixel proof remain open.

Hermit should consume this exact v1 envelope only after Visualize's follow-up tests pass and the browser decoder/backend contract is published. Hermit must not implement a parallel renderer or infer GPU/browser capability from CPU serialization tests.

StoryBuilder #48 remains awaiting the Hermit-specific six-beat authored scene manifest; its generic v1 consumer in Hermit is already implemented. The primary route remains the 2.5D prototype until the StoryBuilder canon, Visualize browser backend, host navigation/focus/collision, and 3D character gates pass.

A separate Pages build blocker was fixed in [Hermit commit 124c9a9](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/124c9a9fcb97680b9028a04ab572fe6ac33f5592): the SURPS campaign workflow now retains its validated immutable proposal snapshot rather than revalidating its own normalized output (which includes the computed `status` field). Exact-head Verify, Pages, CreatorNetwork integration and Sith Policy runs are queued; success is not yet established. No deployment is claimed.

## Exact-head recovery verification — 2026-12-16 04:15 UTC

The SURPS snapshot fix and the documentation commits are now reflected in a successful Pages artifact assembly at exact development source `eb0d1a9bd626e00bca4d7af8753fb18c29ab9650`:

- [Pages build #922](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716325369) — assembly and artifact upload passed; deploy job was skipped by the manual gate.
- Artifact: `github-pages`, 11,530,410 bytes, SHA-256 `f2c060ee0ed3246b2b5012c0213f215a6a637d92b3c7bf6c6c54f9dc6e8fdeca`.
- [CreatorNetwork local creator/origin proof #126](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324886) — passed.
- [Verify #990](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324857) and [Sith Policy #1036](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324851) were still queued at this checkpoint; do not claim either passed.

This confirms the earlier Pages assembly blocker is cleared for this source and that the private/local CreatorNetwork proof passed. It does not prove the public deployment, live provider generation, remote publishing, or the true-3D Pages target. The primary route remains the 2.5D prototype. StoryBuilder #48 still has no Hermit-authored six-beat proposal handoff, and Visualize #62 still lacks the verified browser WebGPU consumer/backend path. No deploy, release, package publication, merge, branch deletion or `master` mutation occurred.


## Current cross-repository 3D status — 2026-12-16

The latest Hermit Pages build is now verified at exact source `80c598b42446c80bca4d7af8753fb18c29ab9650`: [Pages #925](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717176196), [Verify #993](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175690), [CreatorNetwork #129](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175684), and [Sith Policy #1039](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175714) all passed. The Pages artifact is 11,533,558 bytes with SHA-256 `6ff65d55466cda6de238492110a70be795724c8e74000974c54c18f60f8198b2`; deployment was skipped. The build includes the source-pinned .NET 10 WebAssembly reach lab, but that exhibit remains a separate planar kinematics proof and does not make the primary Workshop route 3D.

Visualize's current `development` head is `e1a54cbda1c3dbc4f4c180baab94f82afb8bf2b3`. It now contains `samples/ArrayFirstWorkload/WebGpuRunner/browser-submission.mjs`, a CPU-only validator/decoder for `visualize.browser-submission.v1`, with regression tests for schema, provenance, resource references, indexed/base-vertex ranges, instance ranges, and invalid layouts. Visualize's own GPU-backend notes explicitly say this decoder does **not** create WebGPU resources, acquire a canvas/device, upload resources, submit draws, or prove pixels. Its exact-head Build/Test, Renderer integration proofs, Sith Policy, and Pages workflows were queued when checked. This advances the transport/validation seam but does not close the reusable WebGPU backend gate in [Visualize #62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62).

StoryBuilder #48 still has no Hermit-specific authored six-beat manifest handoff. Hermit's strict read-only consumer is ready to consume exact authored bytes; no substitute canon is authored here. The root route remains the 2.5D prototype until the Visualize backend, StoryBuilder plan, host movement/focus/collision/accessibility, and world-space Hermit representation are implemented and verified. See [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14).

The current Hermit `development` head is `943c3ff46e87c483d4eeb7ad220d2f89aeb2b78a`, a generated Sith-policy-evidence refresh after the four passing runs above; do not describe those runs as executing against this later head. No deployment, release, package publication, merge, branch deletion, or `master` mutation occurred.


## Latest exact-head verification — 2026-12-17

Hermit's current documentation head `ff7219f2e5e680a9990fb147c6386037a9a8fc48` completed all four exact-source checks successfully:

- [Verify Hermit #1000](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572342) — passed.
- [CreatorNetwork local creator/origin proof #136](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572516) — passed.
- [Sith Policy #1047](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572376) — passed.
- [Pages artifact build #932](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572677) — assembly and artifact upload passed; deploy was skipped by the manual gate.

The exact-source `github-pages` artifact is 11,533,189 bytes with SHA-256 `97e337a766e7828da9144f39da6e4e6057db86824b3d5cf5a8eb410fcfe35595`. This is verified artifact evidence, not a public deployment. The root Pages route remains the 2.5D prototype; the true-3D gate remains open pending the canonical StoryBuilder first-contact scene, Visualize-owned Renderer-to-WebGPU path, and host-owned embodiment/navigation/collision/accessibility work. No deploy, release, package publication, merge, branch deletion, or `master` mutation occurred.


## Technical reference refresh — 2026-12-17

### BLACKOUT PROTOCOL: source-verified 3D and input reference

The current [FSM_UserIO BLACKOUT PROTOCOL source](https://github.com/TrentBest/FSM_UserIO/blob/development/docs/demos/blackout-protocol.html) acquires a native WebGL context through canvas.getContext("webgl", ...) and owns its shader program, projection/view/model matrices, depth-tested scene draw, and animation loop. It is a real perspective 3D reference—not a raycast scene. The inspected source also provides a staged camera cinematic, pointer-lock desktop look, keyboard movement, independent mobile movement/look surfaces, world-space interaction prompts, captioned beat text, reduced-motion handling, and an explicit no-WebGL fallback.

Reuse the engineering lessons and semantic interaction patterns only. Do not import the BLACKOUT page as a runtime, copy its renderer into Hermit, or borrow its military/alien narrative. The demo is a technical reference owned by FSM_UserIO, not a replacement for the Renderer/Visualize rendering boundary.

### Visualize: browser WebGPU samples and verified progress

The current Visualize development branch includes three distinct browser WebGPU samples:

- [Starbase 01](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/tree/development/samples/Starbase01/WebGpuRunner) is a procedural 3D exterior/interior scene with depth testing, perspective camera, host-supplied observer pose/projection/viewport, a bounded camera-only hangar walkabout, deterministic camera arrival and explicit limits (no Physics locomotion/collision, no live Renderer frame).
- [Soldier Field](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/tree/development/samples/SoldierField/WebGpuRunner) has a validated host observer API and a generated Renderer policy snapshot that selects the Visualize workload. The browser consumes that generated matrix; it does not dynamically execute the Renderer scheduler or prove live Renderer bucket publication.
- [Array-First](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/tree/development/samples/ArrayFirstWorkload/WebGpuRunner) validates and exercises shared-array transport; it is not a renderer for the visualize.browser-submission.v1 frame envelope.

Visualize's browser-submission decoder now rejects values that overflow the declared float32 upload representation, including geometry positions, transforms, observer vectors and material/instance colors. The exact-source commit [435c540](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/commit/435c5408efe51883c34d7f9c53b0ad44cba2e909) passed Build/Test [#49978097830](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097830), observer-driven Renderer→Visualize presentation [#49978097760](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097760), Capsule Clinic Renderer proof [#49978097806](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097806), Sith Policy [#49978097886](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097886), and Pages artifact build [#49978098085](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978098085). The Pages artifact build succeeded; deployment was skipped by the explicit manual gate. The subsequent Visualize development head is a documentation handoff refresh; do not transfer those exact-source results to another SHA.

These are meaningful WebGPU and Renderer integration advances, but the browser-submission envelope still has no generic WebGPU consumer that creates resources, uploads revisions, issues its indexed draw, proves browser pixels, and owns surface/device resize, loss and disposal. The Starbase/SoldierField samples are not yet that reusable frame backend. Hermit should consume the shared Visualize contract, not copy either sample's GPU pipeline.

### Current implementation decision

Hermit remains on the existing 2.5D root route until the shared frame/backend contract, canonical StoryBuilder first-contact manifest, and host-owned navigation/embodiment/accessibility gates are satisfied. The next Hermit-owned work is to specify and test the scene composition and interaction contract against those owner seams—not to add a second WebGL/WebGPU renderer or invent StoryBuilder canon.
