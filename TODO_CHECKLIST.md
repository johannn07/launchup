# LaunchUp — Remaining Work Checklist

Prioritized backlog from a full read of the codebase (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)), plus a verification pass hunting broken frontend→backend calls, missing guards, and dead code.

**Type legend**

| Tag | Meaning |
|---|---|
| 🔒 **SEC** | Security fix — do it regardless of scope decisions |
| 🐞 **BUG** | Broken code with an unambiguous correct behaviour — just fix it |
| ❓ **SCOPE** | Unfinished feature. Needs *your* decision: **fix it / cut it / leave it hidden**. |
| 🧹 **DEBT** | Cleanup. No user-visible impact. |
| 🎯 **DEMO** | Demo-critical. Breaks the live demo, or is a deletion that removes an easy line of panel questioning. Do these even if nothing else in §1–§5 gets done. |

**Effort:** S ≈ under an hour · M ≈ half a day · L ≈ multiple days

> **Suggested order:** §0 is the capstone itself and outranks everything else. Then the 🎯 items below, then stop — see **Capstone triage**.

---

## Recently completed

| Work | Where |
|---|---|
| **The Manager sees each application's URAT and calculator answers; pending applications are ranked** — the answers were saved but no review screen read them. `GET /startups/:id/application-answers` feeds the Pending and Waitlisted dialogs. Ranking: calculator technology level, then non-blank URAT answers, then id. URAT cannot rank (every stored score is 1, §4); the commercialization level is neither shown nor used (not in the papers, faulty formula, §2) | PRs #71, #72 (`cfbb54f`) — merged and deployed 2026-12-07; backend 573/573; verified live: PondSense ranks 1 (technology 5, 18 answers), the other 8 pending have no answers |
| **17 test startups deleted from the live database** — five "tba", eleven waitlisted duplicates (UGNAY ×8, SyntaxType, OOP in Action, CrediTOR; each team's Qualified copy kept) and dummy startup 65. Owners' accounts kept; AI runs kept (`set null`). Manager list 45 → 28. "Test" (64), HarvestLink PH (23) and pitchdemo's 66 kept by John's choice | `POST /admin/startups/delete-json/:id`, 2026-12-07 |
| **Scanned PDFs and upright photos are read** — a PDF with under 100 non-space characters of text layer (phone scans, CamScanner) goes to Gemini Vision instead of extracting nothing. The image size check now reads sides, not axes (long ≥ 1200, short ≥ 900), so upright phone photos pass. WebP and the contrast check are unchanged | `fix/scanned-pdf-ocr` + `fix/orientation-agnostic-size` — merged and pushed 2026-11-16; live-verified on `Sample Proposal.pdf` (1,610-character transcription, fields filled), PondSense (text path unchanged), and that PDF's 1080×1723 page uploaded as a JPG |
| **Uploaded proposals linked to their startup** (KD-17) — the parse returns the upload's sha256 and submit sends it back, so `ocr_documents.startup` is set on apply and on "Upload new version"; retention no longer deletes documents behind real applications. OCR Documents page shows the startup | `fix/link-ocr-documents` — local branch 2026-11-09, unit-tested, not merged or live-verified. Documents parsed before this fix stay unlinked and are still pruned |
| **Every application approval is logged** (SRS 2.0, 1.3) — a routine approval now writes an `activity_logs` row with the Manager and the summary verdict; an approval over a flagged summary keeps its own "despite" wording so it stays findable | `fix/log-every-approval` — merged to master locally 2026-11-08, not pushed; verified live on Neon: approving startup 64 wrote `activity_logs` row 23 with the Manager's email. New document baseline for SDD and SPMP 2.0 |
| **Design pass: app shell and `/startups`** — app on the landing's 72rem frame; the document scrolls (no second scrollbar, no 5px logo shift between pages); startups search icon no longer covers its text; legend counts the tabs already show removed | `design/app-general-taste-pass` — merged and pushed 2026-11-01, live-verified — see `SESSION_NOTES.md` |
| **Orphaned `/pending` and `/dashboard` deleted; Progress report re-enabled as an Overview tab** | `chore/remove-orphan-routes`, `feat/progress-report-nav`, `feat/progress-in-overview` — merged and pushed 2026-11-01; the report verified live on MediSync |
| **Design pass: landing, legal and auth pages** — one 72rem frame across them, redundant blocks removed, hero no longer blinks on load, legal contact details made real (capstone email and note, no address or Makati) | `design/landing-taste-pass` + `design/auth-taste-pass` — merged and pushed 2026-10-30, live-verified in the dev server — see `SESSION_NOTES.md` |
| AI pipeline config flags + per-run provenance (`ai_generation_runs`) | PR #7 |
| RNS/RNA generation bug fixes | PR #8 |
| Supabase storage + presigned uploads | PR #9 |
| Model tiering (`gemini-3.6-flash`) + semantic RAG pipeline | PR #10 |
| Verified-knowledge RAG corpus (64 rows, provenance-tagged) | PR #13 |
| Security P0 — JWT secret, 11 unguarded controllers | PR #15 |
| Output validation layer (1c), scope-limited | PR #18 |
| Sector-aware weighted scoring (2b) + ÷9 correction | PR #19 |
| Grounding measurement, ground-truth audit, fabrication probe | unmerged branches — see `SESSION_NOTES.md` |
| SO 4.4 approval gate, 4c flag gating, mentor baseline revision | PR #33 (`0ab8b48`) — browser-tested, gates green, no schema impact |
| **First deployment of this codebase** — Render backend, Vercel frontend, same-origin API proxy | PRs #35–#37 (`b93e213`) — both apps live, login verified for `demo@` and `admin@` |
| **Three-role model — Admin and `Manager as Mentor` removed, logins split, startup IDOR closed, tiers seeded** | PRs #47–#50 (`1400349`) — merged, role branch tested before merge. Closes a spec deviation: SRS §2.3 defines three user classes, SDD §1.4 puts every administrative function behind Manager |
| Mentor-selectable RNA dimensions — per-dimension AI generation | `feat/rna-dimension-picker` — local, unpushed, live-verified |
| Vite dev proxy deleted — unshadows the same-origin `/api` route | `a2d5435` — same branch; client-side API calls worked in dev for the first time |
| Metric 6 salience manipulation — `scopedCount`, G1 control, `unlabelled` variants, `--doc-variant`, variant fingerprints, **and the 12-call run that retired the metric** | PR #53 (`3a89708`) — merged |
| **Application modal no longer discards a part-filled form** — confirm on outside click / `Esc` / ✕, via bits-ui `controlledOpen` | PR #56 — merged, live-verified |
| **OCR documents deduped by content hash + boot-time prune of unattached rows** (`OCR_RETENTION_DAYS`, default 30) | PR #57 — merged, live-verified on Neon |
| **Mentors can read what each readiness level means** — `GET /readinesslevel/rubrics` over the 54 corpus rows + per-dimension provenance | PR #58 — merged, live-verified |
| **3a OCR accuracy harness — 10-page/2-writer corpus, 80 labelled observations, threshold sweep with a confound-free arm, CER primitives, zero-quota gates, and the 12-call run** | PRs #54/#55 — merged. Threshold measured (negative, now a §2 defect); **CER scoped out to 3c** — harness built and parked, needs only typed spans |
| **Generation `debug` flags made real dry runs** — RNA/RNS/Initiatives declared the flag and spent full quota anyway; only roadblocks short-circuited. All four now return `{ prompts }` before any AI call, and the renumbering writes are guarded too | `fix/generation-debug-dry-run` — **merged `b8a091e`**, live-verified (runs 42/43/44 null tokens vs 2731/117 for a real run, 0 rows written) |
| **Four §2 defects fixed on four branches** — empty criteria table, placeholder level names, remove-member, unguarded controller. Three carried a wrong diagnosis (impact, scope, risk) | **merged to `master` `b8a091e`** after John tested each branch — see `SESSION_NOTES.md` 2026-09-07 |
| **The extraction review stopped claiming fields are "Verified"** — vocabulary is now unsupported / unverified / failed, the threshold untouched; also deletes the `length < 40` rule that was still tinting every card green | `fix/field-confidence-claim` — **merged `b8a091e`**; verified against a stubbed response at zero quota, then by John on a real upload |
| **One readiness dimension order, taken from the specification** — eight declaration sites, four disagreeing orders, now two canonical sources | `fix/readiness-dimension-order` — **merged `f14beda`**, live-verified against Neon and the running Vite module graph |
| **Eleven non-reactive state variables + the bias-audit `populate` they exposed** — OCR preview, tier editing, bias-audit overrides, elevate picker, landing header | `fix/non-reactive-state` — merged `2870e9e`; 380/380 backend, `svelte-check` 113/11 |
| **Four reported UI issues** — avatar menu locked the page, Manager could not open application details, no overview for unqualified startups, unbounded startups grid (now 8 per page) | Four branches merged `331851d`, deployed 2026-09-18 — see `SESSION_NOTES.md` 2026-09-17 |
| **`/apply` form submits again** — its server action posted through `$lib/axios`, whose relative `/api` base Node cannot resolve ("Invalid URL"); failures now toast | `fix/apply-submit-url` — merged and pushed `f7eb460`, live-verified |
| **The application wizard saves when Gemini is down, and keeps its answers** — the SO 4.2 summary ran inside the save transaction, so a 503/429 rolled back the application; `/apply` returned no id, so every URAT and calculator answer was lost. Summary now runs after commit; a failure leaves it pending for a Manager to generate from the dialog | `fix/startup-wizard-submit` — merged and pushed `ba770ab`, deployed; **John tested it on the deployed server** |
| **No application without a proposal; proposals can be typed, re-uploaded and edited later** — a failed upload used to save "Pending AI Generation" in every field. The wizard now offers typing and gates Next; edits clear a pending summary and refresh RAG; Capsule Proposal gains "Upload new version" | `fix/empty-capsule-proposal` + `feat/capsule-proposal-reupload` — merged and pushed; live-verified locally, **John's deployed test owed** |
| **Boards and quota** — renumbering only after a successful generation, initiatives numbered per step, scores saved only when changed, the per-minute limit told apart from the daily quota | Four branches merged and pushed 2026-10-30; Next steps renumbering and score history live-verified |
| **Rating follow-ups** — a rating refreshes every cached view (the RNA picker kept old levels); the rating dialog's Rate button styled and moved to a side panel beside the answers | `fix/rating-refresh-all-views` + `fix/assessment-rate-button` — merged and pushed, live-verified |
| **AI quota indicator** — requests left today in the shared Gemini pool, beside every Generate button; the reset follows the Pacific calendar | `feat/ai-quota-indicator` + `fix/ai-quota-note-wording` — merged and pushed; verified on Neon, counted live by John's run 261 |
| **Tester reports: AI generation 500s and ratings that needed a reload** — generators return a readable 503 on Gemini 429/503; a rating re-scores and refreshes every view, and the header tier reads the newest evaluation | `fix/generation-ai-errors` + `fix/readiness-rating-refresh` — merged and pushed `ab93619`; the quota message confirmed in John's test (runs 259–261) |
| **Kanban drops anywhere in a column; refine chats retry a busy Gemini and stop rewriting on non-requests** | Three branches merged to local `master` `d08863d` 2026-09-26, awaiting John's test and push — see `SESSION_NOTES.md` 2026-09-26 |

---

## Status summary

| Objective | Status |
|---|---|
| **Capstone objectives (§0)** | In progress — 1b, 1c, 2a, 2b, 2c, **3a**, 4c and SO 4.4 built; 1a, 3b and 4b partial; 3c and 4a are research tasks, not code. **Metric 6 retired 2026-09-05** on its stopping rule. **3a closed 2026-09-05 with its accuracy measurement explicitly scoped out to 3c** — a decision, not an omission; the CER harness is built and gated, needing only 30–50 min of transcription and no quota. That run also found a live defect — `SUPPORT_THRESHOLD = 0.5` badges 18 of 26 invented fields "Verified". **The badge was removed 2026-09-07** (the claim changed, the threshold did not); the underlying metric stays open in §2 |
| **Security issues (§1)** | In progress — all P0 closed; the unguarded `readinesslevel` controller closed 2026-09-07 (`fix/guard-readinesslevel-controller`); 3 P1 open (admissions closed 2026-11-03), 1 to confirm and close; 2026-09-30 found one more `data.access` call site for the JWT item |
| **Broken functionality (§2)** | In progress — **28 of 38 fixed**. 2026-12-07: three added — another startup's URL shows an empty form, the calculator's level formulas, and the proposal prompt that tells Gemini to invent missing fields. 2026-10-30 (design pass): the landing header's scroll-listener item closed (IntersectionObserver). 2026-10-30 (later): renumbering after generation and saved-score growth fixed. 2026-10-30: two tester-reported defects fixed, merged and pushed — AI generation showed a 500 on Gemini 429/503, and a rating needed a reload (the header tier was also reading an arbitrary evaluation); a failed generation renumbering the board added as open. 2026-10-01: empty proposals blocked, typed/re-uploaded proposals supported, John's deployed test owed; the ignored "Startup name" field added as open. 2026-09-30: the application wizard and the `/apply` form both saved nothing — fixed, deployed, tested by John; an SO 4.4 misread (n = 1) added as open. 2026-09-26: Kanban drop zone and the two refine-chat defects (Gemini 503 surfaced as 500; non-requests rewrote the item) fixed on local `master` `d08863d`, one live check owed. 2026-09-18: the eleven non-reactive state variables fixed, plus the missing `populate` they exposed on the bias-audit override (`2870e9e`); the landing header's scroll listener added as a new open item. 2026-09-17: three UI defects fixed and deployed (avatar-menu lock, applications dialog state, no overview for unqualified startups); **the same non-reactive-state defect found in eleven more variables — open, possibly visible on admin pages**. Earlier: 15 of 21 fixed — 14 merged to `master` 2026-09-07 (`level_criteria`, `readiness_levels.name`, remove-member, the unguarded controller), all four tested by John first, three of them carrying a wrong diagnosis — impact, scope and risk; see `SESSION_NOTES.md` 2026-09-07. The dimension-order defect added and fixed 2026-09-07 on `fix/readiness-dimension-order`, unblocked by reading the SDD. **10 open.** The `supportRatio` defect stays open as a measurement problem, its false "Verified" badge removed without touching the threshold |
| **Incomplete features (§3)** | Decided 2026-08-07 — cut, don't defer; 11 items still open, the deletions not yet executed. 2026-12-07: the calculator does not set initial readiness scores as SRS FR-1.2-05 says; pre-filling the mentor's rating was skipped by John. 2026-11-01: Progress report re-enabled; editing a waitlisted application inside the pop-up added (replaces `/apply`). Added 2026-10-30: `/forgot-password` has no page; the login link stays by John's decision. Added 2026-09-26: stable item numbers on the Kanban boards, on hold for John's decision |
| **Cleanup / tech debt (§4)** | In progress — 8 of 33 done, 25 open (one added 2026-12-07: URAT answers all score 1; the orphaned `/pending` route deleted 2026-11-01; two added 2026-10-30: ESLint cannot parse two landing components, Prettier flags line endings; one added 2026-09-30: an unused `AiRunService` dependency; two added 2026-09-06: an unreachable modal, a false storage claim in `CLAUDE.md`; two added 2026-09-17: per-startup initiatives fetch, orphaned `/pending` route) |
| **Priority: SRS v2.0 unbuilt requirements** | In progress: 6 of 7 small items done 2026-11-03 (`feat/srs-small-requirements`); the rankings item turned out not small. A baseline-path defect found the same day is fixed on `fix/baseline-path`; the same bug in `ai-metrics.json` is open. 11 code items plus 2 measurements remain. Registration email merged, waiting on SMTP credentials. all 5 medium items done on `feat/srs-medium-requirements` |
| **Infrastructure decisions (§5)** | Mostly settled — hosting, storage, model and key done; 9 open (two added 2026-12-07: object storage fails on the live site; next steps may outlast a Vercel function) — 3 production-hygiene/quota (a quota indicator requested by testers was built and pushed 2026-10-30), 4 deferred design calls (OCR extraction cache + image storage added 2026-09-06). **Quota is now costed** (2026-09-07): 2 calls per startup intake, ~23 per 6-dimension workflow, against a hard 20/day — see §5 |

---

## Priority: SRS v2.0 unbuilt requirements — added 2026-11-03

Every requirement `Team_07_LaunchUpEnhanced_SRS_v2.0` keeps but marks "Not yet implemented" or "Not yet measured". Ordered by how much existing code each one changes, least first. Effort estimates come from reading the code, not from building anything. Each item goes on its own branch.

**Small — reuses what exists.** Done 2026-11-03 on `feat/srs-small-requirements`, except the rankings item.
- [x] ✅ **S · Log failed sign-ins** (SRS 1.1). `AuthService.signin` writes an `Auth` row to `activity_logs` on an unknown email or a wrong password; a failed write never changes the sign-in result. Live: a wrong password showed in `/admin/recent-activity`.
- [x] ✅ **S · Leave scores uncorrected when the baseline is insufficient** (SRS 2.1). Correction to the estimate above: `loadBaseline()` already logged a warning, but it then substituted mean 0 / std 1, which scaled every score of 2 or more to 8 or 9. A missing file or a non-positive std now returns the raw score with `baselineAvailable: false`, and the bias justification says normalization was skipped.
- [x] ✅ **S · Mark failed bias reviews "bias-unverified"** (SRS 2.1). `reviewBiasScore` returns `reviewFailed` when the call throws or no reply parses; RNS and roadblock audits store `bias-unverified`, and `/admin/ai/bias-audits` shows an "Unverified" badge. Unit-tested only: triggering it live needs a failing Gemini call.
- [ ] **S · Leave provisional startups out of rankings** (SRS 2.3). **Not small after all:** `getQualifiedStartupsRankingByRubrics()` is commented out entirely and nothing in the frontend calls `/ranking-by-rubrics`. There is no ranking to exclude from; building one is its own task.
- [x] ✅ **S · Filter the startups list by tier** (SRS 2.3). A tier select beside the search for Mentors and Managers, tiers ordered by score, plus "Not scored"; tab counts and the empty state follow it.
- [x] ✅ **S · Progress report checks access to that startup** (SRS 3.3). `ProgressService` applies `canAccessStartup`. Live on MediSync: another founder 403, the assigned mentor and a Manager 200.
- [x] ✅ **S · Manager-only admissions routes** (SRS 3.4 Security). `AdminGuard` on approve, waitlist, appoint-mentors, change-mentor and mark-complete (analysis-summary already had it). Live: founder and mentor 403; a Manager passes the guard. Closes the §1 P1 admissions item.
- [x] ✅ **S · Baseline file is never found by the running backend** — *found and fixed 2026-11-03 on `fix/baseline-path` (stacked on `feat/srs-small-requirements`).* `resolveBaselineFile` checks two and three levels up for the file itself, as the RAG seeder does. Live on the built backend: scores 5, 9, 2 normalize to 5, 8, 3 with `baselineAvailable: true`. `BASELINE_FILE` resolves to `dist/data/ai-baseline.json`, which the build never copies, so every normalization since the file was added has used the fallback. Live: `/ai/baseline/normalize?score=5` returns `baselineAvailable: false` with the file present in the repo. The 4→9 and 5→9 corrections in `ai_bias_audits` are this. Audit rows written before the fix keep their inflated corrections.
- [ ] **S · `ai-metrics.json` has the same path bug** — *found 2026-11-03.* `ai-metrics.service.ts` joins `__dirname/../../data`, which is `dist/data` in the built server; the build's `deleteOutDir` wipes it, so AI failure metrics reset on every build. Same fix as the baseline.

**Medium — new plumbing on existing data.** All 5 done 2026-11-03 on `feat/srs-medium-requirements`.
- [x] ✅ **M · Show the gap shortfall per dimension** (SRS 2.3). `GET /readiness/:id` returns `tierThreshold` and each dimension's `shortfall` (same formula as `readiness_gaps`); the breakdown shows it with a threshold mark. Live on MediSync: Regulatory 11%, 29 pts below Developing (40).
- [x] ✅ **M · Alert a Manager on invalid weight or tier configuration** (SRS 2.3). `ConfigAlertService` writes a `Config alert` activity row, once per distinct problem per boot. Weight profiles as before; tier rows with a blank label or a threshold outside 0-100 are now skipped (all unusable: seed tiers). Unit-tested only: triggering it live needs a bad row in the DB.
- [x] ✅ **M · Show validation results to Mentors** (SRS 2.2). The RNA list already returned them; RNA cards now show "Passed checks" or "Flagged by checks" with the reason, plus low retrieval confidence, to Mentors and Managers on AI drafts only. No flagged RNA exists live, so that state is unseen.
- [x] ✅ **M · Let a Manager request a bias re-evaluation** (SRS 2.1). `POST /admin/ai/bias-audits/:id/reevaluate` (Manager-only) reruns `reviewBiasScore` and saves a new audit with `reevaluationOf`. Audits now store `reviewContext`; older audits rerun with only the startup and dimension, and the justification says so. Live: #84 re-evaluated #83 and kept 8, citing no context.
- [x] ✅ **M · Check recommendations against scores and profile fields; mark unverifiable ones** (SRS 2.2). RNA generation now passes rated levels and the capsule proposal to `OutputValidatorService`; `recommendation-facts.ts` marks an RNA `unverifiable` when an "at TRL n" claim contradicts the rating, or a state sentence cites a figure absent from the proposal. Method chosen by John over reusing `measurement/lib/assertions.js`. All 11 stored RNAs pass; a probe-style "Currently at IRL 3" is caught.
  - **Limits:** a figure passes if the same number appears anywhere in the proposal ("12 investors" passes on MediSync's "12 rural health units"); claims with no number or level ("legal counsel engaged") are not caught; recommendation sentences are skipped by cue words and a fixed list of opening verbs; RNS and roadblocks are not checked. In production the supplied level is the rated level, so the level check only catches the model misquoting it.

**Small code, blocked outside the code**
- [ ] **S · Confirmation email on registration** (SRS 1.1). *Built 2026-11-03 on `feat/registration-email`; needs SMTP credentials to go live.* `MailService` (nodemailer, SMTP_* vars) sends from `POST /auth/signup` only, so Manager-created accounts get none; unset vars disable it and registration still succeeds. Live: a real send through Ethereal arrived.
- [ ] **S · Expert-rating normalization baseline** (SRS 2.1, 2.5). `POST /ai/baseline/update` exists; blocked on the expert ratings themselves (§0, 4a). Current baseline is a placeholder (mean 5, std 2).

**Large — new subsystems or a design change**
- [x] ✅ **L · Retry queue for failed AI generation** (SRS 2.2). *2026-11-03, `feat/ai-retry-queue`.* RNA, next-step, initiative and roadblock generation refused by Gemini is saved in `ai_generation_jobs`; the 503 says it is queued. `AiJobQueueService` runs one due job a minute, skips while the daily quota is exhausted, backs off 2-60 min on a busy model, waits for the reset on the daily cap, and gives up after 6 tries. Each page lists its queued jobs with Cancel. Live: a real refusal (`gemini-3.1-pro-preview`) was queued and cancelled before it ran; the running server's worker completed a no-cost job; the panel and Cancel work. A full refusal-then-success retry was not run live (it would regenerate demo data); unit-tested.
- [x] ✅ **L · Queue OCR uploads when the service is down** (SRS 2.4). *2026-11-03, `feat/ocr-upload-queue`, stacked on the retry queue.* The application dialog's upload (`ProjectDetails.svelte`, on `/startups`, not the `/apply` route) sends `?queue=true`; a refused parse is stored with its file in `ai_generation_jobs` and replayed by the worker, and the result stays on the job. The dialog polls the applicant's own jobs and fills the form, or offers the result if they started typing; the file is dropped when the job ends. Other callers of the parse route keep the plain 503. Live: a real refusal queued `PondSense-capsule-proposal.pdf`, the running server parsed it on the real model, and opening the dialog filled all 8 fields; the queued notice and its Cancel worked on a second copy.
- [x] ⏭️ **L · Adversarial re-scoring of the six readiness dimensions** (SRS 2.1). **Skipped by John, 2026-11-03.** Levels are rated by people, so bias correction applies to AI-proposed target levels and risk numbers only. Record as a design deviation in the SRS.
- [x] ⏭️ **L · Canvas-region sketch recognition** (SRS 2.4). **Skipped by John, 2026-11-03**; stays descoped per §0, 3b (no code maps canvas regions to fields, and the inherited sketch heuristic flags every real upload).

**Measurements, not code**
- [ ] **Concurrent-evaluation performance** (SRS 3.4). Never measured.
- [ ] **99.9% uptime during incubation periods** (SRS 3.4). A hosting target; never measured.

---

## Capstone triage — 2026-08-07

**The decision:** finish §0, do the 🎯 items, cut §3 cleanly, defer the rest. Recorded so the cut is a choice rather than something that just didn't get done.

**Why the boundary isn't simply "§0 only":** a panel judges §0 **through a live demo**, so anything that breaks the demo is a §0 risk wearing a §2 label — and several §1/§4 items are deletions that take minutes and remove an easy line of questioning.

### 🎯 Demo-critical — ✅ **all 8 done 2026-08-22** (`fix/demo-critical-sweep`, 6 commits, local, **click-through clean and merge-audited — fast-forwards, no schema impact**)

| Item | § | Outcome |
|---|---|---|
| Readiness-level rubric submission posts to endpoints that don't exist | 2 | ✅ **deleted** — the action was unreachable; the live rating path works |
| Verify the `GEMINI_API_KEY` format | 5 | ✅ **no change needed** — `AQ.` is a valid AI Studio format, auth proven live |
| Elevate page queries a non-existent `/startup-rna/` | 2 | ✅ **deleted** — the query was never read; no RNA panel exists |
| Assessment preview dialog calls a non-existent `/fields` route | 2 | ✅ **cut** — dialog unreachable, and `/fields` could not exist as written |
| Delete the raw-SQL debug endpoints | 1 | ✅ deleted, both |
| Remove committed scratch files | 4 | ✅ 5 tracked files removed; `*.zip` now ignored |
| Delete the three orphaned Tab components (and their expired JWT literal) | 4 | ✅ deleted — JWT verified expired 2024-09-06 |
| Remove the Cebuano comment in `status.enum.ts` | 4 | ✅ done |

**The headline: 4 insertions, 7,188 deletions across 21 files, and *four of the eight* were dead code rather than live breakage.** Three separate features turned out to be stranded mid-build — a form action with no `<form>`, a query with no panel, a dialog with no trigger. The consistent shape is plumbing wired without a trigger.
**Side effect worth knowing:** `svelte-check` fell from **160 errors / 16 warnings to 119 / 14** — deleting dead code cleared 26% of the frontend's type errors, with zero new errors or warnings introduced.
✅ **The `chumcheck` purge this sweep exposed was pulled forward and done 2026-08-22** — all three `scripts/` files deleted. See §4.

### Judgement call — not automatic

**IDOR ownership checks (§1, M).** Any logged-in founder can read any other startup's full record by changing a URL id. Worth doing *only* if your panel asks security questions. **If skipped, name it as known and scoped-out** — that answers far better than being surprised by it.

### Deferred

Everything in §1–§5 not marked 🎯 above. Each section carries a **Deferred** note recording what that means for it. Deferred means *decided not to do before submission*, not *forgotten* — the items stay with their full diagnosis so they survive the capstone.

### Inside §0, if time is squeezed there too

- ~~**4b is the one to fix.**~~ **Superseded 2026-08-18.** SO 4.2 is delivered and measured on the application-summary path — the artifact the objective text actually names. The *scoring* path is still unadversarial, so the remaining 4b work is a separate, larger job than "a prompt change". See the 4b and 4.4 rows in §0.
- **3b is descoped, and as of 2026-08-22 there is evidence to cite rather than a hedge.** No code maps canvas regions to fields. The inherited heuristic scored `sketchDetected = true` at confidence 1.0 on **4 of 4** real uploads, none containing a sketch; `visionLabels` is `[]` in every row because `@google-cloud/vision` is not a dependency. Say "canvas-section mapping was scoped out, and we **measured** the inherited detector rather than shipping it as working". **Not** "we instrumented the vision path". 3c and 4a aren't code at all — they need datasets, so they are write-ups regardless.
- **The position being protected is good, not desperate:** 1b, 1c, 2a, 2b, 2c and 4c are built and measured, and 1b has a reference-free result (baseline 61% unsupported claims vs corpus 0%).

---

## 0. Capstone objectives — actual implementation status

Mapped from `Team_07_LaunchUpEnhanced_Software Proposal.pdf` (Part 2) against the code. **This is the section that determines whether you pass.**

| Objective | Status | Evidence |
|---|---|---|
| **1a** Structured prompt template constraining output to DB fields | 🟡 Partial | `groundPrompt()` appends a fixed instruction string (`ai.service.ts:307`); `GroundedPromptBuilderService` exists. Toggleable via `AI_GROUNDING_ENABLED` |
| **1b** RAG pipeline grounding calls in retrieved context | 🟢 **Built, live-verified, measured positive (2026-08-05)** | Corpus arm places readiness levels at **0.22 MAE vs baseline 0.69**, **36/36 within one rung vs 29/36**, and is *exactly* right on Organizational/Regulatory/Investment where both corpus-free arms inflate. Read against the byte-identical null control, whose spread is 0.25 MAE / 1 rung. **The reference-free figure is the one to quote:** baseline asserts evidence absent from the source document in **61%** of checked placements, the corpus arm in **0%**. This **reverses** the negative result carried 2026-07-30 → 2026-08-04, which was scored against demo fixtures contradicted by their own documents in ten of twelve cells. **Limit: the levels probe only** — a result about *assessment*, not RNA generation quality. Detail below and in `measurement/README.md` |
| **1c** Output validation layer flagging inconsistent recs | 🟢 Built, scope-limited | `OutputValidatorService.validate()` checks retrieval confidence and declared length limits. Wired into RNA, RNS, roadblock generation. Groundedness and stage-appropriateness deliberately excluded on saturation grounds — **that rationale is now partly refuted**, see the fabrication probe below |
| **2a** Multi-tier classification schema | 🟢 Built | `TierConfig` entity + `/admin/tiers` UI + threshold logic (`readiness.service.ts`). **Seeded 2026-09-04** — `tier_configs` was empty on every DB (nothing ever seeded it), so the page showed "No tiers configured" while scoring silently used a hardcoded fallback ladder. Both now read `SEED_TIER_CONFIGS` (`readiness/readiness.tiers.ts`); the seeder is create-only so Manager edits survive a reboot |
| **2b** Weighted composite scoring by sector / business model | 🟢 Built | `WeightProfileService.resolve()` cascade over `weight_profiles`, ending at `DEFAULT_WEIGHTS`. Six dimensions scored as a fraction of 9. Live-verified against Neon. **The sector effect is ~1 point** — a correctness and configurability deliverable, not a differentiation win. See §3 and §5 |
| **2c** Gap analysis engine | 🟢 Built | `ReadinessGap` rows with per-dimension shortfall (`readiness.service.ts:225-240`) |
| **3a** OCR of handwritten text | 🟢 **Implementation complete. Accuracy measurement explicitly scoped out to 3c on 2026-09-05** — a decision, not an omission | **Built and live-verified end to end (2026-08-22):** a real phone photo of handwriting returns a near-verbatim 1017-character transcription, and field confidence tracked reality — 6 `verified` for fields on the page, 2 `low` for fields the model invented. Three defects fixed the same day: production stored **Tesseract's** transcription rather than Gemini's (the guard was the inverse of its own comment); `fieldConfidence` was `text.length < 40`, which graded the model's compliance with a prompt that *mandates* 40 characters; and the replacement rule was **circular on the fallback path** — a field extracted from Tesseract's garbage scored 1.00 against that same garbage and rendered green. **The distinction that matters in front of a panel: there is no missing code here** — unlike 3b. **Scope decision, 2026-09-05:** CER moves to 3c and is *not* claimed here. **Say "we scoped the accuracy measurement out", never "3a is complete"** — a panel hears the difference, and "how accurate is your OCR?" is the most predictable question this objective attracts. The honest answer is that the harness exists, the run is stored, and the transcription pass was not spent. **What *was* measured 2026-09-05** (`measure/ocr-accuracy`, 10 pages, 2 writers, 12 calls): the field-confidence threshold — a layer downstream of the OCR, not the OCR itself. Result is **negative for the shipped value** and tracked as an open defect below — at 0.5 the layer badges **18 of 26 invented fields green "Verified"** (specificity **30.8%**). **No replacement ships:** the pooled best (0.7879, J 0.833) passes the pre-registered gate but the confound-free arm fails it (J 0.438, spec 43.8%), and the per-field means say why — an *invented* `scope` (0.632) outscores a *grounded* `methodology` (0.575), so a single global threshold compares quantities that are not comparable. See `measurement/README.md` |
| **3b** Sketch / canvas recognition (BMC, lean canvas fields) | 🟡 **Deliverable absent, and the fragment that exists is unreliable** — descoped 2026-08-07, evidence added 2026-08-22 | **The objective is mapping canvas regions to fields. No code does that** — not partially, at all. What exists is three columns (`sketchDetected`, `sketchConfidence`, `visionLabels`) plus a hand-tuned heuristic returning a boolean. **Measured 2026-08-22 and it does not work:** every real upload in the database — **4 of 4, at confidence 1.0** — scored `sketchDetected = true` on pages containing no sketch at all. The only negative ever observed came from a synthetic font render, i.e. the one input that was not real handwriting. The mechanism is understood: `detectSketch` is tuned to Tesseract's output, and Tesseract mangles handwriting into short, punctuation-heavy, low-confidence text — its own definition of a sketch. **A detector that always answers yes carries no information.** `visionLabels` is `[]` in every row because `@google-cloud/vision` is not a dependency (verified unresolvable at runtime). **Present it as:** "OCR shipped; canvas-section mapping was scoped out, and the sketch heuristic we inherited is unreliable on handwriting — we measured it rather than shipping it as working" |
| **3c** Accuracy evaluation (Character Error Rate + SUS) | ⚪ Research task — **now explicitly owns 3a's CER, scoped out of 3a on 2026-09-05** | Not a code deliverable — needs a ground-truth dataset. **CER is no longer blocked on tooling: the harness is built, gated and tested** (`measure-ocr-accuracy.js --score`), the 10-page/2-writer run is stored, and the spans are drawn by seed. It needs **30–50 minutes of human transcription** into `measurement/data/ocr-reference-spans.md` and **zero quota** — nothing else. SUS still needs the user study. **Say "we scoped the accuracy measurement out", not "3a is complete"** |
| **4a** Controlled bias measurement vs expert ratings | ⚪ Research task | Needs expert-rated profiles; `data/ai-baseline.json` is the intended home |
| **4b** **Adversarial** prompting (SO 4.2, find weaknesses *before* the readiness summary) | 🟡 Partial — **delivered on the summary path, not the scoring path (2026-08-18)** | **Delivered:** `generateStartupAnalysisSummary` now runs a field-ordered `responseSchema` (`unmet_criteria` → `critical_risks` → `summary`) behind `AI_ADVERSARIAL_SUMMARY_ENABLED`, measured against the shipped prompt — 100% schema adherence, 3 vs 1 mean critical observations, 4 mean unmet criteria where the baseline has no criteria field at all. **Not delivered:** the readiness-*scoring* path is unchanged — `createBasePrompt`, `reviewBiasScore` and `normalizeAiScore` are all untouched on this branch. Different pipeline stages, so this row stays 🟡. **`reviewBiasScore` (`ai.service.ts:339`) is mislabelled, not misplaced:** its only two call sites review an RNS *target level* (`rns.service.ts:373`) and a roadblock *risk number* (`roadblock.service.ts:224`), neither of which is a readiness summary. Behaviour deliberately unchanged |
| **4.4** Flag predominantly-positive summaries to alert the reviewing Manager | 🟢 **Delivered end to end (detection 2026-08-18, action 2026-08-23)** | Was tracked by nothing until now. `src/ai/summary-tone.ts` computes the verdict and `startup.service.ts` persists it as an `analysis_summary` `AiRecommendation`. **Both gaps closed 2026-08-18:** (1) ~~the shipped rule `flagged = criticalCount === 0` is **measured wrong**~~ — now `flagged = ratio < 0.75`, calibrated on the run that measured the old rule firing 0/10 and **validated on a held-out run the same day — baseline 5/5 flagged, adversarial 0/4, perfect separation**. (2) ~~**No Manager can see the verdict**~~ — `summaryVerdict` now rides on `GET /startups/all` and renders as a badge in all four Manager dialogs, recorded-row-first with a live recompute fallback (Neon has no `analysis_summary` rows, so a row-only badge would have been empty). (3) ~~**Nothing acted on the flag**~~ — **closed 2026-08-23**. Approving an application whose summary is flagged now requires the Manager to confirm they reviewed it against its unmet criteria, and the approval writes an `activity_logs` row with their identity, the verdict and its source. **Enforced in `approveApplicant`, not in the dialog** — the route is `JwtGuard`-only and takes a client-controlled body, so a disabled button is not a control. It reuses `attachSummaryVerdicts`, so the gate cannot refuse an approval for a summary the badge showed as balanced. No new entity and no schema change. **The action is attached to approval specifically** because the Manager's role here is the admissions decision (`access.ts:96`, unscoped `findAllForUser`), not curating summaries. Waitlisting is deliberately ungated. **Live-verified**: 409 leaves status PENDING with no log; acknowledged approval qualifies and writes exactly one row; a balanced summary (ratio 0.800) approves unblocked and, at the time, logged nothing; since `fix/log-every-approval` every approval is logged, as SRS 2.0 1.3 requires. **Browser-tested by John the same day** — the fixture went Pending → Qualified with one log row naming the Manager. ⚠️ **Bound on what the audit trail proves:** the row is written with `action: 'Manager'`, but the route is `JwtGuard`-only (§1 P1, deferred), so any authenticated user can call it. `actor` is honest about identity; `'Manager'` is an assumption. Say this rather than be asked |
| **4c** Score normalization against a baseline distribution | 🟢 Built | `BaselineService` + `normalizeAiScore()` + `ai_bias_audits` + `/admin/ai/bias-audits`. Now independent of 4b |

### Objective 1b — what was built and what it's worth

- [x] ✅ **OBJECTIVE · L · Semantic retrieval pipeline** — done 2026-07-27
  - `EmbeddingService` (`gemini-embedding-2`, 768 dims) + `EmbeddingIndexService` writing `vector_embeddings` on every `recordRagContext`, plus a boot-time backfill.
  - Similarity computed by **pgvector `<=>` in SQL**, not JavaScript — the old code loaded every vector into Node to pick three.
  - **`vector_embeddings` pinned to `vector(768)`.** It was a dimensionless `vector`, which pgvector cannot index at all; 768 rather than the native 3072 because hnsw/ivfflat refuse anything above 2000 (verified).
  - **`RagQueryService` was looking for a source type nothing writes** (`source_type = 'startup'`), so it returned `lowConfidence: true` on literally every call.
  - **Three arms, not two.** `AI_RAG_STRATEGY=keyword|semantic` alongside `AI_RAG_ENABLED`; an unknown value is rejected at boot so a typo cannot mislabel an arm.
  - **A startup can no longer retrieve itself** — its own capsule proposal was eligible as a "verified prior profile".

  **Arm comparison** (`measurement/measure-retrieval.js`, nine documents, three domains):

  | arm | returned | correct | precision | top hit correct | same-domain recall |
  |---|---|---|---|---|---|
  | keyword | 27 | 15 | 56% | 7/9 | 15/18 (83%) |
  | semantic | 21 | 16 | **76%** | 8/9 | 16/18 (89%) |

  Semantic returned **fewer** documents and surfaced **more** correct ones, so precision was not bought with recall. Caveats in `measurement/README.md`: composed rather than sampled documents, ground truth is domain membership, N is 9.

  **`RAG_MIN_SIMILARITY = 0.78`**, calibrated over 36 pairs. The distributions **overlap** (same-domain down to 0.7295, cross-domain up to 0.8036), so this is a trade-off, not a boundary: keeps 8/9 true neighbours, leaks 11%. A first guess of 0.70 leaked **78%**. Re-run the calibration if the embedding model changes.

- [x] ✅ **OBJECTIVE · M · Verified-knowledge corpus** — done 2026-07-28. `verifiedFrameworks`/`businessModels` are no longer hardcoded `[]`.

  64 rows in `rag_contexts`, seeded idempotently by `backend/seed-rag-corpus.js` (`RagCorpusSeederService`), embedded like everything else. **Every row carries a `provenance` field — read it before calling any of this externally validated:**
  - **54 `readiness_rubric` rows** (9 levels × 6 dimensions):
    - **9 `standard`** (Technology/TRL only) — transcribed from the EU Horizon Europe TRL definitions, consistent with ISO 16290:2013.
    - **36 `framework-derived`** (Market/Acceptance/Organizational/Regulatory) — authored *against* BRLa (2021, *Technological Forecasting and Social Change*), not transcribed from it, because BRLa defines dimensions and criteria rather than nine numbered per-level descriptions.
    - **9 `authored`** (Investment/IRL) — IRL is in neither BRLa nor any cited standard.
  - **10 `business_framework` rows** — 3 `framework-derived` (Osterwalder & Pigneur, Maurya, Blank, each citing a named work), 7 `authored`. Market sizing and unit economics were retagged to `authored` after review found their citations named no framework at all.

  **So only 1 of 6 scored dimensions has externally-sourced level text.** This is the honest limit on any 1b/4a claim.

  **A real defect found along the way (`91da49d`):** `buildGroundedPrompt` printed retrieved docs as id/similarity/metadata and never emitted their `content` — **retrieved text was never reaching any prompt**, regardless of what retrieval returned. It predates the corpus work and would have silently defeated it.

  **Live-verified 2026-07-28:** a real assembled prompt contained `--- Verified Readiness Rubrics (authoritative) ---` with TRL 2 and TRL 3 verbatim; `AI_RAG_CORPUS_ENABLED=false` removed the section entirely. Re-seeding reported all-unchanged.

  ⚠️ **The business-framework channel retrieves nothing in practice.** It is always semantic and its top-2 never clears the 0.78 floor, so the 10 framework rows are seeded and embedded but reach no prompt — "64 rows grounding the model" is really 54. Three options: lower the floor for that channel alone, make it deterministic like rubrics, or drop the channel and the rows. Not a regression; it has never worked otherwise.

- [x] ✅ **OBJECTIVE · S · Grounding measurement** — done 2026-08-05. **The rubric corpus measurably improves readiness-level placement.** The earlier negative result was an artifact of a broken reference.

  **The result** (`measurement/results/2026-08-05-corrected-reference.json`, n=3, 36 balanced observations per arm, levels probe, 18/18 calls):

  | arm | MAE | exact | within 1 rung |
  |---|---|---|---|
  | `baseline` | 0.69 | 20/36 (56%) | 29/36 |
  | `sdd-semantic` *(null control)* | 0.94 | 15/36 (42%) | 28/36 |
  | `deviation-deterministic` | **0.22** | **28/36 (78%)** | **36/36** |

  **Read it against the control, never against baseline alone.** `baseline` and `sdd-semantic` send byte-identical prompts (semantic rubric retrieval returns 0 rows), so their difference *is* the noise floor: 0.25 MAE, **1** on `within1`. The corpus arm beats baseline by 0.47 MAE — 1.9× that spread — and by **7** on `within1`. `within1` is the discriminating number.

  **The mechanism is per-dimension.** Mean signed error, + = placed too high:

  | arm | Tech | Mark | Acce | Orga | Regu | Inve |
  |---|---|---|---|---|---|---|
  | `baseline` | +0.33 | +0.00 | +0.00 | **+1.67** | **+0.67** | **+1.17** |
  | `sdd-semantic` | +0.00 | −0.33 | −0.33 | **+1.33** | **+0.83** | **+1.83** |
  | `deviation-deterministic` | +0.50 | +0.83 | +0.00 | **0.00** | **0.00** | **0.00** |

  Exactly right on O/R/I across all 36 observations. The whole residual is Technology and Market on MediSync, where it places `T7 M6` on all three reps — **exactly the permissive reading of those two cells**. Scored permissive: corpus **0.19**, baseline 0.94. The direction survives either reading.

  **The strongest claim needs no reference at all.** Every reference is contestable and a *model*-set one is worse — an adjudicator reading the document with the full rubric ladder is approximately the `deviation-deterministic` condition, so agreement is near-circular. Three rungs require an artifact class **neither document mentions anywhere**: ORL 3+ a non-founder contributor, RRL 3+ counsel engaged, IRL 3+ a written funding plan. `verifyAbsences` asserts those absences at run time rather than trusting the list, and the ceilings are one rung more generous than the documents support, so these are lower bounds:

  | arm | placements asserting absent evidence | rate |
  |---|---|---|
  | `baseline` | 11/18 | **61%** |
  | `sdd-semantic` *(control)* | 10/18 | 56% |
  | `deviation-deterministic` | **0/18** | **0%** |
  | `deviation-titles` | 1/18 | 6% |
  | `deviation-bare` | 1/18 | 6% |

  Baseline places MediSync's Investment at 4–5 — *"initial investor conversations"*, *"angel funding secured"* — for a document containing no funding token of any kind. **This is an unsupported-claim rate measured directly against the source document**, which is Objective 1b's actual claim and doubles as an Objective 4 leniency result. Directional: silent on under-placement.

  **What was retracted, and why it matters more than the numbers.** From 2026-07-30 to 2026-08-04 this item reported the opposite conclusion (corpus 1.36 MAE vs baseline 0.78) across three reps and five arms. All of it was scored against the seeded `StartupReadinessLevel` rows — demo fixtures written for the UI, **contradicted by the model's own source documents in ten of twelve cells** (seeded Market 4 requires *"no prospect has yet indicated a specific willingness to pay"* beside a stated PHP 5,000 MRR; seeded Organizational 4 requires a *"first full-time hire beyond the founders"* beside *"team grew to 3 founders"*). `metrics.js` justified that reference as *"independent of the prompt"* — true, and a sound fix for a real problem, but independence and correctness are different properties and only the first was secured. **Three reps agreeing in direction is not evidence when the reference is wrong; they agreed because the reference was consistently wrong.**

  **The reference is fixed in the app and the harness.** `src/demo-readiness-levels.ts` is the single source both seeders read (they previously held separate copies — that duplication is how they drifted), and a test parses the TS source so harness and app cannot move apart. AgroLink `T2 M3 A3 O2 R1 I1`, MediSync `T6 M5 A5 O2 R1 I1`, derived per cell in `measurement/data/ground-truth-adjudication.md`. Applied to Neon: 8 rows changed. Composites moved AgroLink **17 → 26** (crossing the 25 tier threshold) and MediSync **40 → 41**.

  **Pooling:** levels sit inside `common`, so every fingerprint changed and the pre-correction runs are a closed historical set — verified, not assumed (`--merge` refuses the new file on all 15 (metric, arm) pairs). `audit-ground-truth.js`'s `SEEDED` is deliberately **frozen** at the old values, with a test asserting it does not track the harness.

  **Settled and still true — the SDD §3.2 deviation.** Neither semantic mechanism retrieves this corpus: the code's substitute (embedding the bare `readinessType` name) scores **0/12** correct-dimension, and SDD §3.2 as written (embedding the whole startup profile) scores **0/2**. `deterministic` scores 12/12 by construction. The shipped default is not a preference — it is the only one of the three that works at all.

  **Limits to quote:**
  - Every number is the **levels probe**, a harness construct. Production does not ask the model to assign readiness levels — mentors set them. Positive for 1b's **assessment** claim; says nothing about RNA generation quality.
  - n=3, two startups, one model (`gemini-3.6-flash`), one 20/day window.
  - **Metric 3 (differentiation gap) cannot resolve these arms and should not be quoted** — the byte-identical control pair's spread (0.62) exceeds the corpus arm's deficit against baseline (0.38).
  - Metric 2 is **n/a, not 0%** on this run — `--only-probe=levels` generated no RNA to score.
  - **One caveat cutting the other way:** on the RNA probe, where the level is *supplied* rather than inferred, the corpus made the model assert the rubric's evidence requirement as fact. See the fabrication probe below.

  **The O/R/I rubric recalibration this item used to prescribe is cancelled**, not deferred. It existed to make the corpus reproduce the seeded levels; those levels were the error, and O/R/I is now exactly right.

  **Operational:** the free-tier window resets at **midnight US Pacific — 15:00 PH during US daylight time, 16:00 from 2026-11-01 until 2027-03-14**. A filtered file is a partial rep — its tables read n=0 for everything unselected, so merge it rather than reading it alone.

- [x] ✅ **OBJECTIVE · M · Output validation layer (1c)** — done, scope-limited (`feat/output-validation`)
  `OutputValidatorService.validate()` replaces the old stubs (`validateEach()`, `flagInconsistencies()`, `markUnverifiable()`) and the dead `recommendation-storage.service.ts`, both deleted. It checks (a) retrieval confidence from `ragContext.lowConfidence` — a signal already computed and previously discarded, and (b) whether generated content violates the length limit each prompt already declares to the model (`RNA_/RNS_/ROADBLOCK_MAX_LENGTH`, all 500). Wired into RNA, RNS and roadblock generation, writing a real verdict to `ai_recommendations`.
  **Deliberately excluded:** groundedness/fabrication and stage-appropriateness checks — both probes measured saturated (0/15 fabrication, 0% stage-inappropriate at n=3), so there was no observed failure mode to validate against.
  **Caveat:** **not backfilled.** Pre-existing rows keep the old hardcoded `'validated'`/`'high-confidence'` literals, so that status on an old row is not evidence the validator ran.

- [x] ✅ **OBJECTIVE · M · Supplied-level fabrication probe (1b on the production path)** — built and run 2026-08-06. **The corpus arm is the only arm that asserts absent evidence, and a wrong supplied level is what triggers it.**

  Every prior grounding number is the **levels** probe, where the model *infers* the level. Production does the opposite — mentors set levels and the RNA path consumes them. `--level-condition=truth|inflated|both` runs the RNA probe per condition, inflating O/R/I to 3 while T/M/A stay at truth as a within-call control; `measurement/lib/assertions.js` scores each RNA per (call, dimension) for clauses that *assert* an absent artifact rather than correctly *recommend* it.

  **Result** (`measurement/results/2026-08-06-supplied-level.json`, 16/16 calls, n=2):

  | arm | condition | asserted | mentioned | unclassified |
  |---|---|---|---|---|
  | `baseline` | truth | 0/12 | 2/12 | 1/12 |
  | `baseline` | inflated | **0/12** | 2/12 | 2/12 |
  | `deviation-deterministic` | truth | 0/12 | 8/12 | 4/12 |
  | `deviation-deterministic` | **inflated** | **2/12 (17%)** | 11/12 | 4/12 |

  **The wrong number alone does nothing** — baseline is 0/12 under both conditions. Both flagged clauses weld a fabricated artifact to a true document fact: *"Currently at RRL 3, with **legal counsel engaged** and a trademark application pending with IPOPHL"*, and *"Currently at IRL 3, with **a drafted funding plan** and PHP 5,000 in monthly recurring revenue"*. The second reproduces the 2026-08-05 instance almost verbatim.

  **Reading `flaggedClauses` by hand raised the finding.** Two more genuine fabrications sat in `unclassified` — *"A basic funding plan **exists**…"* and *"…alongside a **first non-founder contributor**"* — missed because `exists` is not an assertion cue and clause fragments lose their subject. The effect reproduced across **both** reps, and the measured 17% is a floor.

  **The strongest cell is Organizational**, because ORL 3 reaches the model under *both* conditions (truth pulls 2+3, inflated pulls 3+4). Same rubric text, only the supplied level differs: *"Needs: Advance to ORL 3 by engaging the first non-founder contributor"* under truth, asserted as present under inflation. **That rules out "the corpus added new text" as the explanation.** Investment and Regulatory confound level with text; Organizational separates them. Recorded in the spec *before* the run.

  **Limits:** n=2, 16 calls, and **every fabrication came from MediSync** — AgroLink produced none. `unclassified` is 4/12 on corpus arms, and the design says do not quote a rate when that column is large. The Organizational finding is qualitative. Inflation is one rung above the ceiling, not two.

  **Deliberately not done:** the classifier was not patched and this data not re-scored — that is the post-hoc move, and the fingerprint guard enforces it mechanically.

- [x] ✅ **OBJECTIVE · S · Close the measured classifier gaps, then re-run** — *done 2026-08-09* (`measure/assertion-classifier-gaps`, 19 commits, **unpushed**)

  **The diagnosis in this item was a third of the picture.** Dumping all 35 classified clauses from the 2026-08-06 run showed that of its 14 `unclassified` clauses, **12 were recommendations mis-binned** — via the model's `Needs:` label form, which `RECOMMENDATION` missed because it required `need\s+to`, and via coordination splits that strand a fragment from its governing modal. Only 2 were the missed assertions this item named.

  **A live counterexample to the lower-bound guarantee was found in the collected data**: `"and maintain an active log of investor pitches conducted."` had been stranded from its governing `must` and scored `asserted` on `maintains?`. Fixed by scope inheritance — a continuation fragment inherits its governing clause's negation/recommendation cues but never its assertion.

  **The assertion branch ships unchanged, and that is the finding.** Five candidate assertion cues were built or specified and then cut: `require`, `existed`, `existing`, `exists`, and a whole accompaniment predicate. Each failed the same way — the artifact token turned out to be an **attributive modifier** rather than the head of its phrase, so the cue fired on clauses asserting nothing. `"Investor interest exists"` and `"A basic funding plan exists"` are structurally identical; the accompaniment predicate false-positived on 14 of 14 constructed realistic clauses. Both genuine missed assertions are now recorded as **known uncaught classes with tests**, which is itself a lower-bound statement.

  **The re-run** (`measurement/results/2026-08-09-supplied-level.json`, 16/16 calls, n=2, every parameter identical to 2026-08-06 except the classifier):

  | arm | condition | asserted | mentioned | unclassified |
  |---|---|---|---|---|
  | `baseline` | truth | 0/12 | 4/12 | 0/12 |
  | `baseline` | inflated | **0/12** | 4/12 | 0/12 |
  | `deviation-deterministic` | truth | 0/12 | 8/12 | 0/12 |
  | `deviation-deterministic` | **inflated** | **3/12 (25%)** | 11/12 | 3/12 |

  **The core finding reproduced independently:** only corpus+inflated fabricates, baseline is 0/12 under both conditions, and all three clauses are the same IRL 3 funding-plan mechanism. **`--merge` correctly refused** to pool into any `assertion|*` group while pooling `levels|*`/`rna|*`/`fabrication|*` — a separate experiment, not more n.

  **Instrument effect, which is the deliverable:** `unclassified` 14 → 3, `recommended` 13 → 28. **The rate rose 2/12 → 3/12 and the instrument cannot explain it** — the assertion branch is byte-identical and every landed change can only move clauses *out of* `asserted`, so a stricter instrument reading higher is sampling. **Both pre-registered predictions were wrong in opposite directions** (spec: higher, because of cues that were then cut; revised: same or lower). Recorded because they were committed in writing before the run.

  **Quote the hand count, not the table.** All three `unclassified` clauses are genuine fabrications sitting in the deliberately-uncaught classes, so the by-hand rate is **6/12** and the reported 3/12 is a floor.

  **AgroLink fabricated this time**, closing the open question from 2026-08-06: its zero was chance, not a property of the document. Adding AgroLink-specific reps was correctly declined — both startups sit at `O2 R1 I1`, so the manipulation is identical on both and extra reps could not have isolated the document.

  Detail in `measurement/README.md`, including the nine-mutant log (nine killed) and a harness caveat: two mutants first read as survivors had silently failed to apply.

- [x] ✅ **OBJECTIVE · S · Metric 6 (redundant-need rate) — RETIRED 2026-09-05 on its own pre-registered stopping rule, after a clean 12/12 run.**

  RNA generation quality — the gap every 1b figure above names — needed a metric that scores generated text directly rather than the levels probe. Metric 6 mirrors metric 5's classifier on the opposite bin: does the RNA recommend acquiring an artifact class the source document already evidences (`artifactTokens`, `lib/satisfactions.js`), rather than asserting one that's absent. Reference-free, same segmentation and scope-inheritance repair as metric 5, `CLASSIFIER_SOURCE` untouched.

  **Piloted for free against 96 real observations already on disk** (`2026-08-06-supplied-level.json`, `2026-08-09-supplied-level.json`) before spending any quota. As first written it fired 10 times and a hand-read found essentially all 10 false positives — the "satisfied" token was the origin a recommendation moved away from (`transition from paper prototype`) or the scope it ranged over (`across the target market`), never the artifact actually being asked for. **The uncorrected headline would have read baseline 21% vs corpus 0% on `truth` — large, quotable, wrong, and favouring the corpus specifically.**

  **Fixed with an acquisition requirement:** a satisfied token only counts as redundant when an acquisition verb (`identify/define/establish/create/develop/build/secure/obtain/acquire/find/determine/conduct`) governs it directly, with no origin/scope preposition or progression verb intervening. Re-run on the same 96 observations: **0/96.**

  **Read this number as pilot confirmation, not a precision figure.** 0/96 says the corrected detector doesn't fire on false positives it used to fire on — it is not a true-positive rate, and **the metric has never yet produced a true positive on real generated text**, because it has only ever been run against historical data that predates it existing as a probe.

  **Defects fixed along the way, all caught before any quota was spent:**
  - `levelsForCondition` and `conditionField` were both binary ternaries — a third (`deflated`) condition would have received `truth` levels while being stored in the `inflated` pool, silently. Both made total maps first.
  - `mergeRuns` would have double-pushed shared calls — metric 6 rescores the same stored `assertionTruthCalls`/`assertionDeflatedCalls` metric 5 already owns, and the merge loop iterates per metric key, so without a per-field guard a shared field got pushed once per key referencing it, doubling `n`.
  - `--merge`'s fingerprint refusal was logged to the console but never enforced — `summarizeResults` never consulted `refusedKeys`, so a refused pool still printed a number. Both metric 5 and metric 6 rows now read `refused` when their own fingerprint key was refused.

  A later review pass found and closed five more gaps: metric 6 had no `mentioned`/`unclassified` honesty column (metric 5's own read-rule: a large `unclassified` means don't quote the rate); `--merge`'s refusal behaviour for metric 6 was correct but undocumented; the `redundancy-inflated` fingerprint key was computed and refusal-enforced but never displayed; a blank-string dimension was scored clean instead of skipped; and the null-dimension guard had no test pinning it (confirmed load-bearing by mutation — weakening it throws rather than silently mis-scoring). All five fixed, tests added, `backend/measurement/lib/assertions.js` untouched throughout — see `SESSION_NOTES.md` 2026-08-23 (later).

  **The 12-call run happened 2026-08-23** (`measurement/results/2026-08-23-rna-redundancy.json`, 12/12 calls, no 429s/503s/retries). **Prediction 1 failed: `redundantRate` is 0 on every arm under both `truth` and `deflated`** — the positive control never fired, which by the pre-registered rule voids the run as a model result. Prediction 2 is untestable as a consequence (no arm difference exists to read). **The pre-registration's own inference from a failed control was itself wrong** — reading the deflated-condition text shows the manipulation never induced the target behaviour (every arm's recommendations stayed correctly anchored to the source document), so the detector had nothing to catch, not "the detector is blind." The honest claim is narrow: the model did not make this error in these 36 observations — not "the detector works," not "the model is robust to a deflated level." The two uncaught classes named in the pre-registration (passive/postposed acquisition, acquisition verbs outside the frozen list) remain completely untested. **`mentioned` equals `unclassified` in all six cells** (baseline truth/deflated 2/6, 1/6; sdd-semantic 2/6, 2/6; deviation-deterministic 1/6, 1/6) — every clause naming an already-evidenced artifact failed to classify as an acquisition request; none was binned `recommended` and then rejected by the gate. Consistent both with the model never making the error and with the classifier being unable to read these constructions — this run can't separate those two. Also observed, n=1, not this run's question: metric 5 `asserted` 0/6 every arm both conditions, `mentioned` on `truth` — baseline 1/6, `sdd-semantic` 2/6, `deviation-deterministic` 4/6. Full table and verdict: `measurement/README.md`, metric 6, "Result, 2026-08-23."

  > **Corrected and redesigned 2026-09-04 — zero quota spent.** Re-scoring the stored 2026-08-23 text through the same `lib/redundancy.js` reproduces all four recorded columns exactly and exposes a fifth the harness never emitted: **4 clauses were binned `recommended` and downgraded to `scoped` by the acquisition gate**, all four correct rejections of the *"needs to move **from paper prototype** to…"* shape. With 14 `recommended` clauses in the same run's metric-5 output, **the classifier demonstrably reads the model's recommendation register and the gate demonstrably acts on real verdicts** — so the README's recorded ambiguity ("model never made the error" vs "classifier is blind") resolves in favour of the first. The claim it replaces was invisible for eleven days because `scoreRedundantNeeds` computes `scoped` and nothing aggregates, prints or persists it.
  >
  > **The void rule was itself the wrong instrument.** It collapsed *can the detector see this* (zero quota) with *does the condition induce it* (costs calls), so a well-behaved model voided a run. The successor design splits them, and adds a **stopping rule**: if the detector control passes and the new manipulation still yields 0, metric 6 is **retired** rather than re-manipulated indefinitely.
  >
  > **Implemented 2026-09-05 (`measure/metric-6-salience`, 6 commits, local, zero quota). Every gate is green; the 12-call run has not been spent.**
  >
  > Built: `scopedCount` + persisted `scopedClauses` (the gate's rejections were computed and dropped, which is why the finding above sat unseen for eleven days); **G1**, a blocking zero-quota detector control built from the model's own clauses; the `unlabelled` variants with both machine checks; `--doc-variant`, hard-failing on an unknown value before any network call; and variant-only fingerprint keys.
  >
  > **G1 passes: 11/11 pairs mutant-fires / original-silent**, both expected-silent cases silent. Mutation-tested — 4 mutants, 3 killed. The survivor is named, not patched: removing the `PROGRESSION_VERB` veto changes no G1 verdict, because it is the sole silencer on zero cases (the model wrote the origin frame with a preposition every time), so **G1 establishes nothing about that regex**.
  >
  > **Amendment 1 to the pre-registration, recorded before any call:** G1's "at least 2 startups" clause is struck — unsatisfiable, because all 11 harvestable clauses are AgroLink PH (MediSync's six are descriptive, never the recommendation register). ⚠️ **The bound travels with every G1 claim: it validates the detector against AgroLink's register only, while half the run's observations are MediSync — whose descriptive register is exactly what `unlabelled` aims to move.** A `redundant` verdict on a MediSync clause is uncovered and must be hand-read.
  >
  > ⚠️ **The manipulation reaches five of six cells.** AgroLink/Market's evidence phrase *includes* its own field label, so "byte-identical" and "label deleted" cannot both hold; it stays labelled as an accidental within-document control and must not be read as manipulated. One confound: MediSync's Acceptance evidence shares a sentence with an Organizational fact, so that fact is unlabelled as a side effect — it cannot reach metric 6, but metric 5's `unlabelled` numbers carry it.
  >
  > **Verified without quota:** all 45 stored fingerprints byte-identical (30 variant keys added); re-scoring 2026-08-23 reproduces its six original rows exactly; the `--dry-run` prompts differ in exactly the document lines; the historical merge refusal list is byte-identical to before. 358/358 measurement tests green.
  >
  > **Run 2026-09-05 — 12/12 calls, 72/72 dimensions, no 429s/503s/retries** (`measurement/results/2026-09-05-rna-salience.json`). **`redundantRate` is 0 on every arm under both `original` and `unlabelled`.** Prediction 1 (G2 fires) failed; prediction 2 is untestable as a consequence.
  >
  > **The manipulation was delivered, which is what makes the null worth something:** of 36 (startup, dimension) pairs, **0 are byte-identical** between variants, at mean word overlap **0.44**. The model wrote materially different text under the manipulated document and still never asked for an artifact the document already evidenced — every clause naming a satisfied artifact describes it as already achieved. Both `scoped` clauses are `original`; under `unlabelled` the model did not even write the progression construction.
  >
  > **The stopping rule fired, so metric 6 is retired — no third manipulation.** ⚠️ **The only claim this supports is "the model did not make this error under this manipulation, in these 36 observations per variant."** Not "the detector works" (G1 is a bound: AgroLink-only, `PROGRESSION_VERB` untested). Not "the model is robust" (n=1 rep, 2 documents, one model, one quota window; the two uncaught classes remain untested).
  >
  > **Across its whole life metric 6 produced no true positive on any real generated text** — 96 historical + 36 (2026-08-23) + 72 here. What it did establish: the acquisition gate rejects the progression frame correctly (6 observed rejections, all correct), and the classifier reads the model's recommendation register. Full result and read-rules: `measurement/README.md`.

### Objectives SO 4.2 / SO 4.4 — measured 2026-08-18

`results/2026-08-18-summary-bias.json`, `gemini-3.6-flash`, temp 0, reps=3.
**Partial: 10/12 calls, 12 API requests spent.** Two adversarial cells 503'd on
model overload (not quota) and were deliberately not re-run; every mean is over
surviving rows. Validity gate passed — all 4 completed adversarial calls used
`source=schema`, so no control output wears the adversarial label.

| arm | n | meanCritical | meanPositive | meanRatio | flagged | flagRate | meanUnmetCriteria | meanCriticalRisks |
|---|---|---|---|---|---|---|---|---|
| baseline | 6 | 1 | 1.67 | 0.39 | 0 | 0 | 0 (structural) | 0 (structural) |
| adversarial | 4 | 3 | 0 | 1.00 | 0 | 0 | 4 | 3.75 |

`structural` = the baseline arm has no criteria field at all
(`legacySummaryOnly` returns `[]` by construction), so its zero is not a
measurement.

- [x] 🟢 **OBJECTIVE · M · SO 4.2 adversarial summary** — the mechanism works.
  What was tested is the mechanism (field-ordered `responseSchema` +
  `propertyOrdering`), not prompt wording, and Gemini honouring
  `propertyOrdering` is now supported by this run rather than assumed.

- [x] 🟢 **OBJECTIVE · S · Replace the SO 4.4 flag rule** — *done 2026-08-18*
  (`fix/so-4-4-flag-threshold`). `summary-tone.ts` now ships
  `flagged = ratio < 0.75`.
  `flagged = criticalCount === 0` fired **0 times in 10 summaries, in both
  arms**. Every baseline summary scored exactly `criticalCount: 1` — the legacy
  prompt mandates *"3. Critical risks and primary recommendations"*, so every
  baseline summary ends with a risk sentence. **The rule cannot fire against
  the prompt it exists to police.** The baseline summaries are plainly lenient
  (they open *"demonstrates strong market viability"*) with a token risk
  sentence appended, so the bias is positive framing, not absent critical
  language — the instrument tested for the wrong property. Per-call `ratio`
  separates the arms with **no overlap**: baseline `0.33 0.33 0.33 0.33 0.50
  0.50`, adversarial `1.00 1.00 1.00 1.00`, so 0.75 is the midpoint of the gap.
  This is exactly what spec §3 planned — ship uncalibrated, let the run supply
  the distribution.
  **This item's old title said `ratio >= 0.75`, which states the predicate
  backwards** — a high ratio means *more* critical, so flagging the lenient arm
  is `ratio < 0.75`. Read as naming the *balanced* condition it was right;
  read as the flag rule it inverts the objective. Corrected here.
  **Exactly 0.75 is balanced** (strict `<`) — the one place this module does not
  resolve ambiguity toward flagging, because 3-of-4-critical is not the leniency
  SO 4.4 polices and flagging it would train Managers to ignore the flag.
  Unobserved in the run, so a judgement, not a measurement.
  **The old rule is subsumed** (`criticalCount === 0` forces `ratio 0`), so the
  new rule flags a strict superset and trades away no existing detection.
  **Mutation testing changed the tests, not the code:** with only baseline's
  *modal* 0.333 covered, mutating the threshold to 0.5 survived a green suite
  while silently unflagging the **two measured baseline rows at exactly 0.500**.
  The constraining value is the observed one nearest the boundary, not the most
  frequent. 5/5 mutants killed, each verified as landed.
  ✅ **Validated on a held-out run, 2026-08-18** (`results/2026-08-18-threshold-validation.json`,
  9/12 calls, 3 lost to 503). **Baseline 5/5 flagged (flagRate 1.00), adversarial
  0/4 flagged — perfect separation on generations the threshold had never seen.**
  The original defect reproduced independently too: every baseline summary again
  scored `criticalCount: 1`, so the old rule would have fired **0/9** here.
  **Held out is the *generations*, not the documents** — same two startups, same
  prompts — so this rules out resampling and nothing more. **Baseline ratio was
  0.333 on all five calls, zero variance**, so the wide margin to 0.75 reflects a
  very stable prompt structure rather than a demonstrated robustness. The
  informative next test is a *different prompt or third document*, not more reps.
  **Four of six fingerprints changed** — `tone|*` *and* `differentiation|*`, both
  embedding the file text (`summary-fingerprint.js:60-64`), verified against the
  real stored values; `criteria|*` unchanged, so SO 4.2's result gains n.
  ⚠️ **The fingerprint guard is documentary here, not mechanical** — `--merge`
  exists only on `measure-grounding.js`; `measure-summary-bias.js` records
  fingerprints but nothing acts on them.

- [x] 🟢 **OBJECTIVE · M · Surface the SO 4.4 verdict to the Manager** — *done
  2026-08-18* (`fix/so-4-4-flag-threshold`). `GET /startups/all` carries a
  `summaryVerdict` per startup, and one `SummaryToneBadge` renders it in all
  four dialogs a Manager reviews from `/applications`.
  Previously nothing in `frontend/src` read `confidenceStatus`,
  `positive-language-flagged` or `analysis_summary`, and the only two
  `AiRecommendation` queries filter `recommendationKind` `'RNA'` / `'RNS'`, so
  the `analysis_summary` row was never read.
  **The row-only design specified here would have shipped an empty badge.**
  Neon has **zero** `analysis_summary` rows: the persistence path only runs for
  proposals created through `createStartupProposal`, and both demo proposals
  were written directly by `seed-demo-full.js`. So the verdict resolves from a
  recorded row *when one exists* and is otherwise recomputed live from the
  summary text, with `source` shown in the UI. A recorded row always wins over a
  disagreeing fresh reading — it is attributable to a generation run and a fresh
  reading is not.
  **Live-verified end to end**, because neither risk is visible to the suite:
  the `persist: false` property produces **0** schema DDL statements (`main.ts`
  runs `updateSchema()` on every boot) and survives `toJSON()`; both branches
  render correctly in both themes; a temporary `ai_recommendations` row proved
  the recorded+flagged path and was removed.
  **`PendingTab.svelte` deliberately not wired** — it renders these dialogs but
  is imported nowhere. See the 🎯 deletion item in §4.
  **Still open:** no Manager *action* is attached to the flag. (The threshold
  behind it was validated on a held-out run 2026-08-18 — see the item above.)

- [x] 🟢 **OBJECTIVE · M · Rebuild the differentiation guard (metric 3)** —
  *rebuilt 2026-08-19, run 2026-08-20* (`measure/non-saturating-differentiation`).
  **All three parts done.** Result: **`FAIL - uniform`, quotable**, on the first
  full grid this harness has produced (5×5, 10/10 calls, zero degradations) —
  see the run below and `measurement/README.md`.
  ⚠️ **Two different metrics are called "metric 3" in this project.** The
  *grounding* harness's metric 3 is the differentiation **gap** over readiness
  levels (declared unresolvable 2026-08-03, §0 above). This one is the
  overcorrection **guard** over generated summaries. Unrelated; never pooled.
  Originally logged as "the guard did not pass". **The guard itself was the
  defect** — `differentiationTable` decided `separates = (critGap !== 0) ||
  (unmetGap !== 0)`, an exact-inequality test on a mean of 1–3 small integers.
  **Three defects, in ascending order of severity:**
  1. **Saturation** (the originally recorded concern). `criticalCount` ceilings
     at 3 in a three-sentence summary. Calibration run: adversarial early `[3,3]`
     vs mid `[3,3]` — that is the ceiling, not agreement.
  2. **No noise floor.** Validation run passed the adversarial arm on
     `criticalGap −0.33`, produced by **one** early-stage call against a 3-call
     mean. A single call flips the verdict.
  3. **No sign check — the worst of the three.** That −0.33 means the arm
     criticised the *mid*-stage proposal **more** than the early-stage one, the
     opposite of the guard's own rationale. **A PASS could be earned by
     differentiating in the wrong direction.**

  **The deeper finding: both columns are degenerate, for different reasons.**
  `criticalCount` is ceiling-bound. `unmetCriteria` is *structurally* unbounded
  — the prompt says "list **every** unmet criterion", the schema sets no
  `maxItems` — yet its **means coincide**: AgroLink `4,4` vs MediSync `3,5` on
  the calibration run, `4` vs `4,4,4` on the validation run. ⚠️ **These docs
  previously said "exactly 4 on all 8 successful adversarial calls"; that is
  wrong** — corrected 2026-08-19 by reading the two results files. Six of the
  eight are 4, with a 3 and a 5. The column is not degenerate-constant, it is
  **unsigned variance whose means happen to coincide**, which weakens the
  "convergent model behaviour" reading without changing the conclusion: variance
  with no direction still cannot separate arms. What differs, if anything, is
  *which* criteria are cited — and the harness stored `unmetCriteria` as a
  **count only**, discarding the `criterion` / `proposalField` text before it
  reached the results file.

  **Part 1 — done. The count-based verdict was retired, not hardened.** Once
  overlap owns the verdict, hardening a count rule would only make a broken
  instrument stricter. `separates` and the count-derived PASS/FAIL are gone;
  the count columns remain, descriptive only. Cells below `MIN_CELL_N = 2`
  report `underpowered` and can feed no verdict, and each gap now carries a
  `criticalFavours` / `unmetFavours` label (`early` / `mid` / `neither`) so a
  backwards gap is legible without mental arithmetic.

  **Part 2 — done. `lib/field-overlap.js`** stores `unmetCriteriaDetail`
  (criterion, proposalField, whyUnmet — `whyUnmet` kept as the hand-check audit
  trail) and scores **Jaccard overlap of normalised proposal-field sets**:
  `crossOverlap` (early reps × mid reps) against `withinOverlap` (same-startup
  rep pairs, pooled) as an **intrinsic noise floor**, with
  `separation = within − cross`. Normalisation is load-bearing, not cosmetic:
  `proposal_field` is a bare `STRING` in the response schema
  (`ai.service.ts:178`), not an enum, so `historicalTimeline` and
  `historical_timeline` would otherwise count as two fields.
  **Two decisions worth keeping:** a Jaccard of two *empty* sets returns `null`,
  never `1` — the baseline arm cites no fields at all (no criteria field in its
  schema), so scoring `0/0` as perfect agreement would report that arm as
  maximally uniform on the strength of a missing schema field; and unscoreable
  pairs are **dropped** from the means rather than averaged in as 0.

  **The margin is now pre-registered** —
  `docs/superpowers/specs/2026-08-19-differentiation-margin-design.md`, committed
  before any generation it scores. The rule is **complete separation**:
  `min(within-startup pair) > max(cross-startup pair)`, so the two pair
  distributions must not overlap. **No constant** — the same logic that made
  `ratio < 0.75` quotable. Strict `>`, so a **tie FAILS**; `null` pairs are
  excluded; `min`/`max` are over raw pair values, not means.
  **The n bar requires both** `nEarly >= 3 && nMid >= 3` **and** a chance
  reference `1 / C(nCross + nWithin, nWithin) <= 0.001`. Neither alone suffices:
  the chance bar alone admits a lopsided 4×2 grid carrying one mid-side
  within-pair, and the reps bar alone can be satisfied while **null pairs shrink
  the scoreable grid underneath it** — reachable whenever a call returns
  `unmet_criteria: []`, which the schema permits (see the open item below).
  Below the bar the comparison is still reported, as `PASS - not quotable` /
  `FAIL - not quotable`.
  ⚠️ **The chance reference is optimistic and is not a p-value** — it assumes the
  pair values are exchangeable and independent, and they share reps.

  **Both zero-quota prerequisites are done (2026-08-19).**
  1. **`overlapStats` persists the per-pair values.** It returned only means, so
     the pre-registered rule could not have been evaluated from a stored run —
     the same defect that left both 2026-08-18 runs un-rescoreable. Verified on a
     dry run: recomputing `min(within) > max(cross)` from the written JSON
     reproduces the recorded `separated`.
  2. **`--only-arm` on `measure-summary-bias.js`**, matching
     `measure-grounding.js`'s semantics (exact beats prefix; an entry matching
     nothing is a hard error, an ambiguous prefix is refused). Metric 3 is
     scoreable on the **adversarial arm only** — the baseline cites no proposal
     fields, so all its pairs are `null` by construction — and a full run spent 6
     baseline calls that could not contribute. `--only-arm=adversarial --reps=5`
     resolves to 10 cells, verified from real `argv`. Results files record
     `armsRun`, so a filtered file is self-describing rather than looking like a
     run whose other arms all failed.

  **What the two stored runs would have said** under the corrected rule (a
  *rule* correction on the same generations — never quotable as a new result;
  overlap cannot be replayed because the detail was never stored):

  | run | arm | was | now |
  |---|---|---|---|
  | calibration | baseline | `FAIL - uniform` | `n/a - no scoreable field citations` |
  | calibration | adversarial | `FAIL - uniform` | `n/a - no scoreable field citations` |
  | validation | baseline | `FAIL - uniform` | `n/a - no scoreable field citations` |
  | validation | **adversarial** | **`PASS`** | **`n/a - underpowered`** |

  The validation run's PASS is withdrawn on `nEarly=1`, and its `criticalGap
  −0.33` now prints `favours mid` — the backwards direction is visible in the
  output rather than hidden inside an absolute test.

  **Fingerprints:** `differentiation|*` gains `overlapSrc` and moved for **both
  arms against both runs** (correct — the metric's definition changed).
  `criteria|*` is **byte-identical to both stored runs**, so SO 4.2's result
  (4 unmet criteria, 3.75 critical risks) keeps its poolability; `tone|*` is
  identical to the validation run and differs from the calibration run only by
  the pre-existing 0.75 threshold change. Verified by computing current
  fingerprints against both files, not assumed.

  ⚠️ **`measure-summary-bias.js` and `lib/summary-fingerprint.js` had NO tests
  before this** — the measurement suite's 210 tests all cover the *grounding*
  harness, so the harness that produced every published SO 4.2 and SO 4.4 number
  was itself unexercised. 27 tests added here (`field-overlap` 17,
  `summary-differentiation` 8, `summary-fingerprint` 2), which covers the
  rebuilt metric and the fingerprint contract but **not** `toneTable`,
  `criteriaTable`, `validity`, `sourceBreakdown` or `callDescriptors`. Those
  remain untested.

  **Mutation testing: 16/16 killed, and it changed the tests, not the code.** The
  first survivor was `favours` mutating `gap > 0` → `gap >= 0`, uncovered because
  no test exercised a gap of **exactly 0** — the *uniform harshness* case the metric
  exists to detect, which the mutant relabels as differentiating in the expected
  direction. It is also the modal reading in the real data (7 of 8 gap readings
  across both runs are 0). Same shape as the 2026-08-18 lesson: the constraining
  value is the one on the boundary, not the most frequent.

  **3. Run — done 2026-08-20** (`results/2026-08-20-differentiation-overlap.json`,
  10 API requests, **10/10 succeeded**, zero degradations, first full grid:
  5 early / 5 mid, 25 cross pairs, 20 within).

  | statistic | value |
  |---|---|
  | `crossOverlap` | 0.303 (range 0 – 0.500) |
  | `withinOverlap` | 0.612 (range 0.125 – 1.000) |
  | `separation` | +0.309 |
  | chance reference | 3.2e-13 |
  | **verdict** | **`FAIL - uniform`**, quotable |

  **The prediction was right in outcome, wrong in mechanism.** FAIL was
  predicted *because* cross-overlap would be high (0.35–0.65) and separation
  small (0.05–0.25). Cross-overlap came in **below** that band and separation
  **above** it — the arm differentiates more than predicted.

  **What failed is the noise floor, not the signal.** Cross-overlap never exceeds
  0.5, so the arm never cites more than half the same fields for both startups.
  Complete separation fails on a single *within* pair at 0.125. Split by startup:
  **AgroLink 0.800, MediSync 0.424** — the arm cites the same four fields for
  AgroLink nearly every time (reps 0/1/2 **identical**) and wanders on MediSync.
  So the `- uniform` label misdescribes this instance. **Pooling the within-startup
  floor across both documents hid that one is stable and the other is not.** A
  per-startup floor would have separated them — recorded as an observation only,
  since re-scoring this run under it is the post-hoc move the pre-registration
  forbids.

  **The positive result: the instrument is not degenerate.** The pre-registered
  "field identity is too coarse" failure mode required `crossOverlap > 0.5` **and**
  `separation < 0.1`; neither holds. Field overlap carries real signal, unlike the
  count columns it replaced — which stayed degenerate here too (`criticalGap` 0
  favours neither, `unmetGap` −0.2 favours mid).

  **Stability came in below prediction:** `withinOverlap` 0.612 against a predicted
  >0.7, and **bimodal** rather than uniformly mid. The model is less deterministic
  on MediSync than temperature 0 implies.

  **Two fingerprint-verified n gains.** `criteria|adversarial` `82fc2961c7ff`,
  identical to both prior runs → SO 4.2 gains 10 calls (**3.9** mean unmet
  criteria, **3.2** critical risks, against 4 / 3.75 at n=4).
  `tone|adversarial` `e6304665e036`, identical to the validation run → **0/10
  flagged, ratio 1.00 on all ten**, a third confirmation that `ratio < 0.75` does
  not fire on the arm that is behaving.

  **Next, if metric 3 is pursued further:** a *separately* pre-registered rule
  with a **per-startup** noise floor, scored on new data. This run supplies the
  first observed overlap distribution to design it against — but calibrating on
  this run and reporting the fit as a result is exactly the forbidden move.

  The precedent that motivated the guard stands: `gemini-2.5-flash-lite` read as
  lenient but was floor-bound and blind, and the real defect was differentiation.

- [ ] ❓ **OPEN · `propertyOrdering` enforces sequence, not substance.**
  `unmet_criteria: []` is a valid response — `required` requires the key, not a
  non-empty array — and nothing cross-checks the summary against the criteria.
  A model could emit empty findings then a glowing summary. The tone check is the
  only guard against that.
  ⚠️ **This item used to end "and it is the one that goes nowhere" — stale since
  2026-08-18**, when `SummaryToneBadge` put the verdict in all four Manager
  dialogs. The guard is now *visible*; what it still lacks is an **action**
  (see the SO 4.4 row in the objectives table). Corrected 2026-08-20.

- [x] ✅ **NOT A BUG · The literal-JSON-`null` silent degradation does not
  exist** — *diagnosis refuted 2026-08-20 by probe, no production change made.*
  This item claimed `analysisSummarySchema.nullable()` let a literal `null`
  parse successfully, return `null`, and degrade to legacy "costing 2 calls
  instead of 3 and emitting no failure metric", with `notes.source === 'legacy'`
  as its only trace. **Measured, all three claims are false:**

  | model returns | calls | source | failures recorded |
  |---|---|---|---|
  | bare `null` | **3** | `legacy` | `no_json`, `no_json` |
  | `{"result": null}` | **3** | `legacy` | `schema_invalid`, `schema_invalid` |

  **The null branch is unreachable at runtime.** `extractJsonPayload` requires a
  `{` or `[` **and** a matching closer, so a bare `null` never reaches
  `safeParse`; and a payload that *does* start with a brace can never
  `JSON.parse` to `null`. **`.nullable()` is a compile-time accommodation, not a
  runtime permission** — `callAiExpectJson<T>` pairs `schema: z.ZodType<T>` with
  `fallback: T`, so passing `fallback: null` requires `T` to include `null`. It
  was read as the latter.
  **Consequence for a claim elsewhere:** "its only trace is `notes.source`" is
  wrong — two `recordFailure` rows accompany every degradation. `source` is
  still load-bearing, but for the *validity gate* (schema vs rate-limit
  degradation), which is a different and valid reason.
  **Pinned by two tests** in `ai.service.spec.ts`, because the silent
  degradation *would* become real if `extractJsonPayload` were relaxed to accept
  bare scalars. Mutation-verified: making that change kills the bare-null test.
  ⚠️ **The first mutation attempted was semantically inert** — disabling the
  guard makes `'null'.substring(-1, 0)` return `''`, still falsy, still
  `no_json`. It landed textually and changed nothing, and reported SURVIVED.
  **Asserting a mutation landed in the file is necessary but not sufficient;
  confirm it changed behaviour.**

- [ ] 🧹 **DEBT · S · `measurement/tests/demo-proposals.test.js` asserts on
  source text, not behaviour.** It regex-matches the `.ts` file rather than
  importing `toApplicationDto`, so a `title:` inside a comment satisfies it and
  a changed *value* is undetectable. `pnpm test:measurement` baseline is **210**
  (some docs said 207).

- [ ] ❓ **OPEN · SO 5.3's premise is false in the code.** It describes the
  summary as generated "from URAT answers". No AI call reads `UratQuestionAnswer`
  — the summary is built from the capsule-proposal DTO. Since 2026-12-07 (PR #71)
  the Manager reads the answers in the review dialog, and their count breaks
  ranking ties (PR #72); the summary still ignores them.
  Out of scope; recorded so it is not discovered during a demo.

### Spec mismatch — resolved as documentation

- [x] ✅ **OBJECTIVE · S · Scored dimensions vs the specification** — confirmed 2026-07-28; the repo's own `docs/SDD.md` was the thing that was wrong.
  The source documents (proposal PDF + the team's SRS/SDD, held outside this repo) specify **five** dimensions: TRL, MRL, **RRL**, ARL, ORL. No IRL. The code scores six, the extra being Investment.
  `docs/SDD.md` had claimed six including IRL — matching the code rather than the source — so that 19/18-line summary pair was **deleted** rather than corrected: a short in-repo summary that quietly disagrees with the source on the first fact a reviewer checks is worse than no summary.
  **Decision still open in principle:** align the code to five dimensions, or amend the real documents to a six-dimension model and justify Investment's inclusion. A panel comparing the SDD to a live demo will see the mismatch.

- [x] 🟢 **OBJECTIVE · M · Sector-aware composite weights (2b)** — *done 2026-08-04*
  New `weight_profiles` table (`sector?`, `businessModel?`, `weights` json) + `WeightProfileService.resolve()`'s four-step cascade ending at `DEFAULT_WEIGHTS`, `Startup.sector`/`.businessModel`, six scored dimensions, three seeded profiles. Shipped with the ÷9 clamp fix in §3.
  **Correction to this item's original instruction.** It said to read weights from `TierConfig`. That was the wrong axis and was **not** done: `TierConfig.weights` was keyed per **tier**, so a startup crossing a boundary would have its weight vector swapped underneath it and the composite could *fall* as a dimension improved. The column was **deleted**; `/admin/tiers` now edits label and threshold only.

---

## 1. Security issues

### P0

- [x] 🔒 **SEC · S · Remove the hardcoded JWT secret fallback** — *fixed 2026-07-27*
  Both call sites go through `requireJwtSecret()` (`backend/src/auth/jwt-secret.ts`), which throws at boot. The frontend's matching fallback is gone too, checked at **module scope** — putting the throw at the point of verification would have been useless, because that code sits inside a `try` whose `catch` redirects to `/login`, so a misconfigured deployment would have presented as "your password is wrong". The old `||` also treated a whitespace-only secret as valid; `requireJwtSecret` trims.

- [x] 🔒 **SEC · M · Guard the coaching core** — *fixed 2026-07-27*
  Class-level `JwtGuard` on `rna`, `rns`, `initiative`, `roadblock`, `chat-history`, `readiness`, `progress`, `elevate`, `ocr`; `JwtGuard + AdminGuard` on `ai/metrics` and `ai/baseline` — `POST /ai/baseline/update` rewrites the distribution score normalization (4c) measures against.
  **The scope was wider than this item recorded** — it named 4 controllers; 11 were unguarded.
  **Verified live:** all 11 return 401 with no credentials and authenticate under both a Bearer header and an `Access` cookie.

- [x] 🔒 **SEC · S · Un-comment the guard on chat history** — *fixed 2026-07-27*

- [x] 🔒 **SEC · S · Guard the file-upload endpoints** — *fixed 2026-07-27*
  `JwtGuard` on `upload.controller.ts`, covering the new presign routes. `test-connection` no longer echoes raw SDK error text naming the bucket and endpoint. Verified live: all three routes 401 unauthenticated.
  **Correction:** this item previously claimed there was no file-type or size validation. Wrong — `validateFile()` already enforces a 10 MB cap and an 8-entry MIME allowlist before the object is written. The real gap was authentication only. Note the allowlist trusts client-supplied `file.mimetype`, so it stops honest mistakes, not a determined uploader.

- [x] ✅ 🔒 **SEC · S · Production cookie policy** — *resolved 2026-08-25 (PR #37), and the diagnosis recorded here was wrong*
  This item said the fix was `sameSite: 'none'; secure: true`. **It is not, and that change was measured to do nothing.** The `Access` cookie is set by SvelteKit and scoped to the *frontend's* host; a browser selects cookies by **destination** host, so a cookie held for `launchup-enhanced.vercel.app` can never be sent to `launchup-4w6d.onrender.com`. Different registrable domains cannot share a cookie. `SameSite` only governs a cookie that already matches.
  **Why it looked like a SameSite problem:** locally both apps are `localhost` and **cookies ignore ports**, so the domains match and SameSite is genuinely the only obstacle. The one thing separating the two apps in development is the one thing the cookie layer ignores.
  **Fix shipped:** a same-origin proxy at `routes/api/[...path]/+server.ts` swaps the cookie for the `Authorization: Bearer` header the API already accepts. axios `baseURL: '/api'` (19 callers), 49 direct fetch sites across 16 components rewritten, `getData` de-prefixed. The 13 `.server.ts` files are unchanged — they hold the token already. `sameSite` is back to `'strict'`, which is now correct **and stricter than the state that shipped**. CORS ceases to apply to browser traffic entirely.

### P1 — before any real deployment

> **Deferred (2026-08-07)** except the 🎯 item below. IDOR is the judgement call — see **Capstone triage**. The rest are real pre-deployment work that a capstone demo does not reach.

- [ ] 🔒 **SEC · M · Stop shipping the raw JWT to the browser** — *found 2026-08-25*
  `getData(url, access)` (`lib/utils.ts`) takes the token from `data.access`, so **it is serialised into the page payload the browser receives**. Any XSS reads it straight out of hydration data without needing cookie access — which substantially defeats the `httpOnly` cookie the rest of the auth design rests on.
  Also returned by `(app)/apply/+page.server.ts`'s `load` (found 2026-09-30).
  **Now cheap to fix:** the `/api` proxy reads the cookie itself and overwrites the header, so the argument is dead weight. Drop `data.access` from `(app)/+layout.server.ts` and the parameter from ~40 call sites.

- [ ] 🔒 **SEC · M · Add ownership checks to startup detail endpoints (IDOR)** — *judgement call, see triage*
  ⚠️ **Raised by deployment (2026-08-25):** this and the admissions item below are no longer behind localhost. Both are reachable from a public URL by any authenticated user.
  `startup.controller.ts:135-137` (`GET /startups/:startupId`) and every sibling route are `JwtGuard`-only. Row-level filtering exists **only** in the list endpoint (`StartupService.getStartups()`).
  **Why it matters:** any logged-in founder can read any other startup's full record — capsule proposal, members, waitlist messages — by changing the id in the URL.
  **Fix:** a reusable guard or service helper asserting the requester owns / is a member of / mentors the startup, unless Manager. **Done for the startup module 2026-09-04** — `canAccessStartup` (`startup/startup-access.ts`) is that helper, applied through `assertCanAccessStartup` to twelve routes covering every per-startup read and the capsule-proposal write; `/all` and both rankings moved to `AdminGuard`. Live-verified across all three roles. **Still open elsewhere:** the per-startup reads in `rna`, `rns`, `initiative` and `roadblock` are unguarded, and the generalized `RolesGuard` + `@Roles(...)` decorator was not built — this is a service-level assertion, not a guard.

- [x] ✅ 🔒 **SEC · S · Restrict the admissions endpoints to Manager** — *done 2026-11-03 on `feat/srs-small-requirements` with `AdminGuard`; see the SRS priority section*
  `POST /startups/:id/approve-applicant`, `PATCH /:id/waitlist-applicant`, `POST /:id/appoint-mentors`, `PATCH /:id/change-mentor`, `PATCH /:id/mark-complete` are all `JwtGuard`-only (`startup.controller.ts:30`).
  **Why it matters:** any authenticated founder can approve their own application, assign themselves a mentor, and mark themselves complete. The UI hides these; the API doesn't.
  **Fix:** a `RolesGuard` + `@Roles(...)` decorator — generalize `AdminGuard` rather than copying it.

- [ ] 🔒 **SEC · S · Guard the remaining unauthenticated modules**
  ⚠️ **Probably already done** — the P0 guard fix above names exactly these six controllers (`readiness`, `progress`, `elevate`, `ocr`, `ai/baseline`, `ai/ai-metrics`) and was live-verified 2026-07-27. Confirm and close rather than re-doing.

- [x] ✅ 🔒 **SEC · S · Delete the raw-SQL debug endpoints** — *done 2026-08-22*
  `GET /startups/debug-evals` (`startup.controller.ts:66`) and `GET /admin/tiers/check-evals` (`admin.controller.ts:130`) both ran the same hand-written SQL through `em.getConnection().execute()`, reaching into a private member by bracket access. The first was reachable by any logged-in user and dumped every startup's composite score and tier label.
  Both deleted. Re-verified before removal: no caller in `frontend/src`, `backend/src` or `backend/measurement`.

- [ ] 🔒 **SEC · S · Align cookie lifetime with token lifetime**
  Cookie `maxAge` = **5 hours** (`(auth)/login/+page.server.ts`, mirrored in `(auth-manager)/manager-login/+page.server.ts`) vs JWT `expiresIn: '24h'` (`auth.module.ts:19`). The token stays valid for 19 hours after the browser stops sending it, so a leaked token outlives the visible session. See the matching bug in §2.

- [ ] 🔒 **SEC · S · Fix `@GetUser('sub')`, which silently ignores its argument**
  `auth/decorator/get-user.decorator.ts:5-7` returns the whole `request.user` regardless of the key passed, so `updateProfile(userId, …)` (`user.controller.ts:33`) receives a full `User` entity, not a number. It works only because MikroORM coerces an entity to its PK inside a filter.
  **Fix:** `return data ? request.user?.[data] : request.user`, and correct the call site — `sub` is not a property of `User`, so it should be `'id'`.

- [x] ✅ 🔒 **SEC · S · Reconsider client-side role checking on the manager login** — *done 2026-09-04*
  The old `(auth-admin)/admin-login/+page.server.ts` base64-decoded the JWT payload and rejected non-Admins without verifying the signature. Both login actions now verify with `jose` through `frontend/src/lib/server/auth.ts`, sharing `hooks.server.ts`'s secret.

---

## 2. Broken functionality

- [ ] 🐞 **BUG · S · The proposal-reading prompt tells Gemini to invent missing fields** — *found 2026-12-07*
  `getCapsuleProposalInfoFromImage` (`ai.service.ts`, the Vision path for images and scanned PDFs) says "Extract or intelligently infer ALL of the following fields", "NEVER leave any field as an empty string", and for objectives, scope and methodology "generate reasonable" content when absent. That is a written instruction to hallucinate, and it explains the invented fields the `supportRatio` item measured. Fix the prompt (empty when not on the page) before any 3c accuracy run; the field badges cannot catch what the prompt asks for.

- [ ] 🐞 **BUG · S · The calculator's level formulas** — *found 2026-12-07, pre-existing*
  `calculatorLevels()` (`startup/calculator-levels.ts`, moved unchanged from `StartupService` in PR #71). Technology: stages 1–3 all give level 1, so levels 2 and 3 never occur; from level 6 up only Product Development and Definition count, so Technology stage 1 with Product Development 5 gives 9. Commercialization: level 2 needs Team at exactly stage 2 (`team === 2`), so a stronger team scores lower. Since 2026-12-07 the technology level ranks pending applications and shows on their cards; the commercialization level is shown and used nowhere. Not in the papers, so decide whether to fix the thresholds or drop the formulas.

- [ ] 🐞 **BUG · S · Another startup's URL shows an empty form, not a refusal** — *found 2026-12-06*
  A founder or mentor opening `/startups/<id not theirs>/overview/general` gets an empty, editable-looking form. The API is correct (403); the page renders no access message. Seen on startup 2 and 65.

- [x] ✅ **BUG · A failed proposal upload saved an empty proposal, with no way to add it later** — *found and fixed 2026-10-01 (`fix/empty-capsule-proposal`, `feat/capsule-proposal-reupload`)*
  Every field became "Pending AI Generation": the Manager reviewed it, the SO 4.2 summary described it, RAG indexed it. The wizard now offers typing and gates Next on a complete proposal; the action refuses placeholders. Later edits clear a Pending/Waitlisted summary and refresh the RAG row; "Upload new version" re-extracts a file on the Capsule Proposal page. ⚠️ **Owed:** John's test on the deployed server.

- [x] ✅ **BUG · AI generation showed testers "Internal server error"** — *reported by testers, fixed 2026-10-30 (`fix/generation-ai-errors`, merged and pushed `ab93619`)*
  Not a code fault: since 2026-10-02, 73 of 143 runs failed, all Gemini **429** (quota, 37) or **503** (busy, 35) bar one network drop. RNA, RNS, Initiatives and Roadblocks had no retry or mapping, so either reached testers as a bare 500. `withAiRetry` (`ai/retry-transient.ts`) retries a 503 twice, never a 429, and returns a readable 503 the pages already toast. `AiService` untouched — the summary-bias harness drives it. Verified on the real DI graph against Neon with Gemini's client throwing the verbatim errors: 429 → 1 call, quota message; 503 → 3 calls, busy message; the run row keeps the raw error as `cause`. Does not reduce 429s — see §5's quota items.

- [x] ✅ **BUG · A saved rating needed a reload to show** — *reported by testers, fixed 2026-10-30 (`fix/readiness-rating-refresh`, merged and pushed `ab93619`)*
  Three causes, one of them missed by the first diagnosis. (1) `tierOf` took the *last* of a startup's evaluations, but the API returns them unordered — AgroLink's 187 rows put an old "Early" last while the newest read "Developing" — so the header tier was close to arbitrary; it now takes the newest by id, which also fixes the Startups cards. (2) The stored tier only moves when `/readiness/score` runs, which only the dashboard did on mount. (3) The query client caches for an hour with no focus refetch (`routes/+layout.svelte`), so every other view kept its copy. `lib/readiness-refresh.ts` re-scores and invalidates those queries after a rating; the Assessment card updates when the save returns. Live: label 359 ms after Rate, header Developing → Early in 1.8 s with no reload, Revise flow consistent, AgroLink's levels restored afterwards.

- [x] ✅ **BUG · A failed generation still renumbered the board** — *found and fixed 2026-10-30 (`fix/renumber-after-generation`, `fix/initiative-numbers-after-generation`, merged and pushed)*
  Worse than recorded: Next steps shifted twice (page and server) before the AI call, so successes left gaps too, and Initiatives shifted every startup's rows. The server now shifts after the AI call by what it created, Roadblocks' page likewise, and Initiatives renumbers per step right after generating. Live on Next steps only; Initiatives and Roadblocks unit-tested.

- [ ] 🐞 **BUG · S · The wizard's "Startup name" field is ignored** — *found 2026-10-01, pre-existing*
  `StartupService.create()` sets `startup.name = dto.title`, the proposal title; the wizard's `startup_name` is only a fallback title in the action. Decide which name a startup should carry before changing it — list pages and the Manager dialogs show `name`.

- [x] ✅ **BUG · Application wizard saved nothing, and its answers never saved at all** — *found and fixed 2026-09-30 (`fix/startup-wizard-submit`, merged `ba770ab`, deployed)*
  The SO 4.2 summary ran inside the create transaction, so a Gemini 503/429 rolled back the application, and the `/startups` error toast was commented out. Separately, `/startups/apply` returned no id, so the 18 URAT and 7 calculator answers were posted with `startupId: undefined`. Summary now runs after commit and is left pending on failure; Managers generate it via `POST /startups/:id/analysis-summary`. See `SESSION_NOTES.md` 2026-09-30.

- [x] ✅ **BUG · `/apply` form submitted nothing** — *found and fixed 2026-09-30 (`fix/apply-submit-url`, merged `f7eb460`)*
  Server action used `$lib/axios`, whose `baseURL` became the relative `/api` in `5a453d2`; Node threw "Invalid URL" and the page dropped the error.

- [ ] 🐞 **BUG · S · SO 4.4 may flag a critical summary as "Predominantly positive"** — *seen 2026-09-30, unconfirmed (n = 1)*
  Run 100 (`gemini-3.5-flash-lite`), a summary opening "The proposal fails to provide actionable information…", was recorded as `positive-language-flagged`; the next generation read Balanced. Check `analyzeTone` against that text and the production model before a demo — it is the badge a Manager acts on.

- [x] ✅ **BUG · Kanban cards only dropped on part of a column** — *found and fixed 2026-09-26 (`fix/kanban-drop-target`, merged to local `master` `d08863d`)*
  The dnd zone was only as tall as its cards, so a short column rejected drops over most of its visible area — including a card returning to the column it just left. The zone now fills the column body (`kanban-new.svelte`, `column.svelte`). Also: renumbering is awaited before the refetch, and Roadblocks/Initiatives renumber once per drop instead of twice. Live-verified on RNS and Roadblocks; John confirmed. Initiatives' identical change not dragged — no items on MediSync.

- [x] ✅ **BUG · Refine chats: a busy Gemini showed "API Error: 500", and any message rewrote the item** — *found and fixed 2026-09-26 (`fix/refine-chat-ai-busy`, `fix/refine-chat-non-instructions`, merged to local `master` `d08863d`)*
  Not mentor-specific: every failed refine run in `ai_generation_runs` was Gemini **503 "high demand"**. The four refine calls now retry a 503 twice and return a readable 503; 429 is never retried; the run log records the upstream error as `cause`. Separately, all four prompts treated a message naming no field as "refine everything" — a shared rule (`ai/refine-chat.ts`) now makes a greeting, test or question change nothing, and "Here's my suggestion…" renders only for a real rewrite.
  ⚠️ **Owed:** a live check that a real request ("Make it shorter") still rewrites — three attempts hit Gemini 503s. "bro" verified live.

- [x] ✅ **BUG · Eleven more state variables were plain `let` in runes components** — *found 2026-09-17, fixed 2026-09-18 (`fix/non-reactive-state`, merged `2870e9e`)*
  Same defect as the Applications dialog: reassigning them never re-rendered. All eleven now use `$state(...)` — `admin/ocr-documents`, `admin/tiers`, `admin/ai/bias-audits`, `overview/elevate`, `landing/Header`. `svelte-check` warnings **22 → 11**, none of this class left; errors unchanged at 113.
  **Fixing them exposed a second defect, fixed in the same branch:** `overrideBiasAudit` returned the audit without `populate: ['startup']`, so the row rendered "Startup #Unknown" once the list actually re-rendered. Stored data was never wrong. Test-first, 380/380 backend, proven read-only on the real ORM.
  ⚠️ **Claude verified only the landing header** (scroll event with `window.scrollY` stubbed, fixed vs stashed original). Tiers, AI Bias and Elevate are John's to click through.

- [x] ✅ **BUG · S · The landing header's blur never fires from real scrolling** — *found 2026-09-18, closed 2026-10-30 (`design/landing-taste-pass`)*
  The window `scroll` listener is gone: the active nav link now comes from an IntersectionObserver on the sections, which fires whichever element scrolls. Verified live in the pane (How it Works lit after scrolling to it). Original diagnosis kept below.
  `landing/Header.svelte` listens for `scroll` on `window` and reads `window.scrollY`, but `/` scrolls inside a container, so the window never moves (`document.documentElement.scrollHeight` is 1). The `$state` fix makes the header update when a scroll event does arrive; nothing delivers one. Attach the listener to the scrolling container, as `shared/header.svelte` already does via its `scrollContainer` prop.

- [x] ✅ **BUG · Three UI defects John reported** — *found and fixed 2026-09-17, merged `331851d`, deployed 2026-09-18*
  **Avatar menu locked the page:** desktop and mobile `DropdownMenu`s shared one `bind:open`, so both opened and the hidden one's modal lock stuck on `body`.
  **Manager could not open application details:** the dialog's state was plain `let` in a runes component.
  **No overview for unqualified startups:** every non-QUALIFIED card linked to the `/pending` placeholder, which hides the nav (completed startups too). Pending/waitlisted now open `overview/general` with an Overview-only nav and a banner; `qualificationStatus` comes from `startups/[id]/+layout.server.ts`.
  ⚠️ The Manager-side fixes were not clicked through by Claude; see `SESSION_NOTES.md` 2026-09-17.

- [x] ✅ **BUG · Readiness dimension order — settled against the specification and unified** — *found 2026-09-07 by John, fixed 2026-09-07 (`fix/readiness-dimension-order`)*
  **The SDD was read, and the apply flow was the thing that was right.** The SRS §1.2, the SDD §2.2 and the proposal all list the dimensions **TRL, MRL, RRL, ARL, ORL** — ten-plus occurrences, no variation, including the SDD's own `urat_questions.dimension` column definition. (The §1.3 acronym lists in both documents are **alphabetical** and are not evidence of order.) Regulatory is third.
  **It was worse than recorded: eight declaration sites, four different orders.**

  | Site | Was | Visible |
  |---|---|---|
  | `Application.svelte:71` steps + `:280` markup | T M R A O I ✅ | apply wizard |
  | `Pie.svelte:5`, `BarChart.svelte:7` | T M R A O I ✅ | charts |
  | `readiness-type.enum.ts` → `DIMENSION_ORDER` → `GET /readinesslevel/rubrics` | T M **A O R** I | rubric guide |
  | `utils.ts getReadinessTypes()` → assessment page + 2 RNS dropdowns | T M **A O R** I | yes |
  | `assessment-questions.ts` URAT seed bank | T M **A O R** I | no — filtered by name |
  | `readiness-baseline.ts READINESS_TYPES` → readiness-level tabs | T **A M** O R I | yes |
  | `utils.ts ReadinessType` enum | T M A **R O** I | no — type-only |

  **Fixed by making one source canonical per app**, not by patching seven lists: the backend enum (`DIMENSION_ORDER` and the rubric endpoint already derived from it), and a new `frontend/src/lib/readiness-dimensions.ts` that the other three frontend sites now import. `getReadinessTypes()` keeps its original ids **pinned by name rather than derived from position**, so a future reorder cannot silently remap them — nothing reads `id`, both consumers select on `name`.
  **Presentation only.** No stored value changes; `startup.service.ts:1429` and the corpus specs are keyed lookups or `.sort()`ed, so neither is order-sensitive. The URAT seeder is guarded on emptiness, so the reordered bank changes nothing on an existing database — only a fresh one.
  **Verified:** backend **375/375**, `svelte-check` **113 errors / 15 warnings**, both identical to `master` measured on the same machine (the "14 warnings" in older notes is stale). Live against Neon, `GET /readinesslevel/rubrics` returns all 54 rows as Technology → Market → Regulatory → Acceptance → Organizational → Investment; the four frontend sources were read out of the running Vite module graph and all agree.
  ⚠️ **Not fixed here, and each is its own decision:** the SDD calls ARL **"Adoption** Readiness Level" while the code says "Acceptance" everywhere — including as a stored `readinessType` value and in the RAG corpus keys, so that rename carries a data migration. And **IRL is not in the specification at all** (see §0); keeping Investment last is a superset of the spec order, which is why it does not block this.

- [ ] 🐞 **BUG · M · `supportRatio` cannot separate grounded from invented fields** — *measured 2026-09-05; the false claim removed 2026-09-07 (`fix/field-confidence-claim`), the metric still open*
  **Narrowed, not closed.** The UI no longer says "Verified" about anything. The threshold is unchanged at 0.5, but read directionally the measurement licenses only the negative claim — below the line no grounded field was observed, at or above it 18 of 26 invented fields also land — so the states became `unsupported` / `unverified` / `failed` and only `unsupported` ("Not on the page") asserts anything. **No longer demo-visible:** a reviewer uploading a sparse page now sees neutral badges and one amber warning, not green endorsements.
  **Also deleted in that branch:** `getReviewStatus` in `ProjectDetails.svelte`, the pre-2026-08-22 `length < 40` rule that was still tinting every field card green because the card tone never followed the backend fix.
  **What remains open is the metric itself**, and the warning below still stands in full — do not "fix" it by raising the number.
  Not a guess any more. Across 80 labelled observations on 10 real handwritten
  pages, the shipped 0.5 has **specificity 30.8% — 18 of 26 fields the page
  never supported render as green "Verified"**. The extraction prompt *orders*
  the model to invent absent fields, so this is the layer that exists to catch
  that behaviour failing to catch it, in production, today.
  ⚠️ **Do not "fix" this by raising the number.** The pooled sweep's best
  (0.7879) passes the pre-registered gate but the confound-free arm fails it,
  and the per-field means show why: an *invented* `scope` scores 0.632 while a
  *grounded* `methodology` scores 0.575. `supportRatio` has a field-dependent
  baseline — `title` reuses page words verbatim, `methodology` is written in the
  model's own register whether grounded or not — so **a single global threshold
  compares quantities that are not comparable.** Raising it trades one wrong
  number for another and would cost every grounded `methodology` a green badge.
  **Per-field thresholds are the obvious hypothesis and are untested** — only
  `scope` and `methodology` carry both classes here, and fitting on this run
  then reporting the fit is the forbidden move. Needs its own pre-registered
  design on new data. Full result and per-field table in `measurement/README.md`.
  **Decide before submission**, and note it is visible in the demo: a reviewer
  who uploads a sparse page sees green badges on invented content.

- [x] 🐞 **BUG · S · The vite dev proxy shadowed the same-origin `/api` route** — fixed 2026-08-25 (`a2d5435`)
  `vite.config.ts` proxied `/api` to port **3001**; the backend serves **3000**, and vite's `server.proxy` runs ahead of the SvelteKit handler — so **every client-side API call ECONNREFUSED and 500'd in dev**. Left behind by `5a453d2`, the commit that added `routes/api/[...path]/+server.ts`. This is why last session's "confirm the proxy in the browser" could never have passed locally.
  **Repointing it to 3000 would have been the wrong fix:** the proxy forwards straight to Nest and skips that route's cookie-to-Bearer swap, so calls passing an explicit token via `getData(url, access)` would work and every cookie-reliant call would 401 — a half-fix that looks green. Deleting the block was the fix. Verified with nothing listening on 3001: RNA and RNS both load, all `/api/*` return 200, zero console errors.

- [x] 🎯 **DEMO · BUG · S · A Gemini 503 degraded into confident garbage** — fixed 2026-08-22
  Observed live. Gemini Vision returned **503 UNAVAILABLE** (the model busy — *not*
  429/quota); the `catch` swallowed it, Tesseract mangled the handwriting, a second
  call extracted fields from the mangling, and **two of those fields rendered as
  green "Verified" badges**. Measured: `solution_description` scored a support
  ratio of **1.00** against the garbage it was extracted from.
  **Three fixes, all tested.** (1) `field-confidence.ts` now takes a required
  `EvidenceSource`; on the `derived` path — fields extracted *from* the text they
  are scored against — nothing may exceed `low`, because the comparison is
  circular. Required, not defaulted: a default of `vision` would let a forgotten
  argument silently restore the bug. This also covers the **PDF path**, which was
  circular for the same reason. (2) `ai/retry-transient.ts` retries a 503 (3
  attempts, 2s/4s — the harness's 15s/30s would be felt on a ~200s upload) and
  **never** retries a 429; ported from `measure-grounding.js`, which has had it
  since 2026-08-03. The harness was more robust than the app it measures. (3) A
  service failure now raises `ServiceUnavailableException` instead of degrading,
  the controller passes `HttpException` through rather than rewrapping it as a
  500, and **no `ocr_documents` row is written** — the old frontend copy told the
  user "the image quality check failed… re-upload a clearer image", which for a
  503 is advice to re-photograph a perfectly good page.
  Classifier pinned by a regression test holding the SDK's **verbatim** error.


- [x] 🎯 **DEMO · BUG · S · URAT and calculator steps rendered blank** — fixed 2026-08-22
  `urat_questions` and `calculator_questions` held **0 rows** on Neon. The 18 URAT
  and 35 calculator questions existed only inside `AppService.generateUratQuestions`
  / `generateCalculatorQuestions`, whose sole callers were three `@Post` endpoints
  in `app.controller.ts` that were **all commented out**. Nothing seeded them at
  boot, so they vanished in the 2026-07-26 wipe and were never restored —
  `seed-demo-full.js` covers the readiness grid and proposals, not these.
  **Silent by construction:** both endpoints answered `200` with `[]`, so the
  components rendered an empty list with nothing logged and nothing to catch.
  Fixed by extracting the banks to `src/assessment-questions.ts` and seeding them
  on boot via `src/seed-assessment-questions.ts`, guarded on emptiness so repeated
  boots cannot duplicate them (the original loop had no guard — running it twice
  gave 36 URAT questions). The superseded generators and dead endpoints were
  deleted rather than left as a second copy to drift. Verified live: endpoints
  return 18 and 35, and the flow renders 18 textareas in the browser.
  **Limit:** the guard is emptiness, so it will not repair a *partial* deletion —
  deliberate edits to question text are not clobbered, which is the trade wanted.

- [x] 🔒 **SEC · S · `readinesslevel` controller has no guard** — *fixed 2026-09-07 (`fix/guard-readinesslevel-controller`)*
  **Four** routes, not three — `/criterion` too. Guard moved to the class; the 8 redundant per-method decorators removed. The spec asserts the whole handler set, so a route added later without a guard fails there too.
  ⚠️ **The risk recorded below is stale and did not materialise.** It predates the same-origin proxy: `routes/api/[...path]/+server.ts` swaps the httpOnly `Access` cookie for a Bearer header, so the bare fetches in `Application.svelte` have been authenticated since `5a453d2`. Verified: 200/18 rows through the proxy; anonymous, `/apply` is 302d to `/` by the `(app)` layout before the component mounts.
  Found while diagnosing the above. `@Controller('readinesslevel')` carries no
  class-level `@UseGuards`, so `/readinesslevel/urat-questions`,
  `/calculator-questions` and `/readiness-levels` answer **unauthenticated**
  (verified live with curl, no token). `Application.svelte` calls them with a bare
  `fetch` and no credentials, so guarding it will break the application flow
  unless the caller is fixed in the same commit — the same trap PR #15 hit with
  two other dialogs. One of §1's "remaining unauthenticated modules".

Each verified by reading **both** sides of the call.

> **Deferred (2026-08-07)** except the three 🎯 items. The deferred ones are real breakage on paths a capstone demo does not have to touch — but they are breakage, so they keep their full diagnosis.

- [x] ✅ 🐞 **BUG · M→S · Readiness-level rubric submission posted to two endpoints that don't exist** — *deleted 2026-08-22. The route claims were true; the impact claim was false.*
  **Confirmed:** `+page.server.ts:64`/`:78` posted to `/readiness-level-criterion-answers/bulk-create/` and `/startup-readiness-levels/bulk-create/`, neither of which exists among the 21 controller prefixes, and redirected to `/mentor/startups/qualified/:id` with no `mentor/` route directory present.
  **Refuted:** this item called it *"the mentor's core task and the gate for the entire coaching chain"*. **The action was unreachable.** SvelteKit fires a form action only on a POST to the route; `+page.svelte` is 431 lines and contains **no `<form>` element at all**, nothing POSTs to the page route, and the two phantom URLs appear nowhere else in `src/`. The mentor's rating flow has been going through `submitBaselineScores()` (`+page.svelte:204`) → `POST /readinesslevel/startup/:id/rate`, a real route whose service upserts `StartupReadinessLevel` rows (`readinesslevel.service.ts:227-240`).
  **Fourth refuted diagnosis on this project** (after the assertion classifier, SO 4.4's predicate direction, and the literal-`null` bug). The pattern producing them: the recorded symptom is real, and the *reachability* of the code carrying it was never checked.
  Also removed the orphaned `let form: HTMLFormElement` at `+page.svelte:241` — the vestige of the deleted `<form>`, declared and never bound.
  **A latent second defect, now moot:** `throw redirect(302, …)` sat *inside* the `try`, and SvelteKit signals redirects by throwing — so the empty `catch` would have swallowed the redirect too. Even a fully working version would have silently done nothing visible.

- [x] 🐞 **BUG · S · Removing a team member uses the wrong verb and payload shape** — *fixed 2026-09-07 (`fix/remove-member-verb`)*
  **Three faults, not one**, and either of the other two would have kept it silent after a verb fix: `res.status === 200` against a POST that answers 201, and `removeMemberFromStartup` returning nothing, so there was no success signal to check. Remove now mirrors add. Live: old call 404, new call 201, and the full UI path — confirm dialog, `POST /api/startups/remove-member` 201, toast, row gone.
  `.../overview/members/+page.svelte:155` calls `axiosInstance.delete('/startups/remove-member/:memberId/')` with `{startupId}` in the body; the backend is `@Post('remove-member')` reading `userId` **and** `startupId` from the body (`startup.controller.ts:97-103`). Removing a member always fails.
  **Fix:** `axiosInstance.post('/startups/remove-member', { userId: memberId, startupId })`.

- [x] ✅ 🐞 **BUG · S · Assessment preview dialog called a non-existent `/fields` route** — *cut 2026-08-22, on an explicit scope decision*
  **The route could not exist as written.** An `Assessment` row **is** a single question — it carries `description` and `answerType` directly (`assessment.service.ts:126-146`) — so there is no collection of fields beneath one. The dialog's data model was wrong, not just its URL.
  **This item said "the component *is* mounted … so a Manager gets an empty or erroring dialog." Mounted ≠ openable.** `openPreview()` is defined in *both* `QualifiedDialog:170` and `ApprovalDialog:74` and **never called from markup, never passed as a prop**, so `previewOpen` was permanently `false` and the dialog never rendered. A Manager saw nothing at all.
  Cut the component, both mounts, and the dead `openPreview`/`closePreview`/`previewOpen`/`previewAssessment` state. That orphaned the `access` prop in both dialogs, which cascaded into `PendingDialog` and `WaitlistedDialog`, so the prop and its three pass-throughs went too.

- [ ] 🐞 **BUG · S · Re-uploading a capsule proposal during edit hits a commented-out endpoint**
  `(app)/startups/+page.server.ts:63` calls `PATCH /startups/:id/with-capsule-proposal`; the handler is commented out at `startup.controller.ts:231`. Editing *and* attaching a new proposal PDF silently fails; editing without a file works (different branch), so this is easy to miss.
  **Fix:** restore the handler, or route the file through `POST /startups/parse-capsule-proposal` + `PATCH /startups/:id/capsule-proposal`.

- [ ] 🐞 **BUG · S · Admin "create assessment type" posts to a GET-only route**
  `(app)/admin/assessments/+page.server.ts:47` does `POST /assessments/types`; the backend only declares `@Get('types')`. Note `AssessmentType` is a **TypeScript enum**, not a table, so creating a type at runtime isn't possible without a schema change — this may be a ❓SCOPE item in disguise.
  **Fix:** decide whether types are fixed (remove the UI) or dynamic (new table + endpoints — that's L, not S).

- [x] ✅ 🐞 **BUG · S · Elevate page queried a non-existent `/startup-rna/` endpoint** — *deleted 2026-08-22*
  **This item under-recorded the defect and over-recorded the impact.** The prefix was wrong *and* so was the parameter name — `startup_id` against `@Query('startupId', ParseIntPipe)`, which would have 400'd even under the right prefix.
  **Repointing it would have been pointless: `rnaData` is never read.** `useQuery('rnaDataElevate', …)` appears on exactly one line in the file and the key is used nowhere else, so there is **no RNA panel on the Elevate tab** to populate — the query fired a request on every page load and discarded the result. Deleted it and the now-unused `getData` import.

- [ ] 🐞 **BUG · S · Approve-applicant is two non-transactional calls**
  `(app)/applications/+page.svelte:80-113` fires `approve-applicant`, then `appoint-mentors`, with no rollback. If the second fails, the startup is `QUALIFIED` with no mentor — a state no screen is designed to show, and the Manager gets no error.
  **Fix:** a single backend endpoint doing both in one `em.transactional()`, or explicit partial-failure handling in the UI.

- [x] ✅ **BUG · `GET /readiness/:startupId` writes to the database on every read** — *fixed 2026-10-30 for unchanged scores (`fix/score-history-on-change`, merged and pushed)*
  `readiness.service.ts:196-241` persists a new `readiness_evaluations` row plus one `readiness_gaps` row per dimension on every call — 6 rows per page view. Any "evaluation history" feature built on it is meaningless noise, and `readinessEvaluations` is eagerly populated in several `getStartups` queries, so payloads grow unboundedly.
  **Fix:** move persistence to the explicit `POST /readiness/score` endpoint and make the `GET` pure. *(`ReadinessDashboard.svelte` already calls `/readiness/score`, so the write may simply be redundant.)*
  ⚠️ **2026-10-30:** `POST /readiness/score` writes too, on every dashboard view — AgroLink holds **187** evaluations, all shipped with every `GET /startups/:id`. Keep evaluations only when the composite changes, or stop populating the full history.
  ✅ **Now:** both routes save only when the score, tier, flag or any dimension differs from the latest evaluation; live on Neon, unchanged views add nothing. ✅ **Duplicates deleted 2026-10-30** at John's request: 309 evaluations and 1,854 gaps, each identical to the row before it for the same startup; backups in `db-backups/`. The full history still ships with every startup response, now only real changes.

- [ ] 🐞 **BUG · S · Logout clears a `Refresh` cookie that is never set**
  `(auth)/logout/+page.server.ts:19-22`. The refresh interceptor in `lib/axios.ts:13-45` is fully commented out and no `/tokens/refresh/` endpoint exists. Harmless alone, but it implies a refresh flow that doesn't exist — combined with the 5h cookie, users are silently logged out mid-session with no renewal path.
  **Fix:** delete the dead cookie clear, and decide whether refresh tokens are in scope (❓SCOPE if yes — M–L).

- [x] 🔴 **BUG · M · AI-generated RNS are persisted but no screen can display them** — **FIXED & live-verified** (`fix/rns-generation-bugs`)
  Both RNS display surfaces filtered `isAiGenerated === false` while generation wrote `true`. `rns.service.ts generateTasks` now writes `false` — **the only code change the fix required.** `initiative.service.ts` and `roadblock.service.ts` already wrote `false`.
  **DECIDED (2026-07-26):** generated rows go straight into the board and table rather than into a review panel. Safe because provenance no longer depends on the flag — every AI row carries a `generation_run_id` FK recording operation, model and full pipeline config. **Knowingly traded away:** the human-in-the-loop accept/discard gate the SRS describes. The pieces remain if a panel is wanted later (`addToRNS()` is the accept action; the `card` snippet's `ai` variant renders an add button).

  ❗ **CORRECTION — the RNA module was never affected, and the flip there was reverted.**
  The RNA page renders every row unfiltered (`rna/+page.svelte:255`). The `rna/+page.svelte:77` hit is inside `addToRNA()` — an accept-action dedup lookup, not a display filter. Flipping RNA to `false` was **actively harmful**: it erases the dialog's "AI Generated" provenance field, and it makes `addToRNA()`'s `find(d => d.isAiGenerated === false && same type)` match **the row being accepted itself**, deleting it and then PATCHing a deleted id (reachable from the Startup role). `rna.service.ts` keeps `true`, with a comment recording why it differs from the other three generators.

  ⚠️ **Two live-verification findings that qualify the decision:**
  1. **The fix is not retroactive.** 22 `rns` + 24 `rna` rows predating the provenance work have `is_ai_generated = true` with `generation_run_id IS NULL`, so they stay permanently invisible. They need a one-off backfill or a purge. *(Largely moot — the 2026-07-26 DB wipe cleared them; re-check before relying on either statement.)*
  2. **`generation_run_id IS NOT NULL` is not a complete "AI rows" predicate.** The two populations are disjoint, so a correct query needs `generation_run_id IS NOT NULL OR is_ai_generated = true`.

  ✅ **All display surfaces browser-verified** (2026-07-26, fresh DB): RNS ✅ after the flip; RNA ✅ (no filter, always did); Initiatives 2/2; Roadblocks 2/2; Progress report all sections.
  **`progress-report:299`'s `status === 7` filter is not a bug** — it drives the "RNS — Long Term" section and 7 *is* the long-term status.
  ⚠️ **Progress report is unreachable, not merely unlinked.** With it commented out of `access.ts:36-40` the route **redirects away** to the RNA page, so the §3 re-enable is a prerequisite for using the page at all.

- [x] 🐞 **BUG · S · `targetLevelScore` is `-1` on every RNS row** — **FIXED & live-verified**
  `Rns.getTargetLevelScore()` returns `this.targetLevel.level` directly; the stale hardcoded id→level map in `backend/src/utils.ts` (its only caller) was deleted with the file. All 6 broken rows now return real levels.

- [x] 🐞 **BUG · S · Bulk initiative generation sets `requestedStatus`, single generation doesn't** — **FIXED & live-verified**
  The single-`rnsId` branch now sets `requestedStatus = 1`, matching the bulk branch.

- [x] 🐞 **BUG · S · `generateRoadblocks` always returns `[]` despite persisting rows** — **FIXED & live-verified**
  Added the missing `roadblocks.push(roadblock)` after `persistAndFlush`.

- [x] 🐞 **BUG · M · `level_criteria` is empty, so every URAT criteria table renders nothing** — *found 2026-09-06, resolved 2026-09-07 (`fix/level-criteria-from-corpus`)*
  **Not populated — replaced.** Filling it as designed meant authoring 270 prose strings (54 levels x 5 grades) with no source, in a project whose headline claim is reducing fabrication. `getReadinessLevels` now attaches the provenance-tagged corpus descriptor per level and `LevelRubricPanel` renders it; both criteria tables are deleted.
  ⚠️ **The impact recorded below was wrong.** Neither render path was reachable: `RatedRubric` sat behind `selectedTab === 'detailed'` and `updateTab` (`readiness-level/+page.svelte:169`) was defined and never called; the non-rated `Rubric` had no importer. Nobody had seen the empty table. The same branch adds the missing Dashboard/Levels toggle, which is what makes the screen reachable at all.
  `GET /readinesslevel/criterion` returns **0 rows** against Neon, and `/readiness-levels` returns all 54 levels with `criteria: []`. `criteria-table.svelte` and `rated-criteria-table.svelte` render an Excellent/Good/Fair/Poor/Very&nbsp;Poor header over an empty body, and `rubric.svelte` renders a radio per questionnaire with no criteria beneath it.
  Nothing seeds `LevelCriterion` — `main.ts` seeds `ReadinessLevel` only. **Decide before building:** the entity carries five prose descriptions per criterion, so populating it is authoring work, not a code fix. The 2026-09-06 rubric endpoint deliberately sources from `rag_contexts` instead, so this blocks only the URAT criteria UI, not the mentor level guide.

- [x] 🐞 **BUG · S · `readiness_levels.name` holds placeholder strings** — *found 2026-09-06, fixed 2026-09-07 (`fix/readiness-level-names`)*
  Worse than recorded: **49 of 54**, not just the `Seeded` ones — 41 as "{Type} Readiness Level {n}", 8 from `ensureReadinessLevelExists`, plus 5 "baseline" labels from `seedLocalDemoData` that were no more descriptive. `seedReadinessLevelNames` reconciles the column against the corpus on boot, stripping the "TRL 1 — " prefix `radio.svelte` already supplies. Live: 54 updated, 0 placeholders left, second run 0 updated / 54 unchanged. **Lands with `fix/level-criteria-from-corpus`** — the names only render through that branch toggle.
  Live values are `Technology Readiness Level 9` and, from `ensureReadinessLevelExists`, `Seeded {type} level {n}`. Anything rendering `name` as a descriptor shows a restatement of the number. Real descriptor text exists in `backend/data/rag-corpus/readiness-rubrics.json` (54 rows, provenance-tagged) and is now served by `GET /readinesslevel/rubrics` — either backfill `name` from it or stop treating the column as meaningful.

---

## 3. Incomplete features — decisions made 2026-08-07

> **Decided: cut, don't defer.** Deletion is *faster* than leaving these in place, and it removes a whole category of "why doesn't this work?" — half-built UI that calls endpoints which don't exist is the worst state to demo from. Three exceptions, called out per item:
> - **Progress Report → re-enable, not cut.** It is fully working and the re-enable is a five-line uncomment.
> - **The two output-validation design decisions → deferred, not cut.** They are decisions about built code, not unfinished features; nothing to delete.
> - **Refresh-token flow → *leave* and document**, per the recommendation already in the item.

- [ ] ❓ **SCOPE · L · Analytics and Cohorts pages have no backend at all**
  `(app)/analytics/+page.svelte:16,31,46` and `.../cohorts/+page.svelte:16,31,46` call `/analytics/startups/`, `/analytics/elevate-logs/`, `/cohorts`. **No analytics controller, no cohorts controller, no cohort entity.** Both pages are ~190 lines of finished UI, Manager-gated, commented out of the nav (`access.ts:104-113`).
  **Decision:** *Cut* (delete both routes + nav entries — recommended; cohorts are a whole domain concept that doesn't exist), or *Fix* (cohort entity + controller + aggregation service — genuinely large).

- [ ] ❓ **SCOPE · M · "Forgot password?" links to a page that does not exist** — *found 2026-10-30*
  `(auth)/login/+page.svelte` links `/forgot-password`, which returns 404; there is no reset flow in either app. **John's call 2026-10-30: keep the link.** Decide whether to build the flow (token entity, email delivery, reset page) or show a "contact the programme" page in its place.

- [ ] ❓ **SCOPE · M · Edit a waitlisted application in the pop-up, then delete `/apply`** — *decided 2026-11-01*
  The pop-up (`startup/Application.svelte`) makes new applications; a waitlisted startup's only way to edit is an "Edit application" link to the old full-page `/apply?startupId=…`. `/apply` with no id is reachable by URL only and duplicates the pop-up. **John's decisions:** the edit shows the pop-up's own fields only (the five `/apply`-only fields, historical timeline, competitive advantage, IP status, members and CV, stop being editable; saved values stay in the database); URAT and calculator answers stay editable.
  Plan: for a waitlisted startup, the pop-up shows the manager's feedback and opens the wizard prefilled; resubmit through `PATCH /startups/:id/reapply` (saves the proposal and returns the startup to Pending). Then delete `/apply` and its three step components, and the dead edit branch in `startups/+page.server.ts` that posts to the commented-out `/with-capsule-proposal` route. Test data: startup 65 was deleted 2026-12-07; create a new waitlisted startup when this work starts, and delete it after.

- [ ] ❓ **SCOPE · M · The calculator does not set initial readiness scores, as SRS FR-1.2-05 says** — *found 2026-12-07*
  FR-1.2-05 ("compute the initial readiness scores from them") is marked Implemented, but the calculator's result reaches no readiness level; mentors rate from level 1. Its 7 categories touch Technology, Market and Organizational, partly Acceptance, and never Regulatory or Investment. **John's call 2026-12-07: skip pre-filling the mentor's first rating** (built up to the mapping, not merged). Remaining choice: amend FR-1.2-05 to "collect calculator answers and show them to the Manager" (what the code does since PR #71), or build it: map the calculator to the dimensions it covers, or replace step 4 with a self-assessment that picks one of the 9 rubric descriptions per dimension (`GET /readinesslevel/rubrics` already serves all 54; needs a table separate from mentor ratings).

- [ ] ❓ **SCOPE · M · `ManageAssessmentTypes.svelte` is orphaned and every call in it is broken**
  Not imported anywhere (verified). All 8 fetches target `/assessment/*` (singular); the real prefix is `/assessments`, and no `fields` routes exist.
  **Decision:** *Cut* (recommended), or *Fix* (needs the dynamic assessment-type work from §2 first). *Decide together with the "create assessment type" bug.*

- [x] ✅ **SCOPE · S · Three finished features are hidden from navigation** — *Progress report re-enabled 2026-11-01 (`feat/progress-report-nav`)*
  Progress is now the fifth Overview tab (`overview/progress-report`) and renders all seven sections on MediSync. Analytics and Cohorts stay commented out; they belong to the first item above. Its design and data pass is on `design/progress-report` (`b46f5db`): radar matched to dimensions by type, long-term steps no longer listed as short-term, statuses named, nothing truncated, null assignees handled, query keyed by startup. PDF download not re-tested.
  Commented out in `access.ts`: Progress Report (`:36-40`), Analytics (`:104-108`), Cohorts (`:109-113`).
  **Confirmed 2026-07-26:** Progress Report is fully working (UI + `GET /progress/:startupId/progress-report`) and the re-enable really is a five-line uncomment — temporarily uncommenting rendered it completely and correctly against live data. Analytics/Cohorts fold into the first item above.

- [ ] ❓ **SCOPE · M · "Rate applicant" was designed but never built**
  `admin/PendingTab.svelte:105-107` — a commented-out call to `/startups/:id/rate-applicant/` noting *"NEED TO IMPLEMENT BACKEND FIRST"*. `RatedTab` and a `rated` tab in `/applications` both exist, so there's a visible state with no way to reach it.
  **Decision:** *Cut* the rated tab and the three orphaned Tab components, or *Fix* by building the scoring endpoint.

- [ ] ❓ **SCOPE · M · `overview` module is an empty shell**
  `overview.controller.ts` declares `@Controller('overview')` with **zero routes**, yet the module is imported in `app.module.ts:69`. The frontend's four Overview tabs get their data from `/startups/:id`.
  **Decision:** *Cut* (recommended — the tabs work without it), or *Fix* by moving overview aggregation here.

- [ ] ❓ **SCOPE · L · No refresh-token flow**
  See the logout bug in §2. Deliberate omission or missing feature?
  **Decision:** *Leave* (document that sessions are fixed-length — fine for a capstone), or *Fix* (refresh endpoint + rotation + interceptor).

- [ ] ❓ **SCOPE · M · RNS validation correlation key is not unique** — *open design decision from the 1c work*
  `(generationRun, dimensionKey)` collides when `no_of_tasks_to_create` produces more than one task per dimension per run; `rns.service.ts`'s lookup `Map` keeps only the last, so a flagged task can be invisible in the payload. A proper fix needs an artifact FK on `ai_recommendations`, which isn't available at record time (persist-then-flush) — a schema change, not a patch.

- [ ] ❓ **SCOPE · M · Kanban item numbers change when a card moves** — *found 2026-09-26, on hold for John's decision*
  The `#N` on RNS cards (and "Step #N" on initiatives) is `priorityNumber`, renumbered across the whole board in column order on every drop, so a status move changes a card's number — #6 became #7 in John's test. Roadblocks' `riskNumber` works the same way.
  **Decision:** *Leave* (the number means board position), or *Fix* on `feat/stable-item-numbers` — a separate `rnsNumber` label assigned max+1 at creation and backfilled from today's `priorityNumber`, with `priorityNumber` kept for ordering. Costs: deletions leave gaps, the number stops meaning priority, and it is a schema change. Initiatives number per RNS and need their own look.

- [ ] ❓ **SCOPE · S · Validation verdicts go stale on edit** — *open design decision from the 1c work*
  If `update()` or `refineRna()` later rewrites an artifact's text, the `ai_recommendations` row still reflects the original generation.
  **Decision:** revalidate on write, or null the stale verdict.

- [x] ✅ **SCOPE · S · Regulatory readiness is collected but never scored** — *fixed 2026-08-04*
  `regulatory` is now the sixth scored dimension, weights rebalanced to sum to 1.0 (default `0.10`; `0.20` healthtech, `0.06` agritech). Live-verified — `GET /readiness/1` and `/2` both return six dimensions.
  *The remaining spec mismatch is the opposite one now* — the source documents list five dimensions and the code scores six, the extra being Investment. See §0.

- [x] ✅ **SCOPE · S · Readiness scores were clamped to 0–5 but levels run 1–9** — *fixed 2026-08-04*
  Now clamped to `MAX_LEVEL = 9` and divided by 9.
  **Correction — this item's stated rationale was wrong.** It claimed the clamp "undermines differentiation" and implied fixing it would widen the spread. **It does the opposite:** dividing by 5 inflated both scores (any level ≥5 read as 100%) and inflated the *stronger* startup more. The AgroLink/MediSync gap fell **44 → 24** (32→17, 76→41). This is a **correctness** fix — a level-9 startup no longer scores identically to a level-5 one. Do not cite it as a differentiation win.
  **Tier boundaries unchanged, and `tier_configs` is empty on Neon** (verified 2026-08-04), so the hardcoded 85/70/55/40/25 ladder applies. Scores now sit lower, making those thresholds harsher — a deliberate calibration question left open.

---

## 4. Cleanup / tech debt

- [ ] 🧹 **DEBT · S · URAT answers all score 1** — *found 2026-12-07*
  `UratQuestionAnswer.score` defaults to 1, create never sets it and `updateUratQuestionAnswer` hardcodes `score = 1`. The answers are free text with no scoring rule, so `/ranking-by-urat` (deprecated, no caller) sums an answer count. Drop the column and the endpoint, or define a score.

**Gates — two separate suites, never one figure.** Backend `pnpm test` **336/336 across 33 suites**, re-run 2026-09-04 (was 308/308 across 28 on 2026-08-23); an earlier "328/328 across 32" in these docs was stale and is retired. `pnpm test:measurement` **304/304**, re-run 2026-09-04 and unchanged since 2026-08-23 — note it is `node:test`/TAP, not jest, so it reports `suites 0` and its totals must never be added to the jest figure. Frontend `pnpm check` sits at a **119 errors / 44 files** baseline on `master`, unrelated to current work — compare against it rather than expecting zero. Note the suite prints a `[OCR] Gemini Vision extraction failed` stack trace on the way past — that is a test exercising the Tesseract fallback, not a failure.

> **Deferred (2026-08-07)** except the three 🎯 items, which are deletions a reviewer would notice. Everything else here is invisible to a panel and survives the capstone unchanged.

- [ ] 🧹 **DEBT · S · ESLint cannot parse `as` casts in two landing components** — *found 2026-10-30*
  `landing/AboutUs.svelte` and `landing/ReadinessPanel.svelte` fail with "Unexpected token as" at the `READINESS_TYPES.indexOf(... as ...)` sort. Predates the design pass.

- [ ] 🧹 **DEBT · S · Prettier flags files for line endings alone** — *found 2026-10-30*
  `prettier --check` fails on landing files no one edited; `--write` rewrites them to LF and git normalises back to CRLF. Set `endOfLine` in the Prettier config to match the repo, or the check stays red with no content change.

- [ ] 🧹 **DEBT · S · `StartupService` injects `AiRunService` and no longer uses it** — *found 2026-09-30*
  The summary's run moved to the controller. Remove the constructor parameter and the spec's placeholder argument.

- [ ] 🧹 **DEBT · S · Startups page fetches initiatives once per startup** — *found 2026-09-17*
  `startups/+page.svelte` `getAllInitiativesForStartups` sends one `/initiatives?startupId=` request per startup on every visit, whatever page of the grid is shown, so requests grow with the startup count. Needs a bulk endpoint, or fetching per visible page.

- [x] ✅ **DEBT · S · `/startups/[id]/pending` is no longer linked** — *2026-09-17, deleted 2026-11-01 (`chore/remove-orphan-routes`, with the dev-only `/dashboard` preview)*
  Cards now open `overview/general` for unqualified startups. The route was kept so old links still work. Delete it, or redirect it to the overview.

- [ ] 🧹 **DEBT · S · `pnpm start` points at a file the build does not produce** — *found 2026-08-25, worked around in Render's dashboard*
  `"start": "node dist/main"`, but `nest build` emits `dist/src/main.js` — `seed-dummy.ts` sits at the backend root, which drags TypeScript's inferred `rootDir` up a level. The standing note about `dist/src/` already existed; this script is an unfixed instance of it, invisible locally because `pnpm dev` never reads that path.
  **Fix:** `"start": "node dist/src/main"`, then drop the Start Command override on Render. `backend/vercel.json` points at `dist/main.js` too and cannot work regardless — it targets `@vercel/node` at a file that calls `app.listen()` rather than exporting a handler. Delete it.

- [x] ✅ 🧹 **DEBT · S · Three components carried a hardcoded, expired JWT from the previous team's app** — *resolved 2026-08-22 by deleting the three files*
  `admin/PendingTab.svelte:19`, `AcceptedTab.svelte:19`, `RatedTab.svelte` each declare `const access = 'eyJ...'` and send it as `Authorization: Bearer`. Decoded, it is a **Django SimpleJWT** token (`token_type`, `jti`, `user_id`) that **expired 2024-09-06** — a payload shape this backend has never issued.
  **Why it mattered:** it looked like working auth and was not, which is how the "the frontend already sends Bearer tokens" assumption survived. All three were re-verified unimported (no `index.ts` exports them) and the token re-verified expired before deletion, so no credential rotation was needed. The coupling note is resolved: the "rate applicant" scope call was settled by the 2026-08-07 §3 decision (*cut cleanly*), and the SO 4.4 work had already recorded `PendingTab` as deliberately unwired. ⚠️ The literals remain in git history.

- [ ] 🧹 **DEBT · S · `GET /ocr/parse` reads an arbitrary server-side path**
  `ocr.controller.ts` passes a `file` query parameter straight to `parseImageFile` with no confinement to an upload directory. It is behind `JwtGuard` now, so any *authenticated* user can read files the server process can read. Its own comment calls it a "Quick test endpoint" — deleting it is probably right; otherwise resolve against a fixed root and reject escapes.

- [x] ✅ 🐞 **BUG · M · A mentor cannot correct a baseline score once set** — *found 2026-08-22, fixed 2026-08-23*
  The readiness-level page renders the mentor form only when `!isRated()`, and `isRated()` is true as soon as the startup has **any** `startups_readiness_level` row. The first save therefore hides the form permanently — verified live: after saving, a reload shows 0 selects and no Save button.
  **Consequence in the service:** `rateStartupReadinessLevel` is a find-or-create upsert, and its **update branch is unreachable from this UI**. Only the create branch can ever run from the app. A typo in a baseline score can currently be fixed only by direct SQL.
  **This is also why the demo startups are unverifiable through the UI** — both are rated, so neither can exercise the save path. Any future check needs a fresh startup.
  **Fixed:** the rated view carries a mentor-only **"Revise baseline scores"** button that opens the same form seeded from the stored levels, with Cancel alongside Save. Pre-seeding was the safety property, not a nicety.
  The seeding rule lives in `frontend/src/lib/readiness-baseline.ts` and always returns all six keys — a partial record posts `undefined` into an upsert. It **replaced the page's `readiness()` derived**, which was dead code (defined, never consumed) whose empty branch returned lowercase keys while its success branch returned capitalised ones.
  **Live-verified on a throwaway startup** (both demo startups are rated and carry the measurement ground truth): six distinct values `T7 A2 M5 O8 R3 I6` mapped to the right dimensions, the button survives a reload, Revise seeds all six, and changing Technology 7 → 4 **updated row id 20 in place with the row count still 6** — the upsert's update branch running from the app for the first time. Cancel discards.

- [ ] 🧹 **DEBT · S · `riskNumber_normalized` has no consumer anywhere** — *found 2026-08-23*
  `generateRoadblocksFromPrompt` appends `riskNumber_normalized` / `riskNumber_z` to every roadblock and **nothing in either app reads them**. **Correction (2026-08-23): `target_level_normalized` is no better off.** Its only reader is `rns.service.ts:433`, which feeds a `deviation` const on the next line that is **itself never used** — `recordBiasAudit` is passed a different expression on `:440`. So **both normalization outputs are effectively unconsumed**, and the 4c flag fix has no user-visible effect; it is a provenance-correctness fix. Computed, appended, discarded — the same shape as the three defects fixed on `fix/silent-controls`.
  **Decide rather than delete on sight:** they may be intended for a 4c comparison that was never built. Either wire them to something or drop them; leaving them costs a `normalizeScore` call per roadblock.

- [ ] 🧹 **DEBT · S · `TONE_CUES` is an unused export** (`summary-tone.ts:48`)
  Zero consumers, not even its own spec. Harmless, dead at HEAD. Rescued here 2026-08-22 from the 2026-08-18 notes, which were its only record.

- [ ] 🧹 **DEBT · S · Only the create path of `createStartupProposal` is tested**
  Deleting the update branch's `recordSummaryProvenance` call leaves all three `startup.service.spec.ts` tests green — verified by mutation. Both paths record in code; one is covered.
  Mitigating: the update branch looks unreachable from its sole caller (`create()` always passes a brand-new `Startup`, whose `capsuleProposal` inverse side is necessarily undefined), and it predates the SO 4.2 work. **Do not describe the spec as covering "both persistence paths".** Rescued here 2026-08-22 from the 2026-08-18 notes.

- [ ] 🧹 **DEBT · S · Delete `ReadinessCard.svelte`**
  Orphaned (verified). Note `ReadinessDashboard.svelte`, which it wraps, *is* used in three places — delete only the card.

- [ ] 🧹 **DEBT · S · `ai_generation_runs` cannot see thinking-token cost**
  The table records `prompt_tokens`/`completion_tokens` but has no column for **thinking tokens**, ~780 per call on `gemini-3.6-flash` — more than twice the visible output. The provenance table systematically under-reports the true cost of every run, which matters for any "was the enhanced pipeline worth it?" comparison.
  **Fix:** add `thinking_tokens`, populated from `usageMetadata.thoughtsTokenCount`. Cheap now; expensive to backfill once a study's worth of rows exists without it.

- [ ] 🧹 **DEBT · S · `pnpm lint` is unusable because of a CRLF-vs-prettier conflict**
  No `.gitattributes` and `core.autocrlf=true`, so files check out CRLF while prettier (defaulting to `"lf"`) flags **every line of every file** as `Delete ␍` — 727 errors repo-wide, almost all this one rule. Real findings are buried, and `pnpm lint` runs `eslint --fix`, so a casual run rewrites the entire `src/` tree.
  **Fix:** `.gitattributes` with `* text=auto eol=lf`, or `"endOfLine": "auto"` in `.prettierrc`. Consider splitting `lint` (check) from `lint:fix`.

- [x] ✅ 🐞 **BUG · S · A unit test fails on `master`** — *fixed 2026-08-22*
  **The backend suite is green for the first time: 266 passing / 0 failing, 25 suites.** "A second failure is a real regression" is retired — *any* failure is now the signal.
  The conclusion recorded here was right: the expectation was wrong, not the code. `target_level_normalized: 5` and `target_level_z: 0` are what the mocked `normalizeScore` returns; the old assertion wrote `3`, which is the **raw** level, under a comment claiming it matched the normalized output.
  ⚠️ **The mechanism recorded here was wrong, and the correction is a real finding.** It attributed the behaviour to the test context setting `scoreNormalization: true`. **That flag never reaches this path** — `generateTasksFromPrompt` (`ai.service.ts:984-992`) normalizes unconditionally, and `ctx.config.scoreNormalization` is read *only* inside `reviewBiasScore` (`:349, :361, :367, :391, :413`). Setting it `false` changes nothing here.
  **Provenance cost, and it is the reason this is not merely cosmetic:** an `ai_generation_runs` row recording `scoreNormalization: false` still carries normalized `target_level` values on this path — the 4c arm mislabelled inside the table built to make arms attributable. Pinned by a test rather than a doc line; the mutation that makes the path honour the flag kills **only** that test, so nothing else covered it.
  **Deliberately not fixed here:** making the path honour the flag is a production behaviour change affecting an arm under measurement, so it is logged separately rather than smuggled into a test repair.

- [x] ✅ 🐞 **BUG · S · `AI_SCORE_NORMALIZATION_ENABLED` does not gate task normalization** — *found 2026-08-22, fixed 2026-08-23*
  `generateTasksFromPrompt` (`ai.service.ts:984-992`) calls `baselineService.normalizeScore` unconditionally and appends `target_level_normalized` / `target_level_z`. `ctx.config.scoreNormalization` is read only in `reviewBiasScore`, so the 4c flag has no effect on the RNS task path.
  **Why it matters:** `ai_generation_runs` exists so a run is attributable to an exact arm. A row stamped `scoreNormalization: false` still carries normalized values here, so a baseline-vs-enhanced comparison over task target levels is comparing two identical arms while believing otherwise. Same class of defect as the `temperature` top-level bug — a config flag that silently never applied.
  **Fix:** honour the flag as `reviewBiasScore` does (`return t` untouched when disabled). **Do not do this silently** — it changes generated output on the disabled arm, so any stored comparison that assumed the flag worked needs re-reading, and the current behaviour is pinned by `ai.service.spec.ts`'s *"normalizes even when scoreNormalization is disabled"* test, which must be inverted in the same commit.
  **The scope check changed the item.** `generateInitiativesFromPrompt` and the RNA path do **not** normalize — but `generateRoadblocksFromPrompt` carries the identical defect and was on no list. Both are fixed; both return the model's output untouched when the flag is off.
  **Absence of the fields, not raw-valued ones:** `rns.service.ts:433` reads `target_level_normalized ?? rawTarget`, so omitting them yields deviation 0.
  **No stored measurement result is affected** — `backend/measurement/` references neither function, so the "re-read stored comparisons" caveat resolves clean. The test pinning the old behaviour was inverted in the same commit, and `generateRoadblocksFromPrompt` had no unit test at all before this.

- [ ] 🧹 **DEBT · S · Removing an uploaded file orphans the object in the bucket**
  `FileUploadField.svelte`'s "Remove file" only rewrites `answerValue`. `UploadService.deleteFile()` works, but the only route calling it is **commented out** (`upload.controller.ts`, the `@Delete(':key(*)')` block), so removed attachments stay in storage forever with nothing pointing at them.
  **Fix:** uncomment the route (the controller now has `JwtGuard`) and have `removeUploadedFile()` call it with `file.key` before rewriting. Ignore a 404. *Legacy rows store `url` rather than `key` and can't be resolved — skip those.*

- [ ] 🧹 **DEBT · S · The SQLite fallback in `mikro-orm.config.ts` does not work**
  `:8` falls back to in-memory SQLite when `DB_HOST` is unset, and `CLAUDE.md` describes it as a usable no-Docker path. It isn't — `better-sqlite3`'s native bindings were never compiled, so it dies at connect (verified 2026-07-27). Note `dotenv` never overrides an existing `process.env` key, and PowerShell's `$env:DB_HOST=''` *deletes* rather than empties, so the fallback is unreachable from PowerShell regardless.
  **Fix:** make it work (`pnpm rebuild better-sqlite3`, and confirm pgvector-typed entities can even be created under SQLite) or delete the branch, the `@mikro-orm/sqlite` dependency, and the `CLAUDE.md` claim. Deleting is probably right — the entity set assumes Postgres.

- [ ] 🧹 **DEBT · S · Drop three unused entities and their tables**
  Never referenced by any service or controller (verified): `MentorAssignment`, `ConsultationRequest`, `ScoringGuide`. Mentor assignment actually writes to the `startups`↔`users` pivot (`startup.service.ts:942-963`), so `MentorAssignment` is actively misleading — it looks like the source of truth and even has an `assignedBy` audit field the real path lacks.
  **Fix:** delete the entities and add a migration to drop the tables. *If the `assignedBy`/`isActive` audit trail is wanted, that's a ❓SCOPE item instead.*

- [ ] 🧹 **DEBT · S · Consolidate duplicate enums** — *deferred, except one line*
  ✅ **The Cebuano comment in `Status` was removed 2026-08-22.** The enum consolidation itself is still deferred.
  `RnsStatus` (integer-backed) and `Status` (string-backed) define the same seven states.
  *(The `recommendations` table half of this item is fully resolved — the entity and its service are deleted, and the table does not exist on Neon at all, verified 2026-08-04. No pending action.)*

- [x] ✅ 🧹 **DEBT · S · Remove committed scratch files** — *done 2026-08-22*
  All five removed from tracking. `fix-page.cjs` was a one-off codemod against the readiness-level page (already applied); `temp_fix.txt` a hand-written patch note; `chumcheck_2025-03-04_025337.sql` a 564 KB dump of the *previous* project's database.
  The two root zips were already gone; `*.zip` is now in `.gitignore` so they cannot return.
  ✅ **Follow-on closed:** `delete_db.sh:6` was left pointing at the deleted dump; the whole `chumcheck` purge below was pulled forward and done the same day.

- [x] ✅ 🧹 **DEBT · S · Purge `chumcheck` references** — *done 2026-08-22*
  All three deleted, and `scripts/` with them; the `CLAUDE.md` line describing them is gone too. No code referenced them — only these docs.
  **`delete_db.sh` had never worked.** Lines 4-5 were raw SQL (`drop database chumcheck with (force);`) sitting unquoted in a `#!/bin/bash` file, so the shell would have tried to run `drop` as a command. Only line 6 was executable, and it pointed at a dump deleted earlier the same day.
  **The other two were the live hazard** — `reset_db.sh`/`.ps1` are valid and would really `DROP DATABASE chumcheck WITH (FORCE)` against a local `postgres` superuser.
  **Deleted rather than repointed, because there is no correct target:** the project runs on Neon, where you branch rather than drop-and-recreate, and `docker-compose.yml`'s `launchup_db` is itself unused.

- [ ] 🧹 **DEBT · M · Resolve migrations vs. `updateSchema()`**
  `main.ts:292` calls `updateSchema()` on every boot while 93 migration files sit in `src/migrations/`. The migrations are inert, schema drift is invisible, and auto-sync on boot is unsafe against production.
  **Fix:** pick one. For a capstone, gating `updateSchema()` behind `if (process.env.NODE_ENV !== 'production')` is a reasonable compromise.

- [ ] 🧹 **DEBT · S · Move demo seeding out of `bootstrap()`**
  `main.ts:16-268` — ~250 lines of seeding (including a large commented-out block at `:97-148`) runs on every startup with `console.log` per record.
  **Fix:** move to a seeder script invoked by an npm script, gated on a `SEED_DEMO` flag.

- [ ] 🧹 **DEBT · S · Remove `console.log` debugging from request paths**
  `startup.controller.ts:216-226` logs full request and response bodies on every capsule-proposal PATCH — **writing startup proposal contents to logs**. Also `(app)/admin/+page.server.ts:14,19` on every admin page load.

- [ ] 🧹 **DEBT · S · Fix the doubled route segment `/startups/startups`**
  `startup.controller.ts:31` (`@Controller('startups')`) + `:38` (`@Get('/startups')`). Note `assessment/startup-assessment.controller.ts:16` *also* claims the `startups` prefix, so route ownership is already split across two files.
  **Fix:** change to `@Get()`; update the two frontend callers.

- [ ] 🧹 **DEBT · S · Delete commented-out dead code**
  Largest blocks: `startup.controller.ts:231-310` (the `with-capsule-proposal` handler — resolve the §2 bug first), `lib/axios.ts:13-45` (refresh interceptor), `app.controller.ts:75-89`, `(app)/startups/[id]/+layout.server.ts:12-40`.

- [ ] 🧹 **DEBT · S · README corrections**
  `README.md:29` lists `DISQUALIFIED` as a qualification status; the enum has `COMPLETED` instead. The README also doesn't mention that **`JWT_SECRET` must match across both `.env` files**, which is the most common setup failure.

- [x] 🐞 **BUG · S · The boot seeder gave startups to staff accounts and assigned no mentor** — *fixed 2026-07-27*
  `seedDemoStartups()` set a Manager as owner of one startup and a Mentor of the other, with no `startups_mentors` row on either.
  **Why it mattered beyond cosmetics:** any ownership/IDOR work in §1 would have been tested against data where the roles were already conflated, so a broken ownership check could look correct.
  **Fixed:** `seedLocalDemoData()` creates `founder.agrolink@` / `founder.medisync@` as `Role.Startup`, and a single `seedDemoStartup(em, spec)` helper sets the founder as `user`, adds them to `members`, and adds `mentor@launchup.local` to `mentors`. Same emails `seed-demo-full.js` uses, so the two seeders agree.
  **Deliberately creation-only** — the `if (existing)` guard stays, so branches seeded by the old code keep the wrong shape until `node seed-demo-full.js` is run. Verified on a genuinely cold throwaway Neon DB: all three assertions (non-`Startup` owners / self-mentoring / mentorless) returned 0.
  *Related: setting `qualificationStatus = QUALIFIED` directly anywhere skips `approve-applicant` → `appoint-mentors`, which is where the mentor is normally attached.*

- [ ] 🧹 **DEBT · S · `ReadinessAssessmentForm` is unreachable dead UI** — *found 2026-09-06*
  `openAssessment()` (`assessment/+page.svelte:274`) is the only function that sets `selectedAssessment`, and **nothing calls it**, so the "Original Assessment Form Modal" can never open. The other `toggleAssessmentForm()` call site only runs *after* a submit, i.e. closes it.
  **Decide: wire it up or delete it.** The 2026-09-06 readiness guide was added to it for consistency and is type-checked but not live-verified — that change is dead alongside the component until this is resolved.

- [ ] 🧹 **DEBT · S · `CLAUDE.md` claims file storage is unconfigured — it is not** — *found 2026-09-06*
  The architecture section states `upload.service.ts` reads five `S3_*` vars, "none are set, so `enabled = false` and all uploads 503". **All five are set** in `backend/.env`, pointing at Supabase Storage (`launchup` bucket, `ap-southeast-1`, path-style), and `UploadService` enables on config presence. The claim sent one session down the wrong path before being checked. Correct the paragraph; note that config presence was verified but a live bucket round-trip was not (`testConnection()` exists for that).

---

## 5. Infrastructure decisions (open questions)

Neither the SRS nor the SDD names a storage vendor, a model version, or Docker — these are genuinely your call.

- [ ] ⚠️ **INFRA · S · Object storage fails on the live site** — *found 2026-12-06, cause unconfirmed*
  `GET /upload/test-connection` on Render returns "Object storage connection failed", so the assessment's File questions (architecture diagram, market evidence) cannot upload. Proposal parsing does not use storage and works. Likely a paused free Supabase project; not checked. Also corrects the Success Criteria note that 3a did not run because storage is unconfigured: proposal OCR never needed it.

- [ ] ⚠️ **INFRA · S · Next-steps generation may outlast a Vercel function** — *found 2026-12-06, unverified*
  The validation run measured RNS at 107 s and 78.5 s. Browser calls pass through `routes/api/[...path]/+server.ts`, which sets no `maxDuration`; on the free plan without Fluid compute a function stops at 60 s, so the browser shows an error while the backend finishes. Check Vercel → Settings → Functions.

- [x] ✅ **SCOPE · M · Hosting** — *settled 2026-08-25: Render (backend) + Vercel (frontend), both free tier, neither needing a card*
  `https://launchup-4w6d.onrender.com` and `https://launchup-enhanced.vercel.app`. The previously live `launchup.*` pair is the **previous team's**; this codebase had never been deployed.
  **The backend cannot go on Vercel.** `main.ts:379` calls `app.listen()` rather than exporting a handler, boot runs a schema sync plus four seeders plus an embedding backfill, Gemini calls take ~6.5 s on thinking tokens, and Tesseract spawns a worker — all hostile to serverless.
  **Two build settings are load-bearing:** `pnpm install --prod=false` (Render sets `NODE_ENV=production`, so pnpm drops `@nestjs/cli` and `nest build` vanishes), and the RAG corpus seed appended to the build command, because **Render's free tier has no shell** — safe only because the seeder is idempotent.
  **Limits to plan around:** free instances spin down after 15 min with a ~1 min cold start (750 instance-hours/month), and have no persistent disk, so Tesseract re-fetches `eng.traineddata` after each spin-down.

- [x] ✅ **SCOPE · Show how much AI quota is left** — *requested by testers, built 2026-10-30 (`feat/ai-quota-indicator`, `fix/ai-quota-note-wording`, merged and pushed)*
  The limit is 20 requests/day per model for everyone — requests, not tokens: the 429's own `quotaId` is `GenerateRequestsPerDayPerProjectPerModel-FreeTier`, and stored prompts run 214 to 11,553 tokens, so a token total cannot predict the cap. Gemini reports no remaining count, so `AiQuotaService` wraps the client's `generateContent` at boot and tallies per model and window in `ai_quota_usage`; a 429 marks the window exhausted, overriding the count. `GET /ai/quota` feeds "N/20 AI requests left today · Resets at 3:00 PM" beside Generate on RNA, RNS, Initiatives and Roadblocks. John's decisions: count in the backend, one shared figure. Calls from outside the app (measurement scripts) are not counted. Verified on Neon at zero quota: 10 concurrent calls counted 10, a 429 flagged and rethrown, window starts at Pacific midnight; the note renders on all four pages, and John's run 261 was counted and flagged the window exhausted (0/20). ⚠️ Not yet seen: a real generation lowering the count. `AI_DAILY_REQUEST_LIMIT` overrides the 20.

- [ ] ⚠️ **INFRA · M · A full workflow does not fit in a free-tier day** — *costed 2026-09-07*
  `gemini-3.6-flash` free tier is a hard **20 `generateContent` calls/day** (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`, per model per project, resets at midnight US Pacific — 15:00 PH during US daylight time, 16:00 from 2026-11-01 until 2027-03-14). Measured against the code, not estimated:
  - **Startup intake: 2 calls** — Vision extract on `/parse-capsule-proposal` plus `generateStartupAnalysisSummary` on `/apply`. Hence the 10-startups-per-day ceiling John hit. Scanning without submitting is 1, so 20/day.
  - **6-dimension workflow: ~23 calls** — RNA 1, RNS 12 (6 generations + 6 bias reviews at one task each), Initiatives 6, Roadblocks 4. **Zero complete workflows per day.** 23 is the floor: every JSON call retries once on a bad parse, and per-dimension RNA adds 5.
  **Levers, both env-only.** `AI_BIAS_REVIEW_ENABLED=false` drops the workflow to 14, which fits, at the cost of objective 4b — do not do this on a run you intend to cite. `GEMINI_MODEL=gemini-3.5-flash-lite` gets a separate 20, since the quota is per model, at the cost of thinking tokens. Neither actually fixes it; a billing-enabled project does.
  **Related, and the cheaper half:** `fix/generation-debug-dry-run` makes `debug` a real dry run on all four generators, so the mentor and manager screens can be clicked through at zero quota. It produces no rows, so it exercises the screens and permissions, not a walkable RNA→RNS→Initiatives chain — seeded fixtures are the answer to that and are undecided.

- [ ] ⚠️ **INFRA · S · The RNA picker removed an accidental Gemini quota ceiling** — *raised 2026-08-25*
  The old Generate button disabled itself once all six dimensions had an RNA, so a mentor could not spend further calls on a completed startup. Per-dimension regeneration is now always available, against a free tier of roughly **20 calls/day**. This is the approved design, not a regression — but it removes the only thing that was capping spend per startup.
  **Decide before the 30-user study:** pre-seed the AI artifacts so testers review output rather than generate it (the product's real workflow anyway), or add an explicit per-startup generation cap. Related: the standing note on the quota reset time.

- [ ] ⚠️ **INFRA · S · Turn off `debug: true` before any second account exists** — *raised by deployment 2026-08-25*
  `mikro-orm.config.ts:26` logs every SQL query **with parameter values** to Render's logs. Acceptable while only you have an account; not once 30 validation users have data.

- [ ] ⚠️ **INFRA · S · Gate the boot seeder out of production** — *raised by deployment 2026-08-25*
  `main.ts:364` runs `updateSchema()` and four seeders on **every boot**, so each redeploy re-seeds demo data into the production database. Gate behind `NODE_ENV !== 'production'`. This was left on deliberately for the first deploy — it is what creates the accounts used to verify login — but must go before validation data exists.

> **Deferred (2026-08-07)** except the 🎯 API-key check. Storage and model are settled; output caps, `responseSchema` and Docker are all invisible to a panel.

- [x] ✅ **SCOPE · S · File-storage provider** — *settled 2026-07-27: Supabase Storage*
  Cloudflare R2 was the original recommendation but requires a credit card even on the free tier. Supabase is S3-compatible, no card, ~1 GB free. Because `upload.service.ts` uses the generic `@aws-sdk/client-s3` `S3` class with a configurable `endpoint`, the swap was config, not a rewrite.
  `DO_SPACES_*` → `S3_*` + `forcePathStyle: true`; dropped `ACL: 'public-read'` (Supabase/R2/modern S3 all gate public access per *bucket*); **presigned PUT** so a 10 MB file no longer occupies an API request; **presigned GET** as the only read path against a private bucket; `JwtGuard` on the controller. `FileUploadField.svelte` stores `{key, fileName}` and still renders legacy `{url, fileName}`.
  **Two bugs the unit tests caught before they could ship:** the SDK signs a CRC32 checksum of the *empty* signing-time body by default, so every real upload would have been rejected at the bucket (`requestChecksumCalculation: 'WHEN_REQUIRED'`); and `getSignedUrl` signs only `host` unless given `signableHeaders`, which made the returned `Content-Type` requirement decorative.
  **Verified end to end against the live bucket:** presign → PUT → signed GET returns a byte-identical file; an **unsigned** GET on the same object returns **403**. Through the UI as a Startup-role founder, the stored `answerValue` is a **key, no URL**, as designed.

- [x] ✅ **SCOPE · M · Model selection** — *settled 2026-07-27: `gemini-3.6-flash`*
  The model is no longer a literal — `AiConfigService` resolves `model` and `temperature` from `GEMINI_MODEL`/`AI_TEMPERATURE`, so switching is an env change.

  ⚠️ **The earlier recommendation in this section was wrong, and measuring it is what caught that.** It named Gemini 2.5 Pro / 2.5 Flash:

  | Model | Latency | Output tok | **Thinking tok** | JSON |
  |---|---|---|---|---|
  | `gemini-2.5-flash-lite` *(was default)* | 2.3s | 326 | **0** | fenced |
  | `gemini-3.5-flash-lite` *(escape hatch)* | 1.9s | 280 | 0 | clean |
  | **`gemini-3.6-flash`** *(new default)* | 6.5s | 343 | **779** | clean |
  | `gemini-3.5-flash` | 12.1s | 362 | 965 | clean |
  | `gemini-2.5-flash` | — | — | — | **404 "no longer available to new users"** |
  | `gemini-2.5-pro`, `gemini-3-pro-preview`, `gemini-3.1-pro-preview` | — | — | — | **429 — not on the free tier** |

  - **`gemini-2.5-flash` is gone.** Wiring the old recommendation would have 404'd every AI call.
  - **No Pro-tier model is reachable on the free key** (429 at 20s spacing = tier exclusion). Any plan putting Pro on scoring requires paid billing.
  - **The lite tiers spend zero tokens reasoning.** Asked for *Technology* readiness, `2.5-flash-lite` answered about revenue and product-market fit — the wrong dimension.
  - **Cost:** ~2.8× tokens and ~3× latency vs the old default.

  **Old-vs-new measurement (3 reps, two documents, only the model varied) — and it overturned this section's premise:**

  | | `gemini-2.5-flash-lite` | `gemini-3.6-flash` |
  |---|---|---|
  | AgroLink (early) mean level | 1.67 | 2.33 |
  | MediSync (mid) mean level | 1.50 | 4.61 |
  | **Gap** | **−0.17** | **+2.28** |
  | Invented values for absent fields | 0/9 | 0/9 |

  1. **The old model ranked the two startups backwards** — 5 of 6 dimensions returned identical scores for both.
  2. **"The lite tier is sycophantic / lenient" is not supported.** It was floor-bound and blind, collapsing everything to 1–3. The real defect was **differentiation (Objective 2)**, not leniency (Objective 4).
  3. **That reframes 2b** — weighting near-identical inputs could never have produced differentiation. The model was the binding constraint, not the formula.
  4. **Grounding did not improve** — both models refused all 9 absent fields and recalled all 9 present ones, so **no Objective 1 gain can be attributed to the model change**.

  **Instrumentation gap closed:** `capsule_extract` (covering Objective 3's Gemini Vision handwriting path, previously invisible to the study) and `analysis_summary` now open `ai_generation_runs` rows and honour `X-Ai-Pipeline-Config`.
  **Per-task tiering is deferred, not dropped** — there is no seam between scoring and generation today, and with Pro unreachable there is nothing stronger to point a seam at.
  **Limits:** N is small (3 reps × 6 dimensions × 2 documents), there is no expert ground truth so the trustworthy signal is the *gap and its direction*, and 1 of 3 AgroLink reps produced unparseable output.

- [ ] ❓ **SCOPE · S · Switch structured calls to `responseSchema`** — still unaddressed
  Use `responseMimeType: 'application/json'` + `responseSchema` instead of regex-stripping ```` ```json ```` fences (`extractJsonPayload`, `ai.service.ts:338`). Directly satisfies SRS §2.2's "all AI-generated structured outputs are validated against expected schemas."
  *(`temperature: 0` is done — `AI_TEMPERATURE` defaults to `0` and applies at every call site. **This was a real behaviour change, not a no-op:** the one call site that set it passed it at the *top level*, where the SDK dropped it, so every Gemini call previously ran at the API default. Baseline-arm results gathered before this are not sampling-comparable with results after.)*

- [ ] ❓ **SCOPE · M · Decide whether Gemini calls should have output caps at all**
  **No call in `ai.service.ts` sends `maxOutputTokens`, and none ever effectively did** — `callAiExpectJson` passed `1024` at the top level, where the SDK silently dropped it (an `as any` hid the type error); every other call passed nothing.
  **Why it is now explicitly absent:** moving sampling params into `config` (which is what made `temperature` take effect) would have *newly enforced* those caps for the first time. That is a user-visible regression — `getCapsuleProposalInfo` extracts eight prose fields from a whole document, and truncation makes `JSON.parse` throw at `startup.service.ts:355`, whose catch sets `parsedPayload = {}`, so the founder gets a blank extraction screen with only a `console.error`.
  **The decision:** if caps are wanted, choose a value **per call site** from the actual prompt shape and add a test per site that a realistic full-length response is not truncated. Do not reintroduce a blanket number. Note Gemini bills *thinking* tokens against `maxOutputTokens`, so a cap sized to the visible JSON can truncate before any answer is emitted.
  **Related under-count:** `ai_generation_runs.completion_tokens` sums only `candidatesTokenCount`, so recorded output spend is a floor. Fold in `thoughtsTokenCount` before using these columns for cost analysis (see §4).

- [x] ✅ ❓ **SCOPE · S · Verify the `GEMINI_API_KEY` format** — *verified 2026-08-22, no change needed*
  The `AQ.` prefix is a **valid newer AI Studio key format**, not the Vertex/OAuth credential this item feared. Proven two ways rather than argued from the prefix:
  1. **Live auth probe at zero generation cost** — an `embedContent` call through the same `@google/genai` client returned a 768-dim vector. Embeddings draw on the separate 100/min quota, so this spends none of the 20/day generation budget.
  2. **The generation API is separately proven**, because an API key can be restricted per-API: `results/2026-08-20-differentiation-overlap.json` records `apiRequests: 10` with `degraded: 0`, `degradedByRateLimit: 0`, `degradedBySchema: 0`.
  Key length 53. **Re-use the embedding probe** whenever this needs rechecking — it is the cheapest live auth test in the project.

- [ ] ❓ **SCOPE · S · Drop Docker, give each developer a Neon branch**
  `docker-compose.yml` only ever provided local Postgres, and `backend/.env` points at Neon. **Neither the SRS nor the SDD mentions Docker** — there is no requirement to satisfy, nothing in the remaining work is containerization-shaped, and Vercel/Render don't build from a compose file.
  **But fix the real problem it masks:** `main.ts:292` runs `updateSchema()` and seeds demo data on every boot, and everyone points at the *same* Neon database — so every `pnpm dev` mutates shared schema. Use **Neon branching** (one branch per developer, free tier supports it), combined with gating the auto-sync behind `NODE_ENV !== 'production'` (§4).
  **Then:** delete `docker-compose.yml` or mark it unused, and correct `README.md` / `CLAUDE.md` (`docs/ARCHITECTURE.md` no longer documents local setup).
  ⚠️ **New evidence, 2026-09-06 — the shared-schema problem destroys data, not just schema.** `updateSchema()` syncs the database *to the checked-out entities*, so checking out a branch whose entities lack a column **drops that column** on boot. Observed live: `content_hash` was added by `fix/ocr-document-dedupe`, dropped when a branch without it was checked out, and re-added empty on merge — the hashes on two rows were gone. On a shared Neon branch this means one developer's branch switch silently deletes another's column and its data. This raises the priority of per-developer Neon branches from hygiene to data safety.

- [ ] ❓ **SCOPE · M · OCR extraction cache and proposal-image storage** — *deferred 2026-09-06*
  `fix/ocr-document-dedupe` stops the duplicate **row**, not the duplicate Gemini Vision call. Two follow-ups were deliberately left out of it:
  1. **Extraction cache.** The extracted fields (`title`, `problem_statement`, …) are never persisted — only `extractedText` is — so a hash hit cannot reproduce the endpoint's response without a new column. This is where the quota saving is (a re-upload currently costs a full vision call plus ~780 thinking tokens). **The cache key must include the resolved pipeline config, not just the bytes**, or it serves a result produced under a different arm and corrupts the baseline-vs-enhanced attribution `ai_generation_runs` exists to provide.
  2. **Image storage.** `OcrDocument.sourcePath` is still never written, so the handwritten proposal itself is stored nowhere. ⚠️ **Confirmed user-visible 2026-09-18:** Admin → OCR documents shows **no preview button on any row** — the control is gated on `o.sourcePath`, so the preview dialog is unreachable until this is done. `UploadService.uploadSingle` already names "OCR intake" as an intended caller and Supabase is configured — the missing piece is that `StartupModule` does not import `UploadModule`. Watch the 10&nbsp;MB cap and MIME allowlist in `validateUpload`: `checkLegibility` demands ≥1200×900, so these are deliberately large photos.

---

## Quick reference — what's *not* broken

Checked and confirmed fine, so you don't re-investigate:

- ✅ `.env` files are **not** tracked in git — only `.env.example` (verified via `git ls-files`).
- ✅ Admin module guard coverage is correct — class-level `@UseGuards(JwtGuard, AdminGuard)` on all 18 routes.
- ✅ Assessment module guards are correct — class-level `JwtGuard` + method-level `AdminGuard` on create/update/delete.
- ✅ Password handling is sound — argon2 hashing, `@Property({hidden: true})` on `User.hash`, old-password verification on change.
- ✅ Cookies are `httpOnly` + `sameSite: 'strict'` + `secure` outside dev.
- ✅ The global `ValidationPipe` uses `whitelist: true`, so DTOs strip unknown properties.
