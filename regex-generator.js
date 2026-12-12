"use strict";

function buildPattern(input, mode="contains", caseSensitive=false) {
  const terms=[...new Set(input.split(/\r\n|\n|\r/).map(s=>s.trim()).filter(Boolean))];
  const escaped=terms.map(s=>s.replace(/[\\^$.*+?()[\]{}|]/g,"\\$&"));
  if(!["contains","exact","prefix","suffix"].includes(mode)) throw new Error("Unknown match mode");
  const body=escaped.length?(["exact","prefix"].includes(mode)?"^":"")+"("+escaped.join("|")+")"+(["exact","suffix"].includes(mode)?"$":""):"";
  return {terms,body,pattern:body?(caseSensitive?"(?-i)":"(?i)")+body:""};
}

function previewMatches(result, sampleInput, caseSensitive=false) {
  if (!result.pattern) return [];
  // JS is a preview only, not a RE2 engine; inputs are escaped literals.
  const regex=new RegExp(result.body,caseSensitive?"u":"iu");
  return sampleInput.split(/\r\n|\n|\r/).filter(s=>s.trim()).map(value=>({value,match:regex.test(value)}));
}

if (typeof module !== 'undefined') module.exports = { buildPattern, previewMatches };
