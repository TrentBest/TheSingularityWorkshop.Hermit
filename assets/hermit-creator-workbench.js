import { createHermitCreatorDraft } from "../src/hermit-creator-draft.js";
import { createHermitCreatorRevision, createHermitCreatorJournal, parseHermitCreatorJournalJson } from "../src/hermit-creator-journal.js";

const $ = id => document.getElementById(id);
const state = { revisions: [], reviews: [], selected: null };
const MAX_SOURCES = 8;
const id = prefix => prefix + "-" + (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();

function addSourceRow(source = {}) {
  const container = $("sources-editor");
  if (container.children.length >= MAX_SOURCES) {
    showStatus("A draft can carry at most eight source references.", true);
    return;
  }
  const row = document.createElement("fieldset");
  row.className = "source-entry";
  const fields = [
    ["title", "Source title", source.title ?? "", 180],
    ["url", "HTTPS source URL", source.url ?? "", 2048],
    ["note", "Source note or excerpt", source.snippet ?? "", 700]
  ];
  for (const [name, labelText, value, maxLength] of fields) {
    const label = document.createElement("label");
    label.textContent = labelText;
    const input = document.createElement(name === "note" ? "textarea" : "input");
    input.className = "source-" + name;
    input.maxLength = maxLength;
    if (name === "url") input.type = "url";
    input.value = value;
    input.placeholder = name === "url" ? "https://…" : "Optional";
    label.append(input);
    row.append(label);
  }
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove source";
  remove.addEventListener("click", () => {
    row.remove();
    $("add-source").disabled = container.children.length >= MAX_SOURCES;
  });
  row.append(remove);
  container.append(row);
  $("add-source").disabled = container.children.length >= MAX_SOURCES;
}

function makeDraft() {
  const sources = Array.from($("sources-editor").querySelectorAll(".source-entry"))
    .map((row, index) => {
      const title = row.querySelector(".source-title").value.trim();
      const url = row.querySelector(".source-url").value.trim();
      const snippet = row.querySelector(".source-note").value.trim();
      if (!title && !url && !snippet) return null;
      const sourceName = url ? new URL(url).hostname : "";
      return { id: "source-" + (index + 1), title: title || sourceName, url, sourceName, snippet };
    })
    .filter(Boolean);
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
    $("preview-provenance").textContent = "No provenance captured.";
    $("export").disabled = true;
    return;
  }
  const draft = current.draft;
  $("preview-title").textContent = draft.title;
  $("preview-description").textContent = draft.description || "No description supplied.";
  $("preview-body").textContent = draft.body;
  $("preview-meta").textContent = draft.format.toUpperCase() + " · " + current.revisionId;
  $("preview-provenance").textContent = draft.authorship.contribution + " · " +
    draft.provenance.sources.length + " source(s) · source claims unverified";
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
    $("change-summary").value = revision.changeSummary;
    $("sources-editor").replaceChildren();
    for (const source of revision.draft.provenance.sources) addSourceRow(source);
    if (!revision.draft.provenance.sources.length) addSourceRow();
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
      changeSummary: parent ? ($("change-summary").value.trim() || "Creator revision") : "Initial creator draft",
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
function importJournal(file) {\n  try {\n    if (!file || file.size < 1 || file.size > 2 * 1024 * 1024) throw new RangeError("Choose a journal file between 1 byte and 2 MiB.");\n    const reader = new FileReader();\n    reader.addEventListener("load", () => {\n      try {\n        const imported = parseHermitCreatorJournalJson(String(reader.result ?? ""));\n        state.revisions = [...imported.revisions];\n        state.reviews = [...imported.reviews];\n        state.selected = imported.currentRevisionId;\n        render();\n        selectRevision(imported.currentRevisionId);\n        showStatus("Journal validated and loaded into this browser session. It is not stored on a server.");\n      } catch (error) { showStatus(error.message, true); }\n    }, { once: true });\n    reader.addEventListener("error", () => showStatus("The selected journal file could not be read.", true), { once: true });\n    reader.readAsText(file);\n  } catch (error) { showStatus(error.message, true); }\n}\nfunction exportJournal() {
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
$("export").addEventListener("click", exportJournal);\n$("import-file").addEventListener("change", event => {\n  const file = event.target.files?.[0];\n  if (file) importJournal(file);\n  event.target.value = "";\n});
$("new-draft").addEventListener("click", () => {
  $("draft-form").reset();
  $("draft-id").value = "";
  $("sources-editor").replaceChildren();
  addSourceRow();
  state.selected = null;
  render();
  showStatus("New draft form ready. Earlier revisions remain in this session.");
});
$("add-source").addEventListener("click", () => addSourceRow());
$("draft-form").addEventListener("input", event => {
  if (event.target.matches(".source-url")) event.target.setCustomValidity("");
});
$("draft-form").addEventListener("submit", event => {
  event.preventDefault();
  addRevision();
});
addSourceRow();
render();
