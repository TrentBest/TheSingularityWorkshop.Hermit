# Prepared-world SURPS quest slice

**Status:** additive Hermit-side data contracts implemented on `development`; host composition, SURPS book binding, GUI presentation, and end-to-end quest execution are not yet connected.

## Decision

For the first public quest, Hermit generates an adventure **inside a prepared world derivative**. It does not generate the whole biome, region, or world at quest-creation time.

A prepared-world derivative selects a small, immutable slice of an existing domain artifact. It preserves the source domain/artifact/revision/digest and gives the slice its own derivative identity and revision. Locations retain source-location identities; local axial coordinates are only tabletop presentation coordinates.

This is not a new canonical biome or geography authority. The owning domain remains authoritative for geography and facts. A derivative can select and arrange source locations and declare bounded content slots, but cannot silently create canonical places, actors, or world facts.

## Implemented contracts

### Prepared world derivative

`src/prepared-world-derivative.js` exports:

- `createPreparedWorldDerivative(value)`
- `validatePreparedWorldDerivative(value)`

The version-1 contract pins the source domain, artifact, revision, and SHA-256 digest; identifies the selected source biome and region; defines a bounded list of source-backed locations; declares allowed quest archetypes (`rescue`, `beast`, `mystery`); and provides bounded content slots (`objective`, `encounter`, `landmark`, `prop`, `clue`, `exit`).

It rejects unknown/executable properties, unsupported versions, invalid digests, duplicate derivative/source location identities, duplicate axial coordinates, unknown slot references, unsupported slot kinds, and excessive capacities. The result is deeply immutable.

The module validates a proposed derivative shape; it does **not** fetch or authenticate the source artifact. The trusted host must resolve the exact source revision, verify its digest and domain authorization, and confirm every source biome/region/location identity before accepting a derivative.

### Hex tabletop projection

`src/hex-tabletop-mapping.js` exports:

- `createHexTabletopMapping(input)`
- `mapHexTabletopCell(mapping, cellId)`
- `resolveHexTabletopCellAtPoint(mapping, point)`

It maps stable cell IDs and domain location IDs to a pointy-top axial hex layout on the table-local XZ plane. It returns hex center/vertex coordinates and resolves table-local points back to the mapped stable location. Axial coordinates are not location identities.

The older `src/tabletop-grid-mapping.js` remains available for rectangular grids. The hex mapping is additive and does not change that contract.

## Intended visitor flow

1. Visitor enters the prepared region.
2. Hermit offers a wrapped quest book already grounded in the selected region and SURPS book/view.
3. Visitor opens the book and sees the premise, tone, character setup, and quest objective.
4. Visitor creates a minimal character using the selected SURPS character contract.
5. GUI presents the paper character sheet and top-down hex tabletop.
6. Hermit reveals the player-authorized map and proposes content for declared slots.
7. The host validates contextual intents and asks SURPS to resolve rules where applicable.
8. Accepted transitions update authoritative scenario/world state; GUI refreshes the map and book.
9. A short authored scene or first-person encounter can open when the host already supports it.

The "wrapped quest book" is a presentation metaphor for a ready-to-open, pre-composed scenario package. It should not become a second rules system or a duplicate world database.

## Presentation ownership

- GUI owns the table surface, hex cells, paper book, character sheet, selection, readable text, and contextual action affordances.
- Hermit proposes quest content and explains the current situation.
- SURPS owns roleplaying semantics, selected book/view, character semantics, and rules.
- The domain host owns authoritative geography, state, visibility, authorization, and accepted transitions.
- FSM_UserIO carries semantic intents where integrated; FSM_Execution performs accepted transitions where integrated.
- Renderer and Visualize progressively manifest depth, materials, scene geometry, and spatial transitions. Their full 3D maturity is not a prerequisite for the tabletop-first December 23 quest loop.

## Open gaps

- Bind a real source-pinned biome/region artifact to the derivative validator.
- Create and verify one actual derivative from an existing Workshop domain rather than relying on fixture identities.
- Bind the exact SURPS book/view and campaign/session revision into the quest package.
- Connect the character sheet to SURPS's actual selected-book projection.
- Connect hex selection to host-authorized location observations and semantic intents.
- Implement the wrapped-book presentation and one playable quest end-to-end.
- Adopt ProtocolAi, GrammarAi, and CommandAi through their real APIs at the host/tool boundary; these two JavaScript modules are presentation/data contracts, not substitutes for those packages.
- Keep OpenClaw/model output as proposals. It cannot register tools, grant permissions, adjudicate uncertain rules, or commit domain state.

## Verification

- `tests/prepared-world-derivative.test.mjs` covers source provenance, immutability, duplicate identities/coordinates, bounded slots, unsupported values, and executable-property rejection.
- `tests/hex-tabletop-mapping.test.mjs` covers stable location mapping, pointy-top geometry, point-to-cell resolution, missing cells, duplicate identities, and bounded input rejection.
- The tests run as part of the repository's existing `node --test tests/*.test.mjs` verification workflow.

Related: [Hermit #24 — first bounded SURPS quest and spatial authoring proof](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/24).


## GUI consumer integration contract (December 21 investigation)

The GUI repository already provides the correct world-surface boundary. Hermit should consume these existing contracts rather than create a parallel table/surface/input system:

- `GuiWorldSurface` identifies a stable presentation surface, semantic content root, coordinate space, pose, and finite dimensions. It is a placement descriptor, not a scene object, renderer, hit test, or input device.
- `GuiWorldSurfaceTargetBinding.TryCreate(...)` binds a host-reported target identity to the exact immutable `GuiNode` tree declared by that surface. The host still owns the physical hit test, current-tree revision check, authorization, and stale-binding invalidation.
- `GuiWorldSurfaceTargetBinding.CreateIntent(...)` creates a semantic `GuiInteractionIntent` carrying the target and surface identities. It does not prove a spatial hit or authorize the operation.
- `BlazorGuiRenderer.RenderWithValueDispatcher(...)` is the existing host callback seam for typed control values and rerender lifecycle.
- `BlazorGuiRenderer.RenderWithHostedSurface(...)` lets the host provide a Visualize/canvas/other presentation for a GUI viewport without moving scene execution into GUI.

Source inspected on GUI `development`:
- `src/Core/GuiWorldSurface.cs`
- `src/Core/GuiWorldSurfaceTargetBinding.cs`
- `src/Blazor/BlazorGuiRenderer.cs`

Cross-repository consumer work is tracked by [GUI #110 — interactive world-space GUI workstation and display showcase](https://github.com/TrentBest/TheSingularityWorkshop.GUI/issues/110). That issue already covers scene attachment, host hit testing, FSM_UserIO input, focus/capture/cancel, authorization, acknowledgement, refreshed manifestation, lifecycle, and 2D fallback.

**Important adapter gap:** this inspection verifies the world-surface and interaction contracts, not a ready-made semantic hex-cell control or a Hermit-to-GUI runtime dependency. No hex-specific GUI builder or renderer behavior is claimed. The next consumer step must either compose hexes from GUI semantics actually supported by the selected adapter or coordinate a small GUI-owned semantic map/cell addition with GUI #110. A Hermit-owned custom renderer or duplicate input/authorization path is not an acceptable shortcut.

## Domain-source investigation

The current candidate survey found a real authored battlespace in [Experiences Castle Siege](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/tree/development/experiences/CastleSiege):

- `castle-siege-battlespace.example.json` pins content revision `0.1.0-alpha.1`, coordinate frame `castle-siege.world`, and stable authored object IDs including `terrain.main`, `castle.west-wall`, `target.west-wall.core`, and `apparatus.siege-engine-01`.
- The content contract explicitly describes these as authored bounds and stable object identities, not a terrain/biome graph or a Physics collision contract.
- Its tabletop rules core is a separate deterministic abstract siege game, not the selected SURPS adventure.

This is useful evidence that the Workshop already has source-backed authored world content, but it is **not yet a valid prepared quest region**: it does not declare traversable location identities, quest affordances, or a region/biome topology. Do not coerce those object IDs into fake locations or claim that Castle Siege supplies the SURPS region. A suitable source domain must expose the required geography/topology, or its owning Experience must author that content under its own identity/revision before Hermit derives a quest slice.
