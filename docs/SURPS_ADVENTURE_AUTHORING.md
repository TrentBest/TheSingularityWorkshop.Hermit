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

The module src/surps-adventure.js exports:
- createSurpsAdventureDraft(value): validates and deeply freezes a bounded version-1 campaign proposal.
- createHermitSurpsAdventureWorkflow(options): runs the existing bounded Hermit creative session, constrains the creation stage to a JSON campaign shape, validates it, and creates an unpublished story creator draft using the existing provenance pipeline.

The v1 outline contains a title, pitch, premise, intended audience, tone/safety guidance, themes, player hooks, proposed locations, NPC portrayal briefs, 1–6 session outlines, scene situations with 2–5 meaningful choices, GM questions, closing hooks, unresolved rule questions with named owners, and continuity notes.

Validation rejects unknown/accessor-backed fields, malformed records, and unbounded lists/text. It does not validate fictional truth or adjudicate game mechanics. The workflow requires host-supplied draft identity/title, uses the host-supplied model adapter, and returns an in-memory result. The creator draft remains unpublished, with creator and rights review pending. A valid JSON response means only that the proposal passed the structural contract.

## Narration and making

A narrated campaign workshop can have Hermit state the current objective and reason for each step, propose campaign structure, identify assumptions and open questions, and coordinate host-registered tools to create maps, illustrations, audio, handouts, or playable Experiences. Hermit records only actual tool outputs and failures. StoryBuilder authors canonical scene/beat material; Hermit consumes those authored records.

Tool invocation, media rendering, live SURPS session attachment, campaign persistence, StoryBuilder export/import, and publication are not claimed by this first contract. Future integrations must use exact owner-repository contracts and trusted host adapters.

## Verification

tests/surps-adventure.test.mjs covers schema validation, immutability, rejection of unknown/mechanical fields, accessor safety, bounded model workflow, unpublished creator-draft handoff, and malformed model output.
