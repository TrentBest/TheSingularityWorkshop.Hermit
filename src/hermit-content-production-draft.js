import { createHermitCreatorDraft } from "./hermit-creator-draft.js";
import { createHermitContentProductionJournal } from "./hermit-content-production.js";

function plainRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " cannot contain accessors or hidden properties.");
  }
  return value;
}

function line(value) {
  return String(value).replace(/[\r\n]+/g, " ").trim();
}

function eventEvidence(event) {
  if (event.kind === "inference-result") {
    return [
      "model=" + event.evidence.modelId + "@" + event.evidence.modelRevision,
      "execution=" + event.evidence.executionKind,
      "input=" + event.evidence.inputDigest,
      "output=" + event.evidence.outputDigest,
      "trace=" + event.evidence.traceDigest,
      ...(event.evidence.sourceRevisions ? [
        "sources=Hermit@" + event.evidence.sourceRevisions.hermit +
          "; Gestures@" + event.evidence.sourceRevisions.gestures +
          "; NeuralNetworks@" + event.evidence.sourceRevisions.neuralNetworks +
          "; Visualize@" + event.evidence.sourceRevisions.visualize +
          "; FSM_API@" + event.evidence.sourceRevisions.fsmApi +
          "; MicroBundleDomain@" + event.evidence.sourceRevisions.microBundleDomain
      ] : [])
    ].join("; ");
  }
  if (event.kind === "tool-invocation" || event.kind === "tool-result") {
    return [
      "capability=" + event.evidence.capabilityId + "@" + event.evidence.capabilityVersion,
      "input=" + event.evidence.inputDigest,
      ...(event.kind === "tool-result" ? [
        "artifacts=" + event.evidence.artifactRefs.map(item =>
          item.artifactId + " (" + item.artifactType + " r" + item.revision + ", " + item.digest + ")"
        ).join(", ")
      ] : [])
    ].join("; ");
  }
  return event.evidence ? JSON.stringify(event.evidence) : "";
}

/**
 * Turn a validated production trace into an unpublished, text-only creator draft.
 * This is a handoff projection, not media rendering, completion certification, or publication.
 */
export function createHermitCreatorDraftFromProduction({ journal, draftId, description = "" } = {}) {
  plainRecord(journal, "Production journal");
  const envelopeKeys = ["recordType", "productionId", "plan", "events", "lastSequence"];
  if (Object.keys(journal).length !== envelopeKeys.length ||
      envelopeKeys.some(key => !Object.hasOwn(journal, key)) ||
      journal.recordType !== "hermit.content-production-journal/1" ||
      !Array.isArray(journal.events) ||
      journal.lastSequence !== journal.events.length ||
      journal.productionId !== journal.plan?.productionId) {
    throw new TypeError("Production journal envelope is inconsistent or unsupported.");
  }
  const validated = createHermitContentProductionJournal({
    plan: journal.plan,
    events: journal.events
  });
  const commentary = validated.events.filter(event => event.kind === "commentary");
  if (commentary.length === 0) {
    throw new TypeError("A production draft requires at least one evidence-linked commentary event.");
  }

  const plan = validated.plan;
  const story = plan.narrativeAuthority === "storybuilder"
    ? "StoryBuilder plan: " + plan.storyPlanRef.storyId + " / " + plan.storyPlanRef.planId +
      " revision " + plan.storyPlanRef.revision + " (source " + plan.storyPlanRef.sourceRevision + ")."
    : "Narrative authority: local non-canonical outline.";

  const segments = plan.segments.map(segment =>
    "- " + segment.title + " [" + segment.segmentId + "]: " + segment.purpose
  );
  const script = commentary.map(event =>
    "### " + plan.segments.find(segment => segment.segmentId === event.segmentId).title +
    " — " + event.occurredAt + "\n\n" + event.narration +
    "\n\nEvidence events: " + event.evidenceEventIds.join(", ") +
    " (commentary event " + event.eventId + ")."
  );
  const ledger = validated.events.map(event => {
    const details = eventEvidence(event);
    return "- #" + event.sequence + " " + event.kind + " [" + event.eventId + "]" +
      " · segment " + event.segmentId + " · " + event.occurredAt +
      (event.outcome ? " · outcome: " + event.outcome : "") +
      (event.causationId ? " · caused by: " + event.causationId : "") +
      "\n  " + line(event.summary) +
      (details ? "\n  " + line(details) : "") +
      (event.evidenceEventIds.length ? "\n  Evidence: " + event.evidenceEventIds.join(", ") : "");
  });

  const body = [
    "# " + plan.title,
    "",
    "## Production objective",
    plan.objective,
    "",
    story,
    "",
    "## Planned segments",
    ...segments,
    "",
    "## Evidence-linked narration",
    ...script,
    "",
    "## Production event ledger",
    ...ledger,
    "",
    "## Review notes",
    "- This is a text-only creator draft derived from the supplied immutable production journal.",
    "- Event order, timestamps, capability allowlists, tool-call limits, duration limits, causation and verification outcomes were revalidated.",
    "- A planned step is not an executed step; only recorded tool results describe tool outcomes.",
    "- A successful tool result is not automatically a verified or rights-cleared asset.",
    "- This draft contains no generated media bytes and does not certify that the episode is complete.",
    "- Creator review and rights review remain pending; publication remains disabled."
  ].join("\n");

  const draftFormat = ({
    tutorial: "tutorial",
    podcast: "podcast-script",
    video: "video-script",
    "interactive-experience": "interactive-concept",
    other: "other"
  })[plan.format];

  return createHermitCreatorDraft({
    draftId,
    title: "Production notes: " + plan.title,
    description: description || "Evidence-linked text draft from Hermit's content-production journal.",
    format: draftFormat,
    body,
    sources: [],
    audienceIntent: null
  });
}
