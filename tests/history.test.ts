import { describe, expect, it } from "vitest";
import type { BookmarkRecord, HistoryEntry, UsageStat } from "@/domain/types";
import {
  groupHistoryByDate,
  normalizeHistoryUrl,
  rankDeepUsageBookmarks,
  rankFrequentBookmarks,
} from "@/domain/history";

const bookmarks: BookmarkRecord[] = [
  { id: "a", title: "Alpha", url: "https://Example.com/a/?utm_source=test#part", source: "preview", folderPath: ["工作"], tags: [], aiTags: [] },
  { id: "b", title: "Beta", url: "https://example.com/b", source: "preview", folderPath: ["工作"], tags: [], aiTags: [] },
  { id: "c", title: "Gamma", url: "https://example.com/c", source: "preview", folderPath: ["生活"], tags: [], aiTags: [] },
];

describe("browser history domain", () => {
  it("normalizes URLs while preserving meaningful paths and query parameters", () => {
    expect(normalizeHistoryUrl("https://EXAMPLE.com/a/?q=keep&utm_source=drop&fbclid=x#part")).toBe(
      "https://example.com/a?q=keep",
    );
    expect(normalizeHistoryUrl("chrome://settings")).toBeUndefined();
  });

  it("groups entries by local calendar date in descending visit order", () => {
    const entries: HistoryEntry[] = [
      { id: "1", url: "https://a.test", title: "A", visitCount: 2, lastVisitTime: new Date(2026, 7, 27, 9).getTime() },
      { id: "2", url: "https://b.test", title: "B", visitCount: 1, lastVisitTime: new Date(2026, 7, 26, 18).getTime() },
    ];
    const groups = groupHistoryByDate(entries);
    expect(groups.map((group) => group.dateKey)).toEqual(["2026-08-27", "2026-08-26"]);
    expect(groups[0]!.entries[0]!.title).toBe("A");
  });

  it("uses visits and recency for cold-start ranking", () => {
    const now = new Date(2026, 7, 27).getTime();
    const history: HistoryEntry[] = [
      { id: "a", url: "https://example.com/a", title: "Alpha", visitCount: 40, lastVisitTime: now - 14 * 86_400_000 },
      { id: "b", url: "https://example.com/b", title: "Beta", visitCount: 5, lastVisitTime: now },
    ];
    expect(rankFrequentBookmarks(bookmarks, history, [], now, 16).map((item) => item.bookmark.id)).toEqual(["a", "b"]);
  });

  it("adds local dwell time without including non-bookmarked history", () => {
    const now = new Date(2026, 7, 27).getTime();
    const history: HistoryEntry[] = [
      { id: "a", url: "https://example.com/a", title: "Alpha", visitCount: 2, lastVisitTime: now },
      { id: "b", url: "https://example.com/b", title: "Beta", visitCount: 2, lastVisitTime: now },
      { id: "x", url: "https://not-bookmarked.test", title: "Other", visitCount: 999, lastVisitTime: now },
    ];
    const usage: UsageStat[] = [
      { urlKey: "https://example.com/b", url: "https://example.com/b", title: "Beta", activeMs: 7_200_000, lastActiveAt: now, updatedAt: now },
    ];
    expect(rankFrequentBookmarks(bookmarks, history, usage, now, 16).map((item) => item.bookmark.id)).toEqual(["b", "a"]);
  });

  it("ranks bookmarked URLs by rolling 30-day dwell and uses history only to fill empty slots", () => {
    const now = new Date(2026, 7, 29, 12).getTime();
    const history: HistoryEntry[] = [
      { id: "a", url: "https://example.com/a", title: "Alpha", visitCount: 100, lastVisitTime: now },
      { id: "b", url: "https://example.com/b", title: "Beta", visitCount: 2, lastVisitTime: now - 86_400_000 },
      { id: "c", url: "https://example.com/c", title: "Gamma", visitCount: 20, lastVisitTime: now },
    ];
    const usage: UsageStat[] = [
      {
        urlKey: "https://example.com/a",
        url: "https://example.com/a",
        title: "Alpha",
        activeMs: 7_500_000,
        dailyActiveMs: { "2026-07-01": 7_200_000, "2026-08-29": 300_000 },
        lastActiveAt: now,
        updatedAt: now,
      },
      {
        urlKey: "https://example.com/b",
        url: "https://example.com/b",
        title: "Beta",
        activeMs: 600_000,
        dailyActiveMs: { "2026-08-28": 600_000 },
        lastActiveAt: now - 86_400_000,
        updatedAt: now,
      },
    ];

    const ranked = rankDeepUsageBookmarks(bookmarks, history, usage, now, 3);
    expect(ranked.map((item) => item.bookmark.id)).toEqual(["b", "a", "c"]);
    expect(ranked.map((item) => item.activeMs)).toEqual([600_000, 300_000, 0]);
  });

  it("fills a brand-new installation with recently saved bookmarks when no usage history exists", () => {
    const now = new Date(2026, 7, 29, 12).getTime();
    const coldBookmarks = bookmarks.map((bookmark, index) => ({
      ...bookmark,
      dateAdded: now - index * 86_400_000,
    }));
    expect(
      rankDeepUsageBookmarks(coldBookmarks, [], [], now, 3).map((item) => item.bookmark.id),
    ).toEqual(["a", "b", "c"]);
  });
});
