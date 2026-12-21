# Music Shop companion integration

**Status: destination exists as a SingularitySFX development Pages preview; Hermit's live companion integration and authored scene are pending.**

- Destination: [SingularitySFX Music Shop experience](https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX/blob/development/docs/MUSIC_SHOP_PAGES_EXPERIENCE.md)
- Narrative authority: [StoryBuilder #70](https://github.com/TrentBest/StoryBuilder/issues/70)
- Companion continuity: [Hermit #22](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/22)
- Host-neutral companion contract: [Hermit #21](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/issues/21)

## Intended role

Hermit is the Music Shop's steward and creative guide. He should welcome visitors, orient them to the instrument stations and recording booth, suggest approachable experiments, explain the current recording workflow, and help turn a visitor's experiment into a field note, tutorial, script, or CreatorNetwork draft.

This is a companion role, not a second SFX engine or a static chatbot panel. The visitor should be able to ignore Hermit and explore the instruments independently.

## What exists today

SingularitySFX documents a development Pages preview with:
- browser-generated reference tones for guitar, piano, drums and synth;
- visitor-activated audio controls;
- microphone permission requested only after the visitor chooses Record;
- local recording playback and download;
- no remote audio upload or durable recording retention.

These are browser-side reference interactions. They are not proof of the production .NET SFX audio/device path. Hermit's current role in this destination is static guidance, not live conversation, action dispatch, or authenticated CreatorNetwork publication.

## Ownership and integration path

1. StoryBuilder #70 authors the canonical arrival, steward/guide beats, optional instrument experiments, and continuity hook using the existing authored-scene/beat v1 contract.
2. Hermit consumes the exact authored manifest through `src/storybuilder-scene-beat-consumer.js`; it does not mint scene or beat identities.
3. Hermit's `hermit.companion-travel.v1` relationship determines whether the visitor wants Hermit to accompany them. It does not grant microphone, audio, filesystem, or publication capabilities.
4. SingularitySFX and the active host own instrument behavior, recording lifecycle, permission prompts, cancellation, and device access.
5. Hermit may prepare an evidence-linked creator draft. CreatorNetwork owns creator identity, immutable revisions, rights/provenance declarations, and publication; host confirmation remains authoritative.

## Acceptance gates

- [ ] StoryBuilder publishes the exact authored-scene/beat v1 manifest, source revision and manifest-byte digest.
- [ ] Hermit validates and consumes the selected scene revision without rewriting its canonical identities.
- [ ] The destination host supplies only explicitly authorized capabilities; unavailable or denied capabilities fail closed.
- [ ] Guidance accurately distinguishes browser reference tones and local recording from production audio and remote publication.
- [ ] Any creator handoff targets an exact reviewed draft revision and preserves CreatorNetwork's authority.
- [ ] Tests and Pages evidence identify the exact source revisions and clearly label what remains a prototype.

No duplicate media store, narrative canon, renderer, audio engine, identity system, or host execution authority belongs in Hermit.
