const { buildPattern, previewMatches, buildPlatformPattern } = require("../regex-generator.js");
function runTests(){
  let count=0;
  function eq(actual,expected){if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error(JSON.stringify({actual,expected}));count++;}
  eq(buildPattern("a\r\n b\n a\n \n").pattern,"(?i)(a|b)");
  eq(buildPattern("a|b\nx.y?").pattern,"(?i)(a\\|b|x\\.y\\?)");
  eq(buildPattern("a\nb","exact",true).pattern,"(?-i)^(a|b)$");
  eq(buildPattern("a\nb","prefix").pattern,"(?i)^(a|b)");
  eq(buildPattern("a\nb","suffix").pattern,"(?i)(a|b)$");
  eq(buildPattern(" \n").pattern,"");
  eq(buildPattern("\\^$.*+?()[]{}|").body,"(\\\\\\^\\$\\.\\*\\+\\?\\(\\)\\[\\]\\{\\}\\|)");
  eq(previewMatches(buildPattern("a.b","exact"),"A.B\naxb\n a.b").map(r=>r.match),[true,false,false]);
  eq(previewMatches(buildPattern("a","exact",true),"A\na",true).map(r=>r.match),[false,true]);
  eq(previewMatches(buildPattern("foo","prefix"),"foobar\nbarfoo").map(r=>r.match),[true,false]);
  eq(previewMatches(buildPattern("foo","suffix"),"foobar\nbarfoo").map(r=>r.match),[false,true]);
  eq(previewMatches(buildPattern(""),"foo"),[]);
  eq(previewMatches(buildPattern("https://example.com/p?a=1+2","exact"),"https://example.com/p?a=1+2\nhttps://exampleXcom/p?a=1+2").map(r=>r.match),[true,false]);
  eq(buildPattern("x".repeat(4096)).pattern.length,4102);
  for (const platform of ["gsc","ga4-full","ga4-partial"]) {
    for (const mode of ["contains","exact","prefix","suffix"]) {
      for (const sensitive of [true,false]) {
        const { result, pattern } = buildPlatformPattern("a.b\nx+y",mode,sensitive,platform);
        const samples=["a.b","A.B","xa.by","a.b-tail","head-x+y","unrelated","a.b\u2028tail"];
        const preview=previewMatches(result,samples.join("\n"),sensitive).map(x=>x.match);
        const rx=new RegExp(pattern.replace(/^\(\?-?i\)/,""),sensitive?"u":"iu");
        eq(samples.map(s=>rx.test(s)),preview);
      }
    }
  }
  eq(buildPlatformPattern("/blog/\n/resources/","prefix",true,"ga4-full").pattern,"(?-i)^(/blog/|/resources/)[\\s\\S]*$");
  eq(buildPlatformPattern("a|b","contains",false,"ga4-full").pattern,"(?i)^[\\s\\S]*(a\\|b)[\\s\\S]*$");
  eq(buildPlatformPattern("","exact",true,"ga4-full").pattern,"");
  eq(buildPlatformPattern("x".repeat(4090),"contains",true,"ga4-full").pattern.length>4096,true);
  let bad=false;try{buildPlatformPattern("a","contains",true,"unknown")}catch{bad=true}eq(bad,true);
  return count;
}
console.log(`${runTests()} assertions passed`);
