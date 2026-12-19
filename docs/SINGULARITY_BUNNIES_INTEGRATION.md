# Singularity Bunnies integration

**Status: consumer-side read-only observation validator and adapter implemented on `development`; no live Bunnies host, simulation bridge, Hermit actor, or visitor-command path is connected.**

## Purpose

Make Hermit an embodied, entertaining, useful participant in the Singularity Bunnies living-field-station experience. Hermit should observe the actual population, form bounded intentions, request permitted interactions, interpret authoritative outcomes, and help visitors discover emergent stories in the habitat.

This is a cross-repository integration, not a transfer of simulation ownership.

## Ownership

- **SingularityBunnies** owns authoritative rabbit identity/state, needs, behavior, ecology, deterministic time, lifecycle, population accounting, and simulation telemetry.
- **Hermit** owns task interpretation, bounded planning, capability selection, visitor-facing dialogue/narration, observation interpretation, proposal provenance, and creative drafts.
- **The trusted Bunnies host** owns runtime composition, visitor/session identity, input acquisition, authorization, action budgets, persistence, execution, cancellation, and evidence collection.
- **StoryBuilder** owns canonical exhibit narrative, visitor journey, scene/beat identities, continuity, and authored world lore.
- **Renderer / Visualize** own observer-relative representation and presentation. They do not own rabbit truth or Hermit's plans.
- **Physics / Gestures** own physical outcomes and motion procedures when their real supported integration is present. A requested pose or animation is not proof of achieved physical state.
- **CreatorNetwork** owns creator publication contracts. Hermit content remains a private, reviewable draft until the creator explicitly authorizes publication.

## Implemented consumer-side observation contract

Hermit now exports `createSingularityBunniesObservation` and `createSingularityBunniesObservationAdapter` from `src/singularity-bunnies-observation.js`.

The v1 host projection pins:
- exact Bunnies source commit, host, visitor session, scenario, world-frame identity, capture timestamp, and strictly increasing observation revision;
- population tick/count/capacity, births, age/energy deaths, age/energy aggregates, resting count, and completed wandering/resting rabbit-ticks;
- an explicitly labelled `selected` rabbit subset or `complete` sample, bounded to 128 rabbit snapshots;
- stable positive rabbit IDs, age, finite 2D coordinates, non-negative energy, and the currently implemented `Wandering` / `Resting` behavior values.

The validator rejects unknown properties, accessor-backed records/array entries, sparse arrays, duplicate IDs, malformed source commits, inconsistent population statistics, unsupported behavior values, non-finite coordinates, oversized samples, and mismatched complete-sample counts. It returns a deeply frozen projection. The adapter wraps a host-owned `readObservation` callback, checks visitor-session identity, cancellation, and strictly increasing revisions, rejects concurrent reads for the same session, reserves capacity before awaiting first observations, and caps tracked plus in-flight first sessions at 1,024. It fails closed when capacity is reached; the trusted host must call `releaseSession(sessionId)` when a session ends before a new session can be admitted. The host must issue a fresh, never-reused session ID for every visitor session; releasing an ID ends that adapter-local revision history. This process-local revision cache is not durable replay protection, and hosts must not rely on it across restarts or multiple processes.

This is a consumer contract and deterministic validation boundary only. It does not implement transport, authentication, visitor identity, durable replay protection, native .NET hosting, observation filtering, capability authorization, simulation mutation, or a live Bunnies provider. The host must construct this projection from actual native `RabbitPopulation.CaptureSnapshot()` and `CaptureStatistics()` results and must not label the current Pages JavaScript port as native-core evidence.

Tests: `tests/singularity-bunnies-observation.test.mjs` (included in `npm test`).

## Interaction model

The integration should be a closed, auditable loop:

1. The host captures a bounded, revisioned observation from the authoritative Bunnies simulation.
2. Hermit receives only the observation fields and audience-visible context authorized for its session.
3. Hermit proposes a task or action using a registered, versioned capability.
4. The host validates the proposal against current world revision, actor/target identity, visitor permissions, simulation policy, and resource budgets.
5. The host either denies it, requests visitor confirmation, or invokes the Bunnies-owned handler.
6. Bunnies performs the authoritative state transition and returns a correlated result plus a newer observation/revision.
7. Hermit describes the observed outcome; it must not narrate a requested or imagined outcome as though it happened.

A valid Hermit proposal is never authorization. A StoryBuilder beat is never execution evidence. A renderer proxy is never an authoritative rabbit.

## Capability families to explore

These are candidate capabilities, not a claim that Bunnies currently exposes them.

### Read-only observation

- Inspect population telemetry and scenario configuration.
- Inspect one rabbit by stable ID, subject to audience/privacy policy.
- Follow a rabbit over time using bounded observation windows.
- Ask for a local census or behavior summary.
- Compare a rabbit's observed behavior across two actual observation revisions.

Observation payloads should be size-bounded, revisioned, and filtered by the host. Avoid sending the entire population to Hermit on every tick. Prefer event/interest-based summaries and explicit detail requests.

### Bounded, reversible interaction

Explore only actions that Bunnies explicitly implements and the host exposes, such as a benign attention cue or habitat enrichment. The host must define allowed targets, effect bounds, cooldowns, rate limits, cancellation, and whether visitor confirmation is required.

Do not invent actions such as feeding, petting, moving, breeding, teleporting, injuring, frightening, or changing rabbit needs until the Bunnies domain has defined and tested those semantics. No visitor or model gets direct write access to simulation arrays or state.

### Creative interpretation

Hermit can turn observed, provenance-linked events into:
- a narrated field discovery;
- a short visitor challenge or optional quest;
- an NPC/rabbit field note that distinguishes observed facts from fictional characterization;
- a campaign seed or story draft;
- a private CreatorNetwork-ready episode draft after review.

StoryBuilder supplies canonical narrative identities and continuity when a proposal becomes part of authored exhibit canon. Hermit may generate non-canonical commentary and drafts, but must label them accordingly.

## Visitor influence and safety

Visitors should influence Hermit's *intent*, not directly control simulation internals.

The host should expose a small, explicit menu of permitted goals or interaction requests. Examples for exploration include "introduce yourself", "observe a rabbit", "find an interesting behavior", or "suggest a habitat enrichment"—only when the corresponding capability exists.

Required controls:
- anonymous visitor sessions are isolated and short-lived unless the host explicitly supports durable identity;
- per-session action, inference, observation, and narration budgets;
- strict capability allowlists and typed input validation;
- explicit confirmation for consequential or externally visible actions;
- rate limits and cooldowns to prevent crowd-driven harassment;
- no unbounded repeated stimulation, forced pursuit, or deliberate distress;
- host-side cancellation and emergency disable;
- replay/idempotency protection and revision checks;
- no secrets, private visitor data, or unnecessary personal data in prompts, logs, or creator drafts;
- every proposal, decision, execution, and observed result correlated in an auditable trace.

A visitor request that cannot be safely represented by an available capability should be declined or translated into a harmless observation/storytelling alternative.

## Runtime and transport decision

Hermit's current deterministic core is JavaScript. Bunnies' authoritative core is .NET 10. The existing Bunnies Pages exhibit is a separate JavaScript port and is not a trustworthy substitute for the native core.

Do not claim direct in-process integration or authoritative live behavior until a real host boundary is selected and tested. Candidate transports include a host-owned .NET service/bridge or a .NET 10 WebAssembly host, but the choice must follow the actual deployment and lifecycle requirements. The bridge must preserve stable IDs, source revision, observation revision, correlation, cancellation, and bounded payloads.

Do not add a parallel browser simulation to Hermit. Do not add a second rabbit behavior system. Do not make Renderer or Visualize the owner of the integration protocol.

## Delivery sequence

1. **Contract discovery:** inspect Bunnies' native snapshot, telemetry, scenario, and future behavior contracts; identify a real host and transport.
2. **Read-only proof:** stream one bounded population summary and one selected rabbit observation into Hermit; prove revision and stable-ID handling.
3. **Hermit presence:** place Hermit's embodied proxy in the same world coordinate frame, with host-reported presence and attention; no fabricated perception.
4. **Narrated observation:** have Hermit describe a real observed event with its source revision and a clear distinction between fact and interpretation.
5. **Visitor intent:** expose a small set of typed visitor goals; verify isolation, budgets, denial, cancellation, and replay behavior.
6. **One harmless interaction:** only after Bunnies implements an appropriate domain capability, let Hermit propose it and the host authorize/execute it.
7. **Quest and content:** connect actual observed events to optional quests and private creator drafts; consume StoryBuilder canon rather than minting competing scene identities.
8. **Scale and fidelity:** test concurrent visitors and large populations without letting Hermit's observation or narration workload perturb authoritative simulation cadence.

## Acceptance evidence

- The native Bunnies core remains the sole source of rabbit truth.
- Hermit can explain an observed rabbit/population fact tied to an exact observation revision.
- Stable rabbit identity survives observation and presentation changes.
- Stale, malformed, duplicate, oversized, unauthorized, and cancelled requests fail safely.
- Visitor sessions cannot see or mutate one another's private state.
- No action executes without a host-registered capability and current host authorization.
- Every claimed interaction result is backed by a newer authoritative Bunnies observation.
- Simulation throughput and rendering throughput are measured separately.
- StoryBuilder owns canonical scene/beat content; Hermit consumes exact authored identities.
- Documentation distinguishes implemented, tested, proposed, and unavailable capabilities.

## Current blockers

- Bunnies' core currently implements energy/rest behavior, basic interval reproduction, mortality, fixed-tick movement, snapshots, and aggregate telemetry; richer ecology and player-awareness behavior remain roadmap work.
- Bunnies' browser exhibit is a separate JavaScript implementation, not the native core.
- Bunnies issue #2 reports shared directional drift and missing visitor movement/look.
- Bunnies issue #3 tracks observer-reactive behavior, food ecology, and articulated fidelity.
- Hermit's environment action and physical adapter contracts are proposals; no live Bunnies provider is registered.
- StoryBuilder's Hermit first-contact scene plan remains outstanding. A Bunnies encounter needs its own authored narrative handoff rather than an invented canonical scene.

