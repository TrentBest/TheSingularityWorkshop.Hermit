import { createHermitCreatorDraft } from "../src/hermit-creator-draft.js";
import { createHermitCreatorRevision, createHermitCreatorJournal } from "../src/hermit-creator-journal.js";

const $ = id => document.getElementById(id);
const state = { revisions: [], reviews: [], selected: null };
const id = prefix => prefix + "-" + (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();

function makeDraft() {
  const url = $("source-url").value.trim();
  const sources = url ? [{
    id: "source-1",
    title: $("source-title").value.trim() || new URL(url).hostname,
    url,
    sourceName: new URL(url).hostname,
    snippet: $("source-note").value.trim()
  }] : [];
  return createHermitCreatorDraft({
    draftId: $("draft-id").value.trim() || id("draft"),
    title: $("title").value,
    description: $("description").value,
    format: $("format").value,
    body: $("body").value,
    sources,
    audienceIntent: $("audience").value || null
  });
}
function journal() {
  return createHermitCreatorJournal({
    journalId: "workbench-session",
    revisions: state.revisions,
    reviews: state.reviews
  });
}
function showStatus(message, error = false) {
  $("status").textContent = message;
  $("status").dataset.state = error ? "error" : "ok";
}
function render() {
  const list = $("revision-list");
  list.replaceChildren();
  state.revisions.forEach((revision, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "revision" + (revision.revisionId === state.selected ? " selected" : "");
    button.textContent = "REV " + String(index + 1).padStart(2, "0") + " · " + new Date(revision.createdAt).toLocaleTimeString();
    button.addEventListener("click", () => selectRevision(revision.revisionId));
    list.append(button);
  });
  const current = state.revisions.find(item => item.revisionId === state.selected) ?? state.revisions.at(-1);
  if (!current) {
    $("preview-title").textContent = "Your work appears here";
    $("preview-description").textContent = "Start a draft to create the first immutable revision.";
    $("preview-body").textContent = "Nothing has been written yet.";
    $("preview-meta").textContent = "NO REVISION";
    $("source-list").textContent = "No sources attached.";
    $("export").disabled = true;
    return;
  }
  const draft = current.draft;
  $("preview-title").textContent = draft.title;
  $("preview-description").textContent = draft.description || "No description supplied.";
  $("preview-body").textContent = draft.body;
  $("preview-meta").textContent = draft.format.toUpperCase() + " · " + current.revisionId;
  $("source-list").replaceChildren();
  if (!draft.provenance.sources.length) $("source-list").textContent = "No sources attached.";
  for (const source of draft.provenance.sources) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = source.title;
    item.append(link, document.createTextNode(" · " + source.sourceName));
    $("source-list").append(item);
  }
  $("export").disabled = false;
  $("review-status").textContent = "Creator review pending · Rights review pending · Not published";
}
function selectRevision(revisionId) {
  state.selected = revisionId;
  const revision = state.revisions.find(item => item.revisionId === revisionId);
  if (revision) {
    $("title").value = revision.draft.title;
    $("description").value = revision.draft.description;
    $("format").value = revision.draft.format;
    $("body").value = revision.draft.body;
    $("draft-id").value = revision.draft.draftId;
    $("audience").value = revision.draft.audienceIntent ?? "";
    $("source-url").value = revision.draft.provenance.sources[0]?.url ?? "";
    $("source-title").value = revision.draft.provenance.sources[0]?.title ?? "";
    $("source-note").value = revision.draft.provenance.sources[0]?.snippet ?? "";
  }
  render();
}
function addRevision() {
  try {
    const draft = makeDraft();
    const parent = state.revisions.at(-1)?.revisionId ?? null;
    const revision = createHermitCreatorRevision({
      revisionId: id("rev"),
      parentRevisionId: parent,
      createdAt: now(),
      changeSummary: parent ? "Creator revision" : "Initial creator draft",
      draft
    });
    state.revisions.push(revision);
    state.selected = revision.revisionId;
    journal();
    render();
    showStatus("Revision captured in this browser session. It is not stored on a server.");
  } catch (error) {
    showStatus(error.message, true);
  }
}
function exportJournal() {
  try {
    const data = JSON.stringify(journal(), null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "hermit-creator-journal.json";
    anchor.click();
    URL.revokeObjectURL(url);
    showStatus("Journal exported as JSON. Export is not publication.");
  } catch (error) {
    showStatus(error.message, true);
  }
}
$("capture").addEventListener("click", addRevision);
$("export").addEventListener("click", exportJournal);
$("new-draft").addEventListener("click", () => {
  $("draft-form").reset();
  $("draft-id").value = "";
  state.selected = null;
  render();
  showStatus("New draft form ready. Earlier revisions remain in this session.");
});
$("source-url").addEventListener("input", () => {
  $("source-url").setCustomValidity("");
});
$("draft-form").addEventListener("submit", event => {
  event.preventDefault();
  addRevision();
});
render();
