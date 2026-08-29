import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HistoryPage } from "@/app/HistoryPage";
import type { BookmarkRecord, HistoryEntry } from "@/domain/types";
import type { AppRuntime } from "@/services/runtime";

const now = new Date(2026, 7, 29, 12).getTime();
const history: HistoryEntry[] = [
  { id: "docs", url: "https://docs.example.com/api", title: "Chrome History API 文档", visitCount: 12, lastVisitTime: now },
  { id: "tool", url: "https://tool.example.com/editor", title: "AI 图片工具", visitCount: 8, lastVisitTime: now - 86_400_000 },
  { id: "news", url: "https://news.example.com/report", title: "行业研究报告", visitCount: 2, lastVisitTime: now - 20 * 86_400_000 },
];
const bookmarks: BookmarkRecord[] = [{
  id: "saved-docs",
  title: "Chrome History API 文档",
  url: "https://docs.example.com/api",
  source: "preview",
  folderPath: ["开发"],
  tags: ["项目:浏览器插件"],
  aiTags: [],
  summary: "Chrome 浏览历史接口的官方参考文档。",
}];

function runtime(): AppRuntime {
  return {
    kind: "preview",
    loadBookmarks: vi.fn(async () => []),
    saveBookmark: vi.fn(),
    deleteBookmark: vi.fn(async () => undefined),
    restoreBookmarks: vi.fn(async () => []),
    openUrl: vi.fn(async () => undefined),
    faviconUrl: vi.fn(() => undefined),
    requestHostPermissions: vi.fn(async () => true),
    notifyBackground: vi.fn(async () => undefined),
    searchHistory: vi.fn(async () => structuredClone(history)),
    loadUsageStats: vi.fn(async () => []),
  };
}

function renderPage(overrides: Partial<Parameters<typeof HistoryPage>[0]> = {}) {
  const props: Parameters<typeof HistoryPage>[0] = {
    runtime: runtime(),
    bookmarks,
    categoryIds: [],
    groupIds: [],
    onCategoryIdsChange: vi.fn(),
    onGroupIdsChange: vi.fn(),
    onFacetCountsChange: vi.fn(),
    ...overrides,
  };
  return { ...render(<HistoryPage {...props} />), props };
}

describe("history commerce search page", () => {
  beforeEach(() => {
    vi.setSystemTime(now);
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("默认显示全部网址并只展开搜索、网站类型和访问时间", async () => {
    const { container } = renderPage();

    await screen.findByText("Chrome History API 文档");
    expect(screen.queryByRole("navigation", { name: "访问记录快捷视图" })).not.toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "搜索访问记录" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "网站类型筛选" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "访问时间筛选" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "收藏状态筛选" })).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "展开更多筛选" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);

    expect(await screen.findByRole("navigation", { name: "访问记录快捷视图" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(expect.arrayContaining([
      expect.stringContaining("智能找回"),
      expect.stringContaining("全部网址"),
      expect.stringContaining("最近任务"),
      expect.stringContaining("近期常用"),
      expect.stringContaining("我的资源"),
      expect.stringContaining("高频未收藏"),
    ]));
    expect(screen.getByRole("tab", { name: /全部网址/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("group", { name: "收藏状态筛选" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "收起更多筛选" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: /网址结果/ })).toBeInTheDocument();
    expect(container.querySelector(".history-command-deck")).toBeInTheDocument();
    expect(container.querySelector(".history-facet-matrix")).toBeInTheDocument();
    expect(container.querySelectorAll(".history-result-card")).toHaveLength(3);
  });

  it("combines search and facets, exposes selected conditions and clears them explicitly", async () => {
    renderPage();
    await screen.findByText("Chrome History API 文档");

    fireEvent.click(screen.getByRole("button", { name: "展开更多筛选" }));
    const bookmarkRow = screen.getByRole("group", { name: "收藏状态筛选" });
    fireEvent.click(within(bookmarkRow).getByRole("button", { name: /未收藏/ }));
    expect(screen.getByLabelText("已选条件")).toHaveTextContent("未收藏");
    expect(screen.queryByText("Chrome History API 文档")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "搜索访问记录" }), { target: { value: "图片" } });
    await waitFor(() => expect(screen.getAllByTestId("history-result")).toHaveLength(1));
    expect(screen.getByText("AI 图片工具")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "清空全部" }));
    expect(screen.queryByLabelText("已选条件")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByTestId("history-result")).toHaveLength(3));
  });
});
