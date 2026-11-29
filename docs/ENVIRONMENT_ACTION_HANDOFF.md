# Environment action handoff

**Status:** implemented request contract; no live Gestures/Physics provider is connected by the browser demo.

## Why this boundary exists

A visitor-selected environment constrains the available body forms and supplies stable object identities. Each authored demonstration step now also names an action identity and the environment object it intends to affect. Hermit can turn that step into a versioned `hermit.environment-action-request.v1` proposal.

For example, the woodland fox's obstacle step proposes:

- actor form: `fox`
- action: `clear-obstacle`
- target: `sleeping-dog`
- gesture intent: `jump-clearance`
- required host capabilities: `gestures` and `physics`

The request is correlated to a host-issued session, monotonic sequence, and expected scene revision. Its validator checks the request against the environment catalog, including the permitted rig, action, target, and gesture intent.

## Authority and execution

This is a proposal contract, not an execution provider. It does not call the Gestures evaluator, move a body, detect contact, or authorize an action. The browser's existing demonstration remains an authored preview.

A future trusted host should:

1. Resolve the selected environment and actor against authoritative host state.
2. Check the request's scene revision and session sequence.
3. Obtain explicit host authorization and any required human approval.
4. Resolve the gesture intent to a versioned procedure actually provided by Gestures. Do not assume that an intent label in Hermit's catalog is already a registered Gesture definition.
5. Map the evaluated local pose through a declared rig/anchor adapter. Gestures pose progress is not achieved world motion.
6. Submit the supported motion mode to Physics, which owns achieved body state and physical outcomes.
7. Return a correlated, authenticated observation with a strictly advancing scene revision. Only that observation can establish success.

The first physical acceptance target should be the fox's sleeping-dog clearance. It should report the fox body identity, dog body identity, declared geometry and units, evaluated motion inputs, collision/contact observations, and achieved clearance. The current Physics CPU world-step slice has bounded limitations; the host must choose a supported shape/solver path and report unsupported cases rather than silently treating a preview as success.

## Current evidence and limits

- Environment steps declare stable `actionId` and `targetId` values.
- Hermit can create and validate a typed action proposal tied to a selected allowed rig and scene revision.
- Tests cover catalog consistency, rig constraints, request correlation, and tampering.
- No browser-to-.NET bridge, production quadruped rig mapping, fox Gesture definition, dog/fox collision fixture, or authenticated physical completion provider is claimed here.

---
