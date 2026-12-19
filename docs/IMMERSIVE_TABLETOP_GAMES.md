# Immersive tabletop games

**Status:** target architecture and cross-repository coordination are specified; the shared 3D tabletop presentation is not yet implemented or deployed.

Hermit's intended game experience is a shared physical-feeling table in the Workshop world. The visitor sits on one side; Hermit sits opposite using the visitor's selected companion embodiment. The tabletop itself becomes the game surface. There is no flat monitor, floating game panel, or screen-within-a-screen.

## Visitor experience

### Checkers

- The checkers board lies on the table plane.
- Pieces are spatial objects resting on the board, with readable ownership and king state.
- A legal move changes the actual piece position across the table; captures and promotion visibly update the board.
- Hermit's reach and piece interaction correspond to the move accepted by the checkers rules authority.
- The visitor can play from their side of the table while Hermit plays from the opposite side.

### Mine Keeper / Minesweeper

- The Mine Keeper grid lies directly on the table plane.
- Revealing a cell changes that tile in place and displays only the observation the game rules permit.
- Placing a flag makes a marker visibly rise from the tile; removing a flag retracts it.
- Hermit reaches out and taps a cell to reveal it or places/removes a marker.
- The same session revision and stable cell identity drive both game logic and spatial presentation.
- Hidden mine truth is never exposed to Hermit's strategy or the presentation layer before the game legitimately reveals it.

The visitor may play, watch Hermit, pause, leave, or return. These games are optional destinations, not forced interruptions to the SURPS-shop/Bunnies introduction.

## Ownership boundaries

| Concern | Owner |
|---|---|
| Companion identity and semantic avatar preference | Hermit |
| Actual rig/asset resolution and activation | Trusted host + Experience/MicroBundle integration |
| Hermit participant strategy, bounded action proposals and narration | Hermit |
| Checkers rules and legal-move adjudication | Hermit's current Checkers domain engine, unless a future host explicitly adopts another single authority |
| Minesweeper rules, mine truth, session state and legal actions | GitHackforFun.Core |
| Minesweeper semantic intent and dispatch | GitHackforFun.UserIO |
| Game session lifecycle, participant identity, authorization, cancellation, deduplication and verification | Trusted host |
| Observer-relative scene representation and frame semantics | Renderer |
| Scene manifestation and backend execution | Visualize |
| Articulated reach/hand pose and rig mapping | Gestures, after the exact public contract is audited |
| Contact/collision and physical outcomes | Physics, where required |
| Camera, table placement, input capture and hit testing | Experience host |
| Canonical scene beats, dialogue, character intent and continuity | StoryBuilder |

Hermit may propose an action and a corresponding semantic gesture. The host/game authority decides whether the action is accepted. Hermit's successful reach/tap animation must be correlated with the accepted result, not merely with the proposal. A denied, stale, cancelled or rejected action must not be presented as a successful move.

## Cross-repository coordination

- [Hermit #20 — Play games together at an embodied 3D tabletop](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/20) tracks the shared Hermit tabletop experience.
- [Hermit #19 — Mine Keeper participant adapter](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/19) tracks Hermit's bounded Minesweeper participant contract.
- [GitHackforFun #8 — Authoritative Mine Keeper host boundary](https://github.com/TrentBest/GitHackforFun/issues/8) tracks the C# game/session integration.
- [GitHackforFun #9 — Immersive Mine Keeper tabletop](https://github.com/TrentBest/GitHackforFun/issues/9) tracks the spatial board projection and presentation handoff.
- [Visualize #62 — Browser-hosted 3D manifestation](https://github.com/TrentBest/TheSingularityWorkshop.Visualize/issues/62) tracks the shared browser presentation path.
- [StoryBuilder #57 — Hermit's Living Field Station encounter](https://github.com/TrentBest/StoryBuilder/issues/57) owns whether and how an optional shared-table game appears in the authored visitor journey.

These are coordination targets, not proof that the full path exists. Consumers must pin exact source revisions and public contract versions before implementing adapters.

## Current implementation and limitations

### Checkers

Hermit has a deterministic local Checkers rules engine and a browser-playable page. The engine owns legal moves, mandatory captures, multi-jumps, promotion and terminal winner detection. Hermit's bounded search selects from legal moves. The current Pages scene presents the table/checkers experience through a raycast-style 2.5D browser presentation; it is not yet the production shared 3D Renderer/Visualize path. The selected semantic avatar preference and offering descriptor contracts exist, but do not prove that production 3D rig assets are available or activated.

### Minesweeper

GitHackforFun's active development branch contains a .NET 10 Blazor WebAssembly Mine Keeper client using the C# GitHackforFun.Core rules and GitHackforFun.UserIO semantic intent/authorization dispatcher. Its current browser session and authorizer are local to that browser. There is no verified remote/session API for Hermit to join or control. Hermit must not duplicate the rules in JavaScript or receive hidden mine truth.

### Shared 3D presentation

Renderer has observer-relative frame contracts; Visualize's proven paths include CPU/SVG artifact output and offscreen GPU evidence. Those are not, by themselves, a browser-hosted interactive 3D table. The shared browser manifestation path is tracked upstream in Visualize #62. Do not introduce a competing renderer or copy a temporary third-party browser engine into production.

## Implemented spatial foundation

`src/tabletop-grid-mapping.js` now provides the provider-neutral `hermit.tabletop-grid.v1` coordinate contract. `createTabletopGridMapping` defines a centered table-local XZ plane, bounded rectangular grid dimensions, and physical table extents. `mapTabletopCell` maps a caller-supplied stable game cell ID and row/column to the center and size of its tile. `resolveTabletopCellAtPoint` maps a table-local hit point back to a row/column, including the outer edge. The mapping is deterministic and independent of camera/world transforms; the host remains responsible for transforming world-space input into table-local coordinates and for applying the table's world transform.

Tests cover square and rectangular boards, stable identity preservation, edge behavior, deterministic results, invalid dimensions and out-of-bounds input. Mapping consumers also reject forged derived cell dimensions, unsupported coordinate frames, non-plain objects and accessor-backed inputs; tile dimensions are recomputed from the validated extents rather than trusted from caller-supplied derived fields. This is a spatial math/identity foundation only: it is not a renderer, scene graph, hit-test provider, game adapter, or browser 3D proof. GitHackforFun must still supply its own authoritative stable cell identity and permitted observation contract.

## Staged acceptance

1. **Implemented foundation:** provider-neutral table-local grid mapping and hit-point resolution (`hermit.tabletop-grid.v1`); deterministic tests pass.
2. Pin the actual Renderer/Visualize browser submission contract and prove a table-plane scene with stable entity/resource identity.
3. Connect Checkers state to the table surface without changing its authoritative rules engine.
4. Establish GitHackforFun's versioned Mine Keeper observation/action/result contract; preserve the C# engine as the only rules authority.
5. Project real Minesweeper observations onto the table, including revealed cells and raised/retracted flags.
6. Correlate Hermit's selected rig and reach/tap choreography with accepted action results.
7. Prove browser interaction and rendered pixels with deterministic tests; separately validate keyboard, touch, reduced-motion, captions/text alternatives and MyVR.
8. Consume StoryBuilder's canonical scene/beat manifest when supplied. Do not invent dialogue, beat IDs, assets or continuity.

A stage is labeled implemented, prototype, blocked or planned according to evidence. A Pages artifact build is not a deployment; a deployed static or 2.5D page is not proof of interactive 3D.

## Governance

Work on development. Preserve development and master. Successful development pushes may publish the verified Pages artifact through the repository's shared deployment workflow. Pull requests remain build-only. No merge, release, NuGet publication, branch deletion, master mutation or unrelated privileged workflow dispatch is authorized by this design document.
