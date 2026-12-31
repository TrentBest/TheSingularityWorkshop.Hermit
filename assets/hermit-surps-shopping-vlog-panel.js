import { loadHermitStoryBuilderSceneManifest } from "../src/hermit-storybuilder-scene.js";

const SOURCE_COMMIT = "ad2fe58f0c7007273a881456457c581e6fa6c2ae";
const manifestUrl = new URL("./surps-shop-to-table-hermit.v1.json", import.meta.url);
const root = document.querySelector("#surps-storybuilder-scene");
const status = root?.querySelector("[data-scene-status]");
const list = root?.querySelector("[data-scene-beats]");

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

async function render() {
  try {
    const response = await fetch(manifestUrl, { cache: "no-store" });
    if (!response.ok) throw new Error("StoryBuilder SURPS manifest request failed (" + response.status + ").");
    const exactJson = await response.text();
    const { manifest, reference } = await loadHermitStoryBuilderSceneManifest(exactJson, SOURCE_COMMIT);
    const heading = element("h3", "", manifest.title);
    const metadata = element("p", "hint", "StoryBuilder v1 · revision " + reference.sceneRevisionNumber +
      " · " + reference.manifestDigest + " · source " + reference.sourceCommit);
    const gate = element("aside", "review", "Receipt gate: beat 9 is the transition gate for beat 10, the proposed post-checkout vlog branch. It requires authoritative host evidence for a committed simulated receipt bound to the exact presented basket. No receipt means no purchase claim and no post-checkout vlog. This panel does not perform checkout.");
    const beats = document.createDocumentFragment();
    for (const beat of manifest.beats) {
      const item = element("article", "scene-beat");
      item.append(element("h4", "", String(beat.sequence).padStart(2, "0") + " / " + beat.actorLabel + " · " + beat.kind));
      item.append(element("p", "", beat.action));
      if (beat.dialogue) item.append(element("blockquote", "", beat.dialogue));
      const caption = beat.textAlternatives.find(value => value.kind === "caption");
      if (caption) item.append(element("p", "scene-caption", "Caption: " + caption.text));
      const access = beat.textAlternatives.find(value => value.kind === "accessibilityDescription");
      if (access) item.append(element("p", "hint", "Accessibility: " + access.text));
      if (beat.sequence === 7) item.append(element("p", "scene-status", "Capability boundary: Digiten handoff is conditional; current inspected shop evidence does not establish a basket or checkout path."));
      if (beat.sequence === 9) item.append(element("p", "scene-status", "Evidence gate: exact committed simulated receipt + exact basket binding required."));
      if (beat.sequence === 10) item.append(element("p", "scene-status", "Private draft proposal only · creator review required · never auto-publish."));
      item.append(element("p", "scene-status", "Authored proposal · " + beat.status));
      beats.append(item);
    }
    list.replaceChildren(heading, metadata, gate, beats);
    status.textContent = "Loaded and SHA-256 verified from the exact StoryBuilder manifest bytes. Read-only proposal; no catalogue, dice, basket, checkout, receipt, or recording outcome is asserted.";
    status.dataset.state = "ok";
  } catch (error) {
    status.textContent = "StoryBuilder SURPS scene unavailable: " + error.message;
    status.dataset.state = "error";
  }
}
render();
