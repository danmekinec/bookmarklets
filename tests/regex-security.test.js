const { LIMITS, buildPattern, previewMatches } = require("../regex-generator.js");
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
 eq(buildPattern("x".repeat(4096)).pattern.length,4102);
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
 rejects(()=>previewMatches(buildPattern("a".repeat(4096)),"a"),"expression exceeds");
 rejects(()=>previewMatches(buildPattern("a"),"a\u0000"),"control");
 eq(previewMatches(buildPattern("a"),"a\nb").map(r=>r.match),[true,false]);
 return n;
}
console.log(`${runSecurityTests()} security assertions passed`);
