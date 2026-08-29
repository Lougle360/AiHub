<p align="center">
  <img src="assets/brand/smart-ai-new-tab-app-icon.svg" width="96" height="96" alt="Ai Hub 图标">
</p>

<h1 align="center">Ai Hub</h1>

<p align="center">
  一个本地优先、AI 可选、不会擅自重排原生书签的 Chrome 新标签页。
</p>

<p align="center">
  <a href="https://github.com/zuogl/SmartAINewTab/actions/workflows/ci.yml"><img src="https://github.com/zuogl/SmartAINewTab/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="Apache License 2.0"></a>
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4" alt="Chrome Manifest V3">
</p>

<p align="center">
  <a href="https://smartainewtab.online">官方网站</a> ·
  <a href="https://github.com/zuogl/SmartAINewTab">源代码仓库</a> ·
  Chrome Web Store 审核中
</p>

Ai Hub 使用 Chrome 原生书签和本机浏览记录作为数据源，在新标签页中提供分类、分组、
图标网格、统一搜索、访问记录找回、AI 整理和书签体检。没有 AI Key、没有云账户时，
书签展示、管理、访问记录筛选和本地搜索仍然可以正常使用。

![Ai Hub 首页](store-assets/screenshots/01-home.png)

## 功能亮点

- **不破坏原生书签**：分类、分组和个性排序保存在独立的 sidecar 布局中，拖拽操作不会
  擅自移动 Chrome 原生书签文件夹。
- **统一搜索入口**：支持 Google、百度、Bing、DuckDuckGo 网页搜索，以及跨全部书签的
  本地搜索和自然语言检索。
- **电商式访问记录找回**：按规范化网址合并重复访问，提供独立的二、三级分类、6 个快捷
  视图、横向多层筛选、排序和每页 30 条分页。
- **可选 AI 整理**：通过用户自备的 API Key（BYOK）生成标签、摘要和分类建议；任务支持
  查看进度、取消、重试，并可在 Manifest V3 service worker 重启后继续。
- **完整书签管理**：创建和编辑分类、分组、书签与标签，支持拖拽排序、右键菜单、当前页或
  新标签页打开。
- **书签体检**：检测重复链接、失效链接、访问受限和跳转异常；支持打开验证、复检、忽略、
  删除以及地址修复前预览。
- **备份与恢复**：支持本地 JSON 导入导出；可选云备份在浏览器端加密后再上传，服务端无法
  解密书签内容。
- **个性化新标签页**：提供摄影背景、背景轮播、小组件、时间样式和右侧分类导航。
- **多语言界面**：支持简体中文、繁體中文、English、日本語、한국어以及跟随浏览器。

| 全部书签搜索 | AI 标签与编辑 |
| --- | --- |
| ![全部书签搜索](store-assets/screenshots/02-search.png) | ![AI 标签与编辑](store-assets/screenshots/04-tags.png) |

| 自然语言命令 | 书签体检 |
| --- | --- |
| ![自然语言命令](store-assets/screenshots/03-command.png) | ![书签体检](store-assets/screenshots/05-health.png) |

## 访问记录目录

访问记录页是左侧固定顶级栏目“访问记录”的完整主体页，目标是像在电商网站找商品一样，
快速找回曾经访问过的网页：

- 左侧展示独立于书签的二、三级网站分类；一个网址可以命中多个三级分类。
- 主体顶部提供“智能找回、全部网址、最近任务、最近反复访问、我的资源、未收藏高频”
  6 个快捷视图。
- 搜索框下方按网站类型、访问时间、登录要求、资源归属、访问频率和收藏状态等维度横向筛选；
  同一行多选取并集，不同行取交集。
- 结果按规范化网址去重，保留累计访问次数和最后访问时间，并支持综合、最近访问、访问次数
  和标题排序。
- 页面固定每页显示 30 条，避免历史记录较多时一次加载过长。

当前实现边界：

- 数据事实来自 Chrome History API；当前阶段没有把网页正文或全部访问事件另存到独立数据库。
- 历史记录只有 Chrome 提供的标题、网址、访问次数和最后访问时间。只有与现有书签匹配时，
  才复用书签中已有的摘要、项目和标签；没有正文时明确显示“尚未保存正文”，不会生成伪摘要。
- “最近任务”目前是最近 7 天访问活动的临时视图，还不是 AI 自动识别任务。
- “我的资源候选”可以由规则辅助发现，但只有用户明确标注后才进入“我的资源”。

完整的交互和数据边界见
[访问记录电商式检索设计](docs/superpowers/specs/2026-08-29-browser-history-commerce-search-design.md)。

## 隐私原则

Ai Hub 默认在本地处理和保存书签数据。联网功能由用户主动使用或明确开启，并按需
申请对应网站的可选访问权限。

- 不内置任何 AI Provider API Key；API Key 只保存在本机，不进入本地导出或云备份。
- 使用 AI 功能时，只向用户选择的 Provider 发送完成当前任务所需的书签元数据；不发送网页正文。
- 不使用 content script，不注入用户访问的网页，也不申请 `cookies` 权限。
- 页面元数据、favicon 和常规书签体检请求不携带登录 Cookie。
- 浏览记录只从本机 Chrome 读取，不进入书签备份，也不会自动上传到云端。
- 访问记录目录不会展示 URL 查询参数；用于目录归一化和检索的地址会移除常见跟踪参数，
  以及疑似 API Key、Token、Session、密码等敏感参数。
- 云备份是可选功能，备份内容在浏览器中完成端到端加密；恢复密码不会上传，服务端无法代为找回。
- 不出售用户数据，不接入广告或用户画像 SDK。

完整的数据范围、第三方处理者和删除方式请阅读[隐私政策](docs/PRIVACY.md)。

## 从源码安装

### 环境要求

- Chrome 或其他兼容 Manifest V3 的 Chromium 浏览器
- Node.js 22 或更高版本
- npm

### 构建扩展

```bash
git clone https://github.com/zuogl/SmartAINewTab.git
cd SmartAINewTab
npm ci
npm run build
```

构建完成后：

1. 打开 `chrome://extensions`；
2. 开启右上角的“开发者模式”；
3. 点击“加载已解压的扩展程序”；
4. 选择项目中的 `.output/chrome-mv3` 目录；
5. 打开一个新标签页。

> 从源码构建的扩展与已经提交审核的 Chrome Web Store 版本是独立安装实例，本地数据不会自动共享。商店审核通过并公开上架前，请勿把源码安装视为商店安装。

## 本地开发

安装依赖后，可以选择普通浏览器预览或真实扩展环境：

```bash
# 快速预览界面，默认访问 http://localhost:5173
npm run dev

# 在 WXT 扩展开发环境中运行
npm run dev:extension

# 完整检查并生成固定开发 ID 的本地可加载版本
npm run release:local
```

执行完成后，打开 `chrome://extensions`，开启“开发者模式”，选择“加载已解压的扩展程序”，
加载项目内的 `release/AiHub-local-extension` 目录。随后打开一个新标签页，点击最左侧的
时钟图标即可查看“访问记录”页面。

版本分为两条相互独立的线：`package.json` 保存 Chrome Web Store 三段正式版本，例如
`0.0.6`；`development-build.json` 保存自动递增的开发构建号。本地发布 manifest 会显示
`0.0.6.1` / `0.0.6-dev.1`，但不会消耗或改写正式版本号。

日常开发包固定使用 ID `akbemgeeppcdocpjimlkbhfoambjigej`。如需验证生产 ID
`hdajgpnnncgdddpjbdggaochnbgpfngl` 的 OAuth、来源白名单或回调地址，请从 Chrome Web
Store Developer Dashboard 的 **Package → View public key** 复制公钥，保存到被 Git 忽略的
`config/production-extension-public-key.txt`，再运行：

```bash
npm run release:production-id
```

该命令会先由公钥计算并强制核对生产 ID，再把产物写入独立的
`release/AiHub-production-id-qa-extension`。请仅在不安装商店版的独立 Chrome
Profile 中加载，避免测试代码接触正式扩展的本地数据。公钥可以用于 ID 校验；任何私钥、
签名密钥或 OAuth Secret 都不得放入项目。

提交改动前运行完整检查：

```bash
npm run check
```

该命令会检查公开仓库边界、背景素材、第三方许可证、版本配置、TypeScript、测试和 Chrome
MV3 构建。
更多开发约定见[贡献指南](CONTRIBUTING.md)。

## 可选 AI Provider

AI 功能采用 BYOK 模式。用户可以在设置中选择预置 Provider，或填写兼容接口的 endpoint、
模型和自己的 API Key。项目不会在源码中提供共享密钥，也不会代理或转售模型额度。

没有配置 Provider 时，以下功能仍然可用：

- 新标签页和原生书签管理；
- 分类、分组、排序与手动标签；
- 基于标题、URL、标签和分类的本地搜索；
- 本地备份与恢复；
- 不依赖 AI 的书签体检和个性化功能。

## 可选云同步

仓库中的 [`worker/`](worker/) 提供基于 Cloudflare Workers、D1 和私有 R2 的自托管同步后端，
用于 Google OAuth、会话管理和加密备份的版本化存储。Worker 不接收 AI Provider API Key，
也无法解密用户备份。

部署前请阅读 [Worker 说明](worker/README.md)。Google OAuth、Cloudflare 资源和生产环境允许列表
需要由部署者自行配置；克隆并构建扩展本身不会自动创建或启用云服务。

## 技术栈

- [WXT](https://wxt.dev/) + React + TypeScript
- Chrome Manifest V3、Bookmarks API、History API、Tabs API、Storage API、Alarms API 和 Identity API
- IndexedDB / Dexie
- Vitest
- 可选 Cloudflare Workers + D1 + R2

主要目录：

```text
src/          扩展界面、领域模型和浏览器服务
worker/       可选的 Cloudflare 同步后端
docs/         架构、隐私、安全边界和资源归属文档
store-assets/ 商店展示素材及其可编辑源文件
scripts/      构建、检查和公开发布辅助脚本
```

## 文档

- [架构说明](docs/ARCHITECTURE.md)
- [访问记录电商式检索设计](docs/superpowers/specs/2026-08-29-browser-history-commerce-search-design.md)
- [隐私政策](docs/PRIVACY.md)
- [贡献指南](CONTRIBUTING.md)
- [安全政策](SECURITY.md)
- [更新记录](CHANGELOG.md)
- [素材与第三方归属](docs/ATTRIBUTION.md)

## 参与贡献

Issue 和 Pull Request 都欢迎。提交前请先阅读[贡献指南](CONTRIBUTING.md)，并确保示例、日志和
截图中不包含 API Key、Token、Cookie、恢复密码、邮箱或私人书签内容。

安全漏洞请遵循[安全政策](SECURITY.md)进行私密报告，不要在公开 Issue 中披露可利用细节。

## 许可证

项目源码采用 [Apache License 2.0](LICENSE)。第三方依赖、字体、图标和素材仍分别遵循其
原始许可证，详见 [NOTICE](NOTICE)、[第三方许可证汇总](public/THIRD_PARTY_NOTICES.txt)和
[归属说明](docs/ATTRIBUTION.md)。Apache-2.0 不授予项目名称、图标或其他商标权利。
