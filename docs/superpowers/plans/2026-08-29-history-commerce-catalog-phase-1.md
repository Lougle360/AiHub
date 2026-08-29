# Browser History Commerce Catalog Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把现有浏览记录日期列表改成电商式网址检索页，固定产品一级栏目，在访问记录下展示独立二、三级网站分类、主体顶部快捷视图、多行筛选、去重网址结果和每页 30 条分页。

**Architecture:** Chrome `history.search` 仍是一期事实来源，前端将每个规范化网址聚合为一个 `HistoryCatalogItem`，再用书签元数据和可解释规则补充类型、项目、登录和资源候选属性。`App` 只持有跨栏目的历史分类选择，`HistoryPage` 持有快捷视图、查询、属性筛选、排序和分页；纯领域函数完成聚合、过滤、计数和排序，React 组件只负责交互与呈现。

**Tech Stack:** React 19、TypeScript 5.9、Phosphor Icons、Vitest、Testing Library、Chrome Extension History API、现有 WXT/Vite 构建链。

**Spec:** `docs/superpowers/specs/2026-08-29-browser-history-commerce-search-design.md`

## Global Constraints

- 产品最左侧固定顶级栏目轨道始终存在，访问记录保持为其中一个顶级栏目。
- 访问记录左侧上下文栏只显示清晰的二级、三级网站分类。
- 智能找回、全部网址、最近任务、最近反复访问、我的资源和未收藏高频显示在右侧主体顶部，不占用分类栏。
- 默认结果为去重网址；标准网址合并跟踪参数，完整网址不在卡片中泄露敏感查询参数。
- 同一筛选行内多选使用并集，不同筛选行之间使用交集。
- 没有正文的旧记录显示“尚未保存正文”，不得伪造 AI 描述。
- API Key、Token、密码、验证码和会话标识不得进入标题、描述、索引或界面。
- 默认每页 30 个网址，使用明确分页，不使用无限滚动。
- 一期不新增依赖，不修改 Chrome 原生书签目录，不实现正文采集、AI 摘要、语义索引或原始访问事件详情。
- 不得执行 `git add`、`git commit` 或 `git push`，除非用户另行明确授权。
- 完成任何项目修改后必须运行 `npm run release:local`，并核对固定扩展 ID `akbemgeeppcdocpjimlkbhfoambjigej`。

## File Map

- Create `src/domain/historyTaxonomy.ts`: 访问记录专用二、三级网站分类常量与关键词映射。
- Create `src/domain/historyCatalog.ts`: 去重、脱敏展示、属性推断、快捷视图、筛选、计数、排序和分页的纯函数。
- Modify `src/app/HomeNavigation.tsx`: 让访问记录显示上下文分类树，并允许分类项显示去重网址数量。
- Modify `src/app/App.tsx`: 保存访问记录分类选择，在主导航、分类栏和 `HistoryPage` 之间传递受控状态。
- Replace `src/app/HistoryPage.tsx`: 电商式页面编排、数据读取、快捷视图、搜索、筛选、结果和分页。
- Modify `src/styles/main.css`: 工业化资料目录视觉、三列布局、紧凑筛选矩阵、结果卡片和响应式样式。
- Create `tests/history-taxonomy.test.ts`: 分类树稳定性与唯一 ID 测试。
- Create `tests/history-catalog.test.ts`: 聚合、脱敏、推断、行内并集/行间交集、快捷视图、排序和分页测试。
- Create `tests/history-page.test.tsx`: 页面层级、交互、筛选和分页测试。
- Modify `tests/home-navigation.test.tsx`: 访问记录二/三级栏与动态 aria-label 测试。

---

### Task 1: 固化访问记录二、三级网站分类

**Files:**
- Create: `src/domain/historyTaxonomy.ts`
- Test: `tests/history-taxonomy.test.ts`

**Interfaces:**
- Produces: `HISTORY_TAXONOMY: BookmarkCategory[]`
- Produces: `HISTORY_GROUP_KEYWORDS: Readonly<Record<string, readonly RegExp[]>>`
- Consumes: `BookmarkCategory` and `CategoryIcon` from `src/domain/types.ts`

- [ ] **Step 1: Write the failing taxonomy test**

```ts
import { describe, expect, it } from "vitest";
import { HISTORY_TAXONOMY } from "@/domain/historyTaxonomy";

it("keeps the seven approved second-level categories and unique third-level ids", () => {
  expect(HISTORY_TAXONOMY.map((category) => category.title)).toEqual([
    "知识与学习", "工具与服务", "工作平台", "内容与媒体", "资源库", "商业与生活", "其他",
  ]);
  const ids = HISTORY_TAXONOMY.flatMap((category) => category.groups.map((group) => group.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(HISTORY_TAXONOMY.find((item) => item.title === "知识与学习")?.groups.map((item) => item.title))
    .toContain("API 文档");
});
```

- [ ] **Step 2: Run the focused test and confirm the missing module failure**

Run: `npm test -- --run tests/history-taxonomy.test.ts`

Expected: FAIL because `@/domain/historyTaxonomy` does not exist.

- [ ] **Step 3: Add the complete static taxonomy and keyword map**

```ts
export const HISTORY_TAXONOMY: BookmarkCategory[] = [
  category("history-knowledge", "知识与学习", "book", ["教程", "官方文档", "API 文档", "知识库", "行业资讯", "研究报告", "问答社区"]),
  category("history-tools", "工具与服务", "tools", ["AI 工具", "开发工具", "图片工具", "视频工具", "办公工具", "数据工具", "搜索引擎", "在线转换工具"]),
  category("history-work", "工作平台", "briefcase", ["管理后台", "开发者平台", "云文档", "邮箱", "协作平台", "CRM", "数据看板", "内容发布后台"]),
  category("history-content", "内容与媒体", "article", ["视频", "图文文章", "公众号", "社交平台", "新闻资讯", "音频", "直播"]),
  category("history-resources", "资源库", "archive", ["代码资源", "图片素材", "视频素材", "PPT 模板", "文件下载", "云盘", "模型资源", "插件与软件"]),
  category("history-business", "商业与生活", "shopping", ["电商", "支付", "金融投资", "物流", "出行", "地图", "生活服务"]),
  category("history-other", "其他", "globe", ["浏览器内部页面", "登录与跳转页面", "暂时无法识别", "失效网址"]),
];
```

The helper must create stable slugs such as `history-knowledge-api-docs`; keyword regexes must cover the Chinese label plus common English/domain terms such as `docs`, `developer`, `github`, `mail`, `wechat`, `console`, `drive`, `video`, `news`, `payment` and `map`.

- [ ] **Step 4: Run the taxonomy test**

Run: `npm test -- --run tests/history-taxonomy.test.ts`

Expected: PASS.

### Task 2: Build the pure history catalog domain

**Files:**
- Create: `src/domain/historyCatalog.ts`
- Test: `tests/history-catalog.test.ts`

**Interfaces:**
- Consumes: `HISTORY_TAXONOMY`, `HISTORY_GROUP_KEYWORDS`, `normalizeHistoryUrl`, `BookmarkRecord`, `HistoryEntry`
- Produces: `HistoryQuickView = "smart" | "all" | "tasks" | "repeated" | "resources" | "unbookmarked"`
- Produces: `HistoryCatalogFilters`, `HistoryCatalogItem`, `HistoryFacetCounts`, `HistoryCatalogSort`
- Produces: `buildHistoryCatalog(entries, bookmarks, now): HistoryCatalogItem[]`
- Produces: `filterHistoryCatalog(items, state, now): HistoryCatalogItem[]`
- Produces: `countHistoryFacets(items, state, now): HistoryFacetCounts`
- Produces: `paginateHistoryCatalog(items, page, pageSize): { items; page; pageCount; total }`

- [ ] **Step 1: Write failing tests for deduplication and safe display**

```ts
const entries = [
  history("a", "https://Example.com/docs/?utm_source=x&token=secret#intro", "API Docs", 4, now),
  history("b", "https://example.com/docs?token=other", "API Docs", 3, now - 1_000),
];
const [item] = buildHistoryCatalog(entries, [], now);
expect(item.visitCount).toBe(7);
expect(item.urlKey).toBe("https://example.com/docs?token=secret");
expect(item.displayUrl).toBe("example.com/docs");
expect(item.displayUrl).not.toContain("secret");
expect(item.description).toBeUndefined();
```

Normalize deduplication by the existing URL normalizer, but render only `hostname + pathname`; never render query strings in `displayUrl`.

- [ ] **Step 2: Write failing tests for explainable inference and multi-valued metadata**

```ts
const [item] = buildHistoryCatalog(
  [history("a", "https://console.example.com/api", "API Key 管理控制台", 12, now)],
  [{ ...bookmark, url: "https://console.example.com/api", projectIds: ["浏览器插件", "AI 资产"] }],
  now,
);
expect(item.projects).toEqual(["浏览器插件", "AI 资产"]);
expect(item.groupIds).toEqual(expect.arrayContaining(["history-knowledge-api-docs", "history-work-admin"]));
expect(item.access).toContain("login-required");
expect(item.resource).toBe("candidate");
expect(item.matchReasons).toContain("标题含 API");
```

- [ ] **Step 3: Write failing tests for filter semantics and quick views**

```ts
expect(filterHistoryCatalog(items, {
  ...EMPTY_HISTORY_FILTERS,
  groupIds: ["history-knowledge-tutorial", "history-tools-ai-tool"],
  frequencies: ["6-20"],
}, now).map((item) => item.id)).toEqual(["tutorial", "ai-tool"]);

expect(filterHistoryCatalog(items, {
  ...EMPTY_HISTORY_FILTERS,
  quickView: "unbookmarked",
}, now).every((item) => !item.bookmarked && item.visitCount >= 6)).toBe(true);
```

The same array field is OR; separate fields are AND. `tasks` uses a transparent一期 proxy: URLs visited in the last 7 days, grouped visually by day/domain; it must be labelled “近期活动” in helper copy and must not claim AI task recognition.

- [ ] **Step 4: Implement minimal typed catalog functions**

```ts
export interface HistoryCatalogFilters {
  query: string;
  quickView: HistoryQuickView;
  categoryIds: string[];
  groupIds: string[];
  projects: string[];
  types: BookmarkTypeFacet[];
  times: Array<"today" | "yesterday" | "7d" | "30d" | "year">;
  access: Array<"public" | "login-optional" | "login-required" | "unknown">;
  resource: Array<"mine" | "candidate" | "public">;
  frequencies: Array<"once" | "2-5" | "6-20" | "20+" | "repeated">;
  bookmarkStates: Array<"bookmarked" | "unbookmarked">;
}
```

Use title, safe display URL, bookmark summary, tags and projects for text matching. Never include raw query parameters in searchable or visible derived text. Mark `resource: "mine"` only when an explicit bookmark tag is `我的资源` or `资源归属:我的资源`; rules may only produce `candidate`.

- [ ] **Step 5: Run domain tests**

Run: `npm test -- --run tests/history-catalog.test.ts tests/history-taxonomy.test.ts`

Expected: PASS.

### Task 3: Make the left context tree belong to Access History

**Files:**
- Modify: `src/app/HomeNavigation.tsx`
- Modify: `src/app/App.tsx`
- Modify: `tests/home-navigation.test.tsx`

**Interfaces:**
- Consumes: `HISTORY_TAXONOMY`, `HistoryCatalogFilters`
- Produces: `DirectorySidebarProps.counts?: Record<string, number>` and dynamic context label
- Produces: `historyCategoryIds`, `historyGroupIds` controlled state in `App`
- Passes to `HistoryPage`: `categories`, `bookmarks`, `categoryIds`, `groupIds`, `onCategoryIdsChange`, `onGroupIdsChange`

- [ ] **Step 1: Extend navigation tests for history context**

```tsx
render(<DirectorySidebar categories={HISTORY_TAXONOMY} counts={{ "history-knowledge": 42 }} view="history" {...handlers} />);
expect(screen.getByRole("group", { name: "访问记录二级分类" })).toBeInTheDocument();
expect(screen.getByRole("button", { name: "知识与学习，42 个网址" })).toBeInTheDocument();
expect(screen.queryByText("智能找回")).not.toBeInTheDocument();
```

- [ ] **Step 2: Run the focused test and confirm failure**

Run: `npm test -- --run tests/home-navigation.test.tsx`

Expected: FAIL because the history view currently hides the secondary panel.

- [ ] **Step 3: Implement the controlled history category wiring**

In `HomeNavigation.tsx`, include history in `showCategories`, use `访问记录二级分类` when `view === "history"`, append accessible counts without placing counts in the visual title, and keep expand/collapse independent from selection.

In `App.tsx`, use `HISTORY_TAXONOMY` only when `homeView === "history"`. Category and group clicks update the history selection without changing `homeView`; bookmark home/collection scrolling behavior remains unchanged. Add `history` to the `has-category-panel` condition.

- [ ] **Step 4: Run navigation and app tests**

Run: `npm test -- --run tests/home-navigation.test.tsx tests/app-category-scroll.test.ts`

Expected: PASS with existing bookmark navigation behavior unchanged.

### Task 4: Replace the history list with the commerce search surface

**Files:**
- Replace: `src/app/HistoryPage.tsx`
- Create: `tests/history-page.test.tsx`

**Interfaces:**
- Consumes: all Task 2 catalog functions plus Task 3 controlled category/group props
- Produces: `onFacetCountsChange(counts: Record<string, number>): void` so the left tree displays current deduplicated counts
- Keeps: `runtime.searchHistory({ text: "", maxResults: 10_000 })` and `runtime.openUrl(url, true)`

- [ ] **Step 1: Write failing structure tests**

```tsx
expect(await screen.findByRole("navigation", { name: "访问记录快捷视图" })).toBeInTheDocument();
expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(expect.arrayContaining([
  expect.stringContaining("智能找回"), expect.stringContaining("全部网址"), expect.stringContaining("最近反复访问"),
]));
expect(screen.getByRole("searchbox", { name: "搜索访问记录" })).toBeInTheDocument();
expect(screen.getByRole("group", { name: "访问时间筛选" })).toBeInTheDocument();
expect(screen.getByRole("heading", { name: /网址结果/ })).toBeInTheDocument();
```

- [ ] **Step 2: Write failing interaction tests**

```tsx
fireEvent.click(screen.getByRole("button", { name: "未收藏" }));
expect(screen.getByLabelText("已选条件")).toHaveTextContent("未收藏");
fireEvent.change(screen.getByRole("searchbox", { name: "搜索访问记录" }), { target: { value: "docs" } });
await waitFor(() => expect(screen.getAllByTestId("history-result")).toHaveLength(1));
fireEvent.click(screen.getByRole("button", { name: "清空全部" }));
expect(screen.queryByLabelText("已选条件")).not.toBeInTheDocument();
```

- [ ] **Step 3: Implement page state and one-time history loading**

Load `maxResults: 10_000` once on mount; local filtering must not call Chrome history for every keystroke. Debounce only the local query state by 180 ms. Keep the prior results visible while loading.

- [ ] **Step 4: Implement the main content hierarchy**

Render in this fixed order:

```tsx
<HistoryQuickViews />
<HistorySearch />
<HistorySelectedFilters />
<HistoryFacetPanel rows={[projects, types, times, access, resource, frequency, bookmarkState]} />
<HistoryResultToolbar />
<HistoryResultList />
<HistoryPagination />
```

Every row shows the most useful options plus deduplicated counts. Selecting a facet resets page to 1. The “AI 描述” line uses bookmark summary only when one exists; otherwise it reads “尚未保存正文，当前仅可按标题、网址与访问行为检索”。

- [ ] **Step 5: Implement 30-item explicit pagination and state restoration**

Persist query, filters, sort and page in `sessionStorage` under `ai-hub:history-catalog:v1`. Clamp restored pages to `1..pageCount`; opening a URL must not clear state.

- [ ] **Step 6: Run page and domain tests**

Run: `npm test -- --run tests/history-page.test.tsx tests/history-catalog.test.ts tests/home-navigation.test.tsx`

Expected: PASS.

### Task 5: Apply the controlled-density visual system and responsive behavior

**Files:**
- Modify: `src/styles/main.css`
- Test: `tests/history-page.test.tsx`

**Interfaces:**
- Consumes: semantic class names emitted by `HistoryPage`
- Produces: desktop three-column layout, sticky history command surface, filter rows, result cards, pagination and mobile collapse

- [ ] **Step 1: Add semantic class assertions before styling**

```ts
expect(container.querySelector(".history-command-deck")).toBeInTheDocument();
expect(container.querySelector(".history-facet-matrix")).toBeInTheDocument();
expect(container.querySelector(".history-result-card")).toBeInTheDocument();
```

- [ ] **Step 2: Replace the legacy history CSS with the approved direction**

Use an industrial research-catalog aesthetic: charcoal surfaces, mint active indicator inherited from the directory theme, warm off-white text, thin data-grid dividers, restrained motion, and denser information than the bookmark card grid. Avoid gradients and oversized decorative cards. The memorable element is the compact “command deck” that visually joins quick views, search and facet rows into one instrument panel.

- [ ] **Step 3: Implement responsive rules**

At `max-width: 899px`, keep the fixed 68px primary rail, let the category panel overlay from `left: 68px`, and keep the command deck visible. At `max-width: 620px`, turn facet options into horizontally scrollable rows, stack result metadata, and keep pagination buttons at least 40px high. Honor `prefers-reduced-motion`.

- [ ] **Step 4: Run typecheck and focused UI tests**

Run: `npm run typecheck && npm test -- --run tests/history-page.test.tsx tests/home-navigation.test.tsx`

Expected: PASS.

### Task 6: Full verification and local extension release

**Files:**
- Verify: all modified files above
- Generated by required release: `release/AiHub-local-extension/**`
- Generated by required release: `development-build.json`

**Interfaces:**
- Consumes: completed phase-one implementation
- Produces: verified development extension build with fixed ID

- [ ] **Step 1: Run the complete test suite**

Run: `npm run test:run`

Expected: all tests pass.

- [ ] **Step 2: Run the mandatory local release pipeline**

Run: `npm run release:local`

Expected: public checks, asset checks, notices, versioning, typecheck, all tests and WXT build pass; output reports extension ID `akbemgeeppcdocpjimlkbhfoambjigej`.

- [ ] **Step 3: Inspect the built page at desktop and narrow widths**

Load `release/AiHub-local-extension` in an isolated Chromium/Edge profile. Verify at 1440×900 and 800×900: primary rail remains fixed; history category tree is present; quick views are in the main area; filters do not overlap the category tree; 30-result pagination and URL opening work.

- [ ] **Step 4: Report the exact deliverables and Git status**

Report changed source/test files, test counts, build output path, extension ID, and any unrelated pre-existing dirty files. Ask separately whether the user wants these project changes staged/committed; do not stage them automatically.

## Phase Boundary Against the Full Spec

This plan completes spec implementation stage 1 only. The following spec areas remain deliberately separate, testable projects: original visit-event storage and detail drawer; local webpage body capture and 100–120 Chinese-character AI descriptions; full-text/semantic query parsing; user-confirmed multi-label editing; confidence provenance; cross-device/profile indexing. The一期 UI must describe unavailable data honestly and must not simulate these capabilities.
