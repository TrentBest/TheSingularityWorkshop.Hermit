import { validateLaboratoryDiscovery } from "../src/hermit-laboratory-integration.js";

const STATUS = "hermit:laboratory-status";

/**
 * The trusted host may publish a detached discovery projection through this
 * explicit event. The static Pages shell does not fabricate a connected catalog.
 */
window.addEventListener("hermit:laboratory-discovery", event => {
  const snapshot = validateLaboratoryDiscovery(event.detail);
  const detail = snapshot
    ? Object.freeze({ accepted: true, snapshot })
    : Object.freeze({ accepted: false, reason: "invalid-laboratory-discovery" });
  window.dispatchEvent(new CustomEvent(STATUS, { detail }));
  const status = document.getElementById("laboratory-connection-status");
  if (status) {
    if (!snapshot) {
      status.textContent = "Laboratory discovery rejected. The host projection was malformed or stale.";
    } else if (snapshot.status === "connected") {
      status.textContent = "Connected discovery · " + snapshot.laboratories.length +
        " laboratories · " + snapshot.capabilities.length +
        " declared capabilities. Proposals still require host authorization.";
    } else if (snapshot.status === "illustrative") {
      status.textContent = "Illustrative Laboratory information only. No live capabilities or measurements are asserted.";
    } else {
      status.textContent = "Singularity Laboratories is currently unavailable from this host.";
    }
  }
});
