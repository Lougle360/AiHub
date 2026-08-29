import { describe, expect, it } from "vitest";
import type { BookmarkRecord, HistoryEntry } from "@/domain/types";
import {
  EMPTY_HISTORY_FILTERS,
  buildHistoryCatalog,
  filterHistoryCatalog,
  paginateHistoryCatalog,
} from "@/domain/historyCatalog";

const now = new Date(2026, 7, 29, 12).getTime();

function history(
  id: string,
  url: string,
  title: string,
  visitCount: number,
  lastVisitTime = now,
): HistoryEntry {
  return { id, url, title, visitCount, lastVisitTime };
}

function bookmark(overrides: Partial<BookmarkRecord> = {}): BookmarkRecord {
  return {
    id: "bookmark-api",
    title: "API 控制台",
    url: "https://console.example.com/api",
    source: "preview",
    folderPath: ["工作"],
    tags: [],
    aiTags: [],
    ...overrides,
  };
}

describe("history commerce catalog", () => {
  it("默认快捷视图显示全部历史网址", () => {
    expect(EMPTY_HISTORY_FILTERS.quickView).toBe("all");
  });

  it("deduplicates sensitive URL variants and never exposes their query values", () => {
    const item = buildHistoryCatalog([
      history("a", "https://Example.com/docs/?utm_source=x&token=secret#intro", "API Docs", 4),
      history("b", "https://example.com/docs?token=other", "API Docs", 3, now - 1_000),
    ], [], now)[0]!;

    expect(item.visitCount).toBe(7);
    expect(item.urlKey).toBe("https://example.com/docs");
    expect(item.displayUrl).toBe("example.com/docs");
    expect(item.displayUrl).not.toContain("secret");
    expect(item.description).toBeUndefined();
  });

  it("keeps multiple projects and marks inferred personal resources as candidates only", () => {
    const item = buildHistoryCatalog([
      history("api", "https://console.example.com/api", "API Key 管理控制台", 12),
    ], [bookmark({
      projectIds: ["浏览器插件", "AI 资产"],
      tags: ["项目:浏览器插件", "项目:AI 资产"],
    })], now)[0]!;

    expect(item.projects).toEqual(["浏览器插件", "AI 资产"]);
    expect(item.groupIds).toEqual(expect.arrayContaining([
      "history-knowledge-api-docs",
      "history-work-admin",
    ]));
    expect(item.access).toContain("login-required");
    expect(item.resource).toBe("candidate");
    expect(item.matchReasons).toContain("标题含 API");
  });

  it("uses OR within one facet row and AND between separate rows", () => {
    const items = buildHistoryCatalog([
      history("tutorial", "https://learn.example.com/guide", "入门教程", 8),
      history("ai-tool", "https://ai.example.com/editor", "AI 图片工具", 15),
      history("news", "https://news.example.com", "行业新闻", 40),
    ], [], now);

    const result = filterHistoryCatalog(items, {
      ...EMPTY_HISTORY_FILTERS,
      groupIds: ["history-knowledge-tutorial", "history-tools-ai-tool"],
      frequencies: ["6-20"],
    }, now);

    expect(result.map((item) => item.id)).toEqual(["ai-tool", "tutorial"]);
  });

  it("shows only frequently visited unbookmarked URLs in that quick view", () => {
    const items = buildHistoryCatalog([
      history("frequent", "https://tool.example.com", "工具", 9),
      history("once", "https://once.example.com", "只看一次", 1),
      history("saved", "https://saved.example.com", "已收藏", 20),
    ], [bookmark({ id: "saved-bookmark", url: "https://saved.example.com" })], now);

    const result = filterHistoryCatalog(items, {
      ...EMPTY_HISTORY_FILTERS,
      quickView: "unbookmarked",
    }, now);

    expect(result.map((item) => item.id)).toEqual(["frequent"]);
  });

  it("clamps explicit 30-item pagination to the available page range", () => {
    const items = buildHistoryCatalog(Array.from({ length: 35 }, (_, index) =>
      history(String(index), `https://example.com/${index}`, `Page ${index}`, index + 1, now - index),
    ), [], now);

    const page = paginateHistoryCatalog(items, 9, 30);
    expect(page.page).toBe(2);
    expect(page.pageCount).toBe(2);
    expect(page.items).toHaveLength(5);
    expect(page.total).toBe(35);
  });
});
