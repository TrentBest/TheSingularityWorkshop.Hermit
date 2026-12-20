import test from "node:test";
import assert from "node:assert/strict";
import { discoverCapabilities } from "../src/capability-catalog.js";
import { createCapabilityDispatcher } from "../src/capability-dispatcher.js";

const shells = ["anyapp", "webapp", "myvr", "serverapp", "consoleapp"];

function entry(id, shell, title) {
  return {
    id,
    shell,
    title,
    description: title + " through the active host.",
    risk: "read-only",
    approvalRequired: false,
    examples: [title],
    inputSchema: {
      type: "object",
      properties: { requestId: { type: "string", maxLength: 48 } },
      required: ["requestId"],
      additionalProperties: false
    }
  };
}

function sharedCatalog() {
  return {
    version: 1,
    capabilities: shells.flatMap(shell => [
      entry("experience.inspect", shell, "Inspect the active Experience"),
      entry(shell + ".local-status", shell, "Inspect local host status")
    ])
  };
}

test("all five shells share capability semantics without sharing host-local availability", () => {
  const catalog = sharedCatalog();
  for (const shell of shells) {
    const discovered = discoverCapabilities(catalog, shell);
    assert.deepEqual(discovered.map(item => item.id), [
      "experience.inspect",
      shell + ".local-status"
    ]);
    assert.ok(discovered.every(item => item.shell === shell));
    for (const other of shells.filter(value => value !== shell)) {
      assert.equal(discoverCapabilities(catalog, other).some(item => item.id === shell + ".local-status"), false);
    }
  }
});

test("the same capability identity dispatches through independent host policy and handlers", async () => {
  const catalog = sharedCatalog();
  const invocations = [];
  const dispatchers = Object.fromEntries(shells.map(shell => [shell, createCapabilityDispatcher({
    catalog,
    shell,
    handlers: {
      "experience.inspect": async ({ input }) => {
        invocations.push({ shell, requestId: input.requestId });
        return { shell, requestId: input.requestId };
      },
      [shell + ".local-status"]: async () => ({ host: shell })
    },
    authorize: async ({ capability }) => ({ allowed: capability.shell === shell })
  })]));

  for (const shell of shells) {
    const result = await dispatchers[shell].invoke("experience.inspect", { requestId: "shared-contract" });
    assert.equal(result.status, "completed");
    assert.deepEqual(result.result, { shell, requestId: "shared-contract" });
    const local = await dispatchers[shell].invoke(shell + ".local-status", { requestId: "local" });
    assert.equal(local.status, "completed");
    assert.deepEqual(local.result, { host: shell });
  }

  assert.deepEqual(invocations, shells.map(shell => ({ shell, requestId: "shared-contract" })));
  assert.equal((await dispatchers.anyapp.invoke("webapp.local-status", { requestId: "cross-host" })).status, "unsupported");
});

test("a host policy denial remains local and cannot be overridden by another shell", async () => {
  const catalog = sharedCatalog();
  const server = createCapabilityDispatcher({
    catalog,
    shell: "serverapp",
    handlers: { "experience.inspect": async () => ({ leaked: false }) },
    authorize: async () => ({ allowed: false, reason: "server-role-not-admitted" })
  });
  const browser = createCapabilityDispatcher({
    catalog,
    shell: "webapp",
    handlers: { "experience.inspect": async () => ({ shell: "webapp" }) },
    authorize: async () => ({ allowed: true })
  });

  assert.equal((await server.invoke("experience.inspect", { requestId: "same" })).status, "denied");
  assert.deepEqual((await browser.invoke("experience.inspect", { requestId: "same" })).result, { shell: "webapp" });
});
