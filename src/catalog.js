
const qTypes='MCQ|Multiple Select|True or False|Short Answer|Essay|Fill in the Blanks|Matching|Diagram Labelling|Data Interpretation|Case-based|Mechanism Explanation|Compare and Contrast|Experimental Design|Calculation'.split('|')
const cTypes='Term → 中文|中文 → Term|Definition|Q&A|Cloze|Image|Mechanism|Compare|Sentence|Essay'.split('|')
const common='course section lecture topic ',sources=' tags source book page slide image star'
const fields={courses:'name year term major credits weight exam sections source',points:common+'name zh definition explanation mechanism prior links confusing tip personal importance pastRef notes'+sources,questions:common+'point type prompt zh options answer explanation model distractors rubric keywords difficulty marks past year number'+sources,cards:common+'point type front back mask paused'+sources,papers:'title doi authors journal year research hypothesis methods results limitations critical reflection words phrases expressions further substack tags notes star',exams:'course name score date'}
const labels={name:'英文名称',zh:'中文名称 / 翻译',year:'年份 / 学年',term:'学期',major:'专业',credits:'ECTS',weight:'考试权重 %',exam:'考试日期',sections:'章节 · 每行一项',course:'课程',section:'Section',lecture:'Lecture',topic:'Topic',point:'关联知识点',definition:'English definition',explanation:'中文解析',mechanism:'核心机制',prior:'前置知识',links:'双向关联 · 可多选',confusing:'易混概念',tip:'记忆技巧',personal:'个人理解',importance:'重要程度 1–5',pastRef:'对应真题',notes:'关联笔记',tags:'标签',source:'原始来源',book:'教材',page:'教材页码',slide:'PPT 页码',image:'图片 · PNG / JPEG / WebP',star:'收藏',type:'类型',prompt:'Question · 英文题干',options:'选项 · 每行一项，配对题填左列',answer:'标准答案 · 多选、按左列顺序的配对答案、填空可接受同义词均用 | 分隔',model:'英文参考表达',distractors:'干扰项解析',rubric:'评分标准',keywords:'关键词',difficulty:'难度 1–5',marks:'分值',past:'已核实的历年真题',number:'题号',front:'正面 · Cloze 用 {{c1::词语}}',back:'背面',mask:'遮挡 x,y,宽,高（百分比）',paused:'暂停复习',title:'论文标题',doi:'DOI',authors:'Authors',journal:'Journal',research:'Research question',hypothesis:'Hypothesis',methods:'Methods',results:'Results',limitations:'Limitations',critical:'Critical thinking',reflection:'Personal reflection',words:'词汇 · 每行 English | 中文',phrases:'学术句型',expressions:'值得模仿的表达',further:'进一步研究',substack:'Substack 选题',score:'得分 %',date:'考试日期'}
const titles={courses:'课程',questions:'题目',cards:'卡片',points:'知识点',papers:'论文',exams:'考试成绩'}
const mainKey={courses:'name',points:'name',questions:'prompt',cards:'front',papers:'title',exams:'name'}
const bools=['star','past','paused'],limits={weight:[0,100],credits:[0,200],marks:[.01,10000],difficulty:[1,5],importance:[1,5],score:[0,100]}
const validID=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s)
function verify(k,x,state=db){
 if(!validID(x.id))throw Error('编号仅限字母、数字、下划线和短横线')
 if(!String(x[mainKey[k]]||'').trim())throw Error('缺少 '+labels[mainKey[k]])
 if(fields[k].includes('course')&&!state.courses.some(c=>c.id===x.course))throw Error('未找到课程 '+x.course)
 if(x.point&&!state.points.some(p=>p.id===x.point&&p.course===x.course))throw Error('知识点编号或课程不符')
 if(x.image&&!/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(x.image))throw Error('图片格式不支持')
 for(let [f,[a,b]] of Object.entries(limits))if(x[f]!=null&&(!Number.isFinite(x[f])||x[f]<a||x[f]>b))throw Error(labels[f]+' 超出范围')
 if(k==='questions'){
 if(!qTypes.includes(x.type)||!x.answer?.trim()||!Array.isArray(x.options))throw Error('检查题型、答案和选项')
 if(x.type==='True or False')x.options=['True','False']
 if(['MCQ','Multiple Select','True or False'].includes(x.type)&&(new Set(x.options).size!==x.options.length||x.options.length<2||!(x.type==='Multiple Select'?x.answer.split('|').map(v=>v.trim()):[x.answer]).every(v=>x.options.includes(v))))throw Error('选择题需至少两个不同选项，答案须匹配选项原文')
 if(x.type==='Matching'&&x.options.length&&(x.options.length<2||x.answer.split('|').length!==x.options.length||x.answer.split('|').some(s=>!s.trim())))throw Error('配对题左右数量须一致，右列答案用 | 分隔')
 if(x.past&&(/^AI 辅助/.test(x.source)||!/^\d{4}$/.test(x.year)||!x.source||x.demo))throw Error('真题需要年份和来源，示范或 AI 题不能标为真题')
 }
 if(k==='cards'&&(!cTypes.includes(x.type)||(!x.back&&x.type!=='Cloze')))throw Error('请检查卡片类型与背面')
 if(k==='cards'&&x.type==='Image'&&(!x.image||!/^(\d{1,3},){3}\d{1,3}$/.test(x.mask)||x.mask.split(',').some(v=>+v>100)))throw Error('图片卡需要图片和四个百分数，如 20,30,40,15')
 if(x.exam&&(!/^\d{4}-\d{2}-\d{2}$/.test(x.exam)||!Number.isFinite(Date.parse(x.exam))))throw Error('日期无效')
}
const signature=(k,x)=>[x.course,k==='papers'&&x.doi?x.doi:x[mainKey[k]],k==='questions'&&x.past?x.year+' '+x.number:''].join('|').toLowerCase().trim()
function relink(x){for(let p of db.points){if(p.id===x.id)continue;p.links=(p.links||[]).filter(i=>i!==x.id);if(x.links?.includes(p.id))p.links.push(x.id)}}
function createMenu(){popup('新建',`<div class="grid">${Object.entries(titles).map(([k,t])=>`<button onclick="edit('${k}')">＋ ${t}</button>`).join('')}</div>`)}
function fileData(file){return new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})}
function edit(k,id='',defaults={}){
 let original=by(k,id)
 if(!original&&fields[k].includes('course')&&!db.courses.length)return edit('courses')
 let x=original||{course:db.courses[0]?.id,credits:5,weight:100,marks:1,importance:3,difficulty:2,mask:'20,30,40,15',date:day(),...defaults}
 let active=fields[k].split(' ')
 function field(f){
 let v=x[f]??'',tag='',wide=false,s=`name="${f}"`
 if(bools.includes(f))return `<label><input type="checkbox" ${s} ${v?'checked':''}> ${labels[f]}</label>`
 if(f==='course')tag=`<select ${s}>${courseOptions(v)}</select>`
 else if(f==='type')tag=`<select ${s}>${opts(k==='cards'?cTypes:qTypes,v)}</select>`
 else if(f==='links'||f==='point'){wide=true;tag=`<select ${s} ${f==='links'?'multiple size="5"':''}>${f==='point'?'<option value="">未关联</option>':''}${db.points.filter(p=>p.id!==id).map(p=>`<option value="${p.id}" ${(f==='links'?v.includes(p.id):v===p.id)?'selected':''}>${esc(p.course+' · '+p.name)}</option>`).join('')}</select>`}
 else if(f==='image')tag=`<input type="file" ${s} accept="image/png,image/webp,image/jpeg">${v?`<img width="130" src="${esc(v)}"><span><input type="checkbox" name="clear"> 清除附件</span>`:''}`
 else if('sections definition explanation mechanism personal notes prompt options answer model rubric front back results critical reflection words phrases expressions distractors'.split(' ').includes(f)){wide=true;tag=`<textarea ${s}>${esc(Array.isArray(v)?v.join('\n'):v)}</textarea>`}
 else tag=`<input ${s} ${limits[f]?`type="number" step="any" min="${limits[f][0]}" max="${limits[f][1]}" required`:['exam','date'].includes(f)?'type="date"':''} value="${esc(v)}">`
 return `<label class="field ${wide?'wide':''}">${labels[f]}${tag}</label>`
 }
 let linked=k==='points'?[...db.questions,...db.cards].filter(a=>a.point===id&&a.srs):[]
 popup((original?'编辑':'新建')+titles[k],`<form id="editor"><div class="grid">${!id&&k==='courses'?'<label class="field wide">唯一课程编号<input name="code" required placeholder="BIO101"></label>':''}${id?`<small class="wide">ID　${id} ${original?.demo?'· 示范内容，保存编辑后转为个人资料':''} ${linked.length?'· 上次 '+dateText(Math.max(...linked.map(a=>a.srs.last)))+' · 下次 '+dateText(Math.min(...linked.map(a=>a.due))):''}</small>`:''}${active.map(field).join('')}</div><div class="foot between"><span id="err" class="danger"></span><button class="primary">保存</button></div></form>`)
 el('editor').onsubmit=async e=>{
 e.preventDefault();let form=new FormData(e.target)
 try{
 let item={...original,id:id||(k==='courses'?form.get('code').trim():uid()),created:original?.created||Date.now(),demo:false}
 for(let f of active){
 let v=form.get(f)
 if(f==='image')item.image=v?.size?await fileData(v):form.has('clear')?'':x.image||''
 else item[f]=bools.includes(f)?form.has(f):f==='links'?form.getAll(f):f==='options'?v.split('\n').map(s=>s.trim()).filter(Boolean):limits[f]?Number(v):v.trim()
 }
 if(k==='exams')item.at=+new Date(item.date+'T12:00:00')||Date.now()
 verify(k,item)
 if(k==='points'&&original&&original.course!==item.course&&[...db.questions,...db.cards].some(y=>y.point===id))throw Error('请先移走关联的题目与卡片');if(!original&&by(k,item.id))throw Error('编号已存在')
 if(db[k].some(y=>y.id!==item.id&&signature(k,y)===signature(k,item))&&!confirm('发现同名内容，仍要保存？'))return
 if(original)Object.assign(original,item);else db[k].push(item)
 if(k==='points')relink(item)
 if(original&&original.demo===false){for(let a of k==='questions'?db.attempts:k==='cards'?db.reviews:[])if((a.q||a.card)===item.id)a.demo=false}
 closePop();save();if(!el('rv-session')&&!window.sessionActive&&!el('sk-board')&&!el('ewTime'))redraw();toast('已更新')
 }catch(err){el('err').textContent=err.message}
 }
}
function removeItem(k,id){
 let x=by(k,id);if(!x)return
 if(k==='courses'&&buckets.some(b=>db[b].some(y=>y.course===id)))return toast('请先移走关联的课程资料及记录')
 if(k==='points'&&[...db.questions,...db.cards].some(y=>y.point===id)&&!confirm('知识点仍有关联题卡。删除后关联会暂时失效，恢复后重新连接。'))return
 if(!confirm('移入回收站？'))return
 db.trash.push({id:uid(),k,x,at:Date.now()});db[k]=db[k].filter(y=>y.id!==id);save();redraw()
}
function restoreItem(id){
 const t=by('trash',id);if(!t||by(t.k,t.x.id))return toast('编号冲突')
 try{if(fields[t.k]&&t.k!=='exams')verify(t.k,t.x)}catch(e){return toast('请先恢复关联资料 · '+e.message)}
 db[t.k].push(t.x);db.trash=db.trash.filter(y=>y!==t);save();redraw()
}
let browsing='',searchState={},pageIndex=0
function browse(k,c){searchState={course:c};browsing=k;pageIndex=0;go(k)}
function catalog(){
 const k=route
 if(browsing!==k){searchState={};pageIndex=0;browsing=k}
 const s=searchState,types=k==='questions'?qTypes:k==='cards'?cTypes:[]
 show(`<div class="stack"><div class="between"><h1>${nav[k][0]}</h1><div class="row">${k==='points'?'<button onclick="network()">知识网络</button>':''}<button onclick="dataFor('${k}')">导入 / 导出</button><button class="primary" onclick="edit('${k}','',{course:searchState.course||db.courses[0]?.id})">＋ ${titles[k]}</button></div></div>
 <div class="row"><input type="search" style="flex:1;min-width:135px" value="${esc(s.q)}" placeholder="搜索全文、编号、标签…" oninput="filterList('q',this.value)">
 ${fields[k].includes('course')?`<select style="width:166px" onchange="filterList('course',this.value)"><option value="">所有课程</option>${courseOptions(s.course)}</select>`:''}
 ${types.length?`<select onchange="filterList('type',this.value)"><option value="">所有类型</option>${opts(types,s.type)}</select>`:''}
 <select onchange="filterList('mode',this.value)">${opts(['全部','收藏','个人','示范'],s.mode)}</select></div>
 <div class="panel" id="results"></div></div>`)
 listResults()
}
function filterList(k,v){searchState[k]=v;pageIndex=0;listResults()}
function matches(x,q){return !q||Object.entries(x).some(([k,v])=>k!=='image'&&String(v).toLowerCase().includes(q.toLowerCase()))}
function starItem(k,id){let x=by(k,id);x.star=!x.star;save();listResults()}
function listResults(){
 const k=route,s=searchState
 const a=db[k].filter(x=>(!s.course||s.course===x.course)&&(!s.type||x.type===s.type)&&(s.mode==='收藏'?x.star:s.mode==='个人'?!x.demo:s.mode==='示范'?x.demo:true)&&matches(x,s.q)).sort((a,b)=>b.created-a.created)
 pageIndex=Math.max(0,Math.min(pageIndex,Math.ceil(a.length/24)-1))
 el('results').innerHTML=`<div class="between"><small>${a.length} 项　·　第 ${pageIndex+1} 页</small><div class="row"><button onclick="pageIndex--;listResults()" ${pageIndex?'':'disabled'}>上一页</button><button onclick="pageIndex++;listResults()" ${(pageIndex+1)*24>=a.length?'disabled':''}>下一页</button></div></div>`+a.slice(pageIndex*24,pageIndex*24+24).map(x=>{
 let args=`'${k}','${x.id}'`,a=db.attempts.filter(y=>y.q===x.id)
 return `<div class="item"><small>${esc([x.course,x.section,x.lecture,x.topic,x.type,x.demo?'示范':x.past?'真题 '+x.year:'',x.paused?'暂停':'',x.tags].filter(Boolean).join(' · '))}</small><h3>${esc(x[mainKey[k]])}</h3>
 ${k==='courses'?`<p>${esc([x.id,x.year,x.term,x.major,x.credits+' ECTS','考试 '+x.weight+'%',x.exam||'日期待定'].join(' · '))}</p><details><summary>章节与来源</summary><p class="pre">${esc(x.sections)}\n${esc(x.source)}</p></details>`:''}
 ${k==='points'?`<p>${esc(x.zh)} · 掌握估计 ${pct(mastery(x.id))}</p><details><summary>定义与机制</summary><p class="pre">${esc([x.definition,x.explanation,x.mechanism,x.personal].filter(Boolean).join('\n'))}</p></details>`:''}
 ${a.length?`<p class="muted">${a.length} 次 · 正确率 ${pct(a.filter(y=>y.correct&&y.reason!=='猜对但没有真正掌握').length/a.length*100)} · 平均 ${Math.round(a.reduce((n,y)=>n+y.seconds,0)/a.length)} 秒 · ${dateText(a.at(-1).at)}</p>`:''}
 <div class="tabs" style="margin-top:10px"><button onclick="starItem(${args})">${x.star?'★':'☆'}</button><button onclick="edit(${args})">编辑</button>
 ${k==='courses'?`<button onclick="browse('points','${x.id}')">知识点</button><button onclick="browse('questions','${x.id}')">题库</button><button onclick="studyTimer('${x.id}',25,'自主学习')">计时</button>`:k==='papers'?`<button onclick="paperCards('${x.id}')">生成词卡</button>`:k==='points'?`<button onclick="network('${x.id}')">关联</button><button onclick="pointQuiz('${x.id}')">练习</button><button onclick="pointCard('${x.id}')">制卡</button>`:`<button onclick="${k==='questions'?'startQuiz':'startCards'}(['${x.id}'])">练习</button><button onclick="reviewHistory(${args})">历史</button>`}
 <button class="danger" onclick="removeItem(${args})">删除</button></div></div>`
 }).join('')+(a.length?'':'<p class="muted">这里还没有匹配的资料。</p>')
}
function pointQuiz(id){let a=db.questions.filter(q=>q.point===id);if(a.length)startQuiz(a.map(x=>x.id));else toast('还没有关联题目')}
function pointCard(id){let x=by('points',id);edit('cards','',{course:x.course,point:id,front:x.name,back:x.explanation||x.definition})}
function searchAll(){popup('搜索资料','<input autofocus type="search" placeholder="输入关键词" style="width:100%" oninput="globalResults(this.value)"><div id="hits"></div>')}
function globalResults(q){el('hits').innerHTML=Object.keys(fields).map(k=>db[k].filter(x=>matches(x,q)).slice(0,7).map(x=>`<div class="item">${titles[k]}　<button class="link" onclick="edit('${k}','${x.id}')">${esc(x[mainKey[k]])}</button></div>`).join('')).join('')||'无匹配'}
function network(id=db.points[0]?.id){
 let p=by('points',id);if(!p)return toast('请先添加知识点')
 let nodes=db.points.filter(x=>p.links?.includes(x.id)||x.links?.includes(id))
 popup('知识网络',`<select style="width:100%" onchange="network(this.value)">${db.points.map(x=>`<option value="${x.id}" ${x===p?'selected':''}>${esc(x.course+' · '+x.name)}</option>`).join('')}</select>
 <svg viewBox="0 0 640 ${Math.max(nodes.length,2)*72}" width="100%">${nodes.map((x,i)=>`<path d="M170 ${Math.max(nodes.length,2)*36} C340 ${Math.max(nodes.length,2)*36},280 ${i*72+36},390 ${i*72+36}" fill="none" stroke="var(--green)" stroke-width="2"/>`).join('')}${[p,...nodes].map((x,i)=>`<g style="cursor:pointer" onclick="${i?`network('${x.id}')`:`edit('points','${p.id}')`}" transform="translate(${i?365:0},${i?(i-1)*72+6:Math.max(nodes.length,2)*36-30})"><rect width="270" height="60" rx="14" fill="${i?'var(--mint)':'var(--soft)'}"/><text x="12" y="23" fill="var(--muted)">${esc(x.course)}</text><text x="12" y="44" fill="var(--ink)">${esc(x.name.slice(0,30))}</text></g>`).join('')}</svg><p>${esc(p.explanation)}</p><button onclick="edit('points','${id}')">编辑双向关联</button>`)
}
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey){if(e.key==='k'){e.preventDefault();searchAll()}return}if(!el('modal').open&&typeof reviewKey==='function')reviewKey(e)})

