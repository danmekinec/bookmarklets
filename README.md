# SEO Tools

Free, open-source SEO tools for everyday search analysis, technical SEO and browser-based workflows. Built and maintained by [Dan Mekinec](https://dan-mekinec.com/).

**[Explore the free SEO tools →](https://dan-mekinec.com/tools/)**

No sign-up, API keys, paid subscriptions or external runtime dependencies.

## Available tools

### Google Search Console regex generator

**[Open the regex generator](https://dan-mekinec.com/tools/gsc-regex-generator/)**

Convert keyword or URL lists into regular expressions for Google Search Console's Performance report.

- Segment branded and non-branded search queries.
- Filter groups of landing pages or keyword variants.
- Choose contains, exact, prefix or suffix matching, with optional case sensitivity.
- Automatically escape special characters and remove duplicates.
- Preview sample matches and copy the generated RE2 expression.

For non-branded analysis, use the generated brand expression with GSC's **Doesn't match regex** operator. The sample preview uses JavaScript rather than RE2, so verify matches in Search Console, particularly for Unicode case folding.

**Input, normalization, and limits:**

- No Unicode normalization (NFC/NFD/NFKC/NFKD) is applied; matching is strictly literal.
- Keyword lines are split on `\r\n`, `\n`, or `\r`, trimmed of surrounding whitespace, and deduplicated.
- Non-blank sample lines keep their exact text (including leading/trailing spaces) for literal preview matching; whitespace-only lines are ignored.
- Disallowed control characters, bidirectional formatting controls, and unpaired surrogates are rejected. Tabs, line/paragraph separators (`U+2028`/`U+2029`), and invisible formatting characters trigger non-blocking warnings in both keyword and sample inputs while preserving legitimate multilingual characters and emoji.
- The tool caps raw keyword input at 32,768 UTF-16 code units, copyable expressions at 4,096 UTF-16 code units, sample input at 50,000 UTF-16 code units, preview rows at 2,000 non-blank lines (first 200 rendered), and estimated preview work at 10,000,000 heuristic units (a comparison-work estimate, not a wall-clock time guarantee).

Reference: [Google Search Console Performance report documentation](https://support.google.com/webmasters/answer/17011165).

### Google Analytics 4 regex filters (standalone preview)

The standalone interface in `index.html` supports GA4 reporting regex with full- and partial-operator profiles. GA4 regex defaults to full matching and case sensitivity. Use literal dimension values such as page paths, event names, campaign names or traffic sources.

- Explorations: choose a dimension filter with full regex. The contains/prefix/suffix modes add fixed output-only wildcard wrappers; exact mode does not.
- Report Add filter controls: use the profile that matches the actual regex operator offered. Select partial only for an explicit partial-regex operator. Ordinary report table Search is literal case-insensitive contains; report comparisons document exact/contains operators, not general regex support. Do not paste expressions into non-regex controls.
- Exclusion: select the corresponding inverse regex operator if offered; otherwise exclusion is unsupported in that interface. Local excluded rows are illustrative, not evidence of live exclusion support.
- Data API consumers: choose FULL_REGEXP or PARTIAL_REGEXP, set caseSensitive consistently with the chosen flag, and wrap the filter in notExpression for exclusion. The generator does not call the API.

The preview compiles only the bounded literal matcher. The complete generated expression is bounded to 4,096 UTF-16 code units before construction, including flags, anchors, alternation and fixed wrappers. This is an application limit, not a documented universal GA4 reporting limit. Audience conditions and browser-side event creation/modification are outside scope.

Both exported helpers reject oversized expressions before construction. Omitted match mode is contains; omitted case sensitivity is insensitive for GSC and sensitive for GA4. Invalid modes, platforms and non-boolean case settings are rejected. The preview derives case sensitivity from its validated descriptor and rejects a conflicting explicit setting.

References: [Google Analytics regex](https://support.google.com/analytics/answer/1034324), [Reports vs Explorations](https://support.google.com/analytics/answer/9371379), [Comparisons](https://support.google.com/analytics/answer/9269518), [GA4 Data API filter types](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/FilterExpression). The dedicated personal-site page is planned, not deployed.

## SEO bookmarklets

### GSC Current Page

Open the current page directly in the Google Search Console Performance report for its domain.

1. Create a new browser bookmark named `GSC Current Page`.
2. Paste the code from [gsc-current-page.js](./gsc-current-page.js) into the bookmark's URL field.
3. Save the bookmark and click it while viewing a page from a domain you can access in Search Console.

**Data-transfer disclosure:** Unlike the local-only regex generator, clicking this bookmarklet intentionally navigates a new tab to `https://search.google.com/search-console/performance/search-analytics` and sends the active page's hostname (`sc-domain:<hostname>`) and full URL (`window.location.href`, including query parameters and URL fragment if present) to Google Search Console.

## Project principles

- **Practical:** solve recurring SEO tasks rather than replicate entire SEO platforms.
- **Accessible:** free tools that work directly in a modern browser.
- **Privacy-respecting:** the regex generator runs strictly locally with zero network requests or storage; tools that navigate externally (such as the GSC Current Page bookmarklet) do so only on explicit user click and disclose every transmitted field. The personal website's optional analytics are governed by its [privacy policy](https://dan-mekinec.com/privacy/), and interactive production tool pages must exclude third-party scripts even after consent.
- **Open source:** inspect the implementation, report issues and propose improvements.
- **Lightweight:** no runtime framework or third-party API required for the current tools.

## Development

This repository is the public source of truth for the reusable tool scripts. The production tools on [dan-mekinec.com/tools/](https://dan-mekinec.com/tools/) use reviewed, version-pinned copies, so changes here do not automatically change the live website.

Open `index.html` from a local checkout to test the standalone interface. With Node.js installed, run all three regression and security test suites from the repository root:

```bash
node tests/regex-generator.test.js
node tests/regex-security.test.js
node tests/regex-ui-security.test.js
```

No package installation is required. Before submitting changes, satisfy the mandatory requirements and release checklist in [SECURITY.md](./SECURITY.md). GitHub Pages hosting is not required.

## Feedback and contributions

[Open an issue](https://github.com/danmekinec/seo-tools/issues) to report a bug, suggest a new SEO tool or propose an improvement. Pull requests are welcome.

## Security

See [SECURITY.md](./SECURITY.md) for the enforceable security baseline, per-tool data-flow registry, CI requirements, and private vulnerability reporting guidance.

## License

[MIT](./LICENSE).
