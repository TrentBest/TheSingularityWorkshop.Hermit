import { createHermitPortableBotPackage, verifyHermitPortableBotPackage } from "../src/portable-bot-package.js";

const byId = id => document.getElementById(id);
const status = byId("portable-build-status");
const output = byId("portable-build-output");
const digest = byId("portable-build-digest");
const button = byId("assemble-portable-build");
let packageSequence = 0;

function showStatus(message, state = "ready") {
  status.textContent = message;
  status.dataset.state = state;
}

function fixturePayload() {
  const posture = byId("portable-build-posture").value;
  const priority = Number(byId("portable-build-priority").value);
  const intent = {
    schema: "hermit.portable-bot-intent",
    version: "0.1.0",
    intentId: "urn:hermit:pages:measured-opening",
    goals: [{
      id: "economy-opening",
      capability: "bot.strategy.economy-posture",
      capabilityVersion: "1.0",
      parameters: { posture },
      priority
    }]
  };
  return {
    packageId: "urn:hermit:pages:measured-opening:" + (globalThis.crypto.randomUUID?.() ?? `${Date.now()}-${++packageSequence}`),
    revision: 1,
    intent,
    target: {
      botId: "singularitybot-demo",
      botBuild: "fixture-only",
      adapterId: "hermit.pages.demo-adapter",
      adapterVersion: "0.1.0",
      manifestDigest: "sha-256:" + "a".repeat(64)
    },
    requirements: {
      capabilities: [{ id: "bot.strategy.economy-posture", version: "1.0" }],
      dependencies: [],
      assumptions: ["Illustrative target manifest; no live bot connection."]
    },
    provenance: {
      authorRef: "pages-visitor:local-demo",
      sourceRevision: "pages-fixture:portable-build-studio",
      parentRevision: null,
      createdAt: new Date().toISOString(),
      toolVersion: "hermit-pages-demo:0.1.0"
    }
  };
}

button.addEventListener("click", async () => {
  button.disabled = true;
  digest.textContent = "Computing canonical SHA-256…";
  output.textContent = "";
  try {
    const pkg = await createHermitPortableBotPackage(fixturePayload());
    const verified = await verifyHermitPortableBotPackage(pkg);
    digest.textContent = verified.digest;
    output.textContent = JSON.stringify(pkg, null, 2);
    showStatus("Package assembled and independently re-verified in this browser session. This is an illustrative fixture, not a target-compatible or authorized bot build.", "success");
  } catch (error) {
    digest.textContent = "No integrity result";
    showStatus(error?.message || "Package assembly failed closed.", "error");
  } finally {
    button.disabled = false;
  }
});

byId("portable-build-priority").addEventListener("input", event => {
  byId("portable-build-priority-value").textContent = event.currentTarget.value;
});

if (!globalThis.crypto?.subtle?.digest) {
  button.disabled = true;
  showStatus("This browser context does not expose Web Crypto. Package assembly is unavailable; no weaker fallback is used.", "error");
} else {
  showStatus("Choose a posture and assemble a local integrity-bound fixture.");
}
