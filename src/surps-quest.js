import { createSurpsAdventureDraft } from "./surps-adventure.js";

function dataRecord(value, allowed, required, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
      typeof key !== "string" || !allowed.includes(key) ||
      !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " contains unsupported, hidden, or accessor-backed fields.");
  }
  for (const key of required) {
    if (!Object.hasOwn(descriptors, key)) throw new TypeError(label + " is missing " + key + ".");
  }
  return Object.fromEntries(Object.keys(descriptors).map(key => [key, descriptors[key].value]));
}

function boundedText(value, label, maximum = 1200) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new TypeError(label + " must be non-empty text within its limit.");
  }
  return value.trim();
}

function boundedList(value, label, minimum, maximum, itemMaximum = 800) {
  if (!Array.isArray(value) || value.length < minimum || value.length > maximum) {
    throw new TypeError(label + " must contain " + minimum + " to " + maximum + " entries.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => key !== "length" && (typeof key !== "string" || !/^(0|[1-9]\\d*)$/.test(key))) ||
      !descriptors.length || !Object.hasOwn(descriptors.length, "value") ||
      Array.from({ length: value.length }, (_, index) => String(index)).some(key =>
        !Object.hasOwn(descriptors, key) || !descriptors[key].enumerable ||
        !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " must contain dense data-only array entries.");
  }
  return Array.from({ length: value.length }, (_, index) =>
    boundedText(descriptors[String(index)].value, label + "[" + index + "]", itemMaximum));
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function campaignReference(value) {
  const ref = dataRecord(value,
    ["campaignId", "revisionId", "contentSha256"],
    ["campaignId", "revisionId", "contentSha256"], "sourceCampaignRef");
  return Object.freeze({
    campaignId: boundedText(ref.campaignId, "sourceCampaignRef.campaignId", 160),
    revisionId: boundedText(ref.revisionId, "sourceCampaignRef.revisionId", 160),
    contentSha256: (() => {
      if (typeof ref.contentSha256 !== "string" || !/^[a-f0-9]{64}$/i.test(ref.contentSha256)) {
        throw new TypeError("sourceCampaignRef.contentSha256 must be a SHA-256 hex digest.");
      }
      return ref.contentSha256.toLowerCase();
    })()
  });
}

/**
 * Validate a rules-neutral quest proposal against an existing validated campaign.
 * Campaign identity/revision/digest are supplied by the trusted host, never by the model.
 */
export function createSurpsQuestDraft(value, { campaign, sourceCampaignRef } = {}) {
  const canonicalCampaign = createSurpsAdventureDraft(campaign);
  const source = campaignReference(sourceCampaignRef);
  const root = dataRecord(value, [
    "schemaVersion", "title", "summary", "objectives", "prerequisites", "branches",
    "npcNames", "locationNames", "rewards", "completionConditions", "continuationHooks",
    "unresolvedRuleQuestions"
  ], [
    "schemaVersion", "title", "summary", "objectives", "prerequisites", "branches",
    "npcNames", "locationNames", "rewards", "completionConditions", "continuationHooks",
    "unresolvedRuleQuestions"
  ], "quest");
  if (root.schemaVersion !== 1) throw new TypeError("Unsupported SURPS quest schemaVersion.");

  const branchesInput = root.branches;
  if (!Array.isArray(branchesInput) || branchesInput.length < 2 || branchesInput.length > 6) {
    throw new TypeError("branches must contain 2 to 6 meaningful alternatives.");
  }
  const branchDescriptors = Object.getOwnPropertyDescriptors(branchesInput);
  const branchKeys = Reflect.ownKeys(branchDescriptors);
  if (branchKeys.some(key => key !== "length" &&
      (typeof key !== "string" || !/^(0|[1-9]\\d*)$/.test(key))) ||
      !branchDescriptors.length || !Object.hasOwn(branchDescriptors.length, "value") ||
      Array.from({ length: branchesInput.length }, (_, index) => String(index)).some(key =>
        !Object.hasOwn(branchDescriptors, key) || !branchDescriptors[key].enumerable ||
        !Object.hasOwn(branchDescriptors[key], "value"))) {
    throw new TypeError("branches must contain dense data-only entries.");
  }
  const branches = Array.from({ length: branchesInput.length }, (_, index) => {
    const item = dataRecord(branchDescriptors[String(index)].value,
      ["choice", "consequence"], ["choice", "consequence"], "branches[" + index + "]");
    return {
      choice: boundedText(item.choice, "branch.choice", 800),
      consequence: boundedText(item.consequence, "branch.consequence", 1200)
    };
  });
  const ruleQuestionsInput = root.unresolvedRuleQuestions;
  if (!Array.isArray(ruleQuestionsInput) || ruleQuestionsInput.length > 8) {
    throw new TypeError("unresolvedRuleQuestions must contain at most 8 entries.");
  }
  const ruleQuestionDescriptors = Object.getOwnPropertyDescriptors(ruleQuestionsInput);
  if (Reflect.ownKeys(ruleQuestionDescriptors).some(key => key !== "length" &&
      (typeof key !== "string" || !/^(0|[1-9]\\d*)$/.test(key))) ||
      !Object.hasOwn(ruleQuestionDescriptors.length, "value") ||
      Array.from({ length: ruleQuestionsInput.length }, (_, index) => String(index)).some(key =>
        !Object.hasOwn(ruleQuestionDescriptors, key) || !ruleQuestionDescriptors[key].enumerable ||
        !Object.hasOwn(ruleQuestionDescriptors[key], "value"))) {
    throw new TypeError("unresolvedRuleQuestions must contain dense data-only entries.");
  }
  const unresolvedRuleQuestions = Array.from({ length: ruleQuestionsInput.length }, (_, index) => {
    const item = dataRecord(ruleQuestionDescriptors[String(index)].value,
      ["question", "owner"], ["question", "owner"], "unresolvedRuleQuestions[" + index + "]");
    return {
      question: boundedText(item.question, "rule question", 800),
      owner: boundedText(item.owner, "rule question owner", 180)
    };
  });

  const npcNames = boundedList(root.npcNames, "npcNames", 0, 12, 160);
  const locationNames = boundedList(root.locationNames, "locationNames", 1, 12, 160);
  const knownNpcs = new Set(canonicalCampaign.npcs.map(npc => npc.name));
  const knownLocations = new Set(canonicalCampaign.locations.map(location => location.name));
  for (const name of npcNames) {
    if (!knownNpcs.has(name)) throw new TypeError("npcNames must reference NPCs in the source campaign: " + name);
  }
  for (const name of locationNames) {
    if (!knownLocations.has(name)) throw new TypeError("locationNames must reference locations in the source campaign: " + name);
  }

  return deepFreeze({
    schemaVersion: 1,
    status: "creator-review-required",
    validation: { rules: "not-evaluated", domainFacts: "not-evaluated", storyCanon: "not-established" },
    sourceCampaign: source,
    title: boundedText(root.title, "quest.title", 180),
    summary: boundedText(root.summary, "quest.summary", 1600),
    objectives: boundedList(root.objectives, "objectives", 1, 8),
    prerequisites: boundedList(root.prerequisites, "prerequisites", 0, 8),
    branches,
    npcNames,
    locationNames,
    rewards: boundedList(root.rewards, "rewards", 0, 8),
    completionConditions: boundedList(root.completionConditions, "completionConditions", 1, 6),
    continuationHooks: boundedList(root.continuationHooks, "continuationHooks", 0, 6),
    unresolvedRuleQuestions
  });
}
