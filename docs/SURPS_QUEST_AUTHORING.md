# Hermit SURPS quest proposal authoring

## Scope and ownership

Hermit can turn a validated, rules-neutral SURPS campaign proposal into a bounded quest proposal. This is a proposal and creator-review artifact, not an executable quest, a rules engine, a canonical character definition, or an authoritative world mutation.

- **Hermit** owns creative orchestration, proposal structure, bounded alternatives, explanation, and provenance aggregation.
- **SURPS** owns roleplaying ontology, selected rulebooks, character semantics, contribution registration, and rules/evaluators.
- **City and other domain owners** own canonical residents, geography, relationships, and world facts.
- **StoryBuilder** owns canonical story, scene/beat identity, and continuity. A quest proposal does not mint StoryBuilder IDs or canon.
- **The trusted host** supplies campaign identity/revision/digest and controls model invocation, persistence, review, permissions, and publication.

## Implemented contract

`src/surps-quest.js` exports `createSurpsQuestDraft(value, { campaign, sourceCampaignRef })`.

The factory:
- revalidates its source through the existing `createSurpsAdventureDraft` campaign validator;
- requires a host-supplied campaign ID, revision ID, and SHA-256 digest; these are not accepted from model output;
- limits objectives, prerequisites, branches, participants, locations, rewards, completion conditions, continuation hooks, and unresolved rule questions;
- requires each branch to state both a choice and a consequence;
- requires NPC and location names to resolve to entries in the exact supplied campaign snapshot;
- rejects unknown fields, accessors, sparse arrays, malformed digests, and unsupported schema versions;
- returns a deeply frozen proposal with explicit `creator-review-required` status and validation states `not-evaluated` / `not-established`.

The schema intentionally contains no dice formula, stat block, skill value, rule resolution, canonical StoryBuilder scene ID, or authoritative entity ID. A name resolved against a campaign proposal is only a proposal-level reference, not a canonical SURPS or City identity.

## Current limitations

This is the first quest proposal validator, not yet a model-driven quest workflow, campaign journal integration, SURPS rulebook evaluator, City resident lookup, StoryBuilder scene handoff, or creator episode generator. The caller must provide the exact validated campaign snapshot and its host-owned revision/digest. Do not infer a revision from a title or from model output.

NPC names here identify campaign proposal entries only. They do not define portable SURPS characters or resolve private knowledge. A later NPC portrayal adapter must consume SURPS's accepted character/contribution contract and City-owned resident facts, while maintaining explicit audience/knowledge scope. Miniatures and scenery remain future physical-expression adapters owned by geometry, rendering, manufacturing, and fabrication domains.

## Verification

`tests/surps-quest.test.mjs` covers the happy path, source revision pinning, cross-reference validation, malformed provenance, invented mechanics, unknown fields, and accessor rejection. CI is the execution authority; a source commit or test fixture alone is not a passing test run.
