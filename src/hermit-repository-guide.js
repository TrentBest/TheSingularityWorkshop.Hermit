const SCHEMA = "hermit.repository-guide.v1";
const MAX_REPOSITORIES = 256;
const MAX_INTERESTS = 24;
const MAX_TAGS = 32;
const MAX_EVIDENCE = 12;
const MAX_TEXT = 600;
const SHA = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const REPOSITORY_ID = /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i;
const EVIDENCE_STATUSES = new Set(["implemented", "prototype", "planned", "external-dependency"]);
const ROOT_KEYS = ["schema", "revision", "sourceCommit", "generatedAt", "repositories"];
const REPOSITORY_KEYS = ["id", "name", "description", "url", "experienceUrl", "interests", "evidence"];
const EVIDENCE_KEYS = ["id", "claim", "status", "sourceUrl", "sourceCommit"];

function fail(message) {
  const error = new TypeError(`Invalid Hermit repository guide: ${message}`);
  error.code = "INVALID_REPOSITORY_GUIDE";
  throw error;
}

function ownRecord(value, allowed, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    fail(`${label} must be a plain data object.`);
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== "string" || !allowed.includes(key)) fail(`${label} contains an unsupported property.`);
    const descriptor = descriptors[key];
    if (!descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      fail(`${label} must contain enumerable data properties only.`);
    }
  }
  return Object.fromEntries(Object.keys(descriptors).map(key => [key, descriptors[key].value]));
}

function denseArray(value, maximum, label) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length > maximum) {
    fail(`${label} must be a standard array with at most ${maximum} entries.`);
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors).filter(key => key !== "length");
  if (keys.length !== value.length) fail(`${label} must not be sparse or contain extra properties.`);
  const result = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = descriptors[String(index)];
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      fail(`${label} must contain enumerable data entries only.`);
    }
    result.push(descriptor.value);
  }
  if (keys.some(key => typeof key !== "string" || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= value.length)) {
    fail(`${label} contains unsupported array properties.`);
  }
  return result;
}

function text(value, label, maximum = MAX_TEXT) {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
    fail(`${label} must be non-empty text of at most ${maximum} characters.`);
  }
  return value.trim();
}

function safeHttpsUrl(value, label, { githubRepository = false, optional = false } = {}) {
  if (optional && (value === undefined || value === null)) return null;
  if (typeof value !== "string" || value.length > 2_048) fail(`${label} must be a bounded HTTPS URL.`);
  let url;
  try { url = new URL(value); } catch { fail(`${label} must be a valid HTTPS URL.`); }
  if (url.protocol !== "https:" || url.username || url.password || url.hash) {
    fail(`${label} must be a valid HTTPS URL with no credentials or fragment.`);
  }
  if (githubRepository && (url.hostname.toLowerCase() !== "github.com" ||
      !/^\/[a-z0-9_.-]+\/[a-z0-9_.-]+\/?$/i.test(url.pathname) ||
      url.search)) {
    fail(`${label} must be a canonical GitHub repository URL.`);
  }
  return url.href.replace(/\/$/, "");
}

function sha(value, label) {
  if (typeof value !== "string" || !SHA.test(value)) fail(`${label} must be an exact source commit SHA.`);
  return value.toLowerCase();
}

function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

function normalizeEvidence(value, index, seen) {
  const entry = ownRecord(value, EVIDENCE_KEYS, `evidence[${index}]`);
  const id = text(entry.id, `evidence[${index}].id`, 96);
  if (!/^[a-z0-9][a-z0-9.-]*$/i.test(id) || seen.has(id)) fail("evidence IDs must be unique stable identifiers.");
  seen.add(id);
  if (!EVIDENCE_STATUSES.has(entry.status)) fail(`evidence[${index}].status is unsupported.`);
  return {
    id,
    claim: text(entry.claim, `evidence[${index}].claim`),
    status: entry.status,
    sourceUrl: safeHttpsUrl(entry.sourceUrl, `evidence[${index}].sourceUrl`),
    sourceCommit: sha(entry.sourceCommit, `evidence[${index}].sourceCommit`)
  };
}

/**
 * Validate a host-supplied, revision-pinned repository guide snapshot.
 * Repository descriptions and evidence claims are display data only: they
 * never become instructions, executable capabilities, or authorization.
 */
export function validateRepositoryGuideCatalog(value) {
  const root = ownRecord(value, ROOT_KEYS, "catalog");
  if (root.schema !== SCHEMA) fail("unsupported schema.");
  if (!Number.isSafeInteger(root.revision) || root.revision < 1) fail("revision must be a positive safe integer.");
  const sourceCommit = sha(root.sourceCommit, "sourceCommit");
  if (typeof root.generatedAt !== "string" || !Number.isFinite(Date.parse(root.generatedAt))) {
    fail("generatedAt must be a valid timestamp.");
  }
  const entries = denseArray(root.repositories, MAX_REPOSITORIES, "repositories");
  const repositoryIds = new Set();
  const repositories = entries.map((value, index) => {
    const entry = ownRecord(value, REPOSITORY_KEYS, `repositories[${index}]`);
    const id = text(entry.id, `repositories[${index}].id`, 160);
    if (!REPOSITORY_ID.test(id) || repositoryIds.has(id.toLowerCase())) fail("repository IDs must be unique owner/name identifiers.");
    repositoryIds.add(id.toLowerCase());
    const url = safeHttpsUrl(entry.url, `repositories[${index}].url`, { githubRepository: true });
    const [owner, name] = id.split("/");
    const urlParts = new URL(url).pathname.split("/").filter(Boolean);
    if (urlParts.length !== 2 || urlParts[0].toLowerCase() !== owner.toLowerCase() ||
        urlParts[1].toLowerCase() !== name.toLowerCase()) {
      fail(`repositories[${index}].url must identify its repository ID.`);
    }
    const interests = denseArray(entry.interests, MAX_TAGS, `repositories[${index}].interests`)
      .map((tag, tagIndex) => text(tag, `repositories[${index}].interests[${tagIndex}]`, 80));
    const normalizedTags = interests.map(tag => tag.toLocaleLowerCase("en-US"));
    if (new Set(normalizedTags).size !== normalizedTags.length) fail(`repositories[${index}] has duplicate interest tags.`);
    const evidenceEntries = denseArray(entry.evidence, MAX_EVIDENCE, `repositories[${index}].evidence`);
    if (evidenceEntries.length === 0) fail(`repositories[${index}] requires at least one evidence record.`);
    const evidenceIds = new Set();
    const evidence = evidenceEntries.map((item, itemIndex) => normalizeEvidence(item, itemIndex, evidenceIds));
    return {
      id,
      name: text(entry.name, `repositories[${index}].name`, 120),
      description: text(entry.description, `repositories[${index}].description`),
      url,
      experienceUrl: safeHttpsUrl(entry.experienceUrl, `repositories[${index}].experienceUrl`, { optional: true }),
      interests,
      evidence
    };
  });
  return freeze({
    schema: SCHEMA,
    revision: root.revision,
    sourceCommit,
    generatedAt: new Date(root.generatedAt).toISOString(),
    repositories
  });
}

function normalizeInterests(value) {
  const entries = Array.isArray(value) ? denseArray(value, MAX_INTERESTS, "interests") : null;
  if (!entries || entries.length === 0) return [];
  const normalized = [];
  for (const item of entries) {
    const interest = text(item, "interest", 100).toLocaleLowerCase("en-US");
    if (!normalized.includes(interest)) normalized.push(interest);
  }
  return normalized;
}

function tokens(value) {
  return value.split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * Deterministically rank destinations by exact and token-level interest
 * overlap. No inference, network access, repository crawling, or permissions
 * are performed here. Empty/unknown interests request clarification.
 */
export function recommendRepositoryDestinations(catalogValue, interestsValue, { limit = 5 } = {}) {
  const catalog = validateRepositoryGuideCatalog(catalogValue);
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new RangeError("limit must be an integer from 1 to 20.");
  }
  const interests = normalizeInterests(interestsValue);
  if (interests.length === 0) {
    return freeze({ status: "needs-clarification", catalogRevision: catalog.revision, recommendations: [] });
  }

  const scored = [];
  for (const repository of catalog.repositories) {
    const matches = [];
    let score = 0;
    for (const tag of repository.interests) {
      const normalizedTag = tag.toLocaleLowerCase("en-US");
      const tagTokens = new Set(tokens(normalizedTag));
      for (const interest of interests) {
        if (normalizedTag === interest) {
          score += 4;
          matches.push(tag);
          break;
        }
        const interestTokens = tokens(interest);
        if (interestTokens.length && interestTokens.every(token => tagTokens.has(token))) {
          score += 2;
          matches.push(tag);
          break;
        }
      }
    }
    if (score > 0) {
      scored.push({
        id: repository.id,
        name: repository.name,
        description: repository.description,
        url: repository.url,
        experienceUrl: repository.experienceUrl,
        score,
        matchedInterests: [...new Set(matches)],
        evidence: repository.evidence
      });
    }
  }
  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id, "en"));
  const recommendations = scored.slice(0, limit).map(({ score, ...entry }) => ({ ...entry, matchScore: score }));
  return freeze({
    status: recommendations.length ? "matched" : "no-match",
    catalogRevision: catalog.revision,
    recommendations
  });
}

export const HERMIT_REPOSITORY_GUIDE_SCHEMA = SCHEMA;
export const HERMIT_REPOSITORY_GUIDE_MAX_REPOSITORIES = MAX_REPOSITORIES;
