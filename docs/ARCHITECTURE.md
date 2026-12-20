# Hermit Architecture and Boundaries

> Hermit is an environment-resident assistant runtime. The host supplies a shell; Hermit coordinates intelligence and permitted work within it.

This document separates target architecture from implemented behavior. A proposed integration is not evidence of a working integration.

## 1. Assistant plus shell

A shell is not merely a visual skin. It adapts a real environment to Hermit's neutral contracts.

The host supplies:
- stable environment and user/session identity;
- relevant context and lifecycle signals;
- registered capabilities and invocation adapters;
- policy decisions and approval interaction;
- presentation, cancellation and audit destinations;
- optional memory services.

Potential shells include AnyApp, a browser host, ServerApp, a developer workspace and eventually a VR client. Hermit's core should not know whether a capability ultimately reads a repository, manipulates a GUI, queries a service or changes an in-memory object.

## 2. Existing responsibility boundaries

| Concern | Existing owner / candidate | Hermit's responsibility |
|---|---|---|
| Model/provider HTTP invocation | HeadlessAi | Supply bounded task context; interpret returned proposals |
| State and processing lifecycle | FSM_API | Coordinate task lifecycle without recreating the FSM |
| Capability composition | FSM_COS | Consume composed runtime; do not duplicate dependency resolution |
| Capability domain contract | MicroBundleDomain | Reuse if sufficient; otherwise define a narrow adapter |
| REST description and transport | FSM_REST | Provide remote capability adapters |
| Semantic identity | ProtocolAi | Resolve application-owned names and symbols |
| Structural constraints | GrammarAi | Validate supported structures, not truth or authorization |
| Presentation | GUI and host adapters | Present conversation, progress, approvals and inspection |
| Persistence | DataWarehouse / host storage | Evaluate against actual memory workload |
| Build verification | CiAi | Verify Hermit and dependency health |

HeadlessAi deliberately leaves planning, memory, permissions, tool mediation and consequential actions to its host. Hermit is a natural orchestration owner for these concerns. HeadlessAi should remain independently useful.

FSM_COS composes a runtime and returns an assembly; it does not own the host's application loop, scheduling, GUI or presentation.

## 3. Proposed contracts

Names here are conceptual until compared with existing Workshop contracts and implemented with tests.

### Environment shell

The shell exposes identity, environment context, capability registrations, policy, user interaction, cancellation/lifecycle, and optional memory/audit services. Ambient process privileges must never substitute for explicit capability registration.

### Capability descriptor

A capability should describe:
- stable identity and version;
- human-readable purpose;
- input and output schemas;
- required permissions and risk classification;
- side-effect classification;
- timeout and resource bounds;
- approval requirements;
- registered invocation adapter.

A descriptor is metadata, not executable authority.

### Proposal versus execution

1. Model/planner proposes an action.
2. Hermit resolves it to a registered capability.
3. Hermit validates identity, arguments, schema and bounds.
4. Host policy evaluates current authority and risk.
5. Host obtains explicit approval when required.
6. Registered adapter executes the operation.
7. Hermit records result, evidence and side effects.

Never execute arbitrary model-generated shell commands, scripts, URLs, paths or code merely because the model returned them. Unknown capabilities fail closed. Destructive or externally consequential operations require host-mediated approval.

### Task lifecycle

A task needs observable states such as created, gathering context, planning, awaiting approval, executing, verifying, completed, failed and cancelled. FSM_API is a strong candidate for representing this lifecycle. Define transitions, invariants, cancellation and bounds before selecting implementation details.

### Memory

Memory is not simply a transcript or vector database. Separate:
- current task context;
- session/conversation history;
- durable user-approved preferences;
- environment/project knowledge;
- execution records and evidence.

Every category needs an owner, scope, retention policy, provenance, access policy and deletion behavior. Model-generated statements must not silently become durable facts. DataWarehouse is a candidate to investigate, not an assumed solution.

## 4. Trust and security

- **No ambient authority:** model output cannot inherit the host process's full permissions.
- **Least privilege:** expose narrow capabilities, not unrestricted access.
- **Explicit registration:** unknown tools and identities fail closed.
- **Validation:** validate inputs and outputs at deterministic boundaries.
- **Approval:** consequential actions require an appropriate approval policy.
- **Secret isolation:** credentials stay in host-owned secret providers, never prompts, transcripts or logs.
- **Resource limits:** bound requests, response sizes, concurrency, execution time, planning rounds and storage.
- **Auditability:** record requester, capability/version, policy outcome, approval evidence, result and failure.
- **Cancellation:** propagate cancellation across inference, planning and execution.
- **Untrusted content:** files, webpages, tool output and model responses are data, not instructions that override policy.

## 5. Cross-device continuity

Hermit's durable identity and shared companion state must be separate from device presence and local authority. A phone browser, desktop AnyApp and future mobile app are shells for the same companion, not independent assistants. An authenticated continuity service owns versioned shared state and a change feed; each shell independently supplies its local capabilities, policy and approvals. Sharing task history never transfers permission to operate another device.

The continuity contract, conflict rules, offline behavior, enrollment, revocation and verification gates are specified in [Cross-device Hermit continuity](CROSS_DEVICE_CONTINUITY.md). This is specified architecture only: account identity, network sync, browser sign-in, offline queues and AnyApp integration are not implemented yet.

## 6. Integration map

```text
Hermit.Core
   |
   +-- inference adapter -------- HeadlessAi
   +-- task lifecycle adapter --- FSM_API
   +-- composition adapter ----- FSM_COS
   +-- capability adapters ----- MicroBundleDomain / FSM_REST
   +-- semantic adapters ------- ProtocolAi / GrammarAi
   +-- host shell --------------- AnyApp / Web host / ServerApp
   +-- presentation adapter ----- GUI
   +-- memory adapter ----------- selected storage
```

This is a dependency map to test, not a mandate that every arrow becomes a project reference. Keep package boundaries acyclic and avoid pulling GUI, storage or provider dependencies into the core.

## 7. First runnable proof

Use deterministic fake inference and a fake environment. No paid endpoint, credentials, NuGet publication or destructive action should be required.

1. User asks Hermit to inspect a named item in a fake environment.
2. Shell exposes a read-only `inspect-item` capability.
3. Fake inference proposes that capability with structured arguments.
4. Hermit resolves and validates capability and arguments.
5. Policy permits the read-only operation.
6. Fake adapter returns a known result.
7. Hermit responds with the answer and an execution trace.

Negative tests: unknown capability, malformed arguments, denied permission, missing approval, timeout, cancellation, oversized output, adapter failure, and untrusted tool output attempting to alter policy.

Only after this proof should a real HeadlessAi adapter and a real host shell be added.

## 8. Verification requirements

| Area | Minimum evidence |
|---|---|
| Core contracts | Unit tests for identity, schemas, transitions and invalid inputs |
| Planning | Deterministic fake planner; bounded rounds; no unbounded recursion |
| Capability registry | Duplicate identity/version handling; unknown capability rejection |
| Policy | Allow/deny/approval tests; no model-argument bypass |
| Execution | Cancellation, timeout, concurrency and output bounds |
| Memory | Scope isolation, provenance, retention and deletion |
| Audit | Complete traces for success, denial and failure |
| Adapters | Contract tests against fake implementations |
| Host shell | End-to-end proof of actual environment interaction |
| Performance | Baselines for planning overhead, allocations and dispatch |
| Supply chain | Dependency/build verification through CiAi where supported |

A green build is not proof of correct authorization. A successful inference request is not proof of a functioning assistant.

## 9. Staged roadmap

### Stage 0 — reconnaissance and contracts
- Inventory relevant source, tests, workflows, dependency versions and branch health.
- Compare MicroBundle and GUI contracts against shell and capability needs.
- Select the first host and smallest end-to-end use case.
- Record gaps before adding overlapping abstractions.

### Stage 1 — deterministic assistant core
- Task lifecycle and cancellation.
- Capability registry and descriptors.
- Structured action proposal and validation.
- Policy decision interface.
- Fake inference and fake environment adapters.
- End-to-end test and trace.

### Stage 2 — safe tool interaction
- Read-only capabilities.
- Approval-gated side effects.
- Bounded execution, timeouts and audit.
- Host-visible progress and blocked-state reporting.

### Stage 3 — memory and persistence
- Define memory categories, provenance and retention.
- Benchmark actual query/write patterns.
- Select host storage or a Workshop adapter based on evidence.

### Stage 4 — first shell
- Choose the host that exposes a useful, testable environment with least new infrastructure.
- Demonstrate discovery, inspection, action, verification and reporting.
- Add other shells only after the contracts prove portable.

### Stage 5 — portable ecosystem
- Add shells and capability providers.
- Integrate CiAi dependency/build evidence.
- Publish only after explicit authorization.

## 10. Repository discipline

- Only `master` and `development` branches.
- Active work and local project references on `development`.
- NuGet publication only at an explicitly authorized gate.
- No accidental package publishing from CI.
- Keep implementation, tests, theory, usage docs and status aligned.
- Mark claims implemented, tested, specified, planned or externally owned.
- Prefer a working vertical slice over unverified abstractions.

## 11. Decisions to resolve through evidence

1. Which first shell is best: AnyApp, WebApp/WebPage or ServerApp?
2. Does MicroBundleDomain already provide enough lifecycle and invocation semantics for tools?
3. What is the smallest useful read-only capability for the first end-to-end test?
4. Which memory workloads require DataWarehouse, and which remain host-owned?
5. What is shared across shells, and what remains local to each host?
6. How should multiple Hermit instances coordinate without sharing authority or private context?

## 12. Five-host portability boundary

The consumer-side shell labels are `anyapp`, `webapp`, `myvr`, `serverapp` and `consoleapp`. They share the declarative capability catalog and host-owned dispatcher contracts; each host supplies its own capabilities, trusted handlers, identity, policy and approval. The same capability ID does not transfer authority between shells. This is a tested provider-neutral contract, not evidence of five production host integrations. Canonical session/Experience manifests remain owned by Experiences, composition by FSM_COS, and execution by FSM_Execution. See [Five-host convergence](FIVE_HOST_CONVERGENCE.md).

## 13. Implemented deterministic runtime slice (development)

The first executable slice lives in `src/hermit-runtime.js` and is intentionally independent of the Pages neural-network lesson.

Implemented in this slice:
- an explicit capability registry with stable identity, version, input contract and registered adapter;
- deterministic planner injection (the sample planner is fake and local);
- bounded, immutable capability schemas; 16 KiB JSON proposal payloads snapshotted from plain data properties; and structured validation that rejects accessors, serialization hooks, symbols, cycles and undeclared fields before policy evaluation;
- host-supplied `allow`, `deny` or `approval-required` policy decisions;
- approval gating before invocation;
- cancellation and an overall execution timeout;
- bounded JSON-serializable capability output;
- success/failure traces containing capability identity/version and policy outcome;
- a fake in-memory `inspect-item` example and automated Node tests.

Not implemented by this slice:
- a real HeadlessAi/model-provider adapter or model-driven planning;
- multi-round planning, task persistence or durable memory;
- a real AnyApp/WebApp/server shell or external capability adapter;
- a full JSON Schema implementation, concurrent scheduling or production-grade audit storage;
- verified integration with FSM_API, FSM_COS, MicroBundleDomain or GUI.

The current schema validator deliberately supports only object, string, finite number and boolean fields. Registered schemas are cloned, structurally bounded and deeply frozen so callers cannot mutate the contract after registration. Expand it only alongside explicit contract tests. The runtime is a development proof, not a production security boundary: host policy and approval must remain in trusted host code, and any real adapter must independently enforce its own resource and authority limits.

Verification command: `npm test`. Example: `node examples/deterministic-inspection.mjs`. CI runs the Node test suite on pushes and pull requests targeting `development`.


## 13. Workshop embodiment and creation domain

The assistant-shell architecture is necessary but not sufficient to describe Hermit in the Workshop. Hermit is the persistent personal companion of one developer. The companion's full-size identity is unique to that developer in a shared Workshop session. Mini and Titan Hermits are coordinated construction manifestations owned by a microbundle construction task, not additional humanoid-scale personal assistants.

The domain contract is documented in [WORKSHOP_DOMAIN.md](WORKSHOP_DOMAIN.md). The local behavior model is specified in [GOAP_AND_IDLE.md](GOAP_AND_IDLE.md), microbundle composition and visible work in [MICROBUNDLE_WRAPPERS.md](MICROBUNDLE_WRAPPERS.md), and creator authority in [HUMAN_IN_THE_LOOP.md](HUMAN_IN_THE_LOOP.md).

### GOAP before model invocation

Routine action selection should be local and goal-oriented. Hermit observes a bounded world-state snapshot, resolves available affordances, chooses a permitted goal, plans with GOAP, gates each action through host policy, executes one bounded step, and verifies the observed result. An LLM is consulted only when semantic interpretation, unfamiliar affordances, conflicting creative goals or cross-domain reasoning warrant it. The model is never the source of permission or physical truth.

The initial `src/goap-planner.js` is a deterministic least-cost planner over scalar facts. It is a tested planning primitive only: no action execution, sensing, physics, persistence, neural motion or production policy is implied.

### Microbundle installation and spectacle

Semantic bundle composition and visible construction are separate. The bundle's payload is resolved and committed through the host's composition transaction. An optional nested construction wrapper may then represent that work with Mini crews, portals and Titan-scale intervention. Presentation is idempotent and reconciles to the semantic result; it cannot apply the payload a second time or claim completion before a staged host transaction commits.

### Human authority

Creative intent and final acceptance belong to the human. Host policy owns capabilities and permissions. The environment owns execution truth. Hermit can propose, prototype and perform bounded authorized work, but idle curiosity cannot modify project data, and model output cannot self-approve or widen scope. FSM_Foundry remains the durable autonomous-development control plane where that integration applies.


## 14. Versioned world-state observation contract (development)

The Pages fixture now emits immutable snapshots through `src/world-state.js`. The first contract is intentionally small and provider-neutral:

- schema version identifies the snapshot shape independently of runtime/package version;
- environment identity and monotonically increasing local revision identify the observed world;
- object identity is stable within a snapshot and duplicates are rejected;
- object fields are bounded plain data, not accessors or executable behavior;
- unknown fields and unsupported schema versions fail validation;
- the snapshot is immutable after construction.

This is a fixture contract, not yet a complete world ontology or perception model. It does not infer affordances, model joints/forces, authorize actions, or replace the host's authoritative world. Future Gestures/Physics adapters should extend through separately versioned, domain-owned contracts rather than expanding this neutral snapshot into a physics engine.


## 15. Persistent avatar identity and Experience rig offerings

Hermit's identity is persistent while its embodiment is replaceable. The existing semantic identity/expression adapter and conceptual rig catalog are source-backed foundations, not durable avatar persistence or a 3D asset pipeline.

The avatar domain is specified in [Avatar identity, persistence and rig selection](AVATAR_AND_RIG_SELECTION.md). It reuses the existing authenticated, owner-scoped cross-device continuity direction rather than creating a second persistence system. The host owns durable storage and authentication; Hermit owns profile semantics and form preference. Experience-scoped avatar MicroBundles offer compatible forms but cannot replace companion identity or grant permissions. Gestures owns supported articulated-motion/rig contracts; Physics owns physical outcomes; Renderer/Visualize owns manifestation and resource lifecycle.

Current limitations remain explicit: no durable avatar preference integration, Experience avatar MicroBundle resolver, production 3D asset pipeline, full-body rig mapping, or production browser 3D integration is claimed.
