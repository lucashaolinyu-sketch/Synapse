/* Synapse | English essay practice. All scoring is learner-entered. */
(()=>{
'use strict'
const modes=[
 ['Full essay','Answer the command word, develop a mechanism and weigh evidence before concluding.'],
 ['Outline','List a thesis, topic sentences, evidence and a limitation.'],
 ['Introduction','Define the terms, narrow the scope and state a defensible thesis.'],
 ['Paragraph','Make a claim, explain why, support it with evidence, then link it to the question.'],
 ['Conclusion','Answer the question directly. Acknowledge one boundary of your argument.'],
 ['Keywords','Recall the scientific terms from memory before checking the reference.'],
 ['Mechanism','Trace the stimulus, intermediates, outcome and a testable prediction.']
]
const dimensions=[
 ['Scientific accuracy','关键方向、结构与因果关系是否正确？'],
 ['Relevance','是否回应题干中的 discuss、compare 等动词？'],
 ['Depth of knowledge','是否解释机制和前提，而非仅罗列术语？'],
 ['Critical thinking','有没有讨论例外、局限或另一种解释？'],
 ['Structure','段落是否有中心句并共同支持主论点？'],
 ['Evidence','例证是否准确可核对，能否支持结论？'],
 ['Academic English','语法、连接和限定语是否得当？'],
 ['Terminology','术语、物种名和缩写是否准确一致？'],
 ['Time management','能否在时限内完成并留有检查时间？']
]
const E=esc, options=(values,current)=>values.map(v=>`<option value="${E(v)}" ${String(current)===String(v)?'selected':''}>${E(v)}</option>`).join('')
const css=`<style>
#ew{min-width:0;overflow-wrap:anywhere}#ew summary{font-weight:600;cursor:pointer}#ew details[open] summary{margin-bottom:15px}
#ew textarea,#ew select{max-width:100%;min-width:0}#ew textarea{width:100%;resize:vertical;min-height:110px;line-height:1.75}
#ew #ewText{min-height:340px;font:18px/1.85 Georgia,serif;padding:16px;margin:12px 0}
#ew .etext{font:17px/1.7 Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;max-height:480px;overflow:auto}
#ew .edim{display:grid;grid-template-columns:1fr 85px;gap:6px;align-items:center;font-size:14px}
#ew .edim input{width:100%}#ew .edim small{display:block;color:var(--muted)}
#ew .eprompt{font:21px/1.5 Georgia,serif;margin:12px 0}
#ew .eclock{font-variant-numeric:tabular-nums;font-weight:650}#ew .epage{max-height:450px;overflow:auto}
#ew mark{background:rgba(222,166,45,.24);color:inherit}#ew .escore{font-size:15px;color:var(--blue)}
#ew .erow{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:10px 0}
</style>`
let active='', course='', origin='', year='', search='', bank=[], drafts=[], clockId, pending, started=0, compareA=-1, compareB=-1
const get=()=>db.essays.find(x=>x.id===active)
const stamp=t=>new Date(t).toLocaleString('zh-CN')
const words=text=>String(text||'').trim().match(/\S+/g)?.length||0
const time=s=>[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
const source=q=>q.demo?'示范':q.past?'历年真题':'个人题'
const score=a=>Array.isArray(a)&&dimensions.every((_,i)=>Number.isFinite(a[i]))?Math.round(a.reduce((n,x)=>n+x,0)/dimensions.length):null
const stat=x=>{
 const n=score(x.ratings)
 return n===null?'自评未完成':'自评均值 '+n+'% · 目标 '+x.target+'% '+(n>=x.target?'已达到':'尚差 '+(x.target-n)+' 个百分点')
}
function write(){
 clearTimeout(pending);pending=null
 const label=el('ewState')
 if(label)label.textContent='保存中…'
 Promise.resolve(save()).then(ok=>{if(label===el('ewState')&&label&&!pending)label.textContent=ok?'草稿已自动保存':'请检查存储状态'})
}
function queue(){
 clearTimeout(pending);pending=setTimeout(write,380)
 if(el('ewState'))el('ewState').textContent='正在编辑…'
}
function refresh(){
 const x=get()
 if(!x||!el('ewWords'))return
 el('ewWords').textContent=words(x.text)+' words'
 el('ewScore').textContent=stat(x)
 el('ewHint').textContent=modes.find(([k])=>k===x.mode)?.[1]||''
}
function tick(){
 const x=get()
 if(!x||!el('ewTime')){leave();return}
 const left=Math.max(0,x.minutes*60-x.spent-(started?Math.floor((Date.now()-started)/1000):0))
 el('ewTime').textContent=time(left)
 el('ewStart').textContent=started?'暂停并记录':left?'开始计时':'已到时'
 el('ewStart').disabled=left===0
 el('ewMins').disabled=started!==0
 if(!left&&started){pause();toast('时间到。草稿已保留，请保存版本后开始自评。')}
}
function pause(){
 clearInterval(clockId)
 if(!started)return
 const x=get(),now=Date.now(),since=started;started=0
 if(!x)return
 const seconds=Math.max(0,Math.min(x.minutes*60-x.spent,Math.floor((now-since)/1000)))
 x.spent+=seconds
 if(seconds)db.sessions.push({id:uid(),created:now,course:x.course,at:now,seconds,title:'Essay · '+x.mode})
 write()
 if(el('ewTime'))tick()
}
function leave(){pause();if(pending)write()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
window.addEventListener('pagehide',leave)
function essayPage(){
 const readable=x=>x&&Array.isArray(x.ratings)&&x.ratings.length===9&&x.ratings.every(v=>v==null||Number.isFinite(v))&&typeof x.text==='string'&&Number.isFinite(x.target)&&Number.isFinite(x.spent)&&Number.isFinite(x.minutes)
 if(!db.essays.every(x=>readable(x)&&Array.isArray(x.versions)&&x.versions.every(readable)&&typeof x.phrases==='string')){
   show('<h1>Essay 写作</h1><p>写作记录格式异常，请从有效 JSON 备份恢复。</p>')
   return
 }
 const x=get()
 if(x){writer(x);return}
 active=''
 if(!db.courses.some(c=>c.id===course))course=''
 const all=db.questions.filter(q=>q.type==='Essay'&&(!course||course===q.course))
 const years=[...new Set(all.filter(q=>q.past&&!q.demo&&q.year).map(q=>String(q.year)))].sort().reverse()
 if(!years.includes(year))year=''
 bank=all.filter(q=>(!origin||origin===source(q))&&(!year||q.past&&!q.demo&&String(q.year)===year)&&(!search||[q.prompt,q.topic,q.section,q.lecture].join(' ').toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>(Number(b.year)||0)-(Number(a.year)||0))
 drafts=db.essays.filter(x=>!course||x.course===course).sort((a,b)=>(b.updated||b.created)-(a.updated||a.created))
 const items=bank.map((q,i)=>`<div class="item"><small>${E([q.course,source(q),q.year,q.section,q.lecture].filter(Boolean).join(' · '))}</small><p lang="en">${E(q.prompt)}</p>
  <div class="row"><button onclick="ES.create(${i})">新建练习</button><button class="link" onclick="ES.edit(${i})">编辑题目</button></div></div>`).join('')
 const saved=drafts.map((d,i)=>`<div class="item"><small>${E(d.course)} · ${stamp(d.updated||d.created)} · ${E(d.mode)}</small>
   <p>${E(d.prompt)}</p><small>${words(d.text)} words · ${d.versions.length} 个版本 · ${E(stat(d))}</small>
   <div class="row"><button class="primary" onclick="ES.open(${i})">继续写作</button><button class="danger" onclick="ES.remove(${i})">删除</button></div></div>`).join('')
 show(css+`<div id="ew" class="stack"><div class="between"><h1>Essay 写作</h1><button class="primary" onclick="ES.add()">＋ 添加 Essay 题</button></div>
 <div class="row"><select aria-label="写作课程" onchange="ES.filter('course',this.value)"><option value="">全部课程</option>${courseOptions(course)}</select></div>
 <section class="panel"><h2>写作记录 · ${drafts.length}</h2><div class="epage">${saved||'<p class="muted">从下方题库开始练习。草稿自动保存，可单独保留修改版本。</p>'}</div></section>
 <section class="panel"><h2>Essay 题库 · ${bank.length}</h2><div class="erow"><select aria-label="题目来源" onchange="ES.filter('origin',this.value)"><option value="">全部来源</option>${options(['历年真题','个人题','示范'],origin)}</select><select aria-label="考试年份" onchange="ES.filter('year',this.value)"><option value="">全部年份</option>${options(years,year)}</select><input type="search" aria-label="搜索题目" value="${E(search)}" placeholder="题干、章节或主题" onchange="ES.filter('search',this.value)"></div>
 ${items||'<p class="muted">没有符合筛选条件的题目。</p>'}</section></div>`)
}
function writer(x){
 const q=by('questions',x.q)||{}
 const rubric=dimensions.map(([name,tip],i)=>`<label class="edim"><span>${name}<small>${tip}</small></span><input aria-label="${name}" type="number" min="0" max="100" step="1" placeholder="%" value="${E(x.ratings[i]??'')}" oninput="ES.rate(${i},this)"></label>`).join('')
 const hints=[['中文题意',q.zh],['Keywords',q.keywords],['评分要点',q.rubric],['参考答案或提纲',q.answer],['English model',q.model!==q.answer?q.model:''],['中文解析',q.explanation],['资料来源',q.source]].filter(a=>a[1])
 const refs=hints.map(([k,v])=>`<p><b>${k}</b></p><div class="pre">${E(v)}</div>`).join('')
 show(css+`<div id="ew" class="stack"><div class="between"><button onclick="ES.back()">← 写作记录</button><small id="ewState">草稿自动保存</small></div>
 <section class="panel"><small>${E(x.course)} · ${E(x.source)}</small><div class="eprompt" lang="en">${E(x.prompt)}</div>
 <div class="erow"><select aria-label="练习方式" onchange="ES.field('mode',this.value)">${options(modes.map(a=>a[0]),x.mode)}</select>
 <label>目标 % <select aria-label="目标" onchange="ES.field('target',+this.value)">${options([40,50,60,70,75,80,85,90,95,100],x.target)}</select></label></div>
 <p class="muted" lang="en" id="ewHint"></p>
 <div class="erow"><label>时限 <input id="ewMins" style="width:82px" type="number" min="1" max="240" value="${E(x.minutes)}" onchange="ES.limit(this)"> min</label>
 <span id="ewTime" class="eclock"></span><button id="ewStart" onclick="ES.timer()">开始计时</button><button onclick="ES.reset()">重置倒计时</button></div>
 <small>计时段在暂停、到时或离开页面时计入学习记录。切换标签会暂停。</small>
 <textarea id="ewText" aria-label="English draft" lang="en" spellcheck="true" placeholder="Write your answer in English…" oninput="ES.field('text',this.value)">${E(x.text)}</textarea>
 <div class="between"><span id="ewWords"></span><div class="row"><button onclick="ES.feedback()">准备 AI 反馈</button><button onclick="ES.exportText()">导出草稿</button><button class="primary" onclick="ES.snapshot()">保存为新版本</button></div></div></section>
 <details class="panel"><summary>参考答案与评分要点</summary>${refs||'原题不可用。可继续编辑和保存已有草稿。'}</details>
 <details class="panel"><summary>九项自评 · <span class="escore" id="ewScore"></span></summary>
 <p class="muted">输入每项 0–100 分。全部填写后等权平均，仅作个人练习参考，未经校方评定。单段练习可留空不适用项。</p>
 <div class="grid">${rubric}</div><hr>
 <label>自我反馈 · 记录证据、遗漏与修改计划<textarea oninput="ES.field('notes',this.value)">${E(x.notes)}</textarea></label></details>
 <details class="panel"><summary>学术表达积累</summary><label>每行一条，格式为英文表达 | 中文用途<textarea placeholder="The evidence is consistent with… | 谨慎描述证据" oninput="ES.field('phrases',this.value)">${E(x.phrases)}</textarea></label>
 <button onclick="ES.cards()">加入 Flashcards</button></details>
 <section class="panel"><h2>版本对照 · ${x.versions.length}</h2><div id="ewVersions"></div></section></div>`)
 refresh();tick();compareA=Math.max(0,x.versions.length-2);compareB=x.versions.length>1?x.versions.length-1:-1;compare()
}
function compare(){
 const x=get(), a=x.versions, box=el('ewVersions')
 if(!a.length){box.innerHTML='保留一个版本后可与草稿比较。';return}
 const choice=n=>'<option value="-1" '+(n===-1?'selected':'')+'>当前草稿</option>'+a.map((v,i)=>`<option value="${i}" ${n===i?'selected':''}>v${i+1} · ${stamp(v.at)}</option>`).join('')
 const col=(n,k,other)=>{
   const w=a[n]||x, sentences=new Set((a[other]||x).text.split(/\n|(?<=[.!?])\s+/).map(s=>s.trim()))
   const html=w.text.split(/(\n|(?<=[.!?])\s+)/).map(s=>!s.trim()||sentences.has(s.trim())?E(s):'<mark>'+E(s)+'</mark>').join('')
   return `<div class="stack"><select aria-label="对照 ${k}" onchange="ES.swap('${k}',+this.value)">${choice(n)}</select>
   <small>${E(w.mode)} · ${words(w.text)} words · ${time(w.spent)} · ${E(stat(w))}</small>
   <div class="etext">${html}</div><details><summary>自评与笔记</summary>${dimensions.map(([name],i)=>E(name)+' · '+E(w.ratings[i]??'—')).join('<br>')}<p class="pre">${E(w.notes)}</p></details>
   ${n!==-1?'<button onclick="ES.load('+n+')">载入此版本并保留当前稿</button>':''}</div>`
 }
 box.innerHTML='<p class="muted">高亮另一侧未出现的整句。草稿对照取刷新时内容。</p><button onclick="ES.compare()">刷新对照</button><hr><div class="grid">'+col(compareA,'A',compareB)+col(compareB,'B',compareA)+'</div>'
}
function snap(x){
 const {mode,target,text,ratings,notes,spent,minutes}=x
 x.versions.push({at:Date.now(),mode,target,text,ratings:[...ratings],notes,spent,minutes})
 x.updated=Date.now()
}
const ES={leave,compare,
 filter(k,v){
  if(k==='course')course=v
  if(k==='origin'){origin=v;year=''}
  if(k==='year'){year=v;if(v)origin='历年真题'}
  if(k==='search')search=v
  essayPage()
 },
 add(){edit('questions','',{type:'Essay',course:course||db.courses[0]?.id})},
 edit(i){edit('questions',bank[i].id)},
 create(i){
   const q=bank[i],now=Date.now()
   const x={id:uid(),created:now,updated:now,course:q.course,q:q.id,source:source(q)+(q.year?' · '+q.year:''),prompt:q.prompt,mode:modes[0][0],text:'',notes:'',phrases:'',ratings:Array(9).fill(null),target:70,minutes:30,spent:0,versions:[]}
   db.essays.push(x);active=x.id;writer(x);write();window.scrollTo(0,0)
 },
 open(i){active=drafts[i].id;essayPage();window.scrollTo(0,0)},
 remove(i){removeItem('essays',drafts[i].id)},
 back(){leave();active='';essayPage();window.scrollTo(0,0)},
 field(k,v){const x=get();x[k]=v;x.updated=Date.now();refresh();queue()},
 rate(i,input){const x=get();x.ratings[i]=input.value&&input.checkValidity()?+input.value:null;refresh();queue()},
 limit(input){const x=get();if(!input.checkValidity()||!input.value||input.value*60<x.spent){input.value=x.minutes;return toast('时限须为 1–240 分钟且不少于已用时间')}x.minutes=+input.value;tick();queue()},
 timer(){if(started)return pause();if(typeof ticker!=='undefined'&&ticker)return toast('请先结束其他学习计时')
   started=Date.now();clockId=setInterval(tick,250);tick()},
 reset(){pause();get().spent=0;tick();write()},
 snapshot(){
   const x=get();if(!x.text.trim())return toast('请先写下答案')
   pause();snap(x);write();compareA=Math.max(0,x.versions.length-2);compareB=x.versions.length===1?-1:x.versions.length-1;compare();toast('已添加版本 v'+x.versions.length)
 },
 swap(k,v){if(k==='A')compareA=v;else compareB=v;compare()},
 load(n){
   pause();const x=get(),v=x.versions[n]
   if(x.text.trim())snap(x)
   Object.assign(x,{text:v.text,mode:v.mode,target:v.target,ratings:[...v.ratings],notes:v.notes,minutes:v.minutes,spent:0})
   writer(x);write();window.scrollTo(0,0)
 },
 feedback(){const x=get();if(!x.text.trim())return toast('请先写下答案')
  const q=by('questions',x.q)
  draftForAI(x.course,4,['题目 '+x.prompt,'评分提示 '+(q?.rubric||'未提供'),'参考提纲 '+(q?.answer||'未提供'),'我的初稿 '+x.text,'请额外指出冗长定语从句，并示范更清楚的英文表达。'].join('\n'))},
 exportText(){const x=get();download('Synapse-Essay-'+day()+'.txt',[x.prompt,x.mode,x.text,stat(x),...dimensions.map(([k],i)=>k+' · '+(x.ratings[i]??'—')),x.notes,x.phrases].join('\n\n'))},
 cards(){
   const x=get(), before=db.cards.length
   if(!by('courses',x.course))return toast('原课程已移除')
   let invalid=0
   for(const line of x.phrases.split('\n').filter(v=>v.trim())){
     const [back,front]=line.split(/[|｜]/).map(s=>s.trim())
     if(!front||!back){invalid++;continue}
     if(db.cards.some(c=>c.front===front&&c.back===back&&c.course===x.course))continue
     db.cards.push({id:uid(),created:Date.now(),course:x.course,type:'Sentence',front,back,source:'Essay · '+x.id,tags:'Academic English'})
   }
   write();toast('已添加 '+(db.cards.length-before)+' 张表达卡，重复已跳过。'+(invalid?'请检查 '+invalid+' 行格式。':''))
 }
}
Object.assign(window,{ES,essayPage})
})()
