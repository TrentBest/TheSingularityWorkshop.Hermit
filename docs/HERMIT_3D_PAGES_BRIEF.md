# Hermit 3D first-contact experience brief

**Status:** required direction; implementation not yet complete.  
**Owner:** Hermit.  
**Narrative authority:** StoryBuilder.  
**Primary navigation:** first-person (FPS).

## Why the current experience is insufficient

The current root route redirects to `first-person.html`. That page is a browser canvas raycast-style 2.5D portrayal with a hand-drawn Hermit character cue and a DOM checkers overlay. It establishes useful movement, look, approach, sit, play and stand interaction, but it is not a true 3D world. The separate .NET WebAssembly embodied-reach lab demonstrates a deterministic two-joint planar kinematic controller; it is not a 3D body, locomotion system, or integrated scene. Neither exhibit satisfies the new primary Pages requirement.

## Experience promise

The visitor does not browse a Hermit webpage. The visitor enters the Workshop and meets Hermit in a shared spatial environment. The scene should create a lasting impression through scale, craft, warmth, intelligence and meaningful interaction—not shock tactics or cheap horror.

The first encounter should communicate three things without a conventional marketing page:

1. Hermit is present as an embodied character in the same world as the visitor.
2. Hermit can attend to real visitor interaction and collaborate on a task, while accurately distinguishing observation, inference and unknown state.
3. Hermit is an orchestrator of capabilities and creative work, not merely a chat interface or an omnipotent agent.

## Opening sequence (pending StoryBuilder canon)

1. **Threshold:** enter a fully navigable Workshop with a strong sense of depth, scale, material, lighting and spatial audio. The environment itself is the introduction.
2. **Awakening:** scene elements respond to real input and host-confirmed observations. No fabricated awareness or invisible sensor claims.
3. **First contact:** Hermit is revealed in world space, with a readable silhouette, posture, idle motion and grounded attention cues. A temporary procedural 3D proxy may be used during development, but it must be clearly labelled as a proxy and cannot be the final character treatment.
4. **Invitation:** Hermit invites the visitor to approach a shared table. The checkers board is physically situated in the scene; joining, playing and leaving are spatial interactions. Keep `src/checkers-game.js` as the authoritative rules engine.
5. **Possibility:** spatial work surfaces hint at making, narration, learning and environment interaction. Each demonstration labels live implementation, deterministic fixture, simulation and planned integration accurately.
6. **Continuity:** visitor can replay, return to the Workshop, or follow a relevant ecosystem destination.

StoryBuilder issue [#48](https://github.com/TrentBest/StoryBuilder/issues/48) requests the canonical, versioned scene/beat plan and continuity decisions. Hermit implements the accepted plan; it does not invent competing canon.

## Technical direction

- Use a true perspective 3D renderer: WebGL or a source-backed Renderer/Visualize integration. A raycast corridor, 2.5D billboard world, CSS perspective stage, or flat illustration does not pass.
- Use world-space geometry and depth, a perspective camera, material/lighting treatment, spatially anchored objects and interaction affordances.
- Support desktop keyboard/mouse and touch navigation; pointer lock remains optional and escapable.
- Establish collision/bounds and world-space focus/interaction checks. Physics owns physical outcomes if and when integrated; a browser collision proxy must be labelled as such.
- Render Hermit as world-space 3D geometry/rig. Gestures owns motion procedures/evaluation; Physics owns physical state; Renderer owns rendering; Visualize owns its visualization domain. Hermit coordinates but does not impersonate these owners.
- Keep the scene full viewport. Contextual conversation, task and evidence surfaces should be compact, collapsible and diegetic rather than a dashboard.
- Provide skip/replay, reduced-motion behavior, captions, keyboard access, mobile controls and a no-audio path to all essential meaning.
- Respect explicit consent for audio input/output and any capture. No automatic microphone or screen capture.

## Reference implementation and boundaries

[FSM_UserIO BLACKOUT PROTOCOL](https://github.com/TrentBest/FSM_UserIO/blob/development/docs/demos/blackout-protocol.html) is the technical reference for a custom WebGL first-person renderer, camera movement, world-space prompts, scene progression and inspectable interaction traces. Its mission fiction, hostile tone, content and narrative are not Hermit's story and must not be copied. FSM_UserIO remains the semantic input/output contract owner; the demo is not a runtime dependency.

The Hermit .NET WebAssembly embodied-reach exhibit is a separate proof of bounded planar kinematics and NeuralNetworks proposal evaluation. It must not be presented as a 3D avatar or live connection to the Pages shell.

## Ownership

| Domain | Owner |
|---|---|
| Goals, capability orchestration, interaction/session semantics, technical truth | Hermit |
| Canon, beats, character intent, continuity, destination placement | StoryBuilder |
| Source-neutral semantic interaction contracts | FSM_UserIO |
| Rendering and scene presentation | Renderer |
| Visualization and authored visual artifacts | Visualize |
| Pose/motion procedures and evaluation | Gestures |
| Physical state, collision and physical outcomes | Physics |
| Lifecycle, permissions, authoritative observations and execution | Host / FSM_Execution |
| Human review, creative direction and publication authorization | Visitor / repository owner |

## Acceptance gates

- [ ] Root route opens the true 3D first-contact scene; old 2.5D entry is no longer the primary experience.
- [ ] Automated validation confirms a WebGL context and perspective camera path.
- [ ] Scene uses world-space geometry with visible depth, camera movement and spatially anchored interactables.
- [ ] Hermit has a world-space 3D body/rig; no flat portrait, billboard or DOM mascot.
- [ ] Visitor can approach Hermit and the table; focus and interaction prompts reflect actual scene state.
- [ ] Collision/bounds prevent traversal through solid room geometry.
- [ ] Checkers behavior remains authoritative and existing game tests pass.
- [ ] Cinematic matches an owner-reviewed StoryBuilder plan revision.
- [ ] Skip/replay, reduced motion, captions, keyboard/touch access and no-audio comprehension pass.
- [ ] Live, fixture, simulated and planned capabilities are distinguished in-scene and in documentation.
- [ ] Exact-source Pages artifact and automated tests pass; desktop and mobile manual inspection is recorded.
- [ ] Deployment remains behind the existing explicit manual gate. No automatic release, publication, or master mutation.

## Delivery sequence

1. Receive StoryBuilder's canonical scene/beat plan.
2. Audit BLACKOUT PROTOCOL as a renderer/input reference and inspect Renderer/Visualize contracts for supported reuse.
3. Build an isolated true-3D Workshop scene vertical slice and automated renderer/input tests.
4. Bring Hermit's 3D character representation and the checkers table into world space.
5. Add cinematic beats, diegetic context, captions, mobile controls and accessibility paths.
6. Align README, architecture, Pages and capability documentation with exact implementation evidence.
7. Build and inspect the exact Pages artifact. Do not deploy until the artifact and manual review satisfy the gates.
