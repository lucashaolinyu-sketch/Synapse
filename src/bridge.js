function bridgePanel(){
 return `<section class="panel stack"><div class="between"><h2>跨设备合并</h2></div>
 <p>在另一台设备导出完整 JSON，用“文件”或 iCloud Drive 传来。选择后先预览差异。相同编号的练习历史去重，题卡采用时间较新的复习状态。正文冲突保留本机版本，合并前请分别备份。</p>
 <label class="field">选择要合并的备份<input type="file" accept=".json,application/json" onchange="readBridge(this.files[0])"></label>
 <small>手动合并，不自动上传。设置和回收站留在本机，已删除的记录不会自动从另一端删除。完成后可将合并版导回另一台设备。</small>
 <button onclick="relinkQueue()">检查已有题卡的知识点关联</button></section>`
}
function mergeState(local,other){
 const v=structuredClone(local),issues=[],seen=new Set(local.trash.map(t=>t.k+'/'+t.x.id))
 let updated=0
 for(const k of buckets.filter(k=>k!=='trash')){
  const index=new Map(v[k].map(o=>[o.id,o]))
  for(const x of other[k]){
   if(seen.has(k+'/'+x.id)){issues.push('本机已移除 · '+k+' / '+x.id);continue}
   const y=index.get(x.id)
   if(!y){v[k].push(structuredClone(x));continue}
   if(JSON.stringify(x)===JSON.stringify(y))continue
   if((k==='attempts'||k==='reviews')&&y.peerCopy&&!x.peerCopy){delete y.peerCopy;Object.assign(y,structuredClone(x));updated++;continue}
   if((k==='attempts'||k==='reviews')&&x.peerCopy)continue
   if(['cards','questions'].includes(k)&&signature(k,x)===signature(k,y)){
    if(x.srs?.last>(y.srs?.last||0)){y.srs=structuredClone(x.srs);y.due=x.due;updated++}
    const body=o=>JSON.stringify({...o,srs:null,due:null})
    if(body(x)===body(y))continue
   }
   issues.push((titles[k]||k)+' · '+(x[mainKey[k]]||x.title||x.prompt||x.id))
  }
  if(['reviews','attempts','sessions'].includes(k))v[k].sort((a,b)=>a.at-b.at)
 }
 for(let d of other.settings.coverage||[]){
  const list=v.settings.coverage??=[]
  let match=list.find(x=>x.course===d.course&&x.name===d.name)
  if(!match){list.push(structuredClone(d));continue}
  if(match.total!==d.total){issues.push('页数冲突 · '+d.name);continue}
  for(let page of d.pages){
   let old=match.pages.find(x=>x.page===page.page)
   if(!old)match.pages.push(structuredClone(page))
   else if(JSON.stringify(old)!==JSON.stringify(page))issues.push(d.name+' · p.'+page.page)
  }
 }
 return {v:validateBackup(v),issues,updated}
}
async function readBridge(file){
 if(!file)return
 try{
  let {v,issues,updated}=mergeState(db,validateBackup(JSON.parse(await file.text())))
  showMerge(v,'合并学习记录',issues,updated)
 }catch(e){toast('无法合并 · '+e.message)}
}
function showMerge(v,title,issues=[],updated=0){
 validateBackup(v)
 let count=buckets.map(k=>[titles[k]||({reviews:'复习',attempts:'作答',sessions:'计时',drawings:'绘图',tasks:'任务',essays:'写作'})[k]||k,v[k].length-db[k].length]).filter(x=>x[1])
 pending={v}
 popup(title,`<div class="stack"><b>${count.map(([k,n])=>esc(k)+' +'+n).join('　')||'没有新增记录'}</b><p>更新复习状态 ${updated} 项 · 冲突或跳过 ${issues.length} 项</p><p>核对表 ${v.settings.coverage?.length||0} 份。确认后创建一次本地恢复点。</p>${issues.length?'<details><summary>以下内容保留本机版本</summary>'+issues.map(x=>'<div class="item">'+esc(x)+'</div>').join('')+'</details>':''}<div class="row"><button onclick="backup()">先备份本机</button><button onclick="closePop()">取消</button><button class="primary" onclick="commitImport()">确认合并</button></div></div>`)
}
function inferredMarks(r){
 if(r.marks!=null&&String(r.marks).trim())return r.marks
 let s=String(r.rubric||''),total=s.match(/(?:总分|满分|共|total)\s*[:：]?\s*(\d+(?:\.\d+)?)/i)
 if(total)return +total[1]
 let parts=[...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:分|marks?\b|points?\b)/gi)]
 return parts.length&&!/各|每|任选|或|扣|减|each|minus/i.test(s)?parts.reduce((t,m)=>t+Number(m[1]),0):''
}
function inferPoint(x){
 const list=db.points.filter(p=>p.course===x.course)
 const normal=s=>String(s||'').trim().toLowerCase()
 if(x.point&&list.some(p=>p.id===x.point))return x.point
 const exact=list.filter(p=>[p.name,p.zh].some(n=>n&&[normal(x.point),normal(x.topic)].includes(normal(n))))
 if(exact.length===1)return exact[0].id
 if(x.point)return ''
 let s=normal(x.prompt||x.front),hit=list.filter(p=>[p.name,p.zh].some(n=>{
   let t=normal(n)
   if(!t||t.length<2)return false
   if(/[\u4e00-\u9fff]/.test(t))return s.includes(t)
   return (' '+s.replace(/[^\p{L}\p{N}]+/gu,' ')+' ').includes(' '+t.replace(/[^\p{L}\p{N}]+/gu,' ')+' ')
 }))
 return hit.length===1?hit[0].id:''
}
function pointChoice(x,i){
 return '<label class="field">关联知识点<select id="bind-'+i+'"><option value="">待关联 · 仍排入课程练习</option>'+db.points.filter(p=>p.course===x.course).map(p=>'<option value="'+p.id+'" '+(x.point===p.id?'selected':'')+'>'+esc(p.name)+' · '+esc(p.zh)+'</option>').join('')+'</select></label>'
}
function linkWarning(c=''){
 const n=unbound(c).length
 return n?'<div class="panel between"><span>'+n+' 项题卡待关联 · 暂不计入知识点估计</span><button onclick="relinkQueue(\''+c+'\')">核对关联</button></div>':''
}
function unbound(c=''){
 const ids=new Set(db.points.map(p=>p.course+'/'+p.id))
 return [...db.questions,...db.cards].filter(x=>(!c||x.course===c)&&!ids.has(x.course+'/'+x.point))
}
function relinkQueue(c='',offset=0){
 let all=unbound(c)
 if(offset>=all.length)offset=0
 let list=all.slice(offset,offset+20)
 popup('核对关联 · '+all.length+' 项',list.map((x,i)=>'<div class="item">'+esc(x.course+' · '+(x.prompt||x.front))+pointChoice({...x,point:inferPoint({...x,point:''})},i)+'</div>').join('')+'<div class="foot between"><button id="bindNext">下一批</button><button class="primary" id="bindSave">保存关联</button></div>')
 el('bindNext').onclick=()=>relinkQueue(c,offset+20)
 el('bindSave').onclick=async()=>{list.forEach((x,i)=>{if(el('bind-'+i).value)x.point=el('bind-'+i).value});closePop();let ok=await save();redraw();if(ok)toast('已更新关联')}
}
function previewRecords(k,items){
 return items.map((x,i)=>`<article class="item stack"><small>${i+1}　${esc(x.course||x.id)}　${esc(x.type||'')}</small><b>${esc(x[mainKey[k]])}</b>
 ${['cards','questions'].includes(k)?`<div class="pre">${esc(x.answer||x.back)}</div><small>${esc([x.rubric,x.explanation,x.source,x.slide&&'p.'+x.slide].filter(Boolean).join(' · '))}</small>${pointChoice(x,i)}` :''}
 ${k==='questions'?`<label class="field">分值${x.defaultMarks?' · 未识别，请核实默认值':''}<input type="number" step="any" min="0.01" max="10000" value="${x.marks}" id="marks-${i}"></label>`:''}</article>`).join('')
}
