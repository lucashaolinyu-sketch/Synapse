<p align="center">
  <img src="docs/icon-192.png" width="72" height="72" alt="Synapse">
</p>

<h1 align="center">Synapse</h1>

<p align="center">
  <strong>An offline study planner that brings missed questions back when they’re due.</strong><br>
  一款能离线使用的学习计划工具。错题到期再练，作业顺延也记得原来的截止日。
</p>

<p align="center">
  <a href="https://github.com/lucashaolinyu-sketch/Synapse/archive/refs/heads/main.zip"><strong>Download ZIP · 下载使用</strong></a>　·　
  <a href="#english">English</a>　·　
  <a href="#中文指南">中文指南</a>　·　
  <a href="https://github.com/lucashaolinyu-sketch/Synapse/issues">Feedback · 反馈</a>
</p>

<p align="center">
  v1.4　·　Chinese interface / 中文界面　·　No account or API key needed / 无需注册或密钥
</p>
> Built with AI coding tools, based on my own study needs.
>
> 由 AI 编程工具构建，源于我自己的学习需求。
## English

**What should I study tonight?** Open Synapse to see which assignments are due, which flashcards are ready and which questions you got wrong or guessed. You can trace a question back to its lecture and check whether you covered the slides that matter for your exam.

### Try it with one assignment

1. [Download the ZIP](https://github.com/lucashaolinyu-sketch/Synapse/archive/refs/heads/main.zip), unzip it and open `docs/index.html` in your browser. The app starts empty. No installation is required.
2. Select **创建课程** (Create course) and add a course such as `BIO101`.
3. Go to **学习计划 → ＋ 添加任务** (Study plan → Add task). Add a 30-minute lab report session for today and set the deadline for tomorrow.
4. Open **今日概览** (Today). You’ll see the report and its deadline. Mark it complete in the planner and the reminder disappears. You can undo that action.

If you miss the session, Synapse looks for time to reschedule it. **The submission deadline stays fixed.**

| What you want to do | Where to start |
| --- | --- |
| Practice active recall | **题库练习** lets you filter by lecture. **错题本** tracks mistakes and lucky guesses. Due retries appear in batches of up to eight. |
| Review flashcards | **间隔复习** uses FSRS-6 to schedule cards from your ratings, with daily limits for new cards and reviews. |
| Find gaps before an exam | **历年真题** lets you compare past questions with your notes and check slide coverage page by page. |
| Fit study around classes | **学习计划** lets you block out class times, adjust your workload and export the schedule as an ICS calendar. |
| Practice longer answers | Use **Essay 写作** to keep drafts and **绘图训练** to practice diagrams. |

<details>
<summary><strong>From slides to practice questions · Optional AI workflow</strong></summary>

On the home screen, choose **课后更新** and give the lecture a stable name, such as `W01 L01 · Cell signalling`. Open **生成练习题** or **制作卡片** and load a PDF, PPTX or TXT file you have permission to use. Synapse extracts text locally in batches of up to five pages. Check diagrams, equations and scanned pages against the original.

Review the prompt before sharing it with ChatGPT or Claude. Paste the returned JSON array into **带回学习结果** and verify answers, page references and topic links before importing. Save each response before switching batches. AI-generated practice is kept separate from past exam questions.

The external service receives what you send it. You can also write your own questions and skip AI entirely.

</details>

<details>
<summary><strong>How updates, backups and upgrades work</strong></summary>

- The dashboard shows overdue assignments and deadlines for the next seven calendar days, including today. Tasks that don’t fit stay visible in the planner. A calendar export captures the current schedule.
- The app recalculates when you open the dashboard or planner. While idle on the dashboard or today’s plan, it checks for newly due items every minute. It doesn’t send background alerts, read Gmail or connect to Blackboard.
- Records stay in this browser. Export a full JSON backup under **数据与设置 → 完整 JSON 备份** before upgrading, clearing browser data or switching devices. Keep it outside this public repository.
- Upgrading from v1.3? Check your course and question counts first. Restore a backup only into an empty library. If both copies contain work, back up each one and use **跨设备合并** (Merge across devices). Review conflicts before confirming. Old tasks have no deadline until you add one.

</details>

**If Synapse helped you catch a missed topic or deadline, give it a ⭐ Star on GitHub.** [Tell me what you were studying](https://github.com/lucashaolinyu-sketch/Synapse/issues/new) and what you’d like to see next.

## 中文指南

**今晚先复习什么？** 打开 Synapse 首页，就能看到快到期的作业、该复习的卡片，以及上次答错或猜对的题。考前还能按讲次回到课件，结合历年真题，逐页检查复习遗漏。

### 用一份作业试试

1. [下载 ZIP 压缩包](https://github.com/lucashaolinyu-sketch/Synapse/archive/refs/heads/main.zip)，解压后用浏览器打开 `docs/index.html`。首次打开是空库，无需安装软件。
2. 点击 **创建课程**，例如填写课程编号 `BIO101`，再填课程名称。
3. 进入 **学习计划 → ＋ 添加任务**，添加一项“写实验报告”，计划今天做 30 分钟，截止日期选明天。
4. 回到 **今日概览**，就能看到这份报告和“明天截止”的提醒。在计划里点 **完成**，提醒会消失。误点可以撤回。

如果今天没写完，Synapse 会尝试在后续日期补排。**学习时间可以顺延，交作业的截止日保持不变。**

| 你想做什么 | 从哪里开始 |
| --- | --- |
| 练习主动回忆 | 在 **题库练习** 按讲次选题。**错题本** 收录答错和标记为猜对的题，到期后每批最多重练 8 道。 |
| 记住容易忘的概念 | **间隔复习** 根据你的卡片评分，用 FSRS-6 安排下次复习。每天可分别限制新卡量和复习量。 |
| 考前查漏补缺 | 在 **历年真题** 对照课件、大纲、教材和往年考题，逐页核对知识点。 |
| 绕开上课时间 | 在 **学习计划 → 学习节奏与课表** 录入固定课表，调整当天学习量，也可以导出 ICS 日历。 |
| 练习长答案和画图 | 在 **Essay 写作** 保留不同版本的草稿，用 **绘图训练** 练习默画结构图。 |

<details>
<summary><strong>如何用课件生成练习题和卡片（可选）</strong></summary>

1. 在首页 **课后更新** 选择课程，同一讲沿用固定名称，例如 `W01 L01 · Cell signalling`。修订课件可在文件名末尾加上 `rev2`。
2. 选择 **整理知识点**、**生成练习题** 或 **制作卡片**，加载有权使用的 PDF、PPTX 或 TXT。应用在本机提取文字，每批最多 5 页。图表、公式和扫描页需要对照原文件。
3. 检查提示词后再发给 ChatGPT 或 Claude。将回复里的 JSON 数组粘贴到 **带回学习结果**，预览并核对答案、讲次、页码和来源。切换批次前先保存回复。
4. 回到 **逐页核对**，检查图注、小节和容易略过的细节。已关联页码只表示该页至少记录了一个知识点。AI 练习题与历年真题分开管理。
5. 发现题目有误时，在 **题目管理** 编辑原记录，可以保留练习历史。批量导入默认跳过重复题。

外部模型会收到你主动发送的内容。你也可以全程手动录题，离线复习。

</details>

<details>
<summary><strong>动态更新、备份与旧版迁移</strong></summary>

- 首页显示已逾期和从今天起 7 天内待交的任务。时间不够的任务保留在 **待顺延**。导出的 ICS 记录当前学习时段，说明中保留作业截止日期。
- 进入首页或计划时重新计算。停留在首页或今天的计划时，空闲状态下每分钟检查一次。作答或编辑时暂缓刷新。关闭页面后没有后台推送，也不会读取 Gmail 或 Blackboard。
- 学习记录保存在当前浏览器。建议每周及升级、换设备、清理浏览器数据前，进入 **数据与设置 → 完整 JSON 备份**。备份、课件和密钥请保存在公开仓库之外。
- 从 v1.3 升级时，先核对课程和题目数量。有记录就不用重复导入。空库可选择 **导入已有备份 → 恢复 / 载入数据库**。两边都有进度时，先分别备份，再用 **跨设备合并** 并核对冲突。旧任务的截止日期默认为空。

</details>

**如果 Synapse 帮你发现了漏复习的知识点，或记住了一次截止日期，欢迎点右上角的 ⭐ Star。** 也欢迎[在 Issues 留言](https://github.com/lucashaolinyu-sketch/Synapse/issues/new)，告诉我你用它学什么、还希望增加哪些功能。

## Development · 开发说明

Edit the source in `src/`, then rebuild `docs/` from the project root. Run the tests with Python 3 and Node.js 24. No npm dependencies are required.

修改 `src/` 后，在项目根目录运行以下命令重新构建并测试。需要 Python 3 和 Node.js 24，无需安装 npm 依赖。

```sh
python3 build.py
node tests/check.cjs
python3 -B tests/test_api.py
```

| Path · 路径 | Purpose · 用途 |
| --- | --- |
| `docs/index.html` | Ready-to-use browser app · 可直接打开的网页版 |
| `src/semester.js` | Course setup and lecture workflow · 开学与课后更新 |
| `src/insights.js` | Planner, deadlines, analytics and ICS export · 排程、截止提醒、分析与日历导出 |
| `src/review.js` | Review scheduling and practice · 间隔复习与练习 |
| `src/assistant.js`, `src/materials.js` | Optional AI prompts and text extraction · 可选的 AI 提示词与文字提取 |
| `src/core.js`, `src/transfer.js`, `src/bridge.js` | Local storage, backup and merge · 本地存储、备份与合并 |
| `src/server.py` | Optional local model proxy · 可选的本机模型代理 |

For the optional proxy, set `SYNAPSE_ENDPOINT`, `SYNAPSE_MODEL` and, if needed, `SYNAPSE_KEY` locally. Run `python3 src/server.py`. Never commit credentials or personal study data.

如使用模型代理，请仅在本机设置上述环境变量，再运行 `python3 src/server.py`。Mac 用户也可用 `zsh Rebuild.command` 重新构建。请勿提交凭证或个人学习资料。

### Third-party notices · 第三方组件

License notices for JSZip, pako and PDF.js are included in `src/` and the built app. No separate open-source license has been specified for Synapse’s own code.

JSZip、pako 和 PDF.js 的许可文本随源码和构建版本保留。Synapse 自有代码尚未指定开源许可证。
