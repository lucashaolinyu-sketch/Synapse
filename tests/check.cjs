const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict')
const nodes={}
const noop=()=>{},ctx=new Proxy({},{get:()=>noop})
function element(){return {value:'',checked:false,style:{},remove(){},showModal(){this.open=true},close(){this.open=false},insertAdjacentHTML(){},getContext(){return ctx}}}
const c={console,assert,crypto:globalThis.crypto,structuredClone,addEventListener:noop,scrollTo:noop,location:{origin:'null'},document:{addEventListener:noop,createElement:element,body:{classList:{toggle:noop}},getElementById(id){return nodes[id]??=element()},querySelectorAll(){return []}},setTimeout:noop,clearTimeout:noop,clearInterval:noop,setInterval:noop,confirm(){return true}}
c.window=c
vm.createContext(c)
const run=s=>vm.runInContext(s,c,{timeout:5000})
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const html=fs.readFileSync(path.join(root,'docs/index.html'),'utf8')
for(const x of ['semester','core','catalog','transfer','assistant','review','insights','drawing','essay','progress','bridge','materials','pair']){
 const source=fs.readFileSync(path.join(root,'src',x+'.js'),'utf8')
 assert.ok(html.includes(source.replaceAll('</script','<\\/script')),x+' needs a rebuild')
 run(source)
}
run(`
db=fresh();save=()=>{cacheKey=null;return true}
assert.equal(db.questions.length+db.cards.length+db.courses.length,0)
go('home');assert.ok(el('view').innerHTML.includes('导入已有备份'))
db.courses.push({name:'Study',id:'BIO101',credits:5,weight:100,exam:'',created:0})
el('aic').value='BIO101';el('provider').value='Claude';el('aid').value='0'
go('home');assert.ok(el('view').innerHTML.includes('课后更新'))
el('termCourse').value='BIO101';el('termLecture').value='W01 L01'
for(let kind of ['points','questions','cards']){
 openLecture(kind)
 assert.equal(prompts[el('aid').value][2],kind)
 assert.equal(el('lectureLabel').value,'W01 L01')
 assert.ok(el('prompttext').value.includes('W01 L01'))
 const item=kind==='points'?{name:'Diffusion',definition:'Passive transport'}:kind==='questions'?{prompt:'Explain diffusion.',answer:'Net movement down a concentration gradient.',marks:2,topic:'Diffusion',past:true}:{front:'Define diffusion.',back:'Net movement down a gradient.',topic:'Diffusion'}
 el('modelOut').value=JSON.stringify([item]);importAI()
 assert.equal(pending.k,kind);assert.equal(pending.items.length,1)
 const row=pending.items[0];assert.equal(row.lecture,'W01 L01')
 if(kind!=='points')assert.equal(row.point,db.points[0].id)
 if(kind==='questions')assert.equal(row.past,false)
 db[kind].push(row);importAI();assert.equal(pending.items.length,0)
 go('home')
}
validateBackup(JSON.parse(JSON.stringify(db)))
for(const k of Object.keys(nav)){go(k);assert.ok(el('view').innerHTML.length>25,k)}
console.log('PASS empty library, lecture labels, import preview, associations, deduplication and page templates')
`)
if(process.argv[2]){
 c.old=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
 run(`
 db=validateBackup(old)
 assert.equal(mergeState(db,db).v.questions.length,db.questions.length)
 for(const k of Object.keys(nav)){go(k);assert.ok(el('view').innerHTML.length>25,k)}
 console.log('PASS local backup',db.courses.length,db.questions.length,db.cards.length)
 `)
}

// Dates span a daylight-saving transition in Europe/Dublin. No real data or external requests.
c.FormData=class {constructor(entries){return Object.entries(entries)}}
c.document.querySelector=()=>null
run(`
{
 const realNow=Date.now
 let now=Date.parse('2027-03-28T12:00:00')
 Date.now=()=>now
 const date=day(), prior='2027-03-27', tomorrow='2027-03-29'
 db=fresh();cacheKey=null
 db.settings.hours=7
 db.courses.push({name:'Study',id:'BIO101',credits:5,weight:100,exam:'',created:0})
 const task={kind:'manual',course:'BIO101',date:prior,time:'17:00',minutes:40,done:false,id:'task1',title:'Reading'}
 db.tasks.push(task)
 validateBackup(JSON.parse(JSON.stringify(db)))
 assert.equal(IP.snapshot().moved,1)
 assert.equal(IP.snapshot().plan[0].date,date)
 assert.equal(task.date,prior)
 IP.newToday()
 assert.ok(el('view').innerHTML.includes('name="deadline"'))
 IP.submit({preventDefault(){},target:{course:'BIO101',date,time:'18:00',minutes:'35',title:'Report <test>',deadline:date}})
 assert.equal(db.tasks.length,2)
 const copy=JSON.stringify(db)
 let s=IP.snapshot()
 assert.equal(s.deadlines.length,1)
 assert.equal(s.plan[0].deadline,date)
 assert.equal(s.waiting[0].id,'task1')
 assert.ok(IP.summary(s).includes('今天截止'))
 assert.ok(IP.summary(s).includes('&lt;test&gt;'))
 assert.equal(JSON.stringify(db),copy)
 assert.equal(validateBackup(JSON.parse(copy)).tasks[1].deadline,date)
 let invalid=JSON.parse(copy);invalid.tasks[1].deadline='2027-02-29'
 assert.throws(()=>validateBackup(invalid),/截止日期/)
 assert.ok(IP.validDate('2028-02-29'))
 IP.toggle(0);assert.equal(IP.snapshot().deadlines.length,0)
 IP.toggle(0);assert.equal(IP.snapshot().deadlines.length,1)
 IP.later(0);assert.equal(db.tasks[1].deadline,date)
 assert.equal(db.tasks[1].date,tomorrow)
 assert.equal(IP.snapshot().plan[0].id,'task1')
 now=Date.parse('2027-03-29T12:00:00')
 assert.ok(IP.summary(IP.snapshot()).includes('已逾期 1 天'))
 db.sessions.push({seconds:3600,at:now,id:'study'})
 assert.equal(todayPlan().length,0)
 assert.equal(IP.snapshot().waiting.length,2)
 assert.equal(IP.snapshot().deadlines.length,1)
 db.tasks=[];db.sessions=[]
 db.questions=['q1','q2','q3'].map(id=>({id,course:'BIO101',prompt:'Q',answer:'A'}))
 db.questions[0].due=now+600000;db.questions[2].due=now+86400000
 db.attempts=[{id:'a',q:'q1',at:now,seconds:20,correct:false},{id:'b',q:'q3',at:now,seconds:10,correct:true}]
 db.settings.busy='1 19:00 20:00'
 assert.deepEqual(todayPlan().flatMap(t=>t.ids),['q2'])
 assert.equal(todayPlan()[0].time,'20:00')
 now+=600001
 assert.equal(IP.snapshot().retry,1)
 assert.deepEqual(todayPlan().flatMap(t=>t.ids),['q1','q2'])
 IP.set(date);IP.set(tomorrow)
 IP.later(0)
 assert.deepEqual(todayPlan().flatMap(t=>t.ids),['q2'])
 db.tasks=[]
 db.questions[0].due=now+86400000
 db.attempts.push({id:'c',at:now,q:'q1',seconds:10,correct:true})
 assert.equal(IP.snapshot().retry,0)
 db.cards.push({id:'card',course:'BIO101',front:'Test',back:'Answer',due:now+1000})
 assert.ok(!todayPlan().some(t=>t.kind==='cards'))
 now+=1001
 assert.ok(todayPlan().some(t=>t.kind==='cards'))
 db.cards[0].paused=true
 assert.ok(!todayPlan().some(t=>t.kind==='cards'))
 Date.now=realNow
 console.log('PASS v1.4 deadlines, capacity, completion, backup, deferral, review gates, class blocks and duplicate prevention')
}
`)
