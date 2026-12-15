const REQUEST_SCHEMA = "hermit.model-generation-request/1";
const RESPONSE_SCHEMA = "hermit.model-generation-response/1";
const MAX_SYSTEM_PROMPT_CHARACTERS = 8_000;
const MAX_PROMPT_CHARACTERS = 32_000;
const MAX_OUTPUT_CHARACTERS = 48_000;
const MAX_RESPONSE_BYTES = 64 * 1024;
const DEFAULT_TIMEOUT_MS = 95_000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class AnyAppCreativeModelHostError extends Error {
  constructor(code, message, status = null) {
    super(message);
    this.name = "AnyAppCreativeModelHostError";
    this.code = code;
    this.status = status;
  }
}

function requireBoundedText(value, label, maximum) {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
    throw new TypeError(label + " must be non-empty text within the host limit.");
  }
  return value;
}

function requireLoopbackEndpoint(value) {
  let url;
  try { url = new URL(value); }
  catch { throw new TypeError("AnyApp endpoint must be an absolute loopback URL."); }

  const hostname = url.hostname.toLowerCase();
  const ipv4Parts = hostname.split(".");
  const ipv4Loopback = ipv4Parts.length === 4 &&
    ipv4Parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255) &&
    Number(ipv4Parts[0]) === 127;
  const ipv6Loopback = hostname === "[::1]" || hostname === "::1";

  if (url.protocol !== "http:" || (!ipv4Loopback && !ipv6Loopback) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new TypeError("AnyApp endpoint must be a plain HTTP loopback origin with no path, credentials, query, or fragment.");
  }
  return url.origin;
}

function plainRecord(value, label, allowedKeys) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !allowedKeys.has(key) ||
    !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " contains unsupported, hidden, or accessor-backed fields.");
  }
  return value;
}

function snapshotProvenance(value) {
  const keys = new Set([
    "profileId", "adapterId", "modelId", "modelRevision",
    "providerRequestId", "responseStatus", "completedAt"
  ]);
  plainRecord(value, "AnyApp provenance", keys);

  const required = ["profileId", "adapterId", "modelId", "responseStatus", "completedAt"];
  for (const key of required) requireBoundedText(value[key], "Provenance " + key, 256);

  for (const key of ["modelRevision", "providerRequestId"]) {
    if (value[key] !== null && value[key] !== undefined) {
      requireBoundedText(value[key], "Provenance " + key, 256);
    }
  }
  if (!Number.isFinite(Date.parse(value.completedAt))) {
    throw new TypeError("Provenance completedAt must be a valid timestamp.");
  }

  return Object.freeze({
    profileId: value.profileId,
    adapterId: value.adapterId,
    modelId: value.modelId,
    modelRevision: value.modelRevision ?? null,
    providerRequestId: value.providerRequestId ?? null,
    responseStatus: value.responseStatus,
    completedAt: new Date(value.completedAt).toISOString()
  });
}

function snapshotResponse(value, correlationId) {
  const keys = new Set(["schema", "correlationId", "text", "provenance"]);
  plainRecord(value, "AnyApp creative response", keys);
  if (value.schema !== RESPONSE_SCHEMA) {
    throw new TypeError("AnyApp returned an unsupported creative response schema.");
  }
  if (value.correlationId !== correlationId) {
    throw new TypeError("AnyApp creative response correlation did not match the request.");
  }
  const text = requireBoundedText(value.text, "Creative output", MAX_OUTPUT_CHARACTERS);
  return Object.freeze({
    text,
    provenance: snapshotProvenance(value.provenance)
  });
}

/**
 * Creates a Hermit generateText adapter for a trusted AnyApp desktop launch.
 * The caller must receive endpoint and launchToken from an explicit host handoff;
 * this module never discovers them from public Pages URLs or browser storage.
 */
export function createAnyAppCreativeModelHostAdapter({
  endpoint,
  launchToken,
  fetchImpl = globalThis.fetch,
  createCorrelationId = () => globalThis.crypto?.randomUUID?.(),
  timeoutMs = DEFAULT_TIMEOUT_MS
} = {}) {
  const origin = requireLoopbackEndpoint(endpoint);
  if (typeof launchToken !== "string" || !launchToken.trim() ||
      launchToken.length > 4_096 || launchToken.trim() !== launchToken ||
      /[\u0000-\u001f\u007f]/.test(launchToken)) {
    throw new TypeError("A bounded AnyApp per-launch token is required.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible transport is required.");
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 120_000) {
    throw new RangeError("timeoutMs must be between 1000 and 120000.");
  }

  return Object.freeze({
    async generateText({ purpose, system, prompt, signal } = {}) {
      if (!["topic", "creation", "reflection", "revision"].includes(purpose)) {
        throw new TypeError("Unsupported Hermit creative purpose.");
      }
      requireBoundedText(system, "System prompt", MAX_SYSTEM_PROMPT_CHARACTERS);
      requireBoundedText(prompt, "Prompt", MAX_PROMPT_CHARACTERS);
      if (signal?.aborted) throw signal.reason ?? new DOMException("Creative request cancelled.", "AbortError");

      const correlationId = createCorrelationId();
      if (typeof correlationId !== "string" || !UUID_PATTERN.test(correlationId)) {
        throw new TypeError("The host adapter could not create a valid request correlation ID.");
      }

      const controller = new AbortController();
      let timedOut = false;
      const abortFromCaller = () => controller.abort(signal.reason);
      signal?.addEventListener("abort", abortFromCaller, { once: true });
      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort(new DOMException("AnyApp creative request timed out.", "TimeoutError"));
      }, timeoutMs);

      try {
        const response = await fetchImpl(origin + "/creative/generate", {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
          headers: {
            "Content-Type": "application/json",
            "X-AnyApp-Launch-Token": launchToken
          },
          body: JSON.stringify({
            schema: REQUEST_SCHEMA,
            correlationId,
            purpose,
            systemPrompt: system,
            prompt
          }),
          signal: controller.signal
        });

        if (!response || typeof response.ok !== "boolean") {
          throw new AnyAppCreativeModelHostError("INVALID_TRANSPORT_RESPONSE", "AnyApp returned an invalid transport response.");
        }
        if (!response.ok) {
          const status = Number.isInteger(response.status) ? response.status : null;
          const code = status === 503 ? "HOST_NOT_CONFIGURED"
            : status === 403 ? "HOST_AUTHORIZATION_FAILED"
              : status === 429 ? "HOST_BUSY"
                : status === 504 ? "PROVIDER_TIMEOUT"
                  : status === 502 ? "PROVIDER_FAILURE"
                    : status === 400 ? "HOST_REJECTED_REQUEST"
                      : "HOST_REQUEST_FAILED";
          throw new AnyAppCreativeModelHostError(code, "AnyApp creative generation failed (" + (status ?? "unknown") + ").", status);
        }

        const declaredLength = Number(response.headers?.get?.("Content-Length"));
        if (Number.isFinite(declaredLength) && declaredLength > MAX_RESPONSE_BYTES) {
          throw new AnyAppCreativeModelHostError("RESPONSE_TOO_LARGE", "AnyApp creative response exceeded the client bound.");
        }
        const serialized = await response.text();
        if (typeof serialized !== "string" ||
            new TextEncoder().encode(serialized).byteLength > MAX_RESPONSE_BYTES) {
          throw new AnyAppCreativeModelHostError("RESPONSE_TOO_LARGE", "AnyApp creative response exceeded the client byte bound.");
        }

        let parsed;
        try { parsed = JSON.parse(serialized); }
        catch { throw new AnyAppCreativeModelHostError("INVALID_RESPONSE_JSON", "AnyApp returned malformed creative response JSON."); }
        return snapshotResponse(parsed, correlationId);
      } catch (error) {
        if (signal?.aborted) {
          throw signal.reason ?? new DOMException("Creative request cancelled.", "AbortError");
        }
        if (timedOut) {
          throw new AnyAppCreativeModelHostError("CLIENT_TIMEOUT", "AnyApp creative generation exceeded the client timeout.");
        }
        throw error;
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener("abort", abortFromCaller);
      }
    }
  });
}
