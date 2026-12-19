> **Development publishing policy (2026-12-19):** every successful push to `development` now builds, verifies, and deploys the Pages artifact through the shared CiAi deployment workflow. Pull requests remain build-only. A published prototype is a visible checkpoint, not a claim that its outstanding 3D or integration acceptance gates have passed. NuGet publication remains separately controlled and is not part of this workflow.

# Hermit Pages experience

> **Direction change — 2026-12-12:** the owner has made a true 3D immersive environment mandatory for the primary Pages introduction. The current raycast-style 2.5D first-person scene is a prototype and does **not** meet this requirement. It must not be graded as complete, described as 3D, or treated as the final visitor experience. The next implementation is tracked in [Hermit issue #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14), with canonical narrative planning requested from StoryBuilder in [StoryBuilder issue #48](https://github.com/TrentBest/StoryBuilder/issues/48). See [the 3D first-contact brief](HERMIT_3D_PAGES_BRIEF.md).

**Latest verified build checkpoint (2026-12-19):** [Pages artifact build #50429519675](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/50429519675) assembled and uploaded the Pages artifact successfully from product source [`3c67e92`](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/3c67e926f5a7bd56534594a424d23f4db7076967). The .NET 10 browser-hosted embodied-reach lab was published into the artifact from pinned Gestures, NeuralNetworks, Visualize, FSM_API and MicroBundleDomain revisions; exact source revisions were stamped into its browser host; runtime, learning, checkers, and artifact-reference audits passed. The Pages audit covered 282 files, 9 HTML documents, and 122 local references. Exact-source [Verify #50429519461](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/50429519461), [Sith Policy #50429519510](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/50429519510), and [CreatorNetwork local proof #50429519460](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/50429519460) also passed. The separate deploy job was **skipped** by the explicit manual gate (`workflow_dispatch` with `deploy=true`); this run did not update the public Pages site. The included embodied-reach lab is a two-joint planar kinematic demonstration with CPU/static SVG output, not a 3D character, world, locomotion system, or browser 3D presentation path. The primary root route remains the documented 2.5D prototype; the true-3D scene, StoryBuilder-authored Hermit sequence, and shared Renderer-to-Visualize browser 3D path remain open gates.

**Current first-person candidate (2026-12-11):** the encounter-first site artifact was assembled from source `706f65f3e09c4b81acff18e061053841c01aa888` in [Pages build #48949227069](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48949227069); [Verify #48949226929](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48949226929) and [Sith Policy #48949226925](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48949226925) passed. The first-person Workshop page, checkers interaction, preserved character stage, pinned .NET 10 WebAssembly host, exact source stamping, runtime/learning tests, static assembly and artifact upload all succeeded. Artifact `github-pages` is 11,483,160 bytes with SHA-256 `2f80c76f1cb1b758ffa4251ea720335e0b2bcc7ec9792acde0b85ae62e4cece3`. The deploy job was skipped by the explicit manual gate; the public Pages URL has not been redeployed from this candidate. The browser-host package reference is now `Microsoft.AspNetCore.Components.WebAssembly 10.0.16`, resolving the newly published validation-package advisory without disabling warnings-as-errors. After this verified artifact, `development` gained a richer first-person room pass (window, bookcase, plant, lantern, textured walls/floor, seated crab Hermit and idle motion) plus regression checks. The follow-on renderer change and its test module have passed syntax-only checks, but are not yet included in a fresh Pages artifact.

**Site:** [https://trentbest.github.io/TheSingularityWorkshop.Hermit/](https://trentbest.github.io/TheSingularityWorkshop.Hermit/)

**Historical evidence checkpoint (2026-12-09):** the site artifact was rebuilt successfully from implementation/documentation source `8c9af1c9bf82fa0448b4b5ee41e52fe08aaf1480` in [Pages build #677](48252162710). The .NET 10 WebAssembly embodied-reach lab was compiled from pinned Gestures and NeuralNetworks source, exact source revisions were stamped into the browser host, inference journal and creator-draft provenance tests passed, and the Hermit runtime/playground/learning checks and static artifact upload succeeded. Exact-source [Verify #745](48252162433) and [Sith Policy #783](48252162365) passed. The subsequent `1115703cbc0ed62ce5fdcdf975fe379602fc3b9b` head commit only refreshed generated Sith-policy evidence. The deploy job was skipped by the manual gate; no public deployment is claimed.

**Historical verified artifact:** [Pages build #677](48252162710), source `8c9af1c9bf82fa0448b4b5ee41e52fe08aaf1480`. The pinned Gestures/NeuralNetworks browser-hosted embodied-reach lab, exact source-revision stamping, runtime/playground/learning verification, static assembly and artifact upload succeeded. Artifact `github-pages` is 10,639,297 bytes with SHA-256 `de03d85116b994b98fc2b72994d1875c54c6a18107611e91244cfa06cab2c50c`. The separate deploy job was skipped by the manual gate; the candidate has not been published to the intended public URL.

The current direction is an **encounter-first FPS introduction**. The public root now redirects directly into `first-person.html`; the former character-stage introduction is preserved at `stage.html` as a secondary exhibit. Visitors enter a first-person Workshop room, walk toward a visible game table using WASD/arrow keys, look with the mouse when pointer lock is available, and press E to sit with Hermit. The checkers board appears as the table interaction; visitors play red while Hermit plays black. The existing deterministic checkers rules engine remains authoritative for legal moves, captures, promotion, turn order, and win detection. Hermit's local search chooses only from legal engine moves and provides short explanations.

This is a browser-side raycast-style 2.5D portrayal, not a host-rendered 3D world, physics simulation, networked multiplayer session, live LLM conversation, or connected physical body. The visible Hermit in this first encounter is a hand-drawn canvas character cue, not one of the production skeletal rigs. The local opponent is deterministic and uses the same checked rules module as the separate checkers lesson. The room is a staged first-person environment and does not claim a persistent server session. Keyboard and touch movement are available; pointer lock is optional and can be released with Escape. Reduced-motion preferences are respected for the UI transitions.

The separate inhabited Workshop, chess/checkers lessons, Creator Workbench, technical guide, embodied-reach WebAssembly lab, and character-stage exhibit remain available as deeper destinations. StoryBuilder remains the canonical owner of story structure, beats, and continuity; this first-person scene uses local portrayal copy and does not claim StoryBuilder canon. The StoryBuilder Archive is a reciprocal narrative passage, not a runtime dependency.

## First-person introduction and checkers encounter

| Layer | Responsibility |
|---|---|
| `index.html` | Small, accessible root redirect to the encounter-first entry |
| `first-person.html` | Full-viewport scene, raycast-style room, movement/look input, Hermit/table billboards, sit/stand interaction, and local checkers presentation |
| `src/checkers-game.js` | Authoritative legal-move generation, mandatory captures, multi-jumps, promotion, winner detection, and bounded deterministic opponent search |
| `stage.html` | Preserved character-stage and eleven-form toy showcase |
| `checkers.html` / `chess.html` | Independent rules-focused game lessons |
| `.github/workflows/pages.yml` | Copies and verifies the FPS entry plus the preserved stage in the Pages artifact |

The first-person encounter is a deliberately small vertical slice: the visitor moves through a bounded room, approaches the table, explicitly joins the game, makes legal moves, and receives Hermit's response. The room now includes textured wall panels, perspective floor planks, a warm pool of light, a window, bookcase, plant and lantern; the table carries a visible checkerboard and pieces, while Hermit is drawn as a seated, expressive little crab companion with a shell, eyes, antennae and idle motion. The rules module—not the presentation—decides which moves can be applied. The renderer remains a browser-side canvas raycaster-style 2.5D portrayal with a diegetic DOM board overlay; it is not evidence of the Workshop's future 3D renderer, Physics, host runtime, or live agent service.

## Playground composition

The page also includes a three-lane architecture map: intent/planning, capability/trust, and environment/evidence. It labels which behaviors the local fixture demonstrates and which integrations remain future work, so the diagram does not imply that planned adapters are already connected.

| Layer | Responsibility |
|---|---|
| `index.html` | Semantic page structure, accessible controls, environment zones, status, and trace |
| `assets/hermit-playground.js` | Browser interaction, drag/drop selection, rendering, and event presentation |
| `assets/hermit-voice.js` | Browser voice controls, feature detection, transcript display, typed fallback, and intent routing |
| `assets/hermit-portable-build.js` | Local portable-package exhibit, input controls, assembly, and independent integrity verification |
| `src/portable-bot-package.js` | Canonical data-only package envelope, immutable snapshot, and SHA-256 verification |
| `src/voice.js` | Host-neutral speech adapters, cancellation/error contracts, and fixture intent grammar |
| `src/hermit-playground.js` | Fixture world, capability registration, host policy, and post-action verification |
| `src/world-state.js` | Immutable, versioned environment snapshot contract |
| `src/hermit-runtime.js` | Bounded execution, argument validation, cancellation, approval gate, and auditable trace |
| `tests/hermit-playground.test.mjs` | Runtime-level behavior tests, including world revision progression |
| `tests/world-state.test.mjs` | Versioning, immutability, identity, bounds and hostile-input contract tests |
| `tests/pages-experience.test.mjs` | Page composition and browser wiring tests |

The browser adapter imports the same runtime module exercised by Node tests. Players can add structured primitive props to the local scene: box, sphere, or cylinder, with bounded dimensions, XYZ position and rotation, a declared material, and an explicit affordance list. Insertion validates the candidate full-world snapshot before committing it, advances the revision, and makes the geometry and affordances available to Hermit's existing inspection path. The browser renders a keyboard-selectable top-down SVG scene preview using X/Z placement, primitive silhouettes, and material colors; it exposes the complete authored transform in the selected-object detail. This is a schematic editor view, not a 3D renderer or physics simulation. The playground environment also emits immutable schema-versioned world snapshots (environment identity, revision and bounded object records); this is a fixture-level observation contract, not a complete ontology or physics model. The static Pages artifact therefore includes both `assets/` and the required `src/` modules.

## Available interactions

- Add player-authored box, sphere, or cylinder props with name, description, material, dimensions, position, and rotation; the host validates the complete proposed world snapshot before insertion.
- Select an object by keyboard-operable list button, spatial SVG prop, or drag it to the interaction pad.
- Ask Hermit to inspect newly authored objects through the same registered read-only capability as fixture objects.
- Ask Hermit to inspect it through the registered read-only `inspect-object` capability.
- Request a move to the workbench through `move-object`.
- Explicitly approve a world-changing move; host policy is still evaluated by the runtime.
- Observe the actual environment state after execution and require verification before the loop reports completion.
- Inspect the trace of observation, proposal, policy, execution, and verification events.

Player-authored insertion is a direct creator action, validated against the versioned world-state contract and its object-count, identity, text, primitive, vector, material, and affordance bounds. It advances the environment revision. This is separate from Hermit authority. The schema is now version 2 and keeps primitive geometry as data; it does not load arbitrary meshes, scripts, shaders, or external assets. The affordance list is descriptive capability metadata, not an authorization grant. Host policy still decides whether a registered operation may run. No collision, mass, reachability, balance, or physical outcome is simulated by this fixture.

Dragging only selects an object. It never changes world state. The move capability is the only path that updates the fixture object's location.

## Live task presence

The playground streams runtime lifecycle events to Hermit's presentation as they occur: task creation, fresh observation, proposal, host-policy decision, execution start and completion, environment verification, and terminal completion or failure. The activity trace updates during execution rather than appearing only after the operation returns. Presentation observers are isolated: an exception in a visual or speech observer cannot change the runtime's authority decision or execution result.

If a visitor speaks or types while a host action is already underway, Hermit acknowledges the interruption but does not pretend that the in-flight action was cancelled. The current fixture has no safe user-facing cancellation control for an already-dispatched host operation. Hermit waits for the operation's verified outcome before accepting another playground request. This preserves the distinction between interrupting conversation and cancelling a physical or host-side action; a future physical adapter must define and verify its own cancellation and reconciliation contract.

## Portable build exhibit

The technical guide now includes a small Hermit Build Studio interaction. Visitors can choose a sample economy posture and priority, assemble a data-only portable package using the same `src/portable-bot-package.js` module covered by Node tests, and inspect its canonical SHA-256 digest and complete envelope. The browser verifies the package again before presenting the result. It uses Web Crypto and fails closed when that API is unavailable; it does not substitute a weaker hash.

The target, adapter, manifest digest, author reference and provenance are explicitly illustrative fixture values. This demonstrates package assembly and integrity—not a live SingularityBot connection, target compatibility negotiation, authenticated approval, or execution. The package contract is documented in [Portable Bot Package Envelope](PORTABLE_BOT_PACKAGE.md), and the broader milestone remains [Hermit issue #12](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/12).

## Voice interaction

The page includes a voice panel with speech synthesis, optional speech recognition, and a typed request fallback. Speech synthesis uses the browser's installed voices. Recognition is feature-detected through `SpeechRecognition` / `webkitSpeechRecognition`; it is not available in every browser. The panel reports unsupported recognition instead of pretending the microphone worked.

The fixture grammar understands a small set of requests such as `inspect the glass vessel` and `move the glass vessel to the workbench`. A read-only inspection may run through the existing runtime. A move only selects the object and asks for approval; the existing host approval checkbox and runtime policy remain mandatory. See [Voice Interaction](VOICE_INTERACTION.md) for provider contracts and the plan for a higher-quality host-local recognizer.

## Safety and truthfulness boundary

The playground uses local fixture objects and deterministic adapters. It does not invoke a live model, connect to the user's computer, control a physical device, use GPU motion inference, or establish that Gestures/Physics integration is complete. The environment host supplies the policy decision; a model proposal would not grant authority.

## Portable bot-build learning surface

The home page includes a design-level introduction to Hermit's portable bot-build direction. It separates human-authored, versioned intent from target adapter negotiation and bot-owned execution. Visitors can inspect the [Draft 2020-12 intent schema](../schemas/portable-bot-intent.schema.json) and the [portable-build contract](PORTABLE_BOT_BUILDS.md).

This is intentionally labeled as a design boundary, not a live multi-bot demonstration. The architecture contract and structural schema draft exist; the package builder, runtime validator, target adapters, and multi-bot execution remain unimplemented. SingularityBot is the intended first consumer, and a second independent runtime is required before portability can be claimed.

## Pages build and deployment

The workflow follows the GUI showcase's artifact pattern:

1. Check out the repository and set up Node.js 22.
2. Run the runtime, playground, and lesson tests plus the deterministic inspection example.
3. Assemble `_site` from the home page, browser assets, runtime modules, and documentation.
4. Validate required files and both module entry points.
5. Upload `_site` as a GitHub Pages artifact.
6. Upload the verified artifact for pushes and pull requests without deploying. A deployment can run only after a manually dispatched workflow run with the explicit boolean `deploy` input set to `true`.

The deployment job is guarded by `github.event_name == 'workflow_dispatch' && inputs.deploy == true`; it is skipped for all ordinary pushes and pull requests. When explicitly approved through that manual input, it delegates to CiAi's pinned reusable `deploy-pages.yml` workflow. CiAi owns the shared `github-pages` deployment step; Hermit owns its site-specific tests, artifact assembly, and upload. The reusable deployment job uses the `github-pages` environment with only `pages: write` and `id-token: write` permissions. The site remains a static browser experience; no server-side assistant process is hosted by Pages. A historical manual deployment was completed for exact source commit `f3e535ba7f941c8cf6761c60560b757148073993` ([historical Pages workflow run](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47070531786)). That older deployment is not evidence that the current candidate has been deployed. The current candidate's artifact-only evidence and skipped deployment are recorded at the top of this document. These results do not imply a live server-side assistant, model provider, durable memory service, or physical host integration. See [Pages deployment diagnostics](PAGES_DEPLOYMENT_DIAGNOSTICS.md) for the historical cross-repository comparison.

## Next embodiment work

The next vertical slice should progress from fixture objects toward a versioned world-state/affordance contract and narrow Gestures/Physics adapters. The glass-vessel scenario remains the acceptance target: observe, approach safely, inspect, request an approved interaction, execute through physics-aware adapters, verify, and yield immediately when interrupted.


## Face-to-face companion

The first screen gives Hermit a visible character rather than a seashell placeholder: a front-facing hermit crab with a readable face, shell, claws, legs, antennae, breathing/blinking motion, and state-driven expressions. The direct message field uses the same deterministic intent resolver as the voice panel, so this is one interaction path rather than a second assistant implementation.

The companion presentation has explicit idle, listening, thinking, speaking, working, and concerned states. Conversation turns are interruptible: a new typed or recognized request cancels older speech, and stale asynchronous results cannot overwrite the current turn. Stopping recognition or speech returns Hermit to a neutral presence; microphone and speech failures are surfaced honestly with a typed fallback, and listening controls are restored after interruption. Hermit's pupils make a small, bounded glance toward a mouse/pen pointer within the encounter panel and offer a gentle downward glance when a visitor focuses the conversation controls; leaving the panel or focus restores a neutral gaze. This is local presentation feedback only, does not transmit pointer coordinates, and remains covered by the page's reduced-motion preference. Voice recognition, typed requests, fixture inspection/movement, and participant-scoped role-context previews update that presentation. Animation is presentation only: it never authorizes a capability, changes world state, or substitutes for host/domain verification. A live model, persistent personality/memory service, and physics-driven body are not claimed by this browser fixture.


## Primary experience architecture

The Pages entry is a theatrical threshold, while [the inhabited Workshop passage](../experience.html) is a separate full-viewport browser environment. That passage already keeps the scene as its home surface, anchors Hermit's illustrated presence in the room, and places conversation and environment controls around the encounter without requiring page scrolling. It is an intentional 2D/2.5D browser host—not a 3D world, physics simulation, live model session, or production body. The architecture, ownership boundaries, remaining phases, and acceptance criteria are recorded in [Hermit as an inhabited environment](HERMIT_EXPERIENCE_ARCHITECTURE.md).

## Shared Workshop universe

Hermit's role in the shared Workshop universe is **the persistent companion and game-master presence**: helping a participant interpret a world, maintain relevant context, and propose an intent while leaving domain truth, deterministic validation, and consequential authority with their owning systems.

The public narrative and continuity authority is [StoryBuilder](https://github.com/TrentBest/StoryBuilder), whose [Pages experience](https://trentbest.github.io/StoryBuilder/) is the Archive destination. Hermit's home page now links visitors to that Archive as a connected destination rather than presenting Hermit as a separate product island.

### Authority boundaries

- **StoryBuilder** owns authored worlds, characters, places, scenes, campaign continuity, canon status, and narrative provenance.
- **SURPS** owns its roleplaying rules and character/sourcebook semantics.
- **Hermit** owns companion presence, bounded context assembly, local intent/proposal behavior, capability mediation, and its auditable interaction trace.
- **Domain repositories** own their actual facts and deterministic rules. Hermit must ask the owning domain to validate feasibility; a narrative statement or model response cannot substitute for that validation.
- **FSM_Execution** owns durable task lifecycle, authorization, budgets, recovery, and human handoff. Hermit must not create a competing workflow authority.
- **HeadlessAi**, when its contract is ready, may provide bounded provider-neutral model invocation. Its output remains untrusted proposal data, not permission to act.

The StoryBuilder ecosystem vision is explicitly aspirational where implementation is incomplete. A link in the visitor journey is navigation, not a runtime dependency or proof that two systems are integrated. Current browser demonstrations remain local deterministic fixtures unless a section explicitly identifies live service, persisted host state, or exact owner-side evidence.

### Visitor journey

1. Meet Hermit as a companion rather than a generic chat window.
2. Enter the StoryBuilder Archive to explore authored worlds, characters, places, scenes, and continuity.
3. Return to Hermit to interpret context and form a typed candidate intent.
4. Follow that proposal to the domain owner for deterministic feasibility and, where consequential, to the authorized host for approval and execution.
5. Inspect the trace and source/evidence links to distinguish proposal, validation, authorization, execution, and observed outcome.

This is a navigation and responsibility map, not a claim that the full StoryBuilder → Hermit → domain execution loop is already connected. The Pages fixture remains scripted/local; live model invocation, production durable memory, and the authenticated FSM_Execution handoff are separate implementation gates.

**Coordination:** [StoryBuilder #21 — unified Workshop universe](https://github.com/TrentBest/StoryBuilder/issues/21) · [StoryBuilder #26 — shared diegetic Pages language](https://github.com/TrentBest/StoryBuilder/issues/26) · [StoryBuilder #32 — canonical scene/beat contract](https://github.com/TrentBest/StoryBuilder/issues/32) · [Hermit #6 — HeadlessAi adoption and intent boundary](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/6) · [HeadlessAi integration contract](HEADLESSAI_INTEGRATION.md).

## Visitor passage and StoryBuilder coordination — 2026-12-09

**Place in the shared Workshop:** Hermit is the persistent companion presence: the visitor encounters one recognizable identity that can change manifestation and role without becoming a collection of unrelated assistants.

**Visitor activity:** arrive at the curtain threshold; meet Hermit's current illustrated form; watch a bounded curiosity demonstration; choose a form and inspect its authored toy affordances; then pass into the inhabited Workshop, a checkers encounter, or the technical guide. The intended entry URL is [Hermit's Pages experience](https://trentbest.github.io/TheSingularityWorkshop.Hermit/); the current candidate has not been deployed there. The [StoryBuilder Archive](https://trentbest.github.io/StoryBuilder/) is the narrative continuity destination. The separate [inhabited Workshop passage](../experience.html) is the next Hermit-owned encounter.

**Current candidate evidence:** implementation/documentation source `802a89725634ebe9b0980bc74e40bd84a380dcdb` passed [Verify #718](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48247722463), [Sith Policy #756](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48247722503), and [Pages build #650](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48247722661). The artifact uploaded successfully; the deployment job was skipped by the manual gate. The current `development` head `5d69c8888df5cfb2b090aa5003bc7ac5fa1c58f2` only refreshes generated Sith policy evidence. No public deployment is claimed.

**Limitations:** the stage, rigs, toy interactions, and curiosity behavior are browser-side authored demonstrations. The separate embodied-reach exhibit executes pinned Gestures kinematics and NeuralNetworks CPU inference in .NET WebAssembly, but is not Physics simulation, trained policy, GPU execution, or a live connection to the JavaScript shell. The experience is not a production SURPS adapter or persistent campaign memory. The Embassy Reception role-context fixture remains deterministic synthetic data; it is not the 1981 scenario described by SURPS issue #15.

**Passage onward:** StoryBuilder owns narrative continuity and destination placement; SURPS owns roleplaying rules and character semantics; domain/host systems own world facts, authorization, adjudication, and committed consequences. Hermit supplies companion presence, scoped context, dialogue/proposal orchestration, and an auditable interaction boundary. A link between these destinations is navigation, not evidence of runtime integration.


### Deployment safety correction — 2026-12-06

The earlier workflow deployed on development pushes. That behavior was inconsistent with the repository's human-controlled deployment boundary. The workflow now requires a manual dispatch and `deploy: true`; the default is false. The safeguard commit `bf07d38114533f04db593ff1ccd716d7a7aa96ac` passed [Sith Policy](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47626903448) and the [Pages artifact build](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47626903689); the build succeeded and the deploy job was skipped. No deployment was performed by that safeguard run.

## Latest artifact-only checkpoint — 2026-12-14

[Pages build #820](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979831) assembled and uploaded the `github-pages` artifact from exact source `75c30e8a00c21b5e44c3ad2f8b30e9e5d3a8e054` (11,504,877 bytes; SHA-256 `779fd007d0572a41819a03065d5df2fa408cd71ae146b45ece0b8f011bec85a4`). [Verify #888](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979478), [Sith Policy #932](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979502), and [CreatorNetwork proof #24](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49201979479) passed at the same source. The deploy job was skipped by the manual gate: this checkpoint is a verified artifact build, not a public deployment. The primary route is still the 2.5D prototype; the true-3D work remains tracked in [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14), with canonical narrative pending in [StoryBuilder #48](https://github.com/TrentBest/StoryBuilder/issues/48) and the shared browser manifestation path pending in [Visualize #62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62).

## Current integration and build checkpoint — 2026-12-15

Visualize's shared `visualize.browser-submission.v1` exporter is now present on `development` ([implementation](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/commit/f5e58251cbd07e8a793de2cf5733a3fff8ff5dd3)); its initial exact-commit tests passed ([#2214](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49695257477)). Follow-up test changes currently fail to compile at three `JsonElement` assertions ([#2218](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49695356678)). This is a CPU serialization seam, not yet a browser decoder, WebGPU backend, Renderer-driven pixel proof, or complete host presentation path. Hermit will consume the shared contract after its follow-up validation is green rather than adding a competing renderer.

StoryBuilder #48 still awaits the Hermit-specific authored six-beat proposal. The StoryBuilder v1 consumer is implemented, but no canonical Hermit sequence has been accepted. The root route remains 2.5D; true-3D, embodied character, host navigation/focus/collision, accessibility and owner-reviewed cinematic gates remain open.

The Pages-blocking SURPS workflow regression was corrected in [commit 124c9a9](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/124c9a9fcb97680b9028a04ab572fe6ac33f5592). Exact-head Verify, Pages artifact, CreatorNetwork integration and Sith Policy workflows are queued for that change. Do not treat the previous failed run as current proof, and do not claim the new run set passed until completed. Deployment remains behind the explicit manual gate.

## Exact-head recovery verification — 2026-12-16 04:15 UTC

The SURPS snapshot fix and the documentation commits are now reflected in a successful Pages artifact assembly at exact development source `eb0d1a9bd626e00bca4d7af8753fb18c29ab9650`:

- [Pages build #922](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716325369) — assembly and artifact upload passed; deploy job was skipped by the manual gate.
- Artifact: `github-pages`, 11,530,410 bytes, SHA-256 `f2c060ee0ed3246b2b5012c0213f215a6a637d92b3c7bf6c6c54f9dc6e8fdeca`.
- [CreatorNetwork local creator/origin proof #126](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324886) — passed.
- [Verify #990](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324857) and [Sith Policy #1036](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49716324851) were still queued at this checkpoint; do not claim either passed.

This confirms the earlier Pages assembly blocker is cleared for this source and that the private/local CreatorNetwork proof passed. It does not prove the public deployment, live provider generation, remote publishing, or the true-3D Pages target. The primary route remains the 2.5D prototype. StoryBuilder #48 still has no Hermit-authored six-beat proposal handoff, and Visualize #62 still lacks the verified browser WebGPU consumer/backend path. No deploy, release, package publication, merge, branch deletion or `master` mutation occurred.


## Exact-source verification and current 3D dependencies — 2026-12-16

The latest assembled Pages artifact is from Hermit `development` source `80c598b42446c80bca4d7af8753fb18c29ab9650`. [Pages build #925](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717176196), [Verify #993](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175690), [CreatorNetwork proof #129](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175684), and [Sith Policy #1039](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175714) all passed at that exact source. The artifact is `github-pages`, 11,533,558 bytes, SHA-256 `6ff65d55466cda6de238492110a70be795724c8e74000974c54c18f60f8198b2`. The .NET 10 WebAssembly reach lab was published into the artifact; deployment was skipped by the manual gate. This is not a public deployment.

The reach lab is an isolated planar kinematics/inference and Visualize static-SVG authoring proof. It is not the primary 3D Workshop, not Physics simulation, and not a live bridge into the JavaScript shell. Visualize's latest inspected development head `e1a54cbda1c3dbc4f4c180baab94f82afb8bf2b3` adds a CPU-only decoder and validation tests for the browser submission envelope; the generic WebGPU resource/backend/submission/pixel path remains open. Its exact-head workflows were queued at inspection. StoryBuilder #48 still awaits the Hermit-specific canonical six-beat plan. The root experience therefore remains 2.5D, with the true-3D acceptance gate open in [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14).

Hermit's current development ref subsequently moved to `943c3ff46e87c483d4eeb7ad220d2f89aeb2b78a` for a generated Sith-policy-evidence refresh. The four green runs above are tied to parent source `80c598b...`, not the later policy-only head. No deployment, release, package publication, merge, branch deletion or `master` mutation occurred.

## Exact-source verification checkpoint — 2026-12-17

The documentation checkpoint `355159a9de9f68028007c25cbb41345e3c789a19` has now completed all four exact-source workflows successfully:

- [Verify Hermit](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49965818723) — passed.
- [Hermit × CreatorNetwork local creator and origin proof](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49965818632) — passed.
- [Sith Policy](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49965818656) — passed.
- [Pages artifact build](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49965819015) — artifact assembly and upload passed; the deploy job was skipped by the manual gate.

The `github-pages` artifact is 11,530,495 bytes with SHA-256 `25e90033f905559728110a8700cf4754a4f8c249d321c14057b077fb8ab8467a`. This proves that the exact source assembled successfully; it does not mean the public Pages site was deployed or that the primary encounter meets the true-3D acceptance gates. The primary route remains the 2.5D prototype pending the canonical StoryBuilder scene, verified shared Renderer/Visualize browser backend, and the host-owned spatial navigation, collision, character, interaction and accessibility work.

The subsequent `ab6953f2441e3efad94d048714c77a167e63e1c9` commit changes only generated `assets/sith-policy.json` evidence. The four workflow results above are for `355159a`, not that later evidence-refresh commit.


## Latest exact-head verification — 2026-12-17

Hermit's current documentation head `ff7219f2e5e680a9990fb147c6386037a9a8fc48` completed all four exact-source checks successfully:

- [Verify Hermit #1000](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572342) — passed.
- [CreatorNetwork local creator/origin proof #136](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572516) — passed.
- [Sith Policy #1047](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572376) — passed.
- [Pages artifact build #932](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49970572677) — assembly and artifact upload passed; deploy was skipped by the manual gate.

The exact-source `github-pages` artifact is 11,533,189 bytes with SHA-256 `97e337a766e7828da9144f39da6e4e6057db86824b3d5cf5a8eb410fcfe35595`. This is verified artifact evidence, not a public deployment. The root Pages route remains the 2.5D prototype; the true-3D gate remains open pending the canonical StoryBuilder first-contact scene, Visualize-owned Renderer-to-WebGPU path, and host-owned embodiment/navigation/collision/accessibility work. No deploy, release, package publication, merge, branch deletion, or `master` mutation occurred.


## 3D integration recheck — 2026-12-17

The BLACKOUT PROTOCOL reference was source-audited: it uses native WebGL, perspective/view/model matrices, depth-tested geometry, staged camera choreography, pointer-lock/keyboard desktop input, separate mobile movement/look controls, captions, reduced-motion handling and a no-WebGL fallback. It remains an FSM_UserIO-owned technical reference, not a runtime dependency or a renderer to duplicate.

Visualize's Starbase 01 and Soldier Field browser runners demonstrate real WebGPU 3D scenes and host-controlled observer seams; Soldier Field also consumes a generated Renderer policy snapshot. They are not yet a generic Renderer-frame-to-WebGPU backend. The browser-submission v1 decoder now validates float32 representability, and exact source 435c540 passed Visualize Build/Test, two Renderer presentation proofs, Sith Policy and Pages artifact build (deploy skipped): [Build/Test](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097830), [Renderer presentation](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097760), [Capsule Clinic](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097806), [Sith](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978097886), [Pages artifact](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/actions/runs/49978098085). These runs are exact to 435c540, not a later branch-head refresh.

The remaining Visualize seam is a generic consumer for the browser-submission frame: GPU resource creation/revision uploads, indexed draw, browser pixel evidence, and explicit surface/device resize-loss-disposal lifecycle. Hermit must not clone Starbase/SoldierField pipelines. StoryBuilder #48 still has no Hermit-specific authored scene export; no substitute canon is being created. The primary Hermit route remains 2.5D until the shared backend, canonical scene and host-owned spatial/accessibility gates are met.


## Shared browser-3D and Bunnies consumer checkpoint — 2026-12-19

Hermit has registered its downstream requirements in [Visualize #62](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62) and [Hermit #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14). The responsibility split is explicit: the host owns locomotion, collision, authoritative observer/camera state, input lifecycle, focus and reachability; FSM_UserIO owns semantic movement/look/inspect; Renderer owns observer-relative frame and representation policy; Visualize owns browser scene manifestation/backend execution; Hermit composes its world and StoryBuilder-authored beats.

A new native SingularityBunnies .NET 10 → Renderer → Visualize CPU/SVG composition proof is recorded in Visualize #62 (Bunnies Actions run [50436583370](https://github.com/TrentBest/SingularityBunnies/actions/runs/50436583370)). It preserves stable rabbit identity and source revision, applies Renderer representation policy, adapts a RenderFrame, and produces a CPU/SVG field-map artifact. This is useful downstream composition evidence, but it is **not** interactive browser 3D: SVG and offscreen Vulkan evidence do not prove a depth-tested browser scene, live observer input, or interactive pixels.

The Visualize #62 browser acceptance contract still needs a shared, generic consumer path with host-supplied observer/camera and viewport state, stable entity/resource identity, revisioned frames, depth-tested perspective geometry, and explicit resize/focus/visibility/device-loss/cancellation/disposal behavior. Hermit will consume that shared path rather than clone a Starbase/Soldier Field renderer. The primary route remains the 2.5D prototype until the shared backend and Hermit's host-owned spatial navigation, collision, embodied character, table interaction, accessibility, and browser acceptance gates are complete.

StoryBuilder #48 (Hermit's six-beat first-contact cinematic) and #57 (the separate Living Field Station/Bunnies encounter) remain distinct canonical authoring dependencies. At this checkpoint neither has supplied the required versioned manifest, exact source revision/digest, stable beat IDs, continuity decisions, and authored asset/affordance handoff. Hermit does not invent replacement canon. The broader Bunnies exhibit in StoryBuilder #58 is a third, separate workstream.

The Bunnies observation adapter remains a bounded, read-only consumer validator, not a live native provider or visitor-command bridge. Its host must still supply authentic native observations and trusted session lifecycle. The adapter's 1,024-session bound, reservation-before-await, per-session concurrency exclusion, monotonic process-local revisions, cancellation, and explicit release contract are documented in [Singularity Bunnies integration](SINGULARITY_BUNNIES_INTEGRATION.md).

Immediately before this documentation commit, Hermit's development and master were the only two branches and the inspected development tip was d26c546dac18e64b5ab201c44c6c27a05a205e33, a generated Sith-policy evidence refresh after the product/documentation checkpoint b6836c404da6718af19c6f01a2553f299a65ebd9. No push or pull-request workflow runs or combined status checks were returned for the latest evidence-refresh tip; do not infer exact-head CI success from earlier commits. No Pages deployment, NuGet publication, merge, branch deletion, or master mutation is claimed or authorized.

## Cross-repository acceptance status — 2026-12-19 (latest coordination recheck)

The downstream browser-3D picture has advanced, but the primary Pages gate is still open:

- **SingularityBunnies browser exhibit:** Visualize #62 reports a Playwright/Chromium render gate for the current exhibit. That is evidence that the temporary exhibit renders in a browser; it is not acceptance of the Workshop-owned production renderer. The current exhibit is still reported as a Three.js CDN page with a separate JavaScript simulation and desktop-only direct DOM input. Responsive CSS is not mobile FPS navigation, and this path is not the native Bunnies → Renderer → Visualize production integration.
- **SingularityBunnies native composition:** the .NET 10 native snapshot → Renderer → Visualize CPU/SVG proof remains a separate, useful data-path check. It preserves identity/revision and applies representation policy, but static SVG/offscreen Vulkan does not establish interactive browser 3D.
- **Visualize #62:** Hermit and Bunnies are now explicit downstream consumers. The shared acceptance surface still needs a documented, versioned API and a browser harness proving host-supplied observer/camera state, revisioned stable entities/resources, perspective depth-tested geometry, interactive pixels, and resize/focus/visibility/device-loss/cancellation/disposal behavior. No consumer-specific competing renderer is planned.
- **StoryBuilder #48 and #57:** the latest reviewed comments still request owner-authored canonical manifests or explicit deferral; they are not canonical scene handoffs. #48 remains the Hermit first-contact cinematic. #57 remains the separate Hermit Living Field Station/Bunnies encounter. StoryBuilder #58 remains the broader Bunnies observatory/field-guide workstream. These scopes must not be collapsed, and Hermit must not mint substitute beat IDs or continuity.
- **Hermit #14:** remains the implementation gate for the true-3D first-contact Pages scene. Until the shared browser path, host-owned spatial systems, embodied Hermit/table interaction, accessibility and canonical StoryBuilder handoff are integrated and tested, the primary route remains explicitly 2.5D.

This status records upstream evidence and blockers; it does not claim the temporary Bunnies browser exhibit is production-ready, that Hermit's true-3D scene is implemented, or that a Pages deployment occurred.


## Shared browser manifestation consumer matrix — 2026-12-19

Visualize #62 now has multiple concrete downstream consumers, which makes the missing shared contract more precise. The provider must not optimize only for a single Hermit scene or a one-draw demonstration:

- **Hermit:** supplies authored scene meaning and stable domain identities; its host owns first-person locomotion, collision/bounds, authoritative observer/camera transform, input lifecycle, focus and interaction reachability. It consumes semantic input from FSM_UserIO and observer-relative frames from Renderer.
- **SingularityBunnies:** owns population truth and rabbit response. Its native .NET 10 snapshot → Renderer → Visualize CPU/SVG proof is a valid non-browser consumer regression, not interactive browser acceptance. The current temporary Three.js/CDN exhibit remains separate and is not the production path.
- **ConstructorBots:** requires a coherent perspective worksite containing multiple Simulation-owned structures, equipment and actual assigned vehicle identities. Its consumer request makes ordered multi-command composition and depth-tested visibility explicit shared-provider requirements, rather than a Hermit-only convenience.

The next provider-side acceptance target is therefore a Visualize-owned, stable browser module/entry point with an ordered multi-command render pass; per-command geometry/material/resource revisions and semantic entity/part identity; depth attachment and deterministic opaque depth testing; explicit resource replacement/disposal and host-owned surface/device lifecycle; and a generic exporter-produced multi-entity fixture with headless Chromium pixel acceptance. Software-adapter evidence must remain labeled separately from physical-GPU evidence. These are requirements recorded in Visualize #62, not APIs that Hermit can currently consume: no supported package, module path, contract version or ready-made browser harness has yet been identified in the inspected handoff.

This sharper contract does not change the ownership boundaries: Physics owns collision/grounding; host applications own navigation and camera authority; FSM_UserIO owns semantic input; Renderer owns observer-relative representation/frame semantics; Visualize owns manifestation/backend execution; domain repositories own authoritative entities and behavior; StoryBuilder owns authored narrative identities and continuity. Hermit must not implement a parallel renderer, infer an unpublished API, or treat a temporary external-engine exhibit as Workshop production technology.

The StoryBuilder dependencies also remain independent: #48 is the six-beat Hermit first-contact cinematic, #57 is the Hermit-specific Living Field Station/Bunnies encounter, and #58 is the broader Bunnies observatory/field-guide. The latest reviewed comments on #48 and #57 still request canonical manifests or explicit deferral; no authored handoff was present in the inspected comments. Until those inputs and the shared browser contract exist, the root route remains honestly identified as the 2.5D prototype. This documentation update records the provider requirements; it does not claim that the browser backend, Hermit's 3D embodiment, or the Pages deployment is complete.
