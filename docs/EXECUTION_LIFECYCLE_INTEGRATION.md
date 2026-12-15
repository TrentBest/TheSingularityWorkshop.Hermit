# FSM_Execution lifecycle integration for Hermit creator workflows

**Status — 2026-12-15:** contract selection is complete; implementation is not integrated. Hermit #13, AnyApp's creative-host bridge, and FSM_Execution #62 define the current boundaries. This document records the first source-backed composition decision so the implementation does not create a competing workflow or publication model.

## Ownership

| Concern | Owner |
|---|---|
| Creative objective, model-stage orchestration, proposal validation, narration, content-production events, immutable drafts/revisions and provenance aggregation | Hermit |
| Authenticated local session, browser/desktop bridge, configured provider profile, request-time secret lookup, request budgets and trusted host composition | AnyApp |
| One bounded provider invocation and provider protocol adapters | HeadlessAi |
| Workflow admission, registered handler allowlist, run lifecycle, cancellation, audit and truthful step outcomes | FSM_Execution |
| Canonical story/scene/beat identity and continuity | StoryBuilder |
| Creator identity projection, review/rights assertions, explicit publication authorization, publication contract and read-back | Trusted host + human creator; CreatorNetwork owns `creator-network.channel/1` |
| Media creation/capture/rendering and artifact semantics | The registered authoring tool's owning repository |

Execution must not own provider credentials, StoryBuilder canon, creator rights, media authoring, or publication authority. Hermit must not treat a model proposal or successful workflow run as approval to publish.

## Existing contracts selected

### Hermit

- `createHermitCreatorWorkflow` composes the bounded creative session and immutable creator-draft packaging. It accepts a host-supplied `generateText` adapter, optional research/environment adapters, cancellation, and stage callbacks.
- `createHermitCreatorJournalFromWorkflow` creates an immutable in-memory journal projection using host-supplied IDs and time. It does not persist.
- `createHermitContentProductionPlan/Event/Journal` records the evidence ledger. The production-to-draft adapter revalidates the journal and creates an unpublished text draft.
- The host-neutral creator-journal repository port provides compare-and-swap semantics, but there is no production durable, authenticated owner-scoped storage adapter.

### FSM_Execution

The existing `IWorkflowExecutionCoordinator` is the appropriate first run-lifecycle contract:

1. `Submit(WorkflowDefinition, WorkflowExecutionContext)` accepts a run without executing it.
2. `StartAsync(runId, timeout)` starts the accepted run once.
3. `GetSnapshot(runId)` returns an immutable snapshot with FSM_API-backed status.
4. `Cancel(runId)` requests cooperative cancellation.

Version 1 `WorkflowDefinition` is data-only and sequential. Each `WorkflowStep` names a handler key. `WorkflowHandlerRegistry` is the host-owned allowlist; the definition cannot register or grant a capability. `WorkflowExecutionContext` carries JSON data only, with 128 entries, 64 KiB per value, 1 MiB aggregate serialized data, and depth 32 limits.

The coordinator currently retains run snapshots and lifecycle handles in process memory. It does not recover workflow runs after process loss. Its `WorkTaskCoordinator` is not the primary creative-run abstraction: that contract is GitHub-repository/issue/base-SHA/repair-attempt specific.

### AnyApp

AnyApp owns the authenticated `POST /creative/generate` route and configured HeadlessAi invocation. It must remain the trusted bridge between a Hermit browser session and the local provider host. The route and Hermit's loopback adapter have deterministic wire-contract tests, but secure endpoint/token handoff into the Hermit session and a real provider invocation have not been demonstrated.

## First composition shape

The first proof should use one host-registered Execution handler for the bounded Hermit creative session, rather than pretending that Execution can directly call browser JavaScript or splitting Hermit's internal model stages into separate .NET handlers without a real bridge.

- The host submits a version-1 sequential workflow with a single stable handler key, for example `hermit.creative-session`.
- The host handler delegates to the actual Hermit creative-workflow implementation through an explicit, authenticated host/browser bridge. A deterministic test invoker may stand in for the provider during the first lifecycle proof; the test must label it as a fixture.
- The Execution cancellation token must be propagated through the host bridge to Hermit's `AbortSignal` and onward to AnyApp's request cancellation. Cancellation remains cooperative.
- Hermit retains its own ordered per-stage trace and provider provenance. Execution records the enclosing run/step lifecycle. Do not claim that a single Execution step exposes each internal Hermit stage as a separate Execution step.
- The handler returns only after the bounded session and draft have completed, or fails/cancels truthfully. It must not convert a failed provider call, unavailable capability, or cancelled stage into success.
- Pass opaque, host-owned artifact references and bounded metadata through Execution context. Do not assume the entire draft or production journal fits a 64 KiB context value, and do not treat context data as permission to access a provider, filesystem, or publisher.
- Keep the immutable Hermit draft/journal as the creative artifact. Do not create a second Execution-owned creator-draft or publisher DTO.

This shape is a design decision, not an implemented bridge. Before adding the handler, the AnyApp host must expose a concrete bridge seam that can invoke the browser-session workflow and return its result without exposing the launch token to Pages assets, URLs, browser storage, or model input. If the existing desktop/browser architecture cannot support that safely, stop and document the actual boundary rather than inventing a transport.

## Publication remains a separate gate

The creative-production run ends with an unpublished draft and evidence. Review, source-by-source rights assertion, creator identity projection, and explicit host authorization remain separate decisions. Only after those gates may the host invoke Hermit's existing local CreatorNetwork adapter. The adapter's current proof is private, loopback-only, and unauthenticated; it is not public or production distribution. A successful Execution run must never auto-publish.

For a future live-provider vertical proof, retain distinct evidence for:
- provider request intent versus actual provider invocation and host-observed provenance;
- actual authoring-tool invocation versus returned artifact and validation;
- draft creation and immutable revision identity;
- creator review of that exact revision;
- rights assertion for that exact revision and every attached source;
- host authorization of that exact publication;
- CreatorNetwork publication creation and independent read-back of manifest and exact bytes.

## Verification sequence

1. Add a deterministic AnyApp host adapter/test seam that invokes the actual Hermit workflow through the trusted desktop/browser bridge; prove Execution submit, start, snapshot observation, cancellation propagation, and terminal outcomes.
2. Keep the coordinator's in-memory limitation explicit; do not call it durable or restart-recoverable.
3. Separately connect the existing creator-journal repository port to an authenticated, durable AnyApp-owned store with owner scoping, transactional writes, retention and deletion policy.
4. Complete secure per-launch endpoint/token handoff, configure a creator-selected local provider profile and request-time secret, then record one creator-requested live provider invocation.
5. Re-run exact-revision review, rights assertion, explicit host authorization, private CreatorNetwork publication and independent byte/digest read-back using the live-provider-backed revision.
6. Add an owner-approved media-authoring capability and preserve its exact artifact/tool/version/digest evidence before describing the result as a produced podcast or video. Text scripts are not recordings or rendered video.

## Source references

- [Hermit creator workflow](../src/hermit-creator-workflow.js)
- [Hermit creative session and per-stage trace](../src/hermit-creative-session.js)
- [Hermit content-production journal](../src/hermit-content-production.js)
- [Hermit creator-journal repository port](../src/hermit-creator-journal-repository.js)
- [Hermit creator workflow boundary](CREATOR_WORKFLOW.md)
- [AnyApp creative-model host contract](https://github.com/TrentBest/AnyApp/blob/development/docs/HERMIT_CREATIVE_MODEL_HOST.md)
- [Execution coordinator interface](https://github.com/TrentBest/TheSingularityWorkshop.FSM_Execution/blob/development/src/Execution.Workflow/IWorkflowExecutionCoordinator.cs)
- [Execution workflow semantics](https://github.com/TrentBest/TheSingularityWorkshop.FSM_Execution/blob/development/docs/WORKFLOW_SEMANTICS.md)
- [FSM_Execution integration issue #62](https://github.com/TrentBest/TheSingularityWorkshop.FSM_Execution/issues/62)
