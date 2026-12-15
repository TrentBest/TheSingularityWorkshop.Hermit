import { createHash } from "node:crypto";

const CHANNEL_SCHEMA = "creator-network.channel/1";
const MEDIA_TYPE = "text/markdown; charset=utf-8";
const ATTRIBUTION =
  "Hermit-assisted work; creator review and a creator rights assertion were recorded by the host. " +
  "The assertion is not independent ownership, permission, or legal verification.";

export class HermitCreatorNetworkHandoffError extends Error {
  constructor(code, message, { assetUploaded = false, publicationCreated = null } = {}) {
    super(message);
    this.name = "HermitCreatorNetworkHandoffError";
    this.code = code;
    this.assetUploaded = assetUploaded;
    this.publicationCreated = publicationCreated;
    this.publicationState = publicationCreated === true ? "created" : publicationCreated === false ? "not-created" : "unknown";
  }
}

function fail(code, message, options) {
  throw new HermitCreatorNetworkHandoffError(code, message, options);
}

function dataRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !descriptors[key].enumerable ||
    !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " must not contain hidden, symbol, or accessor-backed fields.");
  }
  return value;
}

function requiredText(value, label, maximum = 500) {
  if (typeof value !== "string") throw new TypeError(label + " must be text.");
  const result = value.trim();
  if (!result || result.length > maximum) {
    throw new RangeError(label + " must contain 1 to " + maximum + " characters.");
  }
  return result;
}

function safeId(value, label) {
  const result = requiredText(value, label, 200);
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(result) || result === "." || result === "..") {
    throw new TypeError(label + " must be a path-safe opaque identifier.");
  }
  return result;
}

function validTimestamp(value, label) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
    throw new TypeError(label + " must be a valid timestamp.");
  }
  return new Date(value).toISOString();
}

function loopbackBaseUrl(value) {
  let url;
  try { url = new URL(value); }
  catch { throw new TypeError("Creator Node baseUrl must be an absolute loopback URL."); }

  const host = url.hostname.toLowerCase();
  const loopback = host === "127.0.0.1" || host === "localhost" || host === "[::1]";
  if (!loopback || url.protocol !== "http:" || url.username || url.password ||
      url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) {
    throw new TypeError(
      "This adapter supports only the unauthenticated local Creator Node over HTTP loopback; remote hosts are not supported."
    );
  }
  return new URL("/", url);
}

function snapshotIdentity(value) {
  dataRecord(value, "creatorIdentity");
  const id = safeId(value.id, "creatorIdentity.id");
  const displayName = value.displayName == null ? null : requiredText(value.displayName, "creatorIdentity.displayName", 180);
  let profileUri = null;
  if (value.profileUri != null && value.profileUri !== "") {
    const parsed = new URL(requiredText(value.profileUri, "creatorIdentity.profileUri", 2048));
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      throw new TypeError("creatorIdentity.profileUri must be HTTPS without embedded credentials.");
    }
    profileUri = parsed.href;
  }
  return Object.freeze({ id, displayName, profileUri });
}

function snapshotReview(value, revisionId) {
  dataRecord(value, "creatorReview");
  if (value.recordType !== "hermit.creator-review/1" || value.decision !== "accepted" ||
      value.revisionId !== revisionId) {
    throw new TypeError("An accepted Hermit review for this exact draft revision is required.");
  }
  return Object.freeze({
    reviewId: safeId(value.reviewId, "creatorReview.reviewId"),
    revisionId,
    reviewerRef: safeId(value.reviewerRef, "creatorReview.reviewerRef"),
    decision: "accepted",
    reviewedAt: validTimestamp(value.reviewedAt, "creatorReview.reviewedAt"),
    note: typeof value.note === "string" ? value.note.slice(0, 1000) : ""
  });
}

function snapshotRightsAssertion(value, draft, revisionId) {
  dataRecord(value, "rightsDeclaration");
  if (value.draftId !== draft.draftId || value.revisionId !== revisionId) {
    throw new TypeError("The creator rights assertion must identify this exact draft and revision.");
  }
  const reviewedSourceIds = value.reviewedSourceIds;
  if (!Array.isArray(reviewedSourceIds) ||
      reviewedSourceIds.some(id => typeof id !== "string") ||
      new Set(reviewedSourceIds).size !== reviewedSourceIds.length) {
    throw new TypeError("rightsDeclaration.reviewedSourceIds must be a unique list of reviewed source IDs.");
  }
  const expectedSourceIds = draft.provenance.sources.map(source => source.id).sort();
  if ([...reviewedSourceIds].sort().join("\n") !== expectedSourceIds.join("\n")) {
    throw new TypeError("Every source in the draft must be explicitly included in the creator's source review.");
  }
  return Object.freeze({
    draftId: draft.draftId,
    revisionId,
    attestorRef: safeId(value.attestorRef, "rightsDeclaration.attestorRef"),
    assertedAt: validTimestamp(value.assertedAt, "rightsDeclaration.assertedAt"),
    statement: requiredText(value.statement, "rightsDeclaration.statement", 1200),
    reviewedSourceIds: Object.freeze([...reviewedSourceIds])
  });
}

function serializeDraft(draft, rightsDeclaration) {
  // Preserve Hermit's selected content form and immutable source revision in the
  // finalized Markdown asset without inventing a CreatorNetwork wire-schema field.
  const frontMatter = [
    "---",
    "hermit_draft:",
    "  contract_version: " + JSON.stringify(draft.contractVersion),
    "  draft_id: " + JSON.stringify(draft.draftId),
    "  revision_id: " + JSON.stringify(rightsDeclaration.revisionId),
    "  format: " + JSON.stringify(draft.format),
    "---",
    ""
  ];
  const sections = [
    "# " + draft.title,
    draft.description ? draft.description : "",
    draft.body,
    "",
    "## Creator declaration",
    rightsDeclaration.statement,
    "",
    "_This is a creator assertion. CreatorNetwork does not independently verify ownership, licensing, or permission._"
  ];
  if (draft.provenance.sources.length) {
    sections.push("", "## Research sources");
    for (const source of draft.provenance.sources) {
      const retrieved = source.retrievedAt ? " (retrieved " + source.retrievedAt + ")" : "";
      sections.push("- [" + source.title.replaceAll("]", "\\]") + "](" + source.url + ") — " +
        source.sourceName + retrieved + ". Source claims have not been independently verified.");
    }
  }
  sections.push("", "---", "",
    "_Prepared with Hermit. Creator review recorded for revision " + rightsDeclaration.revisionId + "._");
  return frontMatter.concat(
    sections.filter((line, index) => line !== "" || (index > 0 && sections[index - 1] !== ""))
  ).join("\n") + "\n";
}

async function responseJson(response, label) {
  try { return await response.json(); }
  catch { fail("INVALID_" + label.toUpperCase(), "Creator Node returned an invalid " + label + " response."); }
}

/**
 * Creates a host-owned, local-only bridge from an explicitly reviewed Hermit text
 * draft to CreatorNetwork's existing channel/1 and finalized-media endpoints.
 *
 * The model cannot invoke this adapter. The host must call publishReviewedDraft
 * after authenticating the creator/reviewer and authorizing this exact publication.
 * A creator rights assertion is retained as an assertion, never treated as legal proof.
 */
export function createHermitCreatorNetworkLocalHostAdapter({
  baseUrl,
  fetchImpl = globalThis.fetch,
  authorizePublication
} = {}) {
  const base = loopbackBaseUrl(baseUrl);
  if (typeof fetchImpl !== "function") throw new TypeError("A host fetch implementation is required.");
  if (typeof authorizePublication !== "function") {
    throw new TypeError("A host-owned authorizePublication callback is required.");
  }

  return Object.freeze({
    async publishReviewedDraft({
      draft,
      revisionId,
      creatorReview,
      rightsDeclaration,
      creatorIdentity,
      publicationId,
      assetId,
      updatedAt,
      visibility = "private",
      signal
    } = {}) {
      dataRecord(draft, "draft");
      if (draft.status !== "draft" || draft.publication?.status !== "not-published" ||
          typeof draft.body !== "string" || !draft.body.trim() ||
          !draft.provenance || !Array.isArray(draft.provenance.sources)) {
        throw new TypeError("Only a complete, unpublished Hermit creator draft can be handed off.");
      }

      const safeRevisionId = safeId(revisionId, "revisionId");
      const safePublicationId = safeId(publicationId, "publicationId");
      const safeAssetId = safeId(assetId, "assetId");
      const review = snapshotReview(creatorReview, safeRevisionId);
      const rights = snapshotRightsAssertion(rightsDeclaration, draft, safeRevisionId);
      const identity = snapshotIdentity(creatorIdentity);
      const timestamp = validTimestamp(updatedAt, "updatedAt");
      if (visibility !== "private") {
        throw new TypeError("The local Creator Node handoff supports private visibility only.");
      }

      const authorizationContext = Object.freeze({
        draftId: draft.draftId,
        revisionId: safeRevisionId,
        publicationId: safePublicationId,
        assetId: safeAssetId,
        creatorIdentity: identity,
        creatorReview: review,
        rightsDeclaration: rights,
        visibility,
        target: "local-loopback-creator-node"
      });

      if (signal?.aborted) throw signal.reason ?? new DOMException("Publication cancelled.", "AbortError");
      if (await authorizePublication(authorizationContext) !== true) {
        fail("HOST_AUTHORIZATION_REQUIRED", "The trusted host did not authorize this exact creator publication.");
      }

      const bytes = new TextEncoder().encode(serializeDraft(draft, rights));
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const assetUrl = new URL("v1/assets/" + encodeURIComponent(safeAssetId), base);
      let assetResponse;
      try {
        assetResponse = await fetchImpl(assetUrl, {
          method: "PUT",
          headers: {
            "Content-Type": MEDIA_TYPE,
            "X-Content-SHA256": sha256
          },
          body: bytes,
          signal
        });
      } catch (error) {
        if (signal?.aborted) throw signal.reason ?? error;
        throw new HermitCreatorNetworkHandoffError("ASSET_UPLOAD_FAILED", "Creator Node media upload failed: " + error.message);
      }
      if (assetResponse.status !== 201) {
        fail("ASSET_UPLOAD_FAILED", "Creator Node rejected the finalized text asset (HTTP " + assetResponse.status + ").");
      }

      const descriptor = await responseJson(assetResponse, "asset descriptor");
      if (descriptor.assetId !== safeAssetId || descriptor.mediaType !== MEDIA_TYPE ||
          descriptor.lengthBytes !== bytes.byteLength || descriptor.sha256 !== sha256) {
        fail("ASSET_DESCRIPTOR_MISMATCH",
          "Creator Node's finalized asset descriptor did not match the exact uploaded bytes.",
          { assetUploaded: true });
      }

      const publication = Object.freeze({
        schema: CHANNEL_SCHEMA,
        publicationId: safePublicationId,
        creator: identity,
        title: draft.title,
        description: draft.description || null,
        visibility,
        revision: 1,
        updatedAt: timestamp,
        content: Object.freeze([Object.freeze({
          id: descriptor.assetId,
          mediaType: descriptor.mediaType,
          lengthBytes: descriptor.lengthBytes,
          sha256: descriptor.sha256,
          sourceUri: assetUrl.href,
          resourceKind: "media",
          version: null
        })]),
        attribution: ATTRIBUTION,
        // JsonSerializerDefaults.Web serializes enums numerically in the current channel/1 host.
        // These are creator assertions attached to this exact finalized artifact, not verified grants.
        rightsDeclarations: Object.freeze([Object.freeze({
          declarationId: "rights:" + safePublicationId + ":1",
          resourceId: descriptor.assetId,
          rightsHolderId: identity.id,
          grantedActions: Object.freeze([0, 1]), // Host, Display
          status: 0, // Asserted
          audienceScope: "private"
        })]),
        provenanceRecords: Object.freeze([Object.freeze({
          recordId: "provenance:" + safePublicationId + ":1",
          outputContentId: descriptor.assetId,
          actorId: "agent:hermit",
          // A rights-holder assertion does not establish authorship; keep originator explicitly unknown.
          originatorStatus: 1, // Unknown
          operation: "assisted-authoring",
          occurredAt: rights.assertedAt,
          inputs: Object.freeze(draft.provenance.sources.map(source => Object.freeze({
            kind: 3, // ExternalEvidence
            id: source.id
          }))),
          changes: Object.freeze([
            "Hermit-assisted text draft reviewed by the host and creator for this exact immutable draft revision."
          ]),
          toolName: "Hermit",
          toolVersion: draft.contractVersion
        })])
      });

      if (signal?.aborted) throw signal.reason ?? new DOMException("Publication cancelled.", "AbortError");
      const publicationUrl = new URL("v1/channels/" + encodeURIComponent(safePublicationId), base);
      let publicationResponse;
      try {
        publicationResponse = await fetchImpl(publicationUrl, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "If-None-Match": "*"
          },
          body: JSON.stringify(publication),
          signal
        });
      } catch (error) {
        if (signal?.aborted) throw signal.reason ?? error;
        throw new HermitCreatorNetworkHandoffError(
          "PUBLICATION_FAILED_AFTER_ASSET_UPLOAD",
          "The asset was stored, but the channel write outcome is unknown: " + error.message,
          { assetUploaded: true, publicationCreated: null }
        );
      }
      if (publicationResponse.status !== 204) {
        fail("PUBLICATION_FAILED_AFTER_ASSET_UPLOAD",
          "The asset was stored, but Creator Node did not create the channel (HTTP " + publicationResponse.status + ").",
          { assetUploaded: true, publicationCreated: false });
      }

      // A successful conditional write is not yet proof that a consumer can retrieve
      // the publication and the exact finalized bytes. Verify both through read routes.
      let publicationReadbackResponse;
      try {
        publicationReadbackResponse = await fetchImpl(publicationUrl, { method: "GET", signal });
      } catch (error) {
        if (signal?.aborted) throw signal.reason ?? error;
        throw new HermitCreatorNetworkHandoffError(
          "PUBLICATION_READBACK_FAILED",
          "The channel was created, but publication read-back failed: " + error.message,
          { assetUploaded: true, publicationCreated: true }
        );
      }
      if (publicationReadbackResponse.status !== 200) {
        fail("PUBLICATION_READBACK_FAILED",
          "The channel was created, but Creator Node could not return it (HTTP " + publicationReadbackResponse.status + ").",
          { assetUploaded: true, publicationCreated: true });
      }

      const storedPublication = await responseJson(publicationReadbackResponse, "publication read-back");
      const storedContent = Array.isArray(storedPublication.content) ? storedPublication.content[0] : null;
      const hasRightsAssertion = Array.isArray(storedPublication.rightsDeclarations) &&
        storedPublication.rightsDeclarations.some(item => item.resourceId === descriptor.assetId);
      const hasProvenance = Array.isArray(storedPublication.provenanceRecords) &&
        storedPublication.provenanceRecords.some(item => item.outputContentId === descriptor.assetId);
      if (storedPublication.schema !== CHANNEL_SCHEMA ||
          storedPublication.publicationId !== safePublicationId ||
          storedPublication.revision !== 1 ||
          storedPublication.visibility !== "private" ||
          !storedContent ||
          storedContent.id !== descriptor.assetId ||
          storedContent.sha256 !== sha256 ||
          storedContent.lengthBytes !== bytes.byteLength ||
          !hasRightsAssertion || !hasProvenance) {
        fail("PUBLICATION_READBACK_MISMATCH",
          "The stored channel does not preserve the exact publication, asset, rights, and provenance references.",
          { assetUploaded: true, publicationCreated: true });
      }

      let assetReadbackResponse;
      try {
        assetReadbackResponse = await fetchImpl(assetUrl, { method: "GET", signal });
      } catch (error) {
        if (signal?.aborted) throw signal.reason ?? error;
        throw new HermitCreatorNetworkHandoffError(
          "ASSET_READBACK_FAILED",
          "The channel was created, but finalized asset read-back failed: " + error.message,
          { assetUploaded: true, publicationCreated: true }
        );
      }
      if (assetReadbackResponse.status !== 200) {
        fail("ASSET_READBACK_FAILED",
          "The channel was created, but Creator Node could not return the finalized asset (HTTP " + assetReadbackResponse.status + ").",
          { assetUploaded: true, publicationCreated: true });
      }
      const storedBytes = new Uint8Array(await assetReadbackResponse.arrayBuffer());
      const storedSha256 = createHash("sha256").update(storedBytes).digest("hex");
      if (storedBytes.byteLength !== bytes.byteLength || storedSha256 !== sha256 ||
          assetReadbackResponse.headers.get("content-type") !== MEDIA_TYPE) {
        fail("ASSET_READBACK_MISMATCH",
          "The independently retrieved asset bytes do not match the exact finalized Markdown uploaded by Hermit.",
          { assetUploaded: true, publicationCreated: true });
      }

      return Object.freeze({
        publicationId: safePublicationId,
        revision: 1,
        visibility,
        asset: Object.freeze({
          assetId: descriptor.assetId,
          mediaType: descriptor.mediaType,
          lengthBytes: descriptor.lengthBytes,
          sha256: descriptor.sha256
        }),
        publication,
        localOnly: true,
        readbackVerified: true,
        rightsStatus: "creator-assertion-not-independently-verified"
      });
    }
  });
}
