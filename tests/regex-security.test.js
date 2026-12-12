const { LIMITS, buildPattern, previewMatches, getInvisibleWarning } = require("../regex-generator.js");
function runSecurityTests(){
 let n=0;
 const eq=(actual,expected)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error(JSON.stringify({actual,expected}));n++;};
 const rejects=(fn,part)=>{try{fn()}catch(e){if(!String(e.message).includes(part))throw e;n++;return;}throw new Error("Expected rejection: "+part);};
 for(const value of ["(a+)+$","(?=x)","a|b","[a-z]","\\1","<img src=x onerror=alert(1)>","https://example.test/a?x=1+2","${value}","a{2,4}","a.*","👩‍💻"]){
  const r=buildPattern(value,"exact",true);
  eq(previewMatches(r,value+"\nunrelated",true).map(x=>x.match),[true,false]);
 }
 eq(buildPattern("a\r\n b\n a\n \n").pattern,"(?i)(a|b)");
 eq(buildPattern("a\nb","prefix").pattern,"(?i)^(a|b)");
 eq(buildPattern("a\nb","suffix").pattern,"(?i)(a|b)$");
 eq(buildPattern(" \n").pattern,"");
 rejects(()=>buildPattern("x".repeat(4096)),"Expression exceeds");
 eq(buildPattern("a\tb").warning.length>0,true);
 eq(buildPattern("a\u200bb").warning.length>0,true);
 eq(buildPattern("普通话").warning,"");
 eq(previewMatches(buildPattern("a.b","exact"),"A.B\naxb\n a.b").map(r=>r.match),[true,false,false]);
 eq(previewMatches(buildPattern("a","exact",true),"A\na",true).map(r=>r.match),[false,true]);
 rejects(()=>buildPattern("a".repeat(LIMITS.termChars+1)),"exceeds");
 rejects(()=>buildPattern("a\0b"),"control");
 rejects(()=>buildPattern("a\u202eb"),"control");
 rejects(()=>buildPattern("a\ud800b"),"invalid Unicode");
 rejects(()=>buildPattern("a","invalid"),"Unknown");
 rejects(()=>previewMatches(buildPattern("a"),"a".repeat(LIMITS.sampleChars+1)),"exceeds");
 rejects(()=>previewMatches(buildPattern("a"),"a\n".repeat(LIMITS.previewRows+1)),"reduce");
 rejects(()=>previewMatches(buildPattern("a".repeat(4000)),"b".repeat(3000)),"reduce");
 rejects(()=>previewMatches({terms:["a".repeat(4096)],mode:"contains",body:"("+"a".repeat(4096)+")",pattern:"(?i)("+"a".repeat(4096)+")"},"a"),"expression exceeds");
 rejects(()=>previewMatches(buildPattern("a"),"a\u0000"),"control");
 eq(previewMatches(buildPattern("a"),"a\nb").map(r=>r.match),[true,false]);

 // L1: Expanded invisible/line-separator warnings for both inputs, multilingual/emoji preservation, and no normalization.
 for(const [ch,code] of [["\t","U+0009"],["\u00ad","U+00AD"],["\u034f","U+034F"],["\u180e","U+180E"],["\u200b","U+200B"],["\u200c","U+200C"],["\u200d","U+200D"],["\u2028","U+2028"],["\u2029","U+2029"],["\u2060","U+2060"],["\u2061","U+2061"],["\u2064","U+2064"],["\ufeff","U+FEFF"]]){
  const kwWarn=buildPattern("a"+ch+"b").warning;
  const sampleWarn=getInvisibleWarning("a"+ch+"b","Sample list");
  eq(kwWarn.includes(code),true);
  eq(sampleWarn.includes(code),true);
  eq(sampleWarn.includes("Sample list"),true);
 }
 for(const text of ["普通话","naïve résumé","مرحبا","नमस्ते","👩‍💻","👨‍👩‍👧‍👦","❤️","🏴󠁧󠁢󠁥󠁮󠁧󠁿"]){
  eq(buildPattern(text).warning,"");
  eq(getInvisibleWarning(text,"Sample list"),"");
  eq(previewMatches(buildPattern(text,"exact",true),text,true).map(r=>r.match),[true]);
 }
 eq(getInvisibleWarning("👩‍💻\u200b","Sample list").includes("U+200B"),true);
 eq(previewMatches(buildPattern("\u00e9","exact"),"e\u0301\n\u00e9").map(r=>r.match),[false,true]);
 eq(previewMatches(buildPattern("\uff41","exact"),"a\n\uff41").map(r=>r.match),[false,true]);
 eq(previewMatches(buildPattern("  a  ","exact"),"a\n a \na\u2028b").map(r=>r.match),[true,false,false]);
 for(const bad of ["a\u061cb","a\u200eb","a\u2066b","a\udfffb"]){
  rejects(()=>buildPattern(bad),"control");
  rejects(()=>previewMatches(buildPattern("a"),bad),"control");
 }

 // L3: Reject arbitrary/forged pattern descriptors and verify exact workload boundaries.
 rejects(()=>previewMatches(null,"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({},"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({pattern:"a",body:"(a+)+$"},"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({pattern:"",body:"(a+)+$"},"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({terms:["a"],mode:"contains",body:"(a+)+$",pattern:"(?i)(a)"},"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({terms:["a"],mode:"invalid",body:"(a)",pattern:"(?i)(a)"},"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({terms:[" a "],mode:"contains",body:"( a )",pattern:"(?i)( a )"},"a"),"invalid pattern descriptor");
 rejects(()=>previewMatches({terms:["a\0b"],mode:"contains",body:"(a\0b)",pattern:"(?i)(a\0b)"},"a"),"control");
 rejects(()=>previewMatches({terms:["a"],mode:"contains",body:"(a)",pattern:"(?i)(a+)"},"a"),"invalid pattern descriptor");
 rejects(()=>buildPattern("x".repeat(LIMITS.termChars)),"Expression exceeds");
 eq(buildPattern("x"+" ".repeat(LIMITS.termChars-1)).terms[0],"x");
 eq(previewMatches(buildPattern("x".repeat(4090)),"x".repeat(2000)).map(r=>r.match),[false]);
 rejects(()=>buildPattern("x".repeat(4091)),"Expression exceeds");
 rejects(()=>previewMatches({terms:["x".repeat(4091)],mode:"contains",body:"(x)",pattern:"(?i)(x)"},"x"),"Expression exceeds");
 const wrapped=require("../regex-generator.js").buildPlatformPattern("x","contains",true,"ga4-full");
 rejects(()=>previewMatches({...wrapped.result,pattern:wrapped.pattern},"x"),"invalid pattern descriptor");
 eq(previewMatches(buildPattern("x".repeat(4090))," \n  ").length,0);
 eq(previewMatches(buildPattern("x"),"a".repeat(LIMITS.sampleChars)).length,1);
 eq(previewMatches(buildPattern("x"),Array(LIMITS.previewRows).fill("x").join("\n")).length,LIMITS.previewRows);
 const boundaryPattern=buildPattern("x".repeat(994));
 eq(boundaryPattern.pattern.length,1000);
 eq(previewMatches(boundaryPattern,"a".repeat(9999)).map(r=>r.match),[false]);
 rejects(()=>previewMatches(boundaryPattern,"a".repeat(10000)),"reduce");
 return n;
}
console.log(`${runSecurityTests()} security assertions passed`);
