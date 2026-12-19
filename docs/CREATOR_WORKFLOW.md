# Hermit creator workflow and CreatorNetwork boundary

## Purpose

Hermit is being developed as a creative agent that can research, make, review, and prepare work for a creator-controlled workflow. It should be useful even when the creator chooses not to publish through CreatorNetwork.

This document defines the Hermit-side handoff. It does not extend CreatorNetwork's wire protocol, claim that CreatorNetwork is production-ready, or give Hermit publication authority.

## Coordinated ownership

| Stage / concern | Owner | Hermit's role |
|---|---|---|
| Topic, research, creative direction, draft and self-review | Hermit | Propose and create bounded draft material; preserve source references |
| Human creative direction and acceptance | Creator / host | Review, revise, accept, discard, or keep private |
| Source acquisition, permissions and media capture | Host adapters / UserIO | Request bounded inputs; pass finalized outputs to Hermit |
| Structured story authoring | StoryBuilder | Provide canonical story authoring where that domain applies |
| Experience composition and finalization | Experiences | Build and validate executable/playable Experience artifacts |
| Media editing, encoding, stems, SFX and playback | Authoring/media tools and host | Hermit may coordinate registered tools; it does not pretend to be a DAW or player |
| Creator identity and disclosure | Profiles plus trusted host | Supply only an approved creator/persona projection |
| Publication contract, attribution, provenance/rights declarations, discovery and migration | CreatorNetwork | Receive an explicitly approved publication request through the implemented host-owned local adapter; remote hosting and discovery remain separate gates |
| Media bytes and delivery | Media provider | Receive finalized assets through a host-owned adapter |
| Workflow sequencing and durable run lifecycle | FSM_Execution where integrated | Hermit proposes/coordinates; it does not create a competing workflow control plane |

## Hermit-side executable handoff

The module `src/hermit-creator-draft.js` exports `createHermitCreatorDraft` and `createHermitCreatorDraftFromSession`. They package a completed creative result as a bounded, immutable, data-only draft. The companion `src/hermit-creator-journal.js` exports `createHermitCreatorRevision`, `createHermitCreatorReview`, and `createHermitCreatorJournal` to create immutable revision snapshots, host-attributed review records (with authentication performed by the host before record creation), and a validated journal projection. See [Creator revisions and review journal](CREATOR_JOURNAL.md).

- Creator-supplied draft ID, title, optional description and selected content form. Draft contract `1.1.0` adds explicit `tutorial`, `podcast-script`, and `video-script` forms while retaining the prior `1.0.0` field set for imported journals; existing `article`, `field-note`, `story`, `poem`, `diagram-brief`, `interactive-concept`, and `other` forms remain supported.
- Complete draft body.
- Explicit Hermit authorship contribution label.
- Bounded HTTPS source snapshots with retrieval/preview metadata where available.
- sourceClaimsVerified is false; links and snippets are provenance, not fact verification.
- Creator review and rights review remain pending.
- Audience intent is optional metadata only; it is not an access-control decision.
- Publication remains not-published.

The contract deliberately has no creator identity, license grant, rights verdict, media upload, publication call, or network client. A host owns identity, policy, media adapters, approval and persistence. A creator can export or keep the draft locally without CreatorNetwork.

### One-call creative-to-draft workflow

`src/hermit-creator-workflow.js` exports `createHermitCreatorWorkflow`, which composes the existing `createHermitCreativeSession` and `createHermitCreatorDraftFromSession` boundaries. It also exports `createHermitCreatorJournalFromWorkflow` to convert a completed workflow result into the first immutable revision of a validated creator journal. The host supplies the model adapter, optional research/environment adapters, cancellation signal, and draft metadata (`draftId` and `title` are required). Hermit then runs the bounded topic → optional research → creation → optional reflection/revision sequence and packages the completed text plus normalized source snapshots as one immutable creator draft.

Draft metadata is validated before the model is invoked; unknown, hidden, and accessor-backed fields are rejected. The wrapper returns both the full creative-session trace and the creator draft. A host adapter may return plain text for deterministic fixtures or `{ text, provenance }` for a provider-backed stage; the latter is strictly validated and retained per stage in `session.trace.modelProvenance`, while text-only responses are explicitly recorded with no provider provenance. This trace is currently in-memory; durable journal persistence must be supplied by the trusted host. If the provider fails or the session is cancelled, no draft is returned. The wrapper does not infer creator identity, persist a journal, capture/render media, upload assets, grant rights, or publish. A successful return means only that an unpublished text draft was constructed; creator and rights review remain pending. The separate `createHermitCreatorJournalFromWorkflow` handoff accepts that result plus host-supplied journal/revision IDs and a timestamp, then rebuilds the draft through the canonical revision/journal factories. It creates an in-memory initial journal projection only; durable storage remains a separate host adapter responsibility described in [Host-owned creator journal persistence](CREATOR_JOURNAL_REPOSITORY.md).

## Narrated production with creator tools

Hermit's creative direction is a tool-led, narrated production session: StoryBuilder may supply the canonical episode plan; FSM_NeuralNetworks validates/evaluates the exact model graph and returns output plus trace; Hermit chooses a focus and invokes registered creator authoring capabilities; and the commentary track explains only evidenced steps/results. The same process can produce a podcast/tutorial now and later narrate the construction of a city from domain-owned digital building blocks. See [Narrated Content Production](CONTENT_PRODUCTION.md) for the trust, artifact-lineage, and acceptance contract.

This does not move media authoring into CreatorNetwork. CreatorNetwork remains publication, provenance/rights declaration, discovery and migration. Actual audio/video/image authoring and capture stay with registered authoring tools and host adapters. A bounded local text-publication handoff now exists as a host-owned adapter; it does not add media generation, capture, remote hosting, or production identity/rights enforcement.

## Semantic GUI authoring — planned consumer capability

Hermit is intended to create and revise interfaces by composing **data-only semantic GUI proposals** against the Workshop [GUI](https://github.com/TrentBest/TheSingularityWorkshop.GUI) contract. This is a planned integration, not a claim that Hermit currently generates or renders arbitrary interfaces. Track implementation in [Hermit #16](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/16), with the consumer-side semantic contract in [GUI #52](https://github.com/TrentBest/TheSingularityWorkshop.GUI/issues/52) and editor interaction work in [GUI #75](https://github.com/TrentBest/TheSingularityWorkshop.GUI/issues/75).

The intended loop is:

1. Discover the installed GUI package/contract version and the active host's declared adapter capabilities.
2. Translate a bounded creator request into a versioned semantic proposal: stable node identities, semantic roles, typed properties, labels, layout intent, accessibility text, and explicit interaction intents.
3. Validate the proposal against GUI's public model, supported adapter capabilities, resource policy, and host-registered action catalog. Unknown or unsupported features must be rejected or shown as unsupported; they must not be silently dropped.
4. Preview through a supported GUI adapter, then preserve creator edits as immutable, provenance-linked revisions.
5. Route interaction intents to the trusted host. The host authenticates, authorizes, resolves targets, invokes domain-owned commands, and verifies outcomes. A rendered control or model proposal is never permission to execute.
6. Keep domain facts and derived values supplied by their owning repositories; GUI/Hermit may present them but must not invent equations or become a second source of truth.

The first specimen is a property inspector for one pinned artifact/instance contract, with creator overrides distinguished from domain-derived facts and measured runtime values. A deterministic fixture may prove the proposal/rendering path before a live model provider exists, but it must be labelled as a fixture. Raw executable HTML/CSS/JavaScript generation, arbitrary resource URLs, direct domain mutation, and model-granted permissions are explicitly outside this integration.

The host capability catalog remains descriptive, not executable and not an authorization grant. A future GUI capability descriptor should identify the GUI contract/package version, shell/adapter, supported semantic vocabulary, and limitations; actual package loading, persistence, lifecycle, and action dispatch remain host-owned. Adaptive layout work in [GUI PR #109](https://github.com/TrentBest/TheSingularityWorkshop.GUI/pull/109) is a candidate dependency only after acceptance and package availability.

## Creator-authored world contributions

The next proposed extension is not another publisher or editor: visitors should be able to use CreatorNetwork tooling to create new world content (or an authorized immutable revision), then ask a destination host to stage and approve that exact revision for insertion into an environment. CreatorNetwork owns creator drafts/revisions and portable asset references; the destination owns import, placement, activation, and domain capabilities; StoryBuilder owns canon; Hermit assists and narrates without granting authority. The initial content envelope should be declarative and bounded, not arbitrary scripts or executable behavior. See [Creator-authored world contributions](WORLD_CONTRIBUTIONS.md) and [CreatorNetwork #10](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/issues/10).

The baseball-bat example is a useful negative test: a visitor may create a bat prop or bat-and-ball activity, but the destination must not grant it authority to strike or distress Bunnies. Protected-entity and collision/interaction semantics belong to Bunnies and are not implemented by the current core.

## Mapping to CreatorNetwork

CreatorNetwork has one authoritative publication contract, `creator-network.channel/1`, based on its existing `ChannelPublication` DTO. Hermit does not define a competing channel/publication DTO.

### Local text-publication host adapter — 2026-12-14

`src/creator-network-local-host-adapter.js` provides a deliberately narrow host-side proof using CreatorNetwork's existing endpoints and contract. It is not called by the model or creative-session planner.

The host invokes `publishReviewedDraft` only after it has:
1. Bound an accepted Hermit review to the exact immutable draft revision and authenticated reviewer.
2. Supplied an approved, publication-safe creator identity projection; Hermit does not infer identity from a model response or local username.
3. Obtained a creator rights assertion for the exact draft/revision and an explicit review of every attached source ID. This is a creator assertion, not independent ownership, license, or legal verification.
4. Authorized this exact publication through the required host-owned `authorizePublication` callback.

The adapter then:
- Accepts only the unauthenticated development Creator Node on HTTP loopback.
- Converts the reviewed text draft and its source references to a Markdown asset. The asset begins with a small YAML front matter envelope carrying Hermit's draft contract version, draft ID, exact reviewed revision ID, and selected content format (for example, `article` or `field-note`). These values travel with the finalized bytes; they do not create new CreatorNetwork manifest fields or alter `creator-network.channel/1`.
- Uploads finalized bytes through the existing `PUT /v1/assets/{assetId}` route and checks the returned asset ID, media type, byte length, and SHA-256 against the exact uploaded bytes.
- Creates a first `creator-network.channel/1` publication through the existing `PUT /v1/channels/{publicationId}` route using a create-only precondition.
- Independently reads the created channel and finalized asset back through the Node's GET routes. It verifies publication identity/revision/visibility, the exact content reference, the resource-scoped rights/provenance links, and the retrieved asset media type/length/SHA-256. The handoff result sets `readbackVerified: true` only after both reads match. A read-back failure after a confirmed channel write reports `publicationCreated: true`; if the channel-write response itself is lost, `publicationCreated` is `null` and `publicationState` is `unknown` rather than falsely claiming that no publication exists.
- Forces the local prototype's declared visibility to `private` and returns a separate handoff result; it does not mutate the immutable Hermit draft or pretend that the draft itself has become a published revision.

No CreatorNetwork endpoint, public wire schema, media authoring engine, or discovery service was added. The real-Node integration suite also starts from an evidence-linked tutorial production journal, converts it into an immutable tutorial draft, applies exact-revision review and a rights assertion, and verifies the private CreatorNetwork publication and retrieved bytes by length/SHA-256. The source journal uses deterministic inference evidence; this is not a live provider or public-hosting proof.

The Markdown asset is a first article/tutorial-script proof, not a produced video, podcast recording, screen capture, or playable Experience.

### Explicit limits

- The local Node remains unauthenticated and loopback-only. Its visibility field is publication metadata, not an access-control enforcement mechanism; the loopback boundary is what prevents remote access in this prototype.
- The adapter does not authenticate creators/reviewers. The host callback and identity projection must be bound to a real authenticated host session.
- A creator rights assertion is not proof of ownership or permission. The current publication contract stores generic attribution, not a structured rights decision; no independent rights evaluator, moderation, dispute, or takedown process exists.
- The first slice supports create-only revision 1 and private local text assets. It does not support remote hosts, updates, unpublish/delete, public discovery, audience delivery, or migration to a different provider implementation.
- If upload succeeds but channel creation fails, the immutable media asset remains orphaned; the current Node exposes no asset-delete operation.
- A separate host-owned migration adapter copies one private revision-1 Markdown publication between two independent loopback Node origins, verifies source and destination bytes by length/SHA-256, preserves the publication ID/revision, and rewrites only the destination location hint. The two origins use the same CreatorNetwork implementation; this is not a second-provider interoperability proof or revision-history migration.
- The adapter has deterministic fake-transport unit tests and a separate cross-repository integration workflow. This proves the local loopback path only; it does not establish a live model provider, production hosting, identity, rights enforcement, or discovery.

This is an opt-in host adapter, not Hermit's publication authority. The creator and host must separately approve the handoff; a model cannot grant itself that authority.

## Content and media are separate

A Hermit draft may contain text, source references, structured creative instructions, or a description of intended media. Actual audio/video/image assets must be created or captured by an appropriate registered tool/host, reviewed by the creator, finalized, and supplied as provider-owned references. A filename, preview URL, source URL, or digest alone does not establish a right to redistribute an asset.

For cinematic Workshop Pages, original score composition and SFX generation belong in the specialist [SingularitySFX](https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX), not in CreatorNetwork. Its first executable slice is deliberately narrow: bounded offline mono float32 sine generation and PCM16 RIFF/WAVE encoding. CreatorNetwork's [SFX-to-project-revision integration test](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/blob/development/tests/CreatorNetwork.SingularitySFX.Integration.Tests/SfxToCreatorProjectRevisionTests.cs) invokes the actual renderer/encoder, uploads the WAV through the local Creator Node, independently verifies its digest, and commits immutable project/tool lineage. CI pins the SFX source tree at [`1e91b21`](https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX/commit/1e91b21f4d1d04336751e5793d92855a1092c8f48f16b5803e636f1065622d99); the revision's `ToolVersion` identifies implementation commit [`0c8bed5`](https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX/commit/0c8bed5172f12271bdab562d84be126913c44128d6ab0ca6fa625b2ba9688e21). This is a CreatorNetwork test-host proof, not Hermit's live authoring integration: its access policy and owner scope are fixtures. Hermit may coordinate the specialist only after the trusted host registers the real capability, authenticates the creator, authorizes its resources, and supplies the resulting asset evidence. Browser playback belongs to the consuming Page/Experience/host and must respect user-initiated playback, mute/volume controls, format support and accessibility.

### Production trace handoff

The module `src/hermit-content-production-draft.js` adapts a validated content-production journal into an immutable text-only creator draft. It preserves evidence-linked narration and a readable event ledger, revalidates the production journal before conversion, and rejects journals without commentary or drafts that exceed the creator-draft size bound. The resulting draft remains unpublished with creator and rights review pending. It is a script/production-notes handoff—not audio/video rendering, media packaging, rights clearance, or publication.

## Maturity and next proofs

Implemented in Hermit:
- Bounded creative topic → research → creation → reflection → revision sequence using a host-injected model adapter.
- Bounded research normalization using a host-injected search adapter.
- Immutable creator-draft packaging with pending human/rights review and no publication authority.
- Bounded narrated production plans/events/journals and a text-only production-to-draft handoff.
- A browser-hosted, file-mediated NeuralNetworks → Gestures → Visualize → Hermit evidence export path; this is not a live shell/provider bridge.

Implemented in HeadlessAi `development` (separate repository):
- A .NET one-shot `HeadlessAiAgent.SendAsync(HeadlessAiInput)` API with explicit provider protocol adapters, host-owned `HttpClient`, bounded request/response handling, and optional request-time header provider.
- This API is a viable invocation primitive for a trusted .NET host; it is not itself a browser endpoint, durable agent loop, or Hermit integration.

Implemented in the Hermit/AnyApp creative path (with the remaining live-use gates below):
- AnyApp's trusted local host service and authenticated `POST /creative/generate` endpoint invoke HeadlessAi through host-selected provider configuration.
- Hermit's `src/anyapp-creative-model-host-adapter.js` implements the strict loopback transport and maps the host response into the existing `generateText` seam.
- Per-stage host-observed provider provenance is preserved in the creative-session trace and immutable draft/journal revision projection.
- Deterministic adapter/service tests prove the wire contract and provenance handling; they do not prove that a real provider was called.

Still not implemented or not yet verified in the Hermit creative path:
- Secure desktop-to-browser handoff of the AnyApp endpoint and per-launch token. The adapter must not be wired into the public Pages visitor path or given a shared token.
- A creator-requested live provider invocation using an explicitly configured local AnyApp profile, followed by a real provider-backed draft.
- Durable authenticated creator-journal/project storage and a browser editor connected to that storage.
- Production identity resolution, reviewer authentication, owner-scoped authorization, remote Creator Node hosting, audience enforcement, public discovery, moderation, disputes, takedown, and payments.
- General audio/video/image authoring, microphone/screen capture, encoding, playback, and a synchronized media timeline. The narrow Visualize static-SVG authoring capability is a real exception, not a general media pipeline.
- Independent legal verification of rights or source claims.

Already implemented and separately tested:
- `src/creator-network-local-host-adapter.js` maps an exact reviewed Hermit text draft to the existing `creator-network.channel/1` contract.
- The adapter requires an accepted review bound to the exact immutable revision, a creator rights assertion covering the exact draft and every attached source, a host-supplied creator identity projection, and a mandatory host authorization callback before it uploads anything.
- It uploads finalized Markdown to the existing local Creator Node asset route, checks the returned asset ID/media type/byte length/SHA-256 against the exact bytes, then creates a private, create-only revision-1 channel publication carrying resource-scoped rights and provenance assertions.
- The cross-repository integration workflow builds and starts the real .NET Creator Node, runs the bounded Hermit creative workflow with deterministic test model input, publishes through the host adapter, and independently retrieves the publication and exact asset bytes. The two-origin migration proof also passes against two isolated instances of the same Node implementation. See [Hermit First Creator Proof](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/blob/development/docs/HERMIT_FIRST_CREATOR_PROOF.md).

Next proofs, in order:
1. Complete the secure, explicit AnyApp-to-Hermit browser handoff for the endpoint and per-launch token, with the exact Hermit Origin allowlisted; keep the token out of Pages assets, URLs, storage and model input.
2. Run one creator-requested live generation using a creator-configured AnyApp provider profile and request-time local secret; retain the actual provider-call trace and per-stage provenance.
3. Persist the exact draft, production journal, model trace and revision lineage transactionally in a durable host-owned repository.
4. Require authenticated creator review, an exact-revision rights assertion and explicit host authorization; then publish the live-provider-generated draft privately through CreatorNetwork and independently read back its revision and exact bytes.
5. Connect additional registered authoring capabilities for original media only through their owner-defined contracts; Visualize owns SVG authoring, while CreatorNetwork receives finalized bytes and references.
6. Complete production identity, audience enforcement, rights verification, moderation, dispute/takedown, retention and threat-model gates before remote multi-creator hosting.

## Browser-session Creator Workbench

The root Pages showcase includes `creator-workbench.html`, a browser-session authoring surface built directly on the draft and journal factories. It lets a creator shape a bounded draft, attach up to eight HTTPS source snapshots, annotate each source, record a change summary for each revision, inspect earlier snapshots, export the resulting journal as JSON, and import a previously exported journal after bounded validation and canonical revalidation. The preview exposes the authorship contribution and explicitly reports that source claims remain unverified. It is intentionally volatile: refreshing clears in-memory work unless the creator exports it. Import restores a validated journal into the current browser session only; it does not create durable storage.

The Workbench also accepts an exported content-production journal. It revalidates the production trace, requires evidence-linked commentary, and appends the resulting text-only script/production-notes draft as a new immutable creator revision. This does not render media, mark the episode complete, authenticate a reviewer, clear rights, or publish. The Workbench does not create review records because the public static page has no authenticated host identity. Creator and rights review remain pending. The page does not persist, upload, publish, authenticate, or claim a rights verdict. This is an authoring and data-handoff proof, not the durable host editor described in the roadmap.
