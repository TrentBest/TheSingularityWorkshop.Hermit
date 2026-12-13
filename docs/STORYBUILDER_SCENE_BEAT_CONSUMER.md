# StoryBuilder scene/beat consumer

**Status: implemented as a strict, read-only, file-mediated consumer of StoryBuilder's authored-scene/beat v1 JSON manifest. No live StoryBuilder retrieval or host connection is implied.**

## Canonical source

StoryBuilder owns the canonical authored scene and beat identities, ordering, narrative intent, timing intent, text alternatives, event links, exact visual-asset revisions and author-declared rights provenance.

- Contract: [StoryBuilder Authored Scene/Beat Contract](https://github.com/TrentBest/StoryBuilder/blob/development/docs/AUTHORED_SCENE_BEAT_CONTRACT.md)
- Schema: [authored-scene-beat.v1.schema.json](https://github.com/TrentBest/StoryBuilder/blob/development/contracts/authored-scene-beat.v1.schema.json)
- Owner implementation: [StoryBuilder contract implementation](https://github.com/TrentBest/StoryBuilder/commit/634a324de8ca596f513eaa774e5a3aab50569c4f)
- Owner documentation: [StoryBuilder contract documentation](https://github.com/TrentBest/StoryBuilder/commit/9913d338796db87c3d38ab2c40511ed0ee4e7881)

The manifest is authored data, not renderer commands, runtime proof, host authorization, playback permission, or a legal rights determination.

## Hermit consumer

`src/storybuilder-scene-beat-consumer.js` exports `createStoryBuilderSceneProductionPlan`.

The host supplies:
- The exact exported manifest JSON bytes.
- The trusted full StoryBuilder source commit SHA corresponding to the export.
- A Hermit production ID and optional production budgets.
- A Web Crypto provider for SHA-256 digest calculation.

The consumer rejects unsupported schema IDs, unknown/missing properties, invalid UUIDs, invalid enums, non-contiguous authored order, duplicate beat identities, malformed text/media records, oversized manifests and oversized beat selections. It snapshots the validated manifest immutably and computes a digest over the exact input bytes; it does not reserialize the parsed object to calculate provenance.

The adapter maps each selected beat to one Hermit production segment while retaining the exact StoryBuilder identity separately:
- Workspace, logical scene, scene revision ID and revision number.
- Exact manifest-byte SHA-256 digest.
- Trusted StoryBuilder source commit.
- Beat UUID and authored sequence in each segment ID.
- Beat intent, transcript/caption text, dialogue, pose and capture note as production intent.

The production-plan contract now has a distinct `storySceneRef`. It does not overload the older `storyPlanRef` fields or mislabel a scene as a StoryBuilder plan. Journal validation revalidates and preserves this reference.

## Rights and evidence boundaries

- StoryBuilder beat status and scene status remain authored workflow state, not proof of execution.
- `eventIds` remain references to StoryBuilder world-event records; Hermit does not promote a proposal into canon.
- Media rights status and source references are preserved. `requiresReview`, `unspecified`, and other declarations are not converted into permission.
- Media references are not automatically fetched, rendered, downloaded, played or redistributed.
- Canonical beat intent is not proof that Hermit performed the described action.
- Hermit's own environment observations, capability invocations, tool results, verification and artifacts remain separate production evidence.

## Remaining integration work

This consumer is a validated boundary, not a live connector. A trusted host still needs to obtain the authorized manifest export, identify the selected scene/revision, pin the matching StoryBuilder source SHA, and persist the exact bytes/digest. Hermit does not yet query StoryBuilder workspaces or export selected scenes directly. Manuscript composition, host-mediated scene selection, live environment observation, scene arrangement and capture remain separate integrations.

Run `npm test` for deterministic schema-boundary, revision, ordering, digest and journal-preservation tests.
