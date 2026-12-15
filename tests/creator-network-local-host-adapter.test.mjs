import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createHermitCreatorDraft } from "../src/hermit-creator-draft.js";
import { createHermitSurpsAdventureWorkflow } from "../src/surps-adventure.js";
import { createHermitCreatorDraftFromProduction } from "../src/hermit-content-production-draft.js";
import { createHermitContentProductionJournal, createHermitContentProductionPlan } from "../src/hermit-content-production.js";
import { createHermitCreatorReview } from "../src/hermit-creator-journal.js";
import {
  createHermitCreatorNetworkLocalHostAdapter,
  HermitCreatorNetworkHandoffError
} from "../src/creator-network-local-host-adapter.js";

function fixture({ sources = [] } = {}) {
  const draft = createHermitCreatorDraft({
    draftId: "draft:hermit-episode-001",
    title: "The Workshop Is the Story",
    description: "A first creator field note.",
    format: "field-note",
    body: "A tutorial draft built from an observed Workshop session.",
    sources
  });
  const revisionId = "revision:hermit-episode-001:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:hermit-episode-001:1",
    revisionId,
    reviewerRef: "host-actor:creator-01",
    decision: "accepted",
    reviewedAt: "2026-12-14T00:00:00Z",
    note: "Reviewed for this local demonstration."
  });
  const rightsDeclaration = {
    draftId: draft.draftId,
    revisionId,
    attestorRef: "host-actor:creator-01",
    assertedAt: "2026-12-14T00:01:00Z",
    statement: "I created or have permission to publish the material in this exact revision.",
    reviewedSourceIds: sources.map(source => source.id)
  };
  return {
    draft, revisionId, creatorReview, rightsDeclaration,
    creatorIdentity: { id: "creator:workshop-owner", displayName: "Workshop Creator" },
    publicationId: "publication:hermit-episode-001",
    assetId: "asset:hermit-episode-001",
    updatedAt: "2026-12-14T00:02:00Z"
  };
}

function jsonResponse(status, value) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function successfulFetch(calls) {
  let storedBytes;
  let storedPublication;
  return async (url, init) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, init });
    if (parsed.pathname.includes("/v1/assets/")) {
      if (init.method === "GET") {
        return storedBytes
          ? new Response(storedBytes, { status: 200, headers: { "Content-Type": "text/markdown; charset=utf-8" } })
          : new Response(null, { status: 404 });
      }
      storedBytes = Buffer.from(init.body);
      return jsonResponse(201, {
        assetId: decodeURIComponent(parsed.pathname.split("/").at(-1)),
        mediaType: init.headers["Content-Type"],
        lengthBytes: storedBytes.length,
        sha256: createHash("sha256").update(storedBytes).digest("hex")
      });
    }
    if (parsed.pathname.includes("/v1/channels/")) {
      if (init.method === "GET") {
        return storedPublication
          ? jsonResponse(200, storedPublication)
          : new Response(null, { status: 404 });
      }
      storedPublication = JSON.parse(init.body);
      return new Response(null, { status: 204 });
    }
    throw new Error("Unexpected route: " + parsed.pathname);
  };
}

test("publishes one reviewed text draft through existing local CreatorNetwork endpoints", async () => {
  const calls = [];
  let authorizationContext;
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: successfulFetch(calls),
    authorizePublication: async context => {
      authorizationContext = context;
      return true;
    }
  });

  const result = await adapter.publishReviewedDraft(fixture());

  assert.equal(calls.length, 4);
  assert.equal(calls[0].init.method, "PUT");
  assert.equal(calls[0].url.pathname, "/v1/assets/asset%3Ahermit-episode-001");
  assert.equal(calls[0].init.headers["Content-Type"], "text/markdown; charset=utf-8");
  const markdown = Buffer.from(calls[0].init.body).toString("utf8");
  assert.match(markdown, /The Workshop Is the Story/);
  assert.match(markdown, /^hermit_draft:\n/m);
  assert.ok(markdown.includes('  contract_version: "1.1.0"'));
  assert.match(markdown, /  draft_id: "draft:hermit-episode-001"/);
  assert.match(markdown, /  revision_id: "revision:hermit-episode-001:1"/);
  assert.match(markdown, /  format: "field-note"/);
  assert.equal(calls[1].init.method, "PUT");
  assert.equal(calls[1].init.headers["If-None-Match"], "*");
  assert.equal(calls[2].init.method, "GET");
  assert.equal(calls[2].url.pathname, "/v1/channels/publication%3Ahermit-episode-001");
  assert.equal(calls[3].init.method, "GET");
  assert.equal(calls[3].url.pathname, "/v1/assets/asset%3Ahermit-episode-001");

  const manifest = JSON.parse(calls[1].init.body);
  assert.equal(manifest.schema, "creator-network.channel/1");
  assert.equal(manifest.visibility, "private");
  assert.equal(manifest.revision, 1);
  assert.equal(manifest.content[0].resourceKind, "media");
  assert.equal(manifest.content[0].sha256, result.asset.sha256);
  assert.equal(manifest.rightsDeclarations.length, 1);
  assert.equal(manifest.rightsDeclarations[0].resourceId, result.asset.assetId);
  assert.equal(manifest.rightsDeclarations[0].rightsHolderId, "creator:workshop-owner");
  assert.deepEqual(manifest.rightsDeclarations[0].grantedActions, [0, 1]);
  assert.equal(manifest.rightsDeclarations[0].status, 0);
  assert.equal(manifest.provenanceRecords.length, 1);
  assert.equal(manifest.provenanceRecords[0].outputContentId, result.asset.assetId);
  assert.equal(manifest.provenanceRecords[0].actorId, "agent:hermit");
  assert.equal(manifest.provenanceRecords[0].originatorId, undefined);
  assert.equal(manifest.provenanceRecords[0].originatorStatus, 1);
  assert.equal(manifest.provenanceRecords[0].operation, "assisted-authoring");
  assert.equal(authorizationContext.target, "local-loopback-creator-node");
  assert.equal(result.localOnly, true);
  assert.equal(result.readbackVerified, true);
  assert.equal(result.rightsStatus, "creator-assertion-not-independently-verified");
  assert.equal(result.publicationId, "publication:hermit-episode-001");
});


test("fails closed when independent asset read-back differs from the finalized bytes", async () => {
  const calls = [];
  const fetchImpl = successfulFetch(calls);
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: async (url, init) => {
      const response = await fetchImpl(url, init);
      if (init.method === "GET" && new URL(url).pathname.includes("/v1/assets/")) {
        return new Response("tampered", {
          status: 200,
          headers: { "Content-Type": "text/markdown; charset=utf-8" }
        });
      }
      return response;
    },
    authorizePublication: async () => true
  });

  await assert.rejects(adapter.publishReviewedDraft(fixture()), error =>
    error instanceof HermitCreatorNetworkHandoffError &&
    error.code === "ASSET_READBACK_MISMATCH" &&
    error.assetUploaded &&
    error.publicationCreated);
});

test("requires an accepted review for the exact revision before any network request", async () => {
  const calls = [];
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: successfulFetch(calls),
    authorizePublication: async () => true
  });
  const input = fixture();
  input.creatorReview = { ...input.creatorReview, decision: "changes-requested" };

  await assert.rejects(adapter.publishReviewedDraft(input), /accepted Hermit review/);
  assert.equal(calls.length, 0);
});

test("requires a creator rights assertion covering the exact draft and all sources", async () => {
  const calls = [];
  const source = {
    id: "source:manual",
    title: "Workshop manual",
    url: "https://example.org/manual",
    snippet: "A cited source.",
    sourceName: "Example",
    retrievedAt: "2026-12-13T23:00:00Z",
    previewUrl: null
  };
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: successfulFetch(calls),
    authorizePublication: async () => true
  });
  const input = fixture({ sources: [source] });
  input.rightsDeclaration.reviewedSourceIds = [];

  await assert.rejects(adapter.publishReviewedDraft(input), /Every source/);
  assert.equal(calls.length, 0);
});

test("requires trusted-host authorization and performs no upload when denied", async () => {
  const calls = [];
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: successfulFetch(calls),
    authorizePublication: async () => false
  });

  await assert.rejects(adapter.publishReviewedDraft(fixture()), error =>
    error instanceof HermitCreatorNetworkHandoffError && error.code === "HOST_AUTHORIZATION_REQUIRED");
  assert.equal(calls.length, 0);
});

test("refuses remote or non-loopback Creator Nodes", () => {
  for (const baseUrl of [
    "https://creator.example.com/",
    "http://192.0.2.10:5080/",
    "http://127.0.0.1.evil.example:5080/",
    "http://user:password@127.0.0.1:5080/"
  ]) {
    assert.throws(() => createHermitCreatorNetworkLocalHostAdapter({
      baseUrl, fetchImpl: async () => new Response(null, { status: 204 }),
      authorizePublication: async () => true
    }), /loopback/);
  }
});

test("rejects a descriptor that does not match the exact uploaded bytes", async () => {
  let calls = 0;
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(201, {
        assetId: "asset:wrong",
        mediaType: "text/markdown; charset=utf-8",
        lengthBytes: 1,
        sha256: "0".repeat(64)
      });
    },
    authorizePublication: async () => true
  });

  await assert.rejects(adapter.publishReviewedDraft(fixture()), error =>
    error instanceof HermitCreatorNetworkHandoffError &&
    error.code === "ASSET_DESCRIPTOR_MISMATCH" && error.assetUploaded);
  assert.equal(calls, 1);
});

test("reports an orphaned immutable asset if channel creation fails after upload", async () => {
  const calls = [];
  const fetchImpl = successfulFetch(calls);
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: async (url, init) => {
      const response = await fetchImpl(url, init);
      return new URL(url).pathname.includes("/v1/channels/")
        ? new Response(null, { status: 412 })
        : response;
    },
    authorizePublication: async () => true
  });

  await assert.rejects(adapter.publishReviewedDraft(fixture()), error =>
    error instanceof HermitCreatorNetworkHandoffError &&
    error.code === "PUBLICATION_FAILED_AFTER_ASSET_UPLOAD" && error.assetUploaded);
  assert.equal(calls.length, 2);
});


test("marks a lost channel-write response as unknown rather than claiming publication failed", async () => {
  const calls = [];
  const successful = successfulFetch(calls);
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: async (url, init) => {
      const response = await successful(url, init);
      if (init.method === "PUT" && new URL(url).pathname.includes("/v1/channels/")) {
        throw new Error("simulated connection loss after server commit");
      }
      return response;
    },
    authorizePublication: async () => true
  });

  await assert.rejects(adapter.publishReviewedDraft(fixture()), error =>
    error instanceof HermitCreatorNetworkHandoffError &&
    error.code === "PUBLICATION_FAILED_AFTER_ASSET_UPLOAD" &&
    error.assetUploaded &&
    error.publicationCreated === null &&
    error.publicationState === "unknown");
});

test("does not allow non-private visibility for the local prototype", async () => {
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: async () => { throw new Error("must not send"); },
    authorizePublication: async () => true
  });
  const input = fixture();
  input.visibility = "public";
  await assert.rejects(adapter.publishReviewedDraft(input), /unexpected|private|visibility/i);
});


test("publishes an evidence-linked Hermit tutorial draft through the private CreatorNetwork handoff", async () => {
  const digest = "sha-256:" + "b".repeat(64);
  const sourceRevisions = {
    hermit: "a".repeat(40), gestures: "b".repeat(40),
    neuralNetworks: "c".repeat(40), visualize: "d".repeat(40),
    fsmApi: "e".repeat(40), microBundleDomain: "f".repeat(40)
  };
  const plan = createHermitContentProductionPlan({
    productionId: "production:neural-inference-tutorial",
    title: "A neural network, explained by making",
    objective: "Explain one measured inference result without claiming training.",
    format: "tutorial",
    narrativeAuthority: "local-outline",
    segments: [{ segmentId: "experiment", title: "The experiment", purpose: "Explain the measured output." }],
    budgets: { maxToolCalls: 1, maxDurationMs: 30_000 }
  });
  const journal = createHermitContentProductionJournal({
    plan,
    events: [
      {
        eventId: "inference:tutorial:1", sequence: 1, kind: "inference-result",
        segmentId: "experiment", occurredAt: "2026-12-15T00:00:00.000Z",
        summary: "The reference graph evaluated one bounded input.",
        evidence: {
          modelId: "dense-demo", modelRevision: "2", inputDigest: digest,
          outputDigest: digest, traceDigest: digest, executionKind: "inference",
          sourceRevisions
        }
      },
      {
        eventId: "commentary:tutorial:1", sequence: 2, kind: "commentary",
        segmentId: "experiment", occurredAt: "2026-12-15T00:00:01.000Z",
        summary: "Explain the observed inference result.",
        narration: "The graph produced this output during inference; this does not demonstrate training.",
        evidenceEventIds: ["inference:tutorial:1"]
      }
    ]
  });
  const draft = createHermitCreatorDraftFromProduction({
    journal, draftId: "tutorial:neural-inference",
    description: "Evidence-linked tutorial draft from a bounded Workshop experiment."
  });
  assert.equal(draft.format, "tutorial");
  assert.equal(draft.publication.status, "not-published");
  assert.match(draft.body, /inference:tutorial:1/);
  assert.match(draft.body, /does not demonstrate training/);

  const revisionId = "revision:neural-inference:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:neural-inference:1", revisionId,
    reviewerRef: "host-actor:tutorial-creator", decision: "accepted",
    reviewedAt: "2026-12-15T00:02:00Z",
    note: "Reviewed this exact evidence-linked tutorial revision."
  });
  const rightsDeclaration = {
    draftId: draft.draftId, revisionId,
    attestorRef: "host-actor:tutorial-creator",
    assertedAt: "2026-12-15T00:03:00Z",
    statement: "I reviewed and authorize this exact tutorial draft for private publication.",
    reviewedSourceIds: []
  };
  const calls = [];
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: successfulFetch(calls),
    authorizePublication: async context =>
      context.draftId === draft.draftId &&
      context.revisionId === revisionId &&
      context.visibility === "private"
  });
  const published = await adapter.publishReviewedDraft({
    draft, revisionId, creatorReview, rightsDeclaration,
    creatorIdentity: { id: "creator:tutorial-author", displayName: "Tutorial Creator" },
    publicationId: "publication:neural-inference",
    assetId: "asset:neural-inference",
    updatedAt: "2026-12-15T00:04:00Z"
  });

  assert.equal(published.readbackVerified, true);
  assert.equal(published.localOnly, true);
  assert.equal(published.rightsStatus, "creator-assertion-not-independently-verified");
  const markdown = Buffer.from(calls[0].init.body).toString("utf8");
  assert.match(markdown, /A neural network, explained by making/);
  assert.match(markdown, /Production event ledger/);
  assert.match(markdown, /inference:tutorial:1/);
  const manifest = JSON.parse(calls[1].init.body);
  assert.equal(manifest.visibility, "private");
  assert.equal(manifest.rightsDeclarations[0].resourceId, "asset:neural-inference");
  assert.equal(manifest.provenanceRecords[0].operation, "assisted-authoring");
});

test("publishes a reviewed Hermit SURPS campaign proposal through the existing private CreatorNetwork handoff", async () => {
  const campaign = {
    schemaVersion: 1,
    title: "The Bell Beneath the Mire",
    pitch: "A village hears a bell from a drowned monastery.",
    premise: "Rival seekers enter a wetland where memory and testimony disagree.",
    intendedAudience: "A small group and a human GM.",
    toneAndSafety: "Eerie folklore; pause or veil claustrophobia.",
    themes: ["memory", "trust"],
    playerHooks: ["A missing relative left a map."],
    locations: [{ name: "Reedcross", purpose: "Home base", description: "A village on stilts." }],
    npcs: [{ name: "Mara Venn", role: "Ferrymaster", motivation: "Protect her family",
      whatTheyKnow: "She heard the bell twice.", portrayal: "Practical and guarded." }],
    sessions: [{ title: "The First Toll", objective: "Find the source of the bell.",
      opening: "A bell sounds beneath a cloudless sky.",
      scenes: [{ title: "The Ferry", situation: "Two witnesses disagree about the route.",
        choices: ["Trust the ferrymaster.", "Follow the old map."] }],
      gmQuestions: ["Who benefits if the monastery is found?"],
      closingHook: "A second bell answers from inland." }],
    unresolvedRuleQuestions: [{ question: "How is a hazardous crossing adjudicated?",
      owner: "Selected SURPS rulebook / human GM" }],
    continuityNotes: ["The bell's origin remains unresolved."]
  };
  const workflow = await createHermitSurpsAdventureWorkflow({
    draftMetadata: {
      draftId: "campaign:drowned-bell",
      title: campaign.title,
      description: campaign.pitch
    },
    generateText: async request => request.purpose === "topic"
      ? "Create an eerie, player-driven wetland mystery."
      : JSON.stringify(campaign)
  });
  assert.equal(workflow.campaign.title, campaign.title);
  assert.equal(workflow.creatorDraft.publication.status, "not-published");
  assert.equal(workflow.creatorDraft.creatorReview.status, "pending");

  const revisionId = "revision:drowned-bell:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:drowned-bell:1",
    revisionId,
    reviewerRef: "host-actor:campaign-creator",
    decision: "accepted",
    reviewedAt: "2026-12-15T00:00:00Z",
    note: "Reviewed this exact campaign draft."
  });
  const rightsDeclaration = {
    draftId: workflow.creatorDraft.draftId,
    revisionId,
    attestorRef: "host-actor:campaign-creator",
    assertedAt: "2026-12-15T00:01:00Z",
    statement: "I reviewed and authorize this exact campaign draft for private publication.",
    reviewedSourceIds: []
  };
  const calls = [];
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: "http://127.0.0.1:5080",
    fetchImpl: successfulFetch(calls),
    authorizePublication: async context =>
      context.draftId === workflow.creatorDraft.draftId &&
      context.revisionId === revisionId &&
      context.visibility === "private"
  });
  const published = await adapter.publishReviewedDraft({
    draft: workflow.creatorDraft,
    revisionId,
    creatorReview,
    rightsDeclaration,
    creatorIdentity: { id: "creator:campaign-author", displayName: "Campaign Creator" },
    publicationId: "publication:drowned-bell",
    assetId: "asset:drowned-bell",
    updatedAt: "2026-12-15T00:02:00Z"
  });

  assert.equal(published.readbackVerified, true);
  assert.equal(published.localOnly, true);
  assert.equal(published.rightsStatus, "creator-assertion-not-independently-verified");
  const markdown = Buffer.from(calls[0].init.body).toString("utf8");
  assert.match(markdown, /The Bell Beneath the Mire/);
  assert.match(markdown, /unresolvedRuleQuestions/);
  assert.match(markdown, /The First Toll/);
  const manifest = JSON.parse(calls[1].init.body);
  assert.equal(manifest.visibility, "private");
  assert.equal(manifest.rightsDeclarations[0].resourceId, "asset:drowned-bell");
  assert.equal(manifest.provenanceRecords[0].operation, "assisted-authoring");
});
