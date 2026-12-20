# Hermit traveling companion continuity

**Status: implemented data contract; production cross-Experience manifestation is not yet connected.** See [Hermit #22](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/22).

## The promise

After a visitor first meets Hermit, he is their companion across the Workshop—not an NPC confined to the Hermit repository. When that visitor enters an Experience they have never visited, the destination can still resolve Hermit's presence from the portable relationship state.

The first meeting defaults the travel preference to follow. The visitor can pause or resume his presence without erasing the relationship. A local scene dismissal is not the same as forgetting the companion.

## Implemented contract

`src/hermit-companion-travel.js` defines the immutable `hermit.companion-travel.v1` data contract:

- stable identity `hermit`;
- relationship state `unmet` or `met`;
- first encounter reference (canonical Experience ID + encounter ID);
- explicit `follow` / `paused` travel preference;
- monotonic revision for host-owned compare-and-swap persistence;
- deterministic presence eligibility for any destination Experience.

The presence resolver intentionally does not ask whether the destination was previously visited. That is the key behavior: after meeting Hermit once, the visitor can encounter him in a new repository/Experience. The resolver returns an eligibility decision only; it does not instantiate a character, load an avatar, place a rig, execute dialogue, or grant capabilities.

## Ownership boundaries

- **Hermit** owns stable companion identity, relationship semantics and travel preference.
- **Experiences** owns canonical session/Experience identity and must coordinate the visitor journey projection; Hermit does not define a competing session manifest.
- **StoryBuilder** owns authored first-contact, arrival/recognition beats, character intent and continuity.
- **Destination host / Experience** owns local presence, placement, lifecycle, consent, policy, budgets and presentation.
- **Renderer / Visualize / Gestures / Physics** own their existing shared manifestation, motion and physical responsibilities.
- **Authenticated host continuity service** owns durable owner-scoped storage, synchronization, retention, export/deletion and conflict resolution.

The profile contains no owner claim, device ID, session token, avatar asset URL, runtime rig handle, executable content, secret, or capability grant. A host must persist it using the existing continuity protocol/service and atomic revision checks. The existing continuity store is process-local demo memory; it is not durable production sync.

## Visitor journey and ambient echoes are separate

The broader Workshop journey can also make previously encountered content eligible for optional ambient echoes: Bunnies may appear in the Arena; Economy's slot machine or shell-game activity may surface in a sensible location. This is not implemented by this companion contract.

Source Experiences own simulation truth and must publish exact, provenance-bound, versioned data/artifact offerings. Destination Experiences decide compatibility, narrative fit, placement, performance and safety. They resolve content through the canonical Experiences → Repository → FSM_COS path. A cameo must not clone source simulation logic or import arbitrary repository code. A visitor journey record is not permission to spawn or control anything.

## Current limits

- No production durable companion profile store or account synchronization is claimed.
- No canonical visitor-journey/ambient-echo schema has been approved by Experiences yet.
- No automatic cross-repository Hermit avatar/rig loading or StoryBuilder arrival-beat activation is connected.
- No Bunnies, Economy or Arena ambient offering is currently wired by this contract.
- Pages may demonstrate the state transition, but a visual demo is not proof of host runtime integration.
