const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const core = readFileSync(join(__dirname, "../regex-generator.js"), "utf8");
const ui = readFileSync(join(__dirname, "../regex-ui.js"), "utf8");
async function testUi(runScripts){
  let assertions=0;
  function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(JSON.stringify({actual:a,expected:b}));assertions++;}
  const nodes=Object.fromEntries(["terms","mode","case","exclude","samples","output","copy","status","count","limit","summary","results","operator"].map(id=>[id,{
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
  const timers=new Map();let sequence=0;
  const copied=[];let fail=false, pending=null;
  const context={
    document:{getElementById:id=>nodes[id],createElement:tag=>({tag,textContent:"",set innerHTML(value){throw new Error("Unsafe HTML sink used");}})},
    navigator:{clipboard:{writeText(value){copied.push(value);if(fail)return Promise.reject(new Error("Clipboard unavailable"));if(pending)return pending.promise;return Promise.resolve();}}},
    setTimeout(fn){const id=++sequence;timers.set(id,fn);return id;},
    clearTimeout(id){timers.delete(id);}
  };
  runScripts(context);
  const input=(id,value)=>{nodes[id].value=value;nodes[id].handlers.input();};
  const flush=()=>{const fns=[...timers.values()];timers.clear();for(const fn of fns)fn();};
  eq(nodes.copy.disabled,true);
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
  return assertions;
}
testUi(context => runInNewContext(core + "\n" + ui, context)).then(n => console.log(n + " simulated UI assertions passed")).catch(error => { console.error(error); process.exitCode = 1; });
