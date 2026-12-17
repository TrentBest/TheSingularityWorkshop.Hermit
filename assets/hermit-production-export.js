import {
  createHermitContentProductionJournal,
  createHermitContentProductionPlan
} from "../src/hermit-content-production.js";

const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,119}$/;
const SOURCE_KEYS = ["hermit", "gestures", "neuralNetworks", "visualize", "fsmApi", "microBundleDomain"];
const CAPABILITY_ID = "visualize.svg.render";
const VISUALIZE_BACKEND = "Visualize.SvgVisualizerBackend";
let currentDiagramUrl = null;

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

function integer(value, label, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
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
  if (Object.keys(value).length !== SOURCE_KEYS.length || SOURCE_KEYS.some(key => !Object.hasOwn(value, key))) {
    throw new TypeError("Build source revisions must identify all six pinned source repositories exactly.");
  }
  const result = {};
  for (const key of SOURCE_KEYS) {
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

function timestamp(value, label) {
  const source = text(value, label, 64);
  const milliseconds = Date.parse(source);
  if (!Number.isFinite(milliseconds)) throw new TypeError(label + " must be a valid timestamp.");
  return { milliseconds, iso: new Date(milliseconds).toISOString() };
}

function validateDiagram(value) {
  dataRecord(value, "Visualize SVG artifact");
  const svg = text(value.svg, "SVG artifact", 262_144);
  if (!/<svg\b/i.test(svg) || !/<polygon\b/i.test(svg) || !/data-entity-id=/.test(svg)) {
    throw new TypeError("Visualize SVG must contain an SVG root, semantic polygons, and entity identities.");
  }
  if (/<script\b|<foreignObject\b|\son[a-z0-9_-]+\s*=|javascript:/i.test(svg)) {
    throw new TypeError("Visualize SVG contains active or unsupported markup.");
  }
  const backend = text(value.backend, "SVG backend", 120);
  const execution = text(value.execution, "SVG execution mode", 80);
  if (backend !== VISUALIZE_BACKEND || execution !== "CPU/static SVG" ||
      value.gpuExecution !== false || value.wasPresented !== false) {
    throw new TypeError("The authoring result must truthfully identify the CPU static SVG backend and no presentation.");
  }
  const drawCommandCount = integer(value.drawCommandCount, "SVG draw command count", 1, 128);
  const startedAt = timestamp(value.startedAtUtc, "SVG generation start");
  const completedAt = timestamp(value.completedAtUtc, "SVG generation completion");
  if (completedAt.milliseconds < startedAt.milliseconds) {
    throw new TypeError("SVG generation completion cannot precede its start.");
  }
  return { svg, backend, execution, drawCommandCount, startedAt, completedAt };
}

async function digestBytes(bytes, cryptoProvider) {
  if (!cryptoProvider?.subtle?.digest || typeof TextEncoder !== "function") {
    throw new Error("Web Crypto SHA-256 is required to export production evidence.");
  }
  const digest = await cryptoProvider.subtle.digest("SHA-256", bytes);
  return "sha-256:" + Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")).join("");
}

async function digestJson(value, cryptoProvider) {
  return digestBytes(new TextEncoder().encode(JSON.stringify(value)), cryptoProvider);
}

async function digestText(value, cryptoProvider) {
  return digestBytes(new TextEncoder().encode(value), cryptoProvider);
}

/**
 * Projects one actual NeuralNetworks/Gestures step and its Visualize-authored SVG
 * into Hermit's immutable production journal. The outline remains local and non-canonical.
 */
export async function createReachProductionJournal(
  evidence,
  diagram,
  { cryptoProvider = globalThis.crypto, sourceRevisions } = {}
) {
  dataRecord(evidence, "Reach step evidence");
  const pinnedSources = sourceRevisionSnapshot(sourceRevisions);
  const safeDiagram = validateDiagram(diagram);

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

  const inferenceTime = timestamp(evidence.occurredAtUtc, "Inference occurrence");
  if (safeDiagram.startedAt.milliseconds < inferenceTime.milliseconds) {
    throw new TypeError("Visualize authoring cannot precede the inference evidence it depicts.");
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

  const diagramInput = {
    outputStepIndex,
    targetJointAngles,
    acceptedTargets,
    achievedJointState,
    achievedEndEffectorPosition,
    backend: safeDiagram.backend,
    drawCommandCount: safeDiagram.drawCommandCount,
    visualizeRevision: pinnedSources.visualize
  };
  const diagramInputDigest = await digestJson(diagramInput, cryptoProvider);
  const artifactDigest = await digestText(safeDiagram.svg, cryptoProvider);
  const artifactBytes = new TextEncoder().encode(safeDiagram.svg).length;
  const artifactId = "reach-diagram-" + outputStepIndex;
  const capabilityVersion = pinnedSources.visualize;
  const inferenceId = "inference-" + outputStepIndex;
  const focusId = "focus-" + outputStepIndex;
  const invocationId = "visualize-invocation-" + outputStepIndex;
  const resultId = "visualize-result-" + outputStepIndex;
  const verificationId = "visualize-verification-" + outputStepIndex;
  const productionId = "reach-" + episodeId + "-" + outputStepIndex;
  const focusTime = Math.max(inferenceTime.milliseconds, safeDiagram.startedAt.milliseconds - 1);

  const plan = createHermitContentProductionPlan({
    productionId,
    title: "Embodied reach — measured step " + outputStepIndex,
    objective: "Explain one actual bounded CPU inference proposal, the Gestures-accepted and achieved kinematic state, and the Visualize-authored SVG artifact.",
    format: "tutorial",
    narrativeAuthority: "local-outline",
    segments: [{
      segmentId: "reach-step",
      title: "Measured reach step",
      purpose: "Compare the neural proposal with consumer bounds, Gestures acceptance, achieved kinematics, and a reproducible SVG diagram.",
      toolCapabilityIds: [CAPABILITY_ID]
    }],
    acceptanceCriteria: [
      "The inference input, raw output, and trace are digest-bound to this evaluation.",
      "Raw proposal, bounded proposal, accepted targets, and achieved pose remain distinct.",
      "Visualize emits a semantic SVG artifact with a content digest and pinned backend revision.",
      "The demonstration is labelled CPU inference and static SVG authoring, not training, GPU presentation, or physical simulation."
    ],
    budgets: { maxToolCalls: 1, maxDurationMs: 60_000 }
  });

  const inferenceEvidence = {
    modelId: "hermit.planar-reach-proposal",
    modelRevision: modelVersion,
    sourceRevisions: pinnedSources,
    inputDigest,
    outputDigest,
    traceDigest,
    executionKind: "inference",
    executionDetails: {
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
      gesturesAcceptedTargets: acceptedTargets
      achievedJointState: achievedJointState
      achievedEndEffectorPosition: achievedEndEffectorPosition
      deltaTimeSeconds,
      traceCaptured,
      traceTruncated: evidence.traceTruncated
      traceRecords,
      diagnostics,
    }
  };

  const formatPair = values => values.map(value => value.toFixed(3)).join(" / ");
  const narration =
    "I evaluated the pinned CPU reference graph using the measured joint-error input. " +
    "Its raw shoulder and elbow proposals were " + formatPair(rawOutputValues) + " radians. " +
    "The consumer bounded those proposals to " + formatPair(boundedOutputValues) + " radians. " +
    "Gestures accepted targets of " + formatPair(acceptedTargets) + " radians, and the armature achieved " +
    formatPair(achievedJointState) + " radians with end-effector position " +
    formatPair(achievedEndEffectorPosition) + ". Visualize's CPU static SVG backend authored artifact " +
    artifactId + " (" + artifactDigest + "); GPU execution was false and the artifact was not presented. " +
    "This is a kinematic reference step, not a trained policy or physical simulation.";

  const events = [
    {
      eventId: inferenceId,
      sequence: 1,
      kind: "inference-result",
      segmentId: "reach-step",
      occurredAt: inferenceTime.iso,
      summary: "The CPU reference evaluator returned raw joint-correction values; the consumer applied its declared bound and Gestures independently accepted and advanced the kinematic armature.",
      evidence: inferenceEvidence
    },
    {
      eventId: focusId,
      sequence: 2,
      kind: "focus-selected",
      segmentId: "reach-step",
      occurredAt: new Date(focusTime).toISOString(),
      summary: "Selected the proposal → bounded correction → accepted target → achieved pose comparison as the tutorial focus.",
      evidenceEventIds: [inferenceId]
    },
    {
      eventId: invocationId,
      sequence: 3,
      kind: "tool-invocation",
      segmentId: "reach-step",
      occurredAt: safeDiagram.startedAt.iso,
      summary: "Host invoked Visualize's static SVG authoring backend for the measured reach step.",
      evidence: {
        capabilityId: CAPABILITY_ID,
        capabilityVersion,
        inputDigest: diagramInputDigest
      }
    },
    {
      eventId: resultId,
      sequence: 4,
      kind: "tool-result",
      segmentId: "reach-step",
      occurredAt: safeDiagram.completedAt.iso,
      summary: "Visualize returned a semantic SVG artifact; GPU execution and presentation were both false.",
      causationId: invocationId,
      outcome: "succeeded",
      evidence: {
        capabilityId: CAPABILITY_ID,
        capabilityVersion,
        inputDigest: diagramInputDigest,
        artifactRefs: [{
          artifactId,
          artifactType: "image/svg+xml",
          revision: capabilityVersion,
          digest: artifactDigest
        }]
      }
    },
    {
      eventId: verificationId,
      sequence: 5,
      kind: "verification",
      segmentId: "reach-step",
      occurredAt: safeDiagram.completedAt.iso,
      summary: "SVG artifact passed structural, semantic-identity, and no-active-markup checks.",
      causationId: resultId,
      outcome: "verified",
      evidence: {
        artifactId,
        digest: artifactDigest,
        byteLength: artifactBytes,
        drawCommandCount: safeDiagram.drawCommandCount,
        backend: safeDiagram.backend,
        execution: safeDiagram.execution,
        gpuExecution: false,
        wasPresented: false
      }
    },
    {
      eventId: "commentary-" + outputStepIndex,
      sequence: 6,
      kind: "commentary",
      segmentId: "reach-step",
      occurredAt: safeDiagram.completedAt.iso,
      summary: "Narrate the measured inference, Visualize artifact, and kinematic outcome.",
      evidenceEventIds: [inferenceId, focusId, resultId, verificationId],
      narration
    }
  ];

  return createHermitContentProductionJournal({ plan, events });
}

function safePreviewSvg(diagram) {
  return validateDiagram(diagram).svg;
}

/** Render the Visualize SVG artifact into the isolated browser lab's image preview. */
export function renderReachDiagramPreview(diagram) {
  const svg = safePreviewSvg(diagram);
  const image = document.getElementById("reach-diagram-preview");
  const download = document.getElementById("reach-diagram-download");
  if (!image || !download) throw new Error("Reach diagram preview controls are not mounted.");
  if (currentDiagramUrl) URL.revokeObjectURL(currentDiagramUrl);
  currentDiagramUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  image.src = currentDiagramUrl;
  image.hidden = false;
  download.href = currentDiagramUrl;
  download.download = "hermit-reach-diagram.svg";
  download.hidden = false;
}

export function clearReachDiagramPreview() {
  if (currentDiagramUrl) URL.revokeObjectURL(currentDiagramUrl);
  currentDiagramUrl = null;
  const image = document.getElementById("reach-diagram-preview");
  const download = document.getElementById("reach-diagram-download");
  if (image) {
    image.removeAttribute("src");
    image.hidden = true;
  }
  if (download) {
    download.removeAttribute("href");
    download.hidden = true;
  }
}

/** Download the validated production journal for import into Creator Workbench section 04. */
export async function downloadReachProductionJournal(evidence, diagram) {
  const journal = await createReachProductionJournal(evidence, diagram, {
    sourceRevisions: readBuildSourceRevisions()
  });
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
