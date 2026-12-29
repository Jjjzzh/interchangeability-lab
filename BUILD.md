# 从源码构建互换性研习室

从仓库根目录运行命令。只使用应用时，可以直接打开 [docs/index.html](docs/index.html)，无需安装开发依赖。以下流程在 Windows x64、Python 3.10、Node.js 24 和 Chrome 上验证。

## 1. 生成网页

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe tools/build.py
```

生成的 `docs/index.html` 用于 GitHub Pages，`dist/release/StudyRoom-Web.html` 用于离线下载。两份文件字节相同，包含全部图文、题库、脚本和样式。部署时使用 `main` 分支的 `/docs` 目录。

## 2. 检查阅读、测验、计算与打印

```powershell
npm ci
npm test
npm run print
.venv\Scripts\python.exe tools/finish.py
```

Playwright 默认使用本机 Chrome。已安装 Edge 时可先运行 `$env:CHROME_CHANNEL = "msedge"`。生成中文版 PDF 需有可用的中文字体。测试会检查多个视口的页面宽度、题号跳转、错题重练、模拟卷草稿、自动交卷和四类计算器。

排版检查结果在 `dist/metrics.json`，单页测试截图在 `dist/proof/`。合订本和打印包生成在 `dist/release/`。分册保留合订本页码，书签和分册内的跳转会按实际页序重新映射。

## 3. 生成 Android 安装包

下面的准备脚本面向 Windows x64。首次运行需要联网下载 Corretto 17、Android SDK Platform 35 和 Build Tools 35。下载后校验 SHA-256，工具留在本项目的 `android/` 目录。

```powershell
.venv\Scripts\python.exe android/prepare.py
.venv\Scripts\python.exe android/build.py
```

构建脚本将网页封装到 `android/out/StudyRoom-Android.apk`，检查签名、对齐、Android 清单及网页内容一致性。默认在 `android/private/` 下生成本机签名文件，该目录已从 Git 中排除。保留本地签名文件才能用相同签名构建后续更新，请勿将密钥或口令提交到仓库。

已有同样目录结构的工具链时，可设置 `STUDYROOM_ANDROID_HOME` 指向含 `jdk/`、`platform/`、`tools/` 和本地 `private/` 的目录。自行构建的安装包使用独立签名，通常不能覆盖安装发行版。

## 4. 核对发布文件

```powershell
.venv\Scripts\python.exe tools/package_release.py
npm run test:apk
```

脚本检查 92 页合订本、7 份分册、网页和 Android 资源，生成 `dist/release/SHA256SUMS.txt`。离线测试在浏览器中载入 APK 内的网页，并模拟手机视口、离线资源与返回动作。此测试不能替代安卓真机安装验证。

## 修改资料

| 位置 | 内容 |
| --- | --- |
| [study](study/) | 讲义、冲刺练习、公式、例题和模拟卷。每个二级标题对应一页 A4。 |
| [study/exercises](study/exercises/) | 教材习题的分步解答和题图。 |
| [study/figures](study/figures/) | 法兰、套筒、锥孔和阶梯轴的矢量示意图。 |
| [study/quiz.json](study/quiz.json) | 每个主题 4 道单选题。`i` 从 0 开始，`p` 为来源页号。 |
| [web](web/) | 阅读器、练习逻辑、计算器、分享链接和打印样式。 |
| [tools](tools/) | 页面合成、公差表、插图、PDF 书签与打包校验。 |
| [android](android/) | 本地 WebView 容器、资源和构建脚本。 |

新增或移动整页时，还需核对 [网页的章节映射](web/app.js)、[手册索引](tools/guide.py)、[题号索引](tools/book.py) 和测试中的页码。修改完成后重新构建网页，再提交源码与 `docs/index.html`。
