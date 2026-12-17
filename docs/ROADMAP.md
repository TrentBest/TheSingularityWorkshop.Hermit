# Hermit domain roadmap

This roadmap distinguishes the domain vision from current executable evidence.

## Foundation: persistent companion and local planning
- [x] Define one personal full-size Hermit per developer.
- [x] Define Mini and Titan forms as coordinated worker manifestations.
- [x] Specify GOAP-first local planning and bounded idle behavior.
- [x] Add deterministic, bounded GOAP planning primitive and tests.
- [x] Add a versioned, immutable world-state snapshot contract for the deterministic Pages fixture.
- [x] Let the player author bounded scene objects; validate and version the world before making them observable to Hermit.
- [x] Upgrade world snapshots to schema v2 with bounded primitive shape, dimensions, transform, material, and explicit affordance metadata; expose these observations to Hermit's inspect capability and the Pages scene authoring UI.
- [x] Define a versioned provider-neutral physical-action proposal and environment-adapter boundary with stale-observation rejection and post-action verification ([contract](PHYSICAL_ENVIRONMENT_ADAPTER.md)); owner-domain alignment and production adapters remain open.
- [ ] Define canonical affordance and motion contracts with Gestures/Physics; the Hermit adapter is not a substitute for either owner.
- [x] Add bounded plan execution with per-action policy, post-action verification and observation reconciliation.
- [x] Define and test versioned task-checkpoint serialization and recovery classification.
- [x] Add a host-backed checkpoint repository contract with atomic compare-and-swap, monotonic revisions, guarded deletion and recovery classification tests.
- [x] Integrate optional task-loop checkpoint writes before consequential invocation, after verified actions, and on verified completion; test that an existing task checkpoint is not overwritten.
- [x] Implement safe `executeLoop` resumption from ready checkpoints, including host-mediated reconciliation for interrupted actions; test restored state, task mismatch and terminal guards.
- [ ] Supply and verify a production durable adapter per host.
- [x] Specify cross-device continuity: shared companion identity/state separated from device presence and local capability authority.
- [x] Implement a process-local two-shell reference store with shared versioned state, idempotent events and shared checkpoint adapter.
- [x] Test that phone/web and desktop/AnyApp shell fixtures share identity and task progress without sharing local capabilities; test stale-write rejection.
- [x] Demonstrate end-to-end `executeLoop` continuation from phone/web to desktop/AnyApp using one shared checkpoint authority.
- [ ] Define versioned continuity records, authenticated owner identity, device enrollment/revocation and host-scoped grants.
- [ ] Implement owner-scoped durable continuity storage, process-safe conditional writes, append-only events and paged change-feed cursors.
- [ ] Integrate real authenticated web and AnyApp shells with one Hermit identity and independent host policy.
- [ ] Add offline queue, conflict, revocation, deletion propagation and multi-device recovery tests.

## Cross-device continuity
- [x] Specify the shared-companion / local-authority architecture and threat boundaries.
- [x] Implement a process-local two-shell continuity reference proof.
- [x] Verify shared identity, shared state, duplicate event suppression, shared checkpoint restore, local capability isolation and stale-write rejection in automated tests.
- [ ] Implement authenticated server-side continuity and device enrollment.
- [ ] Connect the web shell and AnyApp desktop shell to one Hermit identity.
- [ ] Verify offline and conflict recovery.

## Capability discovery
- [x] Define and test a provider-neutral, versioned host capability catalog with shell-scoped discovery, bounded declarative input schemas, risk metadata and explicit approval metadata.
- [x] Validate untrusted capability arguments against the selected shell's declared schema and return a detached immutable snapshot before host handoff.
- [x] Add a provider-neutral host dispatcher that requires host authorization on every invocation, enforces approval if either host policy or catalog metadata requires it, and invokes only trusted host-injected handlers.
- [x] Test physical-environment adapter composition through the dispatcher, including authorization, explicit approval, post-approval policy recheck, and denial before environment execution.
- [x] Wire the browser playground's host-owned fixture catalog into voice capability discovery.
- [ ] Supply equivalent host-owned catalogs to AnyApp, server and VR shells.
- [ ] Integrate the tested dispatcher with the browser playground's real host policy and post-action verification.
- [ ] Inject host-owned capability catalogs into AnyApp, server and VR shells; keep authorization and execution in each host's policy boundary.
- [ ] Render live capability discovery through GUI and route selected capability IDs through Hermit's validated planner and execution loop.

## Voice interaction
- [x] Define host-neutral speech synthesis and streaming recognition adapter contracts with explicit cancellation and error outcomes.
- [x] Add browser speech output and optional recognition to the Pages shell, with a typed fallback.
- [x] Route a narrow fixture voice grammar through existing capabilities; keep world-changing actions behind host approval.
- [ ] Integrate a high-accuracy host-local recognizer (evaluate Whisper-class transcription) for AnyApp and other shells.
- [ ] Build a repeatable speech evaluation corpus for Workshop vocabulary, noisy environments, accents, interruptions, latency and offline behavior.
- [ ] Add natural-language "how can I?" capability discovery and GUI composition through the live Hermit planner/model boundary.

## SURPS companion and diegetic experience
- [x] Specify the Hermit × SURPS ownership boundary, companion roles, diegetic GUI direction, rig-neutral embodiment, Mini/Titan manifestations and retrieval-first Oracle strategy ([SURPS integration contract](SURPS_INTEGRATION.md)).
- [ ] Map the actual SURPS source types, versions and authoritative operations to a narrow Hermit host adapter.
- [x] Add a provider-neutral, read-only SURPS session/participant/knowledge observation contract with immutable snapshot and host-adapter tests ([contract](SURPS_OBSERVATION.md)); canonical SURPS type mapping remains open.
- [ ] Demonstrate Hermit controlling one companion action in a solo session, with SURPS adjudication and host verification.
- [ ] Add role-scoped NPC portrayal and a bounded GM facilitation loop.
- [ ] Build a living SURPS character sheet using GUI semantic state and Renderer/Visualize presentation.
- [ ] Build a rig-neutral pose-capture and Gesture timeline authoring surface.
- [ ] Demonstrate a safe, interruptible non-humanoid idle behavior after the required rig and Physics adapters exist.
- [ ] Tie Mini/Titan construction manifestations to idempotent microbundle task events and measured representation budgets.
- [ ] Evaluate an Oracle retrieval prototype against held-out Workshop API/contract questions; preserve provenance and explicit uncertainty.

## Portable bot-build ecosystem

- [x] Establish the cross-bot build-system architecture and ownership boundaries in [Hermit #12](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/12).
- [x] Draft the smallest useful platform-neutral, versioned, data-only bot-build intent vocabulary, explicit non-goals, and a JSON Schema Draft 2020-12 structural schema ([contract draft](PORTABLE_BOT_BUILDS.md), [intent schema](../schemas/portable-bot-intent.schema.json)).
- [x] Add a deterministic contract-specific validator and positive/negative fixtures for the draft 0.1.0 intent subset, including duplicate IDs, branch goal references, unknown fields, bounded operators, and operator/value compatibility; this is not a general JSON Schema Draft 2020-12 validator.
- [ ] Add full Draft 2020-12 schema conformance validation and broaden malformed-input fixtures before relying on third-party package interchange.
- [ ] Define machine-readable bot capability manifests, adapter contracts, supported contract versions, and version negotiation.
- [ ] Implement deterministic, fail-closed compatibility diagnostics; unsupported semantics must never be silently dropped or improvised.
- [ ] Define immutable package identity/revisions, integrity, dependencies, provenance, and host-attested approval as separate records.
- [ ] Add adversarial contract tests for unknown capabilities, unsupported constructs, stale adapters/bot builds, missing dependencies, conflicts, tampering, and unauthorized execution.
- [ ] Complete SingularityBot as the first end-to-end consumer by adapting its canonical tactic catalog and native validation; do not duplicate executable definitions in Hermit.
- [ ] Prove portability with a second independent bot/runtime and shared intent over explicitly overlapping capabilities.
- [ ] Compare builds through target-owned authoritative evidence and repeatable experiments; keep outcome evidence separate from authorization and promotion.

## StarCraft strategic player
- [x] Define Hermit's role as strategic player/commander over SingularityBot's existing runtime, with controller composition as the control surface ([architecture](STARCRAFT_STRATEGIC_PLAYER.md); not a live integration).
- [x] Record cross-repository implementation scope, ownership, player-observation fairness, proposal lifecycle, and acceptance gates in [Hermit #10](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/10).
- [ ] Audit the exact SingularityBot development contracts/catalogs and identify the first executable Terran controller composition.
- [ ] Define and test the versioned pre-match build/configuration proposal contract against SingularityBot's canonical descriptors, including race/matchup-conditioned registered openings.
- [ ] Select the real host-to-Hermit observation/proposal handoff; do not invent a transport or expose observer data.
- [ ] Prove deterministic pre-match configuration validation and freeze the accepted build into the match manifest; the running bot executes independently without a Hermit decision loop.
- [ ] Demonstrate one controlled Terran match using a Hermit-selected pre-match build, followed by fire-and-forget bot execution and complete trace.
- [ ] Compare Hermit-selected builds against baseline through ServerSC2's authoritative match/replay and experiment evidence gates; feed results into future between-match configuration choices.

### Human-authored tactics
- [x] Define the human tactic-authoring and explicit-authorization milestone in [Hermit #11](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/11).
- [ ] Expose the canonical, versioned tactic catalog and parameter schemas from SingularityBot; Hermit must consume descriptors rather than duplicate executable definitions.
- [ ] Build a Hermit authoring surface for selecting, ordering, parameterizing, and conditionally composing only catalog-supported tactics.
- [ ] Show compatibility, dependencies, conflicts, budgets, fallback behavior, and a readable effective-configuration preview before approval.
- [ ] Bind explicit host-authorized human approval to an immutable configuration revision/hash and target match; any edit requires revalidation and reapproval.
- [ ] Validate and freeze the approved configuration in SingularityBot and the ServerSC2 match manifest, then execute fire-and-forget.
- [ ] Trace the human-authored configuration and approval to authoritative match/replay evidence; reject stale, unknown, incompatible, malformed, or unauthorized configurations.

## Singularity Laboratories companion integration
- [x] Define and test a bounded, versioned, host-neutral Laboratory discovery projection and intent-only proposal contract ([integration contract](SINGULARITY_LABORATORY_INTEGRATION.md)).
- [x] Add an explicit Laboratory connection status surface to the Hermit Pages experience; it remains disconnected until a trusted host supplies a validated snapshot.
- [ ] Receive the canonical Laboratory-owned discovery/facility/result projection and mounting guidance from [Singularity Laboratories issue #8](https://github.com/TrentBest/TheSingularityWorkshop.SingularityLaboratories/issues/8).
- [ ] Mount Hermit as a companion inside the Laboratory campus/experience without transferring Hermit identity or agency to the Laboratory.
- [ ] Connect a trusted host adapter with authenticated origin/source, session binding, replay protection, and host-owned authorization.
- [ ] Demonstrate a read-only laboratory inspection and a host-approved campaign-draft proposal; do not execute campaigns until the Laboratory's admission and evidence path is integrated.

## Embodiment and interaction
- [x] Add an isolated .NET consumer conformance harness for the Gestures v1 two-joint armature and NeuralNetworks stateless reach-proposal fixture ([adapter contract and limits](EMBODIED_REACH_ADAPTER.md); live Hermit shell integration is not claimed).
- [x] Verify the pinned-source .NET harness through exact-commit CI and retain its test evidence ([Hermit #9](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/9)). The run on `b6eece2d9c802cb9eb78ba83e6a43f3fa372780d` passed all 6 tests (0 failed, 0 skipped) against the pinned Gestures and NeuralNetworks snapshots: [run 46090780281](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46090780281).
- [x] Publish the same pinned Gestures/NeuralNetworks consumer as a browser-hosted .NET WebAssembly lab on Pages; expose actual kinematic observations and adapter evidence without claiming physical simulation.
- [ ] Connect the JavaScript Hermit shell to that browser runtime through a versioned, origin-checked bridge with session/step correlation and host-owned policy.

- [ ] Select and test the actual host/runtime handoff for Hermit's JavaScript shell; do not invent an in-process .NET reference or cross-process protocol.
- [ ] Define articulated body, joint, reach, grip, force, balance and locomotion contracts.
- [ ] Integrate the owner-supplied Physics implementation through the physical-environment adapter.
- [ ] Integrate Gestures-owned pose, posture and motion-evaluation contracts through a separate adapter.
- [ ] Define perception/affordance discovery and object interaction.
- [ ] Demonstrate safe object inspection and reversible play.
- [ ] Define GPU neural motion proposal interface and deterministic fallback.
- [ ] Demonstrate glass-container interaction from observation through verification.

## Workshop construction drama
- [x] Specify semantic payload versus optional nested wrappers.
- [x] Specify Mini/Titan scale, swarm LOD and aggregate progress.
- [ ] Align wrapper schema with MicroBundleDomain.
- [ ] Implement idempotent bundle-install construction event.
- [ ] Demonstrate volcano installation with immediate semantic placement and optional choreography.
- [ ] Add portals, worker staging, hauling and Titan rigging as presentation adapters.
- [ ] Ensure reduced-motion/low-resource mode preserves semantic result.

## Human-in-the-loop authoring
- [x] Define creator ownership, autonomy bands and approval boundaries.
- [ ] Build preview/diff/approve/undo for bundle edits.
- [ ] Implement editor microbundle target/version binding.
- [ ] Add shared-scene attribution and conflict handling.
- [ ] Add explicit pause, interrupt, dismiss and idle controls.

## Assistant development workflows
- [x] Preserve HeadlessAi as inference transport, not authority.
- [x] Preserve FSM_Execution as durable ADP control plane.
- [ ] Align exact task/evidence/approval adapters with upstream contracts.
- [ ] Add repository tool capability contracts and adversarial tests.
- [ ] Demonstrate human-approved edit, CiAi verification and human review.

## Pages
- [x] Add a living page-level architecture map for Hermit intent, trust, environment and evidence boundaries.
- [ ] Extend the map with Mini crews, Titan portal and microbundle wrappers when their task/event contracts are implemented.
- [x] Add a deterministic Pages playground backed by Hermit's registered inspect/move capabilities, host policy, explicit approval, and post-action verification.
- [x] Allow players to add described objects to the scene and let Hermit inspect those objects through the existing read-only capability.
- [x] Let players author box, sphere, and cylinder props with bounded dimensions, XYZ transform, material, and affordance metadata; render a keyboard-selectable top-down SVG scene preview and expose structured observations to Hermit.
- [x] Add a voice interface with speech output, optional recognition, typed fallback, and approval-preserving fixture intent routing.
- [x] Add a diegetic party-awareness scene using versioned participant context, isolated knowledge, and CORE Spying evidence-state labels.
- [ ] Add volcano construction choreography timeline tied to a fixture task graph.
- [x] Keep the neural-network lesson separate; do not imply it controls Hermit's body.
- [x] Assemble Pages as a validated static artifact with documentation; ordinary pushes and pull requests build/upload without deployment, and deployment requires manual dispatch with explicit `deploy: true`.
- [x] Compare Hermit and GUI Pages workflow deployment mechanics and record the pre-step failure evidence.
- [x] Resolve the Hermit-specific Pages deployment job admission failure and verify the exact-head build plus CiAi `deploy / deploy` job succeeded ([run 46326645028](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46326645028), commit `e2c60a47246566a77cd94154fe5cfc471eaa6c9d).
- [x] Verify the current static Pages artifact build and exact-source checks: [Pages #817](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628922), [Verify #885](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628624), [Sith Policy #929](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628910), and [CreatorNetwork proof #21](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49193628628) passed at source `148d16e0c19a829488fadbf576527da3635c1b67`; Pages artifact upload succeeded but deploy was skipped.
- [ ] Replace the primary raycast-style 2.5D route with the required true-3D, embodied FPS first-contact experience ([Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14)); the current prototype is not a completed 3D implementation.
- [ ] Receive and owner-review the canonical Hermit first-contact scene/beat proposal from [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48); preserve its exact revision and beat identities through the existing consumer.
- [ ] Integrate the Visualize-owned browser WebGPU backend that consumes Renderer-adapted `VisualizerFrame`, resource catalog and provenance sidecar ([Visualize #62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62)); do not create a competing renderer in Hermit.
- [ ] Integrate host-owned FPS input/camera lifecycle, interaction focus/range, accessibility and collision/reachability through the approved Experience/Physics contracts; do not mislabel camera-only samples or planar reach proof as full locomotion.

## Creative expression

- [x] Define the narrated content-production architecture, ownership boundaries, trust model, artifact lineage, and first tutorial/podcast acceptance gates ([contract](CONTENT_PRODUCTION.md); implementation integrations remain open; [Hermit #13](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/13)).
- [x] Implement immutable bounded content-production plan, typed event and journal factories; enforce evidence-linked focus selection, exact tool invocation/result binding, content-addressed artifact references, verification ordering and commentary provenance ([module](../src/hermit-content-production.js), [tests](../tests/hermit-content-production.test.mjs)).
- [x] Adopt StoryBuilder's `storybuilder.authored-scene-beat.v1` manifest through a strict, read-only, file-mediated consumer that preserves exact manifest bytes/digest, trusted source commit, scene revision, ordered beat IDs and authored metadata ([consumer](STORYBUILDER_SCENE_BEAT_CONSUMER.md)); this is not live StoryBuilder retrieval or an accepted Hermit scene.
- [ ] Obtain StoryBuilder's canonical episode/production-plan contract or compose its existing Stage/manuscript contracts; preserve stable beat IDs, exact revisions, narration intent, continuity and provenance.
- [ ] Connect Hermit's creative session to the accepted FSM_NeuralNetworks input/model contract; validate LLM-seeded inputs and correlate actual inference output with the same execution trace.
- [ ] Add bounded evidence-based focus selection so Hermit chooses the next creative step from actual tool results, not imagined progress.
- [ ] Integrate one owner-approved authoring capability that produces a reviewable media artifact with tool/version and input/output provenance.
- [ ] Add an evidence-linked commentary timeline that can render as narration, captions, podcast voiceover, transcript and production notes.
- [ ] Assemble the first short Workshop tutorial/podcast from an actual neural inference result and one real authoring tool; keep capture, creator review, rights review and publication separately gated.
- [ ] Reuse the production trace for a later city-building episode, invoking existing digital building-block capabilities and requiring domain-owner validation for each consequential construction step.
- [x] Add a small model-injected creative session: Hermit chooses a surprising topic, creates a piece in a self-selected form, reflects on it, and produces one bounded revision ([creative-session contract](CREATIVE_SESSIONS.md)). Tests use a fake adapter; a live model connection remains open.
- [x] Publish the first creative-making field note describing topic discovery, source research, Workshop toys, visible narration, and a source-linked blog/video outcome ([field note](blog/2026-11-30-the-workshop-is-the-story.md)); this documents the direction and does not claim the integrated experience exists.
- [ ] Connect one real model session to the existing Workshop playground and a small set of host-registered building actions.
- [x] Implement a host-injected bounded research adapter and immutable source normalization with HTTPS-only URLs, deduplication, retrieval timestamps, cancellation, strict record validation and tests ([contract](HERMIT_RESEARCH_ADAPTER.md)); this is not a live search provider or reference panel.
- [ ] Connect an approved live search provider and source-aware reference panel; preserve URL, title, retrieval context, attribution and image-reuse restrictions.
- [ ] Let Hermit propose small building steps, then validate, authorize, execute and verify each step through existing host capability boundaries.
- [ ] Add explicit, visible host-controlled screen/audio capture for making-session documentation.
- [x] Add an immutable Hermit creator-draft envelope and creative-session adapter that preserve source provenance while leaving creator/rights review pending and publication disabled ([contract](CREATOR_WORKFLOW.md)); this is a local draft handoff, not a CreatorNetwork publication.
- [ ] Assemble a reviewable blog draft from the session trace, verified facts, source links, selected media and Hermit's commentary; do not auto-publish.
- [x] Add immutable creator revision snapshots, host-attributed review records, and a bounded journal projection; reviewer authentication remains a host responsibility with linear lineage and exact revision binding; persistence, editor, retention, and authenticated host integration remain unimplemented ([contract](CREATOR_JOURNAL.md)).
- [ ] Give Hermit a reviewable creative journal UI backed by host-owned persistence, explicit retention/deletion, and authenticated review identity.
- [ ] Explore rendering selected creations as SVGs, diagrams, experiments, or interactive Experiences without making every creation follow the same template.
- [ ] Implement a host-owned, approval-bound mapping to CreatorNetwork's existing single ChannelPublication contract only after its domain/trust gate is satisfied; no parallel publication DTO and no direct Hermit publishing authority.

## Games and play

- [x] Add a dependency-free, immutable chess rules engine with legal move generation, king safety, castling, en-passant, all promotion choices, check/checkmate/stalemate and basic draw detection ([contract](CHESS_GAME.md)).
- [x] Add a bounded deterministic Hermit chess opponent with alpha-beta search capped at three plies and an explanation for its selected move.
- [x] Build a responsive host-owned chess board and connect player input, legal-move highlighting, promotion selection, game status and Hermit's bounded opponent.
- [x] Add participant-neutral game-session contracts for immutable session snapshots, participant/turn ownership, lifecycle, bounded action proposals, optimistic revisions and host/engine result states ([contract](GAME_SESSION_CONTRACT.md)); checkers/chess adapters and shared observation/explanation presentation remain follow-up work.
- [ ] Extend chess verification with broader perft/reference-position coverage, threefold repetition and automatic seventy-five-move draw handling before treating the rules module as complete.

## Definition of done for an embodied vertical slice

A user places a glass container on a counter. Hermit notices it, approaches within safe range, inspects it, proposes a harmless interaction, receives host policy approval where required, performs it through physics-aware adapters, verifies the actual result, and yields immediately when interrupted. Tests cover success, denial, unreachable object, physics rejection, interruption and recovery.

## Hermit cross-repository coordination register

- [x] Open owner-repository contract questions and track responses in [Hermit issue #7](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/7).
- [ ] Replace provisional host projections with canonical owner-domain contracts as those repositories answer.
- [ ] Prove one end-to-end, host-authorized action and verify its authoritative result.

## Verified Pages artifact checkpoint — 2026-12-14 (03:00 UTC)

The latest verified exact-source artifact checkpoint is [Pages build #820](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979831), built from development source `75c30e8a00c21b5e44c3ad2f8b30e9e5d3a8e054`. [Verify #888](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979478), [Sith Policy #932](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979502), and [CreatorNetwork proof #24](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979479) passed at that exact source. Pages artifact upload succeeded (`github-pages`, 11,504,877 bytes; SHA-256 `779fd007d0572a41819a03065d5df2fa408cd71ae146b45ece0b8f011bec85a4`); the deploy job was skipped by the manual gate. This supersedes the earlier #817 checkpoint above; it is artifact evidence, not a public deployment. StoryBuilder #48 and Visualize #62 remain owner-side dependencies, and the primary route remains 2.5D pending the true-3D gates in [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14).

## Pages integration checkpoint — 2026-12-15

- [x] Add the Visualize-owned `visualize.browser-submission.v1` exporter as the next shared transport seam ([Visualize implementation](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/commit/f5e58251cbd07e8a793de2cf5733a3fff8ff5dd3)); the initial exact-commit Visualize Build/Test passed ([#2214](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49695257477)).
- [ ] Wait for Visualize's follow-up exporter test changes to compile and pass. Current [#2218](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49695356678) fails on three `JsonElement` assertion overload errors. Browser decoder/backend, Renderer-driven WebGPU submission and pixel proof are still absent. Hermit must not fork a renderer.
- [ ] Receive and owner-review the Hermit-specific six-beat StoryBuilder proposal in [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48); the generic read-only v1 consumer is implemented, but the scene proposal is still outstanding.
- [ ] Complete the true-3D route, character, host navigation/focus/collision and accessibility acceptance gates in [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14).
- [x] Correct the SURPS workflow's self-revalidation defect in [Hermit commit 124c9a9](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/124c9a9fcb97680b9028a04ab572fe6ac33f5592): retain the validated immutable campaign snapshot and verify the creative-session output matches it.
- [ ] Exact-head Verify, CreatorNetwork integration, Sith Policy and Pages workflows for the fix are queued. A passing test/artifact result and public deployment have not yet been established. The deploy job remains protected by the explicit manual gate.

## Exact-head recovery verification — 2026-12-16 04:15 UTC

The SURPS snapshot fix and the documentation commits are now reflected in a successful Pages artifact assembly at exact development source `eb0d1a9bd626e00bca4d7af8753fb18c29ab9650`:

- [Pages build #922](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716325369) — assembly and artifact upload passed; deploy job was skipped by the manual gate.
- Artifact: `github-pages`, 11,530,410 bytes, SHA-256 `f2c060ee0ed3246b2b5012c0213f215a6a637d92b3c7bf6c6c54f9dc6e8fdeca`.
- [CreatorNetwork local creator/origin proof #126](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324886) — passed.
- [Verify #990](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324857) and [Sith Policy #1036](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324851) were still queued at this checkpoint; do not claim either passed.

This confirms the earlier Pages assembly blocker is cleared for this source and that the private/local CreatorNetwork proof passed. It does not prove the public deployment, live provider generation, remote publishing, or the true-3D Pages target. The primary route remains the 2.5D prototype. StoryBuilder #48 still has no Hermit-authored six-beat proposal handoff, and Visualize #62 still lacks the verified browser WebGPU consumer/backend path. No deploy, release, package publication, merge, branch deletion or `master` mutation occurred.


## Current Pages and 3D integration evidence — 2026-12-16

The .NET 10 browser-hosted embodied-reach application is now included in a fully successful Pages artifact build at exact source `80c598b42446c80bca4d7af8753fb18c29ab9650`: [Pages #925](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717176196). The same source passed [Verify #993](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175690), [CreatorNetwork local proof #129](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175684), and [Sith Policy #1039](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175714). The artifact uploaded as `github-pages` (11,533,558 bytes; SHA-256 `6ff65d55466cda6de238492110a70be795724c8e74000974c54c18f60f8198b2`); deployment was skipped.

The lab is a source-pinned .NET WebAssembly demonstration of bounded NeuralNetworks proposals and Gestures planar kinematics, plus CPU/static-SVG authoring through Visualize. It is separate from the main JavaScript shell and is not a 3D Hermit rig, Physics simulation, or live runtime bridge.

Visualize's latest inspected development head `e1a54cbda1c3dbc4f4c180baab94f82afb8bf2b3` now includes a CPU-only `visualize.browser-submission.v1` decoder with regression tests. This is a useful validated transport-consumer step, but it does not create WebGPU resources, submit draws, or prove browser pixels; Visualize #62 remains open. StoryBuilder #48 still awaits the canonical Hermit first-contact plan. The primary route remains 2.5D until those owner-owned dependencies and Hermit's host/character gates are complete.

Hermit's current development head is now `943c3ff46e87c483d4eeb7ad220d2f89aeb2b78a`, a generated Sith-policy-evidence refresh after the four green workflows above. Those runs are for parent source `80c598b...`, not a new exact-head run set. No deployment, release, package publication, merge, branch deletion, or `master` mutation occurred.


## Latest exact-head verification — 2026-12-17

Hermit's current documentation head `ff7219f2e5e680a9990fb147c6386037a9a8fc48` completed all four exact-source checks successfully:

- [Verify Hermit #1000](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572342) — passed.
- [CreatorNetwork local creator/origin proof #136](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572516) — passed.
- [Sith Policy #1047](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572376) — passed.
- [Pages artifact build #932](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572677) — assembly and artifact upload passed; deploy was skipped by the manual gate.

The exact-source `github-pages` artifact is 11,533,189 bytes with SHA-256 `97e337a766e7828da9144f39da6e4e6057db86824b3d5cf5a8eb410fcfe35595`. This is verified artifact evidence, not a public deployment. The root Pages route remains the 2.5D prototype; the true-3D gate remains open pending the canonical StoryBuilder first-contact scene, Visualize-owned Renderer-to-WebGPU path, and host-owned embodiment/navigation/collision/accessibility work. No deploy, release, package publication, merge, branch deletion, or `master` mutation occurred.


## Current repository-head recheck — 2026-12-16

The current `development` head is `ab6953f2441e3efad94d048714c77a167e63e1c9`. This head changes only the generated Sith-policy evidence file (`assets/sith-policy.json`); it is not a new product implementation commit. The immediately preceding evidence refresh is `928e81010dc1fcdffc417d3f7dd9cea15cf9353e`, whose recorded policy workflow is [run #49831245422](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49831245422). No push-triggered workflow runs are associated with the current head, so do not attribute the prior run to `ab6953f` or describe this head as freshly verified.

The branch inventory remains exactly `development` and `master`. Continue source work only on `development`; no release, deployment, merge, branch deletion, or `master` mutation is authorized by this status update.

Cross-repository gates were rechecked:

- [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48) remains open. The strict authored-scene-beat v1 consumer exists in Hermit, but there is still no delivered Hermit-specific canonical first-contact manifest/revision, stable beat UUID set, continuity decision, or asset request. The latest Hermit request asks StoryBuilder to deliver the owner-authored six-beat sequence or explicitly defer the destination. Hermit must not create substitute canon.
- [Visualize #62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62) remains open. Its CPU-only browser-submission decoder validates the v1 envelope, but a reusable Renderer-adapted browser WebGPU backend, actual draw submission, browser pixel proof, and device/resize/disposal lifecycle are still not established. Hermit must not implement a competing renderer.
- [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14) remains the release-blocking implementation gate for true-3D scene depth, embodied Hermit, world-space table/checkers interaction, host-owned navigation/collision, accessibility, and exact-artifact review.

The previously recorded green exact-source checkpoint at `1f0385b1d80b727a7490bd14fa10b601d12db424` remains valid for that commit only. It does not validate the later generated evidence refresh at the current head. The primary Pages route remains the 2.5D prototype; no public deployment is claimed.


## Browser 3D reference and dependency recheck — 2026-12-17

The technical reference audit is now recorded in the [Hermit 3D brief](HERMIT_3D_PAGES_BRIEF.md) and [Pages experience guide](PAGES_EXPERIENCE.md):

- FSM_UserIO BLACKOUT PROTOCOL is a native WebGL perspective 3D scene with depth-tested geometry, a staged camera sequence, keyboard/pointer-lock desktop controls, separate mobile movement/look controls, captions, reduced-motion behavior and a no-WebGL fallback. It is a technical reference only; its renderer, runtime and narrative are not imported.
- Visualize Starbase 01 and Soldier Field are real browser WebGPU 3D samples with host observer seams. Soldier Field's Renderer policy input is a generated snapshot, not live browser execution of Renderer bucket scheduling. Neither sample is the generic browser-submission frame backend.
- Visualize's browser-submission decoder now enforces finite float32 representability at the declared upload boundary. Exact source [435c540](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/commit/435c5408efe51883c34d7f9c53b0ad44cba2e909) passed [Build/Test #49978097830](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097830), [Renderer presentation #49978097760](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097760), [Capsule Clinic #49978097806](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097806), [Sith #49978097886](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097886), and [Pages artifact #49978098085](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978098085). The Visualize Pages artifact build succeeded; its deploy was skipped by the manual gate. These results apply to 435c540 only.
- Still outstanding in Visualize #62: generic browser WebGPU consumption of the Renderer-adapted submission envelope, GPU resource/revision upload, indexed draw submission, browser pixel proof, and explicit surface/device resize, device-loss and disposal lifecycle.
- StoryBuilder #48 still has no Hermit-specific canonical first-contact manifest/revision and beat identities. Hermit will consume the exact owner-authored export and will not invent substitute canon.

Hermit's primary route remains the 2.5D prototype. The new evidence narrows the technical path but does not satisfy Hermit's true-3D acceptance gates. No Hermit Pages deployment, release, package publication, merge, branch deletion, or master mutation occurred.
