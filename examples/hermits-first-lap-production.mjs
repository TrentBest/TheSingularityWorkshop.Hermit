import { readFile, writeFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import { createHermitFirstLapCreatorPackage } from "../src/hermit-first-lap-production.js";

const [manifestPath, sourceCommit, outputPath, createdAt = new Date().toISOString()] = process.argv.slice(2);
if (!manifestPath || !sourceCommit || !outputPath) {
  throw new Error("Usage: node examples/hermits-first-lap-production.mjs <storybuilder-manifest.json> <storybuilder-source-commit> <output.json> [created-at]");
}
const manifestJson = await readFile(manifestPath, "utf8");
const result = await createHermitFirstLapCreatorPackage({
  manifestJson,
  sourceCommit,
  createdAt,
  cryptoProvider: webcrypto
});
await writeFile(outputPath, JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
process.stdout.write("Created private Hermit script/journal package: " + outputPath + "\n");
process.stdout.write("No Experience observation, visual media, encoded video, review, publication, or YouTube delivery was performed.\n");
