
'use strict'
let db,route='home',conn,revision=0,writeQueue=Promise.resolve(),savedOK=false,noticeTimer
const el=id=>document.getElementById(id),uid=()=>crypto.randomUUID?.()||'s'+Date.now()+Math.random().toString(36).slice(2),
esc=v=>String(v??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x])),
day=(at=Date.now())=>{const d=new Date(at);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)},
by=(k,id)=>db[k].find(i=>i.id===id),courseOptions=(id='')=>db.courses.map(c=>`<option value="${c.id}" ${id===c.id?'selected':''}>${esc(c.id+' · '+c.name)}</option>`).join(''),
opts=(arr,v)=>arr.map(x=>`<option ${x==v?'selected':''} value="${esc(x)}">${esc(x)}</option>`).join(''),
pct=n=>n==null?'—':Math.round(n)+'%', dateText=t=>t?new Date(t).toLocaleString('zh-CN'):'—'
window.addEventListener('beforeunload',e=>{if(writes||window.quizTimed||document.getElementById('sk-state')?.textContent.includes('未保存')){e.preventDefault();e.returnValue=''}})
function show(s){el('view').innerHTML=s}
function toast(s){clearTimeout(noticeTimer);el('notice').textContent=s;noticeTimer=setTimeout(()=>el('notice').textContent='',3700)}
function popup(title,body){let m=el('modal');m.innerHTML=`<div class="between"><h2>${esc(title)}</h2><button aria-label="关闭" onclick="closePop()">✕</button></div><hr>${body}`;if(!m.open)m.showModal();m.scrollTop=0}
function closePop(){el('modal').close()}
function download(filename,data,mime='text/plain;charset=utf-8'){let a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:mime}));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
const buckets='courses points questions cards attempts reviews tasks sessions exams essays papers drawings trash'.split(' ')
function fresh(){return {schema:2,...Object.fromEntries(buckets.map(k=>[k,[]])),settings:{retention:.9,newLimit:20,reviewLimit:100,hours:17},}}
function migrate(data){if(!data||![1,2].includes(data.schema))throw Error('不支持的数据库版本');if(data.schema===1){const empty=Object.fromEntries(buckets.map(k=>[k,[]]));data={...empty,...data,schema:2};data.settings={...fresh().settings,...data.settings}}return data}
function warn(t){el('warning').textContent=t}
let pendingSave=false,writes=0
function save(){
 cacheKey=null
 if(pendingSave)return writeQueue
 pendingSave=true;writes++
 writeQueue=writeQueue.then(()=>new Promise((resolve,reject)=>{
  pendingSave=false;if(!conn)return reject(Error('仅内存模式'))
  let t=conn.transaction('app','readwrite'),s=t.objectStore('app'),r=s.get('revision'),changed=false
  r.onsuccess=()=>{if((r.result||0)!==revision){changed=true;t.abort();return} try{s.put(db,'state')}catch{t.abort();return} s.put(revision+1,'revision')}
  t.oncomplete=()=>{revision++;savedOK=true;warn('');resolve(true);try{PeerStudy.sync()}catch{warn('本机已保存，设备间同步中断')}}
  t.onabort=()=>reject(Error(changed?'其他窗口已修改数据，请备份后刷新':'存储空间不足或浏览器限制'))
 })).catch(e=>{savedOK=false;warn('未写入本地数据库 · '+e.message+'。请立即导出 JSON 备份。');return false}).finally(()=>{writes--})
 return writeQueue
}
async function boot(){
 try{
 conn=await new Promise((ok,no)=>{let r=indexedDB.open(window.testDB||'SynapseStudyWeb'+(location.protocol==='file:'?'Local':location.pathname.replace(/index[.]html$/,'')),2);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('app'))r.result.createObjectStore('app')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
 const read=k=>new Promise((ok,no)=>{let r=store.get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
 const store=conn.transaction('app').objectStore('app')
 const [data,rev]=await Promise.all([read('state'),read('revision')]);revision=rev||0
 db=data?migrate(data):fresh();savedOK=true;if(!data||data.schema!==2)await save()
 }catch(e){conn=null;db=fresh();warn('本地数据库不可用，当前为临时模式，关闭前请导出 JSON。'+e.message)}
 document.documentElement.classList.toggle('dark',!!db.settings.dark)
 go('home')
}
const nav={
 home:['今日概览','M3 10L12 3L21 10V21H15V14H9V21H3Z'],planner:['学习计划','M4 5H20V21H4ZM4 10H20M8 3V7M16 3V7M8 15H11'],analytics:['学习分析','M4 20V12M12 20V4M20 20V9'],
 practice:['题库练习','M6 4H18V21H6ZM9 4V2H15V4M9 12L11 14L15 10'],flashcards:['间隔复习','M3 8H19V21H3ZM6 4H22V17'],mistakes:['错题本','M5 3H19V21L12 16L5 21ZM10 7L14 11M14 7L10 11'],past:['历年真题','M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H13'],essays:['Essay 写作','M4 16L16 4L20 8L8 20H4ZM13 7L17 11M13 20H21'],drawings:['绘图训练','M3 21L6 13L16 3L21 8L11 18ZM6 13L11 18M12 12L5 19'],
 courses:['课程空间','M3 6L12 3L21 6V20L12 17L3 20ZM12 3V17'],points:['知识库','M3 7L12 3L21 7L12 11ZM3 12L12 16L21 12M3 17L12 21L21 17'],questions:['题目管理','M4 5H20M4 12H20M4 19H20'],cards:['卡片管理','M3 4H10V10H3ZM14 4H21V10H14ZM3 14H10V20H3ZM14 14H21V20H14Z'],papers:['论文与英语','M5 3H19V21H5ZM8 7H16M8 11H16M8 15H13'],ai:['AI 学伴','M10 3L13 10L20 13L13 16L10 23L7 16L1 13L7 10ZM19 2V8M16 5H22'],data:['数据与设置','M3 5Q12 0 21 5V19Q12 24 3 19ZM3 5Q12 11 21 5M3 12Q12 18 21 12']}
const logo=`<svg class="logo" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#315fd2"/><path d="M29 10H16C7 10 7 20 16 20H24C33 20 33 30 24 30H11" stroke="white" fill="none" stroke-width="3"/><circle cx="29" cy="10" r="4" fill="#89ecd1"/><circle cx="11" cy="30" r="4" fill="#89ecd1"/></svg>`
function menu(open){document.body.classList.toggle('open',open)}
function theme(){db.settings.dark=document.documentElement.classList.toggle('dark');save()}
function go(k){
 if(route==='drawings'&&window.SK?.confirmReset&&!SK.confirmReset())return
 if(window.quizTimed&&!confirm('离开会结束模拟考试。尚未判分的答案不会保存，确定退出？'))return
 if(window.ES?.leave)ES.leave()
 if(typeof stopReview==='function')stopReview()
 menu(false);closePop();route=k
 el('rail').innerHTML=`<div class="brand">${logo}Synapse <span class="pill">1.4</span></div>`+Object.entries(nav).map(([id,[label,path]])=>({practice:'<small>学习与训练</small>',courses:'<small>资料与工具</small>'}[id]||'')+`<button class="${k===id?'active':''}" onclick="go('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${label}</button>`).join('')+'<div class="profile">Synapse　·　Web<br>本机学习空间</div>'
 el('crumb').textContent=nav[k][0]
 redraw();window.scrollTo(0,0)
}
function redraw(){const f={home,data:dataPage,ai:assistantPage,essays:essayPage,drawings:drawPage}[route]||(['practice','mistakes','flashcards','planner','past','analytics'].includes(route)?window[route]:catalog);f()}
let masteryCache,cacheKey
function home(){
 IP.stamp()
 if(!db.courses.length&&!db.tasks.length)return welcomeStudy()

 const now=Date.now(),today=day(),d=new Date(),start=new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7),events=[...db.attempts,...db.reviews,...db.sessions]
 const times={},days=new Set()
 let week=0
 for(let e of events){let date=day(e.at);days.add(date);times[date]=(times[date]||0)+e.seconds;if(e.at>=+start&&e.at<=now)week+=e.seconds}
 let streak=0,cur=new Date();if(!days.has(today))cur.setDate(cur.getDate()-1);while(days.has(day(cur))){streak++;cur.setDate(cur.getDate()-1)}
 const snapshot=IP.snapshot(),plan=snapshot.plan,ex=db.courses.filter(c=>c.exam>=today).sort((a,b)=>a.exam.localeCompare(b.exam))[0],ratio=week/(db.settings.hours*3600)*100
 const ps=db.points.map(p=>({...p,m:mastery(p.id)})),weak=ps.filter(p=>p.m!=null).sort((a,b)=>a.m-b.m),risk=[...db.cards,...db.questions].filter(x=>x.srs&&!x.paused&&x.due<=now+86400000).sort((a,b)=>a.due-b.due)
 const mins=s=>s>0&&s<60?Math.round(s)+' 秒':Math.round((s||0)/60)+' 分钟'
 const due=db.cards.filter(c=>!c.paused&&c.due&&c.due<=now).length
 const topTask=plan.find(t=>t.deadline&&t.deadline<=today)||plan.find(t=>t.retry)||plan.find(t=>t.time>=d.toTimeString().slice(0,5))||plan[0]
 homeTasks=plan
 const startTitle=topTask?.title||(snapshot.waiting.length?'今天还有任务未排入时间表':snapshot.left<5?'今天的学习时间已用完':db.questions.length||db.cards.length?'当前没有到期练习':'安排今天的学习')

 const tint=c=>['#5276cf','#259b85','#986dcc','#cb8251'][Math.max(0,db.courses.findIndex(x=>x.id===c))%4]
 const task=topTask,course=by('courses',task?.course)
 const dna=Array.from({length:44},(_,i)=>{
 const t=i*.216-1,x=i*9+5,y=124+24*Math.sin(t*.68),h=65*Math.sin(t),s=Math.cos(t)
 return `<line x1="${x}" y1="${y-h}" x2="${x}" y2="${y+h}" stroke="currentColor" stroke-width="1.5" opacity=".24"/>`+[1,-1].map(m=>`<circle cx="${x}" cy="${y+m*h}" r="${4.3+m*s*1.6}" fill="${m===1?'#459f9b':'#536fc7'}" opacity="${.72+m*s*.25}"/>`).join('')
 }).join('')
 const icon=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${nav[k][1]}"/></svg>`
 show(`<div class="between welcome"><div><p class="eyebrow">${d.toLocaleDateString('en-IE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p><h1>${d.getHours()<12?'早上':d.getHours()<18?'下午':'晚上'}好</h1></div><button onclick="go('courses')">${icon('planner')}　${ex?esc(ex.id)+' · 距考试 '+Math.round((Date.parse(ex.exam)-Date.parse(today))/86400000)+' 天':'设置考试日期'}</button></div>
 <div class="hero focus"><div><span class="focusLabel">今日优先　/　${esc(task?.course||'自主学习')}</span><h2>${esc(startTitle)}</h2><p>${esc([course?.name,task?.minutes?'预计 '+task.minutes+' 分钟':'可以添加自定任务，或稍后回来查看到期练习。',task?.deadline?'截止 '+task.deadline:task?.reason].filter(Boolean).join('　·　'))}</p><button class="primary" onclick="startToday(${Math.max(0,plan.indexOf(topTask))})">${task?'开始学习':'查看计划'}　 →</button></div><svg aria-hidden="true" class="helix" viewBox="0 0 400 250">${dna}</svg></div>
 <div class="metrics stats">${[['planner','今日学习',mins(times[today])],['analytics','本周目标 · '+pct(ratio),(week/3600).toFixed(1)+' / '+db.settings.hours+' h'],['flashcards','到期卡片 · 新增题目',due+' · '+db.questions.filter(q=>q.created&&day(q.created)===today).length],['analytics','连续学习',streak+' 天']].map(([k,l,v],i)=>`<button onclick="go('${k}')"><span style="color:${['#5177d7','#1b977c','#9063c8','#bc783b'][i]}">${icon(k)}</span><div><small>${l}</small><b>${v}</b></div></button>`).join('')}</div>
 <div class="stack">${IP.summary(snapshot)}${db.courses.length?semesterPanel():'<button onclick="edit(\'courses\')">＋ 创建课程</button>'}<div class="split"><section class="panel agenda"><div class="between"><h2>今日计划 <small>　${plan.length} 项</small></h2><button class="link" onclick="go('planner')">全部日程 →</button></div>${plan.slice(0,5).map((t,i)=>`<div class="item between"><time>${esc(t.time)}</time><div style="flex:1;border-left:3px solid ${tint(t.course)};padding-left:14px"><b>${esc(t.title)}</b><br><small>${esc(t.course)}　·　${t.minutes} 分钟</small></div><button aria-label="开始 ${esc(t.title)}" onclick="startToday(${i})">▷</button></div>`).join('')||'今天暂无待办'}</section>
 <div class="stack insightsCol"><section class="panel shortcuts"><h2>快速开始</h2>${[['practice','题库练习'],['ai','AI 学伴'],['mistakes','错题复盘'],['drawings','绘图训练']].map(([k,t])=>`<button onclick="go('${k}')">${icon(k)} ${t}</button>`).join('')}</section>
 
<section class="panel"><h2>学习足迹</h2><p class="muted">近 30 天　·　${Array.from({length:30},(_,i)=>days.has(day(now-i*86400000))).filter(Boolean).length} 天有学习</p><div class="heat">${Array.from({length:30},(_,i)=>{let a=new Date();a.setDate(a.getDate()+i-29);let dt=day(a),s=times[dt];return `<div title="${dt} · ${mins(s)}" style="background:${days.has(dt)?'color-mix(in srgb,var(--green) '+Math.min(100,25+(s||0)/45)+'%,var(--surface))':'var(--bg)'};color:${s>1800?'white':'var(--muted)'}">${a.getDate()}</div>`}).join('')}</div><hr><div class="between">近期成绩 <button class="link" onclick="edit('exams')">＋ 记录</button></div>${db.exams.slice().sort((a,b)=>a.at-b.at).slice(-4).map(x=>`<button class="link" onclick="edit('exams','${x.id}')">${esc(x.name||x.course)} ${pct(x.score)}</button>`).join(' → ')||'<small>暂无成绩记录</small>'}</section></div></div>
 ${linkWarning()}<section class="panel"><div class="between"><h2>课程进度 <small>按已录入知识点统计，含示范内容</small></h2><button class="link" onclick="go('courses')">管理课程 →</button></div><div class="grid">${db.courses.map(c=>{let a=ps.filter(p=>p.course===c.id),b=a.filter(p=>p.m!=null);return `<div class="item"><button class="link" onclick="browse('points','${c.id}')">${esc(c.id)}</button><br><b>${esc(c.name)}</b><div class="track"><i style="width:${b.length/(a.length||1)*100}%"></i></div><div class="between muted"><span>已练 ${b.length} / ${a.length}</span><span>已练掌握估计 ${pct(b.length?b.reduce((s,p)=>s+p.m,0)/b.length:null)}</span></div></div>`}).join('')}</div></section>
 <div class="grid"><section class="panel"><h2>即将到期 · 24 h 内及逾期</h2>${risk.slice(0,4).map(x=>`<div class="item"><small>${dateText(x.due)}</small><br>${esc((by('points',x.point)?.name||x.front||x.prompt).slice(0,90))}</div>`).join('')||'暂无排期'}</section><section class="panel"><h2>薄弱知识点</h2>${weak.slice(0,4).map(p=>`<div class="item between"><button class="link" onclick="edit('points','${p.id}')">${esc(p.name)}</button>${pct(p.m)}</div>`).join('')||'完成关联题或卡片后显示'}</section></div>
 ${db.questions.some(q=>q.demo)?'<small>含自编示范内容 · 作答会计入统计。可在「数据与设置」清除。</small>':''}
 ${now-(db.settings.backup||0)>7*86400000?'<div class="between panel">本地数据不会自动同步，请每周备份。<button onclick="backup()">导出 JSON</button></div>':''}</div>`)
}
let homeTasks=[]
function startToday(i=0){
 const t=homeTasks[i]
 if(!t)return IP.openToday()
 const current=todayPlan().find(x=>x.id===t.id)
 if(!current){home();return toast('计划已更新，请重新选择任务')}
 IP.start(current)
}
let ticker
function studyTimer(course,minutes,title){
 if(ticker)return toast('请先结束当前计时')
 let t=Date.now(),spent=0,running=true,box=el('clock')
 box.hidden=false
 box.innerHTML=`<span>${esc(title)} · </span><span id="elapsed"></span> <button id="pause">暂停</button> <button id="end">结束并记录</button>`
 const update=()=>{if(running)spent+=Date.now()-t;t=Date.now();el('elapsed').textContent=Math.floor(spent/60000)+':'+String(Math.floor(spent/1000)%60).padStart(2,'0')+' / '+minutes+' min'}
 update();ticker=setInterval(update,500)
 el('pause').onclick=e=>{update();running=!running;e.target.textContent=running?'暂停':'继续'}
 el('end').onclick=()=>{update();clearInterval(ticker);ticker=null;box.hidden=true;if(spent>=1000){db.sessions.push({id:uid(),course,at:Date.now(),seconds:Math.round(spent/1000),title});save();toast('已记录学习时间');if(['home','analytics','planner'].includes(route))redraw()}}
}

