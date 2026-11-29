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
- Reset to the same episode identity and seed.

The SVG is drawn from the armature's measured joint and end-effector positions. It is not a prerecorded animation.

## Ownership and limits

- **Gestures** owns the versioned planar armature state, legal joint ranges, speed limits, and achieved kinematic observation.
- **NeuralNetworks** supplies bounded stateless CPU inference. Its outputs are proposals, not commands with authority.
- **Hermit** supplies the consumer-side mapping and the inspectable browser lab.
- **Physics** is not invoked. There are no force, torque, mass, collision, contact, balance, or physical-success claims.
- This is not a trained policy and does not imply GPU execution.

The browser app is an isolated .NET WebAssembly host. It does not yet receive messages from the existing JavaScript Hermit shell or dispatch shell capabilities. The next bridge must be versioned, same-origin constrained, session/step correlated, and fail closed on stale or malformed messages. It must preserve host-owned authorization and must not turn a kinematic step into a physical action.

## Reproducible build

The Pages workflow checks out:

- Gestures `8ee61dc6bf07cc5dca072d6e7b91601ae9e807e8`
- NeuralNetworks `5b8c9163c8f33e3d5c26940942d96cb9316b9e2c`

Then it publishes `integration/embodied-reach/browser/Hermit.EmbodiedReach.Browser.csproj` and copies the generated static web assets into the Pages artifact. The dedicated embodied-reach workflow builds this browser project alongside the existing .NET conformance tests.

No NuGet package is published. No server or secret is required at runtime.

## Verification evidence

The browser app and the existing adapter tests were built from Hermit commit `177afa79ec2f1c31beb562f42503f30ae108a7b8`:

- [Hermit embodied reach conformance run 46225307604](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46225307604) — existing six tests passed and the browser WebAssembly project built successfully.
- [Hermit Pages run 46225307871](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46225307871) — browser app published, static artifact assembled, and Pages deployment succeeded.

The Pages URL is `https://thesingularityworkshop.github.io/TheSingularityWorkshop.Hermit/embodied-reach/`. The app is a separate browser runtime proof; it is not yet connected to the main JavaScript shell.
