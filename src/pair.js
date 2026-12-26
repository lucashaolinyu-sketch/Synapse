// Optional, explicitly paired progress-only replication. No relay or signalling server.
const PeerStudy=(()=>{
 let peer=null,channel=null,offer='',status='尚未连接',sent=new Set(),pending=[],count=0,miss=0
 const syncKeys=['id','q','card','at','created','seconds','rating','first','correct','score','demo','due','srs']
 const clean=x=>{
  let out=Object.fromEntries(syncKeys.filter(k=>x[k]!=null).map(k=>[k,x[k]]))
  if(x.reason==='猜对但没有真正掌握')out.reason=x.reason
  if(x.srs)out.srs=Object.fromEntries(['last','difficulty','stability','reps','lapses'].map(k=>[k,x.srs[k]]))
  return out
 }
 function announce(s){
  if(s)status=s
  const box=el('peerState');if(box)box.textContent=status+' · 已接收 '+count+' 条 · 本机无对应题卡 '+miss+' 条'
  if(el('peerMine'))el('peerMine').value=offer
 }
 function stop(){
  const p=peer;peer=null;channel=null;p?.close();offer='';sent.clear();pending=[];count=miss=0;announce('已断开')
 }
 function panel(){
  return `<details class="panel"><summary>同网双机进度同步 · 实验功能</summary><div class="stack"><p id="peerState">${esc(status)} · 已接收 ${count} 条</p><p>仅连接自己的设备。两端先导入同一份备份。配对后会持续交换题卡编号、作答时间、分数和复习状态，不传题干、作答正文、笔记或图片。不要公开配对文本，其中可能包含网络地址。</p>
  <div class="row"><button onclick="PeerStudy.start()">A · 创建邀请</button><button onclick="PeerStudy.stop()">断开</button></div>
  <label class="field">收到的配对文本<textarea id="peerOther" placeholder="B 粘贴 A 的邀请；A 粘贴 B 的答复"></textarea></label>
  <div class="row"><button onclick="PeerStudy.join()">B · 接受并生成答复</button><button onclick="PeerStudy.finish()">A · 确认答复</button></div>
  <label class="field">本机生成的文本 · 只发给另一台自己的设备<textarea readonly id="peerMine" onclick="this.select()">${esc(offer)}</textarea></label><small>仅在两端页面打开且连通时有效，刷新后需重新配对。网络隔离或浏览器限制时请用 JSON 合并。</small></div></details>`
 }
 function sync(){
  if(!channel||channel.readyState!=='open'||channel.bufferedAmount>300000)return
  let batch=[]
  for(let x of [...db.reviews,...db.attempts]){
   if(sent.has(x.id))continue
   sent.add(x.id);if(!x.srs||!x.due)continue;batch.push(clean(x))
   if(batch.length===20){channel.send(JSON.stringify(batch));batch=[];if(channel.bufferedAmount>300000)break}
  }
  if(batch.length)channel.send(JSON.stringify(batch))
 }
 function receive(list){
  if(!Array.isArray(list)||list.length>20)throw Error()
  let rows=[],seen=new Set([...db.attempts,...db.reviews].map(x=>x.id))
  for(let value of list){
   let a=clean(value),key=a.q?'questions':'cards',id=a.q||a.card
   if(!validID(a.id)||!validID(id)||!!a.q===!!a.card||![a.at,a.seconds,a.due,a.srs?.stability,a.srs?.last,a.srs?.difficulty].every(Number.isFinite)||a.seconds<0||isNaN(new Date(a.at).getTime())||isNaN(new Date(a.due).getTime())||isNaN(new Date(a.srs.last).getTime())||a.srs.stability<=0||![1,2,3,4].includes(a.rating)||a.q&&(typeof a.correct!=='boolean'||!Number.isFinite(a.score)||a.score<0||a.score>100))throw Error()
   if(seen.has(a.id))continue
   let item=by(key,id)
   if(!item){miss++;continue}
   seen.add(a.id);rows.push([a,item])
  }
  for(const [a,item] of rows){
   sent.add(a.id);a.peerCopy=true
   db[a.q?'attempts':'reviews'].push(a)
   if(!item.srs||item.srs.last<a.srs.last)Object.assign(item,{srs:a.srs,due:a.due})
  }
  if(rows.length){
   count+=rows.length
   for(const k of ['attempts','reviews'])db[k].sort((a,b)=>a.at-b.at)
   save();if(route==='home'&&!window.sessionActive&&!el('modal').open)home()
  }
  announce()
 }
 function bind(ch,p){
  if(peer!==p)return
  channel=ch;ch.bufferedAmountLowThreshold=80000;ch.onbufferedamountlow=sync
  ch.onopen=()=>{if(channel===ch){announce('已连接 · 进度同步中');sync()}}
  ch.onclose=()=>{if(channel===ch)announce('连接已关闭')}
  ch.onmessage=e=>{if(channel===ch)try{receive(JSON.parse(e.data))}catch{announce('收到不兼容记录，已停止');ch.close()}}
 }
 async function setup(remote){
  if(!window.RTCPeerConnection)return toast('当前浏览器不可用，请用 JSON 合并')
  if(!confirm('仅与本人另一台设备配对。连接后自动交换已有和新增的复习进度，继续吗？'))return
  stop()
  const p=peer=new RTCPeerConnection({iceServers:[]})
  p.onconnectionstatechange=()=>{if(p===peer&&['failed','disconnected'].includes(p.connectionState))announce('连接中断，请改用 JSON 或重新配对')}
  try{
   if(remote){
    const desc=JSON.parse(remote);if(desc.type!=='offer')throw Error()
    p.ondatachannel=e=>bind(e.channel,p)
    await p.setRemoteDescription(desc)
   }else bind(p.createDataChannel('progress'),p)
   await p.setLocalDescription(remote?await p.createAnswer():await p.createOffer())
   const ready=()=>{if(p===peer){offer=JSON.stringify(p.localDescription);announce(remote?'答复已生成，复制给 A':'邀请已生成，复制给 B')}}
   if(p.iceGatheringState==='complete')ready()
   else{announce('正在生成…');p.onicegatheringstatechange=()=>{if(p.iceGatheringState==='complete')ready()}}
  }catch{stop();announce('配对失败，请重新生成邀请')}
 }
 return {panel,stop,sync,start:()=>setup(''),join:()=>{const v=el('peerOther').value.trim();if(v)setup(v);else toast('请粘贴邀请')},async finish(){
  try{const desc=JSON.parse(el('peerOther').value);if(desc.type!=='answer')throw Error();await peer.setRemoteDescription(desc);announce('正在连接…')}catch{toast('请检查答复，先由 A 创建邀请')}
 }}
})()
