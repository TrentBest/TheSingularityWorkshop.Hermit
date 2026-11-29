# Environment-first Hermit demonstrations

## Visitor flow

The first meaningful choice is the environment, not the avatar. The selected environment supplies the scene's objects, context, available forms, and authored demonstration. Only after a world is chosen does the form selector become active. The visitor can then choose among the forms supported by that environment.

## Initial environments

| Environment | Available Hermit forms | Purpose |
|---|---|---|
| Woodland chicken coop | Fox, Dog | Demonstrate a fox navigating cover, attending to chickens, proposing a grab/carry, clearing a sleeping dog, and leaving |
| Snake terrarium | Snake | Demonstrate constrained habitat exploration, tunnel traversal, and resting |
| Workshop room | All eleven forms | Preserve the general-purpose Workshop and form-specific toy shelf |

The environment catalog is src/hermit-environment-catalog.js. Environment objects have stable IDs and descriptive roles. Demonstration steps have stable IDs, visitor-facing descriptions, and semantic gesture intents. createEnvironmentDemonstration is a bounded, resettable sequence; it does not execute Physics or claim task completion.

## Woodland coop storyboard

1. Approach through tall grass (low-prowl).
2. Observe the coop and attend to a chicken (orient-and-attend).
3. Propose taking/carrying a chicken (reach-and-grasp).
4. Clear the sleeping dog (jump-clearance).
5. Leave along the woodland path (carry-and-trot).

The page provides a step-by-step preview. Its simple position changes are authored presentation cues to communicate the intended behavior and gesture sequence. They are not a skeletal animation system, learned policy, physical grasp, collision test, or evidence that an action succeeded. The UI explicitly calls this an authored preview.

## Domain ownership and next integration

- Hermit selects goals and proposes semantic actions.
- Gestures must map semantic intents to the active rig's valid motion procedures and evaluate the resulting motion.
- Physics must own contacts, collision, grasp/carry outcomes, and scene-state changes.
- Environment host owns the authoritative scene, object state, action permissions, and observation revisions.
- Renderer presents observed state and clearly labeled preview cues; it must not invent physical outcomes.

The next vertical slice is to replace the authored motion cues with a real host-backed sequence: observe the environment, resolve the fox rig's supported Gestures procedures, authorize each consequential action, execute through Physics, and advance the storyboard only from authenticated observations. The sleeping-dog clearance should be the first measurable obstacle test. The chicken interaction should follow only when grasp/carry mechanics are actually supported.

## Review checklist

- [ ] Select Woodland chicken coop before selecting a form.
- [ ] Confirm only Fox and Dog are offered there.
- [ ] Confirm the fox illustration appears after selecting Fox.
- [ ] Step through all five beats and inspect the scene cues and gesture labels.
- [ ] Reset and replay the demonstration.
- [ ] Select Snake terrarium and confirm only Snake is available.
- [ ] Select Workshop room and confirm all eleven forms remain available.
- [ ] Verify the page never reports the preview as a Physics/Gestures completion.
