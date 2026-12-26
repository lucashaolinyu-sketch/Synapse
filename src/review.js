/* Synapse | FSRS-6 independent implementation.
 * https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6
 * Published default parameters. Scheduling policy: 10 min for Again,
 * whole calendar days otherwise. No fitted weights, fuzz or learning steps.
 */
;(() => {
'use strict'
const w=[.212,1.2931,2.3065,8.2956,6.4133,.8334,3.0194,.001,1.8722,.1666,.796,1.4835,.0614,.2629,1.6483,.6014,1.8729,.5425,.0912,.0658,.1542]
const decay=-w[20],factor=.9**(1/decay)-1
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const elapsed=(a,b)=>Math.max(0,(Date.parse(day(b))-Date.parse(day(a)))/86400000)
const curve=(days,s)=>(1+factor*days/s)**decay
function recall(item,now=Date.now()){
  const m=item?.srs
  return m?.stability ? curve(elapsed(m.last,now),m.stability) : null
}
function schedule(item,g,now=Date.now(),target=db.settings.retention){
  const init=g=>w[4]-Math.exp(w[5]*(g-1))+1
  const m=item.srs
  let stability=w[g-1],difficulty=init(g)
  if(m?.stability){
    const s=m.stability,d=m.difficulty,t=elapsed(m.last,now),r=curve(t,s)
    difficulty=w[7]*init(4)+(1-w[7])*(d-w[6]*(g-3)*(10-d)/9)
    if(!t){
      const inc=Math.exp(w[17]*(g-3+w[18]))*s**(-w[19])
      stability=s*(g>=2?Math.max(1,inc):inc)
    }else if(g===1){
      stability=Math.min(s/Math.exp(w[17]*w[18]),w[11]*d**(-w[12])*((s+1)**w[13]-1)*Math.exp(w[14]*(1-r)))
    }else{
      const boost=g===2?w[15]:g===4?w[16]:1
      stability=s*(1+Math.exp(w[8])*(11-d)*s**(-w[9])*Math.expm1(w[10]*(1-r))*boost)
    }
  }
  difficulty=clamp(difficulty,1,10)
  stability=clamp(stability,.001,36500)
  const days=clamp(Math.round(stability/factor*(clamp(Number(target)||.9,.7,.99)**(1/decay)-1)),1,36500)
  const future=new Date(now)
  future.setDate(future.getDate()+days)
  return {due:g===1?now+600000:+future,srs:{stability,difficulty,last:now,lapses:(m?.lapses||0)+Number(g===1&&!!m),reps:(m?.reps||0)+1}}
}
const labels=['','Again','Hard','Good','Easy']
const reasons=['完全不知道','记忆模糊','概念混淆','没理解机制','英文没有读懂','审题错误','粗心','计算错误','表达不完整','关键词遗漏','时间不足','猜对但没有真正掌握']
const bad=a=>!a.correct||a.reason===reasons[11]
function errors(){
  const m=new Map()
  for(const a of db.attempts){
    if(bad(a)){
      const old=m.get(a.q)
      m.set(a.q,{last:a,count:(old?.count||0)+1,streak:0})
    }else if(m.has(a.q))m.get(a.q).streak++
  }
  return m
}
function wrongQuestions(){
  const m=errors()
  return db.questions.filter(q=>m.get(q.id)?.streak<3)
}
function workload(){
  const now=Date.now(),today=day(now),active=db.cards.filter(c=>!c.paused)
  const done=db.reviews.filter(a=>day(a.at)===today)
  const due=active.filter(c=>c.due&&c.due<=now).sort((a,b)=>a.due-b.due)
  const fresh=active.filter(c=>!c.due)
  const leftNew=Math.max(0,(db.settings.newLimit??20)-done.filter(a=>a.first).length)
  const leftReview=Math.max(0,(db.settings.reviewLimit??100)-done.filter(a=>!a.first).length)
  return {due,fresh,leftNew,leftReview,done,active}
}
function dueCards(predicate=()=>true){
  const {due,fresh,leftNew,leftReview,done}=workload()
  return [...due.filter(predicate).slice(0,leftReview),...balancedNew(fresh.filter(predicate),leftNew,done)]
}
const $=id=>document.getElementById('rv-'+id)
const opt=(v,l=v,s='')=>'<option value="'+esc(String(v))+'" '+(String(s)===String(v)?'selected':'')+'>'+esc(String(l))+'</option>'
const txt=s=>'<div style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65">'+esc(String(s??''))+'</div>'
const nice=t=>new Date(t).toLocaleString('zh-CN',{hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
const hint=(t,v)=>v?'<div><small class="muted">'+esc(t)+'</small>'+txt(v)+'</div>':''
const chip=s=>s?'<span class="pill">'+esc(String(s))+'</span>':''
const btn=(a,t,c='')=>'<button type="button" class="'+c+'" onclick="'+a+'">'+t+'</button>'
const courseField=()=>'<select id="rv-course" aria-label="课程"><option value="">All courses · 混合课程</option>'+courseOptions()+'</select>'
const shuffled=a=>{
  a=[...a]
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
}
const img=(q,mask=false)=>{
  if(!/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(q.image||''))return ''
  const boxes=String(q.mask||'').split(';').map(x=>x.split(',').map(Number)).filter(a=>a.length===4&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=100))
  return '<div style="max-width:min(100%,650px);width:fit-content;overflow:hidden;position:relative;margin:12px auto"><img style="display:block;max-width:100%" alt="Reference" src="'+esc(q.image)+'">'+(mask?boxes.map(([x,y,a,b])=>'<span style="position:absolute;background:var(--blue);left:'+x+'%;top:'+y+'%;width:'+a+'%;height:'+b+'%"></span>').join(''):'')+'</div>'
}
let live=null,timer=null,filtered=[],wrong=[],cardSet=[]
const activeMs=()=>Math.max(0,Date.now()-live.started-live.hidden-(live.hiddenAt?Date.now()-live.hiddenAt:0))
function resetClock(){
  live.started=Date.now()
  live.hidden=0
  live.hiddenAt=document.hidden?Date.now():0
}
document.addEventListener('visibilitychange',()=>{
  if(!live)return
  if(document.hidden)live.hiddenAt=Date.now()
  else if(live.hiddenAt){live.hidden+=Date.now()-live.hiddenAt;live.hiddenAt=0;tick()}
})
function stopReview(){clearInterval(timer);live=null;window.sessionActive=false;window.quizTimed=false}
const modes=['随机练习','今日 10 题','睡前快练 · 5 题','尚未作答','收藏题','仅真题','当前错题','到期错题','考前冲刺','限时模拟','无限练习']
function practice(){
  stopReview()
  show('<div class="between"><h1>Practice</h1><div class="row">'+btn("go('questions')","管理题库")+btn("edit('questions')","＋ 新题目")+'</div></div>'+
    '<section class="panel stack"><div class="row">'+chip('Question bank')+'<span class="muted">先独立作答，再查看中文解析和参考答案。</span></div>'+
    '<div class="grid"><label class="field">练习方式<select id="rv-mode">'+modes.map((v,i)=>opt(i,v)).join('')+'</select></label><label class="field">课程'+courseField()+'</label></div>'+
    '<div class="grid" id="rv-filters"></div>'+
    '<div class="grid"><label class="field" id="rv-countbox">题数<input id="rv-count" type="number" min="1" value="10"></label><label class="field" id="rv-timebox" hidden>考试分钟数<input type="number" id="rv-min" min="1" max="360" value="30"></label></div>'+
    '<div class="muted" id="rv-info"></div><div class="between"><b id="rv-total"></b>'+btn('RV.begin()','Start practice →','primary')+'</div></section>')
  $('course').onchange=()=>filters(0)
  $('mode').onchange=apply
  filters(0)
}
const filterNames=['section','lecture','topic','point','type','difficulty']
function filters(from){
  const values=filterNames.map((k,i)=>i<from?$(k)?.value||'':'')
  let rows=db.questions.filter(q=>!$('course').value||q.course===$('course').value)
  const points=new Map(db.points.map(p=>[p.id,p.name]))
  $('filters').innerHTML=filterNames.map((k,i)=>{
    const tags=[...new Set(rows.map(q=>q[k]).filter(Boolean).map(String))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
    if(values[i])rows=rows.filter(q=>String(q[k])===values[i])
    return '<label class="field">'+['Section','Lecture','Topic','Knowledge point','题型','难度'][i]+'<select id="rv-'+k+'" onchange="RV.filters('+(i+1)+')"><option value="">全部</option>'+tags.map(v=>opt(v,k==='point'?points.get(v)||v:v,values[i])).join('')+'</select></label>'
  }).join('')
  apply()
}
function apply(){
  const mode=+$('mode').value,done=new Set(db.attempts.map(a=>a.q)),err=errors()
  const course=$('course').value
  const constraints=filterNames.map(k=>[k,$(k).value]).filter(p=>p[1])
  filtered=db.questions.filter(q=>(!course||q.course===course)&&constraints.every(([k,v])=>String(q[k])===v)&&(
    mode===3?!done.has(q.id):mode===4?q.star:mode===5?q.past:mode===6?err.get(q.id)?.streak<3:mode===7?err.get(q.id)?.streak<3&&q.due<=Date.now():true))
  $('countbox').style.display=[1,2,10].includes(mode)?'none':'grid'
  $('timebox').hidden=mode!==9; $('timebox').style.display=mode!==9?'none':'grid'
  $('info').textContent=mode===9?'交卷后统一核对，未提交题按零分计。主观题需按标准自评。':mode===8?'错题优先，再按真题与回忆风险排序。':mode===10?'循环抽取，退出时已判分的作答会保留。':'支持跨课程混合抽题。题数不足时取全部匹配项。'
  $('total').textContent=filtered.length+' 道匹配'
}
function begin(){
  const mode=+$('mode').value
  let list=shuffled(filtered)
  if(mode===8){
    const wrong=new Set(wrongQuestions().map(q=>q.id))
    const priority=q=>Number(wrong.has(q.id))*3+Number(!!q.past)+1-(recall(q)??.5)
    list.sort((a,b)=>priority(b)-priority(a))
  }
  const n=mode===1?10:mode===2?5:mode===10?list.length:Math.max(1,Math.floor(+$('count').value||1))
  startQuiz(list.slice(0,n).map(q=>q.id),mode===9?clamp(+$('min').value||30,1,360):0,mode===10)
}
function startQuiz(ids,minutes=0,repeat=false){launch('questions',ids,minutes,repeat)}
function startCards(ids){launch('cards',ids)}
function launch(kind,ids,minutes=0,repeat=false){
  const pool=new Map(db[kind].map(o=>[o.id,o]))
  const items=ids.map(id=>pool.get(id)).filter(o=>o&&!o.paused)
  if(!items.length){toast('暂无匹配内容，请调整筛选或添加学习材料。');return}
  stopReview()
  window.sessionActive=true;window.quizTimed=!!minutes
  live={kind,items,repeat,index:0,log:[],answers:[],deadline:minutes?Date.now()+minutes*60000:0}
  nextItem()
  timer=setInterval(tick,500)
}
function tick(){
  if(!live||!live.deadline||live.grading)return
  const remain=Math.ceil((live.deadline-Date.now())/1000)
  if(remain<=0){gradeExam();return}
  if($('clock'))$('clock').textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0')
}
const obj=q=>['MCQ','Multiple Select','True or False'].includes(q.type)
const choices=q=>Array.isArray(q.options)&&q.options.length?q.options:q.type==='True or False'?['True','False']:[]
const pairs=q=>q.type==='Matching'&&choices(q).length>1&&q.answer.split('|').length===choices(q).length
const auto=q=>obj(q)&&choices(q).length>0||pairs(q)||q.type==='Fill in the Blanks'
const check=(q,a)=>{
  if(pairs(q))return a&&q.answer.split('|').every((x,i)=>x.trim()===a.split('|')[i]?.trim())?100:0
  if(q.type==='Fill in the Blanks')return a&&q.answer.split('|').some(x=>x.trim().toLowerCase()===a.trim().toLowerCase())?100:0
  const norm=v=>String(v).split('|').map(s=>s.trim().toLowerCase()).sort().join('|')
  return a&&norm(q.answer)===norm(a)?100:0
}
function current(){return live.items[live.index]}
function nextItem(){
  if(live.index>=live.items.length){
    if(!live.repeat){finish();return}
    live.items=shuffled(live.items)
    live.index=0
  }
  resetClock()
  live.response=live.grading?live.answers[live.index]:null
  live.attempt=null
  live.flipped=false
  const q=current(),card=live.kind==='cards'
  const crumb=document.getElementById('crumb')
  if(crumb)crumb.textContent=card?'间隔复习':live.deadline?'限时模拟':'题库练习'
  const progress=live.repeat?live.log.length+1:(live.index+1)+' / '+live.items.length
  show('<section class="stack" id="rv-session" style="max-width:820px;margin:auto"><div class="between"><div class="row"><b>'+(live.grading?'Review':card?'Recall':'Practice')+' · '+progress+'</b><b id="rv-clock"></b></div><div class="row">'+btn('RV.star()',q.star?'★ 收藏中':'☆ 收藏','rv-star')+(card?btn('RV.pause()','暂停此卡'):'')+btn("RV.exit()","退出")+'</div></div>'+
    '<progress aria-label="Progress" style="width:100%;height:5px;accent-color:var(--blue)" value="'+(live.index+1)+'" max="'+live.items.length+'"></progress>'+
    '<article class="panel stack"><div class="row">'+chip(q.course)+chip(q.type)+chip(q.demo?'示范':q.past?'真题 '+(q.year||''):'')+(!card?chip(q.pack13&&q.past?'等权自评':(q.marks||1)+' marks'):'')+'</div>'+
    (card?cardBody(q):'<div style="font-size:clamp(18px,2.4vw,23px);font-weight:550">'+txt(q.prompt)+'</div>'+img(q)+
     (live.grading?'':answerInput(q)))+'<div class="stack" id="rv-response"></div></article></section>')
  window.scrollTo(0,0)
  if(live.grading)revealQuestion()
  else tick()
}
function answerInput(q){
  const right=pairs(q)?shuffled(q.answer.split('|').map(v=>v.trim())):[]
  const input=pairs(q)?q.options.map(x=>'<label class="field">'+esc(x)+'<select class="rv-pair"><option value="">Select a match…</option>'+right.map(y=>'<option>'+esc(y)+'</option>').join('')+'</select></label>').join(''):q.type==='Fill in the Blanks'?'<input id="rv-input" placeholder="Type the missing term" autocomplete="off">':auto(q)?choices(q).map((v,i)=>'<label style="display:flex;align-items:center;gap:12px;padding:13px;border:1px solid var(--line);border-radius:12px;cursor:pointer;overflow-wrap:anywhere"><input style="width:18px;height:18px;flex-shrink:0" name="rv-choices" type="'+(q.type==='Multiple Select'?'checkbox':'radio')+'" value="'+i+'"><span>'+esc(String(v))+'</span></label>').join(''):'<textarea rows="6" id="rv-input" placeholder="Write your answer in English…"></textarea>'
  return '<div class="stack" id="rv-form">'+input+
    '<div class="between"><label style="display:flex;align-items:center;gap:6px"><input style="width:auto" id="rv-guess" type="checkbox">我在猜</label><div class="row">'+btn('RV.submit(true)','不会')+btn('RV.submit(false)',live.deadline?live.index+1===live.items.length?'交卷':'提交并继续':'Submit answer','primary')+'</div></div>'+
    (live.deadline?'<small class="muted">只记录已提交的答案，倒计时结束时未提交题按零分计。</small>':'')+'</div>'
}
function submit(skip){
  if(!live||live.response||!$('form'))return
  if(live.deadline&&Date.now()>=live.deadline){gradeExam();return}
  const q=current()
  const selected=Array.from(document.querySelectorAll('.rv-pair'),n=>n.value)
  if(!skip&&pairs(q)&&selected.some(x=>!x))return toast('请完成所有配对')
  const answer=skip?'':pairs(q)?selected.join('|'):obj(q)&&choices(q).length?Array.from(document.querySelectorAll('input[name="rv-choices"]:checked'),e=>choices(q)[+e.value]).join('|'):$('input').value.trim()
  if(!answer&&!skip){toast('请先作答，或选择「不会」。');return}
  live.response={answer,at:Date.now(),seconds:Math.round(activeMs()/1000),guess:$('guess').checked}
  if(live.deadline){
    live.answers.push(live.response)
    if(++live.index===live.items.length)gradeExam()
    else nextItem()
  }else{
    $('form').remove()
    revealQuestion()
  }
}
function gradeExam(){
  if(!live||live.grading)return
  clearInterval(timer)
  while(live.answers.length<live.items.length){
    live.answers.push({answer:'',timeout:true,at:live.deadline,seconds:live.answers.length===live.index?Math.max(0,Math.round((activeMs()-(Date.now()-live.deadline))/1000)):0})
  }
  live.grading=true
  live.index=0
  nextItem()
}
function solution(q){
  return hint('中文题意',q.zh)+hint(q.past&&q.pack13?'参考提纲 · 非官方答案':'Answer',q.answer)+hint('中文解析',q.explanation)+hint('Model answer',q.model)+hint('易错选项',q.distractors)+hint('评分标准',q.rubric)+hint('Keywords',q.keywords)+hint('Source',q.source)
}
function revealQuestion(){
  const q=current(),r=live.response
  $('response').innerHTML='<div id="rv-result"></div>'+hint('Your answer',r.answer||'未作答')+solution(q)+'<div class="stack" id="rv-actions"></div>'
  if(auto(q)||!r.answer)mark(check(q,r.answer))
  else $('actions').innerHTML='<label class="field">对照答案自评 · 60% 起记为正确<input id="rv-score" type="number" min="0" max="100" placeholder="输入百分制得分"></label><div class="row">'+btn('RV.mark(0)','0%')+btn('RV.mark(50)','50%')+btn('RV.mark(100)','100%')+btn('RV.mark()','保存自评','primary')+'</div>'
}
function mark(score){
  if(!live||live.attempt||!live.response)return
  if(score===undefined)score=$('score').valueAsNumber
  if(!Number.isFinite(score)||score<0||score>100){toast('请输入 0–100 的分数。');return}
  const q=current(),r=live.response,correct=score>=60
  const rating=!correct||r.guess?1:score<80?2:3
  const update=schedule(q,rating,r.at)
  const a={id:uid(),q:q.id,at:r.at,created:r.at,correct,seconds:r.seconds,score,reason:r.timeout?reasons[10]:correct&&r.guess?reasons[11]:'',answer:r.answer,rating,...update}
  if(q.demo)a.demo=true
  Object.assign(q,update)
  db.attempts.push(a)
  live.log.push(a)
  live.attempt=a
  save()
  $('result').innerHTML='<b style="color:'+(correct?'var(--green)':'#c15542')+'">'+(correct?'Correct':'Review needed')+' · '+score+'%</b>　'+(bad(a)?'已加入错题本 · ':'')+'下次复习 '+nice(q.due)
  $('actions').innerHTML='<div class="between">'+reasonField(a)+' '+btn('RV.advance()',live.index===live.items.length-1&&!live.repeat?'完成并查看结果':'Next →','primary')+'</div>'
}
function reasonField(a){
  const list=a.correct?[reasons[11]]:reasons.slice(0,11)
  return '<label class="field">'+(a.correct?'是否猜对':'错误原因')+'<select onchange="RV.reason(\''+a.id+'\',this.value)">'+opt('',a.correct?'独立答对':'暂未分类')+list.map(v=>opt(v,v,a.reason)).join('')+'</select></label>'
}
function reason(id,v){
  const a=by('attempts',id)
  a.reason=v
  const q=by('questions',a.q)
  if(a.correct&&v===reasons[11]&&q&&q.srs?.last===a.at){
    q.due=a.due=Math.min(a.due,Date.now()+600000)
    if($('result'))$('result').textContent='已加入错题本 · 下次复习 '+nice(q.due)
  }
  save()
  if(!live&&$('mistakes'))mistakeList()
}
function advance(){
  if(!live)return
  live.index++
  nextItem()
}
function finish(){
  const {kind,items,log,deadline}=live
  const total=log.reduce((n,a)=>n+a.seconds,0),ids=log.filter(a=>kind==='cards'?a.rating===1:bad(a)).map(a=>a.q||a.card)
  const weight=i=>Math.max(.01,+items[i].marks||1)
  const score=deadline?Math.round(log.reduce((n,a,i)=>n+a.score*weight(i),0)/items.reduce((n,_,i)=>n+weight(i),0)):null
  const course=items.every(q=>q.course===items[0].course)?items[0].course:''
  if(deadline){
    const at=Date.now()
    db.exams.push({id:uid(),at,created:at,course,score,name:'Mock exam · '+day(at),demo:items.every(q=>q.demo)})
    save()
  }
  stopReview()
  RV.redo=()=>kind==='cards'?startCards(ids):startQuiz(ids)
  show('<section class="panel stack"><h1>Session complete</h1><div class="row">'+chip(log.length+' 次作答')+chip(total+' 秒')+chip(ids.length+' 待巩固')+'</div><h2>'+(deadline?'模拟考试 · 加权得分 '+score+'%':kind==='cards'?'成功回忆 '+(log.length-ids.length)+' 张':'正确率 '+Math.round(log.filter(a=>!bad(a)).length/log.length*100)+'%')+'</h2><div class="row">'+(ids.length?btn('RV.redo()','重练待巩固项'):'')+btn("go('"+(kind==='cards'?'flashcards':'practice')+"')","返回","primary")+'</div></section>')
}
function exit(){
  if(live?.deadline&&!confirm('退出后不会生成模拟考试成绩，已判分的作答仍会保留。确定退出？'))return
  const target=live.kind==='cards'?'flashcards':'practice'
  stopReview()
  go(target)

}
function star(){
  const q=current()
  q.star=!q.star
  document.querySelector('#rv-session .rv-star').textContent=q.star?'★ 收藏中':'☆ 收藏'
  save()
}
function pause(){current().paused=true;save();advance()}
function flashcards(){
  stopReview()
  const {due,fresh,done,leftNew,leftReview}=workload()
  const overdue=due.filter(c=>day(c.due)<day()).length
  show('<section class="stack"><div class="between"><h1>Flashcards</h1><div class="row">'+btn("go('cards')","管理卡片")+btn("edit('cards')","＋ 新卡片")+'</div></div>'+
    '<article class="panel stack"><div class="row">'+chip('已复习 '+done.length+' 次')+chip('已到期 '+due.length)+chip('含逾期 '+overdue)+chip('未学 '+fresh.length)+'</div>'+
    '<div class="grid"><label class="field">课程'+courseField()+'</label><label class="field">队列<select id="rv-queue">'+['今日 · 到期优先','仅到期','仅未学','收藏加练','考前加练 · 全部'].map((s,i)=>opt(i,s)).join('')+'</select></label></div>'+
    '<div class="between"><b id="rv-queueCount"></b>'+btn('RV.runCards()','Start review →','primary')+'</div>'+
    '<small class="muted">到期优先，新卡跨课程均衡分配。今日剩余额度 · 新卡 '+leftNew+' 张，复习 '+leftReview+' 次。加练可提前复习，会更新间隔且不受上限限制。暂停卡片可在管理卡片中恢复。</small></article>'+
    '<article class="panel stack"><b>复习设置 · FSRS-6</b><div class="grid"><label class="field">目标保持率 (%)<input type="number" id="rv-retention" min="70" max="99" value="'+Math.round((db.settings.retention||.9)*100)+'"></label><label class="field">每日新卡<input id="rv-new" type="number" min="0" value="'+Number(db.settings.newLimit??20)+'"></label><label class="field">每日复习次数<input id="rv-rev" type="number" min="0" value="'+Number(db.settings.reviewLimit??100)+'"></label></div><small class="muted">采用公开公式与默认参数的独立实现。Again 后 10 分钟重学，其他间隔按天取整。未针对个人拟合，保持率是模型目标，修改仅影响之后的评分。</small><div>'+btn('RV.settings()','保存设置')+'</div></article></section>')
  $('course').onchange=$('queue').onchange=refreshCards
  refreshCards()
}
function settings(){
  const [retention,n,r]=['retention','new','rev'].map(k=>$(k).valueAsNumber)
  if([retention,n,r].some(v=>!Number.isSafeInteger(v)||v<0)||retention<70||retention>99){toast('保持率请填 70–99，数量为非负整数。');return}
  Object.assign(db.settings,{retention:retention/100,newLimit:n,reviewLimit:r})
  save();flashcards();toast('复习设置已保存')
}
function refreshCards(){
  const mode=+$('queue').value
  const filter=c=>!$('course').value||$('course').value===c.course
  cardSet=mode>=3?shuffled(db.cards.filter(c=>!c.paused&&filter(c)&&(mode===4||c.star))):dueCards(filter).filter(c=>!mode||(mode===1?!!c.due:!c.due))
  $('queueCount').textContent=cardSet.length+' 张待学'
}
function runCards(){refreshCards();startCards(cardSet.map(c=>c.id))}
const cloze=/\{\{(?:c\d+::)?([^{}]+?)\}\}/gi
function cardBody(q){
  return '<div style="font-size:clamp(20px,3vw,30px);text-align:center;padding:30px 0">'+txt(String(q.front).replace(cloze,'[…]'))+'</div><div id="rv-mask">'+img(q,true)+'</div>'+
   '<div id="rv-flip" class="stack">'+btn('RV.flip()','Show answer · 空格','primary')+'</div>'
}
function flip(){
  if(!live||live.flipped||!$('flip'))return
  const q=current()
  live.flipped=true
  live.seconds=Math.round(activeMs()/1000)
  $('flip').remove()
  $('mask').innerHTML=img(q)
  const full=String(q.front).replace(cloze,(_,s)=>s.split('::')[0])
  $('response').innerHTML=(full!==q.front?txt(full):'')+'<div style="text-align:center;font-size:19px;color:var(--blue)">'+txt(q.back)+'</div><div class="row" style="justify-content:center">'+labels.slice(1).map((s,i)=>{
    const d=schedule(q,i+1)
    return btn('RV.rate('+(i+1)+')',(i+1)+' · '+s+'<br><small style="color:inherit">'+(i?elapsed(Date.now(),d.due)+' 天':'10 分钟')+'</small>',i===2?'primary':'')
  }).join('')+'</div><small class="muted">忘记时选 Again，回忆吃力但正确时选 Hard。数字键 1–4 评分。</small>'
}
function rate(g){
  if(!live||!live.flipped)return
  const q=current(),at=Date.now(),update=schedule(q,g,at)
  const event={id:uid(),card:q.id,at,created:at,seconds:live.seconds,rating:g,first:!q.srs,...update}
  if(q.demo)event.demo=true
  Object.assign(q,update)
  db.reviews.push(event)
  live.log.push(event)
  save();advance()
}
function reviewKey(e){
  if(!live||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!$('session')||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
  if(live.kind==='cards'){
    if(e.key===' '&&!live.flipped){e.preventDefault();flip()}
    else if(/^[1-4]$/.test(e.key)&&live.flipped){e.preventDefault();rate(+e.key)}
  }else if(e.key==='Enter'&&live.attempt){e.preventDefault();advance()}
}
function historyHTML(kind,id){
  const q=by(kind,id),m=q.srs,isCard=kind==='cards'
  const logs=(isCard?db.reviews:db.attempts).filter(a=>(isCard?a.card:a.q)===id).reverse()
  return '<div class="stack">'+(m?'<div class="row">'+chip('S '+Number(m.stability).toFixed(2)+' 天')+chip('D '+Number(m.difficulty).toFixed(2))+chip('R '+Math.round(recall(q)*100)+'%')+chip('Lapses '+m.lapses)+'</div><small class="muted">S 稳定性 · D 难度 · R 预计可回忆率 · Lapses 复习遗忘次数。下次复习 '+nice(q.due)+'</small>':'')+
    (logs.length?logs.map(a=>'<details><summary>'+nice(a.at)+' · '+esc(isCard?labels[a.rating]:a.score+'%')+' · '+Number(a.seconds)+'s '+esc(a.reason||'')+'</summary>'+hint('回答',a.answer)+hint('下次复习',a.due?nice(a.due):'')+(!isCard?reasonField(a):'')+'</details>').join(''):'尚无记录')+'</div>'
}
function reviewHistory(kind,id){
  const q=by(kind,id)
  const d=document.createElement('dialog')
  d.style.cssText='max-width:min(95vw,680px);width:100%;max-height:85dvh;border:1px solid var(--line);border-radius:16px;padding:24px;color:var(--ink);background:var(--surface);overflow:auto'
  d.innerHTML='<div class="between"><h2>Review history</h2>'+btn("this.closest('dialog').close()","关闭")+'</div>'+txt(q.prompt||q.front)+'<hr>'+historyHTML(kind,id)
  document.body.appendChild(d);d.onclose=()=>d.remove();d.showModal()
}
function mistakes(){
  stopReview()
  show('<div class="between"><h1>Mistakes</h1><div class="row">'+courseField()+'<select id="rv-archive" aria-label="归档筛选">'+opt('active','待巩固')+opt('archived','已归档')+opt('all','全部')+'</select></div></div><section id="rv-mistakes" class="stack"></section>')
  $('course').onchange=$('archive').onchange=mistakeList
  mistakeList()
}
function mistakeList(){
  const course=$('course').value,mode=$('archive').value,m=errors()
  wrong=db.questions.filter(q=>m.has(q.id)&&(!course||course===q.course)&&(mode==='all'||(mode==='active')===(m.get(q.id).streak<3))).sort((a,b)=>m.get(b.id).count-m.get(a.id).count||m.get(b.id).last.at-m.get(a.id).last.at)
  const ids=new Set(wrong.map(q=>q.id)),counts=new Map()
  db.attempts.filter(a=>ids.has(a.q)&&bad(a)).forEach(a=>counts.set(a.reason||'暂未分类',(counts.get(a.reason||'暂未分类')||0)+1))
  $('mistakes').innerHTML='<article class="panel stack"><b>'+wrong.length+' 道 · 连续 3 次独立答对后归档</b><div class="row">'+[...counts].sort((a,b)=>b[1]-a[1]).map(([k,v])=>chip(k+' × '+v)).join('')+'</div>'+
   (wrong.length?'<div class="row">'+btn('RV.retry(false)','全部重练','primary')+btn('RV.retry(true)','到期重练 · '+wrong.filter(q=>q.due<=Date.now()).length)+'</div><div class="row"><small>打印 / 存为 PDF</small>'+['错题与解析','空白重做','答案单页版'].map((s,i)=>btn('RV.printList('+i+')',s)).join('')+'</div>':'<p class="muted">当前列表为空。答错或标记猜对后会自动收录。</p>')+'</article><div id="rv-page" class="stack"></div>'
  mistakePage(0)
}
function mistakePage(n){
  const m=errors()
  $('page').innerHTML=wrong.slice(n,n+20).map(q=>{
    const {last,count,streak}=m.get(q.id)
    return '<article class="panel stack"><div class="row">'+chip(q.course)+chip(q.demo?'示范':q.past?'真题':'')+chip(by('points',q.point)?.name)+chip('错 / 猜 '+count+' 次')+chip('连对 '+streak)+'<small class="muted">'+(q.due?'下次 '+nice(q.due):'')+'</small></div><b>'+txt(q.prompt)+'</b><div class="between">'+reasonField(last)+'<div class="row">'+btn("startQuiz(['"+q.id+"'])",'重练')+(q.point?btn("RV.related('"+q.id+"')","同考点"):'')+btn("varyMistake('"+q.id+"','"+last.id+"')","AI 变式")+btn("reviewHistory('questions','"+q.id+"')","历史")+'</div></div><details><summary>上次失误与解析</summary>'+hint('Your answer',last.answer)+solution(q)+'</details><textarea rows="2" placeholder="写下复盘笔记…" oninput="RV.note(\''+q.id+'\',this.value)">'+esc(q.mistakeNote||'')+'</textarea></article>'
  }).join('')+'<div class="row">'+(n?btn('RV.mistakePage('+(n-20)+')','上一页'):'')+(wrong.length>n+20?btn('RV.mistakePage('+(n+20)+')','下一页'):'')+'</div>'
}
let writeNote
function note(id,v){by('questions',id).mistakeNote=v;clearTimeout(writeNote);writeNote=setTimeout(save,300)}
function related(id){startQuiz(db.questions.filter(q=>q.id!==id&&q.point===by('questions',id).point).map(q=>q.id))}
function retry(due){startQuiz(wrong.filter(q=>!due||q.due<=Date.now()).map(q=>q.id))}
function printList(mode){
  const print=document.createElement('section')
  print.id='rv-print'
  print.innerHTML='<style>@media screen{#rv-print{display:none}}@media print{body>*:not(#rv-print){display:none!important}body,#rv-print{overflow:visible!important;height:auto!important;display:block!important;background:white!important;color:#111!important}#rv-print article{break-inside:avoid;padding:16px 0;border-bottom:1px solid #ccc}}</style><h1>Synapse · '+['错题复盘','空白重做','标准答案'][mode]+'</h1>'+wrong.map((q,i)=>'<article><b>'+(i+1)+'. '+esc(q.course)+(q.demo?' · 示范':'')+'</b>'+(mode===2?'':txt(q.prompt)+img(q)+choices(q).map((s,i)=>txt(String.fromCharCode(i+65)+'. '+s)).join(''))+(mode===1?'<div style="height:90px"></div>':solution(q)+(mode===0?hint('复盘',q.mistakeNote):''))+'</article>').join('')
  document.body.appendChild(print)
  window.addEventListener('afterprint',()=>print.remove(),{once:true})
  window.print()
}
const RV={filters,begin,star,pause,exit,submit,advance,flip,rate,mark,reason,note,related,retry,printList,mistakePage,settings,runCards,schedule}
Object.assign(window,{RV,practice,mistakes,flashcards,startQuiz,startCards,dueCards,wrongQuestions,reviewKey,stopReview,recall,reviewHistory})
})()
