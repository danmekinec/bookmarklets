# Security Policy and Enforceable Baseline

This document defines mandatory security requirements, per-tool data-flow controls, automated CI gates, security acceptance criteria, and a fail-closed release checklist for all tools in `danmekinec/seo-tools`. Future SEO tools MUST satisfy this baseline before merge.

## 1. Mandatory baseline requirements

All tools in this repository MUST comply with the following rules:

1. **No silent data transmission or persistence:** Tools MUST NOT transmit, persist (`localStorage`, `sessionStorage`, cookies, `IndexedDB`), log, or attach user inputs or outputs to analytics or telemetry.
2. **Scoped external-transfer classification:** Every tool MUST be classified as either **Class A (Local-Only)** or **Class B (Explicit User-Initiated External Transfer)** in the Per-Tool Data-Flow Registry below. Class B tools are permitted ONLY when external navigation or transfer is the explicit, documented purpose of the tool, strictly triggered by direct user action, scoped to named destination origins, and accompanied by clear user disclosure of transmitted fields. Background, automatic, or undocumented-origin transfers are PROHIBITED.
3. **Strict third-party script isolation in production:** Interactive production tool pages MUST NOT load third-party scripts, tag managers, or analytics—even after sitewide analytics consent. (Enforced at production integration time on `dan-mekinec.com` and verified before deployment.)
4. **Pre-processing input validation and bounds:** Tools MUST validate input types and enforce raw character/byte bounds BEFORE splitting, escaping, normalizing, or compiling expressions. Oversized or malformed inputs MUST be rejected with a clear error rather than silently truncated.
5. **Bounded output and workload controls:** Tools MUST bound generated output length, rendered item counts, and estimated processing work before constructing patterns or updating the DOM.
6. **Unicode and invisible-character hygiene:** Tools MUST reject disallowed control characters, bidirectional formatting characters, and unpaired UTF-16 surrogates, while preserving legitimate multilingual text and emoji. Tools MUST warn on suspicious invisible formatting characters and line/paragraph separators in both keyword and sample inputs without silently altering text. Normalization and whitespace-trimming behavior MUST be explicitly documented.
7. **Text-only DOM rendering and execution safety:** Untrusted text MUST be rendered only via safe text sinks (`textContent`, `document.createElement`, `textarea.value`). HTML injection sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`), `eval`, `new Function`, and unescaped user-authored regular expression compilation are PROHIBITED.
8. **Async and clipboard concurrency safety:** Asynchronous UI handlers (including clipboard writes) MUST prevent stale or superseded operations from overwriting newer state or status messages.
9. **Zero unreviewed runtime dependencies:** Tools MUST NOT introduce runtime dependencies, external stylesheets, external scripts, or external fonts without documented security review and explicit justification.
10. **Secrets and test-data hygiene:** Contributors MUST NOT commit API keys, credentials, private URLs, or client data. All automated and manual tests MUST use synthetic data exclusively.
11. **Production transport, CSP, and provenance (integration boundary):** Production deployments MUST enforce HTTPS and a restrictive Content Security Policy (CSP), pin reviewed upstream commit SHAs, verify copied source identity, and verify actual served network/storage behavior before publication.

## 2. Per-tool data-flow registry

Every new or modified tool MUST add or update an entry in this table before review:

| Tool | Files | Classification | Inputs | Outputs & Destinations | Allowed External Origins | Storage / Telemetry | Required Controls & Exception Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **GSC Regex Generator** | `index.html`, `regex-generator.js`, `regex-ui.js` | **Class A — Local-Only** | Keyword/URL lines, sample query/URL lines, match mode, case/exclude toggles | Generated RE2 literal alternation in DOM `<textarea>`, optional OS clipboard on user click, local preview list | **None** (static outbound documentation links only) | **None** | Literal-only escaping; strict input/output/row/work bounds; descriptor validation in `previewMatches`; `textContent`-only DOM; revision + monotonic copy-attempt guards. |
| **GSC Current Page Bookmarklet** | `gsc-current-page.js` | **Class B — Explicit User-Initiated External Transfer** | Active browser tab's `window.location.hostname` and `window.location.href` | Opens Google Search Console Performance report in a new tab (`_blank`) | `https://search.google.com/search-console/performance/search-analytics` | **None** | **Documented exception:** executes only when manually clicked by the user as a browser bookmarklet; sends `resource_id=sc-domain:<hostname>` and `page=!<full URL>` (including path, query string, and fragment if present). Must not execute automatically or target any other origin. |
| **GA4 Reporting Regex Generator** | `index.html`, `regex-generator.js`, `regex-ui.js` | **Class A — Local-Only** | Literal dimension values, sample lines, platform/operator profile, match mode, case/exclude toggles | Generated reporting regex in textarea, optional OS clipboard, local preview | **None** (static documentation links only) | **None** | Same bounds and literal descriptor validation as GSC. Fixed output-only wildcard wrappers for GA4 full-match reporting; never compile these wrappers in the local preview. Audience conditions and browser-side GA4 event creation/modification explicitly out of scope. |

## 3. Current controls, assumptions, and limitations

### Input bounds and Unicode handling (`regex-generator.js`)

- **Raw limits:** Keyword input is capped at `32,768` UTF-16 code units; copyable expressions at `4,096` UTF-16 code units; sample input at `50,000` UTF-16 code units; preview rows at `2,000` non-blank lines; estimated preview work at `10,000,000` units.
- **Pre-construction output bound:** Both generation helpers count escaped UTF-16 code units, separators, groups, flags, anchors and fixed GA4 wrappers before escaping or assembling either output or preview descriptor. The 4,096-code-unit application cap is not an asserted universal GA4 limit.
- **Validation:** Rejects non-string inputs, control characters (`U+0000–U+0008`, `U+000B`, `U+000C`, `U+000E–U+001F`, `U+007F–U+009F`), bidirectional formatting controls (`U+061C`, `U+200E`, `U+200F`, `U+202A–U+202E`, `U+2066–U+2069`), and unpaired UTF-16 surrogates (`U+D800–U+DFFF`).
- **Invisible-character warnings:** Both keyword and sample inputs are scanned for tabs (`U+0009`), soft hyphens (`U+00AD`), combining grapheme joiners (`U+034F`), Mongolian vowel separators (`U+180E`), zero-width spaces/joiners (`U+200B`, `U+200C`, and `U+200D` outside valid emoji ZWJ sequences), line/paragraph separators (`U+2028`, `U+2029`), word joiners / invisible math operators (`U+2060–U+2064`), and BOM (`U+FEFF`). Legitimate multilingual scripts and emoji (including emoji ZWJ sequences such as `👩‍💻` and variation selectors) are preserved without rejection.
- **No normalization & literal trimming contract:** Unicode normalization (NFC, NFD, NFKC, NFKD) is **not** performed. Inputs are split strictly on `\r\n`, `\n`, or `\r` (`U+2028` and `U+2029` are not split as newlines and trigger a warning). Keyword terms are trimmed via `String.prototype.trim()` and deduplicated before literal escaping. Non-blank sample lines are filtered with `.trim()` for emptiness but preserve their raw line content for literal preview matching.

### Preview contract and workload estimate assumptions

- **Literal-only descriptor contract:** `previewMatches` does not trust arbitrary caller-supplied regex bodies. It validates the pattern descriptor (`terms`, `mode`, `body`, `pattern`), re-validates every term as a non-empty trimmed literal, reconstructs the escaped literal alternation from `terms` and `mode`, verifies exact consistency with `body`/`pattern`, derives case sensitivity from the validated flag (rejecting conflicting explicit settings), and compiles only the reconstructed literal body. Descriptor reconstruction is also bounded before construction.
- **Workload estimate assumptions & limitations:** The budget `pattern.length * (sampleInput.length + values.length) <= 10,000,000` bounds approximate literal comparison work (expression size × scanned input characters and rows). It is a conservative heuristic, **not** a guarantee of wall-clock execution time, `RegExp` compilation time, JS engine internals, or DOM layout/reflow cost (DOM rendering is separately capped at 200 rows). The local preview compiles only escaped literal alternations and optional anchors, with no user-controlled quantifiers, backreferences or lookarounds. GA4 full-match reporting output can contain fixed wildcard wrappers; those are never compiled by the local preview and are intended only for reporting filters, not browser-side event rules. Oversized pastes briefly enter the native `<textarea>` before the debounced `input` handler validates and clears output. Preview runs synchronously on the main thread using JavaScript's `/u` / `/iu` engine (not Google's RE2 engine); no Web Workers or runtime dependencies are used unless slow-device measurements demonstrate a concrete need.

### Clipboard concurrency and device boundaries (`regex-ui.js`)

- Copy handlers track both input `revision` and a monotonic `copyAttempt` counter so neither stale input edits nor older concurrent clipboard promises can overwrite newer status text or focus/select the output.
- **OS boundary:** Once `navigator.clipboard.writeText(...)` is invoked, an already-started OS clipboard write cannot be cancelled if the user subsequently edits inputs; only stale UI callbacks are suppressed.
- Browser extensions, OS clipboard managers, browser session-restore behavior, and compromised same-origin or third-party scripts remain outside the tool's control. Use synthetic, non-sensitive test data.

## 4. Automated CI and required branch protection

### Continuous Integration (`.github/workflows/ci.yml`)

- Runs automatically on every `pull_request` and `push` to `main`.
- Uses minimal workflow permissions (`permissions: {}` at workflow level; `contents: read` at job level) and pins all third-party GitHub Actions to immutable commit SHAs (`persist-credentials: false`).
- Executes all committed test suites on Node.js (`tests/regex-generator.test.js`, `tests/regex-security.test.js`, `tests/regex-ui-security.test.js`) and fails closed on any non-zero exit code.

### Required repository branch protection (Documentation Only)

The repository owner MUST configure the following branch protection rules for `main` in GitHub Settings (not modified automatically by PRs):

- Require a pull request before merging (block direct pushes to `main`).
- Require at least 1 independent approving review when an eligible independent reviewer is available, and enable **Dismiss stale pull request approvals when new commits are pushed** when formal approvals are required. For a solo maintainer without an eligible independent reviewer, the formal GitHub approval requirement may remain disabled; the independent security review remains a mandatory manual merge gate. Before merging, the maintainer MUST record independent review findings against the exact PR head, resolve all blocking findings, and verify that mandatory CI checks pass at that head. An AI review comment is evidence for this manual gate, not a formal GitHub approval. Any subsequent substantive change requires renewed review; documentation-only changes require verification of the delta and passing CI. This exception does not permit bypassing required status checks.
- Require status checks to pass before merging: select **`Security & Regression Tests`** (job `test` from `.github/workflows/ci.yml`) and require branches to be up to date before merging.
- Restrict force pushes and branch deletions on `main`.

## 5. Security acceptance criteria and fail-closed release checklist

Releases and merges are **fail-closed**: missing checks, unreviewed diffs, or unverified integration controls block release.

### Acceptance criteria (standalone repository PR)

- [ ] Per-tool data-flow entry in Section 2 is complete and accurate; any Class B external transfer is explicitly disclosed.
- [ ] Zero new runtime dependencies, `eval`/`Function` calls, HTML injection sinks, or undocumented network/storage calls.
- [ ] All committed Node.js test suites pass with exit code `0` locally and in GitHub Actions CI (`Security & Regression Tests`).
- [ ] Regression tests cover input/output/workload bounds, literal-only preview contract, Unicode handling (both inputs), XSS resistance, and async/clipboard concurrency.
- [ ] Real browser smoke verification completed (or exact scope limitations explicitly documented).
- [ ] Independent security review findings recorded against the exact PR head, all blocking findings resolved, and formal approval obtained when an eligible independent reviewer is available; otherwise the documented solo-maintainer manual gate is satisfied.

### Release checklist (personal-site production integration PR)

Production publication on `dan-mekinec.com` MUST be a separate integration PR that records explicit verification evidence for all items below before deploy:

- [ ] **Pinned upstream provenance:** Exact reviewed `danmekinec/seo-tools` commit SHA pinned and copied file hashes verified.
- [ ] **Third-party script & analytics isolation:** Confirmed zero analytics, tag managers, or third-party scripts load on interactive tool pages (including post-consent states).
- [ ] **HTTPS & restrictive CSP:** Verified served HTTPS headers and restrictive Content Security Policy on the Cloudflare preview.
- [ ] **Live preview network & storage inspection:** Inspected actual served network requests (`fetch`/XHR/beacon = none for Class A tools), cookies, and Web Storage (`localStorage`/`sessionStorage` = unused).
- [ ] **Real browser functional & UI checks:** Tested oversized paste, invalid characters, invisible-character warnings in both inputs, HTML-like text, include/exclude, error recovery, native clipboard success/failure, and mobile layout.
- [ ] **RE2 and live reporting verification:** Validated representative generated patterns against Google Search Console (especially Unicode case folding) and live GA4 Explorations/reporting filters, covering full regex and partial regex where actually offered, supported inclusion and inverse exclusion operators (record unavailable operators as unsupported), both case-sensitivity settings and expression length acceptance near the application cap. Record actual interface/operator, synthetic test inputs and observed results; do not infer acceptance from the local preview or treat the application cap as a GA4 guarantee. Audience conditions and browser-side event creation/modification remain outside scope.

## 6. Reporting vulnerabilities

Use GitHub's private vulnerability reporting feature if available, or contact the maintainer through [dan-mekinec.com/#contact](https://dan-mekinec.com/#contact). Do not publish exploit details, credentials, or sensitive input in public issues. Include affected commit SHA, impact, and a minimal synthetic reproduction. No response-time guarantee is implied.
