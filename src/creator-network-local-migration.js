import { createHash } from "node:crypto";

const CHANNEL_SCHEMA = "creator-network.channel/1";
const TEXT_MEDIA_TYPE = "text/markdown; charset=utf-8";
const MAX_MIGRATED_BYTES = 2 * 1024 * 1024;

function fail(code, message, { assetUploaded = false } = {}) {
  const error = new Error(message);
  error.name = "HermitCreatorNetworkMigrationError";
  error.code = code;
  error.assetUploaded = assetUploaded;
  throw error;
}

function localOrigin(value, label) {
  let url;
  try { url = new URL(value); }
  catch { throw new TypeError(label + " must be an absolute loopback URL."); }
  const host = url.hostname.toLowerCase();
  const isLoopback = host === "127.0.0.1" || host === "localhost" || host === "[::1]";
  if (!isLoopback || url.protocol !== "http:" || url.username || url.password ||
      url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) {
    throw new TypeError(label + " must be an HTTP loopback origin without credentials, path, query, or fragment.");
  }
  return new URL("/", url);
}

function identifier(value, label) {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(value) ||
      value === "." || value === "..") {
    throw new TypeError(label + " must be a path-safe opaque identifier.");
  }
  return value;
}

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function verifyBytes(bytes, reference, label) {
  if (bytes.byteLength !== reference.lengthBytes ||
      digest(bytes) !== reference.sha256) {
    fail("ASSET_INTEGRITY_MISMATCH", label + " bytes did not match the publication's length/SHA-256 reference.");
  }
}

async function json(response, label) {
  try { return await response.json(); }
  catch { fail("INVALID_RESPONSE", "Creator Node returned invalid " + label + " JSON."); }
}

async function fetchChecked(fetchImpl, url, init, expectedStatus, label, signal) {
  let response;
  try { response = await fetchImpl(url, { ...init, signal }); }
  catch (error) {
    if (signal?.aborted) throw signal.reason ?? error;
    fail("NETWORK_FAILURE", label + " request failed: " + error.message);
  }
  if (response.status !== expectedStatus) {
    fail("HTTP_" + response.status, label + " returned HTTP " + response.status + ".");
  }
  return response;
}

/**
 * Copies one private, revision-1 Markdown publication between two independent
 * loopback Creator Node instances using only their existing GET/PUT routes.
 * This is a local origin-portability proof, not a second-provider or public-host proof.
 */
export function createHermitCreatorNetworkLocalMigrationAdapter({
  fetchImpl = globalThis.fetch,
  authorizeMigration
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A host fetch implementation is required.");
  if (typeof authorizeMigration !== "function") {
    throw new TypeError("A host-owned authorizeMigration callback is required.");
  }

  return Object.freeze({
    async migratePrivateTextPublication({
      sourceBaseUrl,
      destinationBaseUrl,
      publicationId,
      signal
    } = {}) {
      const source = localOrigin(sourceBaseUrl, "sourceBaseUrl");
      const destination = localOrigin(destinationBaseUrl, "destinationBaseUrl");
      if (source.origin === destination.origin) {
        throw new TypeError("Source and destination must be two distinct local origins.");
      }
      const safePublicationId = identifier(publicationId, "publicationId");
      const context = Object.freeze({
        publicationId: safePublicationId,
        sourceOrigin: source.origin,
        destinationOrigin: destination.origin,
        scope: "private-text-publication-migration"
      });

      if (signal?.aborted) throw signal.reason ?? new DOMException("Migration cancelled.", "AbortError");
      if (await authorizeMigration(context) !== true) {
        fail("HOST_AUTHORIZATION_REQUIRED", "The trusted host did not authorize this exact migration.");
      }

      const sourcePublicationUrl = new URL("v1/channels/" + encodeURIComponent(safePublicationId), source);
      const sourcePublicationResponse = await fetchChecked(
        fetchImpl, sourcePublicationUrl, { method: "GET" }, 200, "Source publication read", signal
      );
      const sourcePublication = await json(sourcePublicationResponse, "source publication");

      if (sourcePublication.schema !== CHANNEL_SCHEMA ||
          sourcePublication.publicationId !== safePublicationId ||
          sourcePublication.visibility !== "private" ||
          sourcePublication.revision !== 1 ||
          !Array.isArray(sourcePublication.content) ||
          sourcePublication.content.length !== 1) {
        fail("UNSUPPORTED_PUBLICATION", "Only a private revision-1 publication with one content reference can be migrated by this proof.");
      }

      const reference = sourcePublication.content[0];
      const assetId = identifier(reference.id, "content asset ID");
      if (reference.resourceKind !== "media" ||
          reference.mediaType !== TEXT_MEDIA_TYPE ||
          !Number.isSafeInteger(reference.lengthBytes) ||
          reference.lengthBytes < 1 || reference.lengthBytes > MAX_MIGRATED_BYTES ||
          typeof reference.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(reference.sha256)) {
        fail("UNSUPPORTED_ASSET", "The local migration proof accepts one bounded finalized Markdown media asset only.");
      }

      const sourceAssetUrl = new URL("v1/assets/" + encodeURIComponent(assetId), source);
      const sourceAssetResponse = await fetchChecked(
        fetchImpl, sourceAssetUrl, { method: "GET" }, 200, "Source asset read", signal
      );
      const sourceMediaType = sourceAssetResponse.headers.get("content-type");
      if (sourceMediaType !== reference.mediaType) {
        fail("ASSET_MEDIA_TYPE_MISMATCH", "The source asset media type did not match the publication reference.");
      }
      const bytes = new Uint8Array(await sourceAssetResponse.arrayBuffer());
      verifyBytes(bytes, reference, "Source");

      const destinationAssetUrl = new URL("v1/assets/" + encodeURIComponent(assetId), destination);
      const uploadResponse = await fetchImpl(destinationAssetUrl, {
        method: "PUT",
        headers: {
          "Content-Type": reference.mediaType,
          "X-Content-SHA256": reference.sha256
        },
        body: bytes,
        signal
      }).catch(error => {
        if (signal?.aborted) throw signal.reason ?? error;
        fail("DESTINATION_UPLOAD_FAILED", "Destination asset upload failed: " + error.message);
      });
      if (uploadResponse.status !== 201) {
        fail("DESTINATION_UPLOAD_FAILED", "Destination asset upload returned HTTP " + uploadResponse.status + ".");
      }

      const descriptor = await json(uploadResponse, "destination asset descriptor");
      if (descriptor.assetId !== assetId || descriptor.mediaType !== reference.mediaType ||
          descriptor.lengthBytes !== reference.lengthBytes || descriptor.sha256 !== reference.sha256) {
        fail("DESTINATION_DESCRIPTOR_MISMATCH", "Destination asset descriptor did not match the source bytes.", { assetUploaded: true });
      }

      const migratedPublication = Object.freeze({
        ...sourcePublication,
        content: Object.freeze([Object.freeze({
          ...reference,
          sourceUri: destinationAssetUrl.href
        })])
      });
      const destinationPublicationUrl = new URL("v1/channels/" + encodeURIComponent(safePublicationId), destination);
      let publicationResponse;
      try {
        publicationResponse = await fetchImpl(destinationPublicationUrl, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "If-None-Match": "*"
          },
          body: JSON.stringify(migratedPublication),
          signal
        });
      } catch (error) {
        if (signal?.aborted) throw signal.reason ?? error;
        fail("DESTINATION_PUBLICATION_FAILED", "Destination asset was stored, but channel creation failed: " + error.message, { assetUploaded: true });
      }
      if (publicationResponse.status !== 204) {
        fail("DESTINATION_PUBLICATION_FAILED", "Destination asset was stored, but channel creation returned HTTP " + publicationResponse.status + ".", { assetUploaded: true });
      }

      const destinationReadResponse = await fetchChecked(
        fetchImpl, destinationPublicationUrl, { method: "GET" }, 200, "Destination publication read-back", signal
      );
      const destinationRead = await json(destinationReadResponse, "destination publication");
      if (destinationRead.publicationId !== safePublicationId ||
          destinationRead.revision !== sourcePublication.revision ||
          destinationRead.content?.[0]?.id !== assetId ||
          destinationRead.content?.[0]?.sha256 !== reference.sha256 ||
          destinationRead.content?.[0]?.sourceUri !== destinationAssetUrl.href) {
        fail("DESTINATION_PUBLICATION_MISMATCH", "Destination publication read-back did not preserve the source identity and exact asset reference.", { assetUploaded: true });
      }

      const destinationAssetResponse = await fetchChecked(
        fetchImpl, destinationAssetUrl, { method: "GET" }, 200, "Destination asset read-back", signal
      );
      if (destinationAssetResponse.headers.get("content-type") !== reference.mediaType) {
        fail("DESTINATION_MEDIA_TYPE_MISMATCH", "Destination asset media type changed during migration.", { assetUploaded: true });
      }
      const destinationBytes = new Uint8Array(await destinationAssetResponse.arrayBuffer());
      verifyBytes(destinationBytes, reference, "Destination");

      return Object.freeze({
        publicationId: safePublicationId,
        revision: sourcePublication.revision,
        assetId,
        lengthBytes: destinationBytes.byteLength,
        sha256: digest(destinationBytes),
        sourceOrigin: source.origin,
        destinationOrigin: destination.origin,
        localOnly: true,
        providerIndependenceProven: false,
        proofScope: "two-independent-local-Creator-Node-instances"
      });
    }
  });
}
