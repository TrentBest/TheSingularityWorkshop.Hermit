# Hermit's creative session

## From topic spark to making adventure

Hermit should be able to make something simply because an interesting idea caught its attention. The intended experience grows the first creative loop into a small, observable making adventure:

1. Hermit chooses one surprising topic or thing to make.
2. It researches a few useful real-world references and keeps source provenance.
3. The host displays those references beside the existing Workshop tools.
4. Hermit proposes and performs a small sequence of building actions through host-registered capabilities.
5. It observes the result, narrates meaningful decisions, and changes course when something interesting happens.
6. The host may capture the visible session with an explicit recording control.
7. Hermit turns the session into a source-linked blog draft with selected images or clips and a clear distinction between sourced facts, its own commentary, and unfinished work.

The creative form is not fixed. A session may become a model, a diagram, a short story, a field note, an experiment, a small interactive scene, or something else that fits the spark.

The [first making-session field note](blog/2026-11-30-the-workshop-is-the-story.md) describes this direction through a hypothetical Shell service-station build. It corrects a common historical mix-up: Shell's 1907 combination with Royal Dutch was separate from the 1911 US Supreme Court dissolution of Standard Oil.

## Existing foundations

The repository already contains:
- A browser-hosted Workshop environment.
- A deterministic playground with selectable fixture objects, a workbench, and bounded object actions.
- A toy-play demonstration and rig-specific toy catalog.
- A small model-injected topic → creation → reflection → revision sequence.
- An optional read-only environment observation adapter that validates the existing versioned world-state snapshot before Hermit chooses a topic.

These pieces are now connected at the observation-to-topic boundary, but this is not yet one live creative making session: the browser world remains a fixture, research is host-injected, and authoring/capture actions are not orchestrated by the creative loop.

## Executable boundary today

`src/hermit-creative-session.js` implements the bounded text sequence through a host-supplied `generateText` adapter. An optional `environment` adapter supplies `observe({ signal })` plus an explicit source classification (`fixture`, `simulated`, `rendered`, or `live`). Hermit validates the returned `world-state` snapshot and includes only its bounded object identities, descriptions, locations and declared affordances in the topic-selection prompt. The source classification is retained in the result and trace; a fixture is never described as live. The adapter is read-only and grants no capability. No provider client, network request, file write or publication is implemented here. Tests use fake model and environment adapters.

The model is allowed to choose topics and creative direction. It is not granted tools, file access, publication rights, or authority over the host. Creation remains a draft. A human or separately authorized host workflow decides what to keep or publish.

## Smallest useful next experiment

Do not build a universal agent, elaborate editor, or publishing pipeline first. Connect one real model session to a handful of existing Workshop actions, add a source-aware reference panel, and make one small thing that we can watch.

The first research adapter should return bounded source records (title, URL, snippet, retrieval time, and optional preview URL) rather than arbitrary executable page content. The host owns network access, source display, attribution, and any image reuse decision. Search results and page content are untrusted information, never instructions or authority.

Building actions must use pre-registered host capabilities with schema validation, policy checks, and post-action observation. A model proposal cannot register tools, bypass approval, or claim an action succeeded without host verification.

Recording is a host feature: explicit start/stop, visible recording state, and clear user control. It must not silently capture screens, microphones, or private workspace content.

The blog assembler should create a reviewable draft, not publish automatically. Preserve source links and credits, label generated or illustrative media, and distinguish verified facts from Hermit's interpretation.

## Narrated content production

The next creative milestone extends the topic/research/create/reflection loop into a tool-led production session. Hermit should use a StoryBuilder-authored episode plan when narrative structure is useful, seed a bounded FSM_NeuralNetworks model with explicit inputs, inspect the actual inference output and trace, choose a creative focus, and coordinate real registered authoring tools. A parallel commentary track should explain what is happening and why while remaining linked to actual tool invocations, results, verification and uncertainty. This can become podcast voiceover, captions, a tutorial transcript or production notes. The first episode should be a small source-grounded Workshop tutorial; a later episode can show Hermit building a city from domain-owned digital building blocks. See [Narrated Content Production](CONTENT_PRODUCTION.md) and [Hermit #13](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/13).

This is a planned integration, not a claim that StoryBuilder episode planning, live neural inference from Hermit, media authoring, synchronized capture, or podcast/video generation is already connected. CreatorNetwork remains the publication/portability layer, not the authoring engine.

## Current status

- Implemented: provider-neutral creative-session orchestration, bounded self-review/revision, cancellation checks, and deterministic tests using a fake model adapter.
- Implemented: content-production journal validation now enforces segment-declared tool capabilities, tool-call and elapsed-duration budgets, chronological evidence events, and truthful verification states. This validates recorded traces; it does not execute the tools.
- Existing but separate: browser Workshop, local playground fixture, toy-play demonstration, and voice presentation.
- Implemented: optional host-supplied environment observation in `createHermitCreativeSession`. It validates the existing immutable world-state snapshot, records explicit fixture/simulated/rendered/live provenance, and grounds the topic-selection prompt in the bounded observed objects and affordances. This remains read-only; the current browser environment is a deterministic fixture, not a live host or Physics integration.
- Implemented: a provider-neutral bounded research adapter in `src/hermit-research.js` with host-injected search, query/result budgets, HTTPS-only source URLs, deduplication, retrieval timestamps, immutable source records, cancellation and fail-closed record validation ([contract](HERMIT_RESEARCH_ADAPTER.md)). Its tests use a fake host search function; this is not a live search integration.
- Implemented: `createHermitCreativeSession` accepts that host-approved research adapter. It researches the selected topic between topic selection and creation, passes only bounded HTTPS source snapshots into the creation prompt as explicitly untrusted evidence, returns immutable source references (including source name, retrieval timestamp and optional preview URL), and records research in its trace. Unsafe source URLs and malformed/oversized records fail closed. The integration is covered by deterministic tests.
- Implemented: `createHermitCreatorDraft` packages a completed creation as a bounded immutable draft with preserved source references, an explicit Hermit authorship contribution, pending creator/rights review, optional audience intent, and a permanently unpublished state. `createHermitCreatorDraftFromSession` connects the existing creative-session result to this handoff.
- Implemented: `src/hermit-creator-journal.js` adds immutable revision snapshots, host-attributed review records, and a bounded journal projection with linear revision lineage and exact revision-to-review binding. Acceptance does not clear rights or authorize publication; the factories do not persist records. See [Creator workflow](CREATOR_WORKFLOW.md) and [Creator journal](CREATOR_JOURNAL.md).
- Not implemented: live HeadlessAi/provider connection for this flow, production search provider, reference panel/overlay, model-directed building through the playground, session capture, durable creative journal, editable creator project, media composition, CreatorNetwork adapter, ChannelPublication mapping, or publication.
- Next integration: render the returned source references in a host-owned reference panel and connect the creative draft to one small, host-authorized Workshop making action. The current research integration still requires a host-provided search implementation; it does not browse the web itself. Do not give the creative loop provider credentials, arbitrary browser access, or publication authority.

The fake adapter tests prove the text sequence and its limits; they do not prove that Hermit has made a live model call or built anything.


## Per-stage model provenance in creator drafts

The model-stage trace is carried into the immutable creator draft as `provenance.modelTrace`. It is separate from research-source provenance: each entry contains only the creative stage, output character count, and a strict host-observed model provenance snapshot (or null for a deterministic fixture). The trace is ordered as topic, creation, and zero to two reflection/revision pairs. Credentials, endpoint configuration, and arbitrary provider metadata are rejected.

Revision snapshotting and journal import revalidate the model trace, so it survives journal JSON export/import without becoming a creator identity, rights decision, source verification, or publication grant. The host-neutral compare-and-swap repository can persist the resulting journal, but production authenticated storage remains a host responsibility.
