"use strict";

const LIMITS = Object.freeze({
  termChars: 32768,
  sampleChars: 50000,
  patternChars: 4096,
  previewRows: 2000,
  previewWork: 10000000
});

const VALID_MODES = Object.freeze(["contains", "exact", "prefix", "suffix"]);
const DISALLOWED_CHARS_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;
const UNPAIRED_SURROGATE_RE = /[\ud800-\udfff]/u;
const INVISIBLE_WARNING_RE = /[\t\u00ad\u034f\u180e\u200b-\u200d\u2028\u2029\u2060-\u2064\ufeff]/gu;
const EMOJI_ZWJ_RE = /(?:\p{Extended_Pictographic}\ufe0f?\u200d)+(?:\p{Extended_Pictographic}\ufe0f?)/gu;

function validateText(input, max, label) {
  if (typeof input !== "string") throw new Error(label + " must be text.");
  if (input.length > max) throw new Error(label + " exceeds " + max.toLocaleString("en-US") + " characters. Reduce the input.");
  if (DISALLOWED_CHARS_RE.test(input) || UNPAIRED_SURROGATE_RE.test(input)) {
    throw new Error(label + " contains control, bidirectional formatting, or invalid Unicode characters. Remove them before continuing.");
  }
}

function getInvisibleWarning(input, label = "Input") {
  if (typeof input !== "string" || !input) return "";
  // Preserve legitimate emoji ZWJ sequences (e.g. 👩‍💻) without false-positive warnings.
  const stripped = input.replace(EMOJI_ZWJ_RE, "");
  const matches = stripped.match(INVISIBLE_WARNING_RE);
  if (!matches) return "";
  const codes = [...new Set(matches.map((ch) => "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")))];
  const shown = codes.slice(0, 5).join(", ") + (codes.length > 5 ? ", ..." : "");
  return `${label} contains tabs, line separators, or invisible formatting characters (${shown}). Check that they are intentional.`;
}

function compileLiteralBody(terms, mode) {
  if (!terms.length) return "";
  const escaped = terms.map((s) => s.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"));
  const prefix = mode === "exact" || mode === "prefix" ? "^" : "";
  const suffix = mode === "exact" || mode === "suffix" ? "$" : "";
  return prefix + "(" + escaped.join("|") + ")" + suffix;
}

function validatePatternDescriptor(result) {
  if (!result || typeof result !== "object" || typeof result.pattern !== "string") {
    throw new Error("Preview skipped: invalid pattern descriptor.");
  }
  if (result.pattern === "") {
    if (result.body !== undefined && result.body !== "") {
      throw new Error("Preview skipped: invalid pattern descriptor.");
    }
    if (result.terms !== undefined && (!Array.isArray(result.terms) || result.terms.length !== 0)) {
      throw new Error("Preview skipped: invalid pattern descriptor.");
    }
    return null;
  }
  if (!Array.isArray(result.terms) || result.terms.length === 0 || !VALID_MODES.includes(result.mode) || typeof result.body !== "string") {
    throw new Error("Preview skipped: invalid pattern descriptor.");
  }
  let totalTermChars = 0;
  for (const term of result.terms) {
    validateText(term, LIMITS.termChars, "Keyword term");
    if (!term || term !== term.trim() || /[\r\n]/.test(term)) {
      throw new Error("Preview skipped: invalid pattern descriptor.");
    }
    totalTermChars += term.length;
    if (totalTermChars > LIMITS.termChars) {
      throw new Error("Preview skipped: invalid pattern descriptor.");
    }
  }
  const expectedBody = compileLiteralBody(result.terms, result.mode);
  if (
    result.body !== expectedBody ||
    (result.pattern !== "(?i)" + expectedBody && result.pattern !== "(?-i)" + expectedBody)
  ) {
    throw new Error("Preview skipped: invalid pattern descriptor.");
  }
  return expectedBody;
}

function buildPattern(input, mode = "contains", caseSensitive = false) {
  validateText(input, LIMITS.termChars, "Keyword list");
  if (!VALID_MODES.includes(mode)) throw new Error("Unknown match mode.");
  // No Unicode normalization is performed; split strictly on CR/LF and trim each term literally.
  const terms = [...new Set(input.split(/\r\n|\n|\r/).map((s) => s.trim()).filter(Boolean))];
  const body = compileLiteralBody(terms, mode);
  const pattern = body ? (caseSensitive ? "(?-i)" : "(?i)") + body : "";
  return Object.freeze({
    terms: Object.freeze(terms),
    mode,
    body,
    pattern,
    warning: getInvisibleWarning(input, "Keyword list")
  });
}

function previewMatches(result, sampleInput, caseSensitive = false) {
  const expectedBody = validatePatternDescriptor(result);
  if (expectedBody === null) return [];
  validateText(sampleInput, LIMITS.sampleChars, "Sample list");
  if (result.pattern.length > LIMITS.patternChars) {
    throw new Error("Preview skipped: expression exceeds the preview limit.");
  }
  // Sample rows preserve leading/trailing whitespace for literal matching; blank lines are ignored.
  const values = sampleInput.split(/\r\n|\n|\r/).filter((s) => s.trim());
  if (values.length === 0) return [];
  // Heuristic comparison-work bound (not a hard wall-clock or compilation limit).
  if (values.length > LIMITS.previewRows || result.pattern.length * (sampleInput.length + values.length) > LIMITS.previewWork) {
    throw new Error("Preview skipped: reduce the number or length of samples or terms.");
  }
  // Compile only the reconstructed literal-only alternation; JS approximation, not RE2.
  const regex = new RegExp(expectedBody, caseSensitive ? "u" : "iu");
  return values.map((value) => ({ value, match: regex.test(value) }));
}

// Reporting filters only; preview continues to use the validated literal descriptor.
function buildPlatformPattern(input, mode, caseSensitive, platform = "gsc") {
  if (!["gsc", "ga4-full", "ga4-partial"].includes(platform)) throw new Error("Unknown target platform.");
  const result = buildPattern(input, mode, caseSensitive);
  if (!result.pattern) return Object.freeze({ result, pattern: "" });
  if (platform === "gsc" || platform === "ga4-partial") {
    return Object.freeze({ result, pattern: result.pattern });
  }
  const group = compileLiteralBody(result.terms, "contains");
  // Fixed wildcards are output only, not evaluated by the preview engine.
  // [\s\S] matches any character, including line/paragraph separators.
  const before = mode === "contains" || mode === "suffix" ? "[\\s\\S]*" : "";
  const after = mode === "contains" || mode === "prefix" ? "[\\s\\S]*" : "";
  const pattern = (caseSensitive ? "(?-i)" : "(?i)") + "^" + before + group + after + "$";
  return Object.freeze({ result, pattern });
}

if (typeof module !== "undefined") {
  module.exports = { LIMITS, buildPattern, previewMatches, getInvisibleWarning, buildPlatformPattern };
}
