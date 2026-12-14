import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createHermitCreatorWorkflow } from "../src/hermit-creator-workflow.js";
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
