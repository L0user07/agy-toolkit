<div align="center">
  <img src="assets/logo.svg" width="72" height="72" alt="Agy Toolkit Logo" />
  <h1>Agy Toolkit</h1>
  <p><strong>本地优先的 Antigravity 2.0 一体化增强插件</strong></p>
  <p>原生外观与昼夜书卷主题、单 Sidecar 液态玻璃壁纸引擎、实时指标胶囊与用量看板、会话分支编辑、多账号隔离、免 TUN 代理、SSH 与 WSL2 支持</p>
  <!-- plugin-badges:start -->
  <p>
    <a href="https://github.com/L0user07/agy-toolkit"><img src="https://img.shields.io/badge/Version-2.17.2-2563eb" height="20" alt="Version 2.17.2" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16a34a" height="20" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Antigravity-2.33%2B-0f172a" height="20" alt="Antigravity 2.33+" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D22.13-339933" height="20" alt="Node.js >= 22.13" />
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20WSL2-475569" height="20" alt="Platform" />
  </p>
  <!-- plugin-badges:end -->
  <p><strong>简体中文</strong> | <a href="docs/README_ZH_TW.md">繁體中文</a> | <a href="README_EN.md">English</a> | <a href="docs/README_FR.md">Français</a> | <a href="docs/README_JA.md">日本語</a> | <a href="docs/README_KO.md">한국어</a> | <a href="docs/README_DE.md">Deutsch</a> | <a href="docs/README_ES.md">Español</a> | <a href="docs/README_RU.md">Русский</a> | <a href="docs/README_VI.md">Tiếng Việt</a> | <a href="docs/README_PT_BR.md">Português (BR)</a> | <a href="docs/README_TR.md">Türkçe</a></p>
  <p>
    <a href="#核心能力">核心能力</a> |
    <a href="#界面预览">界面预览</a> |
    <a href="#安装与卸载">安装与卸载</a> |
    <a href="#架构与目录">架构与目录</a> |
    <a href="#隐私与本地自治">隐私与本地自治</a> |
    <a href="#开发与测试">开发与测试</a> |
    <a href="#致谢与许可">致谢与许可</a>
  </p>
</div>

<p align="center">
  <img src="docs/images/hero-workspace.png" alt="Agy Toolkit 工作区界面" width="100%" />
</p>

> **设计原则**：通过本机 CDP 调试接口挂载至 Antigravity 2.0，只读解析本地 SQLite 与 JSONL 会话文件，不修改客户端安装包，不依赖外部常驻守护进程，且默认完全断开上游自动更新推送。

---

## 核心能力

### 1. 原生外观面板、昼夜书卷主题与四层字体排版
- **昼夜双模式独立预设**：
  - 白天模式内置 `high-contrast`（高对比暖白）、`claude-clean`（净白）与 `parchment`（复古羊皮纸）三套暖纸色板；
  - 黑夜模式支持 `onyx`（官方碳黑）与 `claude-warm`（暖纸深夜）双预设，可在外观面板一键切换并自动持久化。
- **四层角色字体**：独立配置 `UI`、正文 Markdown、等宽代码块与输入框字体，并兼容 Windows DirectWrite 渲染。
- **交互细节与界面自愈**：内置输入框三态蜡封聚焦外框、防双倍缩放修正，以及冷启动与渲染死锁自愈器（`lib/native-healers.js`）。

### 2. 单 Sidecar 融合版 Wallpaper Prism 液态玻璃引擎
- **零外部进程架构**：将 Wallpaper Prism 引擎（`lib/prism-service.mjs` + `prism/`）直接整合进插件唯一的 `inspector` Sidecar，无需额外独立插件或后台脚本。
- **12 区域光学与可视化编辑**：支持动态视频/静态壁纸与 Steam Workshop 场景扫描、12 个宿主区域毛玻璃光学参数调节、实时区域拾取以及可视化调参编辑器（`lib/prism-visual-editor.mjs`）。
- **金丝雀熔断保护**：注入异常自动触发 Canary 降级关闭皮肤，避免拖垮主界面，并支持旧版 `agy-wallpaper-prism` 配置自动无损迁移。

### 3. 实时指标胶囊、上下文遥测与本地用量看板
- **同行实时指标胶囊**：在输入框旁显示当前上下文窗口占比、缓存命中与压缩次数、生成速度（`tok/s`）、首字延迟（TTFT）、模型与工具耗时及子智能体聚合统计。
- **本地用量与请求看板**：汇总桌面端与 `agy` CLI 用量，提供 53 周热力图、按模型 Token 与参考费用分布、单次请求检索与短间隔异常掉缓存标红。
- **右侧任务进度与额度**：实时解析原生 `update_steps` 任务清单与各模型组剩余额度，支持可折叠收起与窗口未读角标。

### 4. 工作流效率增强与多语种支持
- **会话分支与原位编辑**：支持从任意历史回答分支出完整上下文的新会话（含子智能体历史），或直接原位编辑已发送消息重发。
- **紧凑排版与阶段汇报**：收紧正文行高与间距，在多步工具调用时提供阶段进度汇报并在完成后自动折叠。
- **12 语种界面与中文思考规则**：覆盖侧栏、菜单、设置页与 Swarm 协作面板的界面本地化；可选开启 `nativeThinkingPrompt` 自动同步插件规则文件。
- **实用扩展**：文件链接与右侧文件树右键快捷菜单、工作时 WebGL 输入框流光（默认关闭）、以及基于本地/自定义 API 的可选 Beta 思考翻译与输入预测（默认全部关闭）。

### 5. 多账号隔离、免 TUN 独立代理与远程环境
- **多账号切换（默认关闭）**：借助 Windows 凭据管理器、macOS Keychain 或 Linux Secret Service 本地隔离凭据，不落明文令牌。
- **免 TUN 独立代理（默认关闭）**：仅针对 Antigravity 注入 HTTP/SOCKS5 代理参数与连通性检测，支持强制 HTTP/1.1。
- **SSH 远端与 WSL2**：自动识别远程 SSH 窗口并读取远端会话统计；兼容 Windows 原生 WSL2 模式下的跨系统调试与重启。

---

## 界面预览

<table>
  <tr>
    <th width="50%">上下文窗口与生成速度</th>
    <th width="50%">右侧任务进度与当前额度</th>
  </tr>
  <tr>
    <td>
      <img src="docs/images/card-composer.png" alt="上下文窗口与生成速度" width="100%" />
      <p>实时查看上下文占用、缓存复用、生成速度与可选额度边框。</p>
    </td>
    <td>
      <img src="docs/images/card-overview-panel.png" alt="右侧任务进度与当前额度" width="100%" />
      <p>实时展示任务进度、各步骤耗时与模型组剩余额度。</p>
    </td>
  </tr>
  <tr>
    <th>用量概览（浅色）</th>
    <th>用量概览（深色）</th>
  </tr>
  <tr>
    <td>
      <img src="docs/images/card-dashboard-light.png" alt="用量概览浅色主题" width="100%" />
      <p>按周限额或自定义周期统计请求量、缓存命中率、参考费用与 53 周热力图。</p>
    </td>
    <td>
      <img src="docs/images/card-dashboard-dark.png" alt="用量概览深色主题" width="100%" />
      <p>跟随客户端昼夜模式自动切换，支持多模型耗时与成本对比。</p>
    </td>
  </tr>
  <tr>
    <th>请求记录与缓存异常检测</th>
    <th>多语言、外观与独立代理设置</th>
  </tr>
  <tr>
    <td>
      <img src="docs/images/card-requests.png" alt="请求记录与缓存异常" width="100%" />
      <p>按账号、模型、状态检索请求，自动标出短间隔异常掉缓存记录。</p>
    </td>
    <td>
      <img src="docs/images/card-proxy.png" alt="免 TUN 独立代理与设置" width="100%" />
      <p>提供多语言界面、外观主题配置与仅作用于 Antigravity 的独立代理。</p>
    </td>
  </tr>
</table>

---

## 安装与卸载

> **环境要求**：已安装并启动过一次 Antigravity 2.0，本机具备 Node.js `>= 22.13`（或自动回退使用 Antigravity 内置的 `agy-node`），安装无需 `npm install` 或管理员权限。

### 方式一：本地命令行安装（推荐）

克隆本仓库后在项目根目录执行：

```powershell
# Windows (PowerShell)
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
# 或直接执行
npm run install:local
```

```sh
# macOS / Linux / WSL2
sh ./install.sh
```

安装器会将插件部署至 `~/.gemini/config/plugins/agy-toolkit` 并在 `~/.gemini/config/config.json` 注册启用，整个过程不强制关闭当前客户端。完成后重启 Antigravity 即可生效。

### 方式二：交由 Agent 自动安装

将以下指令发送给 Antigravity 或其他本地 Agent：

> 请帮我安装 Agy Toolkit：https://github.com/L0user07/agy-toolkit 。先阅读 README 和 docs/INSTALL_AGENT.md，使用项目统一安装器安装，保留其他插件、账户设置和聊天记录，不要强制退出当前客户端；安装完成后核对版本并提醒我重启生效。

更多细节参见 [docs/INSTALL_AGENT.md](docs/INSTALL_AGENT.md)。

### 卸载

```powershell
# Windows（默认清理插件数据，追加 --keep-settings 保留个人配置）
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1 --keep-settings
```

```sh
# macOS / Linux / WSL2
sh ./uninstall.sh
sh ./uninstall.sh --keep-settings
```

卸载不会影响 Antigravity 原生聊天记录、工作区或其他插件。

---

## 架构与目录

```text
agy-toolkit/
├── plugin.json / package.json / project.json   # 插件元数据与本地自治配置
├── hooks.json / rules/ / skills/               # 遥测钩子（默认禁用）、规则与会话分支 Skill
├── sidecars/inspector/                         # 唯一内置 Sidecar（宿主机桥接 + Web UI + Prism 服务）
├── lib/
│   ├── native-host.mjs                         # CDP 宿主连接、RPC 路由与状态同步
│   ├── native-ui.js / native-panels.js         # 注入层 UI、概览面板、看板与设置页
│   ├── native-appearance-panel.js              # 外观设置、主题与字体配置面板
│   ├── native-theme-sync.js                    # 昼夜书卷色板、四层字体与 Prism 协调层
│   ├── native-metrics-capsule.js               # 同行实时会话指标胶囊
│   ├── native-healers.js                       # 冷启动与渲染死锁自愈
│   ├── prism-service.mjs / prism-visual-editor.mjs # 单 Sidecar Prism 服务与可视化编辑
│   ├── lifecycle.mjs / package.mjs / settings.mjs  # 原子安装/回滚、打包校验与配置管理
│   └── locales/                                # 12 语种本地化词典
├── prism/                                      # Wallpaper Prism 引擎、媒体服务与宿主注入层
├── scripts/                                    # 安装、卸载、重启与发布构建脚本
└── tests/                                      # Node 原生测试套件（430+ 测试用例）
```

---

## 隐私与本地自治

- **完全脱离上游推送**：`project.json` 中 `githubUrl` 默认为空字符串，且 `autoCheckUpdates` / `autoInstallUpdates` 默认为 `false`，插件不会主动向第三方仓库发起检查更新或拉取安装包请求。
- **个人数据不入库**：运行期配置、会话缓存、Prism 壁纸与账户数据全部存放在用户目录 `~/.gemini/antigravity/plugin_data/agy-toolkit/` 与系统凭据库中，与源码仓库物理隔离；`.gitignore` 已屏蔽 `.env*`、`*.pem`、`*.key`、`*credentials*.json`、`settings.json`、`config.json` 等文件。
- **凭据最小暴露**：多账号与自定义 AI Provider 密钥均存储于系统安全凭据管理器，导出配置时自动剥离代理认证与本地密钥字段。

---

## 开发与测试

```bash
# 运行完整测试套件（Node.js >= 22.13 原生 test runner）
npm test

# 本地覆盖安装到当前用户的 Antigravity 配置目录
npm run install:local

# 卸载本地安装
npm run uninstall:local

# 构建本地离线发布包（.bundle.gz + .sha256）
npm run build:release
```

---

## 致谢与许可

本项目基于 **MIT License** 开源（详见 [LICENSE](LICENSE)），融合并致谢以下开源项目与作者：

- [WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools) — 核心插件框架、上下文遥测、用量看板、多账号与代理底座
- [guuguo/antigravity-zh-launcher](https://github.com/guuguo/antigravity-zh-launcher) — 中文 UI 本地化条目与中文思考规则思路
- [azwosile/agy-wallpaper-prism](https://github.com/azwosile/agy-wallpaper-prism) — Wallpaper Prism 液态玻璃光学引擎与媒体服务
- [Anarcadia/chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) — 昼夜暖纸书卷色板、四层字体排版与指标胶囊设计灵感
- [ismnoiet/border-beam-ios](https://github.com/ismnoiet/border-beam-ios) — 输入框 WebGL 流光着色器灵感
