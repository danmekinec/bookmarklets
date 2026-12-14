"use strict";
const $ = id => document.getElementById(id);
let timer;
let revision = 0;
let copyAttempt = 0;
function reset() {
  $("output").value = "";
  $("copy").disabled = true;
  for (const id of ["status","count","limit","summary"]) $(id).textContent = "";
  $("results").replaceChildren();
}
function render() {
  reset();
  const mode = $("mode").value, sensitive = $("case").checked, exclude = $("exclude").checked;
  const sampleValue = $("samples").value;
  const platform = $("platform")?.value || "gsc";
  $("operator").textContent = platform === "gsc"
    ? (exclude ? "Doesn't match regex" : "Matches regex")
    : (exclude ? "Select the inverse " : "Select the matching ") + (platform === "ga4-full" ? "full-regex" : "partial-regex") + " operator, if offered." + (exclude ? " Otherwise exclusion is unsupported here." : "");
  if ($("platform-guide")) $("platform-guide").textContent = platform === "gsc"
    ? "In GSC: Performance → Add filter → Queries or Pages → Custom (regex)."
    : (platform === "ga4-full"
      ? "In GA4 Explorations: choose a dimension filter with full regex. In GA4 reporting filters (Add filter), use full regex only if offered."
      : "In GA4 reporting filters, use partial regex only if an explicit partial-regex operator is offered; ordinary contains is not regex. For Explorations with full regex, switch to the full profile.")
      + " Do not use ordinary report Search, non-regex comparison controls, audiences or browser-side event creation/modification. Paste only into a supported regex operator.";
  let result, pattern;
  try {
    ({ result, pattern } = buildPlatformPattern($("terms").value, mode, sensitive, platform));
  } catch (error) {
    $("limit").textContent = error instanceof Error ? error.message : "Unable to generate a filter.";
    return;
  }
  $("count").textContent = result.terms.length + " unique terms · " + pattern.length + " UTF-16 code units";
  if (pattern.length > LIMITS.patternChars) {
    $("limit").textContent = "Expression exceeds the conservative 4,096-character tool limit. Reduce the list before copying.";
    return;
  }
  $("limit").textContent = result.warning;
  $("output").value = pattern;
  $("copy").disabled = !pattern;
  if (!pattern) {
    if (sampleValue && sampleValue.length <= LIMITS.sampleChars) {
      const sampleWarning = getInvisibleWarning(sampleValue, "Sample list");
      if (sampleWarning) $("limit").textContent = sampleWarning;
    }
    return;
  }
  let rows;
  try {
    rows = previewMatches(result, sampleValue, sensitive);
  } catch (error) {
    $("summary").textContent = error instanceof Error ? error.message : "Unable to preview matches.";
    return;
  }
  const sampleWarning = sampleValue ? getInvisibleWarning(sampleValue, "Sample list") : "";
  if (sampleWarning) {
    $("limit").textContent = [result.warning, sampleWarning].filter(Boolean).join(" ");
  }
  let included = 0;
  for (const row of rows) {
    const keep = exclude ? !row.match : row.match;
    if (keep) included++;
    if ($("results").childElementCount >= 200) continue;
    const li = document.createElement("li");
    li.textContent = (keep ? "Included: " : "Excluded: ") + row.value;
    $("results").append(li);
  }
  $("summary").textContent = included + " / " + rows.length + " included" + (rows.length > 200 ? " (first 200 shown)" : "");
}
function refresh() {
  revision++;
  clearTimeout(timer);
  reset();
  timer = setTimeout(render, 150);
}
for (const id of ["terms","mode","case","exclude","samples"]) $(id).addEventListener("input", refresh);
$("platform")?.addEventListener("change", () => {
  $("case").checked = $("platform").value !== "gsc";
  refresh();
});
$("copy").addEventListener("click", async () => {
  const value = $("output").value;
  if ($("copy").disabled || !value) return;
  // An already-started OS clipboard write cannot be cancelled; guard both revision and attempt ID.
  const currentRevision = revision;
  const currentAttempt = ++copyAttempt;
  try {
    await navigator.clipboard.writeText(value);
    if (revision === currentRevision && copyAttempt === currentAttempt) {
      $("status").textContent = "Copied.";
    }
  } catch {
    if (revision !== currentRevision || copyAttempt !== currentAttempt) return;
    $("output").focus(); $("output").select();
    $("status").textContent = "Use Ctrl+C or your device's copy command.";
  }
});
render();
