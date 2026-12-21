const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/;
const DIGEST = /^sha-256:[a-f0-9]{64}$/;
const EVENT_KINDS = new Set(["inference-result", "focus-selected", "tool-invocation", "tool-result", "verification", "commentary"]);
const FORMATS = new Set(["podcast", "tutorial", "video", "interactive-experience", "other"]);
const MAX_EVENTS = 512;

function record(value, label) {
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

function text(value, label, max, optional = false) {
  if (optional && (value === undefined || value === null || value === "")) return "";
  if (typeof value !== "string") throw new TypeError(label + " must be text.");
  const result = value.trim();
  if ((!result && !optional) || result.length > max) throw new RangeError(label + " is empty or exceeds its limit.");
  return result;
}

function id(value, label) {
  const result = text(value, label, 120);
  if (!ID.test(result)) throw new TypeError(label + " contains unsupported characters.");
  return result;
}

function timestamp(value, label) {
  const match = typeof value === "string"
    ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-](\d{2}):(\d{2}))$/.exec(value)
    : null;
  if (!match) throw new TypeError(label + " must be an ISO 8601 timestamp with an explicit timezone.");
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = "", zone, offsetHour, offsetMinute] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const daysInMonth = month >= 1 && month <= 12
    ? new Date(Date.UTC(year, month, 0)).getUTCDate()
    : 0;
  const offsetValid = zone === "Z" ||
    (Number(offsetHour) <= 23 && Number(offsetMinute) <= 59);
  if (day < 1 || day > daysInMonth || hour > 23 || minute > 59 || second > 59 ||
      !offsetValid || !Number.isFinite(Date.parse(value))) {
    throw new TypeError(label + " must be a valid ISO 8601 timestamp.");
  }
  return value;
}

function cloneJson(value, label, seen = new Set(), depth = 0) {
  if (depth > 16) throw new RangeError(label + " exceeds the maximum nesting depth.");
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (!value || typeof value !== "object" || seen.has(value)) {
    throw new TypeError(label + " must contain bounded JSON data without cycles.");
  }
  seen.add(value);
  let result;
  if (Array.isArray(value)) {
    if (value.length > 256 || Reflect.ownKeys(value).some(key =>
      key !== "length" && !(typeof key === "string" && /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < value.length))) {
      throw new TypeError(label + " contains an unsupported array.");
    }
    result = [];
    for (let index = 0; index < value.length; index += 1) {
      if (!Object.hasOwn(value, index)) throw new TypeError(label + " contains a sparse array.");
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !("value" in descriptor)) throw new TypeError(label + " contains an accessor.");
      result.push(cloneJson(descriptor.value, label, seen, depth + 1));
    }
  } else {
    record(value, label);
    result = {};
    for (const key of Object.keys(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key)) throw new TypeError(label + " contains an unsafe property.");
      result[key] = cloneJson(value[key], label, seen, depth + 1);
    }
  }
  seen.delete(value);
  return result;
}

function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }
  return value;
}

function digest(value, label) {
  if (typeof value !== "string" || !DIGEST.test(value)) throw new TypeError(label + " must be a SHA-256 digest.");
  return value;
}

/** Create a bounded production outline; StoryBuilder references are explicit and revision-bound. */
export function createHermitContentProductionPlan({
  productionId, title, objective, format = "tutorial", narrativeAuthority = "local-outline",
  storyPlanRef = null, storySceneRef = null, segments = [], acceptanceCriteria = [], budgets = {}
} = {}) {
  record(arguments[0] ?? {}, "Production plan input");
  const safeId = id(productionId, "Production id");
  const safeTitle = text(title, "Production title", 180);
  const safeObjective = text(objective, "Production objective", 1_000);
  if (!FORMATS.has(format)) throw new TypeError("Production format is unsupported.");
  if (!["storybuilder", "local-outline"].includes(narrativeAuthority)) throw new TypeError("Narrative authority must be storybuilder or local-outline.");
  let story = null;
  if (narrativeAuthority === "storybuilder" && storyPlanRef !== null) {
    record(storyPlanRef, "StoryBuilder plan reference");
    if (Object.keys(storyPlanRef).some(key => !["storyId", "planId", "revision", "sourceRevision"].includes(key))) throw new TypeError("StoryBuilder plan reference contains unsupported fields.");
    story = {
      storyId: id(storyPlanRef.storyId, "StoryBuilder story id"),
      planId: id(storyPlanRef.planId, "StoryBuilder plan id"),
      revision: id(storyPlanRef.revision, "StoryBuilder plan revision"),
      sourceRevision: text(storyPlanRef.sourceRevision, "StoryBuilder source revision", 64)
    };
      if (!/^[a-f0-9]{40,64}$/.test(story.sourceRevision)) throw new TypeError("StoryBuilder source revision must be a commit SHA.");
  } else if (storyPlanRef !== null) {
    throw new TypeError("A local outline must not claim a canonical StoryBuilder plan reference.");
  }
  let scene = null;
  if (storySceneRef !== null) {
    if (narrativeAuthority !== "storybuilder" || storyPlanRef !== null) {
      throw new TypeError("A canonical StoryBuilder scene reference requires StoryBuilder authority and cannot be combined with a plan reference.");
    }
    record(storySceneRef, "StoryBuilder scene reference");
    const sceneKeys = ["schema", "workspaceId", "sceneId", "sceneRevisionId", "sceneRevisionNumber", "manifestDigest", "sourceCommit"];
    if (Object.keys(storySceneRef).length !== sceneKeys.length || sceneKeys.some(key => !Object.hasOwn(storySceneRef, key))) {
      throw new TypeError("StoryBuilder scene reference must identify the exact v1 manifest and source revision.");
    }
    if (storySceneRef.schema !== "storybuilder.authored-scene-beat.v1") throw new TypeError("StoryBuilder scene schema is unsupported.");
    scene = {
      schema: storySceneRef.schema,
      workspaceId: id(storySceneRef.workspaceId, "StoryBuilder workspace id"),
      sceneId: id(storySceneRef.sceneId, "StoryBuilder scene id"),
      sceneRevisionId: id(storySceneRef.sceneRevisionId, "StoryBuilder scene revision id"),
      sceneRevisionNumber: storySceneRef.sceneRevisionNumber,
      manifestDigest: digest(storySceneRef.manifestDigest, "StoryBuilder manifest digest"),
      sourceCommit: text(storySceneRef.sourceCommit, "StoryBuilder source commit", 40)
    };
    if (!Number.isSafeInteger(scene.sceneRevisionNumber) || scene.sceneRevisionNumber < 1) throw new TypeError("StoryBuilder scene revision number must be a positive integer.");
    if (!/^[a-f0-9]{40}$/.test(scene.sourceCommit)) throw new TypeError("StoryBuilder source commit must be a full lowercase Git SHA.");
  } else if (narrativeAuthority === "storybuilder" && storyPlanRef === null) {
    throw new TypeError("StoryBuilder authority requires an exact plan or scene revision reference.");
  }
  if (!Array.isArray(segments) || segments.length < 1 || segments.length > 32) throw new RangeError("A production plan must contain 1 to 32 segments.");
  const safeSegments = segments.map((item, index) => {
    record(item, "Production segment " + (index + 1));
    if (Object.keys(item).some(key => !["segmentId", "title", "purpose", "narrationIntent", "visualIntent", "audioIntent", "toolCapabilityIds"].includes(key))) {
      throw new TypeError("Production segments contain unsupported fields.");
    }
    const tools = item.toolCapabilityIds ?? [];
    if (!Array.isArray(tools) || tools.length > 16) throw new RangeError("Each segment may name at most 16 registered tool capability IDs.");
    return {
      segmentId: id(item.segmentId, "Segment id"),
      title: text(item.title, "Segment title", 180),
      purpose: text(item.purpose, "Segment purpose", 700),
      narrationIntent: text(item.narrationIntent ?? "", "Narration intent", 700, true),
      visualIntent: text(item.visualIntent ?? "", "Visual intent", 700, true),
      audioIntent: text(item.audioIntent ?? "", "Audio intent", 700, true),
      toolCapabilityIds: tools.map((tool, toolIndex) => id(tool, "Tool capability " + (toolIndex + 1)))
    };
  });
  if (new Set(safeSegments.map(item => item.segmentId)).size !== safeSegments.length) throw new TypeError("Segment IDs must be unique.");
  if (!Array.isArray(acceptanceCriteria) || acceptanceCriteria.length > 32) throw new RangeError("Acceptance criteria must contain at most 32 entries.");
  const criteria = acceptanceCriteria.map((item, index) => text(item, "Acceptance criterion " + (index + 1), 500));
  record(budgets, "Production budgets");
  if (Object.keys(budgets).some(key => !["maxToolCalls", "maxDurationMs"].includes(key))) throw new TypeError("Production budgets contain unsupported fields.");
  const maxToolCalls = budgets.maxToolCalls ?? 8;
  const maxDurationMs = budgets.maxDurationMs ?? 300_000;
  if (!Number.isSafeInteger(maxToolCalls) || maxToolCalls < 0 || maxToolCalls > 64) throw new RangeError("maxToolCalls must be from 0 to 64.");
  if (!Number.isSafeInteger(maxDurationMs) || maxDurationMs < 1_000 || maxDurationMs > 3_600_000) throw new RangeError("maxDurationMs must be from 1000 to 3600000.");
  return freezeDeep({
    recordType: "hermit.content-production-plan/1",
    productionId: safeId, title: safeTitle, objective: safeObjective, format,
    narrativeAuthority, storyPlanRef: story, storySceneRef: scene, segments: safeSegments,
    acceptanceCriteria: criteria, budgets: { maxToolCalls, maxDurationMs }
  });
}

/** Create one immutable, typed production event. It records evidence; it does not execute tools. */
export function createHermitContentProductionEvent({
  eventId, sequence, kind, segmentId, occurredAt, summary, causationId = null,
  evidenceEventIds = [], evidence = null, outcome = null, narration = ""
} = {}) {
  record(arguments[0] ?? {}, "Production event input");
  if (Object.keys(arguments[0] ?? {}).some(key => !["eventId", "sequence", "kind", "segmentId", "occurredAt", "summary", "causationId", "evidenceEventIds", "evidence", "outcome", "narration", "recordType"].includes(key))) throw new TypeError("Production event contains unsupported fields.");
  if (arguments[0]?.recordType !== undefined && arguments[0].recordType !== "hermit.content-production-event/1") throw new TypeError("Production event record type is invalid.");
  const safeKind = text(kind, "Event kind", 40);
  if (!EVENT_KINDS.has(safeKind)) throw new TypeError("Production event kind is unsupported.");
  if (!Number.isSafeInteger(sequence) || sequence < 1 || sequence > MAX_EVENTS) throw new RangeError("Event sequence is outside the supported range.");
  if (!Array.isArray(evidenceEventIds) || evidenceEventIds.length > 32) throw new RangeError("An event may reference at most 32 evidence events.");
  const clonedEvidence = evidence === null ? null : cloneJson(evidence, "Event evidence");
  const event = {
    recordType: "hermit.content-production-event/1",
    eventId: id(eventId, "Event id"),
    sequence,
    kind: safeKind,
    segmentId: id(segmentId, "Segment id"),
    occurredAt: timestamp(occurredAt, "Event time"),
    summary: text(summary, "Event summary", 1_000),
    causationId: causationId === null ? null : id(causationId, "Causation id"),
    evidenceEventIds: evidenceEventIds.map((value, index) => id(value, "Evidence event " + (index + 1))),
    evidence: clonedEvidence,
    outcome: outcome === null ? null : text(outcome, "Event outcome", 40),
    narration: text(narration, "Narration", 2_000, true)
  };
  if (new Set(event.evidenceEventIds).size !== event.evidenceEventIds.length) throw new TypeError("Evidence event IDs must be unique.");
  if (safeKind === "inference-result") {
    record(clonedEvidence, "Inference evidence");
    const inferenceFields = ["modelId", "modelRevision", "inputDigest", "outputDigest", "traceDigest", "executionKind", "sourceRevisions", "executionDetails"];
    if (Object.keys(clonedEvidence).some(key => !inferenceFields.includes(key))) {
      throw new TypeError("Inference evidence contains unsupported fields.");
    }
    for (const field of ["modelId", "modelRevision"]) text(clonedEvidence[field], "Inference " + field, 160);
    if (clonedEvidence.executionDetails !== undefined) {
      record(clonedEvidence.executionDetails, "Inference execution details");
      const detailKeys = [
        "adapterSchemaVersion", "observationContractVersion", "scenarioId", "episodeId", "seed",
        "inputStepIndex", "outputStepIndex", "inputValues", "targetJointAngles", "observedJointState",
        "rawOutputValues", "boundedOutputValues", "maximumCorrectionRadiansPerStep", "requestedTargets",
        "gesturesAcceptedTargets", "achievedJointState", "achievedEndEffectorPosition", "deltaTimeSeconds",
        "traceCaptured", "traceTruncated", "traceRecords", "diagnostics"
      ];
      const details = clonedEvidence.executionDetails;
      if (Object.keys(details).length !== detailKeys.length || detailKeys.some(key => !Object.hasOwn(details, key))) {
        throw new TypeError("Inference execution details must match the declared reach-evaluation evidence shape.");
      }
      for (const field of ["scenarioId", "episodeId"]) {
        text(details[field], "Inference execution " + field, 160);
      }
      for (const field of ["adapterSchemaVersion", "observationContractVersion", "seed", "inputStepIndex", "outputStepIndex"]) {
        if (!Number.isSafeInteger(details[field])) throw new TypeError("Inference execution " + field + " must be a safe integer.");
      }
      for (const field of ["inputValues", "targetJointAngles", "observedJointState", "rawOutputValues",
        "boundedOutputValues", "requestedTargets", "gesturesAcceptedTargets", "achievedJointState",
        "achievedEndEffectorPosition"]) {
        if (!Array.isArray(details[field]) || details[field].length < 1 || details[field].length > 16 ||
            details[field].some(value => typeof value !== "number" || !Number.isFinite(value))) {
          throw new TypeError("Inference execution " + field + " must be a bounded finite numeric vector.");
        }
      }
      for (const field of ["maximumCorrectionRadiansPerStep", "deltaTimeSeconds"]) {
        if (typeof details[field] !== "number" || !Number.isFinite(details[field]) || details[field] <= 0) {
          throw new TypeError("Inference execution " + field + " must be a positive finite number.");
        }
      }
      if (typeof details.traceCaptured !== "boolean" || typeof details.traceTruncated !== "boolean" ||
          !Array.isArray(details.traceRecords)) {
        throw new TypeError("Inference execution trace metadata is invalid.");
      }
      record(details.diagnostics, "Inference execution diagnostics");
      const diagnosticFields = ["validationTicks", "inferenceTicks", "commandMappingTicks", "gesturesAdvanceTicks"];
      if (Object.keys(details.diagnostics).length !== diagnosticFields.length ||
          diagnosticFields.some(key => !Object.hasOwn(details.diagnostics, key)) ||
          diagnosticFields.some(key => !Number.isSafeInteger(details.diagnostics[key]) || details.diagnostics[key] < 0)) {
        throw new TypeError("Inference execution diagnostics must match the declared non-negative timing shape.");
      }
    }
    for (const field of ["inputDigest", "outputDigest", "traceDigest"]) digest(clonedEvidence[field], "Inference " + field);
    if (clonedEvidence.executionKind !== "inference") throw new TypeError("This event contract records inference, not unverified training claims.");
    if (clonedEvidence.sourceRevisions !== undefined) {
      record(clonedEvidence.sourceRevisions, "Inference source revisions");
      const revisions = clonedEvidence.sourceRevisions;
      const revisionKeys = ["hermit", "gestures", "neuralNetworks", "visualize", "fsmApi", "microBundleDomain"];
      if (Object.keys(revisions).length !== revisionKeys.length ||
          revisionKeys.some(key => !Object.hasOwn(revisions, key))) {
        throw new TypeError("Inference source revisions must identify Hermit, Gestures, NeuralNetworks, Visualize, FSM_API, and MicroBundleDomain exactly.");
      }
      for (const key of revisionKeys) {
        if (typeof revisions[key] !== "string" || !/^[a-f0-9]{40}$/.test(revisions[key])) {
          throw new TypeError("Inference source revisions must be full lowercase Git commit SHAs.");
        }
      }
    }
  }
  if (safeKind === "focus-selected" && event.evidenceEventIds.length === 0) throw new TypeError("Focus selection must cite the evidence that informed it.");
  if (safeKind === "tool-invocation") {
    record(clonedEvidence, "Tool invocation evidence");
    if (Object.keys(clonedEvidence).length !== 3 ||
        ["capabilityId", "capabilityVersion", "inputDigest"].some(key => !Object.hasOwn(clonedEvidence, key))) {
      throw new TypeError("Tool invocation evidence must contain only capability ID, version, and input digest.");
    }
    text(clonedEvidence.capabilityId, "Tool capability id", 160);
    text(clonedEvidence.capabilityVersion, "Tool capability version", 64);
    digest(clonedEvidence.inputDigest, "Tool input digest");
  }
  if (safeKind === "tool-result") {
    if (!event.causationId || !["succeeded", "failed", "cancelled"].includes(event.outcome)) throw new TypeError("Tool results require an invocation cause and an explicit outcome.");
    record(clonedEvidence, "Tool result evidence");
    text(clonedEvidence.capabilityId, "Tool result capability id", 160);
    text(clonedEvidence.capabilityVersion, "Tool result capability version", 64);
    digest(clonedEvidence.inputDigest, "Tool result input digest");
    if (Object.keys(clonedEvidence).some(key => !["capabilityId", "capabilityVersion", "inputDigest", "artifactRefs"].includes(key))) throw new TypeError("Tool result evidence contains unsupported fields.");
    if (!Array.isArray(clonedEvidence.artifactRefs) || clonedEvidence.artifactRefs.length > 16) throw new TypeError("Tool artifact references must be a bounded array.");
    clonedEvidence.artifactRefs = clonedEvidence.artifactRefs.map((item, index) => {
      record(item, "Artifact reference " + (index + 1));
      if (Object.keys(item).some(key => !["artifactId", "artifactType", "revision", "digest"].includes(key))) throw new TypeError("Artifact reference contains unsupported fields.");
      return {
        artifactId: id(item.artifactId, "Artifact id"),
        artifactType: text(item.artifactType, "Artifact type", 120),
        revision: text(item.revision, "Artifact revision", 120),
        digest: digest(item.digest, "Artifact digest")
      };
    });
    if (event.outcome === "succeeded" && clonedEvidence.artifactRefs.length === 0) throw new TypeError("A successful content tool must return at least one artifact reference.");
  }
  if (safeKind === "verification" && (!event.causationId || !["verified", "rejected", "unverified"].includes(event.outcome))) {
    throw new TypeError("Verification events require a tool-result cause and explicit verification outcome.");
  }
  if (safeKind === "commentary" && (event.evidenceEventIds.length === 0 || !event.narration)) throw new TypeError("Commentary must include narration and reference the events it describes.");
  return freezeDeep(event);
}

/** Validate event ordering and evidence links into an immutable production journal. */
export function createHermitContentProductionJournal({ plan, events = [] } = {}) {
  record(plan, "Production plan");
  if (plan.recordType !== "hermit.content-production-plan/1" || Object.keys(plan).some(key => !["recordType", "productionId", "title", "objective", "format", "narrativeAuthority", "storyPlanRef", "storySceneRef", "segments", "acceptanceCriteria", "budgets"].includes(key))) throw new TypeError("A valid Hermit content-production plan is required.");
  const safePlan = createHermitContentProductionPlan({
    productionId: plan.productionId, title: plan.title, objective: plan.objective,
    format: plan.format, narrativeAuthority: plan.narrativeAuthority,
    storyPlanRef: plan.storyPlanRef, storySceneRef: plan.storySceneRef, segments: plan.segments,
    acceptanceCriteria: plan.acceptanceCriteria, budgets: plan.budgets
  });
  if (!Array.isArray(events) || events.length > MAX_EVENTS) throw new RangeError("Production journal exceeds its event limit.");
  const segmentsById = new Map(safePlan.segments.map(item => [item.segmentId, item]));
  const snapshots = events.map(event => createHermitContentProductionEvent(event));
  const byId = new Map();
  let toolCalls = 0;
  let firstEventTime = null;
  let previousEventTime = null;
  for (let index = 0; index < snapshots.length; index += 1) {
    const event = snapshots[index];
    if (event.sequence !== index + 1) throw new TypeError("Production event sequences must be contiguous and ordered.");
    if (byId.has(event.eventId)) throw new TypeError("Production event IDs must be unique.");
    const segment = segmentsById.get(event.segmentId);
    if (!segment) throw new TypeError("Every event must reference a segment in the plan.");
    const eventTime = Date.parse(event.occurredAt);
    if (previousEventTime !== null && eventTime < previousEventTime) {
      throw new TypeError("Production event timestamps must be chronological.");
    }
    if (firstEventTime === null) firstEventTime = eventTime;
    previousEventTime = eventTime;
    if (eventTime - firstEventTime > safePlan.budgets.maxDurationMs) {
      throw new RangeError("Production journal exceeds its declared duration budget.");
    }
    for (const reference of [...event.evidenceEventIds, ...(event.causationId ? [event.causationId] : [])]) {
      if (!byId.has(reference)) throw new TypeError("Production evidence must reference an earlier event in this journal.");
    }
    if (event.kind === "focus-selected" && !event.evidenceEventIds.some(ref => byId.get(ref).kind === "inference-result" || byId.get(ref).kind === "tool-result")) {
      throw new TypeError("A creative focus must be grounded in an actual inference or tool result.");
    }
    if (event.kind === "tool-invocation") {
      toolCalls += 1;
      if (toolCalls > safePlan.budgets.maxToolCalls) {
        throw new RangeError("Production journal exceeds its declared tool-call budget.");
      }
      if (!segment.toolCapabilityIds.includes(event.evidence.capabilityId)) {
        throw new TypeError("Tool invocation must use a capability declared for its production segment.");
      }
    }
    if (event.kind === "tool-result") {
      const invocation = byId.get(event.causationId);
      if (invocation?.kind !== "tool-invocation" ||
          invocation.segmentId !== event.segmentId ||
          invocation.evidence.capabilityId !== event.evidence.capabilityId ||
          invocation.evidence.capabilityVersion !== event.evidence.capabilityVersion ||
          invocation.evidence.inputDigest !== event.evidence.inputDigest) {
        throw new TypeError("Tool result must match its exact preceding capability invocation in the same production segment.");
      }
    }
    if (event.kind === "verification") {
      const result = byId.get(event.causationId);
      if (result?.kind !== "tool-result" || result.segmentId !== event.segmentId) {
        throw new TypeError("Verification must reference a preceding tool result in the same production segment.");
      }
      if (event.outcome === "verified" && result.outcome !== "succeeded") {
        throw new TypeError("A failed or cancelled tool result cannot be marked verified.");
      }
    }
    byId.set(event.eventId, event);
  }
  return freezeDeep({
    recordType: "hermit.content-production-journal/1",
    productionId: safePlan.productionId,
    plan: safePlan,
    events: snapshots,
    lastSequence: snapshots.length
  });
}
