<!-- The Singularity Workshop animated moniker -->
<p align="center"><a href="https://github.com/TrentBest"><img src="https://raw.githubusercontent.com/TrentBest/TheSingularityWorkshop.Visualize/development/docs/assets/moniker.svg" alt="The Singularity Workshop animated moniker" width="720" /></a></p>

# Hermit — The Workshop's Persistent Creative Companion

[![Sith Policy](assets/sith-policy.svg)](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/workflows/sith-policy.yml)
**A developer should never create alone unless they choose to. Hermit is their persistent, embodied creative companion inside The Singularity Workshop.**

Like a hermit crab adopting a shell, Hermit is designed to inhabit different hosts without rewriting its intelligence, orchestration or capability model for each one.

The goal is a portable assistant runtime that can inhabit a desktop application, browser, server, developer workspace or another supported environment. Each host supplies a shell: presentation, identity, context, capabilities, lifecycle and policy. Hermit coordinates the assistant experience within that shell.

> **The environment owns its authority. Hermit discovers and uses capabilities; it does not acquire permission merely because a model suggested an action.**

## The public introduction: a world, not a webpage

The primary Pages introduction is being rebuilt as a true 3D first-person encounter. The current 2.5D Workshop/checkers scene is an interaction prototype, not the final experience and not a 3D implementation. See the [avatar identity, persistence and rig-selection brief](docs/AVATAR_AND_RIG_SELECTION.md), the [mandatory 3D Pages brief](docs/HERMIT_3D_PAGES_BRIEF.md), [implementation issue #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14), and [StoryBuilder's canonical narrative request #48](https://github.com/TrentBest/StoryBuilder/issues/48). The current 2.5D scene remains explicitly labeled as a prototype; development Pages deployments publish the latest verified state frequently, while the true-3D experience remains a separate acceptance track.

## Games at the table

Hermit's Checkers engine and game-session adapters already provide deterministic local game rules and bounded move proposals. The next experience is an embodied shared tabletop: visitor and Hermit opposite one another, with the game itself manifested on the table plane. A deterministic `hermit.tabletop-grid.v1` mapping foundation now maps stable cell identities to table-local coordinates and resolves table-local points to grid cells; this is not yet a browser 3D renderer or deployed tabletop. See [Immersive tabletop games](docs/IMMERSIVE_TABLETOP_GAMES.md), [Hermit #20](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/20), and [GitHackforFun Mine Keeper integration #8](https://github.com/TrentBest/GitHackforFun/issues/8).

## The Workshop guide

Hermit is also being developed as a visitor's guide through the Workshop repository and experience ecosystem. The first deterministic, source-pinned recommendation contract is documented in [Hermit's repository guide](docs/REPOSITORY_GUIDE.md) and tracked in [issue #18](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/18). A trusted host must supply the current repository catalog; Hermit does not yet crawl GitHub or claim an omniscient, always-current directory. The preferred SURPS-shop introduction and “show you around” encounter belongs to StoryBuilder's canonical first-contact and continuity plan in [#48](https://github.com/TrentBest/StoryBuilder/issues/48); StoryBuilder [#57](https://github.com/TrentBest/StoryBuilder/issues/57) is the separate Singularity Bunnies field-station encounter. After the visitor meets him, [Hermit's traveling-companion contract](docs/TRAVELING_COMPANION.md) lets his stable identity follow them into destinations they have never visited; this is currently a tested data contract, not yet a production cross-repository spawn.

## Five-host convergence

Hermit's consumer-side host contract now explicitly covers AnyApp, WebApp, MyVR, ServerApp and optional ConsoleApp. The provider-neutral catalog and dispatcher are tested across all five shell labels with independent host authority; production host integrations and canonical manifest loading remain separate work. See [Five-host convergence](docs/FIVE_HOST_CONVERGENCE.md) and [Hermit #21](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/21).

## What Hermit owns

- Task orchestration, planning and bounded reasoning.
- Discovery and selection of environment capabilities.
- Model invocation through provider-neutral adapters.
- Deterministic validation of proposed actions.
- Policy checks, approval workflows and controlled execution.
- Memory coordination, provenance, retention and audit.
- Progress, evidence, cancellation and failure reporting.

Hermit is not another LLM provider client, GUI framework, runtime composition kernel or unrestricted model-to-shell bridge.

## Where it fits

```text
User / event
    |
    v
Environment shell (desktop / web / server / IDE / ...)
    | identity, context, capabilities, policy
    v
  HERMIT
  +---------------------------+
  | Task orchestration        |
  | Planning and routing      |
  | Capability discovery      |
  | Memory coordination      |
  | Policy and approval       |
  | Action execution          |
  | Evidence and audit        |
  +---------------------------+
       |       |        |
       v       v        v
   HeadlessAi FSM_API MicroBundles
       |       |        |
       +-------+--------+
               |
       Environment adapters
               |
         Actual environment
```

This is a target architecture, not a claim that every integration is already implemented. See the [Workshop Ai technologies integration map](docs/AI_TECHNOLOGIES.md), the [Hermit × SURPS integration contract](docs/SURPS_INTEGRATION.md), [SURPS adventure and campaign authoring](docs/SURPS_ADVENTURE_AUTHORING.md), the [read-only SURPS observation bridge](docs/SURPS_OBSERVATION.md), [versioned SURPS role-context projection](docs/SURPS_ROLE_CONTEXT.md), [Architecture and Boundaries](docs/ARCHITECTURE.md), [Hermit in the Workshop](docs/WORKSHOP_DOMAIN.md), [GOAP and Idle Life](docs/GOAP_AND_IDLE.md), [Microbundle Wrappers](docs/MICROBUNDLE_WRAPPERS.md), [Human-in-the-Loop Creation](docs/HUMAN_IN_THE_LOOP.md), [Hermit's first creative session](docs/CREATIVE_SESSIONS.md), [narrated content production and evidence-linked creator drafts](docs/CONTENT_PRODUCTION.md), [the Hermit creator workflow and CreatorNetwork boundary](docs/CREATOR_WORKFLOW.md), [creator revisions and review journal](docs/CREATOR_JOURNAL.md), [host-owned creator journal persistence](docs/CREATOR_JOURNAL_REPOSITORY.md), [the bounded research adapter contract](docs/HERMIT_RESEARCH_ADAPTER.md), [the first creative-making field note](docs/blog/2026-11-30-the-workshop-is-the-story.md), [Task Checkpoints](docs/TASK_CHECKPOINTS.md), [Checkpoint Repository](docs/CHECKPOINT_REPOSITORY.md), [Cross-device Hermit Continuity](docs/CROSS_DEVICE_CONTINUITY.md), the [HeadlessAi Integration Boundary](docs/HEADLESSAI_INTEGRATION.md), and [Voice Interaction](docs/VOICE_INTERACTION.md), and the [Host Capability Catalog](docs/CAPABILITY_CATALOG.md) and [Host Capability Dispatch](docs/CAPABILITY_DISPATCH.md), and the [Physical Environment Adapter](docs/PHYSICAL_ENVIRONMENT_ADAPTER.md), and the [Singularity Laboratories integration](docs/SINGULARITY_LABORATORY_INTEGRATION.md). See the [portable bot-build contract](docs/PORTABLE_BOT_BUILDS.md), the [immutable portable package envelope](docs/PORTABLE_BOT_PACKAGE.md), the [StarCraft strategic-player architecture](docs/STARCRAFT_STRATEGIC_PLAYER.md), and [Hermit #10 implementation plan](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/10) for the planned Hermit-led commander integration.

## Singularity Bunnies participation

Hermit is being integrated as a bounded, embodied participant in the [Singularity Bunnies Living Field Station](https://github.com/TrentBest/SingularityBunnies): observing real rabbit behavior, narrating discoveries, proposing host-authorized interactions, and letting visitors influence Hermit's goals without giving them direct simulation control. The [integration contract](docs/SINGULARITY_BUNNIES_INTEGRATION.md) defines ownership, observation/provenance requirements, visitor safeguards, and the staged delivery plan. Hermit's bounded, read-only observation projection and revision-checking adapter are implemented and tested as a consumer contract; no live Bunnies host/provider, embodied actor, or visitor-command path is connected.

## Creator-authored world contributions

Visitors should eventually be able to step into [CreatorNetwork](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork), create something the environment does not yet contain, and request that an exact immutable revision be brought back into the world. CreatorNetwork owns creator drafts/revisions and portable asset references; the destination host owns validation, staging, approval, placement, activation, and interaction capabilities. Hermit can help create and interpret contributions but cannot authorize their import or execute arbitrary creator code. This is a proposed cross-repository direction, not an implemented pipeline. The [world-contribution boundary](docs/WORLD_CONTRIBUTIONS.md) tracks the design and links [CreatorNetwork #10](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/issues/10), [Hermit #15](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/15), [Bunnies #4](https://github.com/TrentBest/SingularityBunnies/issues/4), and [StoryBuilder #57](https://github.com/TrentBest/StoryBuilder/issues/57). A visitor-created bat may be a prop or bat-and-ball activity; it must not gain authority to strike or distress rabbits. That protection is a required Bunnies-owned policy, not a current simulation feature.

## Publisher-content workflow

Hermit now has bounded creative-session and SURPS campaign authoring, immutable evidence-linked creator drafts, and a tested private CreatorNetwork text-publication handoff. The live-provider, durable host storage, media-authoring, and public-distribution gates remain explicit. See [Narrated Content Production](docs/CONTENT_PRODUCTION.md), the [CreatorNetwork boundary](docs/CREATOR_WORKFLOW.md), and the [FSM_Execution lifecycle integration decision](docs/EXECUTION_LIFECYCLE_INTEGRATION.md).

## Workshop building blocks

| Project | Existing responsibility | Hermit's relationship |
|---|---|---|
| [HeadlessAi](https://github.com/TrentBest/TheSingularityWorkshop.HeadlessAi) | Provider-neutral AI endpoint invocation | Inference transport; host retains planning and authority |
| [FSM_NeuralNetworks](https://github.com/TrentBest/TheSingularityWorkshop.FSM_NeuralNetworks) | Neural model, tensor, operation and inference contracts | Bounded computation capability; Hermit owns goals, policy and orchestration |
| [FSM_API](https://github.com/TrentBest/FSM_API) | State and processing lifecycle | Task and workflow lifecycle |
| [FSM_COS](https://github.com/TrentBest/TheSingularityWorkshop.FSM_COS) | Runtime composition | Assemble requested capabilities, not run the assistant loop |
| [MicroBundleDomain](https://github.com/TrentBest/TheSingularityWorkshop.MicroBundleDomain) | Neutral capability contract | Candidate capability packaging and discovery |
| [FSM_REST](https://github.com/TrentBest/TheSingularityWorkshop.FSM_REST) | REST capability and transport substrate | Remote environment adapters |
| [ProtocolAi](https://github.com/TrentBest/TheSingularityWorkshop.ProtocolAi) | Deterministic semantic identity | Resolve application-owned concepts |
| [GrammarAi](https://github.com/TrentBest/TheSingularityWorkshop.GrammarAi) | Deterministic structural constraints | Validate supported semantic structures |
| [GUI](https://github.com/TrentBest/TheSingularityWorkshop.GUI) | Semantic interface model and manifestations | Conversation, progress, approval and inspection surfaces |
| [DataWarehouse](https://github.com/TrentBest/TheSingularityWorkshop.DataWarehouse) | Data infrastructure | Storage candidate to evaluate against actual memory workloads |
| [CiAi](https://github.com/TrentBest/TheSingularityWorkshop.CiAi) | Build and verification automation | Validate Hermit and dependency health |

These are integration candidates, not mandatory dependencies. Keep Hermit's core independently testable and depend only on narrow contracts.

## The Workshop experience

A loaded microbundle may immediately add its semantic content to the environment, while an optional nested construction wrapper stages a visible build: Mini crews emerge from service doors, haul crates and assemble the contribution; a rare Titan crew may cross a portal for oversized rigging. The spectacle is an explanation of work, never a second installation or a reason to delay semantic correctness. Editors are microbundles too: they can request their target bundle, then edit its versioned data through host-controlled transactions.

Hermit's local behavior uses GOAP wherever known facts and affordances are sufficient. An LLM is consulted occasionally for semantic interpretation or creative reasoning, never for every movement, physics step, permission decision or routine action. A fully articulated body and GPU neural motion proposals are a long-term target; physics and host policy remain authoritative.

## First milestones

The Pages candidate and the assistant-runtime proof are parallel tracks:

- **Pages candidate:** the [Hermit Pages destination](https://trentbest.github.io/TheSingularityWorkshop.Hermit/) now opens with a first-person Workshop encounter: walk toward the game table with WASD/arrow keys, look with optional pointer lock, press E to sit across from Hermit, and play checkers. The local checkers rules engine remains authoritative; Hermit's deterministic search chooses only legal moves. This is a browser-side raycast-style 2.5D presentation with a local opponent—not yet the production 3D renderer, Physics world, live LLM session, or connected host. The former eleven-form character stage remains available at `stage.html`. The latest Pages artifact was built from `706f65f3e09c4b81acff18e061053841c01aa888`: [Verify run #48949226929](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48949226929) and [Pages build #48949227069](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/48949227069) passed, including .NET 10 WebAssembly publish, exact source-revision stamping, runtime/learning checks, static assembly and artifact upload. The artifact is 11,483,160 bytes with SHA-256 `2f80c76f1cb1b758ffa4251ea720335e0b2bcc7ec9792acde0b85ae62e4cece3`. The deploy job was skipped by the manual gate; the public URL has not been redeployed from this candidate. The browser-host package baseline was patched to Microsoft.AspNetCore.Components.WebAssembly 10.0.16 after the .NET validation advisory. After the verified artifact, `development` gained a richer first-person room pass (window, bookcase, plant, lantern, textured walls/floor, seated crab Hermit and idle motion) plus regression checks. This follow-on visual polish has been syntax-checked but is not yet included in a fresh Pages artifact.
- **Runtime track:** [Build the first deterministic Hermit assistant vertical slice](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/1), using fake inference and a fake environment.

The broader runtime progression is:

1. Reconnaissance and contract comparison.
2. Deterministic assistant loop using fake inference and a fake environment.
3. Capability discovery, schema validation and safe execution.
4. Host-controlled permissions, approval, memory and audit.
5. First real Workshop shell.
6. Additional portable shells after the first proves the contracts.

Every milestone must distinguish implemented, tested, specified and planned functionality. No NuGet publication without explicit authorization.

## Games and play

Hermit has independent checkers and chess rule engines, a browser chess table with a bounded explainable opponent, and a provider-neutral game-session contract. The new `src/game-session-adapters.js` projects each engine's state into the shared participant/turn/lifecycle envelope and routes move proposals back through the corresponding domain engine. The adapters reject stale revisions, wrong-turn participants, unsupported action types and illegal moves. They do not authorize actions, persist revisions, deduplicate action IDs or claim host verification; those remain host responsibilities. Chess and checkers retain their own rules and state models. See [Chess](docs/CHESS_GAME.md), the [game-session contract](docs/GAME_SESSION_CONTRACT.md), and the [domain roadmap](docs/ROADMAP.md).

The next presentation target is an embodied shared tabletop: Hermit sits opposite the visitor using the selected avatar, while the board itself occupies the table plane. Minesweeper cells reveal in place and flags rise/retract; Checkers pieces move across the same surface, with Hermit's reach correlated to accepted moves. This is a target, not a claim that the production 3D tabletop is already implemented. See [Immersive tabletop games](docs/IMMERSIVE_TABLETOP_GAMES.md), [Hermit #20](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/20), and [GitHackforFun #9](https://github.com/TrentBest/GitHackforFun/issues/9).

## Creator journal persistence boundary

The immutable creator journal now has a host-owned repository port (`src/hermit-creator-journal-repository.js`) with canonical validation on load/save and atomic compare-and-swap semantics for concurrent writers. Its storage revision is separate from content revision IDs. This is an adapter contract plus deterministic in-memory tests, not a production database or an authenticated API. Hosts must scope journal IDs to authenticated principals and authorize read/write/delete operations; the static Pages Workbench remains volatile. See [the repository contract](docs/CREATOR_JOURNAL_REPOSITORY.md).

## Publisher content and CreatorNetwork handoff

Hermit can prepare structured publisher content—not just free-form chat output. The bounded creator workflow packages articles, field notes, stories, poems, tutorials, podcast/video scripts, diagram briefs and interactive concepts as immutable drafts with source snapshots and model-stage provenance where the host supplies it. Content-production journals can become evidence-linked tutorial/script drafts, and the SURPS authoring workflow can produce structured campaign proposals with sessions, scenes, NPCs, player choices, GM questions, continuity notes and unresolved rule questions.

The creator journal records immutable revisions and host-attributed review decisions. A host-owned local CreatorNetwork adapter can publish an exact reviewed revision as a **private, create-only** publication: it requires a review bound to that revision, a creator rights assertion covering the draft and every attached source, a host identity projection, and an explicit host authorization callback. It verifies the uploaded asset descriptor and independently retrievable bytes by length and SHA-256. The cross-repository integration workflow builds and starts real CreatorNetwork .NET Nodes and exercises publication/read-back plus two-node migration. See [the creator workflow and maturity boundaries](docs/CREATOR_WORKFLOW.md), [the creator journal](docs/CREATOR_JOURNAL.md), and [the local Creator Node integration test](tests/creator-network-local-node.integration.test.mjs).

**Important limits:** the real-node tests use deterministic fixture generation; they do not prove a live model-provider call. The local adapter accepts loopback hosts only and private visibility only. The static Pages Workbench is volatile, not an authenticated durable editor. Remote hosting, public discovery, production identity/audience enforcement, independent rights verification, moderation/takedown, and general media rendering remain unimplemented or separate gates. A creator assertion is recorded as an assertion, not legal verification. Hermit proposes content; StoryBuilder owns canonical narrative where applicable; a human creator and trusted host retain review and publication authority.

## Pages experience

See [the Pages experience guide](docs/PAGES_EXPERIENCE.md) for the scene model, capability boundary, host approval behavior, build assembly, and current limitations.

## Music Shop companion integration

See [Music Shop Companion Integration](docs/MUSIC_SHOP_COMPANION.md) for Hermit's planned steward role in the SingularitySFX destination, current browser-preview limits, and StoryBuilder/CreatorNetwork/host ownership boundaries.

## Development

The repository follows the Workshop Sith branch policy: `master` and `development` only. Active work and local dependency integration belong on `development`; `master` is the stable line.

### Run the deterministic runtime proof

Requires Node.js 22 or later; the runtime has no third-party package dependencies.

```bash
npm test
node examples/deterministic-inspection.mjs
node examples/two-shell-continuity.mjs
node examples/surps-observation.mjs
```

The runtime proof is a small JavaScript implementation in `src/hermit-runtime.js`. The Pages playground composes it through `src/hermit-playground.js` and a browser adapter in `assets/hermit-playground.js`. It demonstrates a deterministic planner, explicit capability registry, structured argument validation, host-supplied policy, approval gating, bounded execution, cancellation/timeout propagation, bounded JSON output and an execution trace.

The runtime also exposes `executeLoop`: it observes the host environment, asks the planner for one capability at a time, runs the existing policy/approval gate for each action, and requires host verification before it records an outcome or replans. The loop has a total time budget and a hard action-count limit. This is still a deterministic adapter-driven proof, not a production assistant: it has no live model adapter, durable memory, real host shell, or provider integration. The tests use fake inference and environment adapters only. The Pages build tests both experiences, assembles the HTML, browser assets, runtime modules and documentation into `_site`, and uploads a GitHub Pages artifact. Pull requests and pushes build and upload a verification artifact without deploying. Deployment requires a manually dispatched workflow run with the explicit boolean `deploy` input set to `true`. No package publishing is configured or authorized.

The versioned checkpoint contract has a host-supplied repository boundary and optional `executeLoop` integration. The loop persists before capability invocation, advances only after host verification, and marks verified completion. With `resume: true`, it restores a ready checkpoint's observation, verified outcomes and cursor; interrupted actions require the host's explicit reconciliation callback before continuation. Task mismatches and terminal checkpoints fail closed, and an in-flight action is never blindly replayed. Repository durability depends on the host adapter; tests currently use in-memory storage. Cross-device continuity now has a process-local two-shell reference adapter (`src/continuity-store.js`) and automated tests for shared identity, versioned state, event idempotency, checkpoint restore, capability isolation and stale-write rejection. The end-to-end `examples/two-shell-continuity.mjs` walkthrough now runs the actual `executeLoop` first on a phone/web shell and then resumes the same verified task through a desktop/AnyApp shell, where it performs a second desktop-only write action before completing. The automated tests cover the handoff, confirm the desktop action executes exactly once, verify that a phone-side policy denial prevents a desktop-only capability from being invoked, and prove that a newly created shell can restore shared state, events and task progress without inheriting the previous installation's local capabilities. This remains a process-local fixture, not durable or networked storage: authenticated identity, device enrollment, remote synchronization, production persistence and real web/AnyApp integration remain planned. A provider-neutral protocol module (`src/continuity-protocol.js`) now validates trusted-principal owner scoping, device/request envelopes, conditional state-write revisions, idempotency event identities, bounded opaque sync cursors and monotonic change pages. These are validation contracts only: authentication middleware, device authorization/revocation, durable atomic storage, network endpoints and cursor issuance remain host/service responsibilities and are not implemented. A host-injected orchestration layer (`src/continuity-service.js`) now composes those validators with injected authentication, per-request device authorization and an owner-scoped storage contract for sync, conditional state writes and idempotent event append. It rejects revoked/unknown devices, stale revisions, owner-mismatched adapter results and invalid change pages, and normalizes adapter failures without exposing storage details. Adapter-returned state and event records are defensively cloned and validated before their fields are used; authentication failures are normalized consistently across sync, state-write and event-append paths, and device authorization is rechecked on every request. This is an executable service boundary, not a deployed endpoint or production identity/storage implementation; host adapters must still provide real authentication, revocation checks, durable atomic CAS, event deduplication and cursor-safe change feeds.

---

<p align="center"><img src="https://raw.githubusercontent.com/TrentBest/FSM_API/master/Documentation/Branding/TheSingularityWorkshop.png" alt="The Singularity Workshop" width="420" /></p>
