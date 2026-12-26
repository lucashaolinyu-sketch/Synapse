// The web edition ships without a personal database. Import a backup in the browser.
function welcomeStudy(){
 show(`<div class="stack setup">
 <section class="hero focus"><div><p class="eyebrow">SYNAPSE　/　STUDY</p>
 <h1>开始新学期</h1><p>导入进度，或创建一门课程。添加作业后，首页会按截止日和练习记录更新待办。</p>
 <button class="primary" onclick="go('data')">导入已有备份</button> <button onclick="edit('courses')">＋ 创建课程</button></div>
 <svg class="helix" viewBox="0 0 360 200" aria-hidden="true">${Array.from({length:24},(_,i)=>{
 const h=65*Math.sin(i*.26),x=i*14+12
 return '<path d="M'+x+' '+(100-h)+'v'+2*h+'" stroke="currentColor" opacity=".3"/><circle cx="'+x+'" cy="'+(100-h)+'" r="5" fill="#426dcc"/><circle cx="'+x+'" cy="'+(100+h)+'" r="5" fill="#35a48e"/>'
 }).join('')}</svg></section>
 <div class="grid"><article class="panel"><h2>从旧版本迁移</h2><p>在原来的网页里选择「数据与设置 → 完整 JSON 备份」。在这里选择「恢复 / 载入数据库」，预览后确认。切换设备或网址时，分别备份再合并。</p></article>
 <article class="panel"><h2>新建第一门课</h2><p>填写固定课程编号和课程名称。首页会出现「课后更新」，可以按讲次添加课件、知识点、题目和复习卡片。</p></article></div>
 <small>学习记录保存在当前浏览器。请将备份存到个人文件夹，勿上传到代码仓库。页面本身不提供云端账号。</small></div>`)
}
function semesterPanel(){
 return `<section class="panel stack lecture"><div class="between"><div><h2>课后更新</h2><small>同一份课件沿用同一讲次。修订版可在名称后加版本号。</small></div><button onclick="backup()">完整 JSON 备份</button></div>
 <div class="grid"><label class="field">课程<select id="termCourse">${courseOptions(db.settings.lastCourse)}</select></label>
 <label class="field">讲次或主题<input id="termLecture" maxlength="160" placeholder="W01 L01 · Cell signalling"></label></div>
 <div class="row"><button class="primary" onclick="openLecture('points')">整理知识点</button><button onclick="openLecture('questions')">生成练习题</button><button onclick="openLecture('cards')">制作卡片</button><button onclick="IP.filter('course',el('termCourse').value);go('past')">逐页核对</button></div>
 <small>以上前三项会打开 AI 学伴。先选择文件并核对文字，再复制提示词给 AI。导入结果时会保留讲次。</small></section>`
}
function openLecture(kind){
 const course=el('termCourse').value,lecture=el('termLecture').value.trim()
 if(!by('courses',course))return toast('请先选择课程')
 if(!lecture){el('termLecture').focus();return toast('请填写讲次或主题')}
 if((aiDraft.context||aiDraft.modelOut)&&!confirm('开始新一轮任务会替换 AI 学伴内的暂存材料与回复。已保存需要的内容吗？'))return
 material=null;apiSession=[]
 db.settings.lastCourse=course
 aiDraft={provider:aiDraft.provider,aid:String(prompts.findIndex(p=>p[2]===kind)),aic:course,lectureLabel:lecture,context:'',modelOut:''}
 save();go('ai')
}
