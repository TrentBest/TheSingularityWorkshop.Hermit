# The Singularity Workshop animated moniker

<p align="center"><a href="https://github.com/TrentBest"><img src="https://raw.githubusercontent.com/TrentBest/TheSingularityWorkshop.Visualize/development/docs/assets/moniker.svg" alt="The Singularity Workshop animated moniker" width="720" /></a></p>

# HeadlessAi Integration Boundary

## Status

This document specifies the intended boundary; it does not claim a live HeadlessAi adapter or a completed CODE RED loop in Hermit. The current Hermit runtime is a deterministic JavaScript development proof with an injected planner and registered capabilities. HeadlessAi's resumable agent-turn work is currently proposed in draft PR #13, not a merged dependency.

## Responsibility ownership

| Concern | Owner | Boundary |
|---|---|---|
| Provider protocol, one bounded model invocation, normalized response and provenance | HeadlessAi | Returns data/proposals; grants no authority |
| Task lifecycle, leases, retry/time/cost budgets, CODE RED state, repository operation authorization and human handoff | FSM_Execution | Trusted orchestration/control plane |
| CI execution facts and canonical `ciai.test-results.v1` report | CiAi | Reports evidence; does not authorize repair |
| Capability registry, proposal validation, policy mediation, execution coordination and trace | Hermit | Executes only registered capabilities after trusted host policy |
| Durable task/run journal and replay of operational state | FSM_Execution | Must not be replaced by a second mutable Hermit status machine |

Hermit must not duplicate FSM_Execution's lifecycle or authorization state machine. Its capability runtime is an execution boundary inside a trusted host, not a substitute control plane.

## Current HeadlessAi API and host bridge

The canonical `development` branch currently exposes a .NET constructor-based API centered on `HeadlessAiProfile`, `HeadlessAiAgentTemplate`, an explicit protocol adapter, an injected `HttpClient`, and `SendAsync(HeadlessAiInput)`. `HeadlessAiAgent.SendAsync` performs one bounded HTTP request and returns one normalized `HeadlessAiOutput`; it is not a resumable agent loop. The resumable agent-turn contract described by PR #13 remains on an open, draft, unmerged feature branch (head `2f77c517be8093f3cc8a12a3f9455768e4bc321a`). At the current checkpoint it is 250 commits ahead of `development` and 0 behind, but it is still not a canonical dependency Hermit can safely compile against.

Hermit's current runtime is JavaScript, while HeadlessAi is a .NET library. They cannot be wired together by adding a package reference to the browser runtime. A real integration therefore needs an explicit server-side .NET host bridge: the browser sends a bounded request to the authenticated host; the host constructs the current HeadlessAi caller, supplies credentials from server-side secret storage, performs the invocation, validates and bounds the response, and returns inert proposal data. Provider credentials must never enter browser code, browser storage, Pages artifacts, or model-visible task context. This bridge is not implemented yet. The host bridge must not expose a generic shell, arbitrary URL fetch, or unrestricted repository operation endpoint.

The model response remains an untrusted proposal. The bridge must validate a versioned request/response schema and bind the response to the authenticated user, task, host session, and authorized scope before passing candidate data into Hermit's existing capability dispatcher. Hermit then re-resolves the registered capability and arguments, invokes host policy, obtains an authenticated approval decision where required, and dispatches only after those checks. HeadlessAi does not own Hermit's memory, durable task lifecycle, approval receipts, capability registry, or action execution.

## Expected evidence handoff

HeadlessAi PR #13 introduces a host-supplied `HeadlessAiAcceptedCiReportContext`. Its current draft contract contains:

- `Schema`: currently requires `ciai.test-results`;
- `ReportIdentity`: exactly `sha256:` plus the lowercase digest of the report's exact canonical UTF-8 bytes;
- `CanonicalReportJson` and `ReportSha256`: the original canonical report bytes and their SHA-256;
- `Repository`, `WorkflowPath`, `WorkflowRunId`, and `RunAttempt`;
- `CandidateCommitSha`: the candidate to which the accepted report is bound;
- `AuthoritativeWorkflowEvidenceSha256`: digest of the separate authoritative workflow-evidence v2 packet;
- `NoticeIdentitySha256` and nested provider-observed source-artifact provenance.

The context validates bounds, digest consistency, report identity derivation, and task/candidate lineage. **It does not authenticate the report or prove that the host accepted it.** FSM_Execution must authenticate ingress and bind the report to its persisted dispatch/run/artifact identity before constructing this context. CiAi remains authoritative for report semantics and CI verdicts; HeadlessAi must not parse or re-evaluate the report.

### Contract mismatch found — 2026-12-03

A direct source comparison of HeadlessAi PR #13 with CiAi `development` reveals a blocking wire-identity mismatch:

- CiAi's `CiTestResultReport.CurrentSchema` is `ciai.test-results.v1` (contract version 1).
- Its `CiTestResultFoundryNoticeEnqueuer` publishes that exact canonical report under capability `ciai.test-results`, capability version `1`.
- HeadlessAi PR #13's `HeadlessAiAcceptedCiReportContext.RequiredSchema` currently requires `ciai.test-results` and rejects any other schema value.

The HeadlessAi field is named `Schema`, and its required value is not the actual report's schema. Since the report identity and digest cover the exact canonical UTF-8 bytes, a host must not "fix" this by rewriting the report schema or parsing and reserializing it. The owners must align the accepted-report contract with CiAi's canonical `ciai.test-results.v1` bytes while preserving exact-byte digest and identity semantics. Until that happens, the actual CiAi report cannot be passed through the draft HeadlessAi accepted-report factory unchanged.

There is a second, distinct CiAi surface: `CiWorkflowEvidencePacketV2` uses schema `ciai.workflow-evidence.v2`, contract version 2, and carries the provider-observed run plus host-registered required-check observations. It is not the same document as the `ciai.test-results.v1` diagnostics report. HeadlessAi's draft context carries an `AuthoritativeWorkflowEvidenceSha256` for this v2 packet and nested source-artifact provenance, but not the v2 packet itself. The host therefore has to authenticate and correlate both artifacts independently, then supply the exact report bytes plus the accepted v2 digest and matching source-artifact facts. Do not collapse the two schemas into one or treat either digest as authentication.

This is a concrete contract-alignment task for CiAi #56/#27, HeadlessAi #10/PR #13, and FSM_Execution #8. It should be resolved by the owning repositories before Hermit adds an adapter. The task envelope also carries repository, authorized branch, base/candidate commit identities, task/correlation identity and bounded evidence references. The final field mapping must be agreed across those owners.

## Proposal consumption in Hermit

A future adapter may translate a HeadlessAi result into the existing Hermit planner proposal shape. That translation is untrusted input. It must not:

1. register a new capability or change a capability's implementation/version;
2. select a repository, branch, or commit outside the host-authorized task scope;
3. set or override policy decisions, approval state, retry budgets, credentials, or execution limits;
4. turn report text, evidence summaries, or provider instructions into executable code or authority;
5. bypass schema validation by passing provider-owned objects directly to policy or adapters.

The safe path is:

1. FSM_Execution creates a task-scoped request from validated task state and accepted CI evidence.
2. HeadlessAi performs one bounded provider invocation and returns a provenance-bound result.
3. A host-owned adapter extracts only the supported proposal data into inert plain data.
4. Hermit resolves the proposed capability from its pre-registered allowlist and snapshots arguments against that capability's schema.
5. Trusted host policy evaluates the task, capability identity/version, and validated arguments.
6. Denial stops. Approval-required work stops until FSM_Execution supplies an explicit, authenticated approval decision through the host boundary.
7. Only then may the registered adapter run; the result and trace return to FSM_Execution for lifecycle/journal handling.

The current Hermit runtime's boolean `approvalGranted` is suitable only as a deterministic test seam. It is not a durable approval receipt and must not be treated as the production FSM_Execution authorization contract.

## Fail-closed requirements for the eventual adapter

- Require exact repository, task, correlation, branch, base SHA, candidate SHA, workflow run, attempt, and report identity lineage where applicable.
- Reject stale, mismatched, missing, incomplete, skipped-required, or unavailable CI evidence. Unknown is not success.
- Preserve the exact accepted report digest and provenance as evidence metadata; do not trust provider-echoed lineage.
- Keep report text and model output inert; enforce size, schema, and serialization bounds before policy evaluation.
- Never infer approval from a provider response, model consensus, valid JSON, a matching digest, or a green result alone.
- Never allow the adapter to write to `master` or `development`, merge, publish, release, deploy, delete branches, or expose credentials.
- Bound each invocation and each action. FSM_Execution owns loop budgets, retries, duplicate/out-of-order callback handling, durable replay, and human escalation.
- Preserve failed attempts and their evidence; a later green run must not erase earlier failures.

## Implementation sequence

1. Align the canonical CiAi report identity and acceptance mapping across CiAi #56, FSM_Execution #8, and HeadlessAi PR #13.
2. Wait for the HeadlessAi contract to stabilize on its canonical development branch; do not bind Hermit to an unmerged draft shape.
3. Define a narrow, versioned adapter contract and deterministic fixtures for valid, stale, mismatched, malformed, and unaccepted reports.
4. Add adversarial tests proving provider output cannot grant capabilities, change task scope, or satisfy approval.
5. Integrate only after FSM_Execution exposes a trusted task/evidence/authorization seam and the complete loop can be tested without privileged side effects.

## Current blockers and verification checkpoint — 2026-12-03 UTC

- HeadlessAi PR #13 remains draft/open. Its description still identifies report identity/acceptance alignment with CiAi #56 and FSM_Execution #8 as unfinished. The candidate is 250 commits ahead of canonical `development` and 0 behind; this is a review candidate, not an approved dependency.
- HeadlessAi `development` currently has four branches: `development`, `master`, `feature/resumable-agent-turn-integration`, and `docs/headlessai-ecosystem-adoption-assessment`. The latest exact-development build/test/coverage/pack workflow [run 46100219873](https://github.com/TrentBest/TheSingularityWorkshop.HeadlessAi/actions/runs/46100219873) passed, but Sith Policy [run 46100219369](https://github.com/TrentBest/TheSingularityWorkshop.HeadlessAi/actions/runs/46100219369) failed its permanent branch-policy evaluation. This is a branch-governance blocker; no branch was deleted as part of this work.
- Hermit currently has no HeadlessAi project reference or package dependency. The repository tree contains no checked-out HeadlessAi source. Do not add a speculative package reference or duplicate/vendored implementation while the contract and canonical dependency path remain unresolved.
- FSM_Execution #8 owns the CODE RED lifecycle and durable FSM_API-backed operational state; Hermit must not implement a competing lifecycle.
- Hermit's current source commit `c986b7357f874afb06e3f61185921b82b35829d5` passed [Verify Hermit run 46827354027](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46827354027), [Sith Policy run 46827354029](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46827354029), and [Pages build/deploy run 46827354506](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/46827354506). The Pages workflow completed successfully; this does not by itself verify every public route or browser experience.

No live provider call, repository mutation capability, persistent approval receipt, durable replay, package publication, merge, or release is implemented by this document. The next implementation gate is: resolve HeadlessAi's canonical branch/contract and permanent branch policy; align report acceptance with CiAi #56 and FSM_Execution #8; then introduce a host-owned .NET adapter with deterministic tests before any live credentials are provisioned.

---

<p align="center"><img src="https://raw.githubusercontent.com/TrentBest/FSM_API/master/Documentation/Branding/TheSingularityWorkshop.png" alt="The Singularity Workshop" width="420" /></p>


## Cross-repository coordination refresh — 2026-12-03 UTC

The ownership split is now checked against the live roadmap records:

- **CiAi #56** owns the first vertical slice: self-observation of exact CI identity, concise workflow summaries, optional host-configured reporting destination, versioned bounded report delivery, and retry-safe CODE RED handoff. Its acceptance requires a report tied to the exact run attempt and commit SHA, with explicit not-configured/delivered/rejected/failed delivery states.
- **CiAi #27** owns the broader exact-SHA evidence packet and bounded rerun callback contract: repository/ref/SHA validation, job/step outcomes, attempt preservation, artifact references, and delivery to the originating FSM_Execution correlation.
- **HeadlessAi #10** owns provider-neutral resumable turns and preservation of prior-turn/attempt lineage. Its contract explicitly treats CI evidence as untrusted context and model responses as proposals, not executable authority. PR #13 remains the implementation candidate, still draft and unmerged.
- **FSM_Execution #8** owns CODE RED task lifecycle, leases, bounded retry decisions, durable replay, authorization, and human handoff. Its FSM_API requirement means the operational lifecycle must use FSM_API as the actual transition engine; it must not be recreated inside Hermit.
- **MyVR** remains the first end-to-end pilot. A Hermit adapter is not evidence that the full CODE RED loop works.

This separates two related CiAi deliverables rather than treating #56 and #27 as interchangeable: #56 is the first self-development/reporting vertical slice; #27 is the detailed cross-repository feedback/rerun contract. The final report identity, acceptance receipt, and field mapping must be agreed across those owners before Hermit consumes a report.

### Hermit latest exact-head verification

The current Hermit documentation commit is `1e5cb27209255e3210271851a12f8bf2d93008e6`. All three workflows completed successfully on that exact SHA:

- [Verify Hermit run 47008445895](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47008445895) — success.
- [Sith Policy run 47008445876](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47008445876) — success.
- [Pages build and deploy run 47008446563](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47008446563) — success.

The Pages workflow's successful completion is deployment evidence for this commit, not a claim that every interactive browser path has been manually exercised. No HeadlessAi dependency, provider invocation, host bridge, credential, merge, release, or package publication was introduced by this checkpoint.

## Follow-up source and fixture audit — 2026-12-03 01:45 UTC

The HeadlessAi schema mismatch was checked against the actual PR #13 source and tests, not only its declared API:

- `HeadlessAiAcceptedCiReportContext.RequiredSchema` is still `ciai.test-results`.
- `HeadlessAiAgentTurnContractTests.cs` and `HeadlessAiAgentTurnExecutorTests.cs` contain accepted-report JSON fixtures whose `schema` field is also `ciai.test-results`. These fixtures reinforce the consumer-side assumption and do not prove compatibility with CiAi's canonical producer bytes.
- The correct report schema is `ciai.test-results.v1`. The outer notice capability identifier `ciai.test-results` with capability version `1` is a different field and must not be substituted for the report schema.
- The appropriate consumer-side correction is to accept `ciai.test-results.v1` and update the fixtures to use the actual canonical schema while keeping the exact report bytes, `ReportIdentity`, and `ReportSha256` unchanged. No schema rewriting or parse/re-serialization workaround is valid.

This source-and-fixture detail was added to the existing review comment on [HeadlessAi PR #13](https://github.com/TrentBest/TheSingularityWorkshop.HeadlessAi/pull/13#issuecomment-7364311052). The PR is still open and draft; no change was made to its feature branch.

### Hermit exact-head refresh

Hermit's current `development` documentation commit is `bce64f6eee4d812afedd94b935fd136e79714e63`. Exact-SHA workflow results:

- [Sith Policy #47011244560](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47011244560) — completed successfully.
- [Verify Hermit #47011244562](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47011244562) — completed successfully.
- [Pages build/deploy #47011244751](https://github.com/TrentBest/TheSingularityWorkshop.Hermit/actions/runs/47011244751) — completed successfully.

This confirms the documentation update is verified and Pages deployment completed for this exact commit. It does not establish that the public browser experience was manually exercised or that the HeadlessAi bridge exists.
