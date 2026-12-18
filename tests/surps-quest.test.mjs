import test from "node:test";
import assert from "node:assert/strict";
import { createSurpsQuestDraft } from "../src/surps-quest.js";

const campaign = {
  schemaVersion: 1, title: "The Bell Beneath the Mire",
  pitch: "A village hears a bell from a drowned monastery.",
  premise: "Rival seekers enter a wetland where memory and testimony disagree.",
  intendedAudience: "A small group and a human GM.",
  toneAndSafety: "Eerie folklore, peril without graphic detail.",
  themes: ["memory", "trust"], playerHooks: ["A missing relative left a map."],
  locations: [{ name: "Reedcross", purpose: "Home base", description: "A village on stilts." }],
  npcs: [{ name: "Mara Venn", role: "Ferrymaster", motivation: "Protect her family",
    whatTheyKnow: "She heard the bell twice.", portrayal: "Practical and guarded." }],
  sessions: [{ title: "The First Toll", objective: "Find the source.", opening: "A bell sounds.",
    scenes: [{ title: "The Ferry", situation: "Two witnesses disagree.",
      choices: ["Trust the ferrymaster.", "Follow the old map."] }],
    gmQuestions: ["Who benefits?"], closingHook: "A second bell answers." }],
  unresolvedRuleQuestions: [], continuityNotes: []
};
const sourceCampaignRef = {
  campaignId: "campaign:drowned-bell",
  revisionId: "revision:0001",
  contentSha256: "a".repeat(64)
};
const quest = () => ({
  schemaVersion: 1,
  title: "The Ferry's Price",
  summary: "Resolve the witnesses' conflict and reach the drowned causeway.",
  objectives: ["Determine which route is safe enough to attempt."],
  prerequisites: ["The party has reached Reedcross."],
  branches: [
    { choice: "Trust Mara's account.", consequence: "The party gains a guide but owes her a favor." },
    { choice: "Follow the old map.", consequence: "The party avoids the ferry but enters unfamiliar marshland." }
  ],
  npcNames: ["Mara Venn"],
  locationNames: ["Reedcross"],
  rewards: ["A reliable route to the causeway."],
  completionConditions: ["The party chooses and reaches one route's next waypoint."],
  continuationHooks: ["The second bell sounds inland."],
  unresolvedRuleQuestions: [{ question: "How is the hazardous crossing adjudicated?", owner: "Selected SURPS rulebook / human GM" }]
});

test("validates a bounded quest and pins it to the host-supplied campaign revision", () => {
  const result = createSurpsQuestDraft(quest(), { campaign, sourceCampaignRef });
  assert.equal(result.sourceCampaign.revisionId, "revision:0001");
  assert.equal(result.validation.rules, "not-evaluated");
  assert.equal(result.branches.length, 2);
  assert.ok(Object.isFrozen(result.branches[0]));
  assert.equal(result.sourceCampaign.contentSha256, "a".repeat(64));
});

test("rejects invented NPC and location references", () => {
  const value = quest(); value.npcNames = ["An NPC the campaign does not contain"];
  assert.throws(() => createSurpsQuestDraft(value, { campaign, sourceCampaignRef }), /source campaign/);
  const other = quest(); other.locationNames = ["Elsewhere"];
  assert.throws(() => createSurpsQuestDraft(other, { campaign, sourceCampaignRef }), /source campaign/);
});

test("rejects untrusted or malformed campaign references", () => {
  const value = quest();
  assert.throws(() => createSurpsQuestDraft(value, { campaign, sourceCampaignRef: {
    campaignId: "campaign:x", revisionId: "revision:x", contentSha256: "not-a-digest"
  } }), /SHA-256/);
  assert.throws(() => createSurpsQuestDraft(value, { campaign, sourceCampaignRef: {
    ...sourceCampaignRef, canonicalStoryId: "model-invented"
  } }), /unsupported/);
});

test("rejects invented mechanics, unknown fields, and branches without consequences", () => {
  const extra = quest(); extra.diceFormula = "2d6";
  assert.throws(() => createSurpsQuestDraft(extra, { campaign, sourceCampaignRef }), /unsupported/);
  const mechanical = quest(); mechanical.statBlock = { strength: 12 };
  assert.throws(() => createSurpsQuestDraft(mechanical, { campaign, sourceCampaignRef }), /unsupported/);
  const noConsequence = quest(); noConsequence.branches[0] = { choice: "Go left", consequence: "" };
  assert.throws(() => createSurpsQuestDraft(noConsequence, { campaign, sourceCampaignRef }), /non-empty text/);
});

test("rejects accessor-backed fields without invoking getters", () => {
  const value = quest(); let invoked = false;
  Object.defineProperty(value, "title", { enumerable: true, get() { invoked = true; throw new Error("no"); } });
  assert.throws(() => createSurpsQuestDraft(value, { campaign, sourceCampaignRef }), /accessor-backed/);
  assert.equal(invoked, false);
});
