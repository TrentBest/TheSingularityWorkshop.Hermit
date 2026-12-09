import {
  createHermitContentProductionJournal,
  createHermitContentProductionPlan
} from "../src/hermit-content-production.js";

const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/;

function text(value, label, maximum = 160) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new TypeError(label + " must be non-empty bounded text.");
  }
  return value.trim();
}

function finite(value, label, minimum = -Infinity, maximum = Infinity) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) {
    throw new TypeError(label + " must be a finite number within its declared bounds.");
  }
  return value;
}

function integer(value, label, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new TypeError(label + " must be a safe integer within its declared bounds.");
  }
  return value;
}

function dataRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) {
    throw new TypeError(label + " must be a plain data record.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(key =>
    typeof key !== "string" || !descriptors[key].enumerable || !Object.hasOwn(descriptors[key], "value"))) {
    throw new TypeError(label + " cannot contain accessors, hidden properties, or symbols.");
  }
  return value;
}

function sourceRevisionSnapshot(value) {
  dataRecord(value, "Build source revisions");
  if (Object.keys(value).length !== 6 || ["hermit", "gestures", "neuralNetworks", "visualize", "fsmApi", "microBundleDomain"].some(key => !Object.hasOwn(value, key))) {
    throw new TypeError("Build source revisions must contain exactly hermit, gestures, neuralNetworks, visualize, fsmApi, and microBundleDomain.");
  }
  const result = {};
  for (const key of ["hermit", "gestures", "neuralNetworks", "visualize", "fsmApi", "microBundleDomain"]) {
    const revision = text(value[key], key + " source revision", 64);
    if (!/^[a-f0-9]{40}$/.test(revision)) {
      throw new TypeError(key + " source revision must be a full lowercase Git commit SHA.");
    }
    result[key] = revision;
  }
  return result;
}

function readBuildSourceRevisions() {
  const read = name => document.querySelector('meta[name="' + name + '"]')?.content ?? "";
  return sourceRevisionSnapshot({
    hermit: read("hermit-source-revision"),
    gestures: read("gestures-source-revision"),
    neuralNetworks: read("neuralnetworks-source-revision"),
    visualize: read("visualize-source-revision"),
    fsmApi: read("fsm-api-source-revision"),
    microBundleDomain: read("microbundle-domain-source-revision")
  });
}

function traceSnapshot(value) {
  if (!Array.isArray(value) || value.length > 32) {
    throw new RangeError("Neural trace must contain at most 32 records.");
  }
  return value.map((item, index) => {
    dataRecord(item, "Trace record " + (index + 1));
    if (!Array.isArray(item.values) || item.values.length > 64) {
      throw new RangeError("Each trace record must contain at most 64 values.");
    }
    return {
      nodeId: text(item.nodeId, "Trace node id", 120),
      outputPort: text(item.outputPort, "Trace output port", 120),
      values: item.values.map((entry, valueIndex) =>
        finite(entry, "Trace value " + (valueIndex + 1)))
    };
  });
}

async function digestJson(value, cryptoProvider) {
  if (!cryptoProvider?.subtle?.digest || typeof TextEncoder !== "function") {
    throw new Error("Web Crypto SHA-256 is required to export production evidence.");
  }
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await cryptoProvider.subtle.digest("SHA-256", bytes);
  return "sha-256:" + Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Projects one actual browser-hosted NeuralNetworks/ Gestures step into Hermit's
 * immutable production journal. The outline is deliberately local and non-canonical.
 */
export async function createReachProductionJournal(
  evidence,
  { cryptoProvider = globalThis.crypto, now = () => Date.now(), sourceRevisions } = {}
) {
  dataRecord(evidence, "Reach step evidence");
  const pinnedSources = sourceRevisionSnapshot(sourceRevisions);

  const modelVersion = text(evidence.modelVersion, "Model version", 160);
  const scenarioId = text(evidence.scenarioId, "Scenario id", 120);
  const episodeId = text(evidence.episodeId, "Episode id", 120);
  if (!ID.test(episodeId)) throw new TypeError("Episode id contains unsupported characters.");

  const adapterSchemaVersion = integer(evidence.adapterSchemaVersion, "Adapter schema version", 1);
  const observationContractVersion = integer(evidence.observationContractVersion, "Observation contract version", 1);
  const seed = integer(evidence.seed, "Episode seed");
  const inputStepIndex = integer(evidence.inputStepIndex, "Input step index");
  const outputStepIndex = integer(evidence.outputStepIndex, "Output step index", 1);
  if (outputStepIndex !== inputStepIndex + 1) {
    throw new TypeError("The achieved output step must immediately follow its input observation.");
  }
  if (evidence.traceCaptured !== true) {
    throw new TypeError("Trace capture is required for an evidence-linked production export.");
  }
  if (typeof evidence.traceTruncated !== "boolean") {
    throw new TypeError("Trace truncation status must be explicit.");
  }

  const inputValues = [
    finite(evidence.shoulderErrorRadians, "Shoulder error"),
    finite(evidence.elbowErrorRadians, "Elbow error")
  ];
  const rawOutputValues = [
    finite(evidence.rawShoulderCorrectionRadians, "Raw shoulder proposal"),
    finite(evidence.rawElbowCorrectionRadians, "Raw elbow proposal")
  ];
  const boundedOutputValues = [
    finite(evidence.boundedShoulderCorrectionRadians, "Bounded shoulder proposal"),
    finite(evidence.boundedElbowCorrectionRadians, "Bounded elbow proposal")
  ];
  const traceRecords = traceSnapshot(evidence.traceRecords);
  const inputDigest = await digestJson(inputValues, cryptoProvider);
  const outputDigest = await digestJson(rawOutputValues, cryptoProvider);
  const traceDigest = await digestJson(traceRecords, cryptoProvider);

  const maximumCorrectionRadiansPerStep = finite(
    evidence.maximumCorrectionRadiansPerStep, "Maximum correction", 0.000001, Math.PI
  );
  const deltaTimeSeconds = finite(evidence.deltaTimeSeconds, "Fixed timestep", 0.000001, 1);
  const targetJointAngles = [
    finite(evidence.targetShoulderAngleRadians, "User shoulder target"),
    finite(evidence.targetElbowAngleRadians, "User elbow target")
  ];
  const observedJointState = [
    targetJointAngles[0] - inputValues[0],
    targetJointAngles[1] - inputValues[1]
  ];
  const requestedTargets = [
    finite(evidence.requestedShoulderTargetRadians, "Requested shoulder target"),
    finite(evidence.requestedElbowTargetRadians, "Requested elbow target")
  ];
  const acceptedTargets = [
    finite(evidence.gesturesAcceptedShoulderTargetRadians, "Gestures accepted shoulder target"),
    finite(evidence.gesturesAcceptedElbowTargetRadians, "Gestures accepted elbow target")
  ];
  const achievedJointState = [
    finite(evidence.achievedShoulderAngleRadians, "Achieved shoulder angle"),
    finite(evidence.achievedElbowAngleRadians, "Achieved elbow angle")
  ];
  const achievedEndEffectorPosition = [
    finite(evidence.achievedEndEffectorX, "Achieved end-effector X"),
    finite(evidence.achievedEndEffectorY, "Achieved end-effector Y")
  ];
  const diagnostics = {
    validationTicks: integer(evidence.validationElapsedTicks, "Validation timing"),
    inferenceTicks: integer(evidence.inferenceElapsedTicks, "Inference timing"),
    commandMappingTicks: integer(evidence.commandMappingElapsedTicks, "Command mapping timing"),
    gesturesAdvanceTicks: integer(evidence.gesturesAdvanceElapsedTicks, "Gestures advance timing")
  };

  const productionId = "reach-" + episodeId + "-" + outputStepIndex;
  const plan = createHermitContentProductionPlan({
    productionId,
    title: "Embodied reach — measured step " + outputStepIndex,
    objective: "Explain one actual bounded CPU inference proposal and the Gestures-accepted and achieved kinematic state.",
    format: "tutorial",
    narrativeAuthority: "local-outline",
    segments: [{
      segmentId: "reach-step",
      title: "Measured reach step",
      purpose: "Compare the real neural proposal with consumer bounds, Gestures acceptance, and achieved kinematic state."
    }],
    acceptanceCriteria: [
      "The inference input, raw output, and trace are digest-bound to this evaluation.",
      "Raw proposal, bounded proposal, accepted targets, and achieved pose remain distinct.",
      "The demonstration is labelled CPU inference and kinematics, not training or physical simulation."
    ],
    budgets: { maxToolCalls: 0, maxDurationMs: 60_000 }
  });

  const start = now();
  if (!Number.isFinite(start)) throw new TypeError("Production event clock must return a finite timestamp.");
  const baseTime = new Date(start).getTime();
  const inferenceId = "inference-" + outputStepIndex;
  const focusId = "focus-" + outputStepIndex;

  const inferenceEvidence = {
    modelId: "hermit.planar-reach-proposal",
    modelRevision: modelVersion,
    sourceRevisions: pinnedSources,
    inputDigest,
    outputDigest,
    traceDigest,
    executionKind: "inference",
    adapterSchemaVersion,
    observationContractVersion,
    scenarioId,
    episodeId,
    seed,
    inputStepIndex,
    outputStepIndex,
    inputValues,
    targetJointAngles,
    observedJointState,
    rawOutputValues,
    boundedOutputValues,
    maximumCorrectionRadiansPerStep,
    requestedTargets,
    gesturesAcceptedTargets: acceptedTargets,
    achievedJointState,
    achievedEndEffectorPosition,
    deltaTimeSeconds,
    traceCaptured: true,
    traceTruncated: evidence.traceTruncated,
    traceRecords,
    diagnostics
  };

  const formatPair = values => values.map(value => value.toFixed(3)).join(" / ");
  const narration =
    "I evaluated the pinned CPU reference graph using the measured joint-error input. " +
    "Its raw shoulder and elbow proposals were " + formatPair(rawOutputValues) + " radians. " +
    "The consumer bounded those proposals to " + formatPair(boundedOutputValues) + " radians. " +
    "Gestures accepted targets of " + formatPair(acceptedTargets) + " radians, and the armature achieved " +
    formatPair(achievedJointState) + " radians with end-effector position " +
    formatPair(achievedEndEffectorPosition) + ". This is a kinematic reference step, not a trained policy or physical simulation.";

  const events = [
    {
      eventId: inferenceId,
      sequence: 1,
      kind: "inference-result",
      segmentId: "reach-step",
      occurredAt: new Date(baseTime).toISOString(),
      summary: "The CPU reference evaluator returned raw joint-correction values; the consumer applied its declared bound and Gestures independently accepted and advanced the kinematic armature.",
      evidence: inferenceEvidence
    },
    {
      eventId: focusId,
      sequence: 2,
      kind: "focus-selected",
      segmentId: "reach-step",
      occurredAt: new Date(baseTime + 1).toISOString(),
      summary: "Selected the proposal → bounded correction → accepted target → achieved pose comparison as the tutorial focus.",
      evidenceEventIds: [inferenceId]
    },
    {
      eventId: "commentary-" + outputStepIndex,
      sequence: 3,
      kind: "commentary",
      segmentId: "reach-step",
      occurredAt: new Date(baseTime + 2).toISOString(),
      summary: "Narrate the measured inference and kinematic outcome.",
      evidenceEventIds: [inferenceId, focusId],
      narration
    }
  ];

  return createHermitContentProductionJournal({ plan, events });
}

/** Download the validated one-step journal for import into Creator Workbench section 04. */
export async function downloadReachProductionJournal(evidence) {
  const journal = await createReachProductionJournal(evidence, { sourceRevisions: readBuildSourceRevisions() });
  const blob = new Blob([JSON.stringify(journal, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "hermit-reach-production-" + journal.productionId + ".json";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
