# Five-host convergence contract

Hermit is being prepared to inhabit five Workshop shells without cloning its assistant or capability semantics:

| Shell identifier | Intended host | Host-owned boundary |
|---|---|---|
| `anyapp` | AnyApp | Native desktop process, local resources and presentation |
| `webapp` | WebApp | Browser lifecycle, web presentation and browser/server boundary |
| `myvr` | MyVR | XR device/session lifecycle, spatial input and presentation |
| `serverapp` | ServerApp | Authenticated server role, remote compute and resource admission |
| `consoleapp` | ConsoleApp | Optional local operator/terminal operations |

These identifiers are Hermit's **consumer-side shell labels**, not a replacement for canonical Experience or session manifest identity. The canonical manifest and portable artifact contracts remain owned by Experiences. FSM_COS owns composition; FSM_Execution owns execution. A host may reject a capability it cannot provide, but it must not rewrite Experience identity or invent a second composition/execution engine.

## Shared capability semantics

All shells use the existing versioned declarative contract in [Host capability catalog](CAPABILITY_CATALOG.md):

- stable capability ID and versioned catalog;
- risk and approval disclosure;
- bounded scalar input schemas;
- host-scoped discovery;
- trusted host handlers, never executable catalog data;
- per-invocation host authorization and approval;
- detached bounded results.

A shared capability ID means shared *meaning and input semantics*, not shared authority. Each shell supplies its own catalog entries, trusted handler, identity, policy and approval path. Availability on one host never implies availability or permission on another.

## Current evidence

- **Implemented and tested:** provider-neutral catalog validation, shell-scoped discovery, input validation, and host-owned dispatch/authorization in `src/capability-catalog.js` and `src/capability-dispatcher.js`.
- **Implemented and tested:** deterministic host-neutral Hermit runtime and fake capability path in `src/hermit-runtime.js`.
- **New contract test:** the same capability identity is independently discoverable and dispatched by all five shell labels, while each shell receives only its own local capability and trusted handler.
- **Not yet integrated:** production AnyApp, WebApp, MyVR, ServerApp and ConsoleApp registrations, canonical Experience manifest loading, FSM_COS assembly consumption, typed FSM_Execution handoff, authenticated continuity, and real host policy/approval services.

The Pages browser showcase is a browser-hosted demonstration, not proof that all five hosts are connected. The first real host consumer should be selected by inspecting the sibling's current source and exact public contract, not by guessing at APIs.

## Sibling ownership

- [Experiences #11 — canonical session manifest](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/issues/11)
- [Experiences #55 — portable identity/materialization](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/issues/55)
- [AnyApp #27](https://github.com/TrentBest/AnyApp/issues/27) and [#70](https://github.com/TrentBest/AnyApp/issues/70)
- [WebApp #14](https://github.com/TrentBest/TheSingularityWorkshop.WebApp/issues/14)
- [MyVR #27](https://github.com/TrentBest/TheSingularityWorkshop.MyVR/issues/27)
- [ServerApp #29](https://github.com/TrentBest/TheSingularityWorkshop.ServerApp/issues/29)
- [ConsoleApp #3](https://github.com/TrentBest/FSM_API.ConsoleApp/issues/3)
- [Hermit #21 — host-neutral companion capability](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/21)

## Verification

Run `npm test`. The five-host test uses fake handlers and policy callbacks; it verifies contract portability and isolation only. It does not claim production host integration.
