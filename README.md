<p align="center">
  <img src="assets/brand/smart-ai-new-tab-app-icon.svg" width="96" height="96" alt="Ai Hub 图标">
</p>

<h1 align="center">Ai Hub</h1>

<p align="center">
  为“找到收藏过和浏览过的网址”而设计的本地优先 Chrome 新标签页。
</p>

<p align="center">
  <a href="https://github.com/Lougle360/AiHub/actions/workflows/ci.yml"><img src="https://github.com/Lougle360/AiHub/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="Apache License 2.0"></a>
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4" alt="Chrome Manifest V3">
  <img src="https://img.shields.io/badge/data-local--first-17382f" alt="Local first">
</p>

Ai Hub 不是一个把天气、时钟和搜索引擎堆在一起的通用导航页。它把 Chrome 书签和本机
浏览记录组织成一个可搜索、可分类、可逐层筛选的个人网址目录。

项目只有一个核心目标：**让你更快找回收藏过、使用过或曾经浏览过的网址。**

## 当前产品

### 1. 沉浸式首页

- 顶部只提供站内本地网址 AI 搜索，不再混入 Google 等外部网页搜索。
- 聚焦搜索框时，根据本地分类、标签和收藏内容给出 5 条搜索建议。
- 展示最近常用网址，并按真实访问频率排序。
- 用稳定的分类目录浏览全部收藏，而不是依赖用户记住准确关键词。

### 2. 收藏网址目录

- 打开“收藏网址”时默认显示全部网址。
- 左侧永久保留二级和三级栏目，可以像浏览电商类目一样逐层缩小范围。
- 每个三级分类显示网址数量，避免进入空分类后才发现没有内容。
- “其它分类”固定放在分类列表末尾。
- 支持按网站类型、使用状态和项目等条件组合筛选。
- 支持常用网址、最近使用、最近新增和长期未用等快捷视图。

### 3. 历史记录找回

- 打开“历史记录”时默认显示全部网址，而不是默认进入某个分类。
- 历史记录使用独立的二级、三级分类体系，不与收藏分类混在一起。
- 默认只展开搜索、网站类型和访问时间，其他条件按需展开。
- 按规范化网址聚合重复记录，保留累计访问次数和最近访问时间。
- 可以继续按分类、时间、访问频率、收藏状态和资源归属缩小范围。

### 4. 综合搜索与设置中心

- “综合搜索”同时查找收藏网址和浏览记录。
- 设置中心集中管理 AI Provider、自动整理、书签体检、备份恢复、云同步、语言、打开方式和背景外观。
- 没有配置 AI Key 时，本地目录、筛选、普通搜索、书签管理和历史记录仍可正常使用。

## 本地优先与 AI 边界

Ai Hub 默认使用 Chrome 原生书签、本机浏览记录和扩展本地存储：

- 不内置或共享任何 AI Provider API Key。
- AI 功能采用 BYOK；只有用户主动启用时才连接用户选择的 Provider。
- Provider Key 只保存在本机，不进入源码、普通备份或云备份。
- 浏览记录只从本机 Chrome 读取，不会自动上传到云端。
- 普通功能不依赖 AI，包括目录浏览、本地搜索、组合筛选、书签管理、体检和本地备份。
- 可选云备份在浏览器端加密后上传；恢复密码和未加密书签不会发送到服务端。

更完整的数据范围和联网边界见[隐私政策](docs/PRIVACY.md)。

## 从源码安装

### 环境要求

- Chrome 或其他兼容 Manifest V3 的 Chromium 浏览器
- Node.js 22 或更高版本
- npm

### 构建

```bash
git clone https://github.com/Lougle360/AiHub.git
cd AiHub
npm ci
npm run build
```

构建完成后：

1. 打开 `chrome://extensions`；
2. 开启“开发者模式”；
3. 点击“加载已解压的扩展程序”；
4. 选择项目中的 `.output/chrome-mv3`；
5. 打开一个新标签页。

## 本地开发与验证

```bash
# 浏览器页面预览，默认地址 http://localhost:5173
npm run dev

# WXT 扩展开发环境
npm run dev:extension

# 类型检查、测试和 Chrome MV3 构建
npm run check

# 生成固定开发 ID 的本地可加载插件
npm run release:local
```

`npm run release:local` 会执行完整检查，并把验证后的插件原子更新到：

```text
release/AiHub-local-extension
```

本地开发包使用固定扩展 ID `akbemgeeppcdocpjimlkbhfoambjigej`。正式商店包与本地开发包
采用独立的版本和身份流程，具体规则见 [Chrome Web Store 文档](docs/CHROME_WEB_STORE.md)。

## 技术栈

- WXT、React、TypeScript
- Chrome Manifest V3
- Chrome Bookmarks、History、Tabs、Storage、Alarms、Identity API
- IndexedDB / Dexie
- Fuse.js
- Vitest 与 Testing Library
- 可选 Cloudflare Workers、D1、R2 云同步后端

## 目录结构

```text
src/app/        首页、收藏、历史、搜索和设置界面
src/domain/     分类、检索、历史、使用统计等领域逻辑
src/services/   Chrome API、本地数据库、备份和 AI 服务
src/styles/     Ai Hub 视觉系统与页面样式
tests/          单元测试和交互回归测试
worker/         可选的自托管加密同步后端
docs/           隐私、安全、设计和发布文档
scripts/        构建、检查、截图和发布工具
```

## 当前边界

- 历史记录可用信息受 Chrome History API 限制；没有网页正文时不会生成伪摘要。
- AI 分类质量取决于用户选择的模型、书签标题、网址和已有标签质量。
- 云同步后端需要部署者自行配置 Cloudflare 和 Google OAuth；克隆源码不会自动启用云服务。
- Chrome Web Store 是否上架应以实际商店页面为准，源码可构建不等于商店审核通过。

## 文档

- [收藏首页设计](docs/superpowers/specs/2026-08-29-bookmark-marketplace-home-design.md)
- [历史记录检索设计](docs/superpowers/specs/2026-08-29-browser-history-commerce-search-design.md)
- [隐私政策](docs/PRIVACY.md)
- [贡献指南](CONTRIBUTING.md)
- [安全政策](SECURITY.md)
- [更新记录](CHANGELOG.md)
- [第三方素材与归属](docs/ATTRIBUTION.md)

## 开源来源与许可证

Ai Hub 从 [zuogl/SmartAINewTab](https://github.com/zuogl/SmartAINewTab) 的公开代码和工程基础
起步，此后围绕个人网址目录进行了持续重构。感谢原项目及其贡献者。

项目继续采用 [Apache License 2.0](LICENSE)。第三方依赖、字体、图标和素材分别遵循其原始
许可证，详见 [NOTICE](NOTICE)、[第三方许可证汇总](public/THIRD_PARTY_NOTICES.txt)和
[归属说明](docs/ATTRIBUTION.md)。
