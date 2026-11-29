# Hermit's creative session

## The first creative loop

Hermit should be able to make something simply because an interesting idea caught its attention. The first version is deliberately small:

1. Ask the language model to choose one specific topic as a random spark. Do not force the user to select from a fixed topic list.
2. Let Hermit choose the creative form and make an initial piece.
3. Ask Hermit to review its own work and identify a worthwhile improvement.
4. Let Hermit produce a complete revised version.

The creative result may be a short essay, field note, fictional vignette, poem, thought experiment, diagram brief, illustrated concept, or another form the model believes fits the subject. The format is a creative choice, not a fixed content template.

## Executable boundary

`src/hermit-creative-session.js` implements this bounded sequence through a host-supplied `generateText` adapter. It does not contain a provider client, make network requests, write files, or publish content. A host supplies the actual model invocation and may observe stage changes or cancel the session.

The default is one reflection and one revision. The host may request zero, one, or two revision passes. Each model response is bounded and must contain non-empty text. The returned trace records stage names and response lengths, not private model reasoning.

The model is allowed to choose topics and creative direction. It is not granted tools, file access, publication rights, or authority over the host. Creation remains a draft. A human or separately authorized host workflow decides what to keep or publish.

## Current status

- Implemented: provider-neutral creative-session orchestration, bounded self-review/revision, cancellation checks, and deterministic tests using a fake model adapter.
- Not implemented: live HeadlessAi/provider connection, persistent creative journal, media rendering, automatic scheduling, or CreatorNetwork publication.
- Next integration: supply a real model adapter through the existing host/HeadlessAi boundary. Do not make the creative loop responsible for provider credentials or publication.

The fake adapter tests prove the sequence and its limits; they do not prove that Hermit has made a live model call.
