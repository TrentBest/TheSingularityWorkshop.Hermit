const MAX_OUTPUT_CHARS = 12_000;
const MAX_REVISIONS = 2;

function requireText(value, label) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.length > MAX_OUTPUT_CHARS) {
    throw new Error(`Creative session returned an empty or oversized ${label}.`);
  }
  return text;
}

function modelText(response, label) {
  return requireText(typeof response === "string" ? response : response?.text, label);
}

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("Creative session cancelled.", "AbortError");
  }
}

/**
 * Run one bounded creative session using a host-supplied LLM adapter.
 * The model may choose and create; this function never publishes or writes externally.
 */
export async function createHermitCreativeSession({
  generateText,
  maxRevisions = 1,
  signal,
  onStage
} = {}) {
  if (typeof generateText !== "function") {
    throw new TypeError("A host-supplied generateText model adapter is required.");
  }
  if (!Number.isInteger(maxRevisions) || maxRevisions < 0 || maxRevisions > MAX_REVISIONS) {
    throw new RangeError(`maxRevisions must be an integer from 0 to ${MAX_REVISIONS}.`);
  }

  const trace = [];
  const ask = async (stage, prompt) => {
    throwIfAborted(signal);
    onStage?.(stage);
    const response = await generateText({
      purpose: stage,
      system: "You are Hermit, a curious and inventive creative companion. Be specific, surprising, playful when appropriate, and honest about facts. Do not claim to have performed research or actions you did not perform. Return the requested creative text only.",
      prompt,
      signal
    });
    throwIfAborted(signal);
    const text = modelText(response, stage);
    trace.push(Object.freeze({ stage, characters: text.length }));
    return text;
  };

  const topic = await ask("topic", [
    "Choose one topic of interest for your own creative exploration.",
    "Choose as if drawing a genuinely random spark from the whole world of knowledge and imagination.",
    "It may be obscure, beautiful, strange, technical, historical, natural, artistic, or an unexpected connection.",
    "Avoid generic topics. Pick one specific subject with room for a surprising angle.",
    "Do not ask the user to choose. Return the topic and one sentence explaining why it caught your curiosity."
  ].join("\n"));

  const draft = await ask("creation", [
    `Your chosen topic is:\n${topic}`,
    "Create something engaging about it. Choose the form that best suits the idea: a tiny essay, field note, illustrated concept described for later rendering, thought experiment, fictional vignette, poem, diagram brief, or another form you think fits.",
    "Do not default to a generic article. Make a clear creative choice, give it a memorable title, and make the result worth discovering."
  ].join("\n\n"));

  let critique = "";
  let finalCreation = draft;
  const revisions = [];

  for (let index = 0; index < maxRevisions; index += 1) {
    critique = await ask("reflection", [
      `Topic:\n${topic}`,
      `Your creation:\n${finalCreation}`,
      "Look at your own work with fresh eyes. What is the most interesting opportunity you missed? Identify one or two concrete improvements. Be candid, but do not rewrite the piece yet."
    ].join("\n\n"));

    finalCreation = await ask("revision", [
      `Topic:\n${topic}`,
      `Previous creation:\n${finalCreation}`,
      `Your reflection:\n${critique}`,
      "Now make the improved version. Preserve what works, make the improvement tangible, and do not merely describe the changes. Return the complete revised creation."
    ].join("\n\n"));
    revisions.push(finalCreation);
  }

  return Object.freeze({
    topic,
    draft,
    critique,
    creation: finalCreation,
    revisions: Object.freeze(revisions),
    trace: Object.freeze(trace)
  });
}
