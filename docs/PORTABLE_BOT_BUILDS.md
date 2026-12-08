# Portable Bot Builds — Contract Draft

**Status: design specification, not an implemented build pipeline or runtime integration.**  
**Contract identifier:** `hermit.portable-bot-build`  
**Draft version:** `0.1.0`

This document defines the smallest useful boundary for a build authored in Hermit and consumed by an independently implemented bot. It is a data contract, not a universal bot ontology, executable language, controller framework, or permission system.

The first consumer is intended to be SingularityBot. Portability is not proven until a second independent bot/runtime consumes the same portable intent over explicitly overlapping capabilities.

## 1. Ownership

| Concern | Owner |
|---|---|
| Human authoring, rationale, revision workflow and review | Hermit Studio |
| Portable intent vocabulary and package assembly | Hermit Build System |
| Target capability manifest, native mappings, feasibility and final validation | Each target bot and its adapter |
| Identity, permissions, approval and execution authorization | Trusted host |
| Runtime actions, safety and actual outcomes | Target bot |
| Match/experiment lifecycle and authoritative evidence (where applicable) | ServerSC2 or the relevant target host |

A package can be structurally valid and still be incompatible, unauthorized, infeasible, or unsuccessful. These are separate states.

## 2. Contract layers

A portable build is a data-only document with five logically separate layers:

1. **Intent** — goals, priorities, constraints, bounded conditions, branches and references to named capabilities.
2. **Target binding** — the adapter and target identity/version that interpret intent for one bot. This layer is not portable by itself.
3. **Requirements** — required capability IDs and contract versions, plus declared assumptions and resource budgets.
4. **Package identity and provenance** — immutable revision, content digest, source revision and validation references.
5. **External authorization/evidence records** — host-attested approval and target execution/evaluation records. These are not authored intent and must not be embedded as self-asserted authority.

Do not merge these layers into one mutable configuration blob.

## 3. Minimal intent vocabulary

The draft intentionally limits portable intent to:
- `goals`: desired outcomes expressed as registered capability references and bounded parameters;
- `priorities`: relative ordering of goals, not a promise that the target can satisfy them;
- `constraints`: declared limits and prohibitions;
- `when`: bounded predicates over target-published observation fields;
- `branches`: ordered conditional alternatives with an explicit fallback or rejection behavior;
- `rationale`: human-readable explanation, never executable input.

Every executable meaning must resolve to a capability registered by the target adapter. Hermit does not define universal action IDs such as "expand", "attack", or "heal" and assume they mean the same thing across bots. A target may publish an alias mapping only when it can document and validate the semantics.

### Example intent (illustrative only)

```json
{
  "schema": "hermit.portable-bot-intent",
  "version": "0.1.0",
  "intentId": "urn:example:opening:measured-macro",
  "goals": [
    {
      "id": "economy-opening",
      "capability": "bot.strategy.economy-posture",
      "capabilityVersion": "1.0",
      "parameters": { "posture": "measured" },
      "priority": 100
    },
    {
      "id": "early-information",
      "capability": "bot.strategy.scouting-policy",
      "capabilityVersion": "1.0",
      "parameters": { "policy": "standard" },
      "priority": 70
    }
  ],
  "constraints": [
    { "kind": "budget", "name": "startup-actions", "maximum": 12 }
  ],
  "branches": [
    {
      "id": "known-matchup",
      "when": {
        "field": "match.opponentRace",
        "operator": "equals",
        "value": "terran"
      },
      "goals": ["economy-opening", "early-information"]
    }
  ],
  "fallback": { "behavior": "reject", "reason": "No declared branch matched" },
  "rationale": "Illustrative intent for a controlled experiment."
}
```

The machine-readable shape is captured in [`schemas/portable-bot-intent.schema.json`](../schemas/portable-bot-intent.schema.json) using JSON Schema Draft 2020-12. A deterministic, contract-specific validator now checks the supported 0.1.0 field shapes and limits, rejects unknown fields and unsupported operators, enforces scalar-versus-membership and numeric-comparison value rules, detects duplicate goal/branch IDs, and resolves branch goal references. Positive and negative fixtures exercise those rules. This is not a general JSON Schema Draft 2020-12 validator, and no claim of full JSON Schema conformance is made. It does not prove that capability IDs exist, that a target supports the predicates, or that any package is compatible or executable. The example capability IDs remain illustrative. Arbitrary expressions, scripts, templates, reflection, and code are forbidden.

## 4. Target capability manifest

Each adapter publishes a machine-readable manifest containing at least:
- target bot ID and exact bot build/revision;
- adapter ID and adapter contract version;
- supported intent schema versions;
- capability IDs, exact capability versions and parameter-schema identifiers;
- supported predicate fields/operators and branch limits;
- declared dependencies, conflicts, resource ceilings and environmental assumptions;
- whether a capability is pre-run only, boundary-reconfigurable, or immutable during execution;
- manifest revision and content digest.

The manifest is target-owned. Hermit may cache it for authoring and preview, but the target must revalidate against the current trusted manifest at the execution boundary.

## 5. Adapter contract and negotiation

An adapter is a trusted, target-owned implementation that translates validated portable intent into the target's native configuration. It is not supplied as executable content by the package.

Negotiation is deterministic:
1. Identify the target bot build and adapter from trusted host/target context.
2. Select an explicitly supported intent schema version; do not guess or silently upgrade.
3. Resolve every referenced capability and exact version against the adapter manifest.
4. Validate parameter schemas, predicate fields/operators, limits, dependencies, conflicts and environmental assumptions.
5. Produce a complete diagnostic report and a target-native preview/effective configuration.
6. Accept only if every required construct is supported and all target validation succeeds.

Suggested outcomes: `compatible`, `incompatible`, `invalid`, `stale`, `missing-dependency`, `conflict`, `unsupported-version`, `integrity-failure`, and `unauthorized`. Diagnostics identify the exact path/capability and reason. A partial result may be offered for human inspection, but must never be executed as though it were the requested build.

## 6. Immutable package envelope

The initial immutable package envelope is now implemented in `src/portable-bot-package.js`; see [Portable Bot Package Envelope](PORTABLE_BOT_PACKAGE.md). It binds:
- package schema/version, stable package ID and positive immutable revision;
- a structurally validated 0.1.0 intent;
- exact bot ID/build and adapter ID/version, plus the target-owned manifest digest;
- an explicit capability requirement set that must exactly match the intent goals, alongside bounded dependency and assumption arrays;
- provenance references and creation metadata;
- a SHA-256 integrity record over a deterministic canonical JSON representation of the payload.

Canonicalization sorts object keys recursively and preserves array order. The implementation rejects non-JSON data, accessors, cycles, sparse arrays, unsafe property names and non-plain objects before hashing. The payload is bounded to 512 KiB and recursively frozen after creation. Verification repeats validation and recomputes the digest. Dependency and assumption entries are currently carried as bounded data-only declarations; their semantics are not resolved by this module.

This digest is an integrity check, not a signature, identity proof, approval, compatibility result or authorization. An attacker able to replace both payload and digest can produce a different self-consistent package. Edits must create a new immutable revision in the future package repository; persistence, trusted signatures, target negotiation and host-attested approval are not implemented. Validation results must ultimately bind the exact package digest, adapter manifest digest and target build.

## 7. Approval is an external host record

Approval is a separate host-attested record bound to:
- authenticated principal and approving host;
- exact package ID, revision and digest;
- exact target bot identity/build and adapter/manifest revision;
- declared execution context (for example, match, scenario or environment);
- scope, timestamp/expiry and policy decision;
- approval mechanism/evidence reference.

The package cannot approve itself. A valid approval does not bypass target validation, and validation does not imply approval. Any edit, target change, expiry, or relevant manifest change requires re-evaluation and, where policy requires, re-approval.

## 8. Execution and evidence

At the execution boundary the target bot must independently verify package integrity, schema support, target compatibility, dependencies, current state and host authorization. It then translates intent using only registered native capabilities and its existing safety/action path.

The target owns runtime feasibility, legal actions, resource enforcement, cancellation, and actual outcome. Hermit does not run a live strategic command loop inside a target bot. For the StarCraft first slice, Hermit selects a pre-match build; SingularityBot then executes fire-and-forget.

Execution/evaluation evidence is a separate record bound to package digest, target build, adapter manifest, authorization reference and experiment context. Outcomes (including wins, losses and failures) are evidence for review, never automatic permission to promote or replace a build.

## 9. Fail-closed rules

Reject rather than reinterpret when encountering:
- unknown fields, unsupported schema versions or ambiguous version negotiation;
- unknown capability IDs, versions, parameter fields or predicate operators;
- missing dependencies, conflicts, exceeded budgets or unsatisfied assumptions;
- stale target builds, adapter manifests or package revisions;
- malformed or non-canonical integrity inputs, digest mismatch or tampering;
- absent, expired, mismatched or insufficient host authorization;
- unsupported branches or missing explicit fallback/rejection behavior.

Never silently drop unsupported intent, substitute a "close enough" tactic, execute package-provided code, load assemblies, evaluate expressions, or let model output widen authority.

## 10. Explicit non-goals

This contract does not define:
- a universal bot runtime, universal action ontology or common control loop;
- executable scripts, plug-ins, assemblies, generated code or arbitrary expressions;
- live remote control or per-frame/per-tick strategic consultation;
- identity, authentication, permissions, approvals or secret distribution;
- a transport protocol, package registry, marketplace or deployment service;
- success scoring, automatic optimization, promotion or release;
- a substitute for target-native validation or authoritative evidence.

## 11. Implementation sequence and proof gates

1. Review this vocabulary against actual Hermit and target-bot conventions; freeze no field merely because it appears in this draft.
2. Define a machine-readable schema and bounded predicate grammar with positive and negative fixtures. A contract-specific validator and cross-field fixtures now cover the draft 0.1.0 intent subset; full JSON Schema validator conformance is not claimed.
3. Define the manifest and adapter contract using a real target-owned catalog, not invented capability IDs.
4. Add deterministic negotiation diagnostics and adversarial tests for unknown, stale, missing, conflicting, tampered and unauthorized inputs.
5. Implement SingularityBot as the first adapter only after its canonical composition/configuration contract is available.
6. Select a second independent bot/runtime and demonstrate the same intent subset with separate native mappings and validation.
7. Compare repeatable target-owned outcomes; report limitations and preserve human approval/promotion boundaries.

**Evidence status:** the 0.1.0 intent schema and deterministic contract-specific validator are implemented with positive/negative fixtures. The immutable package envelope and canonical SHA-256 integrity verifier are implemented with focused tests. The adapter manifest, negotiation engine, registry, target-native validation, host approval record, package persistence/distribution, and multi-bot consumer remain specified or planned—not implemented.
