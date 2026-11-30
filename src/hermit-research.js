const DEFAULT_MAX_RESULTS = 5;
const HARD_MAX_RESULTS = 8;
const MAX_QUERY_LENGTH = 240;
const MAX_TITLE_LENGTH = 180;
const MAX_SNIPPET_LENGTH = 700;

function boundedText(value, label, maxLength, { optional = false } = {}) {
  if (optional && (value === undefined || value === null || value === "")) return "";
  if (typeof value !== "string") throw new TypeError(`Research ${label} must be text.`);
  const text = value.trim();
  if (!text && optional) return "";
  if (!text || text.length > maxLength) {
    throw new RangeError(`Research ${label} must contain 1 to ${maxLength} characters.`);
  }
  return text;
}

function safeHttpsUrl(value, label, { optional = false } = {}) {
  if (optional && (value === undefined || value === null || value === "")) return null;
  if (typeof value !== "string" || value.length > 2_048) {
    throw new TypeError(`Research ${label} must be a bounded HTTPS URL.`);
  }
  let url;
  try { url = new URL(value); } catch {
    throw new TypeError(`Research ${label} must be a valid HTTPS URL.`);
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new TypeError(`Research ${label} must be HTTPS and must not contain credentials.`);
  }
  return url.href;
}

function plainRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return false;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const allowed = new Set(["title", "url", "snippet", "sourceName", "previewUrl"]);
  return Reflect.ownKeys(descriptors).every(key =>
    typeof key === "string" && allowed.has(key) &&
    descriptors[key].enumerable && Object.hasOwn(descriptors[key], "value"));
}

/**
 * Convert untrusted host search results into a small, display-safe source list.
 * Page HTML, scripts, instructions, and executable content are never accepted.
 */
export function normalizeHermitResearchResults(results, {
  maxResults = DEFAULT_MAX_RESULTS,
  retrievedAt = new Date().toISOString()
} = {}) {
  if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > HARD_MAX_RESULTS) {
    throw new RangeError(`maxResults must be an integer from 1 to ${HARD_MAX_RESULTS}.`);
  }
  if (!Array.isArray(results) || results.length > 25) {
    throw new TypeError("Research adapter must return an array containing at most 25 records.");
  }
  const retrievalTime = new Date(retrievedAt);
  if (!Number.isFinite(retrievalTime.getTime())) throw new TypeError("Research retrieval time must be a valid date.");
  const seen = new Set();
  const sources = [];
  for (const record of results) {
    if (!plainRecord(record)) throw new TypeError("Each research result must be a plain data record.");
    const title = boundedText(record.title, "title", MAX_TITLE_LENGTH);
    const url = safeHttpsUrl(record.url, "source URL");
    if (seen.has(url)) continue;
    seen.add(url);
    const snippet = boundedText(record.snippet ?? "", "snippet", MAX_SNIPPET_LENGTH, { optional: true });
    const sourceName = boundedText(record.sourceName ?? new URL(url).hostname, "source name", 120);
    const previewUrl = safeHttpsUrl(record.previewUrl, "preview URL", { optional: true });
    sources.push(Object.freeze({
      id: `source-${sources.length + 1}`,
      title,
      url,
      snippet,
      sourceName,
      retrievedAt: retrievalTime.toISOString(),
      previewUrl
    }));
    if (sources.length === maxResults) break;
  }
  return Object.freeze(sources);
}

/**
 * Build a bounded research boundary around a host-owned search function.
 * The host retains network access, credentials, source display, and attribution.
 */
export function createHermitResearchAdapter({
  search,
  maxResults = DEFAULT_MAX_RESULTS,
  now = () => new Date()
} = {}) {
  if (typeof search !== "function") throw new TypeError("A host-owned search adapter is required.");
  if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > HARD_MAX_RESULTS) {
    throw new RangeError(`maxResults must be an integer from 1 to ${HARD_MAX_RESULTS}.`);
  }
  if (typeof now !== "function") throw new TypeError("now must be a host-supplied clock function.");

  return Object.freeze({
    async research(query, { signal } = {}) {
      const safeQuery = boundedText(query, "query", MAX_QUERY_LENGTH);
      if (signal?.aborted) throw signal.reason ?? new DOMException("Research cancelled.", "AbortError");
      const response = await search({ query: safeQuery, limit: maxResults, signal });
      if (signal?.aborted) throw signal.reason ?? new DOMException("Research cancelled.", "AbortError");
      const timestamp = now();
      return normalizeHermitResearchResults(response, {
        maxResults,
        retrievedAt: timestamp instanceof Date ? timestamp.toISOString() : timestamp
      });
    }
  });
}
