
function csvRows(text,sep){
 let rows=[],r=[],s='',inside=false
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 for(let i=0;i<text.length;i++){
 const c=text[i]
 if(c==='"'&&(inside||!s)){if(inside&&text[i+1]==='"'){s+='"';i++}else inside=!inside}
 else if(!inside&&(c===sep||c==='\n')){r.push(s);s='';if(c==='\n'){if(r.some(Boolean))rows.push(r);r=[]}}
 else s+=c
 }
 if(inside)throw Error('引号未闭合')
 r.push(s);if(r.some(Boolean))rows.push(r)
 return rows
}
const colName=n=>n<26?String.fromCharCode(65+n):colName(Math.floor(n/26)-1)+colName(n%26)
async function workbook(rows){
 const z=new JSZip(),ns='http://schemas.openxmlformats.org/',sheet=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships'
 const links=(target,type)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`
 z.file('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
 z.file('_rels/.rels',links('xl/workbook.xml','officeDocument'));z.file('xl/_rels/workbook.xml.rels',links('worksheets/sheet1.xml','worksheet'))
 z.file('xl/workbook.xml',`<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Synapse" sheetId="1" r:id="rId1"/></sheets></workbook>`)
 z.file('xl/worksheets/sheet1.xml',`<worksheet xmlns="${sheet}"><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map((v,j)=>`<c r="${colName(j)+(i+1)}" t="inlineStr"><is><t xml:space="preserve">${esc(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`)
 return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
async function readXlsx(file){
 const z=await JSZip.loadAsync(await file.arrayBuffer())
 const read=async n=>new DOMParser().parseFromString(await z.file(n).async('string'),'application/xml')
 const ss=z.file('xl/sharedStrings.xml')?Array.from((await read('xl/sharedStrings.xml')).querySelectorAll('si'),x=>x.textContent):[]
 let xml=await read('xl/worksheets/sheet1.xml')
 return Array.from(xml.querySelectorAll('row'),r=>{let a=[];for(let c of r.querySelectorAll('c')){
 let i=[...c.getAttribute('r').replace(/\d/g,'')].reduce((n,x)=>26*n+x.charCodeAt(0)-64,0)-1
 let t=c.getAttribute('t'),v=c.querySelector('v')?.textContent||''
 a[i]=t==='s'?ss[+v]:t==='inlineStr'?c.querySelector('is')?.textContent||'':t==='b'?String(v==='1'):v
 }return a}).filter(a=>a.some(Boolean))
}
const keysFor=k=>['id',...fields[k].split(' ').filter(x=>x!=='image')]
async function exportList(k,ext){
 const keys=keysFor(k),anki=k==='cards'&&ext!=='xlsx'
 const rows=anki?db.cards.map(c=>[c.front,c.back,c.tags||'']):[keys,...db[k].map(x=>keys.map(f=>Array.isArray(x[f])?x[f].join('\n'):String(x[f]??'')))]
 if(ext==='xlsx')return download(k+'.xlsx',await workbook(rows))
 download(k+'.'+ext,'\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(ext==='csv'?',':'\t')).join('\r\n'),'text/plain;charset=utf-8')
}
function backup(){download('Synapse-'+day()+'.json',JSON.stringify(db),'application/json');db.settings.backup=Date.now();save();toast('已请求下载，请确认文件已保存')}
function validateBackup(raw){
 const v=migrate(raw)
 if(v.schema!==2)throw Error('版本无效')
 if(!v.settings||![v.settings.hours,v.settings.newLimit,v.settings.reviewLimit,v.settings.retention].every(Number.isFinite)||v.settings.hours<=0||v.settings.retention<=0||v.settings.retention>=1)throw Error('设置格式错误')
 function check(o){
 if(!o||typeof o!=='object')return
 for(let [k,x] of Object.entries(o)){
 if(['__proto__','constructor','prototype'].includes(k))throw Error('危险字段')
 if(['course','point','q','card'].includes(k)&&x&&typeof x==='string'&&!validID(x))throw Error('引用编号无效')
 if(['image','reference'].includes(k)&&x&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(x))throw Error('无效图片')
 if(['at','created','seconds','rating','due','reps','difficulty','stability','last','lapses','score'].includes(k)&&x!=null&&!Number.isFinite(x))throw Error('数值无效 '+k)
 check(x)
 }}
 check(v)
 if(v.settings.coverage!=null){
  if(!Array.isArray(v.settings.coverage))throw Error('核对表无效')
  for(let d of v.settings.coverage)if(!validID(d.course)||!Number.isInteger(d.total)||d.total<1||d.total>2000||!Array.isArray(d.pages)||!d.pages.every(p=>Number.isInteger(p.page)&&Array.isArray(p.ids)&&p.ids.every(validID)))throw Error('核对表格式不符')
 }
 for(let k of buckets){
 const ids=new Set()
 if(!Array.isArray(v[k]))throw Error('缺少表 '+k)
 for(let x of v[k]){
 if(!validID(x?.id)||ids.has(x.id))throw Error(k+' 编号重复或无效')
 ids.add(x.id)
 if(k==='trash'){if(!buckets.includes(x.k)||x.k==='trash'||!validID(x.x?.id))throw Error('回收站格式不符');continue}
 if(k==='tasks'&&x.deadline!=null&&x.deadline!==''&&!IP.validDate(x.deadline))throw Error('任务截止日期无效')
 if(k==='tasks'&&(!/^\d{4}-\d\d-\d\d$/.test(x.date)||!/^\d\d:\d\d$/.test(x.time)||!Number.isFinite(x.minutes)))throw Error('计划格式错误')
 if(['attempts','reviews','sessions','exams'].includes(k)&&(!Number.isFinite(x.at)||isNaN(new Date(x.at).getTime())))throw Error('时间无效')
 if(k==='attempts'&&(!validID(x.q)||typeof x.correct!=='boolean'))throw Error('作答记录无效')
 if(k==='reviews'&&(!validID(x.card)||![1,2,3,4].includes(x.rating)))throw Error('复习评分无效')
 if(['attempts','sessions','reviews'].includes(k)&&(!Number.isFinite(x.seconds)||x.seconds<0))throw Error('学习时长无效')
 if(k==='points'&&(!Array.isArray(x.links)||!x.links.every(validID)))throw Error('关联格式错误')
 if(fields[k]&&k!=='exams'){
 if(typeof x[mainKey[k]]!=='string')throw Error('缺少主字段')
 if(x.srs&&(!Number.isFinite(x.srs.last)||!Number.isFinite(x.srs.stability)||!Number.isFinite(x.due)))throw Error('复习状态不完整')
 const y={...x};if(y.point&&!v.points.some(p=>p.id===y.point))y.point=''
 verify(k,y,v)
 }
 }
 }
 return v
}
let importKind='questions',pending=null
function dataFor(k){importKind=k;go('data')}
function dataPage(){
 const k=importKind
 show(`<div class="stack"><h1>数据与设置</h1><section class="panel stack"><div class="between"><h2>本地数据库</h2><span class="pill">${savedOK?'IndexedDB · 本机':'临时模式 / 写入异常'}</span></div><div class="row">${Object.entries(titles).map(([k,t])=>`<span class="pill">${t} ${db[k].length}</span>`).join('')} · ${db.attempts.length} 次作答 · ${db.reviews.length} 次复习</div><p>浏览器可能清理本地数据。换设备、浏览器、网址或文件路径前，先保存 JSON。备份包含私人笔记和图片，请妥善保管。上次请求下载　${dateText(db.settings.backup)}</p>
 <div class="row"><button class="primary" onclick="backup()">完整 JSON 备份</button><label>恢复 / 载入数据库　<input type="file" accept=".json" onchange="preview(this.files[0],'backup')"></label></div><div class="row"><button onclick="rollback()">恢复上次替换前的数据</button><button onclick="clearDemo()" class="danger">清除示范内容</button></div></section>
 ${bridgePanel()}${PeerStudy.panel()}<section class="panel stack"><h2>批量导入 / 导出</h2><div class="row"><select id="kind" onchange="importKind=this.value;dataPage()">${Object.entries(titles).filter(([a])=>a!=='exams').map(([a,b])=>`<option value="${a}" ${a===k?'selected':''}>${b}</option>`).join('')}</select><select aria-label="缺省课程" id="importCourse" style="width:155px">${courseOptions()}</select><input id="upload" type="file" accept=".csv,.tsv,.xlsx,.json,.ris,.txt" onchange="preview(this.files[0],importKind)"></div>
 <small>${k==='cards'?'Anki TSV / CSV 支持无表头 Front、Back、Tags，制表符或逗号分隔。只导出文本。':k==='papers'?'支持 Zotero JSON、CSL JSON 与 RIS。':'CSV / XLSX 使用下方英文字段名，Excel 读取第一个工作表 sheet1。'} 关联课程和知识点填编号。导出表格不含图片与学习记录。</small>
 <details><summary>字段与编号</summary>${keysFor(k).join(', ')}<hr>${k==='questions'?qTypes.join(' · ')+'。选项单元格内换行分隔。':''}<p>${db.points.map(p=>esc(p.id+' = '+p.name)).join('，')}</p></details>
 <div class="row">${(k==='cards'?['csv','tsv','xlsx']:['csv','xlsx']).map(t=>`<button onclick="exportList('${k}','${t}')">导出 ${t.toUpperCase()}</button>`).join('')}</div>
 <textarea id="paste" placeholder="粘贴 JSON 数组或表格文本"></textarea><button onclick="preview(new File([el('paste').value],el('paste').value.trim().startsWith('[')?'data.json':'data.txt'),importKind)">预览粘贴内容</button><div class="danger" id="importError"></div></section>
 <section class="panel stack"><h2>学习偏好</h2><form class="grid" id="settings">${Object.entries({hours:['每周小时',1,100,.5],retention:['目标记忆率（0.90 = 90%）',.7,.99,.01],newLimit:['每日新卡',0,1000,1],reviewLimit:['每日复习卡',0,5000,1]}).map(([f,[l,min,max,step]])=>`<label class="field">${l}<input name="${f}" type="number" value="${db.settings[f]}" min="${min}" max="${max}" step="${step}" required></label>`).join('')}<button>保存偏好</button></form><small>新评分采用新目标，已排日期不追溯更改。掌握估计参考最近三个练习日的得分、记忆率和样本量，详见学习分析。</small></section>
 <section class="panel"><h2>回收站 · ${db.trash.length}</h2>${db.trash.map(t=>`<div class="between item"><span>${esc(t.x[mainKey[t.k]]||t.x.title||t.x.id)}</span><button onclick="restoreItem('${t.id}')">恢复</button></div>`).join('')}</section></div>`)
 el('settings').onsubmit=e=>{e.preventDefault();for(let [f,v] of new FormData(e.target))db.settings[f]=+v;save();toast('偏好已保存')}
}
function normalize(k,r){
 const v={id:r.id||uid(),created:Date.now(),demo:false}
 if(k==='questions'){r={...r,marks:inferredMarks(r)};v.defaultMarks=!r.marks}
 for(let f of fields[k].split(' ')){
 if(f==='image')continue
 let a=r[f]??''
 if(typeof a==='string')a=a.trim()
 if(bools.includes(f))v[f]=/^(true|1|yes|是)$/i.test(a)
 else if(limits[f])v[f]=a===''?({difficulty:2,importance:3,credits:5,weight:100,marks:1}[f]):Number(a)
 else if(['options','links'].includes(f))v[f]=Array.isArray(a)?a.map(String):String(a).split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 else v[f]=String(a)
 }
 if(!v.course&&fields[k].includes('course'))v.course=el('importCourse')?.value||db.courses[0]?.id
 if(k==='cards'||k==='questions')v.point=inferPoint(v)||(/^AI 辅助/.test(v.source)?'':v.point)
 if(k==='cards')v.type||='Q&A'
 if(k==='questions')v.type||='Short Answer'
 if(k==='points'&&v.links.some(id=>!validID(id)))throw Error('关联编号格式无效')
 if(/^(1|true)$/i.test(r.demo)||/^Synapse 原创示范/.test(v.source))v.demo=true
 return v
}
function propose(k,rows){
 if(!Array.isArray(rows)||!rows.length)throw Error('数据为空或不是数组')
 let seen=new Set(db[k].map(x=>signature(k,x))),ids=new Set(db[k].map(x=>x.id)),items=[],errors=[],dup=0
 rows.forEach((r,i)=>{try{
 const x=normalize(k,r);verify(k,x);let sig=signature(k,x)
 if(ids.has(x.id)||seen.has(sig)){dup++;return}
 items.push(x);ids.add(x.id);seen.add(sig)
 }catch(e){errors.push((i+1)+' · '+e.message)}})
 pending={k,items}
 popup('导入预览',`<p>可导入 ${items.length}　重复跳过 ${dup}　错误 ${errors.length}</p><p class="danger pre">${esc(errors.slice(0,12).join('\n'))}</p>${previewRecords(k,items)}<div class="foot"><button class="primary" ${items.length?'':'disabled'} onclick="commitImport()">确认导入有效行</button></div>`)
}
async function preview(file,k){
 if(!file)return
 try{
 let ext=file.name.split('.').pop().toLowerCase(),rows
 if(ext==='json'){
 rows=JSON.parse((await file.text()).replace(/^\uFEFF/,''))
 if(k==='backup'){
 let v=validateBackup(rows);pending={v};popup('替换本机数据库',`<p>将载入 ${v.courses.length} 门课程、${v.questions.length} 道题、${v.cards.length} 张卡片、${v.attempts.length} 次作答。现有内容将被替换，请先备份。</p><button onclick="backup()">备份当前数据</button> <button class="danger" onclick="commitImport()">确认恢复</button>`);return
 }
 if(k==='papers')rows=(rows.items||rows).filter(p=>p.title).map(p=>({...p,id:validID(p.id)?p.id:uid(),doi:p.DOI||p.doi,authors:p.authors||(p.creators||p.author||[]).map(a=>[a.firstName||a.given,a.lastName||a.family||a.name].filter(Boolean).join(' ')).join(', '),journal:p.journal||p.publicationTitle||p['container-title'],year:p.year||p.issued?.['date-parts']?.[0]?.[0]||p.date?.match(/\d{4}/)?.[0]}))
 }else if(ext==='ris'&&k==='papers'){
 rows=(await file.text()).split(/^ER\s*-/m).map(r=>{let p={authors:''};for(let line of r.split(/\r?\n/)){let m=line.match(/^(\w\w)\s+-\s*(.*)/);if(!m)continue;let f={TI:'title',T1:'title',DO:'doi',PY:'year',Y1:'year',JO:'journal',JF:'journal',T2:'journal',AU:'authors',A1:'authors'}[m[1]];if(f)p[f]=(f==='authors'&&p[f]?p[f]+', ':'')+m[2]}return p}).filter(p=>p.title)
 }else{
 let t=ext==='xlsx'?'':await file.text()
 let arr=ext==='xlsx'?await readXlsx(file):csvRows(t,ext==='tsv'||ext==='txt'&&t.includes('\t')?'\t':',')
 if(k==='cards')arr=arr.filter(r=>!/^#(separator|html|columns|notetype|deck|tags|guid column|tags column):/i.test(r[0]))
 if(!arr.length)throw Error('文件为空')
 let h=arr[0].map(x=>x?.trim())
 if(k==='cards'&&!h.some(x=>x==='front'||x==='Front'))h=['front','back','tags']
 else {arr.shift();h=h.map(x=>['Front','Back','Tags'].includes(x)?x.toLowerCase():x)}
 rows=arr.map(r=>Object.fromEntries(h.flatMap((f,i)=>f?[[f,r[i]||'']]:[])))
 }
 propose(k,rows)
 }catch(e){const msg='导入失败 · '+e.message;if(el('importError'))el('importError').textContent=msg;toast(msg)}
}
async function replaceState(v){
 if(ticker)return toast('请先结束学习计时')
 await writeQueue
 if(!conn)return toast('数据库不可用，无法安全替换')
 try{await new Promise((ok,no)=>{const t=conn.transaction('app','readwrite');t.objectStore('app').put(db,'undo');t.oncomplete=ok;t.onabort=no})}catch{return toast('无法创建恢复点')}
 let old=db,priorRoute=route;cacheKey=null;if(typeof PeerStudy!=='undefined')PeerStudy.stop();db=v;if(!await save()){db=old;return}
 themeFromDb();if(route===priorRoute)go('home');else redraw();toast('已更新本机数据库')
}
function themeFromDb(){document.documentElement.classList.toggle('dark',!!db.settings.dark)}
function rollback(){if(!conn)return;let r=conn.transaction('app').objectStore('app').get('undo');r.onsuccess=()=>{if(!r.result)return toast('没有可用恢复点');if(confirm('回到上次替换或清除之前？'))replaceState(r.result)}}
async function commitImport(){
 if(!pending)return
 const {v,k,items}=pending
 for(const [i,x] of (items||[]).entries()){
   const input=el('marks-'+i),bind=el('bind-'+i)
   if(input&&(!input.value||!input.checkValidity())){input.focus();input.reportValidity();return}
   if(input)x.marks=+input.value
   delete x.defaultMarks
   if(bind)x.point=bind.value
 }
 pending=null;closePop()
 if(v)return replaceState(v)
 if(route==='ai')recordBatch(items)
 for(let x of items)db[k].push(x)
 if(k==='points')for(let x of items)for(let id of x.links){let y=by(k,id);if(y&&!y.links.includes(x.id))y.links.push(x.id)}
 redraw();if(await save())toast('已加入 '+items.length+' 项')
}
function clearDemo(){
 if(!confirm('清除示范知识点、题卡及其作答？保留课程、个人资料和写作版本。'))return
 let v=structuredClone(db);for(let p of v.points)if(p.demo&&[...v.questions,...v.cards].some(x=>!x.demo&&x.point===p.id))p.demo=false;let ids=new Set([...v.points,...v.cards,...v.questions].filter(x=>x.demo).map(x=>x.id))
 for(let k of ['points','cards','questions','reviews','attempts','exams'])v[k]=v[k].filter(x=>!x.demo)
 for(let p of v.points)p.links=p.links.filter(id=>!ids.has(id))
 for(let x of [...v.cards,...v.questions])if(ids.has(x.point))x.point=''
 v.tasks=v.tasks.filter(x=>!ids.has(x.point)&&!x.ids?.some(id=>ids.has(id)))
 v.trash=v.trash.filter(t=>!t.x.demo)
 return replaceState(v)
}

