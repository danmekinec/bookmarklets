"use strict";
const $ = id => document.getElementById(id);
let timer;
let revision = 0;
function reset() {
  $("output").value = "";
  $("copy").disabled = true;
  for (const id of ["status","count","limit","summary"]) $(id).textContent = "";
  $("results").replaceChildren();
}
function render() {
  reset();
  const mode = $("mode").value, sensitive = $("case").checked, exclude = $("exclude").checked;
  $("operator").textContent = exclude ? "Doesn't match regex" : "Matches regex";
  let result;
  try {
    result = buildPattern($("terms").value, mode, sensitive);
  } catch (error) {
    $("limit").textContent = error instanceof Error ? error.message : "Unable to generate a filter.";
    return;
  }
  $("count").textContent = result.terms.length + " unique terms · " + result.pattern.length + " UTF-16 code units";
  if (result.pattern.length > LIMITS.patternChars) {
    $("limit").textContent = "Expression exceeds the conservative 4,096-character tool limit. Reduce the list before copying.";
    return;
  }
  $("limit").textContent = result.warning;
  $("output").value = result.pattern;
  $("copy").disabled = !result.pattern;
  if (!result.pattern) return;
  let rows;
  try {
    rows = previewMatches(result, $("samples").value, sensitive);
  } catch (error) {
    $("summary").textContent = error instanceof Error ? error.message : "Unable to preview matches.";
    return;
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
$("copy").addEventListener("click", async () => {
  const value = $("output").value;
  if ($("copy").disabled || !value) return;
  const current = revision;
  try {
    await navigator.clipboard.writeText(value);
    if (revision === current) $("status").textContent = "Copied.";
  } catch {
    if (revision !== current) return;
    $("output").focus(); $("output").select();
    $("status").textContent = "Use Ctrl+C or your device's copy command.";
  }
});
render();
