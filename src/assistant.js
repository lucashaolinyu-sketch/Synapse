
const prompts=[
 ['PPT → Questions','按幻灯片页码逐页抽取可考概念，出英文练习题。每题写明页码，列出无法读取的页，不跳过只有一页出现的内容。','questions'],
 ['教材 → Cards','把教材段落拆成单一检索目标，每张正面仅一个问题，背面先英文答案再中文解释。避免照抄原文。','cards'],
 ['错题变式','识别我错在概念还是推理，针对同一知识点改变情境和数据，生成三道新题，不得冒充真题。','questions'],
 ['追问薄弱点','阅读我的答案，每轮只用英文追问一个遗漏的推理环节。等我回答后，用中文给最小提示。'],
 ['Essay 反馈','按科学准确性、相关性、深度、批判性、结构、证据、学术英语、术语和时间管理逐维反馈。引用我的原句说明理由和不确定性，不能评估的维度留空。非学校评分。'],
 ['苏格拉底提问','先让我预测结果。一次只问一个英文问题，等我解释后再用中文提示矛盾，逐步让我修正。'],
 ['模拟口试','扮演本课程口试老师，先问定义，再追问机制、证据和局限。每轮等我作答后才继续，末尾总结英文表达。'],
 ['费曼训练','让我先用简单语言向新生解释，再指出解释中一个术语堆砌或逻辑跳跃，要求我重述后才展示参考表达。'],
 ['分层机制讲解','先用类比，指出类比失效之处，再用三至五步因果链解释机制。最后让我预测改变一个变量的结果。'],
 ['复习建议','仅依据附上的真实学习记录，按薄弱环节和考试日期安排复习。按提供的可用时间安排，缺失数据请指出。'],
 ['发现关联','根据现有知识点，提出跨课程的机制联系。每条注明两个原始编号、理由、证据强度和可能误解。不要凭空编造编号。'],
 ['核对覆盖','逐页对照所附大纲、PPT、教材与真题，输出页码、概念、已练编号和缺口。先保证全覆盖再排序，缺材料注明无法核对，历史频率不等于预测概率。'],
 ['课件 → 知识点','逐页提取每个可考概念，提供英文名称、中文名称、英文定义、中文机制解释，保留原始页码。不得因篇幅少而省略。','points'],
]

const destinations={'ChatGPT':'https://chatgpt.com/','Claude':'https://claude.ai/new','Gemini':'https://gemini.google.com/app','DeepSeek':'https://chat.deepseek.com/','其他 AI / 本地模型':''}
let aiDraft={}
function rememberAI(){
 if(!el('aid'))return
 for(let k of ['aid','aic','context','prompttext','modelOut','provider','lectureLabel'])aiDraft[k]=el(k).value
}
function assistantPage(){
 show(`<div class="stack aiSpace"><div class="between"><div><p class="eyebrow">STUDY STUDIO</p><h1>AI 学伴</h1></div><button onclick="aiHelp()">使用指南　↗</button></div>
 <div class="providerBar"><div><b>选择常用 AI</b><div class="muted">只切换网页入口。复制后自行粘贴，资料不会自动发送。</div></div><select id="provider" aria-label="常用 AI" onchange="providerChange()">${opts(Object.keys(destinations),aiDraft.provider||'Claude')}</select></div>
 <div class="grid studio"><section class="panel stack"><h2><i>1</i> 准备学习材料</h2><label class="field">学习任务<select id="aid" onchange="el('modelOut').value='';compose()">${prompts.map(([n],i)=>`<option value="${i}">${n}</option>`).join('')}</select></label><label class="field">课程<select id="aic" onchange="switchSubject()">${courseOptions()}</select></label>
 ${materialPanel()}<label class="field">讲次或主题 · 随题卡保存<input id="lectureLabel" placeholder="W01 L01 · Cell signalling" oninput="compose()"></label><label class="field">原文或你的回答<textarea rows="7" id="context" placeholder="粘贴课件原文、错题或 Essay，也可以在 AI 网页中自行附上 PDF。" oninput="compose()"></textarea></label>
 <div class="row"><button onclick="addContext()">＋ 最近作答与知识点</button><button class="link" onclick="el('context').value='';material=null;apiSession=[];compose()">清空材料</button></div></section>
 <section class="panel stack"><h2><i>2</i> 复制到 AI</h2><label class="field">可编辑提示词<textarea rows="12" id="prompttext" oninput="rememberAI()"></textarea></label><div class="row"><button class="primary" onclick="copyPrompt()">复制提示词</button><a id="openAI" target="_blank" rel="noopener noreferrer"></a></div>
 ${location.origin==='http://127.0.0.1:8765'?'<button onclick="askModel(this)">发送到启动器配置的模型</button><small>此按钮使用启动器的端点，与上方网页选择无关。确认后才发送。</small>':'<small>可以使用任何支持文本对话的模型，无需 API 密钥。</small>'}</section></div>
 <section class="panel stack"><div class="between"><h2><i>3</i> 带回学习结果</h2><small id="outHint"></small></div><textarea id="modelOut" rows="5" oninput="rememberAI()" placeholder="粘贴 AI 回复。题目和卡片使用 JSON 数组，普通反馈可下载为文本。"></textarea><div class="row"><button class="primary" id="previewAI" onclick="importAI()">预览导入</button><button onclick="saveFeedback()">下载反馈文本</button><button class="link" onclick="el('modelOut').value='';rememberAI()">清空回复</button></div></section>
 ${location.origin==='http://127.0.0.1:8765'?'<div class="row"><input style="flex:1" id="replyToAI" placeholder="输入下一轮问题或你的回答"><button onclick="askModel(this,true)">继续对话</button><button onclick="apiSession=[];toast(\'对话上下文已清空\')">清空上下文</button></div>':''}<small>输入暂留在本次页面内，刷新后会清空。请核实 AI 的答案、出处和页码。外部服务可能收费。</small></div>`)
 let prev={...aiDraft}
 for(let k of ['aid','aic','context','modelOut','lectureLabel'])if(prev[k]!=null&&(k!=='aic'||by('courses',prev[k])))el(k).value=prev[k]
 compose();if(prev.prompttext&&prev.aic===el('aic').value)el('prompttext').value=prev.prompttext;providerChange()
}
function providerChange(){
 let name=el('provider').value,a=el('openAI')
 a.href=destinations[name]||'#';a.hidden=!destinations[name];a.textContent='打开 '+name+' ↗';rememberAI()
}
function saveFeedback(){
 if(!el('modelOut').value.trim())return toast('请先粘贴回复')
 download('Synapse-'+day()+'-feedback.txt',el('modelOut').value)
}
function aiHelp(){
 popup('用任意 AI 学习',`<div class="stack"><b>制作题目或卡片</b><p>选择“PPT → Questions”或“教材 → Cards”和课程，粘贴一小段原文。点击复制提示词，再点打开网页，把提示词粘贴发送。使用其他 AI 时自行切换应用。</p><p>复制回复中从 [ 到 ] 的完整数组，回到第 3 步预览。确认题干、答案、课程和来源后才导入。题目在题目管理里，卡片在卡片管理里。</p><b>口试和写作</b><p>在同一 AI 对话里逐轮回答。普通反馈不用强行导入，粘贴到第 3 步后可下载文本。</p><b>隐私</b><p>网页选择不会更改 API 服务。不要粘贴密钥、患者信息或未经许可的材料。切换任务会重建提示词并清空回复，先保存修改和回复。</p></div>`)
}

function addContext(){
 let c=el('aic').value
 let a=db.attempts.filter(x=>by('questions',x.q)?.course===c).slice(-10).map(x=>[day(x.at),by('questions',x.q).prompt,x.answer,x.score,x.reason])
 el('context').value+='\n'+JSON.stringify({exam:by('courses',c)?.exam,points:db.points.filter(x=>x.course===c).map(p=>[p.id,p.name]),attempts:a},null,2);compose()
}
async function copyPrompt(){let t=el('prompttext');t.select();try{await navigator.clipboard.writeText(t.value);toast('已复制')}catch{toast(document.execCommand('copy')?'已复制':'已选中，请手动复制')}}
function paperCards(id){
 let p=by('papers',id),rows=[]
 for(let k of ['words','phrases','expressions','research'])for(let line of (p[k]||'').split('\n').filter(Boolean)){
 let [front,...rest]=line.split('|')
 rows.push({front:front.trim(),back:rest.join('|').trim()||(k==='research'?p.results:'')||p.reflection||p.title,source:p.doi||p.title,type:'Q&A'})
 }
 if(!rows.length)return toast('请先添加词汇或句型，每行使用英文 | 释义')
 popup('选择目标课程',`<select id="importCourse">${courseOptions()}</select> <button id="generate">预览词卡</button>`)
 el('generate').onclick=()=>propose('cards',rows)
}

