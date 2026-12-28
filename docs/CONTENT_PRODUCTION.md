# Hermit narrated content production

**Status:** immutable production-plan/event/journal contracts, evidence-linked text-only creator-draft handoff, source-pinned browser inference-to-journal export, bounded SURPS campaign authoring, and a private CreatorNetwork publication adapter are implemented. The AnyApp/HeadlessAi creative-model host bridge and Hermit transport adapter are implemented and tested against the wire contract. Secure desktop-to-browser handoff, live provider invocation, durable provider-backed journal persistence, general media authoring, and public distribution remain open.
**Coordination:** [Hermit #13 — observable content creator](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/13) · [StoryBuilder #21 — unified Workshop universe](https://github.com/TrentBest/StoryBuilder/issues/21) · [StoryBuilder #32 — canonical scene/beat contract](https://github.com/TrentBest/StoryBuilder/issues/32) · [StoryBuilder #48 — Hermit first-contact scene](https://github.com/TrentBest/StoryBuilder/issues/48)


## Inspecting the first SFX lesson

The first source-pinned SingularitySFX → CreatorNetwork → Hermit proof produces the CI artifact `hermit-sfx-first-principles-lesson` with:
- `sfx-first-principles-draft.md`: the unpublished text-only lesson and ordered production ledger;
- `sfx-creator-proof.json`: exact source revisions, synthesis parameters, DSP stage order, WAV metadata, artifact/read-back digests, project revision, and idempotent replay status.

The artifact is currently available from [Hermit integration run #299](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/50721575081). Download and extract it, then open the [local Creator Review viewer](../creator-review.html) from the Hermit Pages experience and select both files together. The viewer validates the evidence locally, displays the draft and source lineage, and never uploads or publishes the files. It also accepts a WAV file in a future package and verifies its SHA-256 digest and byte length before enabling playback.

**Current media limitation:** the present CI artifact contains the Markdown draft and JSON proof only; it does not contain the WAV bytes. The integration test generated the WAV, uploaded it to the local CreatorNetwork Node, independently read it back, and verified the digest, but the bytes are not yet retained in the downloadable review artifact. The viewer therefore reports that playback is unavailable rather than implying that audio is included.

This is a browser-local review aid, not the durable CreatorNetwork library. Revisions remain unpublished pending creator review, rights review, trusted-host authorization, and explicit publication approval.

## Purpose

Hermit should create useful, entertaining, technically honest content by using the Workshop's real building blocks. It should be able to make a podcast/tutorial about a technology while demonstrating that technology, then turn the result into a reviewable episode draft.

The experience is not a chatbot writing a script about tools it never used. It is a creative production loop in which tool execution produces the subject matter and Hermit's narration explains the work as it happens.

A later episode may show Hermit composing a city from Workshop digital building blocks. That is the same production architecture applied to a larger creative objective; each building action still belongs to and is validated by its domain owner.

## The production loop

1. **Spark** — a host-injected model session proposes a bounded topic, objective and intended audience. The host supplies context, available tools, identity, time/cost budgets and policy.
2. **Story plan** — when narrative structure is useful, StoryBuilder supplies a canonical, versioned plan. Hermit consumes the plan and coordinates execution; it does not duplicate StoryBuilder's story, scene, character or continuity authority.
3. **Seed** — Hermit translates the objective into bounded inputs for a specific target-owned model/network contract. The LLM may propose values or a graph candidate; all inputs remain untrusted until the neural domain validates them.
4. **Compute** — FSM_NeuralNetworks validates and evaluates the declared graph, returning its actual output and execution trace. The LLM does not certify the graph. Inference, training and parameter mutation are distinct operations; the first demonstrator should use inference only.
5. **Focus selection** — Hermit examines the actual output against the episode objective and acceptance criteria, then selects a bounded next focus. It records why that focus was chosen and what evidence supports the choice.
6. **Make** — Hermit invokes only capabilities registered by the trusted host. A capability may create original audio/SFX, narration, a diagram, an image, a video segment, or an Experience. The relevant authoring repository owns its tool semantics and artifact format.
7. **Narrate** — Hermit produces a parallel commentary record: current step, reason, selected tool, input references, actual tool outcome, verification state and uncertainty. This can be rendered as podcast voiceover, captions, a tutorial transcript or production notes.
8. **Review** — Hermit reflects and proposes a bounded revision. Creator draft and journal factories preserve immutable revisions and source provenance. The human creator reviews the content and rights separately.
9. **Handoff** — only a trusted host may map approved, finalized asset references to CreatorNetwork's existing publication contract after explicit authorization.

The loop is finite and budgeted. The production journal enforces the declared tool-call count and elapsed-duration limits, requires each invocation to use a capability named by its segment, and rejects non-chronological events. The production-to-draft handoff preserves the plan's content intent: `tutorial` remains `tutorial`, `podcast` becomes a text `podcast-script`, `video` becomes a text `video-script`, `interactive-experience` becomes an `interactive-concept`, and `other` remains `other`. These are creator-draft content forms, not claims that the corresponding media has been rendered or recorded. A failed or unavailable tool is reported as failed/unavailable; Hermit does not invent an output and continue as if the step succeeded. A failed or cancelled result cannot be relabelled as verified.

## StoryBuilder's role

StoryBuilder owns canonical story structure and continuity. The episode plan should be requested from StoryBuilder rather than defined as a parallel Hermit story format.

The consumer-facing plan needs to expose enough information for Hermit to coordinate a production without owning the story:
- stable story/episode identity and exact source revision;
- premise, intended audience and desired viewer outcome;
- ordered beats/segments with stable IDs;
- narration/dialogue intent and optional visual/audio cues;
- continuity references and provenance;
- acceptance criteria and permitted creative latitude.

These are requirements for the StoryBuilder coordination conversation, not a claim that a new StoryBuilder DTO already exists. Until the owner confirms the canonical contract, Hermit may use an explicitly local, non-canonical production outline, clearly labelled as such.

**Current consumer audit (2026-12-09; StoryBuilder `development` source `32399f7199fd3b4ca50a21fc771b3d446763ea4c`):** StoryBuilder exposes real, useful authoring contracts for a read-only consumer:

- `SceneRecord` / `SceneBeat` provide stable GUID identities, authored order, capture/portrayal fields, canon status, and links to canonical event IDs. They remain authoring records, not proof that a world event occurred and not renderer commands.
- `ManuscriptEdition` / `ManuscriptSection` provide manuscript and section identities, reading order, prose, and links to scene/event IDs.
- `NarrationDraftRequest` / `NarrationSourceBeat` plus `NarrationDraftRequestBuilder` create a provider-neutral snapshot from explicitly selected beat IDs and manuscript/section IDs. The builder can attach an observer-safe knowledge projection. `NarrationDraftProposalValidator` constrains proposed text and event claims to supplied beat/event provenance and the observer projection.
- The SBA1 aggregate composes the canonical SBW1 workspace and SFG1 temporal archive. `LocalStoryWorkspaceRepository` persists/restores the aggregate through an atomically replaced `.sbwa` file; the WebDemo uses this path and browser acceptance verifies temporal records after reload and host-process restart. Native AnyApp has not yet adopted SBA1.
- The composition package compiler emits a versioned manifest, per-bundle configuration, and workspace content. It binds the exact content/configuration bytes with SHA-256 and carries a caller-supplied `ContentRevision`; the compiler does not itself assign the authoritative revision or provide Hermit with a trusted retrieval/export channel.

StoryBuilder has now delivered the canonical authored-scene/beat v1 manifest on `development`. Hermit's strict consumer is implemented in `src/storybuilder-scene-beat-consumer.js`: it validates the manifest against the published v1 shape, preserves scene/revision and beat identities/order, retains text/event/media-rights provenance, hashes the exact exported bytes, and pins the trusted StoryBuilder source commit. It maps an explicit selection of up to 32 beats into Hermit production segments and preserves the canonical reference through production-journal validation. See [StoryBuilder scene/beat consumer](STORYBUILDER_SCENE_BEAT_CONSUMER.md) and [StoryBuilder #32](https://github.com/TrentBest/StoryBuilder/issues/32).

This is a consumer contract proof, not a live workspace connector. The trusted host must still select and export the exact scene revision and provide the exact manifest bytes plus the matching source commit. Hermit does not yet retrieve workspace records, compose manuscript sections, or persist the export itself. Production cues, tool budgets, and acceptance criteria remain Hermit-owned metadata; StoryBuilder retains canonical narrative semantics and identities.

## Neural-network boundary

FSM_NeuralNetworks owns graph semantics, operation definitions, input/output shape and type contracts, numerical evaluation, backend/device evidence, and training semantics.

Hermit owns the creative objective and orchestration, not the neural evaluator. The LLM may seed an input tensor or propose an authoring change, but:
- values must be validated against the exact model's declared input contract;
- model graph and parameter revisions are immutable inputs to an evaluation;
- output and trace must come from the same evaluation;
- inference output is not evidence of training or learning;
- a candidate graph must pass owner-side validation and acceptance cases before approval;
- no model output can grant permission to invoke a tool or mutate the project.

The current NeuralNetworks repository documents a CPU reference evaluator and proposed intentional-network-authoring path. The current browser observatories are teaching visualizations, not live Hermit integration. A first integration must target the actual accepted .NET API and exact model revision.

## Browser inference evidence handoff

The browser-hosted embodied-reach lab now has an explicit, user-initiated export path into this production journal:

1. `ReachAdapter.Step` evaluates the pinned NeuralNetworks CPU reference graph against the measured Gestures joint-error input.
2. The adapter returns the actual raw evaluator output and bounded proposal alongside Gestures-accepted targets, achieved joint state, end-effector position, trace records, model revision, and diagnostic timings.
3. The host-registered `ReachDiagramAuthoringCapability` passes the measured desired, Gestures-accepted, and achieved poses to Visualize's real `SvgVisualizerBackend`. Visualize returns a semantic SVG artifact with stable entity identities; the browser host presents it in an isolated image preview and exposes a separate SVG download.
4. `assets/hermit-production-export.js` validates the actual step and SVG metadata/markup, computes SHA-256 digests for inference input/output/trace, the Visualize input tuple, and the exact SVG bytes, then creates a six-event journal: inference result, focus selection, tool invocation, tool result, structural verification, and evidence-linked commentary. The only tool capability is `visualize.svg.render`; the plan's tool-call budget is one.
5. The plan remains explicitly `local-outline` and makes no StoryBuilder canon claim. The user downloads the journal JSON and imports it through Creator Workbench section 04; the SVG is a separate artifact download. The existing production-draft adapter revalidates the journal and creates an unpublished, text-only revision with creator and rights review pending.

This is a real NeuralNetworks → Gestures → Visualize → Hermit journal → creator-draft evidence handoff, but it is **file-mediated**, not a live JavaScript-shell capability bridge. The journal validates and preserves full Hermit, Gestures, NeuralNetworks, Visualize, FSM_API, and MicroBundleDomain source SHAs. The tool result records the Visualize source revision and content digest. The structural verification checks the generated SVG's semantic identities and rejects active markup; it is not an independent human visual review or rights clearance. The browser host preview is distinct from the Visualize backend's `wasPresented: false` result. The demonstration does not train a model, execute a physical action, invoke Physics, claim GPU execution, generate audio/video, or publish. The exact inference, proposal, accepted target, achieved state, and SVG artifact remain distinct.

## Creator tooling and artifact evidence

CreatorNetwork is the publication and portability layer. It is not a DAW, capture engine, transcoder, video editor or media player.

Each authoring capability must be registered by a trusted host and declare:
- stable capability ID and contract version;
- supported input schema and resource/time limits;
- output artifact type and version;
- whether it creates, transforms, captures or renders;
- required permissions and approval level;
- cancellation and failure behavior;
- provenance fields returned with the result.

A successful authoring result should identify the exact output artifact/revision, tool and version, input artifact references, content digest where available, validation status, and any source/rights declarations. A URL or digest alone is not rights clearance or proof that the asset is available to a viewer.

Capture is separate from generation. Screen, microphone or device capture must be visibly started/stopped by the creator and governed by host permissions. No silent capture.

### Existing first visual-authoring candidate

Visualize already exposes a deterministic CPU-side SVG artifact path: `SvgVisualizerBackend.BuildSvg(VisualizerFrame, IVisualizerResourceProvider, CancellationToken)` returns SVG text from an actual Visualize frame and its logical resources. The `Visualizer` facade validates referenced geometry, material, and instance resources before submission; the static SVG backend reports `wasPresented: false`. This is a real artifact-generation capability, not GPU rendering, live display, or audio/video authoring.

Hermit now has a narrow, tested consumer adapter in `integration/embodied-reach/ReachDiagramAuthoringCapability.cs`, registered by the isolated .NET WebAssembly host. It builds a validated Visualize frame/resource catalog for the measured reach step and calls `SvgVisualizerBackend.BuildSvg`; the returned SVG is pinned to the exact Visualize source revision and journaled as the result of the host capability `visualize.svg.render`. The Pages build also pins the Visualize repository's FSM_API and MicroBundleDomain source inputs. This is a working CPU/static SVG authoring path—not a generic Visualize tool catalog, GPU execution, backend presentation, audio/video authoring, or a direct dependency from Hermit's core.

## Narration is evidence-linked

Narration must distinguish:
- **Intent:** what Hermit hopes to make.
- **Proposal:** what the model or planner suggests.
- **Invocation:** which registered tool was actually called with which bounded inputs.
- **Result:** what the tool returned.
- **Verification:** what the owning domain or host actually checked.
- **Interpretation:** Hermit's explanation of why the result is interesting.
- **Uncertainty:** what is not known, unavailable or still awaiting review.

A narration sentence such as “the network produced this output” must be linked to the matching evaluation record. “I built this city block” must be linked to a verified domain action, not merely a model plan or scene illustration.

The commentary timeline may be rendered as voiceover, captions, a podcast track, a transcript or a synchronized production log. Audio is optional; the tutorial must remain understandable when muted and provide a transcript/captions.

## Ownership

| Domain | Owns |
|---|---|
| Hermit | Creative objective, bounded orchestration, focus selection, commentary, evidence aggregation, creator draft and revision lifecycle |
| StoryBuilder | Canonical story, episode structure, beats, characters, places and continuity |
| FSM_NeuralNetworks | Network graph/model semantics, validation, inference/training and execution evidence |
| Creator authoring tools | Audio, SFX, voice, image, video, diagrams, editing and rendering operations |
| Experiences | Runnable/playable Experience composition and validation |
| CreatorNetwork | Publication identity/reference, provenance and rights declarations, discovery, delivery references and migration |
| Host / FSM_Execution | Capability registration, identity, policy, approval, budgets, cancellation, durable workflow state and recording consent |
| Human creator | Creative direction, review, rights decisions and explicit publication authorization |

## First demonstrator

The first episode should be a short tutorial/podcast about one real Workshop building block:
1. A trusted host selects a StoryBuilder scene revision and exports the exact `storybuilder.authored-scene-beat.v1` manifest bytes plus the matching source commit; Hermit validates the manifest and adapts the selected ordered beats. Manuscript-section composition remains a separate future handoff.
2. Hermit seeds a small, documented neural graph with explicit inputs.
3. NeuralNetworks returns the actual inference result and trace.
4. Hermit selects one meaningful output as the focus and explains why.
5. One real, owner-approved authoring capability produces a reviewable media artifact. Do not invent a provider or claim a media tool exists before it does.
6. Hermit assembles a narration/caption track synchronized to actual execution evidence.
7. The output becomes an immutable creator draft/revision with source and tool provenance, pending human and rights review.

Only after this path is real should Hermit attempt the larger “build a city from digital building blocks” production. The city episode should use the same trace/narration pipeline while delegating construction, geometry, physics and visual rendering to their respective domain owners.

## Production journal → creator draft handoff

`src/hermit-content-production-draft.js` exports `createHermitCreatorDraftFromProduction`. It revalidates the supplied production journal through the canonical plan/event/journal factories, requires at least one evidence-linked commentary event, and creates a bounded, immutable, unpublished text draft. The draft contains the narration script and an event ledger with the recorded event IDs, timestamps, outcomes, causation, model/capability versions, digests and artifact references.

The real-Node integration suite in `tests/creator-network-local-node.integration.test.mjs` now carries an evidence-linked tutorial journal through this conversion, exact-revision creator review, a creator rights assertion, host authorization, private CreatorNetwork publication, and independent publication/asset read-back with length/SHA-256 verification. It uses deterministic inference evidence and the real local Creator Node; it proves the publishing handoff, not a live provider invocation or public distribution.

This is a deliberate first handoff between the production trace and Hermit's existing creator revision workflow. It does not render audio/video, package media bytes, certify that an episode is complete, verify source claims or rights, or publish. Oversized output is rejected rather than silently truncated. The draft remains private in intent, with creator and rights review pending and publication marked not-published. Tests live in `tests/hermit-content-production-draft.test.mjs`.

## Current maturity

Already implemented:
- bounded model-injected topic → creation → reflection → revision sequence, with optional per-stage host-observed provider provenance retained in the creative-session trace (text-only deterministic fixtures are explicitly unprovenanced);
- host-injected bounded research adapter and immutable source references;
- immutable unpublished creator draft and revision/review journal factories;
- immutable content-production plan/event/journal records with evidence-linked focus, tool result, verification and commentary semantics;
- deterministic journal enforcement for per-segment capability allowlists, total tool-call and duration budgets, chronological event ordering, and truthful verification outcomes;
- deterministic browser playground with registered inspect/move fixture capabilities and host approval boundary;
- optional host-supplied, read-only environment observation in the creative-session topic-selection stage, with validated world-state snapshots and explicit fixture/simulated/rendered/live source classification;
- A browser-hosted .NET WebAssembly consumer that runs the pinned NeuralNetworks CPU reference evaluator through Gestures, invokes the host-registered Visualize static-SVG authoring capability, and exports actual input/output/trace, accepted/achieved kinematics, SVG artifact digest, and all six source revisions into a local non-canonical production journal.
- A host-owned, loopback-only migration adapter for one private revision-1 Markdown publication. It moves the exact asset between two isolated local Creator Node origins, verifies source and destination bytes, preserves publication identity/revision, and updates the location hint. [Two-origin integration workflow 49188610461](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49188610461) passed; both origins run the same CreatorNetwork implementation, so this does not prove second-provider interoperability.
- A host-owned, loopback-only CreatorNetwork handoff for an explicitly reviewed Hermit text draft. It uses the existing channel/1 and finalized-media routes, verifies the returned asset descriptor against the uploaded bytes, requires an exact-revision creator review plus host authorization, and records creator rights assertions as assertions rather than legal proof. The actual .NET Node round trip passed in [workflow 49188006261](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49188006261); its model adapter is deterministic test input, not a live provider connection.
- A strict, read-only consumer for StoryBuilder's versioned authored-scene/beat v1 manifest. It retains the exact scene revision, beat identities/order, media rights declarations, exact exported-byte digest and trusted StoryBuilder source commit. This is file-mediated; live workspace retrieval and manuscript composition remain host-side integration work.

Not implemented:
- live provider connection for Hermit's creative session;
- Live StoryBuilder workspace retrieval and selected-scene export through a trusted host. The strict file-mediated consumer for `storybuilder.authored-scene-beat.v1` is implemented in `src/storybuilder-scene-beat-consumer.js`; it validates exact manifest bytes, pins the trusted StoryBuilder source SHA and manifest digest, maps authored beats to Hermit segments, and preserves a distinct `storySceneRef` through journal validation. It does not yet retrieve the manifest or compose manuscript sections itself;
- live JavaScript-shell capability bridge or general model-injected production adapter (the current browser lab uses an explicit file-mediated evidence export);
- model-directed building actions in the creative session;
- a general authoring capability catalog for audio/video/image composition beyond the narrow Visualize SVG diagram capability;
- synchronized production commentary/media timeline;
- explicit capture integration;
- production durable creative project storage, authenticated remote CreatorNetwork hosting, structured rights enforcement, public discovery/delivery, media capture/encoding, or audio/video authoring.

These are separate gates. The existence of a creator draft, a neural lesson, or a Pages artifact does not imply any of those integrations are live.

## Acceptance tests

- Story plan identity and revision are preserved; stale plans are rejected or explicitly refreshed.
- LLM proposals cannot add capabilities, change schemas, approve actions, or access host credentials.
- Invalid neural inputs and unsupported graph revisions fail before evaluation.
- Neural output and trace are correlated to the exact model revision and input digest.
- Focus selection records the evidence and bounded rationale used.
- Tool invocations are limited to capability IDs declared by their production segment and the plan's total tool-call budget.
- Event timestamps are chronological and the journal remains within its declared elapsed-duration budget.
- Failed or cancelled tool results cannot be marked verified.
- Narration cannot report success before the tool result and verification arrive.
- Missing, failed, cancelled and stale tool results remain visible and cannot be silently replaced.
- Artifact lineage records exact tool/version and input/output references.
- Capture requires visible creator control and host permission.
- Draft revisions remain private/unpublished with creator and rights review pending.
- Mutating, publishing and deployment actions remain separately approved by the host and human creator.


## Invocation evidence boundary hardening — 2026-12-17

A production `tool-invocation` event now accepts exactly three evidence fields: `capabilityId`, `capabilityVersion`, and `inputDigest`. Extra fields are rejected rather than silently preserved. This keeps the invocation record a narrow statement of the capability and canonical input identity; credentials, provider configuration, hidden host context, and uncontracted claims cannot be smuggled through the invocation evidence envelope. The matching `tool-result` remains separately validated against that exact preceding invocation and must identify bounded artifact references on success. The regression test includes an extra-field rejection case.

This hardening does not execute or authorize a tool. The trusted host still owns capability registration, input construction, permission checks, invocation, cancellation, and artifact storage; the journal records and validates evidence supplied by that host.


## Inference evidence boundary hardening — 2026-12-17

A production `inference-result` event now rejects evidence fields outside the declared contract: `modelId`, `modelRevision`, `inputDigest`, `outputDigest`, `traceDigest`, `executionKind`, and optional `sourceRevisions`. The source-revision object, when supplied, remains an exact six-repository revision set. A regression test proves an uncontracted extra field is rejected. This complements the exact-field `tool-invocation` boundary and the separately constrained `tool-result` artifact envelope.

This is validation of evidence supplied by the trusted host; it does not perform inference, attest that a model actually ran, or grant provider access. The host remains responsible for authenticating the inference execution and correlating its real input, output, trace, and source revisions.


## Production event timestamp contract

Production event `occurredAt` values must be ISO 8601 date-times with an explicit timezone (`Z` or a numeric UTC offset). Date-only values and timezone-less local date-times are rejected; invalid calendar dates, out-of-range clock fields, and malformed offsets are rejected before journal ordering or elapsed-duration checks. This keeps chronology and duration-budget evaluation independent of the host machine's local timezone. The deterministic production-journal tests cover valid offset timestamps and malformed/ambiguous values.


### Bounded inference execution details

The core inference evidence envelope has a strict allowlist: model identity/revision, input/output/trace SHA-256 digests, the explicit `inference` execution kind, optional exact six-repository source revisions, and optional `executionDetails`. The latter is a separate, exact-shape reach-evaluation record: numeric adapter/observation schema versions, scenario and episode IDs, seed and step indices, finite numeric vectors for inputs/proposals/accepted/achieved state, positive finite correction/time bounds, and explicit trace metadata plus a four-field non-negative timing diagnostic record (validation, inference, command mapping, and Gestures advance ticks). Unknown nested fields, non-finite vector values, and malformed execution metadata are rejected. This preserves the browser reach lab's inspectable measurements without making the general inference envelope an unrestricted evidence bag.


## Workshop teaching program — Hermit learns by making, then teaches

**Coordination:** [Hermit #13](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/13) · [CreatorNetwork #1](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/issues/1) · [SingularitySFX #5](https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX/issues/5) · [SingularitySFX #4](https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX/issues/4)

The long-term editorial objective is to teach people how to make things across the Workshop by having Hermit actually make them. Hermit is a persistent creator/teacher: it explains the problem, discovers the relevant domain tools, performs a bounded real task, shows the inputs and outputs, explains failures and trade-offs, and publishes a reviewable lesson. The content should be useful as a tutorial, field note, narrated episode, podcast/video script, or interactive learning experience without forcing every lesson into a video-first format.

### First episode: make a sound from first principles

Use the existing, verified SingularitySFX → CreatorNetwork integration as the first concrete demonstration. The episode should walk through:

1. **Choose a sound objective.** State the desired result and the measurable constraints before rendering.
2. **Select a real source model.** Demonstrate an implemented source such as sine, harmonic, seeded-noise, or swept-sine generation. Explain its actual parameters and limits.
3. **Shape the signal.** Apply the supported ordered offline processing stages, such as ADSR envelope, gain, tremolo, and the available biquad filters. Explain stage order and units.
4. **Encode the artifact.** Produce the supported mono PCM16 RIFF/WAVE output and report sample rate, frame count, format, byte length, and SHA-256 digest.
5. **Preserve creative lineage.** Pass the exact SFX output through the existing CreatorNetwork local integration path and show the immutable project-revision record, specialist tool/source revision, independent byte/digest read-back, and idempotent replay evidence.
6. **Teach the limits.** Explicitly distinguish offline synthesis from live recording, device capture, playback, real-time scheduling, a complete DAW, or measured-venue simulation. Do not imply capabilities the exact source revision and tests do not prove.

#### Executable evidence handoff

The first-principles lesson now has a source-pinned CI path rather than a hand-authored success story. It pins SingularitySFX at `60ee8490294638ee2ebbdf1e2bc25bb1442ea85217800234c9f691a08465a75a` and CreatorNetwork at `934e69f364e454faf0bfba188915adca2e65db62`:

- CreatorNetwork's `SfxToCreatorProjectRevisionTests` runs the real SingularitySFX source pinned to `60ee8490294638ee2ebbdf1e2bc25bb1442ea85217800234c9f691a08465a75a`. It renders the 440 Hz sine, applies the seven named DSP stages in order, encodes mono PCM16 WAV, uploads the bytes to a local Creator Node, commits an immutable creator-project revision, replays the same commit, and independently reads the bytes back.
- When `SINGULARITY_SFX_EVIDENCE_PATH` is supplied by the trusted CI host, that integration test emits a bounded JSON evidence report containing the exact input descriptor/digest, source revision, processing order, WAV metadata/digest, CreatorNetwork project revision, replay result, and independent read-back digest. It does not export audio bytes, credentials, or a public asset URL.
- `src/hermit-sfx-first-principles-lesson.js` validates that report against the known demonstrator parameters, ordered DSP stages, WAV frame/byte arithmetic, pinned SFX source, digest equality, first project revision, and idempotent replay. It then uses Hermit's existing production plan, event journal, and creator-draft factories to create an evidence-linked, unpublished tutorial.
- `scripts/create-sfx-first-principles-draft.mjs` writes the resulting Markdown draft. The Hermit × CreatorNetwork workflow preserves the evidence JSON and draft as a review artifact so the creator can inspect the exact run.

This is a CI-backed integration demonstration, not a live production tool session. The WAV is generated and verified by the integration test; the Hermit adapter consumes that test's evidence report. The resulting lesson remains unpublished, and creator review, rights review, host authorization, and explicit publication approval are still required. It does not claim live recording, device playback, real-time audio, or a complete DAW.

SFX remains authoritative for sound models, synthesis, DSP and encoding. CreatorNetwork remains authoritative for creator projects, immutable revisions, rights/provenance declarations and publication. Hermit owns the lesson plan consumed from StoryBuilder where applicable, orchestration, narration, draft revisions and evidence aggregation. StoryBuilder owns canonical story/episode identities and beats. The trusted host owns capability registration, consent, authorization, budgets, durable workflow execution and artifact storage.

### Repeatable curriculum

After the first SFX lesson, expand by following real Workshop capabilities rather than inventing a fixed marketing syllabus. Candidate lesson families include:
- making and inspecting sound, instruments, and acoustic spaces;
- building a small simulation and measuring what actually happened;
- creating a visual/diagram from a domain-owned artifact;
- composing a playable Experience from existing MicroBundles;
- creating a game, world contribution, or interactive tutorial;
- researching a technical question and separating source facts, experiments, and interpretation;
- packaging, revising, rights-reviewing, and distributing creator work.

Each lesson should include a learner outcome, prerequisite knowledge, exact source revisions, tool/capability versions, reproducible inputs, actual outputs, tests or verification evidence, limitations, and a small exercise the learner can try. Where a step is only a proposal or illustration, label it as such. Never claim Hermit performed a tool action unless the host supplied the corresponding invocation and result evidence.

### Publication and distribution gates

The first deliverable is a complete, reviewable, unpublished lesson draft with source links and exact artifact lineage. Reuse Hermit's existing immutable creator journal/review and local CreatorNetwork adapter; do not create another publication DTO or a parallel media pipeline. Human creator review, resource-scoped rights review, host authorization and explicit publication approval remain required. The current local adapter is private/create-only and loopback-only; it is not public distribution. Public hosting, discovery, production identity/audience enforcement, general media rendering and independent rights verification remain separate implementation gates.

The editorial ambition is broad—teach how to do everything—but each individual lesson must remain narrow, reproducible, source-grounded and honest about what is implemented today.

## First Lap — source-pinned private script draft

Hermit's first concrete video subject is **Hermit's First Lap**, a 25-second, six-beat Model Railway making-of sequence. The canonical authored scene is StoryBuilder revision `42000000-0000-4000-8000-000000000003`, from source commit `2b1046fa73c8e36bcdc0f9f6dae0b7631e696d51`; the exact checked-in manifest SHA-256 is `3d1b5e3b1eda7bfa97bb7a2228920203ade8da4070bf249645cfcce2c2043712`.

The new `src/hermit-first-lap-production.js` composes existing contracts rather than introducing a second creator pipeline:

- `createStoryBuilderSceneProductionPlan` consumes the exact v1 manifest bytes and pins the StoryBuilder source commit, scene revision and manifest digest.
- `createHermitContentProductionJournal` records the canonical production plan with a zero-tool-call budget. An empty event list is intentional: this initial package has not run an Experience observation, Visualize export, capture, or encoder.
- `createHermitCreatorDraft` creates a private `video-script` draft from the six authored beats. It preserves StoryBuilder narration/captions and capture gates; it does not invent runtime facts.
- `createHermitCreatorRevision` and `createHermitCreatorJournal` wrap the draft in an immutable first revision. Creator review, rights review and publication remain pending.

Run the example with the exact manifest file and source commit:

```bash
node examples/hermits-first-lap-production.mjs \
  ../StoryBuilder/docs/examples/hermits-first-lap.v1.json \
  2b1046fa73c8e36bcdc0f9f6dae0b7631e696d51 \
  ./hermits-first-lap-private-draft.json
```

The command creates a local JSON script/journal package and refuses to overwrite an existing output. It does **not** persist to a production CreatorNetwork account.

**This is a script/journal proof, not a video.** The Experiences #100 observation is not yet supplied to Hermit; beat 4 remains conditional and must use the authored still-frame fallback when no movement observation exists. Visualize #69 and CreatorNetwork #12 prove an SVG frame-sequence/animatic ingestion path, not an encoded MP4. AnyApp #79 now owns the trusted-host video-encoding investigation. No capture, media encoding, creator acceptance, rights clearance, YouTube upload or public publication is claimed.
