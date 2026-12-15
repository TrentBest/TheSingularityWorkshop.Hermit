# Hermit creative model host bridge

**Status — 2026-12-15:** AnyApp is the owner-approved trusted local host for the first Hermit desktop creative slice. The bounded host service, HeadlessAi invoker, host-selected environment-based provider composition, dedicated authenticated `POST /creative/generate` route, and Hermit-side loopback transport adapter are implemented on their respective `development` branches. Deterministic tests cover the service/adapter wire contract and provider-provenance handling. The private CreatorNetwork publication/read-back path is separately proven with deterministic model fixture content. The secure desktop-to-browser handoff, a creator-requested live provider invocation, durable provider-backed journal persistence, and publication of a live-provider-generated draft remain unverified. Public publication is not implemented.

## Ownership

| Concern | Owner |
|---|---|
| Provider HTTP protocol, one bounded model invocation, normalized response | HeadlessAi |
| Local process lifecycle, provider profile/model, credentials, transport and authenticated endpoint | AnyApp |
| Topic, research orchestration, creative prompts, bounded reflection, immutable drafts and journal projection | Hermit |
| Research retrieval and source attribution | Host-owned research adapter |
| SVG semantics and rendering | Visualize |
| Creator identity, review attribution, rights assertion and publication authorization | Authenticated host / creator |
| Private publication, provenance links and independent read-back | CreatorNetwork |
| Canonical narrative destinations, scene/beat IDs and visitor continuity | StoryBuilder |

## Implemented contract

AnyApp's `AnyAppCreativeModelHost` accepts only `hermit.model-generation-request/1` with a non-empty GUID correlation ID, one of `topic`, `creation`, `reflection`, or `revision`, and bounded `systemPrompt` / `prompt` text. Browser input cannot select a provider, profile, model, endpoint, credential, or transport setting.

The response is `hermit.model-generation-response/1` with the same `correlationId`, bounded `text`, and host-observed provenance:

- `profileId`, `adapterId`, and configured `modelId`;
- optional provider-reported `modelRevision` and `providerRequestId`;
- `responseStatus` and `completedAt`.

AnyApp's dedicated `POST /creative/generate` route is separate from presentation `/command`. It requires the per-launch `X-AnyApp-Launch-Token` and exact allowed browser Origin, rejects unknown JSON fields, caps the request body at 64 KiB, and allows at most two concurrent creative requests. It returns bounded, sanitized failure classifications; it does not expose provider error bodies or secrets. The launch token is not accepted from Hermit's request JSON. The host's environment factory supports OpenAI Responses, Anthropic Messages, and Gemini generateContent adapters; its API key is read at invocation time from the process environment and is not retained in the factory.

AnyApp configuration is process-local and opt-in:

- `ANYAPP_HERMIT_PROVIDER`
- `ANYAPP_HERMIT_ENDPOINT`
- `ANYAPP_HERMIT_MODEL`
- `ANYAPP_HERMIT_API_KEY`
- optional `ANYAPP_HERMIT_PROFILE_ID`
- optional `ANYAPP_HERMIT_MAX_OUTPUT_TOKENS`
- `ANYAPP_ALLOWED_ORIGINS` must include the exact Hermit origin when a browser handoff is intentionally enabled.

No credential belongs in source control, a Pages bundle, URL query, issue comment, or chat.

## Hermit transport adapter

`src/anyapp-creative-model-host-adapter.js` exports `createAnyAppCreativeModelHostAdapter({ endpoint, launchToken, fetchImpl, createCorrelationId, timeoutMs })`. It implements the existing `generateText({ purpose, system, prompt, signal })` seam and translates to AnyApp's exact wire names (`systemPrompt`, `correlationId`). It requires a literal HTTP loopback endpoint, keeps the token in the request header, uses `credentials: omit`, rejects redirects, applies a client timeout and caller cancellation, bounds the serialized response to 64 KiB of UTF-8 bytes (including a declared Content-Length check), checks exact response schema/correlation, rejects unexpected fields, and freezes a strict host provenance snapshot. Non-success responses are reduced to bounded status classifications; provider response bodies are not read.

**The adapter is a transport component, not a host-discovery mechanism.** Its endpoint and token must be passed only through an explicit trusted AnyApp launch handoff. It deliberately does not read `window.location`, query strings, local storage, or public Pages configuration. AnyApp's current launch URI contains a per-launch token for the desktop process; there is not yet a verified secure handoff from that desktop process into the Hermit JavaScript session. Until that handoff exists, the adapter is not wired into the public Pages visitor path and must not be supplied with a public/shared token.

## Hermit workflow and persistence

`createHermitCreativeSession` accepts a host-injected `generateText({ purpose, system, prompt, signal })`. It accepts either deterministic fixture text (recorded with null model provenance) or a strict plain-data `{ text, provenance }` response. Each topic/creation/reflection/revision trace entry retains its own immutable provenance snapshot. Unknown fields, accessors, hidden properties and secret-bearing additions are rejected.

The creator journal has immutable revision/review records and a host-neutral compare-and-swap repository port. It does not supply a production durable storage adapter, authentication, owner-scoped authorization, or authenticated review flow. The creative-session trace is currently in-memory; a production host must persist it transactionally alongside the exact draft revision before describing a provider-backed draft as durably evidenced.

## Safety and authority boundaries

- The local route is for an explicitly launched trusted desktop session, never a public Pages visitor's silent access to a developer machine.
- Hermit model output is untrusted creative material. It cannot register capabilities, execute tools, grant rights, accept reviews, authorize publication, or alter StoryBuilder canon.
- Provider output is not research evidence. Research references remain separately host-sourced records with source URLs and retrieval timestamps.
- No automatic publication follows a successful model call. The creator must review the exact immutable revision, separately assert rights, and receive explicit host authorization before CreatorNetwork is called.
- CreatorNetwork proof remains local and private; private visibility metadata is not production audience enforcement.
- StoryBuilder owns canonical scene, beat, destination and continuity identities. Hermit consumes exact authored exports and does not mint substitutes.

## Verification and remaining acceptance

The AnyApp source includes host contract, provider mapping, strict route parsing, and bridge tests. Hermit includes the adapter contract tests and existing creative-session provenance tests. A deterministic fake transport proves only the wire contract, not provider access.

The first end-to-end acceptance still requires:

1. CI success for the current AnyApp and Hermit development heads.
2. A secure, explicit AnyApp-to-Hermit browser handoff for endpoint and per-launch token, with exact Hermit Origin allowlisted.
3. A creator-configured provider profile and request-time secret in the local AnyApp process, followed by one creator-requested real provider call.
4. Durable journal persistence of the exact draft, per-stage provider provenance, and revision lineage.
5. Authenticated creator review, separate rights assertion and explicit host publication authorization.
6. Private CreatorNetwork publication followed by independent exact-revision and byte/digest read-back.
7. StoryBuilder-authored canonical first-contact scene and Creator Exchange destination/route/beat identities; Visualize's browser-frame/backend handoff before any true-3D Pages claim.

The current Hermit Pages build can verify/assemble its showcase while the deploy job remains skipped by its manual gate. A successful Pages build is not a deployment, live-provider proof, or true-3D acceptance.

## Source references

- [AnyApp creative host service](https://github.com/TrentBest/AnyApp/blob/development/AnyAppCreativeModelHost.cs)
- [AnyApp HeadlessAi invoker](https://github.com/TrentBest/AnyApp/blob/development/HeadlessAiCreativeModelInvoker.cs)
- [AnyApp environment factory](https://github.com/TrentBest/AnyApp/blob/development/AnyAppCreativeModelHostFactory.cs)
- [AnyApp authenticated WebBridge](https://github.com/TrentBest/AnyApp/blob/development/AnyAppWebBridge.cs)
- [AnyApp host documentation](https://github.com/TrentBest/AnyApp/blob/development/docs/HERMIT_CREATIVE_MODEL_HOST.md)
- [Hermit creative session](../src/hermit-creative-session.js)
- [Hermit AnyApp transport adapter](../src/anyapp-creative-model-host-adapter.js)
- [Hermit adapter tests](../tests/anyapp-creative-model-host-adapter.test.mjs)
- [StoryBuilder first-contact scene coordination](https://github.com/TrentBest/StoryBuilder/issues/48)


## Immutable draft trace preservation

The session's model-stage records are now copied into `draft.provenance.modelTrace`. Journal revision snapshots and journal JSON import reconstruct the draft through the same strict validator, preserving the exact ordered stage and host-observed provenance while rejecting unsupported metadata. Deterministic fixture stages remain explicitly null-provenance. This makes the trace exportable with the draft revision; it does not itself create a durable host database or authenticated owner-scoped storage.
