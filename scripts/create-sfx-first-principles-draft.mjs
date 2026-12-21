import { readFile, writeFile } from "node:fs/promises";
import { createHermitSfxFirstPrinciplesLesson } from "../src/hermit-sfx-first-principles-lesson.js";

const [evidencePath, draftPath] = process.argv.slice(2);
if (!evidencePath || !draftPath) {
  throw new Error("Usage: node scripts/create-sfx-first-principles-draft.mjs <evidence.json> <draft.md>");
}
const evidence = JSON.parse(await readFile(evidencePath, "utf8"));
const result = createHermitSfxFirstPrinciplesLesson({
  evidence,
  draftId: "draft:sfx-first-principles-440hz"
});
await writeFile(draftPath, result.draft.body + "\n", "utf8");
process.stdout.write(JSON.stringify({
  draftId: result.draft.draftId,
  format: result.draft.format,
  publicationStatus: result.draft.publication.status,
  productionId: result.journal.productionId,
  sourceRevision: result.proof.sourceRevision,
  creatorNetworkSourceRevision: result.proof.creatorNetworkSourceRevision,
  artifactDigest: result.proof.artifactDigest,
  creatorProjectId: result.proof.projectId,
  creatorProjectRevision: result.proof.projectRevision
}, null, 2) + "\n");
