"use strict";

const LIMITS = Object.freeze({"termChars":32768,"sampleChars":50000,"patternChars":4096,"previewRows":2000,"previewWork":10000000});

function validateText(input,max,label){
  if(typeof input!=="string")throw new Error(label+" must be text.");
  if(input.length>max)throw new Error(label+" exceeds "+max.toLocaleString("en-US")+" characters. Reduce the input.");
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(input)||/[\ud800-\udfff]/u.test(input))throw new Error(label+" contains control, bidirectional formatting, or invalid Unicode characters. Remove them before continuing.");
}

function buildPattern(input, mode="contains", caseSensitive=false) {
  validateText(input,LIMITS.termChars,"Keyword list");
  if(!["contains","exact","prefix","suffix"].includes(mode)) throw new Error("Unknown match mode.");
  const terms=[...new Set(input.split(/\r\n|\n|\r/).map(s=>s.trim()).filter(Boolean))];
  const escaped=terms.map(s=>s.replace(/[\\^$.*+?()[\]{}|]/g,"\\$&"));
  const body=escaped.length?(["exact","prefix"].includes(mode)?"^":"")+"("+escaped.join("|")+")"+(["exact","suffix"].includes(mode)?"$":""):"";
  return {terms,body,pattern:body?(caseSensitive?"(?-i)":"(?i)")+body:"",warning:/[\t\u00ad\u200b-\u200d\u2060\ufeff]/u.test(input)?"Input contains tabs or invisible formatting characters. Check that they are intentional.":""};
}

function previewMatches(result, sampleInput, caseSensitive=false) {
  if (!result.pattern) return [];
  validateText(sampleInput,LIMITS.sampleChars,"Sample list");
  if(result.pattern.length>LIMITS.patternChars)throw new Error("Preview skipped: expression exceeds the preview limit.");
  const values=sampleInput.split(/\r\n|\n|\r/).filter(s=>s.trim());
  if(values.length>LIMITS.previewRows||result.pattern.length*(sampleInput.length+values.length)>LIMITS.previewWork)throw new Error("Preview skipped: reduce the number or length of samples or terms.");
  // Generated literal alternatives only; this is a JS approximation, not RE2.
  const regex=new RegExp(result.body,caseSensitive?"u":"iu");
  return values.map(value=>({value,match:regex.test(value)}));
}

if (typeof module !== 'undefined') module.exports = { LIMITS, buildPattern, previewMatches };
