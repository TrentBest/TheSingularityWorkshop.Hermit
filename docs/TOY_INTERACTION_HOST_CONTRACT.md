# Hermit toy interaction host contract

The Workshop toy shelf is an intent surface, not a pretend physics simulation.

## Request

Selecting a placed toy emits `hermit:toy-interaction-requested` with a validated
`hermit.toy-interaction-request.v1` payload. Each request includes a host-issued
session ID, a strictly increasing per-session sequence, a request ID derived
from that pair, the active rig, catalogued toy, and current scene revision.
Every physical toy interaction requires both `physics` and `gestures`.

The pure contract and host adapter live in `src/hermit-toy-interaction.js`.
The adapter rejects malformed, replayed, or out-of-order requests; mismatched
rigs; stale scene revisions; missing capabilities; and host-policy denials.
It re-resolves the rig, capabilities, and scene revision after authorization
and immediately before dispatch. A matching host receipt means only
`accepted-by-host`, never physical completion.

## Authority and completion

A browser event is not an authorization boundary. A production host must
authenticate the caller, issue the session ID, re-check the active rig and toy
allowlist, enforce permissions and safety policy, and execute through its own
Physics/Gestures providers. The host adapter requires an explicit authorization
callback and rechecks mutable state after that callback. The host must still
bind authorization to the exact request and principal; the callback's
`allowed: true` is an input from trusted host code, not a browser assertion.

The browser must not treat a submitted or accepted request as proof that
movement occurred. A future completion observation must be separately
versioned, host-authenticated by the transport/host boundary (not merely a
forgeable `source: "host"` field), correlated to the request, and validated
against authoritative post-action state before the UI may narrate completion.

## Current implementation boundary

The page emits the request and remains in a pending state. Repository inspection
found capability catalogs, a generic host capability dispatcher, semantic rig
expression requests, scene observations, and an isolated Gestures reach
conformance harness. It did not find a live JavaScript-to-Physics/Gestures host
bridge or a toy-interaction provider. Therefore this adapter is a stricter,
testable host seam, not a connected simulation. No physical movement is
claimed.


## Generic capability-dispatch integration

Hosts can use `createToyInteractionCapabilityProvider` to route toy requests
through `createCapabilityDispatcher`. The host must advertise the selected
capability (default ID `toy.interact`) in its own validated catalog, with a
closed input schema for `requestId`, `sessionId`, `sequence`, `rigId`,
`toyId`, and `sceneRevision`. The host supplies its own authorization
callback, optional approval callback, and trusted interaction handler.

Caller-supplied authorization data is deliberately ignored; the dispatcher
obtains fresh host policy decisions. Consequential catalog entries pass through
the dispatcher's approval requirement and post-approval authorization recheck.
The handler result is not accepted unless it contains `accepted: true` and
the exact matching request ID. Denials, failures, and mismatched receipts fail
closed.

This is a reusable integration seam, not a production provider: the repository
still has no concrete handler connected to a running Physics/Gestures world.
The catalog declaration alone grants no authority or capability.


## Host-authenticated completion observations

`createToyInteractionCompletionTracker` provides the next boundary after
submission. The trusted host calls `trackAccepted(request)` only after its
submission adapter has accepted that exact request. Later observations must
use `hermit.toy-interaction-completion.v1`, correlate every request identity
field, identify the requested and observed scene revisions, and report a
bounded outcome. A completed outcome must advance the scene revision.

The tracker requires a host transport verifier callback and accepts only its
literal boolean `true`; a browser-controlled `source: "host"` field is neither
required nor trusted. Observations are one-shot per request and must advance
the tracker's observed revision. This verifies provenance and correlation at
the seam; the host verifier and Physics/Gestures implementation remain
responsible for proving that the observed world state actually reflects the
requested physical interaction.
