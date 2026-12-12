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

const REGEX_META = /[\\^$.*+?()[\]{}|]/g;
const FULL_WILDCARD = "[\\s\\S]*";

function layout(mode, sensitive, full = false) {
  return {
    flag: sensitive ? "(?-i)" : "(?i)",
    prefix: full ? "^" + (mode === "contains" || mode === "suffix" ? FULL_WILDCARD : "")
      : (mode === "exact" || mode === "prefix" ? "^" : ""),
    suffix: full ? (mode === "contains" || mode === "prefix" ? FULL_WILDCARD : "") + "$"
      : (mode === "exact" || mode === "suffix" ? "$" : "")
  };
}

function groupLength(terms) {
  // UTF-16 length: parentheses, separators, literal code units and escape prefixes.
  let length = 2 + terms.length - 1;
  for (const term of terms) {
    length += term.length;
    for (const unused of term.matchAll(REGEX_META)) length++;
    if (length > LIMITS.patternChars) throw new Error("Expression exceeds the conservative 4,096 UTF-16 code unit tool limit. Reduce the list.");
  }
  return length;
}

function checkOutputLength(length, shape) {
  if (length + shape.flag.length + shape.prefix.length + shape.suffix.length > LIMITS.patternChars) {
    throw new Error("Expression exceeds the conservative 4,096 UTF-16 code unit tool limit. Reduce the list.");
  }
}

function compileGroup(terms) {
  return "(" + terms.map(s => s.replace(REGEX_META, "\\$&")).join("|") + ")";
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
  if (result.pattern.length > LIMITS.patternChars || result.body.length > LIMITS.patternChars) {
    throw new Error("Preview skipped: expression exceeds the preview limit.");
  }
  const shape = layout(result.mode, result.pattern.startsWith("(?-i)"));
  checkOutputLength(groupLength(result.terms), shape);
  const expectedBody = shape.prefix + compileGroup(result.terms) + shape.suffix;
  if (
    result.body !== expectedBody ||
    (result.pattern !== "(?i)" + expectedBody && result.pattern !== "(?-i)" + expectedBody)
  ) {
    throw new Error("Preview skipped: invalid pattern descriptor.");
  }
  return expectedBody;
}

function buildPattern(input, mode = "contains", caseSensitive = false) {
  return buildPlatformPattern(input, mode, caseSensitive, "gsc").result;
}

function previewMatches(result, sampleInput, caseSensitive) {
  const expectedBody = validatePatternDescriptor(result);
  if (expectedBody === null) return [];
  const descriptorSensitive = result.pattern.startsWith("(?-i)");
  if (caseSensitive !== undefined && caseSensitive !== descriptorSensitive) {
    throw new Error("Preview skipped: case sensitivity disagrees with pattern descriptor.");
  }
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
  const regex = new RegExp(expectedBody, descriptorSensitive ? "u" : "iu");
  return values.map((value) => ({ value, match: regex.test(value) }));
}

// Reporting filters only; preview continues to use the validated literal descriptor.
function buildPlatformPattern(input, mode = "contains", caseSensitive, platform = "gsc") {
  if (!["gsc", "ga4-full", "ga4-partial"].includes(platform)) throw new Error("Unknown target platform.");
  if (!VALID_MODES.includes(mode)) throw new Error("Unknown match mode.");
  const sensitive = caseSensitive === undefined ? platform !== "gsc" : caseSensitive;
  if (typeof sensitive !== "boolean") throw new Error("Case sensitivity must be boolean.");
  validateText(input, LIMITS.termChars, "Keyword list");
  // No Unicode normalization: split on CR/LF and trim each term literally.
  const terms = [...new Set(input.split(/\r\n|\n|\r/).map(s => s.trim()).filter(Boolean))];
  const literal = layout(mode, sensitive);
  const target = layout(mode, sensitive, platform === "ga4-full");
  let body = "", pattern = "", output = "";
  if (terms.length) {
    // Preflight both expressions before escaping or materializing either one.
    const length = groupLength(terms);
    checkOutputLength(length, literal);
    checkOutputLength(length, target);
    const group = compileGroup(terms);
    body = literal.prefix + group + literal.suffix;
    pattern = literal.flag + body;
    // Fixed wildcard wrappers are output only; the preview receives the literal descriptor.
    output = platform === "ga4-full" ? target.flag + target.prefix + group + target.suffix : pattern;
  }
  const result = Object.freeze({
    terms: Object.freeze(terms), mode, body, pattern,
    warning: getInvisibleWarning(input, "Keyword list")
  });
  return Object.freeze({ result, pattern: output });
}

if (typeof module !== "undefined") {
  module.exports = { LIMITS, buildPattern, previewMatches, getInvisibleWarning, buildPlatformPattern };
}
