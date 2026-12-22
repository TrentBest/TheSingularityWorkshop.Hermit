# Hermit as an inhabited environment

## Decision

The primary Hermit experience is not a long web page with a character section at its top. It is a persistent, full-viewport environment in which Hermit and the visitor share the same presented space. The browser page is the host shell; it should not be the experience's organizing metaphor.

The existing scrolling page remains useful as documentation, an accessible fallback, and a place to inspect the engineering proof. It should no longer define the primary encounter.

## Experience model

- **Hermit is continuously present.** His presence is anchored in the environment while scene content, tools, and supporting panels change around him. He is not a banner that disappears when the visitor scrolls.
- **The scene is the home surface.** The visitor enters a place, sees Hermit in that place, and can look around, approach scene objects, select them, or speak. Scene interaction is primary; forms and technical controls are contextual tools.
- **Conversation belongs to the space.** Speech, typed conversation, gaze, attention, silence, interruption, and task narration share one conversation/session model. A chat transcript may be available, but it is not the whole environment.
- **Tools are places or temporary work surfaces.** Inspection, creation, documentation, settings, and diagnostics open as contextual panels or destinations without replacing the encounter or losing scene context.
- **Continuity is explicit.** Session context records the current scene revision, selected/focused entity, recent visitor intent, active task, and verified outcomes. Session context is bounded and host-scoped; it must not be described as durable personal memory unless a real persistence service is connected.
- **Awareness is evidence-based.** Hermit may react to selection, focus, pointer proximity, scene changes, and host events only when those signals are actually supplied. The interface must distinguish observed facts, inferred intent, and unknown state. No fabricated perception.
- **Embodiment is a layered contract.** Presentation owns rendering and expression; Gestures owns posture/pose/motion procedures and evaluation; Physics owns physical state and outcomes; the host owns lifecycle, permissions, and authoritative environment state. Hermit coordinates these contracts without impersonating their owners.

## Primary layout

**3D requirement (2026-12-12):** the primary scene must use a true perspective 3D renderer with world-space geometry, depth, camera movement and spatially anchored interaction. CSS perspective, raycast-style 2.5D, flat stages, billboards and DOM character cards do not satisfy the primary route. See [the implementation brief](HERMIT_3D_PAGES_BRIEF.md) and [issue #14](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/14).

**December 23 quest-slice presentation decision:** the overall Hermit primary-environment 3D direction above remains intact. The first bounded SURPS quest is a deliberately scoped tabletop-first Experience mode, not a replacement for the 3D primary environment and not a claim that a flat DOM stage satisfies the 3D requirement. GUI owns the diegetic table, paper quest book, character sheet, top-down hex map, readable labels, selection, and contextual controls. This lets the quest loop become playable while Renderer and Visualize continue to mature. A first-person scene can be entered where an existing host already supports it, but the P0 quest loop does not depend on complete 3D manifestation of every map cell. See [Prepared-world quest slice](PREPARED_WORLD_QUEST_SLICE.md) and [Hermit #24](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/24).

The initial browser implementation should use a full-viewport application shell with three persistent concepts:

1. **World surface:** the largest area, showing the active room/scene and its objects. It supports camera movement and object focus as the renderer evolves.
2. **Hermit presence:** an always-visible embodied anchor in the scene, not a detached card. The character's scale and position should feel grounded relative to scene objects. The primary public Pages introduction now requires a true perspective 3D environment and a world-space 3D Hermit representation. A 2.5D/illustrated environment may remain as a clearly labelled prototype or accessible fallback, but it cannot satisfy the primary-experience acceptance gate. This is a rendering requirement, not a claim that Physics or physical embodiment is integrated.
3. **Context rail:** compact, collapsible access to conversation, current task, selected object, tools, and documentation. It must not consume the world surface by default or turn the experience into a dashboard.

The shell must fit the viewport without requiring page scrolling for the core encounter. On narrow screens, the world remains primary and the context rail becomes a sheet or focused overlay. Keyboard navigation, screen-reader labels, reduced-motion behavior, and a usable no-audio path are required.

## Interaction loop

1. The host supplies an initial, versioned scene observation and the capabilities available in this environment.
2. Hermit arrives in the scene and acknowledges the visitor without pretending to know more than the host supplied.
3. Visitor attention and scene interactions produce explicit focus/selection events.
4. Hermit can acknowledge a meaningful change, ask a clarifying question, or propose an action.
5. Host policy authorizes or rejects each operation; domain systems execute their owned behavior.
6. Hermit narrates progress from actual lifecycle events and reports only verified outcomes.
7. The session context is updated with the new scene revision and the interaction can continue naturally.

A conversation interruption and cancellation of an already-dispatched host operation remain separate operations. A future cancellation path must be defined by the adapter and reconciled against the environment before the interface claims cancellation.

## Phased implementation

### Phase 1 — Stop treating the document as the experience
- Create a full-viewport shell and make the scene the default home surface.
- Keep Hermit's presence anchored while secondary surfaces open and close.
- Move long-form explanations, neural-network lessons, architecture maps, and detailed controls out of the primary encounter and into explicit Workshop destinations.
- Preserve the current accessible page as a fallback until the new shell passes its acceptance checks.

### Phase 2 — Shared attention and context
- Define versioned host events for scene entered/changed, entity focused/selected/deselected, visitor attention, and task lifecycle.
- Maintain bounded session context with provenance and revision checks.
- Make Hermit respond to meaningful context changes rather than every pointer movement.
- Resume naturally after an interruption using the last verified state.

### Phase 3 — Embodied movement
- Replace the detached portrait with a scene-grounded representation.
- Integrate Gestures for pose and motion procedures and Physics for authoritative movement, collision, reachability, and physical outcomes.
- Keep animation proposals distinct from executed movement and verified physical state.
- Support idle behavior and small autonomous acts only within host-granted scope and explicit resource limits.

### Phase 4 — Real conversation and continuity
- Connect a live conversation provider through a host-owned adapter.
- Give the conversation model scene observations and bounded session context, not arbitrary browser state.
- Define persistence, identity, consent, retention, and deletion semantics before claiming long-term memory.
- Keep typed conversation available as a first-class fallback.

## Acceptance criteria for the primary encounter

- Initial load presents a full-viewport inhabited scene, not a document introduction followed by a playground.
- Hermit remains visible and contextually anchored while the visitor opens tools, documentation, and conversation.
- Core scene interaction does not require scrolling.
- Selecting or focusing a real scene entity updates Hermit's attention and the selected-entity context.
- Scene changes and task events update the same session context with source and revision.
- Hermit does not claim to see, hear, move, remember, or complete anything unless the corresponding host/domain evidence exists.
- Host approval and domain ownership boundaries remain intact.
- The legacy document/fallback remains reachable and usable.
- Desktop, narrow viewport, keyboard-only, reduced-motion, and no-audio paths are tested.

## Current reality

The current Pages experience has a front-facing SVG character, local gaze response, speech synthesis/optional recognition, deterministic fixture intent routing, a schematic object scene, and verified task lifecycle narration. It is still a scrolling document with a detached character panel, local fixture objects, and no live model, 3D scene, Physics integration, or Gestures integration. This decision records the intended architectural change; it does not claim those integrations already exist.


## Host scene observation contract

The inhabited Workshop now exposes a deliberately narrow browser event boundary. A host may dispatch `hermit:host-observation` with a detail object matching `hermit.scene-observation.v1`:

```js
window.dispatchEvent(new CustomEvent("hermit:host-observation", {
  detail: {
    schema: "hermit.scene-observation.v1",
    source: "host",
    revision: 12,
    kind: "entity-focused",
    entityId: "workbench",
    observedAt: new Date().toISOString()
  }
}));
```

The adapter delegates to the pure `src/hermit-scene-observation.js` validator, which accepts only host-sourced events, strictly increasing positive integer revisions, recognized event kinds, parseable observation timestamps, and entity identifiers in the current scene allowlist. The validator is covered by executable Node tests for forged sources, malformed timestamps, unknown entities/kinds, and stale or fractional revisions. Accepted events are re-emitted as `hermit:host-observation-accepted`; rejected events produce a generic rejection event without forwarding untrusted payload data. Hermit's world session keeps the host revision separately from its local presentation revision.

This is an integration seam, not proof that a real host is connected. The current page does not manufacture host observations, and browser-side event validation is not an authorization boundary. A production host must authenticate its own event source and enforce permissions server-side. The current allowlist is intentionally small and must be extended alongside the scene/entity contract, not bypassed with arbitrary object identifiers.


## Adaptive embodiment and music (planned integration)

Hermit is the persistent character identity; a shell, avatar, skeleton, mesh, or physical rig is a replaceable presentation target. The name is intentionally crab-inspired: Hermit can change shells. A host selects the active rig and exposes the semantic expressions it can support. Hermit requests intent such as `greet`, `attend`, or `dance`; the host/rig adapter maps that intent onto the current embodiment. No code in Hermit's identity or conversation layer may assume a crab skeleton, fixed bone names, a particular avatar format, or even a humanoid body.

The first provider-neutral contract is in `src/hermit-embodiment.js`. It defines a stable Hermit identity, validated semantic expression requests, and an adapter that asks the host for its active rig. Unsupported expressions are reported as unsupported; host lookup/submission failures are returned as bounded failure states without leaking host exception details. A `submitted` result means only that the host adapter accepted the request—it is not evidence that an animation played or physical movement occurred. The owning host must report and verify those outcomes separately. This is a request boundary, not a Gestures or Physics implementation.

Music is a future sensory input, not a hard-coded dance trigger. A trusted host/audio-analysis adapter may provide a compact `hermit.music-observation.v1` feature summary (energy, groove, confidence, optional BPM, timestamp, and monotonic source revision). Hermit evaluates the evidence and may respond with an `attend` or `dance` expression. When the combined energy/groove/confidence score crosses the policy threshold, the semantic response includes **“DANCE PARTY!!!!!!!”**. The stateful policy in `src/hermit-music-response.js` enforces strictly increasing host revisions and deliberately consumes analyzed features rather than raw audio; it does not access a microphone itself.

This is intentionally backburner work. The current Pages character does not hear music, dance, select arbitrary rigs, or have a live host/audio pipeline. The modules establish testable contracts only. A real implementation still needs host consent and audio permissions, audio feature extraction, event lifecycle/revision handling, Gestures mappings, Physics-backed movement where applicable, and rig-specific presentation adapters. Music reactions must be opt-in and controllable, with a quiet/no-audio path.
