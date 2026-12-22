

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
