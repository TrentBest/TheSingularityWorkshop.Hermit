# Physical environment adapter contract

**Status: implemented as a provider-neutral boundary; no Physics engine or production host is integrated.**

Hermit owns intent, planning, and the interpretation of observations. The environment owner owns physical truth. This adapter is the seam between them; it does not calculate collision, mass, reachability, contact, force, or motion.

## Contract

- `createPhysicalActionRequest` validates a versioned, immutable proposal containing actor, action, target, parameters, environment identity, and expected observation revision.
- `createPhysicalEnvironmentAdapter` accepts owner-supplied `observe` and `execute` callbacks. The production host injects the real environment implementation.
- Before dispatch, the adapter reads a fresh observation and rejects a mismatched environment or stale expected revision.
- Calls to `perform()` on one adapter instance are serialized. A second request cannot pass the same revision check concurrently while the first request is still executing.
- Each request ID is consumed before observation or execution. Reusing it within the same adapter instance returns `duplicate-request`; once the bounded 4,096-ID process-local budget is exhausted, new requests fail closed with `request-budget-exhausted`.
- The owner callback returns achieved, rejected, or interrupted, plus its authoritative post-action observation and optional scalar evidence.
- An achieved result is verified only when the returned observation belongs to the same environment and has a strictly newer revision. A claimed achievement without a newer observation is downgraded to unverified.
- Regressing observations and environment identity changes fail closed.

The serialization and request-ID guard are process-local defense in depth. They do **not** survive restart, coordinate multiple adapter instances, authenticate a caller, or replace domain-level idempotency. The trusted host must maintain durable replay/idempotency state and serialize or transactionally arbitrate consequential operations across all workers and processes. The domain owner must still reject stale revisions and enforce invariants at the actual mutation boundary.

The host must authorize the proposal before calling `perform()`, preferably through the existing host-owned capability dispatcher. The adapter itself is not an authorization service. Approval, cancellation, lifecycle interruption, durable replay protection, and trusted handler registration remain host responsibilities.

## Intended composition

1. Advertise a consequential capability with `approvalRequired: true` and a bounded scalar input schema.
2. Register a trusted host handler for that capability; the handler constructs the versioned physical proposal and calls `adapter.perform()`.
3. Let the dispatcher authorize, obtain explicit approval, and recheck host policy immediately before invoking that handler.
4. Let the domain owner validate the current revision and enforce its own action invariants during mutation.
5. Treat the adapter's verified observation as environment evidence, not as a permission grant.

A dispatcher-composition test exercises this ordering and proves that denial or missing approval prevents the environment callback from running. Adapter tests cover stale observations, post-action verification, regressing/cross-environment snapshots, duplicate request IDs, and concurrent calls. These are deterministic contract fixtures; they are not a Physics implementation or durable host service.

## Deliberate non-goals

This contract does not implement a physics engine, simulate a fixture outcome, infer affordances, or grant Hermit a capability. A test fixture can exercise the protocol, but only an owner-supplied Physics implementation can provide physical evidence. Gestures remains the owner of posture, pose, motion procedures, and motion evaluation; this contract does not replace that domain.

See [The Physical Environment](PHYSICAL_ENVIRONMENT.md) for the experience direction and [the domain roadmap](ROADMAP.md) for remaining integration work.
