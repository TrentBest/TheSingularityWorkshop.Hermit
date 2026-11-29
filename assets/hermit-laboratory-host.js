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
});
