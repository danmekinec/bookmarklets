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

For non-branded analysis, use the generated brand expression with GSC's **Doesn't match regex** operator. The sample preview uses JavaScript rather than RE2, so verify matches in Search Console, particularly for Unicode case folding. The tool refuses to copy expressions above a conservative 4,096 UTF-16-code-unit limit. Input and preview workloads are bounded; invalid control characters are rejected and invisible formatting is flagged.

Reference: [Google Search Console Performance report documentation](https://support.google.com/webmasters/answer/17011165).

## SEO bookmarklets

### GSC Current Page

Open the current page directly in the Google Search Console Performance report for its domain.

1. Create a new browser bookmark named `GSC Current Page`.
2. Paste the code from [gsc-current-page.js](./gsc-current-page.js) into the bookmark's URL field.
3. Save the bookmark and click it while viewing a page from a domain you can access in Search Console.

## Project principles

- **Practical:** solve recurring SEO tasks rather than replicate entire SEO platforms.
- **Accessible:** free tools that work directly in a modern browser.
- **Local-first:** the regex generator does not store or transmit inputs or outputs. The personal website's optional analytics are governed by its [privacy policy](https://dan-mekinec.com/privacy/).
- **Open source:** inspect the implementation, report issues and propose improvements.
- **Lightweight:** no runtime framework or third-party API required for the current tools.

## Development

This repository is the public source of truth for the reusable tool scripts. The production tools on [dan-mekinec.com/tools/](https://dan-mekinec.com/tools/) use reviewed, version-pinned copies, so changes here do not automatically change the live website.

Open `index.html` from a local checkout to test the standalone interface. With Node.js installed, run the regression tests from the repository root:

```bash
node tests/regex-generator.test.js
node tests/regex-security.test.js
node tests/regex-ui-security.test.js
```

No package installation is required. Before submitting changes, test the matching modes, case sensitivity, exclusion, clipboard behavior and mobile layout. GitHub Pages hosting is not required.

## Feedback and contributions

[Open an issue](https://github.com/danmekinec/seo-tools/issues) to report a bug, suggest a new SEO tool or propose an improvement. Pull requests are welcome.

## Security

See [SECURITY.md](./SECURITY.md) for the toolkit's security baseline, limitations and private vulnerability reporting guidance.

## License

[MIT](./LICENSE).
