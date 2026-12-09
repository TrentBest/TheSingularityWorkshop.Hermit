# Browser-hosted embodied reach lab

**Status: browser-hosted .NET WebAssembly proof implemented and verified; JavaScript-shell bridge remains open.** This is a static Pages-hosted .NET 10 WebAssembly consumer, not a production physical simulation or a live bridge into the main Hermit JavaScript shell.

## Why this is the first host slice

Hermit's current Pages experience is a JavaScript shell. The existing reach adapter is a .NET consumer of the real Gestures v1 planar armature and NeuralNetworks' bounded CPU evaluator. A static Pages deployment cannot host a long-running .NET server, but it can serve a browser-local .NET WebAssembly application.

The lab therefore keeps the existing JavaScript experience intact and publishes a separate browser-hosted .NET runtime at:

`/TheSingularityWorkshop.Hermit/embodied-reach/`

The browser executes the same `ReachAdapter.Step` implementation used by the isolated .NET conformance tests. Both upstream repositories are checked out at the same exact commits used by the existing harness.

## What the visitor can verify

- Change shoulder and elbow target angles.
- Advance the deterministic armature by one fixed 100 ms step.
- Inspect the actual achieved two-link pose and end-effector world position.
- Compare raw neural corrections, bounded proposals, requested targets, Gestures-accepted targets, and achieved joint state.
- Inspect the bounded evaluator trace and per-stage diagnostic timings.
- Export the actual inference input, raw output, trace, Gestures-accepted targets, and achieved kinematic state as a validated Hermit production journal.
- Import that journal in Creator Workbench section 04 to create a text-only, evidence-linked draft.
- Reset to the same episode identity and seed.

The SVG is drawn from the armature's measured joint and end-effector positions. It is not a prerecorded animation.

## Ownership and limits

- **Gestures** owns the versioned planar armature state, legal joint ranges, speed limits, and achieved kinematic observation.
- **NeuralNetworks** supplies bounded stateless CPU inference. Its outputs are proposals, not commands with authority.
- **Hermit** supplies the consumer-side mapping, inspectable browser lab, and a JavaScript export adapter that hashes the evaluator input/output/trace and creates an immutable production journal.
- **Physics** is not invoked. There are no force, torque, mass, collision, contact, balance, or physical-success claims.
- This is not a trained policy and does not imply GPU execution.

The browser app remains an isolated .NET WebAssembly host. It does not yet receive messages from the existing JavaScript Hermit shell or dispatch shell capabilities. The production-journal export is a user-initiated JSON file handoff, not a live shell bridge or a host-registered capability invocation. The next bridge must be versioned, same-origin constrained, session/step correlated, and fail closed on stale or malformed messages. It must preserve host-owned authorization and must not turn a kinematic step into a physical action. The exported plan is explicitly a local non-canonical outline; no StoryBuilder episode plan is inferred.

## Reproducible build

The Pages workflow checks out:

- Gestures `8ee61dc6bf07cc5dca072d6e7b91601ae9e807e8`
- NeuralNetworks `5b8c9163c8f33e3d5c26940942d96cb9316b9e2c`

Then it publishes `integration/embodied-reach/browser/Hermit.EmbodiedReach.Browser.csproj` and copies the generated static web assets into the Pages artifact. The dedicated embodied-reach workflow builds this browser project alongside the existing .NET conformance tests.

The Pages build stamps the exact Hermit source SHA and both pinned dependency SHAs into the browser host's metadata. Export refuses to proceed unless all three are full Git commit SHAs, and it copies them into the journal as source provenance. The export uses browser Web Crypto SHA-256 and fails closed if SHA-256 is unavailable. It records inference input, raw evaluator output, trace, and separate bounded/accepted/achieved kinematic values; it does not create media bytes or claim rights clearance. No NuGet package is published. No server or secret is required at runtime.

## Verification evidence

The current browser-hosted lab and production-evidence export are included in the Hermit Pages artifact. Exact implementation/documentation source `8c9af1c9bf82fa0448b4b5ee41e52fe08aaf1480` passed [Verify #745](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48252162433), [Sith Policy #783](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48252162365), and [Pages build #677](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48252162710). The build checked out the pinned Gestures and NeuralNetworks commits, published the .NET 10 WebAssembly project, stamped all three source revisions into its metadata, ran the Hermit, inference-export, and creator-draft provenance tests, assembled the static site, and uploaded the artifact. The `github-pages` artifact is 10,639,297 bytes (SHA-256 `de03d85116b994b98fc2b72994d1875c54c6a18107611e91244cfa06cab2c50c`). The deploy job was skipped by the manual gate; this is artifact verification, not a current public deployment.

The current development head `1115703cbc0ed62ce5fdcdf975fe379602fc3b9b` is a generated Sith-policy evidence refresh after that tested source commit. The browser app is available in the candidate artifact at `/TheSingularityWorkshop.Hermit/embodied-reach/`, but the public URL has not received this candidate. The export is a user-initiated JSON file handoff into Creator Workbench, not a live connection to the main JavaScript shell.
