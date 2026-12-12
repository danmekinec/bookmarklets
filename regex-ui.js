"use strict";
const $ = id => document.getElementById(id);
function render() {
  const mode = $("mode").value, sensitive = $("case").checked, exclude = $("exclude").checked;
  const result = buildPattern($("terms").value, mode, sensitive);
  $("output").value = result.pattern;
  $("copy").disabled = !result.pattern;
  $("status").textContent = "";
  $("count").textContent = result.terms.length + " unique terms · " + result.pattern.length + " UTF-16 code units";
  $("limit").textContent = result.pattern.length > 4096 ? "Warning: exceeds the commonly reported 4,096-character GSC filter limit. Reduce the list before use." : "";
  $("operator").textContent = exclude ? "Doesn't match regex" : "Matches regex";
  $("results").replaceChildren();
  if (!result.pattern) return;
  if (result.pattern.length > 4096 || $("samples").value.length > 100000) {
    $("results").textContent = "Preview skipped: reduce the expression or sample size.";
    return;
  }
  const rows = previewMatches(result, $("samples").value, sensitive);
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
function refresh() { $("summary").textContent = ""; render(); }
for (const id of ["terms","mode","case","exclude","samples"]) $(id).addEventListener("input", refresh);
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("output").value);
    $("status").textContent = "Copied.";
  } catch {
    $("output").focus(); $("output").select();
    $("status").textContent = "Use Ctrl+C or your device's copy command.";
  }
});
refresh();
