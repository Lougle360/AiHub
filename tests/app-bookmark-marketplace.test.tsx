import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import { buildWorkspaceFromBookmarks, createCategory, moveBookmarkInWorkspace } from "@/domain/layout";
import type { BookmarkRecord, HistoryEntry, UsageStat } from "@/domain/types";
import { database } from "@/services/database";
import type { AppRuntime } from "@/services/runtime";
import { saveWorkspace } from "@/services/storage";

vi.mock("@/services/favicon", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/favicon")>();
  return {
    ...actual,
    preloadFaviconCollection: vi.fn(async () => undefined),
    resolveFavicon: vi.fn(async () => ({ status: "failed" as const })),
  };
});

const now = new Date(2026, 7, 29, 12).getTime();
const bookmarks: BookmarkRecord[] = Array.from({ length: 10 }, (_, index) => ({
  id: `bookmark-${index + 1}`,
  title: index < 5 ? `AI 教程 ${index + 1}` : `效率工具 ${index + 1}`,
  url: `https://example.com/item-${index + 1}`,
  source: "preview",
  folderPath: [],
  tags: index < 5 ? ["教程"] : ["工具"],
  aiTags: [],
  dateAdded: now - index * 86_400_000,
}));
const history: HistoryEntry[] = bookmarks.map((bookmark, index) => ({
  id: bookmark.id,
  url: bookmark.url,
  title: bookmark.title,
  visitCount: 20 - index,
  lastVisitTime: now - index * 3_600_000,
}));
const usage: UsageStat[] = bookmarks.map((bookmark, index) => ({
  urlKey: bookmark.url,
  url: bookmark.url,
  title: bookmark.title,
  activeMs: (10 - index) * 60_000,
  dailyActiveMs: { "2026-08-29": (10 - index) * 60_000 },
  lastActiveAt: now - index * 3_600_000,
  updatedAt: now,
}));

function createRuntime(usageStats: UsageStat[] = usage): AppRuntime {
  return {
    kind: "preview",
    loadBookmarks: vi.fn(async () => structuredClone(bookmarks)),
    saveBookmark: vi.fn(),
    deleteBookmark: vi.fn(async () => undefined),
    restoreBookmarks: vi.fn(async () => []),
    openUrl: vi.fn(async () => undefined),
    faviconUrl: vi.fn(() => undefined),
    requestHostPermissions: vi.fn(async () => true),
    notifyBackground: vi.fn(async () => undefined),
    searchHistory: vi.fn(async () => structuredClone(history)),
    loadUsageStats: vi.fn(async () => structuredClone(usageStats)),
  };
}

describe("ecommerce-style bookmark home", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    await Promise.all([database.jobs.clear(), database.metadata.clear()]);
    vi.setSystemTime(now);
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    const ai = createCategory("AI 与自动化", workspace.categories.map((item) => item.icon));
    const personal = createCategory("个人与账户", [...workspace.categories, ai].map((item) => item.icon));
    workspace.categories.push(ai, personal);
    bookmarks.forEach((bookmark, index) => {
      moveBookmarkInWorkspace(workspace, bookmark.id, index < 6 ? ai.id : personal.id);
    });
    await saveWorkspace(workspace);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("首页同时提供常用入口和稳定分类导航，并可继续进入收藏筛选", async () => {
    render(createElement(App, { runtime: createRuntime() }));

    const homepage = await screen.findByRole("region", { name: "个人网址导航首页" });
    const deepUsage = within(homepage).getByRole("region", { name: "常用网址" });
    expect(within(deepUsage).getAllByRole("button")).toHaveLength(10);
    expect(within(homepage).getByRole("navigation", { name: "首页全部分类" })).toBeInTheDocument();
    expect(within(homepage).getByRole("region", { name: "首页分类网址" })).toBeInTheDocument();
    expect(within(homepage).getByRole("button", { name: "查看 AI 与自动化 分类" })).toBeInTheDocument();
    expect(within(deepUsage).getByText("10分钟")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "收藏网址二级分类" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "网址筛选" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "收藏网址" }));

    const filters = await screen.findByRole("region", { name: "网址筛选" });
    expect(within(filters).getByText("找到 10 个网址")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "收藏网址二级分类" })).toBeInTheDocument();

    fireEvent.click(within(filters).getByRole("button", { name: "教程" }));
    expect(await within(filters).findByText("找到 5 个网址")).toBeInTheDocument();
    expect(within(filters).getByRole("button", { name: "移除筛选：教程" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "AI 与自动化" }));
    expect(await within(filters).findByText("找到 5 个网址")).toBeInTheDocument();
    expect(within(filters).getByRole("button", { name: "移除筛选：AI 与自动化" })).toBeInTheDocument();

    fireEvent.click(within(filters).getByRole("button", { name: "清空筛选" }));
    expect(await within(filters).findByText("找到 10 个网址")).toBeInTheDocument();
  });

  it("labels the history-based fallback instead of presenting it as measured dwell", async () => {
    render(createElement(App, { runtime: createRuntime([]) }));
    const deepUsage = await screen.findByRole("region", { name: "常用网址" });
    expect(within(deepUsage).getByText("正在积累使用数据，当前按访问频率排序")).toBeInTheDocument();
    await waitFor(() => expect(within(deepUsage).getAllByRole("button")).toHaveLength(10));
  });

  it("综合搜索作为独立入口同时检索收藏和历史记录", async () => {
    render(createElement(App, { runtime: createRuntime() }));
    fireEvent.click(await screen.findByRole("button", { name: "综合搜索" }));

    const workspace = await screen.findByRole("region", { name: "综合搜索工作区" });
    expect(within(workspace).getByText("找到曾经见过的那个网址")).toBeInTheDocument();
    expect(within(workspace).getByRole("region", { name: "搜索范围" })).toBeInTheDocument();
    const search = screen.getByRole("textbox", { name: "AI 搜索本地网址" });
    fireEvent.change(search, { target: { value: "AI 教程 1" } });
    expect(await within(workspace).findByText("AI 教程 1")).toBeInTheDocument();
  });

  it("顶部搜索只搜索本地网址并在聚焦时给出五个下拉词", async () => {
    const { container } = render(createElement(App, { runtime: createRuntime() }));
    const search = await screen.findByRole("textbox", { name: "AI 搜索本地网址" });

    expect(container.querySelector(".engine-control")).not.toBeInTheDocument();
    fireEvent.focus(search);
    const suggestions = screen.getByRole("listbox", { name: "本地网址搜索建议" });
    expect(within(suggestions).getAllByRole("option")).toHaveLength(5);
    fireEvent.mouseDown(within(suggestions).getAllByRole("option")[0]!);
    expect(search).not.toHaveValue("");
  });

  it("首次导入时自动产生一级领域分类和二级分组", async () => {
    await saveWorkspace(buildWorkspaceFromBookmarks(bookmarks));
    const bookmarkEvent = { addListener: vi.fn(), removeListener: vi.fn() };
    vi.stubGlobal("chrome", {
      bookmarks: {
        onCreated: bookmarkEvent,
        onChanged: bookmarkEvent,
        onMoved: bookmarkEvent,
        onRemoved: bookmarkEvent,
      },
      runtime: { onMessage: bookmarkEvent },
    });

    render(createElement(App, { runtime: { ...createRuntime(), kind: "chrome" } }));

    fireEvent.click(await screen.findByRole("button", { name: "收藏网址" }));
    fireEvent.click(await screen.findByRole("button", { name: "AI 与自动化" }));
    expect(screen.getByRole("group", { name: "AI 与自动化三级分类" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "教程资料，5 个网址" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "待确认" })).not.toBeInTheDocument();
  });
});
