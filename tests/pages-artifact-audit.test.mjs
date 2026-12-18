import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { verifyPagesArtifact } from "../scripts/verify-pages-artifact.mjs";

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "hermit-pages-audit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "assets"), { recursive: true });
  await mkdir(path.join(root, "src"), { recursive: true });
  await writeFile(path.join(root, "index.html"), '<a href="./first-person.html#arrival">Enter</a>');
  await writeFile(path.join(root, "first-person.html"), [
    '<main id="arrival"></main>',
    '<script type="module" src="./assets/host.js"></script>',
    '<link rel="stylesheet" href="./assets/site.css">',
    '<script type="module">import "./src/runtime.js";</script>'
  ].join("\\n"));
  await writeFile(path.join(root, "assets/site.css"), 'main { background-image: url("./room.svg"); }');
  await writeFile(path.join(root, "assets/room.svg"), '<svg></svg>');
  await writeFile(path.join(root, "assets/host.js"), 'import { start } from "../src/runtime.js"; start();');
  await writeFile(path.join(root, "src/runtime.js"), 'export const start = () => {};');
  return root;
}

test("Pages artifact audit resolves HTML, CSS, and module references", async t => {
  const root = await fixture(t);
  const result = await verifyPagesArtifact(root);
  assert.equal(result.htmlFiles, 2);
  assert.ok(result.localReferences >= 6);
});

test("Pages artifact audit resolves GitHub project-site root references", async t => {
  const root = await fixture(t);
  await mkdir(path.join(root, "embodied-reach"), { recursive: true });
  await writeFile(path.join(root, "embodied-reach", "index.html"), "<main></main>");
  await writeFile(path.join(root, "first-person.html"), '<a href="/Hermit/embodied-reach/">Reach lab</a>');
  const result = await verifyPagesArtifact(root, { basePath: "/Hermit/" });
  assert.equal(result.basePath, "/Hermit/");
});

test("Pages artifact audit rejects a missing local asset", async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, "first-person.html"), '<main id="arrival"></main><img src="./assets/missing.png">');
  await assert.rejects(verifyPagesArtifact(root), /Missing local reference: "\\.\/assets\/missing\\.png"/);
});

test("Pages artifact audit rejects references that escape the artifact root", async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, "first-person.html"), '<main id="arrival"></main><script src="../../outside.js"></script>');
  await assert.rejects(verifyPagesArtifact(root), /Reference escapes Pages artifact/);
});

test("Pages artifact audit rejects broken in-page anchors", async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, "index.html"), '<a href="#missing">Enter</a>');
  await assert.rejects(verifyPagesArtifact(root), /Missing in-page anchor "#missing"/);
});
