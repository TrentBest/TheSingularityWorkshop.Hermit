import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const experience = readFileSync(new URL("../experience.html", import.meta.url), "utf8");
const host = readFileSync(new URL("../assets/hermit-laboratory-host.js", import.meta.url), "utf8");
const contract = readFileSync(new URL("../docs/SINGULARITY_LABORATORY_INTEGRATION.md", import.meta.url), "utf8");

test("Hermit experience exposes the Laboratory connection surface without claiming a live host", () => {
  assert.match(experience, /laboratory-connection-status/);
  assert.match(experience, /hermit-laboratory-host\.js/);
  assert.match(experience, /TheSingularityWorkshop\.SingularityLaboratories/);
  assert.match(experience, /No trusted Laboratory host is connected/);
});

test("Laboratory host adapter validates event data and reports status", () => {
  assert.match(host, /validateLaboratoryDiscovery/);
  assert.match(host, /hermit:laboratory-discovery/);
  assert.match(host, /hermit:laboratory-status/);
  assert.doesNotMatch(host, /postMessage\([^,]+,\s*["']\*["']/);
});

test("integration documentation preserves domain and authorization boundaries", () => {
  assert.match(contract, /Hermit.*does not own/);
  assert.match(contract, /trusted host/);
  assert.match(contract, /proposal-only/);
  assert.match(contract, /No campaign is created or executed/);
});
