const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const core = readFileSync(join(__dirname, "../regex-generator.js"), "utf8");
const ui = readFileSync(join(__dirname, "../regex-ui.js"), "utf8");
const html = readFileSync(join(__dirname, "../index.html"), "utf8");
const policy = readFileSync(join(__dirname, "../SECURITY.md"), "utf8");
async function testUi(runScripts){
  let assertions=0;
  function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(JSON.stringify({actual:a,expected:b}));assertions++;}
  const nodes=Object.fromEntries(["terms","mode","case","exclude","samples","output","copy","status","count","limit","summary","results","operator","platform","platform-guide"].map(id=>[id,{
    value:"",checked:false,disabled:false,textContent:"",children:[],handlers:{},focused:false,selected:false,
    get childElementCount(){return this.children.length;},
    replaceChildren(){this.children=[];this.textContent="";},
    append(node){this.children.push(node);},
    addEventListener(name,fn){this.handlers[name]=fn;},
    focus(){this.focused=true;},
    select(){this.selected=true;},
    set innerHTML(value){throw new Error("Unsafe HTML sink used");}
  }]));
  nodes.mode.value="contains";
  nodes.platform.value="gsc";
  const timers=new Map();let sequence=0;
  const copied=[];let fail=false, pending=null;
  const context={
    document:{getElementById:id=>nodes[id],createElement:tag=>({tag,textContent:"",set innerHTML(value){throw new Error("Unsafe HTML sink used");}})},
    navigator:{clipboard:{writeText(value){copied.push(value);if(pending)return typeof pending==="function"?pending():pending.promise;if(fail)return Promise.reject(new Error("Clipboard unavailable"));return Promise.resolve();}}},
    setTimeout(fn){const id=++sequence;timers.set(id,fn);return id;},
    clearTimeout(id){timers.delete(id);}
  };
  runScripts(context);
  const input=(id,value)=>{nodes[id].value=value;nodes[id].handlers.input();};
  const flush=()=>{const fns=[...timers.values()];timers.clear();for(const fn of fns)fn();};
  eq(nodes.copy.disabled,true);
  eq(html.includes('<option value="ga4-partial">GA4 (partial regex)</option>'),true);
  eq(html.includes('<select id="platform" aria-describedby="platform-help">'),true);
  eq(html.includes('<small id="platform-help">Use GA4 partial regex only where an explicit partial-regex operator is available.'),true);
  for(const phrase of ["case-insensitive literal contains","comparisons document exact/contains","FULL_REGEXP","PARTIAL_REGEXP","caseSensitive","notExpression","not proof"]) eq(html.includes(phrase),true);
  for(const phrase of ["live GA4 Explorations/reporting filters","inverse exclusion operators","case-sensitivity settings","expression length acceptance","Audience conditions"]) eq(policy.includes(phrase),true);
  input("terms","<img src=x onerror=alert(1)>");input("samples","<img src=x onerror=alert(1)>\nother");flush();
  eq(nodes.results.children[0].textContent,"Included: <img src=x onerror=alert(1)>");
  eq(nodes.results.children[1].textContent,"Excluded: other");
  eq(nodes.copy.disabled,false);
  await nodes.copy.handlers.click();eq(copied.length,1);eq(nodes.status.textContent,"Copied.");
  input("terms","a");eq(nodes.output.value,"");eq(nodes.copy.disabled,true);
  await nodes.copy.handlers.click();eq(copied.length,1);flush();eq(nodes.output.value,"(?i)(a)");
  input("terms","x".repeat(32769));flush();eq(nodes.copy.disabled,true);eq(nodes.output.value,"");eq(nodes.limit.textContent.includes("exceeds"),true);
  input("terms","x".repeat(4096));flush();eq(nodes.copy.disabled,true);eq(nodes.output.value,"");
  input("terms","a\u202eb");flush();eq(nodes.limit.textContent.includes("control"),true);
  input("terms","a\u200bb");flush();eq(nodes.limit.textContent.includes("invisible"),true);
  input("terms","a");input("samples","x".repeat(50001));flush();eq(nodes.summary.textContent.includes("exceeds"),true);eq(nodes.copy.disabled,false);eq(nodes.results.children.length,0);
  input("samples",Array(201).fill("a").join("\n"));flush();eq(nodes.results.children.length,200);eq(nodes.summary.textContent,"201 / 201 included (first 200 shown)");
  nodes.exclude.checked=true;nodes.exclude.handlers.input();flush();eq(nodes.summary.textContent,"0 / 201 included (first 200 shown)");
  fail=true;await nodes.copy.handlers.click();eq(nodes.output.focused,true);eq(nodes.output.selected,true);eq(nodes.status.textContent.includes("Ctrl+C"),true);
  fail=false;let resolve;pending={promise:new Promise(r=>resolve=r)};const click=nodes.copy.handlers.click();input("terms","b");resolve();await click;eq(nodes.status.textContent,"");flush();eq(nodes.output.value,"(?i)(b)");
  pending=null;

  // L1 UI regressions: sample invisible warnings, combined warnings, emoji preservation, XSS safety.
  nodes.exclude.checked=false;nodes.mode.value="exact";
  input("terms","a");input("samples","a\u200bb\na\u2028b\n<script>alert(1)</script>");flush();
  eq(nodes.limit.textContent.includes("Sample list"),true);
  eq(nodes.limit.textContent.includes("U+200B"),true);
  eq(nodes.limit.textContent.includes("U+2028"),true);
  eq(nodes.results.children[2].textContent,"Excluded: <script>alert(1)</script>");
  input("terms","a\u034fb");input("samples","a\u2061b");flush();
  eq(nodes.limit.textContent.includes("Keyword list"),true);
  eq(nodes.limit.textContent.includes("Sample list"),true);
  input("terms","");input("samples","a\u180eb");flush();
  eq(nodes.limit.textContent.includes("U+180E"),true);
  input("terms","👩‍💻");input("samples","👩‍💻");flush();
  eq(nodes.limit.textContent,"");
  eq(nodes.summary.textContent,"1 / 1 included");

  // L2 UI regressions: concurrent same-revision clipboard promises must not overwrite newer status.
  nodes.output.focused=false;nodes.output.selected=false;
  const deferreds=[];
  pending=()=>new Promise((res,rej)=>deferreds.push({res,rej}));
  const c1=nodes.copy.handlers.click();
  const c2=nodes.copy.handlers.click();
  deferreds[1].res();await c2;
  eq(nodes.status.textContent,"Copied.");
  deferreds[0].rej(new Error("Stale failure"));await c1;
  eq(nodes.status.textContent,"Copied.");
  eq(nodes.output.focused,false);
  eq(nodes.output.selected,false);

  const deferreds2=[];
  pending=()=>new Promise((res,rej)=>deferreds2.push({res,rej}));
  const c3=nodes.copy.handlers.click();
  const c4=nodes.copy.handlers.click();
  deferreds2[1].rej(new Error("Newer failure"));await c4;
  eq(nodes.status.textContent.includes("Ctrl+C"),true);
  eq(nodes.output.focused,true);
  eq(nodes.output.selected,true);
  deferreds2[0].res();await c3;
  eq(nodes.status.textContent.includes("Ctrl+C"),true);

  pending=null;
  nodes.platform.value="ga4-full";nodes.platform.handlers.change();flush();
  eq(nodes.case.checked,true);
  input("terms","/blog/");input("mode","prefix");input("samples","/blog/post\n/BLOG/post\n/other");flush();
  eq(nodes.output.value,"(?-i)^(/blog/)[\\s\\S]*$");
  eq(nodes.summary.textContent,"1 / 3 included");
  eq(nodes["platform-guide"].textContent.includes("GA4 reporting"),true);
  nodes.platform.value="ga4-partial";nodes.platform.handlers.change();flush();
  eq(nodes.output.value,"(?-i)^(/blog/)");
  nodes.platform.value="gsc";nodes.platform.handlers.change();flush();
  eq(nodes.case.checked,false);eq(nodes.output.value,"(?i)^(/blog/)");
  nodes.platform.value="ga4-full";nodes.platform.handlers.change();flush();
  input("mode","contains");input("terms","x".repeat(4080));flush();
  eq(nodes.copy.disabled,true);eq(nodes.output.value,"");
  eq(nodes.limit.textContent.includes("Expression exceeds"),true);
  // Platform switching invalidates pending clipboard callbacks immediately.
  input("terms","x");flush();
  let rejectSwitch;
  pending={promise:new Promise((res,rej)=>{rejectSwitch=rej;})};
  nodes.output.focused=false;nodes.output.selected=false;
  const switchCopy=nodes.copy.handlers.click();
  nodes.platform.value="ga4-partial";nodes.platform.handlers.change();
  eq(nodes.output.value,"");eq(nodes.copy.disabled,true);
  rejectSwitch(new Error("Stale platform"));await switchCopy;
  eq(nodes.status.textContent,"");eq(nodes.output.focused,false);flush();pending=null;
  eq(nodes["platform-guide"].textContent.includes("explicit partial-regex"),true);
  nodes.exclude.checked=true;nodes.exclude.handlers.input();flush();
  eq(nodes.operator.textContent.includes("inverse partial-regex"),true);
  eq(nodes.operator.textContent.includes("exclusion is unsupported"),true);
  nodes.platform.value="ga4-full";nodes.platform.handlers.change();flush();
  eq(nodes["platform-guide"].textContent.includes("Explorations"),true);
  eq(nodes.operator.textContent.includes("inverse full-regex"),true);
  for(const platform of ["gsc","ga4-full","ga4-partial"]){
    nodes.platform.value=platform;nodes.platform.handlers.change();
    for(const mode of ["contains","exact","prefix","suffix"]){
      input("mode",mode);
      const overhead=(platform==="gsc"?4:5)+2+(platform==="ga4-full"?2+(mode==="contains"?14:mode==="exact"?0:7):mode==="exact"?2:mode==="contains"?0:1);
      for(const size of [4095,4096,4097]){
        input("terms","x".repeat(size-overhead));flush();
        eq(nodes.copy.disabled,size>4096);eq(nodes.output.value.length,size>4096?0:size);
      }
    }
  }
  return assertions;
}
testUi(context => runInNewContext(core + "\n" + ui, context)).then(n => console.log(n + " simulated UI assertions passed")).catch(error => { console.error(error); process.exitCode = 1; });
