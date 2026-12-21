const expectedStages = ["adsr-envelope","linear-gain","tremolo","low-pass","high-pass","band-pass","notch"];
const digestPattern = /^sha-256:[0-9a-f]{64}$/;
const sha256Pattern = /^[0-9a-f]{64}$/;
const sha1Pattern = /^[0-9a-f]{40}$/;

export function validateLessonEvidence(value) {
  const errors = [];
  if (!value || typeof value !== "object" || Array.isArray(value)) return ["Evidence must be a JSON object."];
  if (value.schema !== "singularitysfx.creator-project-proof/1") errors.push("Unsupported evidence schema.");
  if (!/^\d{4}-\d\d-\d\dT/.test(value.occurredAt ?? "") || Number.isNaN(Date.parse(value.occurredAt))) errors.push("Invalid evidence timestamp.");
  if (!sha256Pattern.test(value.sourceRevision ?? "")) errors.push("Invalid SingularitySFX source revision.");
  if (!sha1Pattern.test(value.creatorNetworkSourceRevision ?? "")) errors.push("Invalid CreatorNetwork source revision.");
  if (value.sampleRateHz !== 48000 || value.frequencyHz !== 440 || value.durationSeconds !== 0.125 || value.amplitude !== 0.35 || value.phaseRadians !== 0) errors.push("Unexpected source parameters.");
  if (!Array.isArray(value.stageIds) || value.stageIds.length !== expectedStages.length || value.stageIds.some((stage, index) => stage !== expectedStages[index])) errors.push("DSP stage sequence does not match the pinned lesson.");
  if (value.frameCount !== 6000 || value.contentType !== "audio/wav" || value.byteLength !== 12044) errors.push("WAV metadata does not match the mono PCM16 lesson.");
  if (value.artifactId !== "hermit-tone-440hz-pcm16" || value.projectId !== "hermit-audio-proof" || value.projectRevision !== 1 || value.operationId !== "sfx-render-and-encode-001" || value.replayStatus !== "Replayed") errors.push("Unexpected artifact, project, or replay identity.");
  if (!digestPattern.test(value.inputDigest ?? "") || !digestPattern.test(value.artifactDigest ?? "") || value.artifactDigest !== value.readBackDigest) errors.push("Artifact/read-back digest evidence is invalid or mismatched.");
  return errors;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = String(text);
  if (className) element.className = className;
  return element;
}
function datum(label, value) {
  const box = node("div", undefined, "datum");
  box.append(node("small", label), node("strong", value));
  return box;
}
let activeAudioUrl = null;
const fileInput = document.querySelector("#package-files");
const status = document.querySelector("#status");
fileInput?.addEventListener("change", async () => {
  const files = [...(fileInput.files ?? [])];
  const draft = files.find(file => file.name === "sfx-first-principles-draft.md");
  const evidenceFile = files.find(file => file.name === "sfx-creator-proof.json");
  const wav = files.find(file => file.name.toLowerCase().endsWith(".wav"));
  if (!draft || !evidenceFile) {
    status.textContent = "Select both sfx-first-principles-draft.md and sfx-creator-proof.json from the extracted artifact.";
    status.className = "bad";
    return;
  }
  try {
    const [markdown, evidenceText] = await Promise.all([draft.text(), evidenceFile.text()]);
    const evidence = JSON.parse(evidenceText);
    const errors = validateLessonEvidence(evidence);
    if (errors.length) throw new Error(errors.join(" "));
    const title = markdown.match(/^#\s+(.+)$/m)?.[1] ?? "Untitled production draft";
    const description = markdown.match(/^## Production objective\s*\n([\s\S]*?)(?=\n## |$)/)?.[1]?.trim() ?? "Evidence-linked creator draft.";
    document.querySelector("#lesson-title").textContent = title;
    document.querySelector("#lesson-description").textContent = description;
    document.querySelector("#lesson-body").textContent = markdown;
    document.querySelector("#lesson-panel").hidden = false;
    const grid = document.querySelector("#evidence-grid");
    grid.replaceChildren(
      datum("Source frequency", evidence.frequencyHz + " Hz"),
      datum("Sample rate", evidence.sampleRateHz + " Hz"),
      datum("Duration", evidence.durationSeconds + " seconds"),
      datum("Frames", evidence.frameCount),
      datum("Encoded size", evidence.byteLength + " bytes"),
      datum("Media type", evidence.contentType),
      datum("Project revision", evidence.projectId + " · r" + evidence.projectRevision),
      datum("Replay", evidence.replayStatus),
      datum("Artifact digest", evidence.artifactDigest),
      datum("Read-back digest", evidence.readBackDigest)
    );
    document.querySelector("#verification").textContent = "Verified: the recorded artifact digest exactly matches the independent CreatorNetwork read-back digest.";
    const links = document.querySelector("#source-links");
    links.replaceChildren();
    const sfx = node("a", "SingularitySFX source revision ↗");
    sfx.href = "https://github.com/TrentBest/TheSingularityWorkshop.SingularitySFX/commit/" + evidence.sourceRevision;
    sfx.rel = "noopener";
    const creator = node("a", "CreatorNetwork source revision ↗");
    creator.href = "https://github.com/TrentBest/TheSingularityWorkshop.CreatorNetwork/commit/" + evidence.creatorNetworkSourceRevision;
    creator.rel = "noopener";
    links.append(sfx, creator);
    const mediaStatus = document.querySelector("#media-status");
    const audio = document.querySelector("#audio-preview");
    audio.pause();
    audio.removeAttribute("src");
    audio.hidden = true;
    if (activeAudioUrl) URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
    if (wav) {
      const bytes = await wav.arrayBuffer();
      const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map(byte => byte.toString(16).padStart(2, "0")).join("");
      if ("sha-256:" + hash !== evidence.artifactDigest || bytes.byteLength !== evidence.byteLength) throw new Error("Selected WAV bytes do not match the evidence digest or byte length.");
      activeAudioUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
      audio.src = activeAudioUrl;
      audio.hidden = false;
      mediaStatus.textContent = "WAV bytes independently hashed in this browser and matched the recorded artifact digest. Playback is enabled.";
      mediaStatus.className = "good";
    } else {
      mediaStatus.textContent = "No WAV bytes were included in this proof artifact. The synthesis and read-back were verified in CI, but this package does not contain playable audio.";
      mediaStatus.className = "hint";
    }
    document.querySelector("#evidence-panel").hidden = false;
    status.textContent = "Loaded and validated the draft and evidence locally. Nothing was uploaded or published.";
    status.className = "good";
  } catch (error) {
    document.querySelector("#lesson-panel").hidden = true;
    document.querySelector("#evidence-panel").hidden = true;
    status.textContent = "Could not load this package: " + error.message;
    status.className = "bad";
  }
});
}
