import { createHermitCreativeSession } from "./hermit-creative-session.js";
import { createHermitCreatorDraftFromSession } from "./hermit-creator-draft.js";

function record(value, allowed, required, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new TypeError(label + " must be a plain data record.");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key => typeof key !== "string" || !allowed.includes(key) ||
      !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " contains unsupported, hidden, or accessor-backed fields.");
  }
  for (const key of required) if (!Object.hasOwn(descriptors, key)) throw new TypeError(label + " is missing " + key + ".");
  return Object.fromEntries(Object.keys(descriptors).map(key => [key, descriptors[key].value]));
}
function text(value, label, max = 4000) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new TypeError(label + " must be non-empty text within its limit.");
  return value.trim();
}
function arrayItems(value, label, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new TypeError(label + " must contain " + min + " to " + max + " entries.");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => key !== "length" && (typeof key !== "string" || !/^(0|[1-9]\d*)$/.test(key))) ||
      !descriptors.length || !Object.hasOwn(descriptors.length, "value") ||
      Array.from({ length: value.length }, (_, index) => String(index)).some(key =>
        !Object.hasOwn(descriptors, key) || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " must contain dense data-only array entries.");
  }
  return Array.from({ length: value.length }, (_, index) => descriptors[String(index)].value);
}
function list(value, label, min = 1, max = 12) {
  return arrayItems(value, label, min, max).map((item, index) => text(item, label + "[" + index + "]"));
}
function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeDeep(child);
    Object.freeze(value);
  }
  return value;
}

/** Validate a portable, rules-neutral SURPS campaign proposal. */
export function createSurpsAdventureDraft(value) {
  const root = record(value, [
    "schemaVersion", "title", "pitch", "premise", "intendedAudience", "toneAndSafety",
    "themes", "playerHooks", "locations", "npcs", "sessions", "unresolvedRuleQuestions", "continuityNotes"
  ], [
    "schemaVersion", "title", "pitch", "premise", "intendedAudience", "toneAndSafety",
    "themes", "playerHooks", "locations", "npcs", "sessions", "unresolvedRuleQuestions", "continuityNotes"
  ], "campaign");
  if (root.schemaVersion !== 1) throw new TypeError("Unsupported SURPS adventure schemaVersion.");
  if (!Array.isArray(root.locations) || root.locations.length > 12) throw new TypeError("locations must contain at most 12 entries.");
  const locations = arrayItems(root.locations, "locations", 0, 12).map((item, index) => {
    const entry = record(item, ["name", "purpose", "description"], ["name", "purpose", "description"], "locations[" + index + "]");
    return { name: text(entry.name, "location.name", 160), purpose: text(entry.purpose, "location.purpose", 500), description: text(entry.description, "location.description") };
  });
  if (!Array.isArray(root.npcs) || root.npcs.length > 16) throw new TypeError("npcs must contain at most 16 entries.");
  const npcs = arrayItems(root.npcs, "npcs", 0, 16).map((item, index) => {
    const entry = record(item, ["name", "role", "motivation", "whatTheyKnow", "portrayal"],
      ["name", "role", "motivation", "whatTheyKnow", "portrayal"], "npcs[" + index + "]");
    return {
      name: text(entry.name, "npc.name", 160), role: text(entry.role, "npc.role", 240),
      motivation: text(entry.motivation, "npc.motivation", 800),
      whatTheyKnow: text(entry.whatTheyKnow, "npc.whatTheyKnow", 1200),
      portrayal: text(entry.portrayal, "npc.portrayal", 800)
    };
  });
  if (!Array.isArray(root.sessions) || root.sessions.length < 1 || root.sessions.length > 6) throw new TypeError("sessions must contain 1 to 6 session outlines.");
  const sessions = arrayItems(root.sessions, "sessions", 1, 6).map((item, index) => {
    const entry = record(item, ["title", "objective", "opening", "scenes", "gmQuestions", "closingHook"],
      ["title", "objective", "opening", "scenes", "gmQuestions", "closingHook"], "sessions[" + index + "]");
    if (!Array.isArray(entry.scenes) || entry.scenes.length < 1 || entry.scenes.length > 8) throw new TypeError("Each session must contain 1 to 8 scene proposals.");
    const scenes = arrayItems(entry.scenes, "session scenes", 1, 8).map((scene, sceneIndex) => {
      const part = record(scene, ["title", "situation", "choices"], ["title", "situation", "choices"], "scenes[" + sceneIndex + "]");
      return { title: text(part.title, "scene.title", 180), situation: text(part.situation, "scene.situation", 1600), choices: list(part.choices, "scene.choices", 2, 5) };
    });
    return {
      title: text(entry.title, "session.title", 180), objective: text(entry.objective, "session.objective", 800),
      opening: text(entry.opening, "session.opening", 1600), scenes,
      gmQuestions: list(entry.gmQuestions, "session.gmQuestions", 0, 8),
      closingHook: text(entry.closingHook, "session.closingHook", 800)
    };
  });
  if (!Array.isArray(root.unresolvedRuleQuestions) || root.unresolvedRuleQuestions.length > 12) throw new TypeError("unresolvedRuleQuestions must contain at most 12 entries.");
  const unresolvedRuleQuestions = arrayItems(root.unresolvedRuleQuestions, "unresolvedRuleQuestions", 0, 12).map((item, index) => {
    const entry = record(item, ["question", "owner"], ["question", "owner"], "unresolvedRuleQuestions[" + index + "]");
    return { question: text(entry.question, "rule question", 800), owner: text(entry.owner, "rule question owner", 180) };
  });
  return freezeDeep({
    schemaVersion: 1, status: "creator-review-required",
    title: text(root.title, "campaign.title", 180), pitch: text(root.pitch, "campaign.pitch", 1200),
    premise: text(root.premise, "campaign.premise", 2400),
    intendedAudience: text(root.intendedAudience, "campaign.intendedAudience", 500),
    toneAndSafety: text(root.toneAndSafety, "campaign.toneAndSafety", 800),
    themes: list(root.themes, "campaign.themes", 1, 8), playerHooks: list(root.playerHooks, "campaign.playerHooks", 1, 8),
    locations, npcs, sessions, unresolvedRuleQuestions,
    continuityNotes: list(root.continuityNotes, "campaign.continuityNotes", 0, 12)
  });
}

const CAMPAIGN_INSTRUCTIONS = [
  "Create a playable campaign proposal as one JSON object matching schemaVersion 1.",
  "Required fields: schemaVersion, title, pitch, premise, intendedAudience, toneAndSafety, themes (strings), playerHooks (strings), locations ({name,purpose,description}), npcs ({name,role,motivation,whatTheyKnow,portrayal}), sessions (1-6 of {title,objective,opening,scenes,gmQuestions,closingHook}), unresolvedRuleQuestions ({question,owner}), continuityNotes (strings).",
  "Each session has 1-8 scenes; each scene is {title,situation,choices}, with 2-5 meaningful choices.",
  "Return JSON only, without markdown fences.",
  "This is a rules-neutral proposal. Do not invent SURPS mechanics, stat blocks, skill values, dice formulas, canonical character IDs, canonical StoryBuilder scene/beat IDs, or authoritative world facts.",
  "Place unresolved adjudication needs in unresolvedRuleQuestions and name the owning rules/domain authority where known. NPC knowledge and location/event descriptions are proposals, not proof of canon.",
  "Make the campaign coherent, playable, surprising, and useful to a human GM. Preserve meaningful player agency and consequences."
].join("\n");

/** Generate a validated campaign proposal through Hermit's bounded model/provenance path. */
export async function createHermitSurpsAdventureWorkflow({ generateText, signal, onStage, research, environment, draftMetadata } = {}) {
  if (typeof generateText !== "function") throw new TypeError("A host-supplied creative model adapter is required.");
  if (!draftMetadata || typeof draftMetadata !== "object" || Array.isArray(draftMetadata) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(draftMetadata))) {
    throw new TypeError("draftMetadata must be a plain host-supplied data record.");
  }
  const metadataDescriptors = Object.getOwnPropertyDescriptors(draftMetadata);
  if (Reflect.ownKeys(metadataDescriptors).some(key =>
      typeof key !== "string" || !["draftId", "title", "description", "audienceIntent"].includes(key) ||
      !metadataDescriptors[key].enumerable || !Object.hasOwn(metadataDescriptors[key], "value"))) {
    throw new TypeError("draftMetadata contains unsupported or accessor-backed fields.");
  }
  const metadata = Object.fromEntries(Object.keys(metadataDescriptors).map(key => [key, metadataDescriptors[key].value]));
  if (typeof metadata.draftId !== "string" || !metadata.draftId.trim() ||
      typeof metadata.title !== "string" || !metadata.title.trim()) {
    throw new TypeError("Host-supplied draftMetadata.draftId and draftMetadata.title are required.");
  }
  let validatedCampaign = null;
  const session = await createHermitCreativeSession({
    generateText: async request => {
      if (request.purpose !== "creation") return generateText(request);
      const response = await generateText({
        ...request,
        system: request.system + "\n\n" + CAMPAIGN_INSTRUCTIONS,
        prompt: request.prompt + "\n\nProduce the complete campaign JSON now."
      });
      let sourceText = response;
      let provenance;
      if (typeof response !== "string") {
        if (!response || typeof response !== "object" || Array.isArray(response) ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(response))) {
          throw new TypeError("Campaign model adapter must return text or a plain response record.");
        }
        const descriptors = Object.getOwnPropertyDescriptors(response);
        if (Reflect.ownKeys(descriptors).some(key =>
          typeof key !== "string" || !["text", "provenance"].includes(key) ||
          !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value")) ||
            !Object.hasOwn(descriptors, "text")) {
          throw new TypeError("Campaign model response contains unsupported or accessor-backed fields.");
        }
        sourceText = descriptors.text.value;
        provenance = descriptors.provenance?.value;
      }
      let parsed;
      try { parsed = JSON.parse(sourceText); }
      catch { throw new TypeError("Hermit campaign output was not valid JSON; no campaign draft was created."); }
      const campaign = createSurpsAdventureDraft(parsed);
      validatedCampaign = campaign;
      return typeof response === "string"
        ? JSON.stringify(campaign)
        : { text: JSON.stringify(campaign), ...(Object.hasOwn(Object.getOwnPropertyDescriptors(response), "provenance") ? { provenance } : {}) };
    },
    maxRevisions: 0, signal, onStage, research, environment
  });
  if (!validatedCampaign || JSON.stringify(validatedCampaign) !== session.creation) {
    throw new Error("Hermit campaign session did not preserve its validated proposal snapshot.");
  }
  const campaign = validatedCampaign;
  const creatorDraft = createHermitCreatorDraftFromSession({
    session, draftId: metadata.draftId, title: metadata.title,
    description: metadata.description ?? campaign.pitch,
    format: "story", audienceIntent: metadata.audienceIntent ?? "private"
  });
  return Object.freeze({ session, campaign, creatorDraft });
}
