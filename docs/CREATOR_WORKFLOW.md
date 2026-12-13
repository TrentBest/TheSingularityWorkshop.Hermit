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
| Publication contract, attribution, provenance/rights declarations, discovery and migration | CreatorNetwork | Receive an explicitly approved publication request through a future host adapter |
| Media bytes and delivery | Media provider | Receive finalized assets through a host-owned adapter |
| Workflow sequencing and durable run lifecycle | FSM_Execution where integrated | Hermit proposes/coordinates; it does not create a competing workflow control plane |

## Hermit-side executable handoff

The module `src/hermit-creator-draft.js` exports `createHermitCreatorDraft` and `createHermitCreatorDraftFromSession`. They package a completed creative result as a bounded, immutable, data-only draft. The companion `src/hermit-creator-journal.js` exports `createHermitCreatorRevision`, `createHermitCreatorReview`, and `createHermitCreatorJournal` to create immutable revision snapshots, host-attributed review records (with authentication performed by the host before record creation), and a validated journal projection. See [Creator revisions and review journal](CREATOR_JOURNAL.md).

- Creator-supplied draft ID, title, optional description and selected content form.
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

Draft metadata is validated before the model is invoked; unknown, hidden, and accessor-backed fields are rejected. The wrapper returns both the full creative-session trace and the creator draft. If the provider fails or the session is cancelled, no draft is returned. The wrapper does not infer creator identity, persist a journal, capture/render media, upload assets, grant rights, or publish. A successful return means only that an unpublished text draft was constructed; creator and rights review remain pending. The separate `createHermitCreatorJournalFromWorkflow` handoff accepts that result plus host-supplied journal/revision IDs and a timestamp, then rebuilds the draft through the canonical revision/journal factories. It creates an in-memory initial journal projection only; durable storage remains a separate host adapter responsibility described in [Host-owned creator journal persistence](CREATOR_JOURNAL_REPOSITORY.md).


## Narrated production with creator tools

Hermit's next creative direction is a tool-led, narrated production session: StoryBuilder may supply the canonical episode plan; FSM_NeuralNetworks validates/evaluates the exact model graph and returns output plus trace; Hermit chooses a focus and invokes registered creator authoring capabilities; and the commentary track explains only evidenced steps/results. The same process can produce a podcast/tutorial now and later narrate the construction of a city from domain-owned digital building blocks. See [Narrated Content Production](CONTENT_PRODUCTION.md) for the trust, artifact-lineage, and acceptance contract and [Hermit #13](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/13).

This does not move media authoring into CreatorNetwork. CreatorNetwork remains publication, provenance/rights declaration, discovery and migration. Actual audio/video/image authoring and capture stay with registered authoring tools and host adapters. The current Hermit creator workflow still has no live media generation, capture, or publication integration.

## Mapping to CreatorNetwork

CreatorNetwork currently has one authoritative publication contract, creator-network.channel/1, based on its existing ChannelPublication DTO. Hermit must not create a competing channel/publication DTO or duplicate that contract.

A future, separately authorized host adapter may:
1. Present the Hermit draft for creator review and edits.
2. Resolve the creator's approved Profiles persona/projection.
3. Obtain explicit, resource-scoped rights/attribution declarations and record unresolved claims as unresolved.
4. Ask the creator to choose the intended audience and origin/host.
5. Pass finalized media to the owning media provider, if there is media.
6. Map approved references and metadata into the existing ChannelPublication shape.
7. Require a separate explicit publish action, then retain the provider's actual result as evidence.

The mapping is not implemented here. CreatorNetwork's local Creator Node is documented as loopback-only and unauthenticated; it must not be exposed to a network or treated as production publishing infrastructure. Its current recorded-media slice is not an editor, capture engine, transcoder, audio generator, or playback implementation.

## Content and media are separate

A Hermit draft may contain text, source references, structured creative instructions, or a description of intended media. Actual audio/video/image assets must be created or captured by an appropriate registered tool/host, reviewed by the creator, finalized, and supplied as provider-owned references. A filename, preview URL, source URL, or digest alone does not establish a right to redistribute an asset.

For cinematic Workshop Pages, original score composition and SFX generation belong in a real authoring tool (the planned SingularitySFX direction), not in CreatorNetwork. Hermit may coordinate that tool only after the host registers a real capability and supplies the resulting asset evidence. Browser playback belongs to the consuming Page/Experience/host and must respect user-initiated playback, mute/volume controls, format support and accessibility.

### Production trace handoff

The module `src/hermit-content-production-draft.js` adapts a validated content-production journal into an immutable text-only creator draft. It preserves evidence-linked narration and a readable event ledger, revalidates the production journal before conversion, and rejects journals without commentary or drafts that exceed the creator-draft size bound. The resulting draft remains unpublished with creator and rights review pending. It is a script/production-notes handoff—not audio/video rendering, media packaging, rights clearance, or publication.

## Maturity and next proofs

Implemented in Hermit:
- Bounded creative topic → research → creation → reflection → revision sequence using a host-injected model adapter.
- Bounded research normalization using a host-injected search adapter.
- Immutable creator-draft packaging with pending human/rights review and no publication authority.

Not implemented:
- Live model or search provider for this workflow.
- Integrated CreatorNetwork adapter or ChannelPublication mapping.
- Durable creator journal/editor, media composition, capture, encoding, upload, publication, public hosting or discovery.
- Automated rights evaluation or source-claim verification.
- Playback or media generation.

Next proofs, in order:
1. Connect one real host-approved model/search provider without giving model output network or shell authority.
2. Add a host-owned editor and persistence adapter around the implemented immutable revision/review records; bind review records to authenticated actors and exact revision IDs.
3. Connect one registered authoring capability that returns a finalized asset descriptor; keep source and derivative provenance distinct.
4. Demonstrate a host-owned, approval-bound mapping to the existing CreatorNetwork publication contract only after the CreatorNetwork domain/trust review authorizes that vertical slice.

## Browser-session Creator Workbench

The root Pages showcase now includes `creator-workbench.html`, a browser-session authoring surface built directly on the draft and journal factories. It lets a creator shape a bounded draft, attach up to eight HTTPS source snapshots, annotate each source, record a change summary for each revision, inspect earlier snapshots, export the resulting journal as JSON, and import a previously exported journal after bounded validation and canonical revalidation. The preview exposes the authorship contribution and explicitly reports that source claims remain unverified. It is intentionally volatile: refreshing clears in-memory work unless the creator exports it. Import restores a validated journal into the current browser session only; it does not create durable storage.

The Workbench also accepts an exported content-production journal. It revalidates the production trace, requires evidence-linked commentary, and appends the resulting text-only script/production-notes draft as a new immutable creator revision. This does not render media, mark the episode complete, authenticate a reviewer, clear rights, or publish.\n\nThe Workbench does not create review records because the public static page has no authenticated host identity. Creator and rights review remain pending. The page does not persist, upload, publish, authenticate, or claim a rights verdict. This is an authoring and data-handoff proof, not the durable host editor described in the roadmap.
