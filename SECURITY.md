# Security policy

## Scope and baseline

The public SEO toolkit runs in the browser. The current generator treats all supplied terms as literals and does not execute user-authored code or raw regular expressions.

- Do not transmit, persist, log or attach user inputs or outputs to analytics.
- Interactive production tool pages should not load third-party scripts, even with sitewide analytics consent. This is a release requirement for the personal-site integration, not a claim about the currently deployed version.
- Bound raw input before splitting, escaping or compiling. Bound regex length, preview rows and estimated preview work. Reject oversized input rather than silently truncating it.
- Use textContent, element creation and textarea values for untrusted text; avoid HTML injection sinks, eval and Function.
- Do not add runtime dependencies without review. Pin upstream revisions, verify source identity and review the diff before syncing to production.
- Keep production CSP and HTTPS enabled. Test actual browser behavior, network requests and security headers before release.
- Never commit API keys, credentials, private URLs or client data.

## Current controls and limitations

The hardened generator limits term input to 32,768 UTF-16 code units and copyable expressions to 4,096. Preview allows at most 50,000 sample code units, 2,000 nonblank rows and 10 million estimated pattern/sample work units. These are conservative application limits, not guarantees of wall-clock time or official GSC limits. Preview still runs on the browser main thread using escaped literal alternatives; it is not an RE2 engine. Input events are debounced and stale output cleared. Control and bidi formatting characters and unpaired surrogates are rejected; tabs and selected invisible characters are flagged.

Browser extensions, clipboard managers, browser restore behavior and compromised same-origin or third-party scripts are outside the generator's direct control. No tool can guarantee secrecy on a compromised device. Use non-sensitive test data.

## Release verification

Run the existing regression suite and security assertions. Test oversized paste, invalid characters, HTML-like text, include/exclude, clipboard success and failure, error recovery and mobile layout in an actual browser. Inspect network activity and CSP on the deployed preview. Confirm analytics isolation and absence of input transmission before publishing a hardened version.

## Reporting vulnerabilities

Use GitHub's private vulnerability reporting feature if available, or contact the maintainer through https://dan-mekinec.com/#contact. Do not publish exploit details, credentials or sensitive input in public issues. Include affected revision, impact and a minimal synthetic reproduction. No response-time guarantee is implied.
