# Hermit toy interaction host contract

The Workshop toy shelf is now an intent surface, not a pretend physics simulation.

## Request

Selecting a placed toy emits `hermit:toy-interaction-requested` with a validated
`hermit.toy-interaction-request.v1` payload. The request binds the active rig,
catalogued toy, and current local scene revision. Every physical toy interaction
requires both `physics` and `gestures` capabilities.

The pure contract and optional host adapter live in
`src/hermit-toy-interaction.js`. The adapter fails closed when the active rig
does not match, a required capability is missing, or the host provider fails.
It reports `accepted-by-host` only when the host returns a matching request ID
and explicit acceptance receipt.

## Authority and completion

A browser event is not an authorization boundary. A production host must
authenticate the caller, re-check the active rig and toy allowlist, enforce
permissions and safety policy, and execute through its own Physics/Gestures
providers. The browser must not treat a submitted or accepted request as proof
that movement occurred. A future completion observation must be separately
versioned, host-authenticated, and correlated to the request before the UI may
narrate a completed action.

## Current implementation boundary

The page emits the request and remains in a pending state. No Physics provider,
Gestures provider, authenticated host bridge, or completion receipt is currently
connected to the Pages demo. Therefore no physical movement is claimed. This is
the explicit integration contract for connecting those systems without
fabricating success.
