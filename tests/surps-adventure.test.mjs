import test from "node:test";
import assert from "node:assert/strict";
import { createHermitSurpsAdventureWorkflow, createSurpsAdventureDraft } from "../src/surps-adventure.js";

const campaign = () => ({
  schemaVersion: 1, title: "The Bell Beneath the Mire",
  pitch: "A village hears a bell from a drowned monastery.",
  premise: "Rival seekers enter a wetland where memory and testimony disagree.",
  intendedAudience: "A small group and a human GM.",
  toneAndSafety: "Eerie folklore, peril without graphic detail; pause or veil claustrophobia.",
  themes: ["memory", "trust", "obligation"],
  playerHooks: ["A missing relative left a map.", "A patron wants the bell recovered."],
  locations: [{ name: "Reedcross", purpose: "Home base", description: "A village on stilts." }],
  npcs: [{ name: "Mara Venn", role: "Ferrymaster", motivation: "Protect her family", whatTheyKnow: "She heard the bell twice.", portrayal: "Practical, guarded, dry humor." }],
  sessions: [{ title: "The First Toll", objective: "Find the source without deciding whose testimony is true.",
    opening: "A bell sounds beneath a cloudless sky.",
    scenes: [{ title: "The Ferry", situation: "Two witnesses disagree about the route.", choices: ["Trust the ferrymaster.", "Follow the old map."] }],
    gmQuestions: ["Who benefits if the monastery is found?"],
    closingHook: "A second bell answers from inland." }],
  unresolvedRuleQuestions: [{ question: "How should a hazardous crossing be adjudicated?", owner: "Selected SURPS rulebook / human GM" }],
  continuityNotes: ["The bell's origin remains unresolved."]
});

test("validates and deeply freezes a rules-neutral campaign proposal", () => {
  const result = createSurpsAdventureDraft(campaign());
  assert.equal(result.status, "creator-review-required");
  assert.equal(result.sessions[0].scenes[0].choices.length, 2);
  assert.ok(Object.isFrozen(result.sessions[0].scenes[0]));
});
test("rejects unknown fields, invented mechanics, and scenes without meaningful choices", () => {
  assert.throws(() => createSurpsAdventureDraft({ ...campaign(), canonicalStoryId: "invented" }), /unsupported/);
  const mechanical = campaign(); mechanical.sessions[0].scenes[0].diceFormula = "2d6";
  assert.throws(() => createSurpsAdventureDraft(mechanical), /unsupported/);
  const noAgency = campaign(); noAgency.sessions[0].scenes[0].choices = ["Only one path"];
  assert.throws(() => createSurpsAdventureDraft(noAgency), /2 to 5/);
});
test("rejects accessor-backed campaign data without invoking getters", () => {
  const value = campaign(); let invoked = false;
  Object.defineProperty(value, "title", { enumerable: true, get() { invoked = true; throw new Error("no"); } });
  assert.throws(() => createSurpsAdventureDraft(value), /accessor-backed/);
  assert.equal(invoked, false);
});
test("runs bounded creative session and returns unpublished creator draft", async () => {
  const stages = []; const authored = campaign();
  const result = await createHermitSurpsAdventureWorkflow({
    draftMetadata: { draftId: "campaign:drowned-bell", title: "The Bell Beneath the Mire" },
    generateText: async request => {
      stages.push(request.purpose);
      if (request.purpose === "topic") return "A drowned monastery and a bell heard through the mud.";
      assert.match(request.system, /rules-neutral proposal/);
      return JSON.stringify(authored);
    }
  });
  assert.deepEqual(stages, ["topic", "creation"]);
  assert.equal(result.campaign.title, authored.title);
  assert.equal(result.creatorDraft.body, JSON.stringify(result.campaign));
  assert.equal(result.creatorDraft.publication.status, "not-published");
  assert.equal(result.creatorDraft.creatorReview.status, "pending");
  assert.ok(Object.isFrozen(result));
});
test("does not create a campaign draft from malformed model output", async () => {
  await assert.rejects(createHermitSurpsAdventureWorkflow({
    draftMetadata: { draftId: "campaign:bad", title: "Bad Campaign" },
    generateText: async request => request.purpose === "topic" ? "A spark." : "{not-json"
  }), /not valid JSON/);
});
test("requires host draft identity before model invocation", async () => {
  let calls = 0;
  await assert.rejects(createHermitSurpsAdventureWorkflow({
    draftMetadata: { title: "Missing ID" }, generateText: async () => { calls++; return "unused"; }
  }), /draftMetadata/);
  assert.equal(calls, 0);
});


test("rejects accessor-backed campaign adapter responses without invoking getters", async () => {
  let invoked = false;
  const response = {};
  Object.defineProperty(response, "text", {
    enumerable: true,
    get() { invoked = true; throw new Error("must not run"); }
  });
  await assert.rejects(createHermitSurpsAdventureWorkflow({
    draftMetadata: { draftId: "campaign:accessor", title: "Accessor Campaign" },
    generateText: async request => request.purpose === "topic" ? "A spark." : response
  }), /accessor-backed/);
  assert.equal(invoked, false);
});


test("rejects sparse or accessor-backed array entries without invoking getters", () => {
  const value = campaign();
  let invoked = false;
  Object.defineProperty(value.themes, "0", {
    enumerable: true, configurable: true,
    get() { invoked = true; throw new Error("must not run"); }
  });
  assert.throws(() => createSurpsAdventureDraft(value), /dense data-only array/);
  assert.equal(invoked, false);
});

test("rejects accessor-backed host metadata before invoking the model", async () => {
  let invoked = false;
  const metadata = {};
  Object.defineProperty(metadata, "draftId", {
    enumerable: true, get() { invoked = true; throw new Error("must not run"); }
  });
  await assert.rejects(createHermitSurpsAdventureWorkflow({
    draftMetadata: metadata, generateText: async () => "unused"
  }), /accessor-backed/);
  assert.equal(invoked, false);
});
