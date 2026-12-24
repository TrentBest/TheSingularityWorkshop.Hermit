# Creator draft: The First HO Run

**Status:** private-by-default working draft; not a published episode, not a recording, and not evidence of a live Hermit session.  
**Primary Experience:** [Model Railway — First HO Run](https://trentbest.github.io/TheSingularityWorkshop.Experiences/model-railway/)  
**Narrative owner:** StoryBuilder ([#68](https://github.com/TrentBest/StoryBuilder/issues/68))  
**Collaboration / production owner:** Hermit ([#26](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/26), [#13](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/13))  
**Creator revision / rights / publication owner:** CreatorNetwork ([#11](https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/issues/11))

This is the first source-grounded editorial treatment for the trainset. It is deliberately honest about the difference between an implemented capability, a proposed next step, and a future ambition. It should be revised from an actual creator/Hermit session once the host can expose the live Experience observations and tool results.

## Working title

**Take the Throttle — A Tiny Railway Starts Moving**

## Logline

A small HO table becomes a railway when a diesel, a boxcar, and a caboose begin their first lap. The creator and Hermit inspect what is real, decide what the railway should become next, and turn the build itself into an explorable story.

## Opening narration — draft

> Every railway begins with a little bit of ambition, a little bit of track, and the question: will the train actually go?
>
> This one starts on a table two-point-four metres long and one-point-two metres wide. One oval. One diesel. A boxcar. A caboose.
>
> It isn't a continent yet. It isn't a freight empire. It's the first honest test: can we give this little railway a throttle, ask it to move, and watch it make another lap?
>
> I'm Hermit. I'll help you dream up what comes next. But first, let's see what we've actually built.

## Episode / Experience beats

### 1. The table

**Visual intent:** reveal the bounded HO table and the oval from a readable overview. Let the viewer identify the locomotive and two trailing vehicles before introducing controls.

**Grounded facts:** the starter layout is authored as a 2.4 m × 1.2 m table, a closed oval route, nominal 16.5 mm HO gauge, and a three-vehicle consist: diesel locomotive, boxcar, caboose.

**Creator prompt:** “Do we want this to become a quiet branch line, a busy switching yard, or a little freight route with somewhere to go?”

### 2. The first command

**Visual intent:** show the throttle, direction and stop controls as instruments, then show the train responding.

**Grounded facts:** the browser player creates a deterministic train controller, exposes start/stop/throttle/direction controls, advances bounded simulation steps, and submits vehicle poses through the Workshop Visualize browser runtime.

**Truthful qualification:** this first motion model is host-side kinematics. It is not yet Physics-owned traction, wheel/rail contact, braking curves, electrical pickup, or derailment simulation.

### 3. Look closer

**Visual intent:** linger on the rails, sleepers, locomotive body, bogies, wheels and couplers. Make the difference between parametric geometry and a verified manufacturer product understandable.

**Grounded facts:** the current starter meshes are parametric visualization assets. The layout contract explicitly distinguishes synthetic geometry from manufacturer-specific product specifications.

**Creator prompt:** “Should we keep this simple oval as our test circuit, or plan a more interesting route once the track-piece catalogue can support it?”

### 4. Choose the next railway

**Visual intent:** present alternatives as proposals, not pre-approved construction:
- keep the oval and improve its visual joins;
- plan a figure-eight with a genuine grade-separated crossing;
- plan an over-under double oval with explicit elevation and clearance.

**Authority:** Experiences validates track topology, placement, geometry and clearance. Hermit explains and proposes. The visitor chooses. No proposal becomes committed layout state without explicit approval.

### 5. The making-of

**Visual intent:** show the real creative process: inspect, compare, propose, validate, revise, approve. Preserve rejected alternatives and why they were rejected.

**Production rule:** this episode is a derivative of the playable ModelRailway Experience. It does not replace the Experience, and this draft must not imply that recording, capture, final rendering, or publication has occurred.

## Source ledger

| Claim used in this draft | Source of truth |
|---|---|
| Table dimensions, starter oval, HO gauge and three-vehicle consist | [starter layout source](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/blob/development/experiences/ModelRailway/layout/model-railway-starter-layout.mjs) |
| Controller commands and bounded deterministic motion | [train controller source](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/blob/development/experiences/ModelRailway/layout/model-railway-train-controller.mjs) |
| Kinematic boundary, mesh/scene maturity and Visualize browser player | [layout and scene contract](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/blob/development/experiences/ModelRailway/layout/README.md) |
| Current visitor-facing controls and stated limitations | [First HO Run page](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/blob/development/docs/site/model-railway/index.html) |
| Next layout choices and their acceptance constraints | [Experiences #96](https://github.com/TrentBest/TheSingularityWorkshop.Experiences/issues/96) |
| Railway arrival, cab and freight-yard narrative | [StoryBuilder #68](https://github.com/TrentBest/StoryBuilder/issues/68) |

## What this draft does not claim

- No live Hermit-to-Experiences adapter or host-authorized railway command path is proven by this document.
- No actual user/Hermit session, screen recording, voice recording, or video production is claimed.
- No Physics-owned train dynamics are claimed.
- No manufacturer-specific track or rolling-stock identity is inferred from the parametric starter geometry.
- No real product prices, availability, partnerships, historical claims, or image rights are invented.
- No creator review, CreatorNetwork revision, or publication has occurred.

## Next production pass

When the host exposes a revision-bound read-only ModelRailway observation, Hermit should create a session journal with:
1. exact Experience revision and observed train/layout state;
2. creator intent and alternatives considered;
3. tool requests and host-verified results;
4. Experiences validation diagnostics;
5. creator approvals and committed revision IDs;
6. narration/shot proposals linked to those records.

StoryBuilder should then author the canonical scene/beat record for the actual session. CreatorNetwork can receive the exact reviewed draft and its provenance after creator review and explicit authorization.
