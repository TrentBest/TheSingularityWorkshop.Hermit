# Hermit avatar identity, persistence and rig selection

**Status: architecture direction / implementation boundary, 2026-12-19.** This document records the intended domain and the source-backed baseline. It does not claim durable avatar persistence, a production 3D avatar asset pipeline, or a complete Gestures rig mapping.

## 1. Identity is persistent; embodiment is replaceable

Hermit has one persistent companion identity for its developer. The identity must not change when Hermit changes body form, enters another Experience, changes host/device, or loads a different rig.

| Concept | Owner | Lifetime |
|---|---|---|
| Companion identity and user preferences | Hermit semantics; authenticated host stores durable data | Cross-experience and cross-device, subject to host policy |
| Avatar form preference | Hermit semantics; authenticated host persists the versioned profile | Durable preference, not a loaded asset |
| Experience avatar offering | Experience + MicroBundle artifact | Scoped to one Experience and exact bundle revision |
| Active rig instance and animation state | Host/Experience runtime | Current session/scene |
| Mini/Titan construction manifestation | MicroBundle construction task and host | Bounded task lifetime |
| NPCs and other characters | Owning Experience/domain | Experience-owned |

The existing HERMIT_IDENTITY is a stable semantic identity. The current HERMIT_RIGS catalog lists eleven conceptual body forms and toy affordances. It is not a production asset catalog, versioned MicroBundle registry, persistent profile, or proof that any listed 3D rig exists.

## 2. Persistence boundary

Hermit's existing cross-device continuity design is the correct architectural starting point. Reuse its owner-scoped authenticated state, revision/CAS, event and device authorization semantics; do not create a parallel avatar persistence system.

The authenticated host owns authentication, durable storage, encryption, backup, retention, export/deletion, synchronization and conflict resolution. Hermit owns the meaning and validation of companion preferences. A host must derive owner scope from its authenticated principal, never from an untrusted profile payload.

A durable profile should be a versioned, data-only record containing:
- stable companion identity (hermit);
- preferred stable form identity (not a device-local rig instance or asset URL);
- optional expression/accessibility preferences;
- schema version, monotonic revision and provenance;
- migration-compatible data only.

A profile write is a user preference change, not permission to load arbitrary content. Use host-owned atomic revision checks and explicit conflict handling. Session identity, device capabilities, active rig handles, animation state, credentials and host permissions must never be serialized into shared companion preferences.

The current in-memory continuity store is explicitly a test/demo adapter, not durable storage. The continuity service is an orchestration contract around host-supplied authentication, device authorization and storage adapters; it is not itself authentication middleware or a production network server. Do not describe current Pages/browser state as durable cross-device persistence.

## 3. Experience-scoped avatar MicroBundles

An Experience may include optional MicroBundles that offer one or more compatible forms for Hermit. These are offerings, not authority.

Each offering needs a stable identity, exact immutable bundle version and digest, Experience scope, compatibility range, asset references and provenance/license, semantic form identity, supported expression/motion capabilities, rig mapping contract identity/version, renderer requirements, resource bounds and accessible fallback.

The Experience may offer, hide or recommend forms. The user chooses. Hermit can retain a preferred form identity and resolve it against the offerings available in the current Experience. If the preferred form is unavailable, the Experience can present compatible alternatives without silently overwriting the persistent preference.

The host must resolve and validate bundle dependencies and authorize asset loading. Avatar bundles are data/assets and declared capabilities; they must not smuggle executable code, new permissions, host commands or a replacement companion identity. Reject duplicate, stale, digest-mismatched, incompatible, unlicensed or resource-excessive offerings. A failed load or rig mapping must leave the current embodiment intact.

## 4. A working 3D experience benchmark

[SingularityBunnies — The Living Field Station](https://trentbest.github.io/SingularityBunnies/) is now the Workshop's concrete experience-quality reference: a navigable first-person habitat with real WebGL canvas presentation, procedural rabbit geometry, spatially placed field-station interactions, live population telemetry, and a browser automation gate that checks rendered pixels and advancing simulation state. It demonstrates the kind of spatial presence and visitor engagement Hermit's Pages experience should aspire to—not merely a future mock-up.

The Bunnies repository documents an important implementation boundary: its current Pages exhibit still uses a temporary Three.js presentation loop and a separate browser-side simulation. Its native .NET 10 population snapshots and Renderer → Visualize CPU/SVG composition proof are separate, verified paths; they are not yet the exhibit's live browser renderer. The current Bunnies experience is therefore a valid visual/interaction benchmark and a real 3D browser experience, but not evidence that Hermit can already consume a Workshop-native browser renderer or that Three.js is an approved production dependency.

Hermit's direction is to match the Bunnies experience's spatial ambition while improving the ownership and integration story: host-owned movement/camera/input, native domain truth, Renderer observer-relative frames, Visualize manifestation, Gestures articulation, Physics outcomes, and StoryBuilder-authored narrative. Reuse the experience lessons—clear field assignment, world-space discovery, readable individual inspection, responsive HUD restraint, and a meaningful visitor journey—without copying Bunnies' domain or temporary renderer implementation.

## 5. 3D rigging and motion ownership

- **Hermit:** companion identity, form preference, semantic expression/behavior intent, selection policy and lifecycle.
- **Experience / host:** authentication, MicroBundle resolution, asset loading, permissions, lifecycle and durable persistence.
- **MicroBundleDomain:** portable bundle identity and dependency semantics.
- **Gestures:** reusable articulated-motion procedures, kinematic evaluation, stable semantic joint/link identities and supported rig mapping.
- **Physics:** physical outcomes, collision/contact, force/constraint limits and achieved motion when an actual integration exists.
- **Renderer / Visualize:** mesh/pose manifestation, rendering capabilities and resource lifecycle.
- **StoryBuilder:** canonical character intent, authored beats, continuity and scene placement.

Hermit must not assume Unity object names, fixed bone paths, a humanoid skeleton, a mesh format, or an unverified Gestures package API. A rig adapter maps stable semantic joints/effectors to a concrete rig and reports unsupported mappings. Requested pose, Gestures-evaluated kinematic pose, rendered pose and Physics-achieved physical outcome are separate facts.

Gestures #32 is the bounded two-link planar armature contract; it is not a full humanoid rig. Gestures #39 tracks full articulated reference-rig mapping and source/license audit. Hermit will consume only a tested public contract and exact compatible revision.

## 6. Selection and activation lifecycle

1. Discover the current Experience's declared avatar offerings.
2. Resolve exact immutable bundle revisions and dependencies.
3. Validate schema, identity, Experience scope, digest, provenance/license, compatibility and resource bounds.
4. Match the user's preferred stable form identity against available offerings.
5. Present alternatives and meaningful differences; preserve the current preference unless the user chooses another.
6. Stage asset loading and rig mapping.
7. Validate supported expression/motion capabilities.
8. Activate the new rig only after host validation.
9. On failure or cancellation, dispose staged resources and keep the prior rig active.
10. Persist the new preference through the authenticated host's owner-scoped revisioned store only after explicit user choice.

Leaving an Experience releases transient assets and rig instances without deleting the durable preference. Switching devices restores preferences but never transfers device permissions or active session authority.

## 7. Current implementation versus next work

**Implemented source foundations**
- src/hermit-embodiment.js defines stable semantic identity, validated semantic expression requests and a host-selected active-rig adapter. submitted means request accepted by the adapter, not animation/physical success.
- src/hermit-avatar-profile.js defines a strict data-only `hermit.companion-profile.v1` preference snapshot and a pure explicit-selection transition with stale-revision rejection. It stores only the stable semantic form ID; it does not itself persist data or load assets. Regression tests cover identity preservation, unknown fields, accessors, invalid forms and stale revisions.\n- src/hermit-avatar-preference-service.js now bridges that profile to the existing continuity service: it reads through authenticated/device-authorized sync and writes through the continuity service's owner-scoped state CAS. It preserves unrelated shared-state values, checks the profile revision, and uses the continuity revision to reject concurrent writes. Tests cover default reads, explicit selection, stale preference revisions, CAS conflicts and authentication. This is executable integration against the existing service contract—not a production endpoint or durable storage provider.
- src/hermit-rig-catalog.js defines eleven conceptual forms and form-specific toy affordances.
- src/continuity-protocol.js, src/continuity-service.js and src/continuity-store.js establish a versioned cross-device continuity protocol/service and an explicitly in-memory reference store.

**Not yet implemented or proven**
- production host authentication/device authorization and a durable storage adapter implementing the continuity service's atomic CAS contract;
- Experience-scoped avatar MicroBundle descriptor, catalog resolver and exact digest verification;
- production 3D avatar assets and mesh/skin/skeleton import;
- complete reference-rig mapping and full-body Gestures contract;
- production Renderer/Visualize integration, GPU/browser lifecycle and rig resource disposal;
- Physics-backed avatar collision, contact or achieved movement;
- a user-facing in-Experience form selector.

The current Pages character and its 2D SVG assets are not evidence of a 3D avatar. A procedural proxy may be used for a future 3D slice only when clearly labelled as a proxy and rendered through the approved shared path.

## 8. Acceptance tests

- Form selection never changes companion identity.
- A profile snapshot is data-only, schema-versioned, immutable and revisioned.
- A profile payload cannot select its own owner or grant capabilities.
- Experience offerings are scoped, exact-version/digest-bound and validated before use.
- Duplicate, malformed, stale, accessor-backed, incompatible and untrusted offerings fail closed.
- User preference survives Experience exit/re-entry through a real host store; the in-memory adapter is tested only as a fixture.
- Concurrent writes reject stale revisions without losing the prior selection.
- Failed/cancelled asset loading or rig mapping preserves the active rig and disposes staged resources.
- Unsupported joints/expressions are explicit; no silent guessed mapping.
- Kinematic evaluation, rendered pose and Physics outcomes are separately reported.
- Keyboard, touch, reduced-motion and no-audio alternatives remain available.

## Coordination

- Hermit: [#17 — persistent identity and Experience avatar MicroBundles](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/17).
- Gestures: [#39 — full articulated reference-rig mapping](https://github.com/TrentBest/TheSingularityWorkshop.Gestures/issues/39) and [#32 — teachable planar armature](https://github.com/TrentBest/TheSingularityWorkshop.Gestures/issues/32).
- Hermit's true-3D Pages acceptance remains [#14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14); StoryBuilder #48 and Visualize #62 remain external inputs.

No package release, NuGet publication, Pages deployment, merge, branch deletion or master mutation is authorized by this design document.


## 10. Experience avatar offering descriptor — implemented Hermit boundary

Hermit now has a strict data-only validator in `src/hermit-avatar-offering.js` for an Experience's declaration that it offers a particular avatar embodiment. This is deliberately **not** an implementation of `IMicroBundle`: MicroBundleDomain's runtime contract describes executable capabilities (identity, dependencies, providers, load and arbitration), while this Hermit record describes content/assets and their compatibility. The portable MicroBundle reference shape is followed conceptually: canonical ontology identity, exact version and mandatory SHA-256 for byte pinning. The descriptor does not invent a repository handle, runtime numeric ID, or executable capability.

The `hermit.avatar-offering.v1` record requires:
- stable offering and Experience identities plus a known semantic Hermit form;
- exact portable bundle ontology/version/SHA-256;
- compatible companion-profile schema;
- one or more uniquely identified, individually SHA-256-pinned asset references;
- publisher, license and source provenance;
- declared expression/motion capabilities;
- an exact motion-mapping contract identity/version and renderer contract identity/version/features;
- explicit vertex, joint and texture-memory ceilings;
- a known semantic accessibility fallback and human-readable description.

The validator rejects unknown fields, accessors, sparse/duplicate arrays, malformed or missing digests, unsafe portable identities, unknown forms, incompatible profile schemas and invalid resource bounds. It returns frozen normalized data. It does **not** retrieve or hash artifacts, authenticate publishers, interpret license grants, prove that a declared Gestures or Renderer contract exists, load assets, or activate a rig. The host must resolve exact artifact bytes, verify every digest and trust/license policy, negotiate the actual installed public contract versions, enforce resource ceilings during import, and stage/activate only after all checks pass. A failed stage must leave the current embodiment intact.

This descriptor is a Hermit-owned consumer contract. It does not extend or change the published MicroBundleDomain package, and no MicroBundle package version or release is being changed. The exact motion-mapping and renderer contract IDs are declaration fields only until the corresponding upstream public contracts are audited and pinned.
