# Hermit consumer: SURPS shop-to-table StoryBuilder scene

Hermit's Creator Workbench consumes the authored proposal at `assets/surps-shop-to-table-hermit.v1.json`. The exact source is pinned to StoryBuilder development commit `ad2fe58f0c7007273a881456457c581e6fa6c2ae`.

The browser panel uses the shared strict `loadHermitStoryBuilderSceneManifest` consumer. It validates the exact v1 field set, UUIDs, contiguous authored order, alternatives, proposal state, and media boundary, then computes SHA-256 over the exact response bytes. It renders all ten authored beats as a read-only proposal.

## Authority boundaries

- SURPS owns its catalogue, dice adjudication, tabletop state, and any future basket or simulated checkout.
- A dice animation is not a rules adjudication.
- Local tabletop staging is not a durable basket, purchase, entitlement, or campaign activation.
- The inspected shop revision does not establish an authoritative basket or checkout path. The Digiten handoff remains conditional.
- Beat 9's post-checkout transition requires authoritative host evidence for a committed simulated receipt bound to the exact presented basket. Dialogue, animation, local state, or a generic success flag are insufficient.
- Beat 10 proposes a private, reviewable CreatorNetwork draft only after that receipt gate. It never publishes. Without receipt evidence, a separately labelled pre-checkout field note is the only appropriate alternative.

## Verification

`tests/hermit-surps-shopping-vlog.test.mjs` validates the ten-beat contract, digest/source pin, proposal-only/media-free state, receipt evidence wording, and rejection of an invented root checkout flag. Pages assembles the manifest and panel from `assets/`, audits their local references, and keeps test fixtures out of the public artifact.

This is an authored scene consumer, not a live SURPS runtime adapter. It does not observe catalogue selections, dice outcomes, tabletop staging, basket, checkout, receipt, recording, or publication events. Those integrations require host/domain contracts and evidence from the owning systems.
