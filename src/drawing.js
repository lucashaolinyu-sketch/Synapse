/* Synapse | Pointer-driven sketch notebook, all data stays local. */
;(()=>{
'use strict'
const get=k=>document.getElementById('sk-'+k)
const W=1440,H=960
const image=src=>new Promise((resolve,reject)=>{
  const im=new Image()
  im.onload=()=>resolve(im)
  im.onerror=reject
  im.src=src
})
function layer(){
  const c=document.createElement('canvas')
  c.width=W;c.height=H
  return c
}
let base,reference,ops,redo,tool,mode,current,canvas,context,pointer,version,dirty=false
function button(k,text,cls=''){
  return '<button class="'+cls+'" onclick="SK.'+k+'">'+text+'</button>'
}
function drawPage(){
  show('<section class="stack"><div class="between"><h1>Drawing studio</h1><div class="row">'+button('fresh()','新画布')+button('store()','保存版本','primary')+'</div></div>'+
  '<article class="panel stack"><div class="grid"><label class="field">标题<input id="sk-title" placeholder="细胞结构 / 代谢通路 / 信号传导"></label><label class="field">课程<select id="sk-course"><option value="">未分类</option>'+courseOptions()+'</select></label></div>'+
  '<div class="row"><select aria-label="绘图工具" id="sk-tool"><option value="pen">画笔</option><option value="erase">橡皮擦</option><option value="mask">矩形遮挡</option></select><input id="sk-color" type="color" aria-label="墨水颜色" value="#244c91" style="height:36px;width:46px;padding:3px"><input id="sk-size" type="range" min="2" max="24" value="5" aria-label="笔宽" style="max-width:100px">'+button('undo()','撤销')+button('redo()','重做')+button('clear()','清空笔迹')+'</div>'+
  '<canvas id="sk-board" width="'+W+'" height="'+H+'" aria-label="手绘画布" style="width:100%;height:auto;touch-action:none;display:block;background:white;outline:1px solid var(--line);border-radius:8px;cursor:crosshair"></canvas>'+
  '<div class="between"><small id="sk-state"></small><div class="row">'+button('png()','导出 PNG')+button('print()','打印 / PDF')+'</div></div>'+
  '<div class="row"><label class="field">上传本地参考图<input id="sk-img" type="file" accept="image/png,image/jpeg,image/webp"></label><select aria-label="参考图模式" id="sk-mode"><option value="hide">默画 · 隐藏参考</option><option value="shown">参考图作底图</option><option value="answer">查看原图答案</option></select>'+button('drop()','移除参考')+button('card()','遮挡制卡')+'</div>'+
  '<small class="muted">上传图片后，选「参考图作底图」并用矩形遮挡标签，再换画笔补写。「查看原图答案」只显示上传的图片。导出使用当前视图。「遮挡制卡」把最后一个矩形制成一张图卡。保存版本后再离开，重开版本时旧笔迹会合并成一层。</small></article>'+
  '<h2>Versions</h2><div id="sk-list" class="stack"></div></section>')
  canvas=get('board');context=canvas.getContext('2d')
  canvas.onpointerdown=down;canvas.onpointermove=move;canvas.onpointerup=up;canvas.onpointercancel=up;canvas.onlostpointercapture=up
  get('img').onchange=upload
  get('mode').onchange=()=>{mode=get('mode').value;if(mode!=='hide'&&!reference){toast('请先上传参考图');mode='hide';get('mode').value=mode}render()}
  get('tool').onchange=()=>{tool=get('tool').value;if(tool==='mask')get('mode').value=mode='shown';else if(mode==='answer')get('mode').value=mode='hide';render()}
  get('title').oninput=get('course').onchange=()=>{dirty=true;status()}
  reset();list()
}
function reset(){
  base=layer();reference=null;ops=[];redo=[];current=null;pointer=null;version=uid();dirty=false
  get('mode').value=mode='hide';get('tool').value=tool='pen'
  get('title').value='';get('img').value='';get('course').value=''
  render()
}
function status(){if(get('state'))get('state').textContent=dirty?'有未保存的更改':'画布就绪'}
function list(){
  get('list').innerHTML=db.drawings.slice().reverse().map(v=>'<div class="between panel"><div><b>'+esc(v.title)+'</b><br><small>'+esc(v.course)+' · '+esc(new Date(v.created).toLocaleString())+'</small></div><div class="row">'+button("open('"+v.id+"')","打开")+button("remove('"+v.id+"')","删除","danger")+'</div></div>').join('')||'<p class="muted">还没有已保存的绘图。</p>'
}
function point(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height,e.pointerType==='pen'?Math.max(.35,e.pressure*1.7):1]
}
function down(e){
  if(e.button!==0||pointer!==null||mode==='answer')return
  canvas.setPointerCapture(e.pointerId)
  pointer=e.pointerId
  current={type:tool,color:get('color').value,size:+get('size').value,p:[point(e)]}
  render()
}
function move(e){
  if(pointer!==e.pointerId)return
  const samples=e.getCoalescedEvents?.()
  for(const sample of samples?.length?samples:[e])current.p.push(point(sample))
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;render()})
}
let frame=null
function up(e){
  if(pointer!==e.pointerId)return
  ops.push(current);current=null;pointer=null;dirty=true;redo=[]
  render()
}
function draw(ctx,op){
  if(op.type==='clear'){ctx.clearRect(0,0,W,H);return}
  const [x,y]=op.p[0]
  ctx.save()
  if(op.type==='mask'){
    const [u,v]=op.p.at(-1)
    ctx.fillStyle='#d5e5f6'
    ctx.fillRect(x,y,u-x,v-y)
  }else{
    ctx.lineJoin=ctx.lineCap='round'
    ctx.strokeStyle=op.color
    if(op.type==='erase')ctx.globalCompositeOperation='destination-out'
    for(let i=0;i<op.p.length;i++){
      const [x0,y0]=op.p[Math.max(0,i-1)], [x1,y1,p]=op.p[i]
      ctx.lineWidth=op.size*(op.type==='erase'?5:p)
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1+.01,y1+.01);ctx.stroke()
    }
  }
  ctx.restore()
}
const ink=layer(),history=layer()
let cacheBase=null,cacheOps=null,cacheLength=-1
function flatten(){
  const g=ink.getContext('2d')
  if(cacheBase!==base||cacheLength!==ops.length||cacheOps!==ops){
    const cached=history.getContext('2d')
    cached.clearRect(0,0,W,H);cached.drawImage(base,0,0)
    for(const op of ops)draw(cached,op)
    cacheBase=base;cacheLength=ops.length;cacheOps=ops
  }
  g.clearRect(0,0,W,H);g.drawImage(history,0,0)
  if(current)draw(g,current)
  return ink
}
function render(){
  context.fillStyle='white';context.fillRect(0,0,W,H)
  if(mode!=='hide'&&reference)context.drawImage(reference,0,0)
  if(mode!=='answer')context.drawImage(flatten(),0,0)
  status()
}
async function upload(){
  const file=get('img').files[0]
  if(!file)return
  const token=version
  const url=URL.createObjectURL(file)
  try{
    if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>20*1024*1024)throw Error()
    const im=await image(url)
    if(token!==version||!get('board'))return
    const scale=Math.min(W/im.width,H/im.height),s=im.width*scale,t=im.height*scale
    reference=layer()
    reference.getContext('2d').drawImage(im,(W-s)/2,(H-t)/2,s,t)
    dirty=true;mode=get('mode').value='shown';render()
  }catch{toast('请使用 20 MB 内有效的 PNG、JPEG 或 WebP 图片。')}
  finally{URL.revokeObjectURL(url)}
}
const confirmReset=()=>!dirty||confirm('放弃画布上尚未保存的更改？')
async function open(id){
  if(!confirmReset())return
  const v=by('drawings',id)
  try{
    const local=source=>typeof source==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(source)
    if(!local(v.image)||(v.reference&&!local(v.reference)))throw Error('Local image required')
    const im=await image(v.image),ref=v.reference?await image(v.reference):null
    if(!get('board'))return
    reset()
    base.getContext('2d').drawImage(im,0,0);cacheBase=null
    if(ref){reference=layer();reference.getContext('2d').drawImage(ref,0,0)}
    get('title').value=v.title;get('course').value=v.course
    get('mode').value=mode=v.view||'hide'
    render();window.scrollTo(0,0)
  }catch{toast('无法打开该绘图版本。')}
}
async function store(){
  const created=Date.now(),id=uid(),title=get('title').value.trim()||'Sketch '+day(created)
  db.drawings.push({id,created,title,course:get('course').value,image:flatten().toDataURL(),reference:reference?.toDataURL()||'',view:mode})
  dirty=false;status();list()
  if(await save())toast('已保存新版本')
}
function print(){
  const d=document.createElement('div')
  d.id='paperPrint'
  d.innerHTML='<h2>'+esc(get('title').value||'Synapse')+'</h2><img style="max-width:100%" src="'+canvas.toDataURL()+'">'
  document.body.appendChild(d);document.body.classList.add('printOnly')
  window.addEventListener('afterprint',()=>{document.body.classList.remove('printOnly');d.remove()},{once:true})
  window.print()
}
function card(){
  const last=[...ops].reverse().find(op=>op.type==='mask'||op.type==='clear')
  if(!reference||last?.type!=='mask')return toast('请先上传参考图并用矩形遮挡标签。')
  const course=get('course').value
  if(!course)return toast('请先选择课程。')
  const [a,b]=last.p[0],[c,d]=last.p.at(-1)
  const coord=(x,m)=>Math.max(0,Math.min(100,Math.round(100*x/m)))
  const x=coord(Math.min(a,c),W),y=coord(Math.min(b,d),H)
  const width=coord(Math.max(a,c),W)-x,height=coord(Math.max(b,d),H)-y
  if(!width||!height)return toast('遮挡区域太小，请重新绘制。')
  const mask=[x,y,width,height].join(',')
  const front=(get('title').value.trim()||'Diagram')+' · Identify the hidden label.'
  if(db.cards.some(v=>v.front===front&&v.course===course&&v.mask===mask)&&!confirm('发现同名同位置的遮挡卡，仍要继续吗？'))return
  const obj={id:uid(),created:Date.now(),course,type:'Image',front,back:'Compare your answer with the unmasked reference.',image:reference.toDataURL(),mask,source:'Drawing studio',paused:false,star:false}
  db.cards.push(obj);save();toast('已生成遮挡图卡，可在卡片管理编辑。')
}
window.SK={confirmReset,open,store,print,card,
  png(){canvas.toBlob(blob=>download('Synapse-'+day()+'.png',blob,'image/png'))},
  remove(id){if(confirmReset())removeItem('drawings',id)},
  undo(){if(ops.length){redo.push(ops.pop());dirty=true;render()}},
  redo(){if(redo.length){ops.push(redo.pop());dirty=true;render()}},
  clear(){ops.push({type:'clear'});redo=[];dirty=true;render()},
  drop(){reference=null;get('img').value='';get('mode').value=mode='hide';dirty=true;render()},
  fresh(){if(confirmReset())reset()}
}
window.drawPage=drawPage
})()
