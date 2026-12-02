<p align="center"><a href="https://github.com/TrentBest"><img src="https://raw.githubusercontent.com/TrentBest/TheSingularityWorkshop.Visualize/development/docs/assets/moniker.svg" alt="The Singularity Workshop animated moniker" width="720" /></a></p>

# Host capability dispatch

The capability catalog describes what a shell can present. The dispatcher is the next, deliberately narrow boundary between that declaration and trusted host code.

## Contract

`src/capability-dispatcher.js` exports `createCapabilityDispatcher({ catalog, shell, handlers, authorize, requestApproval })`.

- The catalog is validated and snapshotted when the dispatcher is created.
- The shell is fixed for the dispatcher's lifetime; capabilities from other shells are unsupported.
- `handlers` is a host-owned plain object of functions. Catalog data never supplies executable code.
- Every invocation validates its input and calls the required host `authorize` callback before any handler can run.
- A denied, malformed, or throwing policy decision fails closed.
- Approval is required if either the catalog declares it or host policy independently requires it. Catalog metadata can increase friction but cannot weaken host policy.
- The approval callback must resolve to the literal boolean `true`; truthy objects or strings are not approval.
- After a human approval wait, host authorization is checked again immediately before handler dispatch. A revoked grant or changed policy therefore stops the action.
- Only after authorization and any required approval does the dispatcher invoke the host-owned handler.
- Inputs are detached, frozen snapshots. Caller-supplied context and permission objects are not accepted as authority inputs.
- Handler results are detached, recursively frozen JSON-data snapshots with structural and 16 KiB serialized-size limits; accessors, symbols, cycles, non-finite numbers, unsupported objects, and oversized results fail closed.

The invocation result uses bounded statuses: `unsupported`, `invalid-input`, `unavailable`, `denied`, `approval-required`, `approval-denied`, `completed`, or `failed`. Host policy and handler exceptions are not copied into user-facing error messages.

## Timeout and cancellation are cooperative

The runtime passes an `AbortSignal` to planners and capability adapters and stops waiting when the task is cancelled or its time budget expires. JavaScript cannot forcibly terminate an adapter promise. An adapter that ignores its signal may continue performing work or applying side effects after the runtime has returned a timeout/cancellation result.

When cancellation or timeout occurs after capability invocation began, the runtime now emits an `execution-interrupted` trace event and returns `error.adapterMayStillBeRunning: true`. This is a warning about uncertainty, not proof that the adapter is still active or that a side effect occurred. Callers must not interpret timeout as rollback or safe-to-retry.

For checkpointed `executeLoop` actions, the `execution-started` checkpoint retains the pending action. Recovery is classified as `reconcile-required`; the host must inspect the authoritative environment and resolve the outcome before resuming. It must not blindly replay an interrupted action. Non-checkpointed hosts need their own containment, idempotency, and reconciliation strategy before enabling consequential adapters.

## What this does not do

This is a provider-neutral dispatch primitive, not a complete security system. The host callbacks must authenticate the active principal, resolve current environment context from trusted host state, enforce grants and policy, present meaningful approval details, and verify consequential outcomes. An approval callback must be tied to the exact capability and validated input it receives; it must not approve a different or subsequently modified action. The post-approval policy recheck closes the authorization-revocation window, but the host handler must still revalidate rapidly changing domain invariants. The host handler must still enforce domain invariants and verify the actual environment.

The dispatcher does not connect the browser voice demo or Pages playground to live execution. It is covered by focused unit tests, while production host integration, authenticated identity, durable audit, and post-action environment verification remain separate work.

## Tests

Run `npm test`. `tests/capability-dispatcher.test.mjs` covers authorization ordering, policy denial and malformed decisions, catalog-versus-policy approval requirements, strict approval results, invalid input, missing adapters, handler failures, and trusted handler registry validation. `tests/hermit-runtime.test.mjs` verifies that a timeout is reported without implying that a non-cooperative adapter was forcibly stopped.
 
<p align="center"><img src="https://raw.githubusercontent.com/TrentBest/FSM_API/master/Documentation/Branding/TheSingularityWorkshop.png" alt="The Singularity Workshop avatar" width="200" /></p>
