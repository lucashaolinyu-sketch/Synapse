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
