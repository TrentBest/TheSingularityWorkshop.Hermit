import { createCapabilityDispatcher } from "./capability-dispatcher.js";
import { CapabilityRegistry, HermitError, HermitRuntime } from "./hermit-runtime.js";
import { createWorldStateSnapshot } from "./world-state.js";
import { PLAYGROUND_CAPABILITY_CATALOG } from "./playground-capabilities.js";

const DEFAULT_OBJECTS = [
  { id: "compass", name: "Brass compass", description: "A navigation instrument with a hinged lid and a freely moving needle.", location: "workshop" },
  { id: "glass", name: "Glass vessel", description: "A clear, empty glass vessel. Fragile objects are never moved without explicit host approval.", location: "workshop" },
  { id: "crate", name: "Parts crate", description: "A small wooden crate containing assorted workshop components.", location: "workshop" }
];

function dispatcherFailure(result) {
  const code = result.status === "approval-required" || result.status === "approval-denied"
    ? "APPROVAL_REQUIRED"
    : result.status === "denied"
      ? "POLICY_DENIED"
      : result.status === "invalid-input"
        ? "INVALID_ARGUMENTS"
        : result.status === "unsupported"
          ? "UNKNOWN_CAPABILITY"
          : result.status === "unavailable"
            ? "CAPABILITY_UNAVAILABLE"
            : "ADAPTER_FAILED";
  return new HermitError(code, "The host capability dispatcher did not authorize a completed action.", {
    capabilityId: result.capabilityId,
    dispatcherStatus: result.status
  });
}

export function createHermitPlayground({ objects = DEFAULT_OBJECTS, policy } = {}) {
  const initialSnapshot = createWorldStateSnapshot({ environmentId: "hermit-workshop", revision: 0, objects });
  const world = new Map(initialSnapshot.objects.map(item => [item.id, { ...item }]));
  let worldRevision = initialSnapshot.revision;
  let nextCustomObject = 1;

  const hostPolicy = policy ?? (async ({ capability }) =>
    capability.id === "inspect-object" ? "allow" : "approval-required");

  const observe = async () => createWorldStateSnapshot({
    environmentId: "hermit-workshop",
    revision: worldRevision,
    objects: [...world.values()].map(item => ({ ...item }))
  });

  async function run({ objectId, capabilityId, arguments: args, approvalGranted = false, onEvent }) {
    const capability = PLAYGROUND_CAPABILITY_CATALOG.capabilities.find(item =>
      item.shell === "browser" && item.id === capabilityId);
    if (!capability) throw new Error("Unknown playground capability.");

    const task = capabilityId === "inspect-object"
      ? `Inspect ${objectId} in the workshop.`
      : `Move ${objectId} to the workbench.`;

    // The dispatcher is created per task so approval is bound to this invocation,
    // never shared mutable state across concurrent browser actions.
    const dispatcher = createCapabilityDispatcher({
      catalog: PLAYGROUND_CAPABILITY_CATALOG,
      shell: "browser",
      handlers: {
        "inspect-object": async ({ input }) => {
          const item = world.get(input.objectId);
          if (!item) throw new Error("That object is not present in the environment.");
          return {
            objectId: input.objectId,
            name: item.name,
            description: item.description,
            location: item.location,
            shape: item.shape,
            dimensions: item.dimensions,
            position: item.position,
            rotation: item.rotation,
            material: item.material,
            affordances: item.affordances
          };
        },
        "move-object": async ({ input }) => {
          const item = world.get(input.objectId);
          if (!item) throw new Error("That object is not present in the environment.");
          if (input.target !== "workbench") throw new Error("The requested destination is not available.");
          item.location = input.target;
          worldRevision += 1;
          return { objectId: input.objectId, name: item.name, location: item.location, revision: worldRevision };
        }
      },
      authorize: async ({ capability: requested, input }) => {
        const decision = await hostPolicy({
          task,
          capability: { id: requested.id, version: requested.version, risk: requested.risk },
          arguments: input
        });
        if (decision === "allow") return { allowed: true };
        if (decision === "approval-required") return { allowed: true, approvalRequired: true };
        if (decision === "deny") return { allowed: false, reason: "host-policy-denied" };
        return { allowed: false, reason: "invalid-host-policy-decision" };
      },
      requestApproval: async () => approvalGranted === true
    });

    const registry = new CapabilityRegistry();
    registry.register({
      id: capability.id,
      version: "1.0.0",
      risk: capability.risk,
      approvalRequired: capability.approvalRequired,
      inputSchema: capability.inputSchema,
      invoke: async input => {
        const result = await dispatcher.invoke(capabilityId, input);
        if (result.status !== "completed") throw dispatcherFailure(result);
        return result.result;
      }
    });
    const runtime = new HermitRuntime({
      registry,
      // This first check is a planning-time gate. The dispatcher repeats the
      // authorization check immediately before trusted host code executes.
      policy: async ({ capability: requested, arguments: input }) =>
        hostPolicy({ task, capability: requested, arguments: input })
    });

    return runtime.executeLoop({
      task,
      observe,
      planner: async ({ outcomes }) => outcomes.length > 0
        ? { done: true, result: { completed: true, action: capabilityId } }
        : { capabilityId, arguments: args },
      verify: async ({ result }) => {
        const current = world.get(result.objectId);
        const verified = Boolean(current) &&
          (capabilityId === "inspect-object"
            ? result.location === current.location
            : result.location === current.location && current.location === args.target);
        return { verified, observation: await observe() };
      },
      maxSteps: 2,
      approvalGranted,
      onEvent
    });
  }

  return Object.freeze({
    capabilities: () => PLAYGROUND_CAPABILITY_CATALOG.capabilities.map(({ id, version = "1.0.0", risk, approvalRequired }) =>
      Object.freeze({ id, version, risk, approvalRequired })),
    addObject: async ({ name, description, shape = "box", dimensions, position, rotation, material = "wood", affordances = ["inspect", "move"] }) => {
      const id = "player-object-" + nextCustomObject;
      const candidate = {
        id, name, description, location: "workshop", shape,
        dimensions: dimensions ?? { x: 1, y: 1, z: 1 },
        position: position ?? { x: 0, y: 0, z: 0 },
        rotation: rotation ?? { x: 0, y: 0, z: 0 },
        material, affordances
      };
      const nextSnapshot = createWorldStateSnapshot({
        environmentId: "hermit-workshop",
        revision: worldRevision + 1,
        objects: [...world.values()].map(item => ({ ...item })).concat(candidate)
      });
      nextCustomObject += 1;
      world.set(id, { ...nextSnapshot.objects.at(-1) });
      worldRevision = nextSnapshot.revision;
      return nextSnapshot;
    },
    capabilityCatalog: () => PLAYGROUND_CAPABILITY_CATALOG,
    snapshot: observe,
    inspect: (objectId, { onEvent } = {}) => run({
      objectId, capabilityId: "inspect-object", arguments: { objectId }, onEvent
    }),
    moveToWorkbench: (objectId, { approvalGranted = false, onEvent } = {}) => run({
      objectId,
      capabilityId: "move-object",
      arguments: { objectId, target: "workbench" },
      approvalGranted,
      onEvent
    })
  });
}
