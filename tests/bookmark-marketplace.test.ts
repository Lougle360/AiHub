import { describe, expect, it } from "vitest";
import {
  buildBookmarkMarketplaceItems,
  deriveBookmarkTypeFacets,
  filterBookmarkMarketplace,
} from "@/domain/bookmarkMarketplace";
import type { BookmarkCategory, BookmarkRecord, HistoryEntry, UsageStat } from "@/domain/types";

const now = new Date(2026, 7, 29, 12).getTime();
const bookmarks: BookmarkRecord[] = [
  { id: "tutorial", title: "Seedream API 入门教程", url: "https://docs.example.com/tutorial", source: "preview", folderPath: [], tags: [], aiTags: ["教程"], dateAdded: now - 5 * 86_400_000 },
  { id: "console", title: "火山引擎控制台", url: "https://console.volcengine.com", source: "preview", folderPath: [], tags: ["项目:Ai Hub"], aiTags: ["云服务"] },
  { id: "mail", title: "Gmail 邮箱登录", url: "https://mail.google.com", source: "preview", folderPath: [], tags: [], aiTags: [] },
];
const categories: BookmarkCategory[] = [
  { id: "ai", title: "AI 与自动化", icon: "robot", bookmarkIds: ["tutorial", "console"], groups: [] },
  { id: "account", title: "个人与账户", icon: "certificate", bookmarkIds: ["mail"], groups: [] },
];
const history: HistoryEntry[] = [
  { id: "tutorial", url: bookmarks[0]!.url, title: bookmarks[0]!.title, visitCount: 1, lastVisitTime: now - 2 * 86_400_000 },
  { id: "console", url: bookmarks[1]!.url, title: bookmarks[1]!.title, visitCount: 20, lastVisitTime: now },
];
const usage: UsageStat[] = [{
  urlKey: "https://console.volcengine.com/",
  url: bookmarks[1]!.url,
  title: bookmarks[1]!.title,
  activeMs: 7_200_000,
  dailyActiveMs: { "2026-08-29": 7_200_000 },
  lastActiveAt: now,
  updatedAt: now,
}];

describe("bookmark marketplace facets", () => {
  it("derives explainable horizontal types without changing the vertical category", () => {
    expect(deriveBookmarkTypeFacets(bookmarks[0]!, ["AI 与自动化"])).toContain("tutorial");
    expect(deriveBookmarkTypeFacets(bookmarks[1]!, ["AI 与自动化"])).toContain("admin");
    expect(deriveBookmarkTypeFacets(bookmarks[2]!, ["个人与账户"])).toEqual(expect.arrayContaining(["account", "collaboration"]));
  });

  it("combines rows with AND and values within one row with OR", () => {
    const items = buildBookmarkMarketplaceItems({ bookmarks, categories, history, usage, now });
    const filtered = filterBookmarkMarketplace(items, {
      categoryIds: ["ai"],
      groupIds: [],
      types: ["tutorial", "admin"],
      usage: ["recent"],
      projects: [],
    }, "dwell");

    expect(filtered.map((item) => item.bookmark.id)).toEqual(["console", "tutorial"]);
    expect(filtered[0]!.projects).toContain("Ai Hub");
  });

  it("supports high-value usage filters and never duplicates one bookmark", () => {
    const items = buildBookmarkMarketplaceItems({ bookmarks, categories, history, usage, now });
    const filtered = filterBookmarkMarketplace(items, {
      categoryIds: [],
      groupIds: [],
      types: [],
      usage: ["frequent", "new"],
      projects: [],
    }, "relevance");

    expect(filtered.map((item) => item.bookmark.id)).toEqual(["console", "tutorial"]);
    expect(new Set(filtered.map((item) => item.bookmark.id)).size).toBe(filtered.length);
  });

  it("可以用左栏二级分组继续缩小网址结果", () => {
    const groupedCategories: BookmarkCategory[] = [{
      id: "ai",
      title: "AI 与自动化",
      icon: "robot",
      bookmarkIds: [],
      groups: [
        { id: "tutorials", title: "教程", collapsed: false, bookmarkIds: ["tutorial"] },
        { id: "consoles", title: "管理后台", collapsed: false, bookmarkIds: ["console"] },
      ],
    }];
    const items = buildBookmarkMarketplaceItems({ bookmarks, categories: groupedCategories, history, usage, now });
    const filtered = filterBookmarkMarketplace(items, {
      categoryIds: ["ai"],
      groupIds: ["tutorials"],
      types: [],
      usage: [],
      projects: [],
    } as Parameters<typeof filterBookmarkMarketplace>[1], "relevance");

    expect(filtered.map((item) => item.bookmark.id)).toEqual(["tutorial"]);
  });
});
