# Creator-authored world contributions

**Status: proposed cross-repository contract, tracked by [CreatorNetwork #10](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/issues/10). No world-contribution package, import adapter, staging host, or activation receipt is implemented yet.**

## Purpose

A visitor should be able to encounter something missing from a Workshop environment, enter CreatorNetwork's creator tooling, make a new contribution (or an authorized revision of an existing one), and bring the exact contribution back to the world. The environment can then decide whether to stage, approve, and activate it. Hermit may help the visitor design the contribution and later discover or interact with it through real host-provided capabilities.

This makes the environment creator-populated without turning the simulation into an unrestricted code execution surface.

## Visitor journey

1. The environment offers a diegetic route to CreatorNetwork tooling when a visitor wants to make something that does not exist.
2. The trusted host passes only the authorized creation context: destination/world identity, allowed contribution categories, relevant bounds, and an optional source revision.
3. CreatorNetwork creates a new creator-owned draft or a new immutable revision of content the creator is authorized to modify.
4. The creator previews and reviews the result. Attribution, source references, rights assertions, media declarations, and resource bounds travel with the exact revision.
5. The creator explicitly chooses whether to share or publish it. A private draft is not world-import permission.
6. The destination host imports that exact immutable revision into isolated staging and validates it against the destination's schema, policy, resource budgets, and ownership rules.
7. The world owner/authorized moderator approves or rejects it. Only an approved import can become an active world instance.
8. The host reports an activation receipt and exposes only the capabilities actually supported by the destination domain.
9. Hermit may notice the new contribution in a later authoritative observation, explain its provenance, or propose a supported interaction. Hermit cannot self-authorize the import or interaction.

## Ownership

| Concern | Owner | Boundary |
|---|---|---|
| Drafts, immutable revisions, creator attribution, rights/provenance assertions, portable asset references | CreatorNetwork | Reuse its creator/media/publication contracts; do not create a parallel asset platform |
| Editor UI and creator journey | Application / Experience | CreatorNetwork remains headless and independently consumable |
| Canonical narrative, scene/beat identity, lore, continuity | StoryBuilder | Visitor-created content is not canon automatically |
| Import validation, staging, placement, activation, removal | Destination host/world | Host policy decides what may enter a world |
| Rabbit identity, behavior, ecology, collision and simulation truth | SingularityBunnies | No parallel rabbit system or direct state writes |
| Intent, assistance, narration, provenance-linked interpretation | Hermit | Proposes and explains; does not grant authority |
| Durable workflow, authorization, budgets, cancellation, audit | Trusted host / FSM_Execution where integrated | Do not create a competing workflow runtime |

## Initial content envelope

Begin with declarative, schema-versioned contributions rather than executable behavior:

- bounded static/parameterized props;
- signs, labels, and field notes;
- bounded sound or media references;
- habitat decoration/enrichment proposals;
- simple placement/scene compositions;
- explicitly enumerated interaction affordances only when the destination domain implements them.

A contribution envelope should eventually bind stable asset identity, immutable revision identity, schema version, source/parent revision where derived, creator attribution, media type, resource bounds, rights/provenance assertions, and integrity metadata. The importer must reject unknown fields and versions, malformed geometry, unsupported media, unsafe references, oversized payloads, unbounded resource requests, and executable payloads in the first slice.

Do not treat a URL, filename, preview, display name, model description, or digest alone as proof of identity, permission, or ownership. Integrity, attribution, rights assertion, publication permission, and destination import authorization are distinct checks.

## Staging and lifecycle

Keep these identities distinct:

- creator draft and immutable content revision;
- CreatorNetwork publication/revision (if the creator elects to publish);
- destination import request and validation report;
- approved destination import record;
- active world instance and its placement/host revision.

The proposed lifecycle is:

`draft -> validated revision -> optional creator publication -> destination staging -> host approval -> active instance -> superseded or revoked`

An edit creates a new immutable revision. A world may reject or remove an imported contribution without rewriting the creator's source revision. Import must be exact-revision and integrity checked. Resource quotas, parser isolation, cancellation, per-creator/per-world budgets, rejection reasons, owner review, revocation, and audit evidence belong at the relevant host boundaries.

## Bunnies safety and the baseball-bat test

A visitor-created baseball bat can be a visual prop or part of a bat-and-ball activity whose intended target is a ball. The asset itself must not grant collision authority or arbitrary behavior. The Bunnies host/domain must treat rabbits as protected simulation entities and reject actions or imported affordances that would strike, injure, frighten, pursue, or repeatedly stimulate them.

This is a proposed policy requirement, not a claim that the current Bunnies core implements damage, contact, animal interaction, or a protected-entity collision system. Any future benign interaction must be explicitly defined and tested by Bunnies, bounded and reversible, and invoked only through host authorization. If no supported capability exists, Hermit should offer observation, explanation, or a safe alternative instead.

## First proof sequence

1. Inspect existing CreatorNetwork asset/publication and Hermit creator-draft contracts; reuse what is implemented.
2. Define the smallest versioned declarative contribution envelope and consumer contract.
3. Add deterministic schema, resource-bound, provenance, and revision validation.
4. Prove create -> immutable revision -> export/transfer -> destination staging -> exact revision read-back with local test hosts.
5. Define a host-owned approval/activation receipt and prove rejected content never becomes active.
6. Demonstrate one harmless prop end-to-end before adding richer media or affordances.
7. Coordinate Bunnies' protected-entity policy and StoryBuilder's authored visitor journey.

## Current implementation boundaries

Already implemented in Hermit: bounded immutable text creator drafts, creator revision/review journal contracts, a browser-session volatile Workbench, and a host-owned local private text-publication proof against CreatorNetwork's loopback development Node.

Not implemented: world-contribution schema, CreatorNetwork world-asset contract, secure visitor-to-CreatorNetwork handoff, durable authenticated creator editor, remote production CreatorNetwork service, destination import/staging/activation adapter, StoryBuilder-authored creator portal beat, Bunnies protected-entity collision/interaction policy, or any live Hermit-to-Bunnies interaction.

See [CreatorNetwork #10](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/issues/10), [Hermit #15](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/15), [Bunnies #4](https://github.com/TrentBest/SingularityBunnies/issues/4), and [StoryBuilder #57](https://github.com/TrentBest/StoryBuilder/issues/57).
