# Hermit's creator environment and capture loop

**Status: partially implemented contract boundary.** The StoryBuilder v1 scene/beat consumer and deterministic fixture-world observation contract exist. Live host environment observation, arbitrary scene setup, microphone capture, and video recording are not integrated.

## Product direction

Hermit is a creator who inhabits the Workshop. Its environment is a studio it can inspect and arrange for a particular piece of content—not a fixed showcase room and not a Starbase-specific scene.

A session begins with a creative spark. Hermit chooses a subject that catches its attention in the Workshop, researches it through host-approved sources, and decides what kind of presentation would help an audience understand it. The environment should then support that specific creative intent.

Possible setups include a research desk with source projections, a demonstration bench, a model-inspection bay, a writing nook, a podcast corner, a small interview set, or a live Workshop environment. A large stylized microphone may be a perfectly valid authored prop when it suits the scene. It is not itself a recording device and must never imply that microphone input is active.

## Separation of responsibilities

| Concern | Owner |
|---|---|
| Creative spark, topic choice, bounded planning, tool selection, narration, reflection, draft/revision and evidence aggregation | Hermit |
| Canonical story, episode beats, character intent, continuity and narrative revision | StoryBuilder |
| Environment geometry, visual composition, scene presentation and visual inspection | Visualize / Renderer, within their actual contracts |
| Physical state, collision, contact, object manipulation and physical outcomes | Physics |
| Semantic interaction and source-neutral input/output | FSM_UserIO |
| Host lifecycle, registered capabilities, permissions, recording consent, budgets, cancellation and durable execution | Host / FSM_Execution |
| Creator identity, provenance/rights declarations, publication and delivery handoff | CreatorNetwork |
| Final creator direction, review, rights decisions and publication authorization | Human creator |

Hermit may request a setup or propose an action. It cannot silently create capabilities, grant itself permissions, claim an unverified action succeeded, or replace a domain owner's authoritative result.

## Environment contract requirements

The first environment adapter should be host-neutral and read-only before it becomes action-capable. It should expose a bounded snapshot containing:

- environment identity and revision;
- stable object/entity identities;
- object type and human-readable description;
- available affordances and their owning capability IDs;
- observer-relative visibility/inspection data, including unavailable or occluded information;
- current scene/presentation profile and camera/view context where relevant;
- provenance for fixture, simulated, rendered, and live observations;
- capture-eligible sources and the permissions required to access them.

The snapshot must distinguish what Hermit can see from what exists in the environment. It must not fabricate hidden contents, physical state, audio input, or tool availability.

The current browser playground exposes a bounded, revisioned `world-state` snapshot and fixture-only inspect/move capabilities. This is useful contract evidence, but it is not a live host/Physics observation, observer-relative visibility model, or production Workshop connection. The creative-session orchestrator now accepts this read-only snapshot through an explicit host adapter and uses its visible object descriptions/affordances when choosing a topic; source classification is retained and fixture data is never described as live. See [the physical environment observation boundary](PHYSICAL_ENVIRONMENT_ADAPTER.md), [capability catalog](CAPABILITY_CATALOG.md), and [host dispatcher](CAPABILITY_DISPATCH.md).

StoryBuilder has now implemented the canonical `storybuilder.authored-scene-beat.v1` manifest. Hermit's strict consumer preserves the exact scene revision, authored beat order, text alternatives, event references and media rights declarations in a separate `storySceneRef`; it hashes the exact exported bytes and pins the trusted StoryBuilder source commit. The current handoff is file-mediated: a trusted host must still retrieve and select the manifest. See [StoryBuilder scene/beat consumer](STORYBUILDER_SCENE_BEAT_CONSUMER.md).

A later setup adapter may accept a bounded scene proposal: selected environment, declared props/assets, arrangement intents, and presentation profile. The host validates the proposal, resolves each operation to a registered owner capability, and returns the actual resulting environment revision plus evidence. Hermit does not own geometry generation, physics, or renderer implementation.

## Capture is a separate capability

Capture must be an explicit host-controlled operation, not an implicit side effect of environment inspection.

Each capture source declares:
- stable source ID and type (for example viewport, system audio, microphone, or a rendered artifact);
- whether it is live, fixture, or generated;
- required permission and visible active state;
- start/stop semantics and cancellation behavior;
- output artifact type, exact revision/digest, and timestamps;
- provenance and any known limitations.

The creator must visibly start and stop screen, microphone, or device capture. No silent recording. A microphone prop in the scene is presentation only unless a separately registered, permissioned audio-input capability is active.

The first demonstrator should prefer an explicitly started viewport capture or a downloadable generated artifact, if the host already provides that capability. Do not invent a recorder API or imply that browser Pages can capture a user's desktop or microphone without a real host integration.

## Evidence-linked production

A capture or authoring result becomes an immutable artifact reference with:
- artifact ID/revision and media type;
- content digest when bytes are available;
- source environment revision;
- producing capability and version;
- input/source references;
- validation result and known limitations.

Hermit's commentary must link to the corresponding environment observation, capability invocation, returned artifact and verification event. Narration must distinguish intent, proposal, invocation, result, verification, interpretation and uncertainty.

A blog draft should preserve:
- the topic and intended audience;
- source records and retrieval times;
- StoryBuilder plan/beat references when canonically supplied;
- environment and capture artifact references;
- a readable narrative and Hermit's commentary;
- attribution/rights review state;
- creator review state and immutable revision lineage.

Drafts remain unpublished. CreatorNetwork handoff is a separate host-authorized step after human review and rights decisions.

## First vertical slice

Build one small creator session, not a universal studio:

1. Hermit chooses one interesting Workshop topic from bounded, host-supplied context.
2. Hermit receives a real environment snapshot and identifies one useful subject or demonstration affordance.
3. Hermit asks StoryBuilder for a canonical beat/narration composition when the content needs a story; otherwise it labels the outline local and non-canonical.
4. Hermit proposes a compact creator setup. The host resolves it only through existing registered capabilities and returns the resulting scene revision.
5. Hermit inspects the actual result and selects one real authoring or capture capability that exists today.
6. The creator explicitly starts capture if a live capture source is used.
7. Hermit narrates the actual steps and produces a source-linked, evidence-backed draft.
8. The creator reviews the draft and its artifacts. Nothing publishes automatically.

A strong first episode could be Hermit discovering an interesting Workshop subsystem, setting up a demonstration bench, showing one real behavior, and writing a field note about what surprised it. The set dressing should emerge from the topic: a podcast microphone is one possible creative choice, not a mandatory permanent fixture.

## Acceptance gates

- Environment snapshots are bounded, revisioned and explicit about live versus fixture/simulated data.
- Stable entity IDs and affordances map to actual registered owner capabilities.
- A scene/setup proposal cannot execute arbitrary code or register capabilities.
- The host returns authoritative post-action observations before Hermit claims a setup or interaction succeeded.
- Capture is visibly user-controlled, permissioned, cancellable and accurately labelled by source type.
- A decorative microphone never implies live microphone access.
- Every narration claim is linked to evidence or labelled as interpretation/proposal.
- Source references, capture artifacts, tool versions and digests survive into an immutable unpublished draft.
- StoryBuilder canon is used only when the exact approved source records/revision are available; otherwise the plan is labelled local-outline.
- CreatorNetwork remains the publication/provenance handoff, not the recording studio or media authoring engine.
- Tests cover missing capabilities, stale environment revisions, hidden/occluded objects, denied capture permission, cancellation, failed tool results, missing artifact bytes and fabricated-success attempts.

## Not in this slice

No always-on microphone, silent screen capture, unrestricted browser access, self-granted permissions, autonomous public posting, universal media editor, new CreatorNetwork publication schema, or claims of live 3D/Physics/host integration without owner-side evidence.
