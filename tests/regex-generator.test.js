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
  const rejects=(fn,part)=>{try{fn()}catch(e){if(!String(e.message).includes(part))throw e;count++;return;}throw new Error("Expected rejection: "+part);};
  rejects(()=>buildPattern("x".repeat(4096)),"Expression exceeds");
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
  rejects(()=>buildPlatformPattern("x".repeat(4090),"contains",true,"ga4-full"),"Expression exceeds");
  for (const platform of ["gsc","ga4-full","ga4-partial"]) {
    const defaultSensitive=platform!=="gsc";
    const omitted=buildPlatformPattern("x",undefined,undefined,platform);
    eq(omitted,buildPlatformPattern("x","contains",defaultSensitive,platform));
    eq(previewMatches(omitted.result,"X\nx").map(r=>r.match),[!defaultSensitive,true]);
    rejects(()=>previewMatches(omitted.result,"x",!defaultSensitive),"disagrees");
    for (const invalid of [null,"false",0,1,{}]) rejects(()=>buildPlatformPattern("x","contains",invalid,platform),"boolean");
    for (const invalid of [null,"",false,"invalid"]) rejects(()=>buildPlatformPattern("x",invalid,undefined,platform),"Unknown match mode");
    for (const mode of ["contains","exact","prefix","suffix"]) {
      for (const sensitive of [true,false]) {
        // Independent expected overhead: flag, anchors, group, separator, escaped dot, emoji, wildcard units.
        const flags=sensitive?5:4;
        const anchors=platform==="ga4-full"?2:(mode==="exact"?2:mode==="contains"?0:1);
        const wildcards=platform==="ga4-full"?(mode==="contains"?14:mode==="exact"?0:7):0;
        const overhead=flags+anchors+wildcards+2+1+2+2;
        for (const size of [4095,4096,4097]) {
          const input="x".repeat(size-overhead)+"\n.😀";
          if(size===4097) rejects(()=>buildPlatformPattern(input,mode,sensitive,platform),"Expression exceeds");
          else {
            const generated=buildPlatformPattern(input,mode,sensitive,platform);
            eq(generated.pattern.length,size);
            eq(previewMatches(generated.result,".😀\nother").map(r=>r.match),[true,false]);
          }
        }
      }
    }
  }
  eq(buildPlatformPattern("x"),buildPlatformPattern("x","contains",false,"gsc"));
  rejects(()=>buildPattern("x","contains","false"),"boolean");
  let bad=false;try{buildPlatformPattern("a","contains",true,"unknown")}catch{bad=true}eq(bad,true);
  return count;
}
console.log(`${runTests()} assertions passed`);
