# Hermit repository guide

**Status: first deterministic recommendation contract implemented on `development`; no live GitHub discovery, visitor-facing guide UI, or guided-tour host is connected.**

## Purpose

Hermit should help a visitor find their way through The Singularity Workshop. The visitor can express interests—games, simulation, physics, AI, making, storytelling, visualization, tools, and so on—and Hermit can recommend a few relevant experiences with a clear explanation.

The preferred narrative introduction is being authored separately by StoryBuilder in [#57 — Hermit's encounter with the Living Field Station and Singularity Bunnies](https://github.com/TrentBest/StoryBuilder/issues/57): Hermit emerges from the SURPS shop, reacts to the rabbit-filled habitat, notices the visitor, and offers to show them around. StoryBuilder owns that scene's canonical beats, dialogue, timing, and continuity. This document describes the technical guide capability only.

## Implemented contract

`src/hermit-repository-guide.js` exports:

- `validateRepositoryGuideCatalog(catalog)` — validates and freezes a bounded `hermit.repository-guide.v1` host-supplied snapshot.
- `recommendRepositoryDestinations(catalog, interests, { limit })` — deterministically ranks matching destinations, returns matched interest tags and the source-pinned evidence for each recommendation, or asks for clarification when no interests are supplied.

The catalog is revisioned and pins its own source commit and generation timestamp. Every repository has a stable `owner/name` identity, canonical GitHub URL, optional HTTPS experience URL, bounded interest tags, and one or more evidence records. Each evidence record identifies a bounded claim, a maturity status, an HTTPS source URL, and an exact source commit.

Supported evidence statuses are:

| Status | Meaning |
|---|---|
| `implemented` | The cited source revision contains the described implementation. |
| `prototype` | A working demonstration exists, but it is not a production-complete integration. |
| `planned` | The claim describes intended work, not an available capability. |
| `external-dependency` | The destination depends on another repository, host, provider, or contract. |

The validator rejects unknown fields, accessor-backed data, sparse or decorated arrays, duplicate repository/evidence IDs, duplicate tags, malformed URLs, unpinned source claims, unsupported maturity states, and oversized catalogs. Descriptions and evidence claims remain untrusted display data. They are never interpreted as instructions, loaded as code, or converted into permissions.

Recommendation is deliberately deterministic and modest: exact interest-tag matches rank above token-contained matches, with stable repository-ID tie-breaking. The same catalog revision and interest list produce the same ordered result. Empty interests return `needs-clarification`; unknown interests return `no-match` rather than random suggestions.

## Ownership and trust

- **Hermit** owns interest elicitation, matching, explanation, and future tour orchestration.
- **Trusted host** supplies and refreshes the current repository catalog, authenticates the visitor if needed, and controls navigation/session lifecycle.
- **Repository owners** own their implementation and source evidence.
- **StoryBuilder** owns canonical encounter narrative and continuity.
- **Destination hosts** own their permissions and actions.

This module does not fetch GitHub, crawl repositories, verify a commit against the network, authenticate a publisher, authorize navigation, retain visitor interests, or execute repository instructions. A host must obtain and verify the catalog from trusted sources, choose the exact revisions to expose, and enforce its own access policy. The source SHA is a provenance reference, not cryptographic proof that the supplied prose is true.

## Visitor flow target

1. Hermit establishes rapport in the Bunnies habitat.
2. It asks an optional question such as “What sorts of things interest you?”
3. The host provides a current, revision-pinned catalog.
4. Hermit returns a small set of matching destinations and explains why each matched.
5. The visitor chooses whether to visit, stay, or stop the tour.
6. Persistent preferences are written only through an explicitly authorized host continuity mechanism; anonymous sessions remain ephemeral by default.

The first source slice implements steps 3–4 as a pure contract and deterministic ranking function. The SURPS-shop scene, visitor UI, live catalog provider, guided navigation, durable preference storage, and cross-experience continuity remain separate integration work.

## Tests

Run `npm test`. `tests/hermit-repository-guide.test.mjs` covers deterministic matching, evidence provenance, tie-breaking, clarification/no-match behavior, malformed and hostile data, accessors, sparse arrays, duplicate identifiers, unsupported evidence status, URL validation, and catalog bounds.
