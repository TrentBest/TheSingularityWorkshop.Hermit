# Hermit bounded research adapter

## Purpose

The first creative-session research seam is a host-injected adapter, not a browser tool granted to the model. Hermit can request a bounded search and receive a small, display-safe list of references. The host remains responsible for network access, credentials, provider selection, source rendering, attribution, retention and any media licensing decision.

## Executable contract

`src/hermit-research.js` exports:

- `createHermitResearchAdapter({ search, maxResults, now })` — requires a host-owned search function and returns a frozen adapter with `research(query, { signal })`.
- `normalizeHermitResearchResults(results, options)` — converts untrusted provider records into frozen source snapshots.

The adapter passes the host search function only a trimmed query, a bounded result limit (1–8), and the optional cancellation signal. Queries are limited to 240 characters. Search results are limited to 25 input records and at most 8 returned references.

Each accepted reference contains:
- Stable per-response ID.
- Bounded title and optional text snippet.
- HTTPS source URL and source name.
- Host-recorded retrieval timestamp.
- Optional HTTPS preview URL.

Duplicate source URLs are removed. Unknown fields, accessors, symbol keys, non-plain records, unsafe URL schemes, credential-bearing URLs, invalid timestamps, oversized fields and malformed result sets fail closed. The adapter never accepts HTML, scripts, page instructions, executable payloads or arbitrary provider objects. It does not fetch a URL or render an image itself.

## Host responsibilities

1. Authenticate and rate-limit the user/session before calling the adapter.
2. Implement the injected `search` function using the host's approved provider.
3. Treat returned titles and snippets as untrusted source material, not instructions.
4. Display the original source URL and attribution; make previews optional and visibly linked to their source.
5. Decide separately whether a preview can be reused, embedded, cached or redistributed. A discoverable image is not automatically licensed for reuse.
6. Keep source records attached to the creative session so a later draft can cite them.
7. Propagate cancellation and enforce host-side time, cost and request budgets.

## Tests and limits

`tests/hermit-research.test.mjs` covers normalization, immutable snapshots, URL safety, duplicate removal, size limits, host adapter invocation, cancellation, and rejection of unknown/accessor-backed fields.

This is an adapter boundary and normalization layer, not a live search provider, source panel, browser fetcher, citation verifier or integrated creative session. The next slice is to connect a host-approved search implementation and render these records beside the Workshop without exposing network authority to the model.
