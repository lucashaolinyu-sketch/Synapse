/* Synapse | Planning, question coverage and learning analytics.
   Local dates use calendar arithmetic, including across daylight saving changes. */
(() => {
'use strict'
const local = t => {
  const d = new Date(t)
  return isFinite(+d) ? [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-') : ''
}
const pad = n => String(n).padStart(2,'0')
const today = () => local(Date.now())
const plus = (s,n) => {const d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return local(d)}
const distance = (a,b) => Math.round((Date.parse(a)-Date.parse(b))/86400000)
const monday = s => plus(s,-((new Date(s+'T12:00:00').getDay()+6)%7))
const sum = (arr,fn) => arr.reduce((n,r)=>n+(Number(fn(r))||0),0)
const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,Number(v)||0))
const pct = n => isFinite(n) ? Math.round(100*n)+'%' : '—'
const by = (arr,f) => {
  const m = new Map()
  for (const r of arr) {
    const k=f(r)
    if(!m.has(k)) m.set(k,[])
    m.get(k).push(r)
  }
  return m
}
const indexed = a => new Map(a.map(r=>[r.id,r]))
const range = n => Array.from({length:n},(_,i)=>i)
const sorted = a => [...a].sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'en',{numeric:true}))
const icsEscape = v=>String(v||'').replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&')
function calendar(events){
  const fold=s=>{
    let n=0, out=''
    for(const c of s){
      const size=new TextEncoder().encode(c).length
      if(n+size>74){n=1;out+='\r\n '}
      out+=c;n+=size
    }
    return out
  }
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Synapse//Learning planner//EN','CALSCALE:GREGORIAN']
  const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  for(const a of events){
    const time=a.date.replace(/-/g,'')+'T'+a.time.replace(':','')+'00'
    lines.push('BEGIN:VEVENT','UID:'+icsEscape(a.id)+'@synapse.local','DTSTAMP:'+stamp,'DTSTART:'+time,
      'DURATION:PT'+Math.round(a.minutes)+'M','SUMMARY:'+icsEscape(a.title),...(a.deadline?['DESCRIPTION:'+icsEscape('截止日期 '+a.deadline)]:[]),'END:VEVENT')
  }
  return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n')
}
const styles=`<style>
.ins {--i-line:rgba(124,150,179,.26);--i-soft:rgba(95,144,195,.08);--i-blue:#4588cc;--i-green:#369b82;line-height:1.55;min-width:0}
.ins * {box-sizing:border-box}
.ins small,.ins .muted {opacity:.76;font-size:12px}
.ins :is(h2,h3,p,h4){margin:0 0 8px;line-height:1.45}
.ins h3{font-size:17px}
.ins h4{font-size:14px}
.ins aside{display:block;position:static;width:auto}
.ins .irow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ins .between{justify-content:space-between}
.ins .iblock{padding:18px 0;border-top:1px solid var(--i-line);min-width:0}
.ins .igrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:0 28px}
.ins .iinfo{background:var(--i-soft);padding:14px;border-radius:12px;margin:12px 0}
.ins .ibars{max-height:295px;overflow:auto;scrollbar-width:thin;padding-right:8px}
.ins .ibar{width:100%;display:grid;grid-template-columns:34% 1fr auto;align-items:center;gap:8px;padding:5px 0;font-size:12px;min-height:29px;cursor:pointer;background:transparent;color:inherit;box-shadow:none;border:0;text-align:left;border-radius:4px}
.ins .ibar:hover,.ins .ibar:focus{background:var(--i-soft)}
.ins .ibar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ins .itrack{display:block;height:8px;background:var(--i-soft);border-radius:8px;overflow:hidden}
.ins .itrack i{display:block;background:var(--i-blue);border-radius:8px;height:100%}
.ins .ibar b{font-variant-numeric:tabular-nums;font-weight:550;min-width:42px;text-align:right}
.ins output{display:block;min-height:25px;padding-top:5px;font-size:12px;opacity:.85;overflow-wrap:anywhere}
.ins .itable{overflow:auto;max-height:480px}
.ins table{width:100%;font-size:13px;border-collapse:collapse;white-space:nowrap}
.ins td,.ins th{padding:8px 10px;text-align:left;border-bottom:1px solid var(--i-line)}
.ins .ipanel{max-width:100%;overflow-wrap:anywhere}
.ins details{margin:8px 0}
.ins summary{cursor:pointer;padding:6px 0;font-size:14px;font-weight:550}
.ins :is(select,input,textarea){font:inherit;font-size:14px;border-radius:8px;max-width:100%;width:auto;min-width:0;border:1px solid var(--i-line);padding:8px;background:var(--i-soft);color:inherit}
.ins .iform{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr))}
.ins .iform label{font-size:13px;display:grid;gap:4px;align-content:start}
.ins .iform :is(input,select,textarea){width:100%}
.ins .isub{font-size:12px;padding:6px 10px;border:1px solid var(--i-line);color:inherit;background:transparent;box-shadow:none;border-radius:8px;cursor:pointer}
.ins .isub:hover,.ins .isub.active{background:var(--i-soft);border-color:var(--i-blue)}
.ins .imonth {display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:14px 0}
.ins .iday {min-width:0;display:grid;align-content:start;gap:4px;text-align:left;overflow:hidden;background:var(--i-soft);padding:9px;color:inherit;border:1px solid transparent;box-shadow:none;border-radius:9px;min-height:72px;cursor:pointer;font-size:13px}
.ins .iday.active,.ins .iday:focus,.ins .iday:hover{border-color:var(--i-blue)}
.ins .iday span{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.ins .iday i{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--i-green)}
.ins .itask{border-left:3px solid var(--i-green);padding:8px 12px;margin:12px 0;font-size:14px;overflow-wrap:anywhere}
.ins .itask[draggable=true]{cursor:grab}
.ins .itask.done{opacity:.62;border-left-color:#8b9baa}
.ins .itask.done strong{text-decoration:line-through}
.ins .itask .irow{margin-top:5px}
.ins .iheat{display:flex;flex-wrap:wrap;gap:4px;max-height:230px;overflow:auto}
.ins .iheat button{width:26px;height:26px;border-radius:6px;border:1px solid var(--i-line);box-shadow:none;cursor:pointer;padding:0}
.ins .iheat button:focus{outline:2px solid var(--i-blue)}
@media(max-width:620px){.ins .iday{padding:5px;min-height:52px;font-size:11px}.ins .iday .idesk{display:none}.ins .imonth{gap:2px}.ins .irow{gap:6px}.ins .isub{min-height:32px}.ins .ibar{min-height:34px}}
</style>`
const e = x => esc(String(x??''))
const sub = (label,code,active=false) => `<button type="button" class="isub${active?' active':''}" onclick="${code}">${e(label)}</button>`
const title = (name,summary,tip='') => `<h1>${e(name)}</h1><p class="muted">${e(summary)}</p>${tip?'<div class="iinfo">'+tip+'</div>':''}`
const no = (s='数据不足')=>`<p class="muted">${e(s)}</p>`
const frame = s=>show(styles+'<div class="ins">'+s+'</div>')
const count = a => a.length
const accuracy = a => a.filter(x=>x.correct&&x.reason!=='猜对但没有真正掌握').length/a.length
const pastQ = q=>q?.past===true&&!q.demo
const realPast = q=>pastQ(q)&&/^\d{4}$/.test(q.year)
const duration = a=>sum(a,x=>x.seconds)
const rate = a=>pct(accuracy(a))
const findCourse = id=> db.courses.find(x=>x.id===id)
const allEvents = ()=>[...db.attempts,...db.reviews,...db.sessions]
const budget = (d=today())=>Math.floor(clamp(db.settings.hours??17,0,168)*60/7*(d===db.settings.energyDay?clamp(db.settings.energy,.5,1.25):1))
const secToText = s=>s<60?Math.round(s)+'s':s<3600?+(s/60).toFixed(1)+'m':Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m'
const clock = n=>pad(Math.floor(n/60))+':'+pad(n%60)
const timeNum = t=>+(t.slice(0,2))*60+(+t.slice(-2))
const optionalCourse = id=>'<option value="">All courses · 全部课程</option>'+courseOptions(id)
let view='week', focus='', editing=null, shown=[], plans=new Map(), dragging=null
// Derive reminders from existing records. No recurring writes or synthetic history.
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='1900-01-01'&&s<='9998-12-31'&&local(s+'T12:00:00')===s
function deadlineText(t,ref=today()){
  if(!t.deadline)return ''
  const n=distance(t.deadline,ref)
  return n<0?'已逾期 '+(-n)+' 天':n===0?'今天截止':n===1?'明天截止':n+' 天后截止'
}
function snapshot(){
  const date=today(), bundle=project(date).get(date)
  const plan=bundle.items.filter(t=>!t.done&&t.kind!=='break')
  const through=plus(date,6)
  const deadlines=db.tasks.filter(t=>!t.done&&t.kind!=='break'&&t.deadline&&t.deadline<=through)
    .sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.date.localeCompare(b.date))
  const waiting=bundle.waiting.filter(t=>t.kind!=='break')
  const moved=plan.filter(t=>t.planned&&t.planned<date).length
  const retry=sum(plan.filter(t=>t.retry),t=>t.ids.length)
  return {date,plan,deadlines,waiting,moved,retry,left:bundle.left}
}
function summary(s,compact=false){
  const stats=[s.plan.length?'今日待办 '+s.plan.length+' 项':'',s.moved?'顺延 '+s.moved+' 项':'',s.retry?'错题重练 '+s.retry+' 道':'',
    s.waiting.length?'待排 '+s.waiting.length+' 项':'',s.deadlines.length?'临近或逾期 '+s.deadlines.length+' 项':''].filter(Boolean)
  const due=s.deadlines.map((t,i)=>{
    const missed=t.deadline<=s.date,waiting=s.waiting.some(x=>x.id===t.id)
    return `<div class="dueRow"><span class="dueFlag ${missed?'urgent':''}">${deadlineText(t,s.date)}</span>
      <div><strong>${e(t.title)}</strong><small>${e(t.course||'个人')} · ${e(t.deadline)} 截止${waiting?' · 尚未排入':t.date>t.deadline?' · 计划晚于截止日':''}</small></div>
      <button type="button" class="link" onclick="IP.locate(${i})">查看任务 ↗</button></div>`
  })
  return `<section class="studyPulse ${compact?'':'panel'}" aria-label="动态学习任务">
    <div class="between"><div><h3>动态学习任务</h3><small>${stats.join('　·　')||'按本机学习记录更新，未来 7 天暂无待交任务'}</small></div>
    <div class="row">${!compact||s.waiting.length?'<button type="button" onclick="IP.openToday()">今日计划</button>':''}
    ${!compact?'<button type="button" class="primary" onclick="IP.newToday()">＋ 添加任务</button>':''}</div></div>
    ${due.slice(0,3).join('')}${due.length>3?'<details><summary>另有 '+(due.length-3)+' 项截止提醒</summary>'+due.slice(3).join('')+'</details>':''}
    </section>`
}
let renderedDay='',lastSync=0
function refreshIfIdle(){
  if(!db||document.hidden||window.sessionActive||editing&&route==='planner'||dragging!==null||
    el('modal')?.open||!['home','planner'].includes(route)||document.activeElement?.matches?.('input,textarea,select,button:focus-visible'))return
  if(route==='home'&&(el('termLecture')?.value||el('termCourse')?.matches?.(':focus')))return
  if(document.querySelector('#view details[open]'))return
  const now=Date.now()
  if(local(now)===local(lastSync)&&![...db.questions,...db.cards].some(x=>x.due>lastSync&&x.due<=now))return
  const selected=route==='home'&&el('termCourse')?.value
  if(route==='planner'&&focus!==renderedDay)return
  if(route==='planner')focus=today()
  redraw()
  if(selected&&el('termCourse'))el('termCourse').value=selected
  lastSync=now
}
document.addEventListener('visibilitychange',refreshIfIdle)
setInterval(refreshIfIdle,60000)

function candidates(){
  const qs=by(db.questions.filter(q=>!q.paused),q=>q.course), ps=by(db.points,p=>p.course)
  const pq=by(db.questions.filter(q=>!q.paused),q=>q.point), pc=by(db.cards.filter(c=>!c.paused),c=>c.point)
  const at=by(db.attempts,r=>r.q), rv=by(db.reviews,r=>r.card)
  const due=by(dueCards(),c=>c.course)
  const wrong=new Set(wrongQuestions().map(q=>q.id))
  const now=Date.now(), date=today(), list=[]
  for(const c of db.courses){
    const exam=distance(c.exam,date), questions=qs.get(c.id)||[], points=ps.get(c.id)||[]
    const urgency=exam>=0?100/(1+exam/7):0
    const base=urgency+(db.settings.focusCourse===c.id?22:0)+clamp(c.credits||5,1,30)+clamp(c.weight||50,1,100)/6+Math.log2(points.length+1)*2
    // A due mistake has its own queue. Ordinary practice cannot pull it forward.
    const retry=questions.filter(q=>wrong.has(q.id)&&(!q.due||q.due<=now)).sort((a,b)=>(a.due||0)-(b.due||0))
    if(retry.length){
      const ids=retry.map(q=>q.id)
      list.push({kind:'quiz',retry:true,course:c.id,title:'到期错题重练',minutes:ids.length*4,ids,
        score:base+200,reason:'错题或猜对的题已到复习时间'})
    }
    const cards=due.get(c.id)||[]
    if(cards.length){
      const late=cards.filter(x=>x.due&&local(x.due)<date).length
      list.push({kind:'cards',course:c.id,title:'Flashcards · '+Math.min(cards.length,25)+' 张',minutes:Math.min(15,Math.ceil(cards.length*.6)),
        ids:cards.slice(0,25).map(r=>r.id),score:base+28+Math.min(cards.length,25)+Math.min(late,25),reason:late+' 张逾期 · 含新卡共 '+cards.length+' 张'})
    }
    const items=points.map(p=>{
      const q=pq.get(p.id)||[], cards=pc.get(p.id)||[]
      const a=q.flatMap(x=>at.get(x.id)||[]), r=cards.flatMap(x=>rv.get(x.id)||[])
      const mastery=(progressIndex().get(p.id)?.estimate??NaN)/100
      const late=[...q,...cards].filter(x=>x.due&&x.due<=now).length
      const past=q.filter(realPast).length
      const weak=q.filter(x=>wrong.has(x.id)).length
      const importance=clamp(p.importance||3,1,5)
      const rank=importance*4+Math.min(14,past*3)+Math.min(late*4,20)+Math.min(weak*4,20)+(1-(isFinite(mastery)?mastery:.35))*30
      return {p,q,rank,reason:(isFinite(mastery)?'掌握估计 '+pct(mastery):'尚未练习')+' · 重要度 '+importance+'/5 · 历年 '+past+' 题 · 到期 '+late}
    }).sort((a,b)=>b.rank-a.rank)
    const idsForCourse=new Set(points.map(p=>p.id)),loose=questions.filter(q=>!idsForCourse.has(q.point))
    if(loose.length)items.unshift({q:loose,rank:loose.some(q=>wrong.has(q.id))?80:42,reason:'待关联题目 · '+loose.length+' 道'})
    let offered=0
    for(const {q,p,rank,reason} of items){
      if(offered>=5)break
      const eligible=q.filter(x=>!wrong.has(x.id)&&(!x.due||x.due<=now)&&
        (x.due||!(at.get(x.id)||[]).some(a=>local(a.at)===date)))
      if(q.length&&!eligible.length)continue
      const i=offered++
      const recent=new Set(db.tasks.filter(t=>t.done&&t.point===p?.id&&t.course===c.id&&t.date>=plus(date,-2)).map(t=>t.point))
      const qscore=x=>(x.due&&x.due<=now?30:0)+(wrong.has(x.id)?20:0)+(!at.has(x.id)?10:0)+(realPast(x)?4:0)
      const ids=eligible.sort((a,b)=>qscore(b)-qscore(a)).slice(0,10).map(x=>x.id)
      list.push({kind:q.length?'quiz':'read',course:c.id,point:p?.id,title:(q.length?'Recall · ':'自我解释 · ')+(p?.name||'待关联题目'),
        score:base+rank-i*17-(recent.size?20:0),minutes:q.length?Math.min(35,Math.max(8,ids.length*4)):20,ids,
        reason:reason+(exam>=0?' · 考前 '+exam+' 天':'')})
    }
  }
  return list.sort((a,b)=>b.score-a.score)
}
// Manually scheduled work gets reserved first. Unfinished work moves forward
// virtually, so reopening a calendar day never duplicates records or study time.
function project(end){
  const day0=today(), bundles=new Map()
  const auto=candidates(), pending=db.tasks.filter(t=>!t.done&&t.date<=end&&(t.kind!=='break'||t.date>=day0)).sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999')||a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
  const used=Math.ceil(duration(allEvents().filter(x=>local(x.at)===day0))/60)
  const done=by(db.tasks.filter(t=>t.done||t.date<day0&&t.kind==='break'||distance(t.date,day0)>=370),t=>t.date)
  for(const [d,finished] of done) bundles.set(d,{items:finished,left:0,waiting:[]})
  const taken=new Set(db.tasks.map(t=>t.origin).filter(Boolean))
  for(let d=day0;d<=end&&distance(d,day0)<370;d=plus(d,1)){
    const finished=done.get(d)||[], items=[...finished], waiting=[]
    let left=Math.max(0,budget(d)-Math.max(d===day0?used:0,sum(finished,t=>t.minutes)))
    const busy=[]
    function slot(mins,ideal){
      let start=timeNum(ideal)
      for(const [a,b] of busy.sort((a,b)=>a[0]-b[0])){
        if(start+mins>a&&start<b) start=b
      }
      if(start+mins>1440) return null
      busy.push([start,start+mins])
      return clock(start)
    }
    for(const t of finished) slot(t.minutes,t.time)
    for(const t of pending.slice()){
      if(t.date>d)continue
      if(t.kind==='break'&&t.date<d) continue
      const tm=t.minutes<=left&&(slot(t.minutes,t.time)||(t.date<d&&slot(t.minutes,'09:00')))
      if(!tm){waiting.push(t);continue}
      items.push({...t,date:d,time:tm,planned:t.date})
      left-=t.minutes
      pending.splice(pending.indexOf(t),1)
    }
    busy.push(...classTimes(d))
    let count=0
    const off=distance(d,day0)
    const pool=auto.filter(a=>off===0||a.kind!=='cards'&&!a.retry)
    const reserved=new Set()
    for(const t of [...items,...waiting,...pending]){
      if(t.done&&t.date!==d)continue
      if(Array.isArray(t.ids))for(const id of t.ids)reserved.add(t.kind+'/'+id)
    }
    for(let i=0;i<pool.length&&left>0&&count<10;i++){
      const a=pool[(i+(off?off*3:0))%pool.length]
      const origin='auto-'+d+'-'+a.course+'-'+(a.retry?'retry':a.kind)+'-'+(a.point||'all')
      const free=a.ids.filter(id=>!reserved.has(a.kind+'/'+id)).slice(0,a.retry?8:25)
      if(a.ids.length&&!free.length)continue
      if(taken.has(origin)||items.some(t=>t.course===a.course&&t.kind===a.kind&&t.point===a.point&&!!t.retry===!!a.retry))continue
      const full=a.ids.length?Math.ceil(a.minutes*free.length/a.ids.length):a.minutes
      const mins=Math.min(full,left)
      if(mins<Math.min(5,full))continue
      const ideal=a.kind==='cards'?(db.settings.cardAt||'13:30'):(db.settings.recallAt||'19:00')
      const now=new Date(Date.now())
      const earliest=off?0:now.getHours()*60+now.getMinutes()
      const tm=slot(mins,clock(Math.max(earliest,timeNum(ideal))))||slot(mins,clock(Math.max(earliest,540)))
      if(!tm)continue
      const ids=free.slice(0,Math.max(1,Math.floor(free.length*mins/full)))
      for(const id of ids)reserved.add(a.kind+'/'+id)
      const title=a.retry?'错题重练 · '+ids.length+' 道':a.kind==='cards'?'Flashcards · '+ids.length+' 张':a.title
      items.push({...a,title,origin,id:origin,auto:true,date:d,time:tm,minutes:mins,ids})
      count++;left-=mins
    }
    items.sort((a,b)=>a.time.localeCompare(b.time));bundles.set(d,{items,left,waiting})
  }
  return bundles
}
function todayPlan(){return snapshot().plan}
function start(t){
  if(!t)return toast('暂无待办')
  const ids=new Set((t.kind==='cards'?dueCards():db.questions).map(q=>q.id))
  const valid=(Array.isArray(t.ids)?t.ids:[]).filter(id=>ids.has(id))
  if(t.kind==='cards')return valid.length?startCards(valid):toast('卡片已完成、暂停或超出今日上限')
  if(t.kind==='quiz')return valid.length?startQuiz(valid):toast('对应题目已被移除')
  if(t.kind==='break')return toast('休息 '+t.minutes+' 分钟，无需计入学习记录。')
  studyTimer(t.course,t.minutes,t.title)
}
function runTask(i){start(todayPlan()[i])}
function commit(t){
  const rec={...t}
  if(rec.auto){rec.id=uid();rec.created=Date.now()}
  delete rec.auto;delete rec.planned
  const i=db.tasks.findIndex(r=>r.id===rec.id)
  if(i>=0)db.tasks[i]=rec
  else db.tasks.push(rec)
  save();editing=null;planner()
}
function planner(){
  if(!focus||(!editing&&focus===renderedDay&&renderedDay!==today()))focus=today()
  renderedDay=today();lastSync=Date.now()
  const day0=today(), month=focus.slice(0,7)+'-01'
  const first=view==='month'?monday(month):view==='week'?monday(focus):focus
  const days=range(view==='month'?42:view==='week'?7:1).map(i=>plus(first,i))
  plans=project(days.at(-1))
  const bundle=plans.get(focus)||{items:[],waiting:[],left:0}
  shown=[...bundle.items].sort((a,b)=>a.time.localeCompare(b.time)).concat(bundle.waiting)
  const deadlineDays=by(db.tasks.filter(t=>!t.done&&t.deadline),t=>t.deadline)
  const cal=days.map(d=>{
    const a=plans.get(d)?.items||[], deadlines=deadlineDays.get(d)||[], exam=db.courses.filter(c=>c.exam===d)
    return `<button class="iday ${d===focus?'active':''}" ondragover="event.preventDefault()" ondrop="IP.drop('${d}',event)" onclick="IP.set('${d}')" title="${e([d,...a.map(x=>x.title),...exam.map(c=>c.name),...deadlines.map(t=>t.title+" 截止")].join(' · '))}"><span>${d.slice(-2)} ${d===day0?'●':''}${deadlines.length?'<b class="dueMark"> 截止 '+deadlines.length+'</b>':''}</span><span>${a.length?sum(a,t=>t.minutes)+'m':''} ${exam.length?'✦':''}</span><span class="idesk">${exam.map(c=>e(c.id)).join(' ')||a.slice(0,5).map(()=>'<i></i>').join(' ')}</span></button>`
  }).join('')
  const tasks=shown.map((t,i)=>{
    const wait=i>=bundle.items.length
    const action=s=>'IP.'+s+'('+i+')'
    return (i===bundle.items.length?'<h4>待顺延 · 当日预算或时间段不足</h4>'+no('超过单日预算的任务请拆分；未完成的任务按日期优先补排。'):'')+
    `<div class="itask ${t.done?'done':''}" draggable="true" ondragstart="IP.drag(${i},event)" ondragend="IP.release()"><small>${e(t.time)} · ${e(t.minutes)}m · ${e(t.course||'Personal')} ${t.auto?' · 推荐':''} ${t.planned&&t.planned!==focus?' · 从 '+e(t.planned)+' 顺延':''}</small><br><strong>${e(t.title)}</strong>
    ${t.deadline?'<br><small class="deadlineNote">'+e(t.deadline)+' 截止 · '+(t.done?'已完成':deadlineText(t))+(t.date>t.deadline&&!t.done?' · 排期晚于截止日':'')+'</small>':''}
    ${t.reason?'<br><small>'+e(t.reason)+'</small>':''}<div class="irow">
    ${!wait&&!t.done&&t.kind!=='break'?sub('开始',action('run'),true):''}
    ${!wait||!t.auto?sub(t.done?'撤回完成':'完成',action('toggle')):''}
    ${sub('调整',action('modify'))}${!t.done?sub('明日',action('later')):''}
    ${!t.auto?sub('删除',action('del')):''}</div></div>`
  }).join('')
  const exams=db.courses.map(c=>{
    const n=distance(c.exam,day0)
    return `<div class="irow between iblock"><span>${e(c.name)}<br><small>${e(c.exam||'尚未设置考试日')} ${n>=0?' · '+n+' 天':n<0?' · 已结束':''} · ${e(c.credits||'—')} ECTS · ${e(c.weight||'—')}%</small></span>${sub('编辑课程',`edit('courses','${c.id}')`)}</div>`
  }).join('')
  const x=editing
  const form=x?`<form onsubmit="IP.submit(event)" class="iinfo"><div class="iform">
   <label>任务 / 作业<input required name="title" maxlength="160" value="${e(x.title)}"></label>
   <label>课程<select name="course">${optionalCourse(x.course)}</select></label>
   <label>计划日期<input type="date" name="date" required value="${e(x.date)}"></label>
   ${x.kind==='manual'?'<label>截止日期（选填）<input type="date" name="deadline" value="'+e(x.deadline)+'"></label>':''}
   <label>时间<input type="time" name="time" required value="${e(x.time)}"></label>
   <label>分钟<input type="number" min="1" max="720" name="minutes" required value="${e(x.minutes)}"></label>
   </div>${x.kind==='manual'?'<p><small>计划日期决定哪天开始做。截止日期用于提醒，顺延时保持不变。</small></p>':'<br>'}<button class="primary">保存</button> ${sub('取消','IP.cancel()')}</form>`:''
  frame(title('学习计划','每周 '+db.settings.hours+'h · 今日上限 '+budget()+' 分钟 · 自定任务优先，未完成时顺延，截止日期不变')+
   `<div class="irow between"><div class="irow">${['day','week','month'].map((v,i)=>sub(['日','周','月'][i],`IP.mode('${v}')`,view===v)).join('')}</div>
     <div class="irow">${sub('‹ 上一页','IP.shift(-1)')}<input type="date" aria-label="计划日期" value="${focus}" onchange="IP.set(this.value)">${sub('下一页 ›','IP.shift(1)')}${sub('今天','IP.set()')}</div></div>
     ${view!=='day'?'<div class="imonth">'+['一','二','三','四','五','六','日'].map(x=>'<small>周'+x+'</small>').join('')+cal+'</div>':''}
     <div class="irow between iblock"><h3>${e(focus)} · ${sum(bundle.items,t=>t.minutes)} min</h3><div class="irow">
     <button onclick="planPrefs()">学习节奏与课表</button><button class="primary" onclick="IP.add(false)">＋ 添加任务</button>${sub('休息','IP.add(true)')}${sub('导出当前视图 ICS',`IP.ics('${first}','${days.at(-1)}')`)}</div></div>
     ${form}<div class="igrid"><div class="ipanel">${tasks||no(focus<day0?'没有已完成记录':distance(focus,day0)>369?'自动排程仅预览未来 370 天':'暂无任务，添加自习或课程内容开始。')}</div>
     <div class="ipanel">${summary(snapshot(),true)}<h3>考试倒计时</h3>${exams||no('请先添加一门课程')}
     <details><summary>安排依据与操作</summary><p class="muted">先安排已到计划日期的自定任务，截止日近的优先。到期错题单独重练，未到期的题暂不推荐。每次打开时按本机记录更新，不会自动确认作业已提交。预留自定任务和休息，再按考试距离、学分、考试占比、知识点数、重要度、历史练习、逾期量及真题次数排序。默认缺失学分按 5、占比按 50% 估计。午后安排卡片，晚上优先主动回忆。未来预览会轮换内容，当天根据实际到期重排。</p>
     <p class="muted">拖拽到周/月日期或点击调整来锁定任务。完成勾选仅记录进度，计时器和答题记录才计入统计。日上限含休息，以已完成计划与实记时长较大值扣减。练习时长为建议值。</p></details></div></div>`)
}
const IP={
  stamp(){lastSync=Date.now()},
  start,validDate,snapshot,summary,
  openToday(){focus=today();editing=null;go('planner')},
  newToday(){IP.openToday();IP.add(false);document.querySelector('.ins form')?.scrollIntoView({block:'center'})},
  locate(index){
    const t=snapshot().deadlines[index]
    if(!t)return
    focus=t.date<today()?today():t.date
    editing={...t,date:focus}
    go('planner')
    document.querySelector('.ins form')?.scrollIntoView({block:'center'})
  },
  set(d=today()){if(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='1900-01-01'&&d<='9998-12-31'){focus=d;editing=null;planner()}},
  mode(v){view=v;planner()},
  shift(n){if(view!=='month')return IP.set(plus(focus,n*(view==='day'?1:7)))
    const d=new Date(focus+'T12:00:00'); d.setDate(1);d.setMonth(d.getMonth()+n);IP.set(local(+d))},
  add(rest){editing={title:rest?'休息':'',time:rest?'13:00':'18:00',date:focus,kind:rest?'break':'manual',minutes:rest?15:30,course:'',done:false,id:uid(),created:Date.now()};planner()},
  cancel(){editing=null;planner()},
  submit(ev){ev.preventDefault();const x=Object.fromEntries(new FormData(ev.target));x.minutes=+x.minutes
    if(!validDate(x.date)||x.deadline&&!validDate(x.deadline))return toast('请检查计划日期和截止日期')
    if(!Number.isInteger(x.minutes)||x.minutes<1||x.minutes>720)return toast('请检查任务时长')
    if(x.deadline&&x.date>x.deadline&&!editing.done&&!confirm('排期已晚于截止日期，仍保留原截止日期并保存吗？'))return
    if(x.date<today()&&!editing.done)return toast('未完成任务请安排在今天或未来')
    if(!x.title.trim())return toast('请输入任务标题')
    if(editing.course!==x.course&&editing.ids)return toast('锁定推荐任务时不可更换课程，可另建自定任务')
    if(x.minutes>budget(x.date)&&!editing.done)return toast('超过单日上限，请先拆分任务')
    focus=x.date;commit({...editing,...x})},
  release(){dragging=null},
  drag(i,event){dragging=i;event.dataTransfer.setData('text/plain',String(i))},
  drop(d,event){event.preventDefault();if(dragging===null)return
    if(d<today()&&!shown[dragging].done){dragging=null;return toast('请拖到今天或未来日期')}
    const t=shown[dragging];dragging=null
    if(t.deadline&&t.deadline<d&&!t.done&&!confirm('新排期已超过截止日，仍要移动吗？'))return
    focus=d;commit({...t,date:d})},
  toggle(i){commit({...shown[i],done:!shown[i].done})},
  modify(i){editing=shown[i];planner();document.querySelector('.ins form')?.scrollIntoView({block:'center'})},
  run(i){start(shown[i])},
  later(i){const t=shown[i],date=plus(focus,1)
    if(t.deadline&&t.deadline<date&&!confirm('明天已超过截止日，仍要顺延吗？'))return
    commit({...t,date});toast('已移到 '+date+(t.deadline?'，截止日保持不变':''))},
  del(i){removeItem('tasks',shown[i].id)},
  ics(first,last){const events=[...plans].filter(([d])=>d>=first&&d<=last).flatMap(([,a])=>a.items)
    if(!events.length)return toast('此视图没有可导出的任务')
    download('Synapse-'+first+'.ics',calendar(events),'text/calendar;charset=utf-8')}
}
let paperPage=0, period=30, ac='', pc='', py='', sec='', pt='', query='', yearsAhead=30, matched=[]
function metric(label,body,caption=''){
  return `<div class="iblock"><h3>${e(label)}</h3>${caption?no(caption):''}${body||no()}<output></output></div>`
}
const reveal="this.closest('.iblock').querySelector('output').textContent=this.title"
function bars(label,rows,fmt=String,max=0,caption='',color='var(--i-blue)'){
  const good=rows.filter(r=>Number.isFinite(r[1]))
  const scale=max||good.reduce((p,r)=>Math.max(p,r[1]),1)
  return metric(label,good.length?'<div class="ibars">'+good.map(([k,v,detail])=>{
    const f=fmt(v)
    return `<button class="ibar" title="${e(k+' · '+f+(detail?' · '+detail:''))}" onclick="${reveal}"><span>${e(k)}</span><span class="itrack"><i style="width:${clamp(v*100/scale,0,100)}%;background:${color}"></i></span><b>${e(f)}</b></button>`
  }).join('')+'</div>':'',caption)
}
function analytics(){
  if(!findCourse(ac))ac=''
  const date=today(), cutoff=period?+new Date(plus(date,1-period)+'T00:00:00'):0
  const filter=x=>!ac||x?.course===ac
  const qi=indexed(db.questions),ci=indexed(db.cards), pts=indexed(db.points)
  const course=r=>r.q?qi.get(r.q)?.course:r.card?ci.get(r.card)?.course:r.course
  const inside=r=>r.at>=cutoff&&(!ac||course(r)===ac)
  const attempts=db.attempts.filter(inside), reviews=db.reviews.filter(inside)
  const sessions=[...attempts,...reviews,...db.sessions.filter(inside)]
  const pasts=attempts.filter(r=>realPast(qi.get(r.q))), exams=db.exams.filter(inside).sort((a,b)=>a.at-b.at)
  const dates=x=>local(x.at)
  const rows=(a,key,val=accuracy)=>sorted(by(a,key)).map(([k,b])=>[k||'未分类',val(b),b.length+' 条记录'])
  const totalStudy=duration(sessions)
  const daily=rows(sessions,dates,duration)
  const history=by(db.reviews,r=>r.card), prior=new Set()
  for(const a of history.values()){
    const sortedReviews=[...a].sort((a,b)=>a.at-b.at)
    sortedReviews.forEach((r,i)=>{if(i&&dates(sortedReviews[i-1])!==dates(r))prior.add(r)})
  }
  const memory=reviews.filter(x=>prior.has(x))
  const retention=a=>a.filter(r=>r.rating>1).length/a.length
  const qa=by(attempts,r=>qi.get(r.q)?.point), ca=by(reviews,r=>ci.get(r.card)?.point)
  const cells=db.points.filter(filter).map(p=>{
    const a=qa.get(p.id)||[], r=ca.get(p.id)||[], n=a.length+r.length
    const v=meanOf([...a,...r].map(evidenceScore))??NaN
    const label=e(p.name+' · '+pct(v)+' · '+n+' 次')
    return `<button title="${label}" aria-label="${label}" style="background:${n?'rgba(42,160,132,'+(.12+.88*v)+')':'var(--i-soft)'}" onclick="${reveal}"></button>`
  })
  const hour=x=>{const h=new Date(x.at).getHours();return h<6?'00–06':h<12?'06–12':h<17?'12–17':'17–24'}
  const dayAttempts=by(attempts,dates)
  const pairs=daily.filter(([d])=>dayAttempts.has(d)).map(([d,s])=>[secToText(s),accuracy(dayAttempts.get(d)),d+' · '+dayAttempts.get(d).length+' 次答题',s]).sort((a,b)=>a[3]-b[3])
  const due=db.cards.filter(c=>filter(c)&&c.due&&!c.paused)
  const future=by(due,c=>Math.max(0,distance(local(c.due),date)))
  const marks=range(yearsAhead).map(i=>[i?plus(date,i):'今日及逾期',future.get(i)?.length||0])
  const top=`<div class="irow between"><select aria-label="课程" onchange="IP.ac(this.value)">${optionalCourse(ac)}</select><div class="irow">${[7,30,90,0].map(n=>sub(n?n+' 天':'所有时间','IP.period('+n+')',n===period)).join('')}</div></div>
  <div class="iinfo irow between"><b>${secToText(duration(sessions))} 学习</b><span>${attempts.length} 次作答 · ${rate(attempts)} 正确</span><span>${reviews.length} 次复习 · ${pct(retention(memory))} 跨日回忆成功</span></div>`
  frame(title('学习分析','点击图表查看记录量。无记录的日期不画点，— 表示样本不足。')+top+progressPanel(ac)+linkWarning(ac)+'<div class="igrid">'+
   bars('每日学习时长',daily,secToText)+
   bars('每周学习时长',rows(sessions,r=>monday(dates(r)),duration),secToText,0,'周一开始，仅统计选定时段')+
   bars('课程时间分配',rows(sessions,course,duration).map(([k,n])=>[k,n,pct(n/totalStudy)]),secToText)+
   bars('每日答题正确率',rows(attempts,dates),pct,1)+
   bars('记忆保持率',rows(memory,dates,retention),pct,1,'跨日首次复习中 Hard / Good / Easy 的比例，排除新卡','var(--i-green)')+
   metric('时段内练习得分',cells.length&&(attempts.length||reviews.length)?'<div class="iheat">'+cells.join('')+'</div>':'','按每次实际得分和卡片档位平均，猜对按零。灰色表示未练。')+
   bars('章节错误率',rows(attempts,r=>{const q=qi.get(r.q);return q?.section||pts.get(q?.point)?.section||q?.lecture},a=>1-accuracy(a)).sort((a,b)=>b[1]-a[1]),pct,1,'越高越需要复习','#c48b51')+
   bars('题型正确率',rows(attempts,r=>qi.get(r.q)?.type),pct,1)+
   bars('错误原因',rows(attempts.filter(x=>!x.correct||x.reason),r=>r.reason||'未标记',count))+
   bars('Flashcards 复习',rows(reviews,r=>['','Again','Hard','Good','Easy'][r.rating],count))+
   '<div><div class="irow">'+[7,30,90].map(n=>sub(n+' 天','IP.forecast('+n+')',yearsAhead===n)).join('')+'</div>'+
   bars('预计复习量 · '+sum(marks,r=>r[1])+' 张',due.length?marks:[],String,0,'当前卡片下次到期分布，含逾期。不预测重复作答、新增卡片或限额分流。')+'</div>'+
   bars('历年真题正确率',rows(pasts,r=>qi.get(r.q)?.year),pct,1)+
   bars('模拟考试成绩',exams.filter(x=>x.name?.startsWith('Mock exam')).map(x=>[dates(x),x.score/100,x.name]),pct,1)+
   bars('个人录入成绩',exams.filter(x=>!x.name?.startsWith('Mock exam')).map(x=>[dates(x),x.score/100,x.name]),pct,1)+
   bars('时长与答题正确率',pairs.length>1?pairs:[],pct,1,'按当日学习时长升序排列，至少两天有答题。关联不代表因果。')+
   bars('分时段答题正确率',rows(attempts,hour),pct,1,'本地时间')+'</div>')
}
Object.assign(IP,{period(n){period=n;analytics()},ac(id){ac=id;analytics()},forecast(n){yearsAhead=n;analytics()}})
function table(head,rows){
  return `<div class="itable"><table><thead><tr>${head.map(x=>'<th>'+e(x)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}
function chooser(key,label,values,current){
  return `<select aria-label="${e(label)}" onchange="IP.filter('${key}',this.value)"><option value="">${e(label)}</option>${[...new Set(values.filter(Boolean).map(String))].sort().map(v=>`<option value="${e(v)}"${v===current?' selected':''}>${e(v)}</option>`).join('')}</select>`
}
const decks=()=>Array.isArray(db.settings.coverage)?db.settings.coverage.filter(d=>d&&Number.isInteger(d.total)&&d.total>0&&d.total<=2000&&Array.isArray(d.pages)&&d.pages.every(x=>Number.isInteger(x?.page)&&Array.isArray(x.ids))):[]
function coverage(){
  if(!pc)return no('选择单门课程后，可逐页核对 PPT、课程大纲、教材与真题。')
  const pts=indexed(db.points.filter(p=>p.course===pc))
  const highlight=decks().map((d,i)=>{
    if(d.course!==pc)return ''
    const keys=new Map(d.pages.map(x=>[+x.page,x]))
    const missing=range(d.total).map(x=>x+1).filter(k=>!keys.get(k)?.ids.some(id=>pts.has(id)))
    const ids=keys.get(missing[0]||1)?.ids||[]
    const opts=[...pts.values()].map(x=>`<option value="${e(x.id)}"${ids.includes(x.id)?' selected':''}>${e(x.name)}</option>`).join('')
    return `<details class="iblock"><summary>${e(d.name)} · ${d.total-missing.length} / ${d.total} 页已关联</summary>
      <p class="muted">大纲 ${e(d.outline)} · 教材 ${e(d.text)} · 真题 ${e(d.past)}</p>
      <p class="muted">待核对页码 · ${missing.length?missing.join(', '):'全部页码已有知识点，仍需人工核实页内完整性。'}</p>
      <form class="iform" onsubmit="IP.mapPage(event,${i})"><label>页码<input name="page" value="${missing[0]||1}" min="1" max="${d.total}" type="number" required onchange="IP.loadPage(this,${i})"></label>
      <label>本页知识点（可多选）<select multiple name="ids" size="6" required>${opts}</select></label>
      <label>核对笔记<textarea name="note">${e(keys.get(missing[0]||1)?.note||'')}</textarea></label>
      <div><button class="primary">保存本页</button></div></form>
      ${table(['页码','知识点','笔记'],[...d.pages].sort((a,b)=>a.page-b.page).map(x=>[e(x.page),x.ids.map(id=>e(pts.get(id)?.name||'已移除')).join(' · '),e(x.note)]))}
      ${sub('移除核对表','IP.removeDeck('+i+')')}</details>`
  }).join('')
  return highlight+`<details><summary>＋ 建立逐页核对表</summary><p class="muted">手动录入材料范围，每页都要关联知识点。此处记录核对过程，不会自动解析原文件。未取得的资料请明确写“缺失”。</p>
  <form class="iform" onsubmit="IP.newDeck(event)"><label>PPT 名称<input name="name" required></label><label>总页数<input name="total" type="number" required min="1" max="2000"></label>
  <label>大纲范围<input name="outline" required></label><label>教材章节 / 页码<input name="text" required></label><label>核对的 Past Papers<input name="past" required></label>
  <div><button class="primary">建立</button></div></form></details>`
}
function past(){
  if(!findCourse(pc))pc=''
  const pts=indexed(db.points), all=db.questions.filter(q=>pastQ(q)&&(!pc||q.course===pc))
  const valid=all.filter(realPast)
  const section=q=>q.section||pts.get(q.point)?.section||q.lecture||'未分类'
  matched=valid.filter(q=>(!py||String(q.year)===py)&&(!sec||section(q)===sec)&&(!pt||q.type===pt)&&(!query||[q.prompt,q.number,q.topic,pts.get(q.point)?.name,q.source].join(' ').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>b.year-a.year)
  const years=sorted(by(matched,q=>String(q.year))).map(([y])=>y)
  const lastPage=Math.max(0,Math.ceil(matched.length/50)-1)
  paperPage=Math.min(lastPage,paperPage)
  const at=by(db.attempts,r=>r.q), results=qs=>qs.flatMap(q=>at.get(q.id)||[])
  const bypoint=by(matched,q=>pts.has(q.point)?q.point:'')
  const points=db.points.filter(p=>(!pc||p.course===pc)&&(!sec||section(p)===sec))
  const rows=points.map(p=>{
    const a=bypoint.get(p.id)||[], r=results(a), hist=by(a,q=>String(q.year))
    const gap=years.length-1-Math.max(-1,...years.map((y,i)=>hist.has(y)?i:-1))
    return {p,a,r,hist,gap}
  }).sort((a,b)=>b.hist.size-a.hist.size||b.a.length-a.a.length)
  const matrix=table(['知识点','出现年份','题数','个人正确率','提示',...years],rows.map(({p,a,r,hist,gap})=>[
    sub(p.name,`IP.point('${p.id}')`),hist.size+' / '+years.length,String(a.length),rate(r)+' ('+r.length+')',
    !a.length?'无记录':hist.size>=2&&accuracy(r)<.7?'反复考查 · <70%':gap>=2?'近 '+gap+' 个样本年未见':hist.size>=2?'重复考查':'—',
    ...years.map(y=>{const n=hist.get(y)?.length||0;return '<span style="display:block;text-align:center;padding:5px;border-radius:4px;background:rgba(56,158,132,'+(n?Math.min(.78,.15+n*.16):.035)+')">'+(n||'·')+'</span>'})]))
  const types=[...new Set(matched.map(q=>q.type))]
  const examTable=table(['年份','题数','练习权重',...types],years.map(y=>{
    const a=matched.filter(q=>String(q.year)===y)
    return [y,a.length,sum(a,x=>x.marks),...types.map(t=>a.filter(q=>q.type===t).length)]
  }))
  const marks=sum(matched,q=>q.marks), sectionRows=sorted(by(matched,section)).map(([k,a])=>[k,sum(a,q=>q.marks)/marks,sum(a,q=>q.marks)+' 权重 · '+a.length+' 题'])
  const body=`<div class="irow"><select aria-label="课程" onchange="IP.filter('course',this.value)">${optionalCourse(pc)}</select>
    ${chooser('year','年份',valid.map(q=>q.year),py)}${chooser('section','章节',valid.map(section),sec)}${chooser('type','题型',valid.map(q=>q.type),pt)}
    <input type="search" aria-label="搜真题" placeholder="题干、知识点、题号" value="${e(query)}" onchange="IP.filter('query',this.value)">
    ${sub('重置','IP.reset()')}</div>
    <div class="iinfo"><div class="irow between"><b>${matched.length} 题 · ${years.length} 个年份 · 权重 ${marks} · 个人正确率 ${rate(results(matched))}</b>
    <div class="irow">${matched.length?sub('开始练习','IP.train()',true):''}${sub('＋ 录入真题',"edit('questions','',{past:true,course:'"+pc+"'})")}${sub('批量导入',"go('data')")}</div></div>
    <small>只统计学习库中有来源、标为真题的记录。原卷分值以卷面为准。年份缺失或格式不合格 ${all.length-valid.length} 题，未关联知识点 ${bypoint.get('')?.length||0} 题。各比例仅针对筛选样本。</small></div>
    <h3>资料覆盖核对</h3>${coverage()}`
  frame(title('Past Papers','先核对大纲、PPT、教材，再参考真题分布。历史频率不代表下一次考试概率。')+body+(!matched.length?no('暂无符合条件的真题。请录入原题或调整筛选。'):`
    <div class="iblock"><h3>考点覆盖热图</h3>${no('数字为该年题数，点击考点筛选不同问法。重复考查以至少两个样本年为准。')}${matrix}</div>
    ${bars('章节练习权重',sectionRows,pct,1,'未录分值不计入分母')}<div class="iblock"><h3>各年题型数量</h3>${examTable}</div>
    <div class="iblock"><h3>历年考法与 Essay 主题</h3>${sub('只看 Essay',"IP.filter('type','Essay')",pt==='Essay')}
    ${lastPage?'<div class="irow">'+(paperPage?sub('上一页','IP.turn(-1)'):'')+' '+(paperPage+1)+' / '+(lastPage+1)+' '+(paperPage<lastPage?sub('下一页','IP.turn(1)'):'')+'</div>':''}
    ${matched.slice(paperPage*50,paperPage*50+50).map((q,i)=>`<details><summary>${e([q.year,q.course,section(q),q.number,q.type,q.pack13?'等权':q.marks?q.marks+' marks':'',pts.get(q.point)?.name].filter(Boolean).join(' · '))}</summary>
    <p>${e(q.prompt)}</p><p class="muted">${e(q.source||'来源未填写')} · ${rate(at.get(q.id)||[])}</p>
    ${sub('练习','IP.one('+(i+paperPage*50)+')')}${sub('编辑',`edit('questions','${q.id}')`)}</details>`).join('')}</div>`))
}
Object.assign(IP,{
  turn(n){paperPage=Math.max(0,paperPage+n);past()},
  filter(k,v){paperPage=0;
    if(k==='course'){pc=v;py=sec=pt=query=''}
    if(k==='year')py=v
    if(k==='section')sec=v
    if(k==='type')pt=v
    if(k==='query')query=v
    past()
  },
  reset(){paperPage=0;pc=py=sec=pt=query='';past()},
  point(id){paperPage=0;const p=db.points.find(r=>r.id===id);if(p){pc=p.course;query=p.name;past()}},
  train(){startQuiz(matched.map(q=>q.id))},one(i){startQuiz([matched[i].id])},
  newDeck(ev){ev.preventDefault();const x=Object.fromEntries(new FormData(ev.target));db.settings.coverage=[...decks(),{...x,total:+x.total,course:pc,pages:[]}];save();past()},
  removeDeck(i){if(confirm('移除此核对表及页码记录？知识点保留。')){db.settings.coverage=decks().filter((d,j)=>j!==i);save();past()}},
  loadPage(el,i){const x=decks()[i].pages.find(p=>p.page===+el.value)
    for(const o of el.form.elements.ids.options)o.selected=!!x?.ids.includes(o.value)
    el.form.elements.note.value=x?.note||''},
  mapPage(ev,i){ev.preventDefault();const x=new FormData(ev.target),page=+x.get('page'), d=decks()[i]
    d.pages=[...d.pages.filter(p=>p.page!==page),{page,ids:x.getAll('ids'),note:x.get('note')}];save();past();toast('第 '+page+' 页已保存')}
})
Object.assign(window,{IP,planner,analytics,past,todayPlan,runTask})
})()
