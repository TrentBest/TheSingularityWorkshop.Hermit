import { loadHermitStoryBuilderSceneManifest } from "../src/hermit-storybuilder-scene.js";

const SOURCE_COMMIT = "c402acfba02da15c678d93ed27205250d060ec9e";
const manifestUrl = new URL("../assets/singularitysfx-music-shop-hermit.v1.json", import.meta.url);
const root = document.querySelector("#storybuilder-scene");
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
    if (!response.ok) throw new Error("StoryBuilder manifest request failed (" + response.status + ").");
    const exactJson = await response.text();
    const { manifest, reference } = await loadHermitStoryBuilderSceneManifest(exactJson, SOURCE_COMMIT);
    const heading = element("h3", "", manifest.title);
    const metadata = element("p", "hint", "StoryBuilder v1 · revision " + reference.sceneRevisionNumber +
      " · " + reference.manifestDigest + " · source " + reference.sourceCommit);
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
      item.append(element("p", "scene-status", "Authored proposal · " + beat.status));
      beats.append(item);
    }
    list.replaceChildren(heading, metadata, beats);
    status.textContent = "Loaded and SHA-256 verified from the exact StoryBuilder manifest bytes. Read-only proposal; no host events or recording outcomes are asserted.";
    status.dataset.state = "ok";
  } catch (error) {
    status.textContent = "StoryBuilder scene unavailable: " + error.message;
    status.dataset.state = "error";
  }
}
render();
