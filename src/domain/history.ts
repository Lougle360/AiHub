import type {
  BookmarkRecord,
  HistoryDateGroup,
  HistoryEntry,
  RankedBookmark,
  UsageStat,
} from "@/domain/types";
import { activeMsInWindow } from "@/domain/usage";

const DAY_MS = 86_400_000;

export function normalizeHistoryUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_/i.test(key) || /^(gclid|fbclid)$/i.test(key)) url.searchParams.delete(key);
    }
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString().replace(/\?$/, "");
  } catch {
    return undefined;
  }
}

function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function groupHistoryByDate(entries: HistoryEntry[]): HistoryDateGroup[] {
  const groups = new Map<string, HistoryEntry[]>();
  for (const entry of [...entries].sort((a, b) => b.lastVisitTime - a.lastVisitTime)) {
    const key = localDateKey(entry.lastVisitTime);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups].map(([dateKey, groupedEntries]) => ({
    dateKey,
    label: new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "short" }).format(
      new Date(groupedEntries[0]!.lastVisitTime),
    ),
    entries: groupedEntries,
  }));
}

export function rankFrequentBookmarks(
  bookmarks: BookmarkRecord[],
  history: HistoryEntry[],
  usage: UsageStat[],
  now = Date.now(),
  limit = 16,
): RankedBookmark[] {
  const historyByUrl = new Map(history.map((entry) => [normalizeHistoryUrl(entry.url), entry]));
  const usageByUrl = new Map(usage.map((entry) => [entry.urlKey, entry]));
  const candidates = bookmarks.flatMap((bookmark) => {
    const urlKey = normalizeHistoryUrl(bookmark.url);
    if (!urlKey) return [];
    const visit = historyByUrl.get(urlKey);
    const dwell = usageByUrl.get(urlKey);
    if (!visit && !dwell) return [];
    return [{
      bookmark,
      visitCount: visit?.visitCount ?? 0,
      lastVisitTime: Math.max(visit?.lastVisitTime ?? 0, dwell?.lastActiveAt ?? 0),
      activeMs: dwell?.activeMs ?? 0,
      score: 0,
    }];
  });
  const maxVisits = Math.max(0, ...candidates.map((item) => item.visitCount));
  const maxActiveMs = Math.max(0, ...candidates.map((item) => item.activeMs));
  const hasUsage = maxActiveMs > 0;
  for (const item of candidates) {
    const visits = maxVisits ? Math.log1p(item.visitCount) / Math.log1p(maxVisits) : 0;
    const dwell = maxActiveMs ? Math.log1p(item.activeMs) / Math.log1p(maxActiveMs) : 0;
    const ageDays = Math.max(0, now - item.lastVisitTime) / DAY_MS;
    const recency = 2 ** (-ageDays / 14);
    item.score = hasUsage
      ? visits * 0.45 + recency * 0.35 + dwell * 0.2
      : visits * 0.6 + recency * 0.4;
  }
  return candidates.sort((a, b) => b.score - a.score || b.lastVisitTime - a.lastVisitTime).slice(0, limit);
}

export function rankDeepUsageBookmarks(
  bookmarks: BookmarkRecord[],
  history: HistoryEntry[],
  usage: UsageStat[],
  now = Date.now(),
  limit = 8,
): RankedBookmark[] {
  const historyByUrl = new Map(history.map((entry) => [normalizeHistoryUrl(entry.url), entry]));
  const usageByUrl = new Map(usage.map((entry) => [entry.urlKey, entry]));
  const dwellRanked = bookmarks.flatMap((bookmark) => {
    const urlKey = normalizeHistoryUrl(bookmark.url);
    if (!urlKey) return [];
    const stat = usageByUrl.get(urlKey);
    const activeMs = stat ? activeMsInWindow(stat, now, 30) : 0;
    if (activeMs <= 0) return [];
    const visit = historyByUrl.get(urlKey);
    return [{
      bookmark,
      visitCount: visit?.visitCount ?? 0,
      lastVisitTime: Math.max(visit?.lastVisitTime ?? 0, stat?.lastActiveAt ?? 0),
      activeMs,
      score: activeMs,
    }];
  }).sort((a, b) => b.activeMs - a.activeMs || b.lastVisitTime - a.lastVisitTime);

  if (dwellRanked.length >= limit) return dwellRanked.slice(0, limit);
  const selectedIds = new Set(dwellRanked.map((item) => item.bookmark.id));
  const fillers = rankFrequentBookmarks(bookmarks, history, [], now, limit)
    .filter((item) => !selectedIds.has(item.bookmark.id))
    .map((item) => ({ ...item, activeMs: 0 }));
  const filledIds = new Set([...selectedIds, ...fillers.map((item) => item.bookmark.id)]);
  const recentBookmarks = bookmarks
    .filter((bookmark) => !filledIds.has(bookmark.id) && normalizeHistoryUrl(bookmark.url))
    .sort((a, b) => (b.dateAdded ?? 0) - (a.dateAdded ?? 0))
    .map((bookmark) => ({
      bookmark,
      visitCount: 0,
      lastVisitTime: 0,
      activeMs: 0,
      score: 0,
    }));
  return [...dwellRanked, ...fillers, ...recentBookmarks].slice(0, limit);
}
