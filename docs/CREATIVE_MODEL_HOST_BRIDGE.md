# Hermit creative model host bridge

**Status: contract design only.** Hermit's creative workflow already accepts a host-injected `generateText` function. HeadlessAi's canonical `development` branch provides a .NET one-shot `HeadlessAiAgent.SendAsync(HeadlessAiInput)` API and explicit provider protocol adapters. There is not yet a trusted .NET host endpoint connecting those two surfaces, and no live provider invocation is claimed.

## Why this bridge exists

Hermit's creator workflow is JavaScript. HeadlessAi is a .NET library. A browser bundle or GitHub Pages site cannot safely reference the .NET library, own provider credentials, or become the provider host. The integration therefore belongs in the trusted .NET application host that already owns the authenticated user session and the CreatorNetwork local-host authorization boundary.

This is a separate creative-content use of HeadlessAi from the CODE RED / FSM_Execution integration described in [HeadlessAi Integration Boundary](HEADLESSAI_INTEGRATION.md). A creative text-generation request must not be mistaken for a repository-operation task, and it must not inherit repository write authority.

## Ownership

| Concern | Owner |
|---|---|
| Provider HTTP protocol, one bounded model invocation, normalized response | HeadlessAi |
| Provider profile, model choice, credentials, transport lifetime and host endpoint | Trusted .NET host |
| Topic, research orchestration, creative prompts, bounded reflection and draft packaging | Hermit |
| Research retrieval and source attribution | Host-owned research adapter |
| SVG semantics and rendering | Visualize |
| Creator identity, review attribution, rights assertion and publication authorization | Authenticated host / creator |
| Private publication, provenance links and independent read-back | CreatorNetwork |
| Canonical narrative destinations, scene/beat IDs and visitor continuity | StoryBuilder |

## Proposed request boundary

The host exposes one authenticated, purpose-specific operation to the Hermit creative surface. It is not a generic proxy, arbitrary URL fetcher, shell, tool dispatcher, or repository API.

Request fields:

- `schema`: exact versioned request discriminator, initially `hermit.model-generation-request/1`.
- `requestId`: host-generated unique correlation ID.
- `purpose`: one of Hermit's bounded creative stages (`topic`, `creation`, `reflection`, `revision`).
- `system` and `prompt`: bounded plain text supplied by Hermit.
- `maxOutputTokens`: host-enforced upper bound, not a model-controlled value.
- `deadline`: host-enforced deadline; cancellation must propagate to the HeadlessAi request.
- `profileAlias`: optional allowlisted host configuration alias. It is never an endpoint URL, model credential, or arbitrary profile mutation.

The authenticated host selects the actual `HeadlessAiProfile`, adapter, model setting, timeout, response-byte limit, and secret provider. It calls `HeadlessAiAgent.SendAsync` once. The host must not accept endpoint URLs, headers, credentials, or provider-specific settings from browser input.

## Proposed response boundary

The host returns inert data only:

- `schema`: exact response discriminator, initially `hermit.model-generation-response/1`.
- `requestId`: exact request correlation.
- `text`: normalized model content, bounded before returning.
- `provenance`: host-observed `profileId`, `adapterId`, configured `modelId`, optional provider-reported `modelRevision`, provider request ID when available, response status, and completion time.
- `usage`: optional bounded token accounting when the provider adapter exposes it.

The host must distinguish configured model identity from provider-reported model revision. It must not invent a revision when the provider does not supply one. Secrets, authorization headers, endpoint query strings, raw request headers, and internal host configuration never appear in the response or Hermit's journal.

Hermit validates the response as plain data, checks schema and request correlation, enforces output bounds, and treats all returned text as untrusted creative material. Provenance is an observation by the host, not a cryptographic attestation or proof of factual correctness.

## Failure and safety behavior

- Unknown profile aliases, unauthenticated requests, invalid purpose, malformed payloads, oversized input/output, deadline expiry, cancellation, and provider errors fail closed.
- A timeout or connection failure returns a bounded failure classification and correlation ID; it never fabricates creative text.
- Browser callers cannot choose the endpoint, provider adapter, model credentials, arbitrary HTTP headers, or output budget beyond host policy.
- The bridge does not execute Hermit's registered capabilities. Model output cannot register tools, grant rights, accept reviews, authorize publication, or alter StoryBuilder canon.
- Provider output is not research evidence. Research references remain separate host-sourced records with source URLs and retrieval timestamps.
- No automatic publication follows a successful model call. The result must become an immutable Hermit draft, receive creator review and a separate rights assertion, and pass the host's explicit publication authorization before the existing local CreatorNetwork adapter is called.

## Mapping to the existing Hermit workflow

The existing `createHermitCreatorWorkflow` accepts `generateText({ purpose, system, prompt, signal })`. The creative-session adapter now accepts either a deterministic text string or a strict plain-data `{ text, provenance }` result. When supplied, provenance is restricted to host-observed `profileId`, `adapterId`, configured `modelId`, optional provider-reported `modelRevision` and `providerRequestId`, `responseStatus`, and `completedAt`; timestamps are normalized and the snapshot is immutable. Unknown fields, hidden/accessor-backed fields, and secret-bearing additions are rejected. A string-only fixture result is retained with `modelProvenance: null`, never assigned invented provider identity. Each topic/creation/reflection/revision trace entry carries its own `modelProvenance` value. This is an in-memory session trace, not durable journal persistence: the trusted host must carry the trace into its durable journal before presenting the provider-backed draft as fully evidenced.

The current creator workflow already supports host-supplied research and optional environment observation, immutable draft/revision creation, and pending creator/rights review. The local CreatorNetwork adapter already supports a narrow private Markdown publication proof with exact read-back verification. Those pieces are useful today, but the end-to-end live provider-to-publication path is not yet wired.

## First vertical slice

1. Add the versioned request/response DTOs and authenticated endpoint to the actual trusted .NET host.
2. Compose that endpoint with the canonical HeadlessAi `HeadlessAiAgent`, a host-selected profile and request-time secret provider.
3. Add contract tests for valid correlation, unknown profile, unauthorized caller, invalid purpose, oversized input/output, timeout, cancellation, provider failure, and secret non-disclosure.
4. Add a Hermit host adapter that maps the response to `generateText` and preserves the provenance envelope per creative stage.
5. Run one real, creator-requested generation using a host-configured provider; create an immutable `field-note` draft and retain the provider-call trace.
6. Require creator review, exact-revision rights assertion and explicit host authorization; publish privately through the existing CreatorNetwork local adapter and independently read back the publication and bytes.
7. Only after this works, connect a registered Visualize capability to create a separate original SVG artifact. Visualize owns SVG authoring; CreatorNetwork receives finalized bytes and references, not rendering logic.

## Trusted-host candidate audit

**Audit refresh — 2026-12-15 (development source).** No host has been selected. This is a source-backed comparison, not an approval to add an endpoint.

### ServerApp

ServerApp has a real .NET 10 ASP.NET Core host at `src/ServerApp.Host/Program.cs`. It validates separate human and CiAi-producer OIDC settings before binding, installs authentication and authorization middleware, and binds only to a numeric loopback address. Its application routes are limited to `/health/live` and the producer-only `/api/serverapp/ciai/artifact-notices` receipt endpoint. The current host project references `ServerApp.Authentication` and `ServerApp.CiAi`; it does not reference HeadlessAi or Hermit. The host configuration explicitly requires owner-supplied OIDC authorities/audiences/scopes/allowlists and durable journal paths, and explicitly excludes public ingress, creative generation, human approval, provider observation, artifact retrieval, and Execution task transitions.

This is a useful existing security and host-configuration pattern, but it is **not yet a Hermit creative-model host**. Its CiAi producer notice route is a separate domain and must not be repurposed as a generic creative endpoint. ServerApp also currently has more than the two permitted repository refs; its own Sith Policy remains fail-closed until the owner resolves the documented branch inventory. Do not create another feature branch or delete any branch as part of this integration.

Evidence inspected:
- [ServerApp host configuration](https://github.com/TrentBest/TheSingularityWorkshop.ServerApp/blob/development/docs/SERVERAPP_HOST_CONFIGURATION.md)
- [ServerApp CiAi host boundary](https://github.com/TrentBest/TheSingularityWorkshop.ServerApp/blob/development/docs/CIAI_HOST_INTEGRATION.md)
- [ServerApp host composition](https://github.com/TrentBest/TheSingularityWorkshop.ServerApp/blob/development/src/ServerApp.Host/Program.cs)
- [ServerApp host project references](https://github.com/TrentBest/TheSingularityWorkshop.ServerApp/blob/development/src/ServerApp.Host/ServerApp.Host.csproj)

### AnyApp

AnyApp's current `development` README defines it as the native Windows host for Workshop Experiences and distinguishes guest exploration from authoring and durable creation, which require trusted host identity and authorization. It does not document an already-implemented authenticated HeadlessAi creative endpoint or durable Hermit journal/review integration. Its native/local-compute role makes it a plausible local host, but that is not proof that its identity, authorization, or service boundary already satisfies this bridge.

Evidence inspected:
- [AnyApp development architecture](https://github.com/TrentBest/AnyApp/blob/development/README.md)

The AnyApp local-host audit below provides additional source evidence about its loopback browser bridge.


### AnyApp local-host candidate audit

A follow-up inspection of AnyApp `development` at source tree `c00ba177f970194c295b684e9440c67f9d8e01d8` provides a more concrete local-host candidate than the earlier high-level assessment:

- AnyApp is a .NET 10 Windows/WPF desktop host and explicitly owns native host lifecycle and local composition.
- Its existing `AnyAppWebBridge` binds to an HTTP loopback address, requires a per-launch token and allowed browser Origin, bounds command bodies, and exposes presentation state/commands over HTTP/WebSocket.
- The bridge is a **presentation command/state channel only**. It does not call HeadlessAi, own a creative provider profile, expose an authenticated model-generation operation, or provide the creator authorization/review workflow required by this design.
- AnyApp's source tree contains StoryBuilder native authoring/persistence integration, but that does not make StoryBuilder's authoring store a model provider or publication authority.

This makes AnyApp a plausible owner for a **local desktop creative host** if the intended experience is explicitly launched/authorized through AnyApp. It is not evidence of an existing secure creative endpoint, and it does not establish that browser-only Pages visitors can use it. ServerApp remains a separate ASP.NET Core candidate for a remote/service-hosted flow, with its own purpose and authentication constraints. Neither host is selected by this audit.

## Current blockers and non-claims

- A trusted .NET host endpoint for this creative request contract has not yet been selected or implemented.
- No provider or model has been selected for the first live profile. No credential is requested in chat; credentials must remain in host-side secret storage.
- No live provider call, provider-backed draft, or live-provider-to-CreatorNetwork publication has been verified.
- The local CreatorNetwork publication proof remains deterministic-input, loopback-only, private text. Its private visibility metadata is not production audience enforcement.
- Durable authenticated creator-project/journal storage, production identity and rights enforcement, remote hosting, public discovery, moderation and payment remain separate gaps.
- The StoryBuilder Creator Exchange destination and route/scene/beat identities remain StoryBuilder-owned. Hermit must consume confirmed canonical identities rather than minting them.

## Acceptance evidence

The bridge is complete only when an exact host build/test run demonstrates the request/response contract and a real provider invocation, the resulting provenance is retained in a Hermit creator journal, and a reviewed exact revision is published and read back from CreatorNetwork. A Pages artifact or deterministic fake-provider test alone is not that proof.


## Host decision and first implementation slice — 2026-12-15

The owner has authorized AnyApp as well as Hermit for direct implementation. AnyApp is therefore selected as the **first trusted local creative host**; this is not a claim that the live provider path is complete.

AnyApp development now contains `AnyAppCreativeModelHost`, a bounded host service contract and the narrow `IAnyAppCreativeModelInvoker` composition seam. It validates the request schema, correlation ID, supported creative purpose, and prompt/output bounds; applies a host timeout; propagates caller cancellation; and constructs provenance from host-configured profile/adapter/model identity plus provider-observed optional metadata. Deterministic tests cover success/provenance, host-owned identity, invalid purpose, oversized input/output, and cancellation.

Source and test links:
- [AnyApp creative host service](https://github.com/TrentBest/AnyApp/blob/development/AnyAppCreativeModelHost.cs)
- [AnyApp creative host tests](https://github.com/TrentBest/AnyApp/blob/development/tests/TheSingularityWorkshop.AnyApp.Tests/AnyAppCreativeModelHostTests.cs)
- [AnyApp host contract and status](https://github.com/TrentBest/AnyApp/blob/development/docs/HERMIT_CREATIVE_MODEL_HOST.md)

**Important boundary:** this is a service contract, not yet an authenticated HTTP route or a production HeadlessAi adapter. No provider/profile/model/credential is selected, no live model invocation has occurred, and no durable Hermit provider-backed journal or CreatorNetwork publication is claimed. The existing AnyAppWebBridge remains presentation-only; generation must use a separately authenticated and bounded route, not the generic command parser. Pages visitors must never silently reach a developer's local host.

Next: implement and test the production HeadlessAi invoker and dedicated host route, add the Hermit adapter plus durable provenance persistence, then run the creator-reviewed/private CreatorNetwork read-back proof. StoryBuilder canonical scene and Creator Exchange identities remain StoryBuilder-owned.
