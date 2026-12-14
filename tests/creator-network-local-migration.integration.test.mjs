import test from "node:test";
import assert from "node:assert/strict";
import { createHermitCreatorWorkflow } from "../src/hermit-creator-workflow.js";
import { createHermitCreatorReview } from "../src/hermit-creator-journal.js";
import { createHermitCreatorNetworkLocalHostAdapter } from "../src/creator-network-local-host-adapter.js";
import { createHermitCreatorNetworkLocalMigrationAdapter } from "../src/creator-network-local-migration.js";

const sourceBaseUrl = process.env.CREATORNETWORK_SOURCE_BASE_URL;
const destinationBaseUrl = process.env.CREATORNETWORK_DESTINATION_BASE_URL;

test("Hermit migrates a private publication between two independent local Creator Node origins", {
  skip: !sourceBaseUrl || !destinationBaseUrl
}, async () => {
  const workflow = await createHermitCreatorWorkflow({
    maxRevisions: 0,
    draftMetadata: {
      draftId: "draft:hermit-migration-001",
      title: "A Creator's Work Has an Origin",
      description: "A local portability proof.",
      format: "field-note"
    },
    generateText: async request => request.purpose === "topic"
      ? "Why a creator should be able to move their work."
      : "This tutorial demonstrates a creator-controlled publication that can be copied to a second independent local origin while preserving the publication identity and exact media bytes."
  });
  const draft = workflow.draft;
  const revisionId = "revision:hermit-migration-001:1";
  const creatorReview = createHermitCreatorReview({
    reviewId: "review:hermit-migration-001:1",
    revisionId,
    reviewerRef: "host-actor:migration-test",
    decision: "accepted",
    reviewedAt: "2026-12-14T01:00:00Z",
    note: "Reviewed for local origin migration proof."
  });
  const rightsDeclaration = {
    draftId: draft.draftId,
    revisionId,
    attestorRef: "host-actor:migration-test",
    assertedAt: "2026-12-14T01:01:00Z",
    statement: "The test authorizes this exact fixture text for local publication and migration.",
    reviewedSourceIds: []
  };
  const publicationId = "publication:hermit-migration-001";
  const assetId = "asset:hermit-migration-001";
  const publisher = createHermitCreatorNetworkLocalHostAdapter({
    baseUrl: sourceBaseUrl,
    authorizePublication: async context =>
      context.publicationId === publicationId && context.visibility === "private"
  });
  const published = await publisher.publishReviewedDraft({
    draft,
    revisionId,
    creatorReview,
    rightsDeclaration,
    creatorIdentity: { id: "creator:migration-test", displayName: "Migration Test Creator" },
    publicationId,
    assetId,
    updatedAt: "2026-12-14T01:02:00Z"
  });

  const migration = createHermitCreatorNetworkLocalMigrationAdapter({
    authorizeMigration: async context =>
      context.publicationId === publicationId &&
      context.sourceOrigin === new URL(sourceBaseUrl).origin &&
      context.destinationOrigin === new URL(destinationBaseUrl).origin
  });
  const moved = await migration.migratePrivateTextPublication({
    sourceBaseUrl,
    destinationBaseUrl,
    publicationId
  });

  assert.equal(moved.publicationId, publicationId);
  assert.equal(moved.assetId, assetId);
  assert.equal(moved.revision, 1);
  assert.equal(moved.sha256, published.asset.sha256);
  assert.equal(moved.lengthBytes, published.asset.lengthBytes);
  assert.equal(moved.sourceOrigin, new URL(sourceBaseUrl).origin);
  assert.equal(moved.destinationOrigin, new URL(destinationBaseUrl).origin);
  assert.equal(moved.localOnly, true);
  assert.equal(moved.providerIndependenceProven, false);
  assert.equal(moved.proofScope, "two-independent-local-Creator-Node-instances");

  const sourcePublication = await fetch(new URL(
    "v1/channels/" + encodeURIComponent(publicationId), sourceBaseUrl
  )).then(response => response.json());
  const destinationPublication = await fetch(new URL(
    "v1/channels/" + encodeURIComponent(publicationId), destinationBaseUrl
  )).then(response => response.json());

  assert.equal(sourcePublication.publicationId, destinationPublication.publicationId);
  assert.equal(sourcePublication.content[0].sha256, destinationPublication.content[0].sha256);
  assert.notEqual(sourcePublication.content[0].sourceUri, destinationPublication.content[0].sourceUri);
  assert.equal(destinationPublication.content[0].sourceUri.startsWith(new URL(destinationBaseUrl).origin), true);
  assert.deepEqual(destinationPublication.rightsDeclarations, sourcePublication.rightsDeclarations);
  assert.deepEqual(destinationPublication.provenanceRecords, sourcePublication.provenanceRecords);
  assert.equal(destinationPublication.rightsDeclarations[0].resourceId, assetId);
  assert.equal(destinationPublication.provenanceRecords[0].outputContentId, assetId);
});
