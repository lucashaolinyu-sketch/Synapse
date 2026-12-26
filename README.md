# Synapse · 学期学习工作台

一套可以在浏览器使用的个人复习工具。按讲次整理课件、知识点、题目和卡片，跟踪错题、写作版本、练习和复习日期。适合离线运行，也可以发布到 GitHub Pages。

**先打开 [docs/index.html](docs/index.html)。** 如果正在 GitHub 浏览代码，请先下载并解压仓库后在浏览器中打开这个文件，或者使用已发布的 Pages 网址。无需安装 Python、Node 或申请 API 密钥即可进行日常练习。

## 第一次打开

- **已有个人版**　先在原应用的「数据与设置」下载「完整 JSON 备份」。然后在空白 Web 版首页选择「导入已有备份」，在「恢复 / 载入数据库」选择备份并核对数量，确认后刷新看记录是否仍在。
- **两边都有数据**　两边分别备份，使用「跨设备合并」，不要直接恢复。相同编号的正文冲突优先保留本机版本。检查冲突列表后再确认。
- **新学期从零开始**　点击「创建课程」，填写固定编号（如 BIO101）、课程名称、学分及考试占比，确定考试日后再录入日期。进入「学习计划 → 学习节奏与课表」添加固定上课时间。
- **不依赖账号**　Web 版默认空库。仓库不包含个人课程、题库、原卷、私人备份或 API 凭证。换浏览器、设备、域名或站点路径后可能会打开另一个库。请在切换前备份。文件版和网站版不会自动交换数据。

## 每节课后怎么更新

1. 在首页「课后更新」选择课程，讲次统一用 `W01 L01 · Cell signalling` 这样的格式。同一讲沿用同一名称。课件改版时另存新文件名，例如加上 `rev2`。
2. 点击「整理知识点」，在 AI 学伴加载本人有权使用的 PDF、PPTX 或 TXT。逐批对照原文件，文字提取不能覆盖所有图、扫描页与公式。原始材料只在当前页面暂存。
3. 检查提示词，在 Claude 或 ChatGPT 网页粘贴，将返回的 JSON 数组复制到「带回学习结果」。预览并核对课程、讲次、页码、事实与来源，确认导入。网络模型会接收你主动发出的内容。
4. 同一批内容可在 AI 学伴中切换到「PPT → Questions」和「教材 → Cards」。先保存回复，再切换。核对分值和知识点，避免没有依据的自动关联。每批最多五页，选择「下一批」继续。
5. 回到首页点「逐页核对」。页码已关联仅表示该页至少关联过一个知识点。对照大纲、课件、教材和历年考试检查遗漏，尤其是图注、小节和只讲过一次的细节。题库练习可以按 Lecture 筛选。
6. 填错一题时在「题目管理」编辑原记录，保留编号和练习历史。批量导入默认跳过重复题，不会覆盖旧答案。AI 练习不会被标为真题。
7. 每周在「数据与设置」下载完整 JSON，存放在仓库外自己的文件夹中。课程数据变更无需修改代码或提交 Git。

## 上传到 GitHub

建议先用私有仓库存放代码。新建仓库时可先通过 [GitHub 新建仓库](https://github.com/new) 选择名称和可见性。已有仓库中可用 **Add file → Upload files**。把解压后 synapse 文件夹里的内容拖到仓库根目录，提交前检查文件列表。根目录应直接显示 `docs`、`src`、`tests`、`README.md`、`build.py`。请勿上传 ZIP 本身或旧个人版文件。隐藏的 .gitignore 建议一起提交。

如果希望用网址打开，进入 **Settings → Pages → Deploy from a branch**，选择 **main**（或实际默认分支）和 **/docs**，点击 **Save**。待发布完成，使用 Pages 页面给出的网址。GitHub Free 个人账号需公开仓库才能启用 Pages。即便仓库为私有，站点也可能公开。只想自己学习可以一直离线用，无需启用 Pages。

GitHub Pages 提供静态文件。网页 AI 可用，Python 模型代理需在本机运行。不要把密钥嵌入静态页。只在自己维护且信任的站点导入学习备份，建议个人资料始终留在本地版。浏览器内的数据库不会被 GitHub 自动备份或同步。请勿依赖 .gitignore 拦截网页手动上传。

## 修改功能后怎么更新

改动源码前先导出学习库。修改 src 后在项目根目录执行以下命令，重新生成 docs。也可以在 Mac 上双击 Rebuild.command。

```sh
python3 build.py
```

有 Node.js 24 和 Python 3 时，可运行独立测试。无需安装 npm 依赖。

```sh
node tests/check.cjs
python3 -B tests/test_api.py
```

打开 docs/index.html 验证功能，提交 src 和 docs 的相应变更。若已设置分支发布，推送后等待 Pages 更新并刷新原网址。更改课程内容不需要此步骤。不要在 docs 目录放备份、讲义、原卷或其他个人文件。网页显示异常时，先保留旧数据，不要清除网站存储。

| 位置 | 用途 |
| --- | --- |
| docs/ | 已构建的网页、图标、离线缓存脚本 |
| src/semester.js | 空库欢迎页和课后更新 |
| src/assistant.js、src/materials.js | AI 任务、文件提取与讲次记录 |
| src/core.js、src/transfer.js、src/bridge.js | 本地存储、备份、恢复和合并 |
| src/server.py | 可选的 Python 本机服务，运行 python3 src/server.py |
| tests/ | 逻辑模拟与接口模拟，不需要真实密钥 |

本地服务使用环境变量 SYNAPSE_ENDPOINT、SYNAPSE_MODEL 及可选的 SYNAPSE_KEY。只在本机终端设置，不写入仓库。两个网页同时写同一库时可能触发冲突保护，看到告警请先分别备份。实时设备配对为实验功能，完整迁移请用 JSON。

## 第三方组件与说明

JSZip、pako、PDF.js 的许可文本随源码保留在 src 下，并嵌入生成的网页。仓库没有为自有代码另行指定开源许可证。请在决定开放授权时自行选择适当许可。

- [GitHub 官方上传说明](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
- [GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
