import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("Hermit experience links to the browser-hosted Gestures lab", () => {
  const page = read("experience.html");
  assert.match(page, /href="\.\/embodied-reach\/">Open the live Gestures reach lab/);
});

test("Pages publishes the browser app from the same pinned domain sources as conformance", () => {
  const pages = read(".github/workflows/pages.yml");
  const conformance = read(".github/workflows/embodied-reach.yml");
  const project = read("integration/embodied-reach/browser/Hermit.EmbodiedReach.Browser.csproj");

  for (const sha of ["8ee61dc6bf07cc5dca072d6e7b91601ae9e807e8", "5b8c9163c8f33e3d5c26940942d96cb9316b9e2c"]) {
    assert.ok(pages.includes(sha), "Pages must use the exact pinned source snapshots.");
    assert.ok(conformance.includes(sha), "Conformance must use the same source snapshots.");
  }

  assert.match(pages, /dotnet publish integration\/embodied-reach\/browser\/Hermit\.EmbodiedReach\.Browser\.csproj/);
  assert.match(pages, /_site\/embodied-reach/);
  assert.match(conformance, /dotnet build integration\/embodied-reach\/browser\/Hermit\.EmbodiedReach\.Browser\.csproj/);
  assert.match(project, /Microsoft\.AspNetCore\.Components\.WebAssembly/);
  assert.match(project, /\.\.\/ReachAdapter\.cs/);
});

test("browser lab labels its evidence as kinematic and does not claim Physics integration", () => {
  const page = read("integration/embodied-reach/browser/Root.razor");
  const docs = read("docs/EMBODIED_BROWSER_HOST.md");
  assert.match(page, /Kinematic evidence/);
  assert.match(page, /Physics is not invoked here/);
  assert.match(docs, /does not yet receive messages from the existing JavaScript Hermit shell/);
});
