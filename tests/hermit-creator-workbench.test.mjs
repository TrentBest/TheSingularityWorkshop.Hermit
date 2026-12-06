import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const page = await readFile(new URL("../creator-workbench.html", import.meta.url), "utf8");
const script = await readFile(new URL("../assets/hermit-creator-workbench.js", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
const docs = await readFile(new URL("../docs/CREATOR_WORKFLOW.md", import.meta.url), "utf8");

test("creator workbench exposes draft shaping, source provenance, revision history, and JSON export", () => {
  for (const id of ["title", "description", "format", "audience", "body", "source-url", "capture", "revision-list", "export"]) {
    assert.match(page, new RegExp('id="' + id + '"'));
  }
  assert.match(page, /hermit-creator-workbench\.js/);
  assert.match(script, /createHermitCreatorDraft/);
  assert.match(script, /createHermitCreatorRevision/);
  assert.match(script, /createHermitCreatorJournal/);
  assert.match(script, /URL\.createObjectURL/);
  assert.match(script, /state\.revisions\.push/);
});

test("creator workbench states volatile storage and host-owned review/publishing boundaries", () => {
  assert.match(page, /Revisions exist only in memory/);
  assert.match(page, /No reviewer authentication/);
  assert.match(page, /not publication/);
  assert.match(script, /not stored on a server/);
  assert.match(script, /Creator review pending/);
  assert.match(docs, /browser-session Creator Workbench/);
});

test("Pages artifact includes the creator workbench and its implementation", () => {
  assert.match(workflow, /cp creator-workbench\.html _site\/creator-workbench\.html/);
  assert.match(workflow, /test -s _site\/creator-workbench\.html/);
  assert.match(workflow, /test -s _site\/assets\/hermit-creator-workbench\.js/);
});
