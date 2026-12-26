// Practice evidence. Missing evidence is reported separately from poor performance.
function evidenceScore(a){
 if(a.q)return a.reason==='猜对但没有真正掌握'||a.rating===1&&a.correct?0:Math.min(1,Math.max(0,(a.score??(a.correct?100:0))/100))
 return [0,0,.55,.85,1][a.rating]||0
}
const meanOf=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null
function progressIndex(){
 const key=[revision,db.attempts.length,db.reviews.length,db.cards.length,db.questions.length,day()].join('/')
 if(key===cacheKey&&masteryCache)return masteryCache
 const groups=new Map(),latest=new Map(),days=new Map()
 for(const a of [...db.attempts,...db.reviews]){
  const id=a.q?'q'+a.q:'c'+a.card
  let m=latest.get(id)||new Map(),d=day(a.at)
  if(!m.has(d)||a.at>m.get(d).at)m.set(d,a)
  latest.set(id,m)
 }
 for(let x of [...db.questions,...db.cards]){
  if(!x.point||x.paused)continue
  let g=groups.get(x.point)||{count:0,scores:[],days:new Set(),card:[],mechanism:[],apply:[],past:[]}
  groups.set(x.point,g);g.count++
  const hist=latest.get((x.prompt?'q':'c')+x.id)
  if(!hist)continue
  let a=[...hist.values()].sort((a,b)=>b.at-a.at).slice(0,3)
  a.forEach(e=>g.days.add(day(e.at)))
  let score=meanOf(a.map(evidenceScore))*(recall(x)??1)
  g.scores.push(score)
  if(x.front)g.card.push(score)
  if(x.past&&!x.demo)g.past.push(score)
  if(['Short Answer','Essay','Compare and Contrast','Mechanism Explanation'].includes(x.type))g.mechanism.push(score)
  if(['Data Interpretation','Diagram Labelling','Experimental Design','Calculation','Case-based'].includes(x.type))g.apply.push(score)
 }
 for(let g of groups.values()){
  let raw=meanOf(g.scores)
  g.estimate=raw==null?null:100*raw*Math.min(1,.4+.2*(g.days.size-1)+.2*Math.min(1,g.scores.length-1))
 }
 cacheKey=key;return masteryCache=groups
}
function mastery(id){return progressIndex().get(id)?.estimate??null}
function progressPanel(course=''){
 let stats=progressIndex(),pts=db.points.filter(p=>!course||p.course===course)
 let groups=pts.map(p=>stats.get(p.id)).filter(g=>g?.scores.length)
 const cells=[['知识点已练',pts.length?groups.length/pts.length:null,groups.length+' / '+pts.length],...['card','mechanism','apply','past'].map((k,i)=>{
  let scores=groups.flatMap(g=>g[k])
  return [['卡片回忆','解释与写作','迁移与读图','真题表现'][i],meanOf(scores),scores.length+' 项']
 })]
 return '<section class="panel stack"><div class="between"><h2>复习依据</h2><small>全部历史 · 仅统计已关联题卡</small></div><div class="evidence">'+cells.map(([name,v,n])=>'<div><small>'+name+'</small><b>'+(v==null?'—':pct(v*100))+'</b><div class="track"><i style="width:'+Math.round((v||0)*100)+'%"></i></div><small>'+n+'</small></div>').join('')+'</div><details><summary>为什么首次答对最多显示 40%？</summary>各项按每道题最近三个有记录日期的最后一次得分，乘以当前预测记忆率后平均。猜对按 0，卡片四档按 0、55、85、100。真题也可计入对应题型。知识点估计另按证据量折减，初次系数 0.4，多一个练习日加 0.2，练过第二项再加 0.2，最高 1。未练显示横线。示范题也计入。仅作复习排序，无法预测考试分数。</details></section>'
}
function balancedNew(list,n,done){
 let pools=new Map(),courses=new Map(db.courses.map(c=>[c.id,0])),owners=new Map(db.cards.map(c=>[c.id,c.course]))
 for(let r of done)if(r.first){let id=owners.get(r.card);courses.set(id,(courses.get(id)||0)+1)}
 for(let x of list){if(!pools.has(x.course))pools.set(x.course,[]);pools.get(x.course).push(x)}
 let out=[]
 while(out.length<n&&pools.size){
   let id=[...pools.keys()].sort((a,b)=>(courses.get(a)||0)-(courses.get(b)||0))[0]
   out.push(pools.get(id).shift());courses.set(id,(courses.get(id)||0)+1)
   if(!pools.get(id).length)pools.delete(id)
 }
 return out
}
function planPrefs(){
 let s=db.settings
 popup('我的学习节奏',`<form id="rhythm" class="stack"><div class="grid"><label class="field">卡片时段<input type="time" required name="cardAt" value="${esc(s.cardAt||'13:30')}"></label><label class="field">主动回忆时段<input type="time" required name="recallAt" value="${esc(s.recallAt||'19:00')}"></label></div><label class="field">近期优先课程<select name="focusCourse"><option value="">按考试和薄弱点安排</option>${courseOptions(s.focusCourse)}</select></label><label class="field">今天的学习量<select name="energy">${[.5,.75,1,1.25].map(n=>'<option value="'+n+'" '+(n===(s.energyDay===day()?s.energy:1)?'selected':'')+'>'+n*100+'%</option>').join('')}</select></label><label class="field">每周固定占用时间 · 每行填写星期、开始和结束时间<textarea name="busy" placeholder="1 09:00 12:00&#10;3 14:00 17:00">${esc(s.busy||'')}</textarea></label><small>周一为 1，周日为 7。自动排程避开课程，手动任务按所选时间锁定。当天学习量次日重置。</small><p class="danger" id="rhythmErr"></p><button class="primary">更新计划</button></form>`)
 el('rhythm').onsubmit=async e=>{
  e.preventDefault();let x=Object.fromEntries(new FormData(e.target));x.energy=+x.energy;x.energyDay=day()
  if(x.busy.split('\n').some(s=>s.trim()&&!validBlock(s)))return el('rhythmErr').textContent='时间格式有误，请按示例填写，结束时间要晚于开始。'
  Object.assign(db.settings,x);closePop();redraw();await save()
 }
}
function validBlock(s){let p=s.trim().split(/\s+/);return p.length===3&&/^[1-7]$/.test(p[0])&&p.slice(1).every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))&&p[1]<p[2]}
function classTimes(d){
 return String(db.settings.busy||'').split('\n').filter(validBlock).map(s=>s.trim().split(/\s+/)).filter(p=>+p[0]===(new Date(d+'T12:00:00').getDay()||7)).map(p=>p.slice(1).map(t=>+t.slice(0,2)*60 + +t.slice(3)))
}
