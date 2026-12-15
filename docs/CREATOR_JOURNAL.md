# Hermit creator revisions and review journal

## Purpose

The creator draft is a content snapshot, not an editable document or durable project. This contract adds immutable revision and review records so a host can present a meaningful history without giving Hermit storage, identity, rights, or publication authority.

## Records

- `createHermitCreatorRevision` creates a revision with a stable revision ID, optional parent revision, timestamp, bounded change summary, and a fresh immutable snapshot of the creator draft.
- `createHermitCreatorReview` records a host-attributed review against one exact revision. The reviewer is represented only by an opaque host-issued reference. The host must authenticate the actor before creating the record; the factory itself does not authenticate anyone. Decisions are `accepted`, `changes-requested`, or `discarded`.
- `createHermitCreatorJournal` validates and assembles a bounded, immutable journal projection from host-supplied revisions and reviews. Revisions must form one ordered parent-linked history; reviews must reference a revision in that history.

The journal does not write files, persist records, authenticate reviewers, or provide retention/deletion. Those are host responsibilities. A host should persist the records transactionally and bind each review to its authenticated actor and exact revision. Each immutable draft snapshot may also carry a bounded `provenance.modelTrace`: ordered topic/creation and optional reflection/revision stage records, each with character count and a strict host-observed provenance snapshot (or null for deterministic fixtures). The model trace is revalidated when a revision is created and when a journal is imported; it never contains credentials or endpoint configuration.

## Authority boundaries

A review decision of `accepted` means only that the referenced creative revision passed that review step. It does not establish source-claim accuracy, copyright/license clearance, creator identity, public audience access, media ownership, or permission to publish. Rights review remains pending in the content snapshot; publication remains `not-published`.

A later content edit creates a new revision. It does not rewrite an earlier snapshot or inherit an earlier review as approval of the new content. Host policy decides which review gates must be repeated after each change.

## Bounds and validation

The projection accepts at most 100 revisions and 300 reviews. IDs and timestamps are validated, record inputs must be plain data records without accessors/hidden properties, revision IDs and review IDs must be unique, revision lineage must be linear and ordered, and orphan reviews are rejected. Draft content and provenance are revalidated and snapshotted through the existing creator-draft contract.

## Current maturity

Implemented and tested: in-memory immutable record factories and journal projection; per-stage model provenance is snapshotted into each draft revision and survives JSON export/import round-trip with a 2 MiB input bound, strict record envelopes, canonical factory revalidation, and authority-state checks. Import replaces the Workbench session only after the complete journal validates. The host-neutral, compare-and-swap repository port is implemented separately; see [Host-owned creator journal persistence](CREATOR_JOURNAL_REPOSITORY.md).

A bounded **local, private CreatorNetwork handoff** is now implemented separately in `src/creator-network-local-host-adapter.js`. A trusted host can submit a reviewed text draft only after accepted review of the exact revision, a creator rights assertion covering every recorded source, and explicit host authorization. The adapter uploads finalized Markdown, writes a private `creator-network.channel/1` publication with rights/provenance assertions, and reads both publication metadata and exact asset bytes back for verification. `tests/creator-network-local-host-adapter.test.mjs` exercises the generic text-draft path and the Hermit SURPS campaign path. This is a local integration proof, not public or production publishing: the Creator Node is loopback-only and unauthenticated, rights remain creator assertions rather than independently verified grants, and an unknown originator is not upgraded to an authorship claim.

Still not implemented: production durable owner-scoped journal storage, authenticated remote Creator Node access, remote identity/authorization, retention/deletion policy, independent rights verification or dispute/takedown operations, independent-provider federation, and public distribution. The journal contract remains storage-neutral and usable without CreatorNetwork.
