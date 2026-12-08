# Portable bot package envelope

**Status: implemented deterministic package envelope and integrity proof; target compatibility and execution remain outside this module.**

The portable intent validator checks the 0.1.0 intent vocabulary. This module adds the next layer: an immutable package envelope binding that validated intent to one exact target declaration, a matching capability requirement set, and provenance.

## API

`src/portable-bot-package.js` exports:

- `createHermitPortableBotPackage(payload, { cryptoProvider })`
- `verifyHermitPortableBotPackage(package, { cryptoProvider })`
- `PortableBotPackageError`

The package envelope is:

- `schema`: `hermit.portable-bot-package`
- `version`: `0.1.0`
- `payload`: package identity, immutable revision, validated portable intent, exact target binding, requirements and provenance
- `integrity`: SHA-256 digest over the canonical payload

The target binding records the bot ID/build, adapter ID/version and target-owned manifest digest. The declared capability requirements must exactly match the capabilities and versions referenced by the intent goals. This prevents a package from quietly omitting a required goal capability or claiming unrelated capabilities as requirements.

## Canonicalization and immutability

The digest uses a deterministic JSON representation: object keys are sorted recursively, array order is preserved, and JSON scalar serialization is used. The package payload is restricted to bounded JSON data. Cycles, accessors, sparse arrays, unsafe property names, non-plain objects, non-finite numbers and non-JSON values are rejected before hashing.

The canonical payload is limited to 512 KiB. A non-null parent revision must be a positive revision lower than the current package revision. The returned envelope and all nested payload values are recursively frozen. Verification repeats structural validation and recomputes the digest rather than trusting the supplied integrity field.

## What the digest does—and does not—prove

SHA-256 detects a mismatch between the package payload and its declared digest. It is not a digital signature, trusted timestamp, author identity proof, approval, rights clearance, target compatibility result, or execution authorization. A party able to replace both payload and digest can create a different internally consistent package.

Approval remains a separate host-attested record bound to the exact package digest, target, scope and authenticated principal. The target bot and its adapter must independently validate current capability support, native parameter semantics, dependencies, feasibility, runtime safety and authorization at the execution boundary.

## Current maturity

Implemented and fixture-tested by `tests/portable-bot-package.test.mjs`: immutable envelope creation, canonical key-order-independent hashing, digest verification, tamper detection, exact intent-to-requirement binding, accessor rejection and fail-closed behavior when Web Crypto is unavailable.

Not implemented: package revision persistence, signed provenance, adapter manifests, target compatibility negotiation, native configuration generation, authenticated approval, distribution, execution, or a second independent bot consumer. The contract remains a draft until those proofs exist. SingularityBot is the intended first consumer; a second independent bot is required before claiming portability across bots.
