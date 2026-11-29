# Singularity Laboratories integration

**Status:** Hermit's host-neutral discovery/proposal contract and validation tests are implemented. A trusted Laboratory host adapter and the owner-side presentation integration are still pending. This document does not claim that the static Hermit Pages experience is connected to a live Laboratory service.

## The relationship

Hermit is a companion that can visit and assist inside Singularity Laboratories. It is not a Laboratory subsystem and the Laboratory does not own Hermit's identity, planner, memory, or agency.

| Concern | Owner |
|---|---|
| Companion identity, agency, planning, memory, proposals | Hermit |
| Laboratory, facility, instrument, experiment, campaign, result, scientific provenance | Singularity Laboratories |
| Physical models and numerical observations | Physics and the owning scientific model |
| Authentication, permissions, tenancy, approvals, execution enforcement | Trusted host |
| Navigation and visual presentation | The hosting experience |

A staff assignment describes responsibility; it does not grant digital permission. A City person/character ID is not a host principal or tenant. A campus illustration is not a live facility feed.

## First integration slice

1. The trusted host supplies a versioned, read-only discovery projection.
2. Hermit validates and presents only the identities and capabilities in that projection.
3. Hermit may create a typed, correlated proposal for an explicitly declared and implemented proposal capability.
4. The host independently authorizes the proposal and forwards an approved request to the Laboratory's existing admission/workflow boundary.
5. The Laboratory returns its authoritative result identity and provenance; Hermit may explain the result but cannot rewrite it.

The first candidate mutation is **prepare a campaign draft**, not execute a campaign. Opening and inspecting existing definitions/results should be read-only. No reservation, billing, physical equipment, or experiment execution is implied.

## Discovery contract v1

The module `src/hermit-laboratory-integration.js` exports `validateLaboratoryDiscovery`. It accepts an exact-key, bounded object:

```json
{
  "schema": "hermit.laboratory-discovery.v1",
  "catalogRevision": "lab-catalog:17",
  "source": { "id": "singularity-laboratories", "version": "0.1.0" },
  "status": "connected",
  "laboratories": [
    {
      "id": "electrical-thermal-lab",
      "version": "1.2.0",
      "name": "Electrical and thermal systems",
      "evidenceStatus": "implemented"
    }
  ],
  "capabilities": [
    {
      "id": "prepare-campaign",
      "name": "Prepare campaign draft",
      "laboratoryId": "electrical-thermal-lab",
      "operation": "proposal",
      "action": "prepare-campaign-draft",
      "status": "available",
      "evidenceStatus": "implemented"
    }
  ]
}
```

Rules:

- Unknown fields, duplicate IDs, orphan capabilities, invalid versions, unbounded collections, and malformed values fail closed.
- Status is explicitly `connected`, `illustrative`, or `unavailable`.
- Evidence status is explicitly `implemented`, `illustrative`, or `unavailable`.
- An unavailable projection contains no laboratory or capability entries.
- Illustrative entries may be displayed as illustrations but cannot produce proposals.
- Only implemented, available capabilities with `operation: "proposal"` can be selected for a proposal.
- The host must supply the catalog revision and the source version; Hermit does not invent them.

## Proposal contract v1

`createLaboratoryProposal` returns an immutable intent-only envelope containing:

- schema `hermit.laboratory-proposal.v1`
- request ID derived from host-issued session ID and positive sequence
- catalog revision, laboratory ID, capability ID, action, and target ID
- disposition `proposal-only`
- `requiredHostApproval: true`

This is not an authorization token and is not an execution command. The host must revalidate the current catalog revision, target identity, session, sequence, capability, and policy at handoff time. A changed catalog or stale session invalidates the proposal. The current v1 contract deliberately has no arbitrary argument bag, URL dispatch, reservation, or direct execution method.

## Browser host event

A trusted same-origin embedding host may deliver a discovery projection by dispatching `hermit:laboratory-discovery` with the projection as `CustomEvent.detail`. `assets/hermit-laboratory-host.js` validates it and emits `hermit:laboratory-status` with either the frozen accepted snapshot or a rejection reason.

The event is a transport seam, not proof of host trust. A production embedding must additionally authenticate the host, bind the session to the embedding origin and source window, enforce replay protection, and keep all authorization/execution on the host side. Do not use wildcard `postMessage` targets or treat arbitrary page scripts as trusted.

## What is not connected yet

- The static Hermit Pages deployment has no live Laboratory discovery provider.
- The Singularity Laboratories Pages/campus experience has not yet mounted Hermit.
- No current Laboratory API is assumed by this contract.
- No campaign is created or executed by Hermit.
- No Physics model is called through this bridge.

The owner-side integration is tracked in [Singularity Laboratories issue #8](https://github.com/TrentBest/TheSingularityWorkshop.SingularityLaboratories/issues/8). Its response should establish the canonical Laboratory projection and the correct host mounting point before a live adapter is implemented.

## Verification

Run `npm test`. The tests cover exact-key validation, duplicate/orphan rejection, evidence-state separation, proposal gating, and host session/sequence correlation.
