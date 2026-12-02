const DEFAULT_MAX_TASK_LENGTH = 4_096;
const DEFAULT_MAX_OUTPUT_BYTES = 16_384;
const DEFAULT_MAX_ARGUMENT_BYTES = 16_384;

export class HermitError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "HermitError";
    this.code = code;
    this.details = Object.freeze({ ...details });
  }
}

function byteLength(value) {
  return new TextEncoder().encode(value).length;
}

function assertInputSchema(schema, path = "$", depth = 0, budget = { nodes: 0 }) {
  budget.nodes += 1;
  if (depth > 16 || budget.nodes > 256) {
    throw new HermitError("INVALID_CAPABILITY_SCHEMA", "Capability schema exceeds its structural limits.");
  }
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    throw new HermitError("INVALID_CAPABILITY_SCHEMA", "Capability input schema must be an object.");
  }
  if (schema.type === "object") {
    const properties = schema.properties ?? {};
    if (typeof properties !== "object" || Array.isArray(properties) || Object.keys(properties).length > 64) {
      throw new HermitError("INVALID_CAPABILITY_SCHEMA", `Invalid or excessive properties at ${path}.`);
    }
    const required = schema.required ?? [];
    if (!Array.isArray(required) || new Set(required).size !== required.length || required.some(key => typeof key !== "string" || !Object.hasOwn(properties, key))) {
      throw new HermitError("INVALID_CAPABILITY_SCHEMA", `Invalid required fields at ${path}.`);
    }
    for (const [key, child] of Object.entries(properties)) assertInputSchema(child, `${path}.${key}`, depth + 1, budget);
    return;
  }
  if (schema.type === "string") {
    if (!Number.isInteger(schema.maxLength) || schema.maxLength < 0 || schema.maxLength > DEFAULT_MAX_TASK_LENGTH) {
      throw new HermitError("INVALID_CAPABILITY_SCHEMA", `Invalid maxLength at ${path}.`);
    }
    return;
  }
  if (schema.type === "number" || schema.type === "boolean") return;
  throw new HermitError("INVALID_CAPABILITY_SCHEMA", `Unsupported schema type at ${path}.`);
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function snapshotArguments(value, schema, path = "$", ancestors = new WeakSet()) {
  if (schema.type === "object") {
    if (value === null || typeof value !== "object" || Array.isArray(value) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
      throw new HermitError("INVALID_ARGUMENTS", `${path} must be a plain object.`);
    }
    if (ancestors.has(value)) throw new HermitError("INVALID_ARGUMENTS", "Capability arguments must not contain cycles.");
    ancestors.add(value);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Reflect.ownKeys(descriptors);
    if (keys.some(key => typeof key !== "string")) {
      throw new HermitError("INVALID_ARGUMENTS", "Capability arguments must not contain symbol properties.");
    }
    const properties = schema.properties ?? {};
    const allowed = new Set(Object.keys(properties));
    const snapshot = {};
    for (const key of keys) {
      const descriptor = descriptors[key];
      if (!descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        throw new HermitError("INVALID_ARGUMENTS", "Capability arguments must contain enumerable data properties only.");
      }
      if (!allowed.has(key)) throw new HermitError("INVALID_ARGUMENTS", `Unexpected argument: ${path}.${key}`);
      Object.defineProperty(snapshot, key, { value: snapshotArguments(descriptor.value, properties[key], `${path}.${key}`, ancestors), enumerable: true, writable: true, configurable: true });
    }
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(snapshot, key)) throw new HermitError("INVALID_ARGUMENTS", `Missing required argument: ${path}.${key}`);
    }
    ancestors.delete(value);
    return snapshot;
  }
  if (schema.type === "string") {
    if (typeof value !== "string" || value.length > schema.maxLength) {
      throw new HermitError("INVALID_ARGUMENTS", `${path} must be a string within its length limit.`);
    }
    return value;
  }
  if (schema.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new HermitError("INVALID_ARGUMENTS", `${path} must be a finite number.`);
    }
    return value;
  }
  if (schema.type === "boolean") {
    if (typeof value !== "boolean") throw new HermitError("INVALID_ARGUMENTS", `${path} must be a boolean.`);
    return value;
  }
  throw new HermitError("INVALID_CAPABILITY_SCHEMA", `Unsupported schema type at ${path}.`);
}

export class CapabilityRegistry {
  #capabilities = new Map();

  register(descriptor) {
    const { id, version, inputSchema, invoke, maxOutputBytes = DEFAULT_MAX_OUTPUT_BYTES } = descriptor ?? {};
    if (typeof id !== "string" || !/^[a-z][a-z0-9-]{1,63}$/.test(id)) {
      throw new HermitError("INVALID_CAPABILITY_ID", "Capability id must be a stable lowercase identifier.");
    }
    if (typeof version !== "string" || version.length === 0 || version.length > 32) {
      throw new HermitError("INVALID_CAPABILITY_VERSION", "Capability version is required and bounded.");
    }
    if (typeof invoke !== "function") {
      throw new HermitError("INVALID_CAPABILITY_ADAPTER", "Capability requires a registered invocation adapter.");
    }
    if (!Number.isInteger(maxOutputBytes) || maxOutputBytes < 1 || maxOutputBytes > DEFAULT_MAX_OUTPUT_BYTES) {
      throw new HermitError("INVALID_OUTPUT_LIMIT", "Capability output limit must be between 1 and 16384 bytes.");
    }
    const stableSchema = structuredClone(inputSchema);
    assertInputSchema(stableSchema);
    if (this.#capabilities.has(id)) {
      throw new HermitError("DUPLICATE_CAPABILITY", `Capability identity is already registered: ${id}.`, { id });
    }
    const capability = Object.freeze({
      id, version, inputSchema: deepFreeze(stableSchema),
      risk: descriptor.risk ?? "read-only",
      approvalRequired: descriptor.approvalRequired === true,
      maxOutputBytes, invoke
    });
    this.#capabilities.set(id, capability);
    return capability;
  }

  resolve(id) {
    return this.#capabilities.get(id);
  }

  list() {
    return [...this.#capabilities.values()].map(({ id, version, risk, approvalRequired }) =>
      Object.freeze({ id, version, risk, approvalRequired }));
  }
}

function raceWithSignal(operation, signal) {
  if (signal.aborted) return Promise.reject(signal.reason ?? new HermitError("CANCELLED", "Task cancelled."));
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new HermitError("CANCELLED", "Task cancelled."));
    signal.addEventListener("abort", onAbort, { once: true });
    Promise.resolve().then(operation).then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

function snapshotProposal(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new HermitError("INVALID_PROPOSAL", "Planner must return a plain data object.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => typeof key !== "string" || !["capabilityId", "arguments"].includes(key))) {
    throw new HermitError("INVALID_PROPOSAL", "Planner proposal contains unsupported properties.");
  }
  const snapshot = {};
  for (const key of ["capabilityId", "arguments"]) {
    const descriptor = descriptors[key];
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new HermitError("INVALID_PROPOSAL", "Planner proposal must contain enumerable data properties only.");
    }
    Object.defineProperty(snapshot, key, { value: descriptor.value, enumerable: true, writable: true, configurable: true });
  }
  return snapshot;
}

function snapshotJsonOutput(value, path = "$", ancestors = new WeakSet(), budget = { nodes: 0 }) {
  budget.nodes += 1;
  if (budget.nodes > 4096 || path.split(".").length > 32) {
    throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output exceeds its structural limits.");
  }
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "object") {
    throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output must contain only JSON data.");
  }
  if (ancestors.has(value)) {
    throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output must not contain cycles.");
  }
  ancestors.add(value);

  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype || value.length > 4096) {
      throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output contains an unsupported array.");
    }
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Reflect.ownKeys(descriptors);
    if (keys.some(key => key !== "length" && (typeof key !== "string" || !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length))) {
      throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output arrays must not contain extra properties.");
    }
    const result = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
        throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output arrays must be dense data arrays.");
      }
      result.push(snapshotJsonOutput(descriptor.value, `${path}[${index}]`, ancestors, budget));
    }
    ancestors.delete(value);
    return result;
  }

  if (![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output objects must be plain data objects.");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => typeof key !== "string")) {
    throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output must not contain symbol properties.");
  }
  const result = {};
  for (const key of keys) {
    const descriptor = descriptors[key];
    if (!descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new HermitError("INVALID_TOOL_OUTPUT", "Capability output must contain enumerable data properties only.");
    }
    Object.defineProperty(result, key, { value: snapshotJsonOutput(descriptor.value, `${path}.${key}`, ancestors, budget), enumerable: true, writable: true, configurable: true });
  }
  ancestors.delete(value);
  return result;
}

export class HermitRuntime {
  constructor({ registry, policy, maxTaskLength = DEFAULT_MAX_TASK_LENGTH } = {}) {
    if (!(registry instanceof CapabilityRegistry)) throw new TypeError("A CapabilityRegistry is required.");
    if (typeof policy !== "function") throw new TypeError("A host policy function is required.");
    if (!Number.isInteger(maxTaskLength) || maxTaskLength < 1 || maxTaskLength > DEFAULT_MAX_TASK_LENGTH) {
      throw new TypeError("maxTaskLength must be between 1 and 4096.");
    }
    this.registry = registry;
    this.policy = policy;
    this.maxTaskLength = maxTaskLength;
  }

  async execute({ task, planner, signal, timeoutMs = 5_000, approvalGranted = false, beforeInvoke, onEvent } = {}) {
    const trace = [];
    const record = (event, details = {}) => {
      const entry = Object.freeze({ event, at: new Date().toISOString(), ...details });
      trace.push(entry);
      try { onEvent?.(entry); } catch { /* observers cannot alter execution authority or outcome */ }
    };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new HermitError("TIMEOUT", "Task exceeded its execution time limit.")), timeoutMs);
    const onCallerAbort = () => controller.abort(signal?.reason instanceof HermitError ? signal.reason : new HermitError("CANCELLED", "Task cancelled."));
    if (signal) {
      if (signal.aborted) onCallerAbort();
      else signal.addEventListener("abort", onCallerAbort, { once: true });
    }
    const executionSignal = controller.signal;
    let capabilityInvocationStarted = false;
    let invokedCapability = null;

    try {
      if (typeof task !== "string" || task.length === 0 || task.length > this.maxTaskLength) {
        throw new HermitError("INVALID_TASK", "Task must be a non-empty bounded string.");
      }
      if (typeof planner !== "function") throw new HermitError("INVALID_PLANNER", "A planner function is required.");
      if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) {
        throw new HermitError("INVALID_TIMEOUT", "timeoutMs must be between 1 and 30000.");
      }
      record("task-created");
      record("planning-started");
      const plannerResult = await raceWithSignal(() => planner({ task, signal: executionSignal }), executionSignal);
      const proposal = snapshotProposal(plannerResult);
      if (typeof proposal.capabilityId !== "string" || !/^[a-z][a-z0-9-]{1,63}$/.test(proposal.capabilityId)) {
        throw new HermitError("INVALID_PROPOSAL", "Planner must return a valid capabilityId.");
      }
      record("proposal-received", { capabilityId: proposal.capabilityId });
      const capability = this.registry.resolve(proposal.capabilityId);
      if (!capability) throw new HermitError("UNKNOWN_CAPABILITY", "Proposed capability is not registered.", { capabilityId: proposal.capabilityId });
      invokedCapability = capability;
      const safeArguments = snapshotArguments(proposal.arguments, capability.inputSchema);
      const serializedArguments = JSON.stringify(safeArguments);
      if (byteLength(serializedArguments) > DEFAULT_MAX_ARGUMENT_BYTES) {
        throw new HermitError("INVALID_ARGUMENTS", "Capability arguments must not exceed 16384 serialized bytes.");
      }
      record("arguments-validated", { capabilityId: capability.id, version: capability.version });

      const decision = await raceWithSignal(
        () => this.policy({ task, capability: { id: capability.id, version: capability.version, risk: capability.risk }, arguments: structuredClone(safeArguments) }),
        executionSignal
      );
      if (!["allow", "deny", "approval-required"].includes(decision)) {
        throw new HermitError("INVALID_POLICY_DECISION", "Host policy returned an unsupported decision.");
      }
      record("policy-evaluated", { capabilityId: capability.id, decision });
      if (decision === "deny") throw new HermitError("POLICY_DENIED", "Host policy denied this capability.");
      if ((decision === "approval-required" || capability.approvalRequired) && approvalGranted !== true) {
        throw new HermitError("APPROVAL_REQUIRED", "Host approval is required before this capability can execute.");
      }

      if (beforeInvoke !== undefined) {
        if (typeof beforeInvoke !== "function") throw new HermitError("INVALID_CHECKPOINT_HOOK", "beforeInvoke must be a function.");
        await raceWithSignal(() => beforeInvoke({ capabilityId: capability.id, version: capability.version, arguments: structuredClone(safeArguments) }), executionSignal);
      }
      record("execution-started", { capabilityId: capability.id, version: capability.version });
      const result = await raceWithSignal(
        () => {
          capabilityInvocationStarted = true;
          return capability.invoke(structuredClone(safeArguments), { signal: executionSignal });
        },
        executionSignal
      );
      const safeResult = snapshotJsonOutput(result);
      const serialized = JSON.stringify(safeResult);
      if (byteLength(serialized) > capability.maxOutputBytes) {
        throw new HermitError("OUTPUT_TOO_LARGE", "Capability output exceeded its registered size limit.");
      }
      record("execution-completed", { capabilityId: capability.id, version: capability.version });
      return Object.freeze({
        status: "completed",
        result: JSON.parse(serialized),
        trace: Object.freeze(trace),
      });
    } catch (error) {
      const normalized = error instanceof HermitError
        ? error
        : executionSignal.aborted && executionSignal.reason instanceof HermitError
          ? executionSignal.reason
          : new HermitError("ADAPTER_FAILED", "Capability or planner execution failed.");
      const adapterMayStillBeRunning = capabilityInvocationStarted &&
        (normalized.code === "CANCELLED" || normalized.code === "TIMEOUT");
      if (adapterMayStillBeRunning) {
        record("execution-interrupted", {
          capabilityId: invokedCapability?.id,
          version: invokedCapability?.version,
          adapterMayStillBeRunning: true
        });
      }
      record("task-failed", { code: normalized.code });
      return Object.freeze({
        status: normalized.code === "CANCELLED" ? "cancelled" : "failed",
        error: Object.freeze({
          code: normalized.code,
          message: normalized.message,
          ...(adapterMayStillBeRunning ? { adapterMayStillBeRunning: true } : {})
        }),
        trace: Object.freeze(trace),
      });
    } finally {
      clearTimeout(timeout);
      if (signal) signal.removeEventListener("abort", onCallerAbort);
    }
  }

  /**
   * Replans after every verified action. The planner proposes one capability
   * at a time; policy is re-evaluated by execute() before every invocation.
   * Observation and verification remain host/environment responsibilities.
   */
  async executeLoop({
    task, planner, observe, verify, signal, timeoutMs = 10_000,
    maxSteps = 16, approvalGranted = false, checkpointRepository, taskId,
    resume = false, reconcile, onEvent
  } = {}) {
    const trace = [];
    let outcomes = [];
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(
      new HermitError("TIMEOUT", "Task exceeded its total execution time limit.")
    ), timeoutMs);
    const onAbort = () => controller.abort(new HermitError("CANCELLED", "Task cancelled."));
    if (signal) {
      if (signal.aborted) onAbort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }
    const executionSignal = controller.signal;
    const record = (event, details = {}) => {
      const entry = Object.freeze({ event, at: new Date().toISOString(), ...details });
      trace.push(entry);
      try { onEvent?.(entry); } catch { /* observers cannot alter execution authority or outcome */ }
    };
    let checkpointRevision = 0;
    let checkpointPhase = null;
    let checkpointTaskId = null;
    let checkpointObservation;
    const fail = async (error) => {
      const normalized = error instanceof HermitError ? error :
        executionSignal.aborted && executionSignal.reason instanceof HermitError
          ? executionSignal.reason
          : new HermitError("ADAPTER_FAILED", "Observation, planning or verification failed.");
      if (checkpointRepository && checkpointPhase === "ready" && normalized.code !== "STEP_LIMIT_REACHED") {
        try {
          checkpointRevision += 1;
          const phase = normalized.code === "CANCELLED" ? "cancelled" : "failed";
          await checkpointRepository.save({
            taskId: checkpointTaskId, task, revision: checkpointRevision, phase,
            nextStep: outcomes.length, observation: checkpointObservation, outcomes, pendingAction: null
          }, { expectedRevision: checkpointRevision - 1 });
          checkpointPhase = phase;
          record("checkpoint-saved", { revision: checkpointRevision, phase });
        } catch (checkpointError) {
          record("checkpoint-save-failed", { code: checkpointError.code ?? "CHECKPOINT_FAILED" });
        }
      }
      record("task-failed", { code: normalized.code });
      return Object.freeze({
        status: normalized.code === "CANCELLED" ? "cancelled" : "failed",
        error: Object.freeze({ code: normalized.code, message: normalized.message }),
        outcomes: Object.freeze(outcomes), trace: Object.freeze(trace)
      });
    };

    try {
      if (typeof task !== "string" || task.length === 0 || task.length > this.maxTaskLength)
        throw new HermitError("INVALID_TASK", "Task must be a non-empty bounded string.");
      if (typeof planner !== "function" || typeof observe !== "function" || typeof verify !== "function")
        throw new HermitError("INVALID_LOOP_ADAPTER", "Planner, observe and verify adapters are required.");
      if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000)
        throw new HermitError("INVALID_TIMEOUT", "timeoutMs must be between 1 and 30000.");
      if (!Number.isInteger(maxSteps) || maxSteps < 1 || maxSteps > 64)
        throw new HermitError("INVALID_STEP_LIMIT", "maxSteps must be between 1 and 64.");

      if ((checkpointRepository === undefined) !== (taskId === undefined))
        throw new HermitError("INVALID_CHECKPOINT_CONFIG", "checkpointRepository and taskId must be supplied together.");
      if (checkpointRepository !== undefined && (!checkpointRepository || typeof checkpointRepository.load !== "function" || typeof checkpointRepository.save !== "function"))
        throw new HermitError("INVALID_CHECKPOINT_CONFIG", "A checkpoint repository with load and save is required.");

      if (typeof resume !== "boolean") throw new HermitError("INVALID_RESUME_OPTION", "resume must be a boolean.");
      if (reconcile !== undefined && typeof reconcile !== "function")
        throw new HermitError("INVALID_RECONCILIATION", "reconcile must be a host function.");
      record("task-created", { mode: "replan-after-verification", maxSteps, resume });

      let observation;
      let firstStep = 0;
      if (checkpointRepository) {
        checkpointTaskId = taskId;
        const existing = await checkpointRepository.load(taskId);
        if (existing) {
          if (!resume) throw new HermitError("CHECKPOINT_EXISTS", "Task checkpoint already exists; pass resume:true to continue it.");
          const saved = existing.checkpoint;
          if (saved.task !== task) throw new HermitError("CHECKPOINT_TASK_MISMATCH", "Stored checkpoint task does not match the requested task.");
          if (existing.recovery === "terminal") throw new HermitError("CHECKPOINT_TERMINAL", "A terminal checkpoint cannot be resumed.");
          let recovered = existing;
          if (existing.recovery === "reconcile-required") {
            if (typeof reconcile !== "function")
              throw new HermitError("RECONCILIATION_REQUIRED", "An interrupted action requires a host reconciliation function before resumption.");
            try {
              if (typeof checkpointRepository.reconcile !== "function")
                throw new HermitError("INVALID_CHECKPOINT_CONFIG", "Repository does not support host-mediated reconciliation.");
              recovered = await checkpointRepository.reconcile(taskId, reconcile);
            } catch (error) {
              if (error instanceof HermitError) throw error;
              throw new HermitError(error?.code ?? "RECONCILIATION_FAILED", "Host-mediated checkpoint reconciliation failed.");
            }
            record("checkpoint-reconciled", { revision: recovered.checkpoint.revision, nextStep: recovered.checkpoint.nextStep });
          }
          const checkpoint = recovered.checkpoint;
          if (checkpoint.phase !== "ready")
            throw new HermitError("CHECKPOINT_NOT_READY", "Checkpoint is not in a resumable ready phase.");
          checkpointRevision = checkpoint.revision;
          checkpointPhase = "ready";
          firstStep = checkpoint.nextStep;
          outcomes = checkpoint.outcomes.map(outcome => Object.freeze(outcome));
          observation = snapshotJsonOutput(checkpoint.observation);
          checkpointObservation = observation;
          record("checkpoint-restored", { revision: checkpointRevision, nextStep: firstStep, outcomes: outcomes.length });
        } else {
          if (resume) throw new HermitError("CHECKPOINT_NOT_FOUND", "Cannot resume because no task checkpoint exists.");
          observation = snapshotJsonOutput(await raceWithSignal(
            () => observe({ task, signal: executionSignal }), executionSignal
          ));
          record("observation-received", { step: 0 });
          checkpointObservation = observation;
          await checkpointRepository.save({ taskId, task, revision: 1, phase: "ready", nextStep: 0, observation, outcomes, pendingAction: null }, { expectedRevision: 0 });
          checkpointRevision = 1;
          checkpointPhase = "ready";
          record("checkpoint-saved", { revision: checkpointRevision, phase: "ready" });
        }
      } else {
        if (resume || reconcile !== undefined)
          throw new HermitError("INVALID_CHECKPOINT_CONFIG", "resume and reconcile require checkpointRepository and taskId.");
        observation = snapshotJsonOutput(await raceWithSignal(
          () => observe({ task, signal: executionSignal }), executionSignal
        ));
        record("observation-received", { step: 0 });
      }
      if (firstStep > maxSteps)
        throw new HermitError("STEP_LIMIT_REACHED", "Checkpoint cursor exceeds the configured total action-count limit.");

      for (let step = firstStep; step <= maxSteps; step += 1) {
        if (executionSignal.aborted) throw executionSignal.reason;
        const proposal = await raceWithSignal(
          () => planner({
            task, observation: structuredClone(observation),
            outcomes: structuredClone(outcomes), step, signal: executionSignal
          }), executionSignal
        );

        const safeDecision = snapshotJsonOutput(proposal);
        if (!safeDecision || typeof safeDecision !== "object" || Array.isArray(safeDecision)) {
          throw new HermitError("INVALID_PROPOSAL", "Loop planner must return a proposal object.");
        }
        if (safeDecision.done === true) {
          const result = snapshotJsonOutput(safeDecision.result ?? { completed: true });
          if (checkpointRepository) {
            checkpointRevision += 1;
            await checkpointRepository.save({ taskId, task, revision: checkpointRevision, phase: "completed", nextStep: outcomes.length, observation, outcomes, pendingAction: null }, { expectedRevision: checkpointRevision - 1 });
            record("checkpoint-saved", { revision: checkpointRevision, phase: "completed" });
          }
          record("task-verified-complete", { steps: outcomes.length });
          return Object.freeze({
            status: "completed", result, outcomes: Object.freeze(outcomes),
            trace: Object.freeze(trace)
          });
        }

        if (step >= maxSteps)
          throw new HermitError("STEP_LIMIT_REACHED", "Task did not complete within its bounded action count.");

        const safeProposal = snapshotProposal(safeDecision);
        const remaining = timeoutMs - (Date.now() - startedAt);
        if (remaining <= 0) throw new HermitError("TIMEOUT", "Task exceeded its total execution time limit.");
        record("step-proposed", { step: step + 1, capabilityId: safeProposal.capabilityId });

        const action = await this.execute({
          task, planner: async () => safeProposal, signal: executionSignal,
          timeoutMs: Math.min(remaining, 30_000), approvalGranted, onEvent,
          beforeInvoke: checkpointRepository ? async ({ capabilityId, arguments: actionArguments }) => {
            checkpointRevision += 1;
            await checkpointRepository.save({
              taskId, task, revision: checkpointRevision, phase: "execution-started",
              nextStep: step, observation, outcomes,
              pendingAction: { capabilityId, arguments: actionArguments, idempotencyKey: `${taskId}:${step}` }
            }, { expectedRevision: checkpointRevision - 1 });
            checkpointPhase = "execution-started";
            record("checkpoint-saved", { revision: checkpointRevision, phase: "execution-started", step: step + 1 });
          } : undefined
        });
        for (const event of action.trace) trace.push(Object.freeze({
          ...event, step: step + 1
        }));
        if (action.status !== "completed") {
          const error = new HermitError(action.error.code, action.error.message);
          return await fail(error);
        }

        const verificationResult = await raceWithSignal(
          () => verify({
            task, step: step + 1, proposal: safeProposal,
            observation: structuredClone(observation),
            result: structuredClone(action.result), signal: executionSignal
          }), executionSignal
        );
        const verification = snapshotJsonOutput(verificationResult);
        if (!verification || typeof verification !== "object" ||
            verification.verified !== true || !Object.hasOwn(verification, "observation")) {
          throw new HermitError("RESULT_NOT_VERIFIED", "Environment did not verify the action result.");
        }
        observation = snapshotJsonOutput(verification.observation);
        checkpointObservation = observation;
        outcomes.push(Object.freeze({
          step: step + 1, capabilityId: safeProposal.capabilityId,
          result: action.result, verified: true
        }));
        record("step-verified", { step: step + 1, capabilityId: safeProposal.capabilityId });
        if (checkpointRepository) {
          checkpointRevision += 1;
          await checkpointRepository.save({
            taskId, task, revision: checkpointRevision, phase: "ready",
            nextStep: step + 1, observation, outcomes, pendingAction: null
          }, { expectedRevision: checkpointRevision - 1 });
          checkpointPhase = "ready";
          record("checkpoint-saved", { revision: checkpointRevision, phase: "ready", step: step + 1 });
        }
      }

      throw new HermitError("STEP_LIMIT_REACHED", "Task did not complete within its bounded action count.");
    } catch (error) {
      return await fail(error);
    } finally {
      clearTimeout(timeout);
      if (signal) signal.removeEventListener("abort", onAbort);
    }
  }

}
