import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createHermitCreatorWorkflow } from "../src/hermit-creator-workflow.js";
import { createHermitCreatorDraftFromProduction } from "../src/hermit-content-production-draft.js";
import { createHermitContentProductionJournal, createHermitContentProductionPlan } from "../src/hermit-content-production.js";
import { createHermitCreatorReview } from "../src/hermit-creator-journal.js";
import { createHermitCreatorNetworkLocalHostAdapter } from "../src/creator-network-local-host-adapter.js";

const baseUrl = process.env.CREATORNETWORK_NODE_BASE_URL;
test("Hermit publishes and independently retrieves an exact revision from the real Creator Node", {
  skip: !baseUrl
}, async () => {
  const workflow = await createHermitCreatorWorkflow({
    maxRevisions: 0,
    draftMetadata: {
      draftId: "draft:hermit-e2e-001",
      title: "Hermit's First CreatorNetwork Dispatch",
      description: "A live local integration proof.",
      format: "tutorial"
    },
    generateText: async request => request.purpose === "topic"
      ? "How a creator keeps a portable origin for their work."
      : "This tutorial draft was created by Hermit's bounded creative workflow, reviewed by the host, and uploaded as finalized media to a local CreatorNetwork Node."
  });
  const draft = workflow.draft;
  assert.equal(workflow.session.trace.length, 2);
  assert.match(draft.body, /Hermit's bounded creative workflow/);
  const revisionId = "revision:hermit-e2e-001:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:hermit-e2e-001:1",
    revisionId,
    reviewerRef: "host-actor:integration-test",
    decision: "accepted",
    reviewedAt: "2026-12-14T00:00:00Z",
    note: "Integration-test creator review."
  });
  const rightsDeclaration = {
    draftId: draft.draftId,
    revisionId,
    attestorRef: "host-actor:integration-test",
    assertedAt: "2026-12-14T00:01:00Z",
    statement: "Integration fixture: the test authorizes this generated test text for local publication.",
    reviewedSourceIds: []
  };
  const publicationId = "publication:hermit-e2e-001";
  const assetId = "asset:hermit-e2e-001";
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl,
    authorizePublication: async context =>
      context.publicationId === publicationId &&
      context.revisionId === revisionId &&
      context.visibility === "private"
  });

  const result = await adapter.publishReviewedDraft({
    draft,
    revisionId,
    creatorReview,
    rightsDeclaration,
    creatorIdentity: { id: "creator:integration-test", displayName: "Integration Test Creator" },
    publicationId,
    assetId,
    updatedAt: "2026-12-14T00:02:00Z"
  });

  assert.equal(result.localOnly, true);
  assert.equal(result.asset.assetId, assetId);

  const publicationResponse = await fetch(new URL(
    "v1/channels/" + encodeURIComponent(publicationId), baseUrl
  ));
  assert.equal(publicationResponse.status, 200);
  const publication = await publicationResponse.json();
  assert.equal(publication.publicationId, publicationId);
  assert.equal(publication.schema, "creator-network.channel/1");
  assert.equal(publication.visibility, "private");
  assert.equal(publication.content.length, 1);
  assert.equal(publication.rightsDeclarations.length, 1);
  assert.equal(publication.rightsDeclarations[0].resourceId, assetId);
  assert.equal(publication.rightsDeclarations[0].rightsHolderId, "creator:integration-test");
  assert.equal(publication.provenanceRecords.length, 1);
  assert.equal(publication.provenanceRecords[0].outputContentId, assetId);
  assert.equal(publication.provenanceRecords[0].actorId, "agent:hermit");
  assert.equal(publication.provenanceRecords[0].originatorId, undefined);
  assert.equal(publication.provenanceRecords[0].originatorStatus, 1);

  const reference = publication.content[0];
  assert.equal(reference.id, assetId);
  assert.equal(reference.sha256, result.asset.sha256);
  assert.equal(reference.lengthBytes, result.asset.lengthBytes);
  assert.equal(reference.mediaType, "text/markdown; charset=utf-8");

  const mediaResponse = await fetch(new URL(
    "v1/assets/" + encodeURIComponent(assetId), baseUrl
  ));
  assert.equal(mediaResponse.status, 200);
  const mediaBytes = Buffer.from(await mediaResponse.arrayBuffer());
  assert.equal(mediaBytes.length, reference.lengthBytes);
  assert.equal(createHash("sha256").update(mediaBytes).digest("hex"), reference.sha256);
  const publishedMarkdown = mediaBytes.toString("utf8");
  assert.match(publishedMarkdown, /Hermit's First CreatorNetwork Dispatch/);
  assert.match(publishedMarkdown, /  contract_version: "1.1.0"/);
  assert.match(publishedMarkdown, /  draft_id: "draft:hermit-e2e-001"/);
  assert.match(publishedMarkdown, /  revision_id: "revision:hermit-e2e-001:1"/);
  assert.match(publishedMarkdown, /  format: "tutorial"/);
});


test("Hermit turns an evidence-linked tutorial journal into a reviewed publication on the real Creator Node", {
  skip: !baseUrl
}, async () => {
  const digest = "sha-256:" + "b".repeat(64);
  const sourceRevisions = {
    hermit: "a".repeat(40), gestures: "b".repeat(40),
    neuralNetworks: "c".repeat(40), visualize: "d".repeat(40),
    fsmApi: "e".repeat(40), microBundleDomain: "f".repeat(40)
  };
  const plan = createHermitContentProductionPlan({
    productionId: "production:neural-inference-e2e",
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
        eventId: "inference:tutorial-e2e:1", sequence: 1, kind: "inference-result",
        segmentId: "experiment", occurredAt: "2026-12-15T00:00:00.000Z",
        summary: "The reference graph evaluated one bounded input.",
        evidence: {
          modelId: "dense-demo", modelRevision: "2", inputDigest: digest,
          outputDigest: digest, traceDigest: digest, executionKind: "inference",
          sourceRevisions
        }
      },
      {
        eventId: "commentary:tutorial-e2e:1", sequence: 2, kind: "commentary",
        segmentId: "experiment", occurredAt: "2026-12-15T00:00:01.000Z",
        summary: "Explain the observed inference result.",
        narration: "The graph produced this output during inference; this does not demonstrate training.",
        evidenceEventIds: ["inference:tutorial-e2e:1"]
      }
    ]
  });
  const draft = createHermitCreatorDraftFromProduction({
    journal, draftId: "tutorial:neural-inference-e2e",
    description: "Evidence-linked tutorial draft from a bounded Workshop experiment."
  });
  assert.equal(draft.format, "tutorial");
  assert.equal(draft.publication.status, "not-published");

  const revisionId = "revision:neural-inference-e2e:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:neural-inference-e2e:1", revisionId,
    reviewerRef: "host-actor:tutorial-creator", decision: "accepted",
    reviewedAt: "2026-12-15T00:02:00Z",
    note: "Reviewed this exact evidence-linked tutorial revision."
  });
  const rightsDeclaration = {
    draftId: draft.draftId, revisionId,
    attestorRef: "host-actor:tutorial-creator",
    assertedAt: "2026-12-15T00:03:00Z",
    statement: "Integration fixture: the creator reviewed and authorizes this exact tutorial for private publication.",
    reviewedSourceIds: []
  };
  const publicationId = "publication:neural-inference-e2e";
  const assetId = "asset:neural-inference-e2e";
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl,
    authorizePublication: async context =>
      context.publicationId === publicationId &&
      context.revisionId === revisionId &&
      context.visibility === "private"
  });
  const result = await adapter.publishReviewedDraft({
    draft, revisionId, creatorReview, rightsDeclaration,
    creatorIdentity: { id: "creator:tutorial-integration", displayName: "Tutorial Integration Creator" },
    publicationId, assetId, updatedAt: "2026-12-15T00:04:00Z"
  });
  assert.equal(result.localOnly, true);
  assert.equal(result.asset.assetId, assetId);

  const publicationResponse = await fetch(new URL(
    "v1/channels/" + encodeURIComponent(publicationId), baseUrl
  ));
  assert.equal(publicationResponse.status, 200);
  const publication = await publicationResponse.json();
  assert.equal(publication.schema, "creator-network.channel/1");
  assert.equal(publication.visibility, "private");
  assert.equal(publication.content[0].id, assetId);
  assert.equal(publication.rightsDeclarations[0].resourceId, assetId);
  assert.equal(publication.provenanceRecords[0].actorId, "agent:hermit");

  const mediaResponse = await fetch(new URL(
    "v1/assets/" + encodeURIComponent(assetId), baseUrl
  ));
  assert.equal(mediaResponse.status, 200);
  const mediaBytes = Buffer.from(await mediaResponse.arrayBuffer());
  const reference = publication.content[0];
  assert.equal(mediaBytes.length, reference.lengthBytes);
  assert.equal(createHash("sha256").update(mediaBytes).digest("hex"), reference.sha256);
  const markdown = mediaBytes.toString("utf8");
  assert.match(markdown, /A neural network, explained by making/);
  assert.match(markdown, /Production event ledger/);
  assert.match(markdown, /inference:tutorial-e2e:1/);
  assert.match(markdown, /does not demonstrate training/);
});

test("Hermit authors a SURPS campaign and publishes the reviewed exact revision through the real Creator Node", {
  skip: !baseUrl
}, async () => {
  const { createHermitSurpsAdventureWorkflow } = await import("../src/surps-adventure.js");
  const campaign = {
    schemaVersion: 1,
    title: "The Bell Beneath the Mire",
    pitch: "A village hears a bell from a drowned monastery.",
    premise: "Rival seekers enter a wetland where memory and testimony disagree.",
    intendedAudience: "A small group and a human GM.",
    toneAndSafety: "Eerie folklore, peril without graphic detail; pause or veil claustrophobia.",
    themes: ["memory", "trust", "obligation"],
    playerHooks: ["A missing relative left a map.", "A patron wants the bell recovered."],
    locations: [{ name: "Reedcross", purpose: "Home base", description: "A village on stilts." }],
    npcs: [{ name: "Mara Venn", role: "Ferrymaster", motivation: "Protect her family",
      whatTheyKnow: "She heard the bell twice.", portrayal: "Practical, guarded, dry humor." }],
    sessions: [{ title: "The First Toll", objective: "Find the source without deciding whose testimony is true.",
      opening: "A bell sounds beneath a cloudless sky.",
      scenes: [{ title: "The Ferry", situation: "Two witnesses disagree about the route.",
        choices: ["Trust the ferrymaster.", "Follow the old map."] }],
      gmQuestions: ["Who benefits if the monastery is found?"],
      closingHook: "A second bell answers from inland." }],
    unresolvedRuleQuestions: [{ question: "How should a hazardous crossing be adjudicated?",
      owner: "Selected SURPS rulebook / human GM" }],
    continuityNotes: ["The bell's origin remains unresolved."]
  };
  const workflow = await createHermitSurpsAdventureWorkflow({
    draftMetadata: {
      draftId: "campaign:drowned-bell-e2e",
      title: campaign.title,
      description: campaign.pitch
    },
    generateText: async request => request.purpose === "topic"
      ? "Create an eerie, player-driven wetland mystery."
      : JSON.stringify(campaign)
  });
  const draft = workflow.creatorDraft;
  assert.equal(workflow.campaign.title, campaign.title);
  assert.equal(draft.publication.status, "not-published");
  assert.equal(draft.creatorReview.status, "pending");

  const revisionId = "revision:drowned-bell-e2e:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:drowned-bell-e2e:1",
    revisionId,
    reviewerRef: "host-actor:campaign-creator",
    decision: "accepted",
    reviewedAt: "2026-12-15T00:00:00Z",
    note: "Reviewed this exact SURPS campaign revision."
  });
  const rightsDeclaration = {
    draftId: draft.draftId,
    revisionId,
    attestorRef: "host-actor:campaign-creator",
    assertedAt: "2026-12-15T00:01:00Z",
    statement: "Integration fixture: the creator reviewed and authorizes this exact campaign for private publication.",
    reviewedSourceIds: []
  };
  const publicationId = "publication:drowned-bell-e2e";
  const assetId = "asset:drowned-bell-e2e";
  const adapter = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl,
    authorizePublication: async context =>
      context.publicationId === publicationId &&
      context.revisionId === revisionId &&
      context.visibility === "private"
  });

  const result = await adapter.publishReviewedDraft({
    draft,
    revisionId,
    creatorReview,
    rightsDeclaration,
    creatorIdentity: { id: "creator:campaign-test", displayName: "Campaign Integration Test" },
    publicationId,
    assetId,
    updatedAt: "2026-12-15T00:02:00Z"
  });
  assert.equal(result.localOnly, true);
  assert.equal(result.asset.assetId, assetId);

  const publicationResponse = await fetch(new URL(
    "v1/channels/" + encodeURIComponent(publicationId), baseUrl
  ));
  assert.equal(publicationResponse.status, 200);
  const publication = await publicationResponse.json();
  assert.equal(publication.schema, "creator-network.channel/1");
  assert.equal(publication.visibility, "private");
  assert.equal(publication.content[0].id, assetId);
  assert.equal(publication.content[0].mediaType, "text/markdown; charset=utf-8");
  assert.equal(publication.rightsDeclarations[0].resourceId, assetId);
  assert.equal(publication.provenanceRecords[0].actorId, "agent:hermit");
  assert.equal(publication.provenanceRecords[0].originatorId, undefined);

  const mediaResponse = await fetch(new URL(
    "v1/assets/" + encodeURIComponent(assetId), baseUrl
  ));
  assert.equal(mediaResponse.status, 200);
  const mediaBytes = Buffer.from(await mediaResponse.arrayBuffer());
  const reference = publication.content[0];
  assert.equal(mediaBytes.length, reference.lengthBytes);
  assert.equal(createHash("sha256").update(mediaBytes).digest("hex"), reference.sha256);
  const markdown = mediaBytes.toString("utf8");
  assert.match(markdown, /The Bell Beneath the Mire/);
  assert.match(markdown, /## Creator declaration/);
  assert.match(markdown, /campaign:drowned-bell-e2e/);
  assert.match(markdown, /Selected SURPS rulebook \/ human GM/);
});
