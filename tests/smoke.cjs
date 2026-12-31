const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const elements=new Map(),listeners={},db={};
const get=s=>{if(!elements.has(s))elements.set(s,{innerHTML:"",value:"",textContent:"",style:{},dataset:{}});return elements.get(s)};
const env={console,Date,Math,JSON,Set,URL,Blob,setTimeout:()=>1,clearTimeout:()=>{},navigator:{},location:{protocol:"https:"},window:{scrollTo(){}},localStorage:{getItem:k=>db[k],setItem:(k,v)=>db[k]=v},document:{querySelector:get,body:{dataset:{}},addEventListener:(k,v)=>listeners[k]=v,createElement:()=>({click(){}})}};
vm.createContext(env);vm.runInContext(fs.readFileSync("data.js","utf8")+"\n"+fs.readFileSync("chapters.js","utf8")+"\n"+fs.readFileSync("pdf-vocab.js","utf8")+"\n"+fs.readFileSync("app.js","utf8"),env);
const run=s=>vm.runInContext(s,env);
const click=a=>listeners.click({target:{closest:()=>({dataset:{act:a}})}});
const change=(id,value)=>listeners.change({target:{id,value}});
assert.match(get("#app").innerHTML,/Today’s 3 Words/);
click("word:0"); assert.match(get("#app").innerHTML,/Build the sentence/);
let xp=run("state.xp");click("block:1");assert.equal(run("puzzle.wrong"),1);assert.equal(run("state.mistakes[0]"),1);
click("hint");assert.equal(run("puzzle.hint"),0);
click("reset");assert.equal(run("puzzle.at"),0);
for(let i=0;i<run("puzzle.parts.length");i++)click("block:"+i);
assert.equal(run("puzzle.complete"),true);assert.equal(run("state.xp"),xp+10);assert.match(get("#app").innerHTML,/Natural Hindi translation/);
click("reset");for(let i=0;i<run("puzzle.parts.length");i++)click("block:"+i);assert.equal(run("state.xp"),xp+10);
for(const t of ["Movie","News","Book"]){click("tab:"+t);for(let i=0;i<run("puzzle.parts.length");i++)click("block:"+i);assert.equal(run("completed(wid,tab)"),true)}
assert.equal(run("count(0)"),4);
click("nexttab");click("prev");click("next");
change("module","1");change("chapter","3");change("session","2");assert.match(get("#app").innerHTML,/Session 2/);
change("module","2");change("paper","Reuters");assert.match(get("#app").innerHTML,/No verified/);change("paper","The Indian Express");change("limit","20");change("newsDate","2025-06-25");assert.match(get("#app").innerHTML,/3 verified words/);
change("module","3");assert.equal(run("tab"),"Movie");change("module","4");assert.equal(run("tab"),"Book");
change("module","5");change("rev","Mistakes");assert.equal(run("learnIds.includes(0)"),true);
click("nav:Home");get("#archive").value=run("ago(1)");click("archive");assert.equal(run("archiveDate"),run("ago(1)"));click("weekly");
click("nav:Battle");click("start");for(let i=0;i<10;i++){if(run("battle.answer===null"))click("answer:"+run("battle.q.options.indexOf(battle.q.correct)"));click("nextq")}assert.equal(run("battle.results"),true);assert.equal(run("battle.scores[0]"),50);
click("again");change("mode","Local Multiplayer");change("players","6");change("diff","Easy");change("type","Synonyms");click("start");assert.equal(run("battle.names.length"),6);for(let i=0;i<30;i++){click("answer:"+run("battle.q.options.indexOf(battle.q.correct)"));click("nextq")}assert.equal(run("battle.results"),true);assert.equal(run("battle.scores.every(x=>x===50)"),true);click("exit");
click("nav:Progress");assert.match(get("#app").innerHTML,/Monthly activity/);click("rev:Learned");assert.equal(run("learnIds.includes(0)"),true);
click("nav:Profile");get("#name").value="Test Learner";click("saveprofile");assert.equal(run("state.name"),"Test Learner");change("theme","Sunset");assert.equal(env.document.body.dataset.theme,"Sunset");change("profiletheme","Forest");
const persisted=JSON.parse(db["wpv-v1"]);assert.equal(persisted.name,"Test Learner");assert.equal(persisted.theme,"Forest");assert.equal(persisted.battles.length,2);assert.equal(Object.keys(persisted.done).length,4);
for(const w of run("WORDS"))assert.ok(w.en.toLowerCase().includes(w.word.toLowerCase()),w.word);
for(const w of run("WORDS"))for(const type of run("types")){const q=run("question(WORDS["+w.id+"],"+JSON.stringify(type)+")");assert.ok(q.options.includes(q.correct));assert.equal(new Set(q.options).size,q.options.length)}
console.log("PASS: navigation, word blocks, hint/reset, section progress, XP deduplication, filters, archive, revision, 2-player CPU and 6-player multiplayer, scoring, profile, themes, persistence, question integrity.");
assert.equal(run("CHAPTERS.length"),19);
assert.equal(run("Array.from({length:47},(_,i)=>i+1).every(i=>SESSION_WORDS[i]?.length>0)"),true);
click("nav:Learn");change("module","1");
for(let i=1;i<=19;i++){
 change("chapter",String(i));
 let sessions=run("CHAPTERS["+ (i-1)+"].sessions");
 for(const s of sessions){
  change("session",String(s));
  assert.ok(run("learnIds.length")>0);
  assert.ok(run("learnIds.every(id=>!!WORDS[id])"));
  assert.match(get("#app").innerHTML,/Build the sentence/);
  const original=run("wid");let count=run("learnIds.length");
  if(count>1){click("next");assert.notEqual(run("wid"),original);click("prev");assert.equal(run("wid"),original)}
  for(const t of ["Daily Life","Movie","News","Book"]){click("tab:"+t);assert.ok(run("context(WORDS[wid]).en.toLowerCase().includes(WORDS[wid].word.toLowerCase())"))}
 }
}
change("chapter","4");change("session","all");assert.equal(run("learnIds.length"),run("chapterWords(4).length"));change("session","4");
run("wid=learnIds.at(-1)");click("next");assert.equal(run("session"),5);click("prev");assert.equal(run("session"),4);
click("chapterquiz");assert.equal(run("battle.deck.every(w=>chapterWords(4).includes(w.id))"),true);
click("exit");console.log("PASS: 19 chapter selectors, all 47 numbered sessions, chapter progress, cross-session navigation and chapter-scoped quiz.");
assert.equal(run("Object.values(PDF_LISTS).flat().length"),1002);
assert.equal(run("PDF_ID_SET.size"),979);
assert.equal(run("WORDS.length"),1041);
for(const [session,source] of Object.entries(run("PDF_LISTS"))){
 if(!source.length)continue;
 let ids=run("PDF_SESSIONS["+session+"]");
 assert.equal(ids.length,source.length);
 for(let i=0;i<ids.length;i++){
  let w=run("WORDS["+ids[i]+"]"),e=run("pdfEntry("+ids[i]+","+session+")");
  assert.equal(e.number,i+1);
  assert.equal(e.page,source[i].page);
  assert.equal(e.spelling,source[i].word);
  assert.ok(w.hi.length>0&&e.hi.length>0);
  assert.equal(w.word.toLowerCase(),run("pdfNormalize(PDF_LISTS["+session+"]["+i+"]).word.toLowerCase()"));
 }
}
assert.equal(run("WORDS.slice(0,114).every((w,i)=>w.id===i)"),true);
click("nav:Learn");change("module","1");change("chapter","3");change("session","1");
assert.match(get("#app").innerHTML,/PDF page 62/);
assert.equal(run("learnIds.length"),10);
assert.match(get("#app").innerHTML,/misogynist/);
console.log("PASS: all 1,002 PDF entries in ordered sessions, 979 source vocabulary variants, Hindi meanings, PDF pages, legacy word IDs, 1,041 total words.");
