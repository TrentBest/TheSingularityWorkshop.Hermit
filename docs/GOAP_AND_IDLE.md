# GOAP, persistence and idle life

## Why GOAP is the default

Hermit should not need an LLM call to decide whether to approach a visible object, inspect it, pick it up, or put it down. Those choices are local planning problems over known world facts and available actions.

Goal-Oriented Action Planning (GOAP) is the default local decision mechanism. The environment supplies a bounded world-state snapshot; perception exposes facts and affordances; actions declare preconditions, effects, costs, duration/resource estimates and risk metadata; a goal describes a desired world state; and a planner finds a bounded sequence. The executor rechecks preconditions and policy before every consequential step. The environment reports actual effects, and Hermit updates its belief state from observations rather than assuming success. A revision increment alone is not proof of the requested effect: the domain owner must compare before/after observations with a request-specific verifier.

The current JavaScript planGoap module is a small deterministic least-cost planner over scalar facts. It is a planning primitive, not a full embodied agent or production physics integration. It does not execute actions or make permission decisions. The runtime's `executeLoop` provides the separate orchestration layer: observe, request one proposal, execute through the registered capability and host policy gate, verify the actual result, then replan. It stops at a bounded action count or total time budget and fails closed if verification is absent or negative. This is adapter-driven; the environment still owns observation truth and verification semantics.

## Local loop

1. Observe nearby objects, collaborators, scene state, current task and policy-limited capabilities.
2. Reconcile observations with the world model and mark stale facts.
3. Select a goal: continue approved work, satisfy a small maintenance need, pursue harmless curiosity, or rest.
4. Plan with GOAP against current facts and bounded affordances.
5. Gate each action through host policy, risk and resource budgets.
6. Execute one bounded action at a time.
7. Verify the environment's actual result.
8. Replan after changed conditions, failure, interruption or new observations.

Never execute a long open-loop sequence based only on the initial plan.

## Idle behavior

Idle is a first-class mode with a strict budget. It is not permission to edit the user's project. Safe examples include returning to a resting spot, looking around, inspecting a harmless object, playing with an approved sandbox prop, watching a machine, exploring a small allowed region, or practicing gestures in a safe area.

Idle has configurable limits for distance, duration, energy, action count, memory writes and concurrent activities. It yields immediately when the user speaks, edits, enters a critical interaction, pauses Hermit or revokes a capability.

Idle actions must be reversible or non-mutating, local, non-destructive, low-resource and non-disruptive. Project edits, file writes, bundle installation/removal, publication, deployment, external messages, purchases and other consequential operations are never idle curiosities.

## When to ask an LLM

An LLM is an occasional high-level interpreter, not the per-frame motor cortex. Use one when interpreting natural-language intent, resolving ambiguous goals, reasoning about unfamiliar objects without adequate affordance descriptions, coordinating multiple domains, inventing creative alternatives or narrating a plan.

Do not use a model for routine locomotion, balance, known action selection, deterministic state transitions, physics, collision, grasp constraints, safety checks or permission decisions.

A model may suggest a goal or candidate plan. It cannot register a capability, alter world state, waive policy, approve itself or bypass action validation.

## Neural computation boundary

Hermit does not implement neural-network mathematics, tensor storage, model graphs, training algorithms, or GPU execution. Those belong to [FSM_NeuralNetworks](https://github.com/TrentBest/TheSingularityWorkshop.FSM_NeuralNetworks).

The intended relationship is consumer/provider, not shared ownership:

- Hermit decides whether a neural computation is useful for a goal and submits a bounded, validated request through a registered capability.
- NeuralNetworks owns model semantics, tensor and operation contracts, model validation, immutable parameter versions, inference, future training, backend selection/conformance and optional traces from the actual computation.
- Foundry is the intended execution-lifecycle and scheduling owner for composed work; FSM_COS composes MicroBundles and returns a RuntimeAssembly. Neither is replaced by a Hermit scheduler.
- The host supplies resources, permissions, request budgets and cancellation policy. Neural output is data/proposal only; it cannot grant permission or directly command the environment.
- Gestures and Physics remain the owners of movement/embodiment interfaces and physical feasibility. A future neural motion model may propose poses or control parameters, but the host validates them through those domains before actuation.

The neural model graph remains internal to NeuralNetworks and should be evaluated as one bounded capability. Hermit must not turn each graph node into a GOAP action, FSM state or Foundry workflow step. GOAP selects what outcome to pursue; NeuralNetworks computes the requested model output. These are different abstractions.

**Current integration status:** Hermit's deterministic runtime currently supports an injected planner and registered capabilities, and its tests use fake inference/environment behavior. It does not yet contain a NeuralNetworks adapter. NeuralNetworks' development documentation describes a proposed MVP; its first CPU evaluator has not started, and the owner-acceptance gate remains open. Therefore this integration is intentionally deferred until the neural contract is accepted and the evaluator exists. Do not add a duplicate evaluator or claim GPU/body control integration in Hermit.

## Fully articulated body and neural movement

The intended Hermit is fully articulated. GOAP chooses a goal and action such as approach, inspect, reach, grasp, carry, place, gesture or rest. A motion/gesture planner selects a movement strategy. A GPU neural network may generate or refine coordinated pose proposals. Physics, joint limits, collision, contact and balance determine feasibility. The host accepts only bounded, validated motion commands.

The neural network is a motor proposal system, not an authority system. Deterministic fallback motion is required for reproducibility, accessibility, unsupported GPUs and failure recovery.

## Persistence and memory

Separate identity and appearance; current task and resumable checkpoints; learned object affordances and environment maps; user-approved preferences; interaction history and audit evidence; and transient perception or idle interests. Each category needs scope, provenance, retention, access control and deletion behavior. A model-generated guess is not a durable fact. The host owns persistence and identity; Hermit consumes a narrow adapter. NeuralNetworks explicitly uses DataWarehouse as its intended storage foundation rather than creating a competing general-purpose memory manager; Hermit should likewise use a host/storage adapter for assistant memory, not duplicate neural tensor storage.

## Failure and interruption

Re-check preconditions immediately before each action. Stop and replan when the world changes. Do not repeat failed actions indefinitely. Respect interruption and collaborator boundaries. Persist safe checkpoints, not partially applied assumptions. If the planner exceeds its budget, return to rest or ask the human rather than expanding without bound.

## Implemented idle admission guard

`src/hermit-idle-policy.js` now provides a deterministic, host-clock-driven admission check for one proposed idle activity. It permits only an explicit low-impact allowlist (look around, inspect, return to rest, sandbox play, watch a machine, bounded exploration or gesture practice) and requires the proposal to be reversible, within host-supplied distance/energy/action/time budgets, non-project-mutating, non-external and not approval-gated.

User speech, a critical interaction, host pause or capability revocation preempts idle before candidate evaluation. Exhausted budgets and unknown action kinds resolve to rest. Inputs are plain data records with accessor and unknown-field rejection. The result identifies an admitted candidate; it does not execute it, prove that an action occurred, or replace host policy. The host must still recheck permissions and conditions at execution time.

Regression coverage lives in `tests/hermit-idle-policy.test.mjs`. This is a reusable safety primitive, not yet wired to a production perception, locomotion, Physics, Gestures or host lifecycle adapter.


## Host-revalidated idle dispatch

`src/hermit-idle-controller.js` adds a narrow host adapter around the admission guard. A host supplies a fresh frame (clock, budgets, interruption flags and candidate); the controller evaluates it, reads a second fresh frame immediately before dispatch, and rejects a newly interrupted session or any changed candidate. Attempts are serialized within the controller instance. Dispatch is delegated to an injected host callback, and the controller reports acceptance only when that callback returns a matching candidate receipt.

This remains a boundary contract, not an authorization system or physical executor. The host callback must atomically recheck permissions, capability revocation, world revision and physical feasibility at the point of execution. The controller cannot make a non-atomic callback safe, authenticate the host, or prove physical completion. A host receipt means accepted by the host, not that an action was achieved; completion still requires a separately verified environment observation.

The controller validates the host frame and receipt as closed plain-data records before reading their fields; accessors, symbols, unknown properties and malformed receipts fail closed without invoking getters. Regression coverage lives in `tests/hermit-idle-controller.test.mjs`, including interruption between reads, candidate drift, hostile/accessor-backed frames and receipts, unconfirmed receipts and serialized attempts.


## Physical outcome verification boundary

`src/physical-environment.js` deliberately distinguishes an environment revision change from proof that a requested action achieved its intended effect. The adapter returns `verified: true` only when all of the following hold: the trusted execution provider reports `achieved`, the post-action observation belongs to the same environment and advances the revision, and an injected domain-owned `verifyOutcome` callback explicitly returns `true` for the exact request and before/after snapshots. Missing, negative or throwing verifiers downgrade the result to `unverified`. The adapter does not invent generic physics semantics; the Physics/environment owner must define what constitutes the requested effect. Regression tests cover revision-only changes and failed verification.


## Idle-to-physical dispatch composition

`src/hermit-idle-physical-dispatcher.js` provides an optional host dispatch callback for `createHermitIdleController`. The host supplies the candidate-to-request mapping; Hermit does not infer physical semantics from an idle candidate. The bridge reads a fresh environment observation, validates the host-created physical request against that environment identity and revision, and submits it through the physical-environment adapter. It returns an accepted idle receipt only when the adapter reports `achieved`, `verified: true`, the matching request ID, and a newer observation for the same environment. Unverified, rejected, interrupted, stale, malformed, or failed actions are not acknowledged as completed.

The bridge is a composition boundary, not a live Physics or Gestures integration. The host still owns authorization, capability revocation, human interruption, request mapping, and atomic execution policy. The injected physical adapter must use the actual domain owner's verifier; a test fixture or synthetic observation is not evidence of production-world integration.
