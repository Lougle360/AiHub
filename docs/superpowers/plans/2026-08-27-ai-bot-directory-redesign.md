# AI 书签首页目录式重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将现有 V1.1 新标签页重构为深色、高密度、左侧目录驱动的网址工作台，同时保留现有书签、拖拽、AI、历史、备份和云同步能力。

**Architecture:** 保留 `App.tsx` 的数据与业务编排，将左侧目录、首页连续分区和功能内容容器拆成小组件。首页一次渲染常访问和全部可见分类，点击左栏使用元素定位，滚动使用可视区计算更新当前分类；设置业务继续复用 `SettingsPanel`，以嵌入模式放入主内容区。

**Tech Stack:** React 19、TypeScript、WXT、Vitest、Testing Library、dnd-kit、纯 CSS。

**Spec:** `docs/superpowers/specs/2026-08-27-ai-bot-directory-redesign-design.md`

## Global Constraints

- 每次新开标签页左栏默认收起，收起宽约 68px，展开宽约 224px，展开推动内容。
- 首页纵向连续展示常访问、全部可见分类和待确认，常访问最多 16 个。
- 八个核心功能在主内容区打开；短流程确认框仍可使用弹窗。
- 默认使用深石墨色目录主题，不显示山水背景和毛玻璃；用户显式选择图片背景时保留图片能力。
- 不改固定扩展 ID、数据库名称、存储键、历史记录协议、备份格式或云同步协议。
- 不恢复小部件或古籍名言。
- 不执行 `git add`、`git commit` 或 `git push`。

---

### Task 1: 左侧统一目录与页面路由

**Files:**
- Modify: `src/app/HomeNavigation.tsx`
- Modify: `src/app/App.tsx`
- Modify: `tests/home-navigation.test.tsx`
- Modify: `tests/app-category-scroll.test.ts`

**Interfaces:**
- Consumes: `BookmarkCategory[]`、`HomeView`、`SettingsSectionId`。
- Produces: `DirectorySidebar`，通过 `onHome`、`onHistory`、`onCategory` 和 `onOpenCore` 统一导航；`HomeView` 扩展为 `directory | history | settings`。

- [ ] **Step 1: 写失败测试**

在 `tests/home-navigation.test.tsx` 断言收起时导航仍存在且只隐藏文本，展开按钮改变 `aria-expanded`，八个核心入口位于左栏；在 `tests/app-category-scroll.test.ts` 断言点击“书签体检”后主内容区出现设置内容且没有设置弹窗。

- [ ] **Step 2: 运行测试并确认按预期失败**

Run: `npx vitest run tests/home-navigation.test.tsx tests/app-category-scroll.test.ts --reporter=verbose`

Expected: FAIL，原因是当前左栏收起后移除导航、核心入口仍在右侧、设置仍使用 modal。

- [ ] **Step 3: 实现最小路由和左栏**

将 `HomeNavigation.tsx` 改为一个固定 `DirectorySidebar`：品牌区、常访问、分类滚动区和八个功能入口始终渲染；收起只通过 CSS 隐藏标签。`App.tsx` 使用 `homeView` 与 `settingsInitialSection` 在主区切换首页、历史和嵌入设置。

- [ ] **Step 4: 运行目标测试**

Run: `npx vitest run tests/home-navigation.test.tsx tests/app-category-scroll.test.ts --reporter=verbose`

Expected: PASS。

### Task 2: 首页连续分类与滚动联动

**Files:**
- Create: `src/app/DirectoryHome.tsx`
- Modify: `src/app/App.tsx`
- Modify: `tests/app-category-scroll.test.ts`

**Interfaces:**
- Consumes: `frequentBookmarks`、`visibleCategories`、`bookmarkMap`、现有 `CategoryWorkspace` 行为回调。
- Produces: `DirectoryHome` 的分区骨架和 `onVisibleCategoryChange(categoryId)` 可视区回调；每个分类输出 `data-category-section` 与 `data-category-id`。

- [ ] **Step 1: 写失败测试**

把原“只渲染当前分类”的断言改为：同一首页同时出现常访问和两个分类；点击左栏分类调用该分区的 `scrollIntoView({ behavior: "smooth", block: "start" })`；滚动后当前分类的 `aria-current` 更新。

- [ ] **Step 2: 运行测试并确认按预期失败**

Run: `npx vitest run tests/app-category-scroll.test.ts --reporter=verbose`

Expected: FAIL，原因是当前只渲染一个 active category。

- [ ] **Step 3: 实现连续目录**

在主滚动区依次渲染常访问和全部分类。移除跨分类滚轮翻页逻辑，改为滚动监听：比较各分区与滚动容器顶部距离，选择最接近顶部且已进入视口的分类并同步 `workspace.activeCategoryId`。点击分类直接滚动现有节点，不再先切换单分类 DOM。

- [ ] **Step 4: 运行目标测试并清理旧逻辑**

Run: `npx vitest run tests/app-category-scroll.test.ts tests/category-scroll.test.ts --reporter=verbose`

Expected: PASS；删除不再使用的边界滚轮状态和导入，但保留独立 domain 测试以避免无关删除。

### Task 3: 设置面板嵌入模式

**Files:**
- Modify: `src/app/SettingsPanel.tsx`
- Modify: `src/app/App.tsx`
- Modify: `tests/settings-provider-selection.test.ts`
- Modify: `tests/app-category-scroll.test.ts`

**Interfaces:**
- Consumes: 现有 `SettingsPanelProps`。
- Produces: `embedded?: boolean`；当 `embedded` 为真时隐藏内部设置侧栏，并在 `initialSection` 改变时同步活动页。

- [ ] **Step 1: 写失败测试**

渲染 `SettingsPanel` 的嵌入模式，断言只显示当前功能页、不出现第二套“设置分类”导航；重新渲染不同 `initialSection` 后页面标题随之切换。

- [ ] **Step 2: 运行测试并确认按预期失败**

Run: `npx vitest run tests/settings-provider-selection.test.ts tests/app-category-scroll.test.ts --reporter=verbose`

Expected: FAIL，原因是没有 `embedded` 契约且 `initialSection` 只在首次挂载读取。

- [ ] **Step 3: 实现嵌入设置**

增加 `embedded` 属性、同步 effect 和 `settings-content embedded` 类；嵌入状态只渲染当前页主体与底部保存区。`App.tsx` 复用原有全部回调，移除核心入口触发的设置 modal，保留其他编辑确认 modal。

- [ ] **Step 4: 运行目标测试**

Run: `npx vitest run tests/settings-provider-selection.test.ts tests/app-category-scroll.test.ts --reporter=verbose`

Expected: PASS。

### Task 4: 深色高密度目录视觉

**Files:**
- Modify: `src/styles/main.css`
- Modify: `src/app/App.tsx`
- Modify: `src/app/HomeNavigation.tsx`
- Modify: `src/app/HistoryPage.tsx`
- Modify: `tests/home-navigation.test.tsx`

**Interfaces:**
- Consumes: Task 1–3 的稳定 DOM 类名。
- Produces: `directory-shell`、`sidebar-collapsed/sidebar-expanded`、`directory-section-header`、`directory-bookmark-card` 等视觉类。

- [ ] **Step 1: 写结构行为测试**

断言页面骨架带有收展状态类、常访问卡片暴露网址摘要、历史页与设置页都位于 `workspace-scroll-region`。测试只验证用户可感知结构，不断言具体颜色常量。

- [ ] **Step 2: 运行测试并确认按预期失败**

Run: `npx vitest run tests/home-navigation.test.tsx tests/app-category-scroll.test.ts --reporter=verbose`

Expected: FAIL，原因是目录骨架和摘要尚不存在。

- [ ] **Step 3: 实现视觉系统**

在 `main.css` 末尾增加作用域明确的 V1.2 覆盖层：深石墨背景、68/224px 左栏、紧凑顶部工具区、5–6 列卡片、76px 横向卡片、低对比边框、薄荷绿活动色、细滚动条和 180ms 收展。移除右侧核心栏的实际渲染，默认隐藏 `BackgroundLayers`，仅当用户背景不是默认资源时加 `has-custom-background`。

- [ ] **Step 4: 实现响应式和无障碍状态**

增加 1440/1200/900px 网格断点、键盘焦点轮廓、`prefers-reduced-motion` 降级和长文本截断；窄屏展开左栏改为覆盖模式。

- [ ] **Step 5: 运行目标测试与类型检查**

Run: `npx vitest run tests/home-navigation.test.tsx tests/app-category-scroll.test.ts tests/history.test.ts --reporter=verbose`

Run: `npm run typecheck`

Expected: 全部 PASS，TypeScript 无错误。

### Task 5: 全量验证与实际扩展验收

**Files:**
- Modify only if verification exposes a regression.
- Output: `release/AiHub-local-extension`
- Output: `H:/Hermes/chrome/运行预览/AI书签首页-V1.2-*.png`

**Interfaces:**
- Consumes: 完整 V1.2 实现。
- Produces: 可加载扩展包和四张实际效果截图。

- [ ] **Step 1: 运行全量项目检查**

Run: `npm run check`

Expected: public/background/notices/version/type/test/build 全部退出码 0。

- [ ] **Step 2: 运行 worker 检查**

Run: `npm run check:worker`

Expected: worker typecheck 与测试退出码 0。

- [ ] **Step 3: 构建唯一的本地发布包**

Run: `npm run release:local`

Expected: `release/AiHub-local-extension` 生成成功。

- [ ] **Step 4: 在隔离 Edge 配置加载扩展并截图**

通过已安装 Edge 的远程调试模式加载发布目录，截取：首页收起、首页展开、浏览记录、设置。逐张检查左栏、卡片密度、文字截断、滚动和背景。

- [ ] **Step 5: 审核工作区并交付**

Run: `git status --short`

确认没有意外修改、没有执行暂存或提交。向用户提供计划、关键源码、发布目录和截图的可点击路径，并单独询问是否授权 Git 提交。
