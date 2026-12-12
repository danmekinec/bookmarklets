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

The standalone interface in `index.html` now supports GA4 reporting filters, with explicit full-match and partial-match operator profiles. GA4 defaults to case-sensitive full matching; select the partial profile only if your report offers a partial-regex operator. Use literal dimension values such as page paths, event names, campaign names or traffic sources. The copyable output adds fixed wildcard wrappers for GA4 full-match contains/prefix/suffix modes; the local preview continues to use the bounded literal-only matcher. Exclusion is an operator choice, not a negative lookahead. The application limit is not an official GA4 interface limit. Do not paste these patterns into browser-side event creation or modification rules.

References: [Google Analytics regex](https://support.google.com/analytics/answer/1034324), [GA4 Data API filter types](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/FilterExpression). The dedicated personal-site page is planned, not deployed.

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
