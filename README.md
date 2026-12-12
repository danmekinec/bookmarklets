# SEO Browser Tools

Small, open-source browser bookmarklets and standalone tools for SEO and web workflows. No external runtime dependencies.

**[Browse free SEO tools at dan-mekinec.com](https://dan-mekinec.com/tools/)**

This repository is the public source code and testing ground for the tools published on Dan Mekinec's personal website. The website integrates reviewed, version-pinned copies of the tool scripts.

## Google Search Console — Regex generator

**[Use the Google Search Console regex generator](https://dan-mekinec.com/tools/gsc-regex-generator/)**

Paste one keyword or URL per line, choose contains/exact/prefix/suffix matching, and copy the generated expression into GSC's Custom (regex) filter.

- Literal input is escaped, trimmed and deduplicated.
- Case-insensitive and case-sensitive RE2 patterns are supported.
- For non-branded filtering, select the exclusion option and use GSC's **Doesn't match regex** operator; no unsupported negative lookahead is generated.
- Sample matching is a JavaScript approximation, not an actual RE2 engine. Verify results in GSC, especially for Unicode case folding.
- A warning appears above the commonly reported 4,096-character limit; the counter measures UTF-16 code units, not an independently verified GSC limit metric.
- Input stays in the browser; the tool has no telemetry, storage or outbound data requests.

Reference: [Google Search Console advanced filtering](https://support.google.com/webmasters/answer/17011165).

### Development

Run `node tests/regex-generator.test.js` from the repository root. No package installation is required. For manual QA, open `index.html` from a local checkout and test each match mode, case sensitivity, exclusion, clipboard and mobile layout. The standalone HTML page is retained for local development; GitHub Pages hosting is not required. Website releases are managed separately through the personal website's version-pinned integration.


## Google Search Console — Current page

Opens the current URL you're viewing in the Google Search Console Performance report for the current domain.

### Install

1. Create a new bookmark in your browser.
2. Give it a name such as `GSC Current Page`.
3. Paste the code from [`gsc-current-page.js`](./gsc-current-page.js) into the bookmark URL field, then save the bookmark.
4. Open a page from a domain you have access to in GSC, then click the saved bookmarklet. It will open that URL in GSC for you to analyze.
