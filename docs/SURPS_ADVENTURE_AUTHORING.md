# Hermit SURPS adventure and campaign authoring

## Purpose

Hermit can help a creator develop a SURPS adventure or multi-session campaign, explain its design decisions, prepare playable material, and narrate the process. This is an authoring/orchestration capability, not a replacement for SURPS, StoryBuilder, the human GM, or authoritative world domains.

## Ownership

- **Hermit** proposes campaign premises, themes, player hooks, locations, NPC portrayal briefs, session/scene outlines, meaningful choices, GM questions, and unresolved adjudication requests. It narrates its process and preserves model/source provenance.
- **SURPS** owns roleplaying semantics, selected rulebooks, ontology, audience views, and rule-resolution contracts. Hermit does not invent a parallel rules engine, character sheet, stat block, or dice procedure.
- **StoryBuilder** owns canonical story, scene/beat identities, authored continuity, and narrative exports. Hermit's outline is a local creator proposal until StoryBuilder authors/accepts canonical material. Hermit consumes actual StoryBuilder identities and revisions; it does not mint replacements.
- **Character and world repositories** own canonical NPC/participant identities, facts, relationships, locations, and committed world state. Generated descriptions are proposals, not authoritative facts or authorized knowledge.
- **Host and creator** own campaign identity, persistence, access control, safety boundaries, review, rights, and publication approval.

## Implemented consumer-side contract

The module `src/surps-adventure.js` exports:
- `createSurpsAdventureDraft(value)`: validates and deeply freezes a bounded version-1 campaign proposal.
- `createHermitSurpsAdventureWorkflow(options)`: runs the existing bounded Hermit creative session, constrains the creation stage to a JSON campaign shape, validates it, and creates an unpublished story creator draft using the existing provenance pipeline.

The v1 outline contains a title, pitch, premise, intended audience, tone/safety guidance, themes, player hooks, proposed locations, NPC portrayal briefs, 1–6 session outlines, scene situations with 2–5 meaningful choices, GM questions, closing hooks, unresolved rule questions with named owners, and continuity notes.

Validation rejects unknown/accessor-backed fields, malformed records, sparse or accessor-backed arrays, unsupported mechanics/canonical identifiers, and unbounded lists/text. It does not validate fictional truth or adjudicate game mechanics. The workflow requires host-supplied draft identity/title, uses the host-supplied model adapter, and returns an in-memory result. The creator draft remains unpublished, with creator and rights review pending. A valid JSON response means only that the proposal passed the structural contract.

## CreatorNetwork publication handoff

The host-owned adapter in `src/creator-network-local-host-adapter.js` can publish a reviewed Hermit text draft to a local CreatorNetwork Creator Node. The host—not the model—must authenticate the creator/reviewer, authorize the exact draft revision and private visibility, and invoke the adapter. The adapter requires accepted review and a rights declaration, uploads finalized Markdown bytes, validates the returned asset descriptor, creates the private channel publication, and reads the publication and asset back to verify metadata and exact bytes.

The SURPS campaign path has an integration test in `tests/creator-network-local-host-adapter.test.mjs`: it generates a campaign through the Hermit workflow, keeps it unpublished pending review, applies exact-revision creator review and rights declaration, then exercises the private CreatorNetwork handoff and verifies the retrieved campaign content, manifest, provenance, and rights declaration. This test uses deterministic model fixture text; it proves the host-gated handoff for a fixture-generated campaign, not a live provider-generated campaign.

This proves a **local, private creator handoff**, not a public publishing network or production deployment. The adapter is loopback/private-host scoped. Rights declarations remain creator assertions that are not independently verified, and provenance originator identity may remain unknown. Durable campaign persistence, authenticated remote Creator Node access, independent external-provider interoperability, and public distribution are separate capabilities and are not implied by this test.

## Narration and making

A narrated campaign workshop can have Hermit state the current objective and reason for each step, propose campaign structure, identify assumptions and open questions, and coordinate host-registered tools to create maps, illustrations, audio, handouts, or playable Experiences. Hermit records only actual tool outputs and failures. StoryBuilder authors canonical scene/beat material; Hermit consumes those authored records.

Tool invocation and media rendering are not part of the SURPS campaign v1 generator itself. They require exact owner-repository contracts and trusted host adapters. Live SURPS session attachment, campaign persistence, and a live StoryBuilder workspace connector are not claimed by this contract. The canonical StoryBuilder scene/beat consumer is a separate read-only integration; Hermit does not invent canonical story or beat identities.

## Verification

- `tests/surps-adventure.test.mjs` covers schema validation, immutability, rejection of unknown/mechanical fields, accessor and sparse-array safety, bounded model workflow, unpublished creator-draft handoff, and malformed model output.
- `tests/creator-network-local-host-adapter.test.mjs` includes the SURPS campaign-to-private-CreatorNetwork publication integration proof.
- The campaign implementation and validation hardening are on `development`: [authoring workflow](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/8c482181c744285beccc1cf95e006e69a71cf37f), [validation hardening](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/1b55f424076339b37643fb0c130bc5b02eab994b), [dense-array validation correction](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/ba0f6a85700208d58bf3ba3309ae27fb4fd612e4), and [campaign publication integration test](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/commit/caddfa11f31427cf741c8e63124443623584b326).

At the current `development` head `41609afa20fc6f4fa066c0842bae83b8cc1e0e8d`, [Verify Hermit #971](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49474572338) and [Hermit × CreatorNetwork local proof #107](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49474572550) are queued. The latest Pages build run [#903](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49474572972) and Sith run [#1016](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49474572603) were cancelled; no exact-head green or Pages deployment is claimed. Recheck the current-head runs before treating this revision as CI-verified.

