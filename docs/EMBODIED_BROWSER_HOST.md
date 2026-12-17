# Browser-hosted embodied reach lab

**Status: source-pinned .NET 10 WebAssembly inference, Gestures kinematics, Visualize SVG authoring, and evidence-journal handoff implemented; live JavaScript-shell bridge remains open.** This is a static Pages-hosted browser application, not a production physical simulation.

## Why this host slice exists

Hermit's primary experience remains a JavaScript shell. The reach adapter is a .NET consumer of the real Gestures planar armature and NeuralNetworks CPU reference evaluator. GitHub Pages cannot host a long-running .NET server, but it can serve a browser-local .NET WebAssembly application.

The lab is published at:

`/TheSingularityWorkshop.Hermit/embodied-reach/`

The browser executes the same `ReachAdapter.Step` implementation used by the isolated .NET conformance tests. It then passes the measured result to a host-registered Visualize authoring capability.

## What the visitor can verify

- Adjust shoulder and elbow target angles.
- Advance the deterministic armature by one fixed 100 ms step.
- Inspect actual achieved joint state and end-effector world position.
- Compare raw neural corrections, bounded proposals, requested targets, Gestures-accepted targets, and achieved joint state.
- Inspect the bounded evaluator trace and per-stage diagnostic timings.
- See a Visualize-authored comparison of desired, accepted, and achieved arm poses.
- Download the SVG artifact separately.
- Export a source-pinned, digest-bound production journal and import it in Creator Workbench section 04 to create a private text-only draft.
- Reset to the same episode identity and seed.

The armature drawing is based on measured state, not a prerecorded animation. The additional diagram is a separate SVG artifact authored through Visualize's real static backend.

## Ownership and limits

- **Gestures** owns the versioned planar armature state, legal joint ranges, speed limits, and achieved kinematic observation.
- **NeuralNetworks** supplies bounded stateless CPU inference. Outputs are proposals, not commands with authority.
- **Hermit** owns the consumer mapping, task orchestration, host adapter, evidence journal, and creator-draft lifecycle.
- **Visualize** supplies the real SVG backend. Hermit's narrow `ReachDiagramAuthoringCapability` constructs a frame/resource catalog from the measured reach evidence and calls `SvgVisualizerBackend.BuildSvg`.
- **FSM_API** and **MicroBundleDomain** are pinned Visualize build dependencies and are included in the provenance set.
- **Physics** is not invoked. There are no force, torque, mass, collision, contact, balance, or physical-success claims.

The Visualize backend reports `execution = CPU/static SVG`, `gpuExecution = false`, and `wasPresented = false`. The Blazor host displays a separate image preview after its DOM update; this does not change the backend's presentation result. The journal exporter validates SVG structure, semantic entity identities, and absence of active markup before recording the artifact as structurally verified. That verification is not independent human visual review or rights clearance.

The Visualize adapter is registered in the isolated .NET WebAssembly host. It is not a general JavaScript-shell capability bridge. The main Hermit JavaScript shell still cannot call arbitrary .NET services; the journal handoff remains a user-initiated JSON file import/export. The exported plan is explicitly a local non-canonical outline: no StoryBuilder episode plan is inferred. The resulting Creator Workbench revision contains text and artifact references, not embedded media bytes, and remains unpublished with creator and rights review pending.

## Reproducible source inputs

The Pages workflow checks out exact commits:

- Gestures: `8ee61dc6bf07cc5dca072d6e7b91601ae9e807e8`
- NeuralNetworks: `5b8c9163c8f33e3d5c26940942d96cb9316b9e2c`
- Visualize: `4f0ad4a7762b860459455416dbc45d52c9e88611`
- FSM_API for Visualize: `c8f7c8fd02f383f71254f36fd7231a2cc72214a1`
- MicroBundleDomain for Visualize: `45a355251591ad2c679cbaa019e3ad5e322f7409`

The build stamps the exact Hermit, Gestures, NeuralNetworks, Visualize, FSM_API, and MicroBundleDomain commit SHAs into the browser host. Export refuses incomplete or malformed source provenance. It uses browser Web Crypto SHA-256 and fails closed when SHA-256 is unavailable.

## Evidence journal

One user-advanced step produces a validated six-event journal:

1. Actual NeuralNetworks inference result, including exact input/output/trace digests and model revision.
2. Focus selection referencing the inference result.
3. Invocation of the registered `visualize.svg.render` capability.
4. Successful Visualize tool result with the SVG content digest and exact Visualize source revision.
5. Structural verification of SVG shape, entity identities, and active-markup rejection.
6. Commentary referencing the measured inference and authoring evidence.

The plan allows exactly one tool call and remains `local-outline`. It does not claim StoryBuilder canon, trained model behavior, GPU execution, physical action, media completion, or publication. The SVG file is downloaded separately; Creator Workbench imports the JSON journal and revalidates it before creating an unpublished text-only draft.

## Verification and publication boundary

The dedicated embodied-reach workflow restores and runs the .NET 10 consumer tests, then builds the browser-hosted WebAssembly project against the pinned Gestures, NeuralNetworks, and Visualize dependency sources. The Pages workflow repeats the browser publish, stamps all six source revisions, runs the Hermit/export/draft tests, assembles the static site, and uploads a `github-pages` artifact.

A successful Pages artifact is build evidence only. The deployment job remains behind the manual `workflow_dispatch` boolean gate; no public deployment is claimed until the owner enables Pages and authorizes the CiAi deployment path. No package is published and no server secret is required at runtime.


## Exact-source Pages verification — 2026-12-16

The latest complete verification set for the browser-hosted lab and assembled showcase is source commit `80c598b42446c80bca4d7af8753fb18c29ab9650`:

- [Pages build #925](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717176196) passed, including the .NET 10 browser-hosted embodied-reach publish, exact-source stamping, runtime/playground/learning checks, static showcase assembly, and artifact upload. The deploy job was skipped by the manual gate.
- Artifact: `github-pages`, 11,533,558 bytes, SHA-256 `6ff65d55466cda6de238492110a70be795724c8e74000974c54c18f60f8198b2`.
- [Verify #993](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175690), [CreatorNetwork proof #129](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175684), and [Sith Policy #1039](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/49717175714) all passed at the same exact source.

The current `development` head subsequently advanced to `943c3ff46e87c483d4eeb7ad220d2f89aeb2b78a` through a generated Sith-policy-evidence refresh. The above four workflow results are for its parent source `80c598b...`, not a new exact-head validation of `943c3ff...`. The artifact remains build evidence only; no public deployment occurred.
