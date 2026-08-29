import { normalizeHistoryUrl } from "@/domain/history";
import { HISTORY_GROUP_KEYWORDS, HISTORY_TAXONOMY } from "@/domain/historyTaxonomy";
import type { BookmarkRecord, BookmarkTypeFacet, HistoryEntry } from "@/domain/types";

const DAY_MS = 86_400_000;
const SENSITIVE_QUERY_KEY = /^(?:access_?token|api_?key|auth|authorization|code|credential|jwt|key|password|secret|session|sessionid|sid|token)$/i;
const SECRET_TEXT = /((?:api[ _-]?key|access[ _-]?token|password|secret|token)\s*[:=]\s*)\S+/gi;

export type HistoryQuickView = "smart" | "all" | "tasks" | "repeated" | "resources" | "unbookmarked";
export type HistoryTimeFacet = "today" | "yesterday" | "7d" | "30d" | "year";
export type HistoryAccessFacet = "public" | "login-optional" | "login-required" | "unknown";
export type HistoryResourceFacet = "mine" | "candidate" | "public";
export type HistoryFrequencyFacet = "once" | "2-5" | "6-20" | "20+" | "repeated";
export type HistoryBookmarkState = "bookmarked" | "unbookmarked";
export type HistoryCatalogSort = "relevance" | "recent" | "visits" | "oldest";

export interface HistoryCatalogFilters {
  query: string;
  quickView: HistoryQuickView;
  categoryIds: string[];
  groupIds: string[];
  projects: string[];
  types: BookmarkTypeFacet[];
  times: HistoryTimeFacet[];
  access: HistoryAccessFacet[];
  resource: HistoryResourceFacet[];
  frequencies: HistoryFrequencyFacet[];
  bookmarkStates: HistoryBookmarkState[];
  sort: HistoryCatalogSort;
}

export interface HistoryCatalogItem {
  id: string;
  urlKey: string;
  url: string;
  displayUrl: string;
  hostname: string;
  title: string;
  description?: string;
  visitCount: number;
  lastVisitTime: number;
  bookmarked: boolean;
  bookmarkId?: string;
  categoryIds: string[];
  groupIds: string[];
  types: BookmarkTypeFacet[];
  projects: string[];
  access: HistoryAccessFacet[];
  resource: HistoryResourceFacet;
  matchReasons: string[];
  score: number;
}

export const EMPTY_HISTORY_FILTERS: HistoryCatalogFilters = {
  query: "",
  quickView: "all",
  categoryIds: [],
  groupIds: [],
  projects: [],
  types: [],
  times: [],
  access: [],
  resource: [],
  frequencies: [],
  bookmarkStates: [],
  sort: "relevance",
};

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function sanitizeText(value: string): string {
  return value.replace(SECRET_TEXT, "$1[已脱敏]");
}

function safeUrl(value: string): { key: string; display: string; hostname: string } | undefined {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_QUERY_KEY.test(key)) parsed.searchParams.delete(key);
    }
    const key = normalizeHistoryUrl(parsed.toString());
    if (!key) return undefined;
    const normalized = new URL(key);
    const pathname = normalized.pathname === "/" ? "" : normalized.pathname;
    return { key, display: `${normalized.hostname}${pathname}`, hostname: normalized.hostname };
  } catch {
    return undefined;
  }
}

function bookmarkProjects(bookmark?: BookmarkRecord): string[] {
  if (!bookmark) return [];
  const tagged = [...bookmark.tags, ...bookmark.aiTags].flatMap((tag) => {
    const match = tag.match(/^(?:项目|project)\s*[:：]\s*(.+)$/i);
    return match?.[1]?.trim() ? [match[1].trim()] : [];
  });
  return unique([...(bookmark.projectIds ?? []), ...tagged]);
}

function inferGroups(text: string): string[] {
  const matches = Object.entries(HISTORY_GROUP_KEYWORDS)
    .filter(([, patterns]) => patterns.some((pattern) => pattern.test(text)))
    .map(([id]) => id);
  return matches.length > 0 ? matches : ["history-other-unknown"];
}

function categoryIdsForGroups(groupIds: string[]): string[] {
  return HISTORY_TAXONOMY.flatMap((category) =>
    category.groups.some((group) => groupIds.includes(group.id)) ? [category.id] : [],
  );
}

function inferTypes(groupIds: string[]): BookmarkTypeFacet[] {
  const mapped = groupIds.flatMap<BookmarkTypeFacet>((id) => {
    if (id.includes("tutorial")) return ["tutorial"];
    if (id.includes("docs") || id.includes("developer")) return ["documentation"];
    if (id.includes("admin") || id.includes("dashboard")) return ["admin"];
    if (id.includes("login") || id.includes("mail")) return ["account"];
    if (id.includes("collaboration")) return ["collaboration"];
    if (id.includes("payment") || id.includes("finance")) return ["payment"];
    if (id.startsWith("history-resources")) return ["resource"];
    if (id.startsWith("history-tools")) return ["tool"];
    if (id.startsWith("history-content") || id.includes("industry") || id.includes("report") || id.includes("qa")) return ["reference"];
    return [];
  });
  return unique(mapped);
}

function inferAccess(text: string): HistoryAccessFacet[] {
  if (/登录|账号|控制台|管理后台|api key|login|signin|account|console|dashboard|oauth/i.test(text)) {
    return ["login-required"];
  }
  return ["public"];
}

function inferResource(text: string, bookmark?: BookmarkRecord): HistoryResourceFacet {
  const tags = bookmark ? [...bookmark.tags, ...bookmark.aiTags] : [];
  if (tags.some((tag) => /^我的资源$|^资源归属\s*[:：]\s*我的资源$/i.test(tag))) return "mine";
  if (/api key|控制台|管理后台|邮箱|公众号后台|云盘|服务器|域名|console|dashboard|mail/i.test(text)) return "candidate";
  return "public";
}

function matchReasons(title: string, displayUrl: string, groups: string[], bookmark?: BookmarkRecord): string[] {
  const reasons: string[] = [];
  if (/\bapi\b/i.test(title)) reasons.push("标题含 API");
  if (groups.some((id) => id.includes("tutorial"))) reasons.push("识别为教程类网站");
  if (bookmark) reasons.push("已关联本地收藏");
  if (reasons.length === 0) reasons.push(`最近访问 ${displayUrl}`);
  return reasons;
}

export function buildHistoryCatalog(
  entries: HistoryEntry[],
  bookmarks: BookmarkRecord[],
  now = Date.now(),
): HistoryCatalogItem[] {
  const bookmarksByKey = new Map<string, BookmarkRecord>();
  for (const bookmark of bookmarks) {
    const safe = safeUrl(bookmark.url);
    if (safe) bookmarksByKey.set(safe.key, bookmark);
  }

  const grouped = new Map<string, { entries: HistoryEntry[]; safe: NonNullable<ReturnType<typeof safeUrl>> }>();
  for (const entry of entries) {
    const safe = safeUrl(entry.url);
    if (!safe) continue;
    const current = grouped.get(safe.key);
    if (current) current.entries.push(entry);
    else grouped.set(safe.key, { entries: [entry], safe });
  }

  return [...grouped.entries()].map(([urlKey, group]) => {
    const ordered = [...group.entries].sort((a, b) => b.lastVisitTime - a.lastVisitTime);
    const latest = ordered[0]!;
    const bookmark = bookmarksByKey.get(urlKey);
    const title = sanitizeText(latest.title || bookmark?.title || group.safe.hostname);
    const searchable = [title, group.safe.display, bookmark?.summary, ...(bookmark?.tags ?? []), ...(bookmark?.aiTags ?? [])]
      .filter(Boolean).join(" ");
    const groupIds = inferGroups(searchable);
    const visitCount = group.entries.reduce((sum, entry) => sum + Math.max(0, entry.visitCount), 0);
    const ageDays = Math.max(0, now - latest.lastVisitTime) / DAY_MS;
    return {
      id: latest.id,
      urlKey,
      url: latest.url,
      displayUrl: group.safe.display,
      hostname: group.safe.hostname,
      title,
      description: bookmark?.summary ? sanitizeText(bookmark.summary) : undefined,
      visitCount,
      lastVisitTime: latest.lastVisitTime,
      bookmarked: Boolean(bookmark),
      bookmarkId: bookmark?.id,
      categoryIds: categoryIdsForGroups(groupIds),
      groupIds,
      types: unique([...(bookmark?.facetTypes ?? []), ...inferTypes(groupIds)]),
      projects: bookmarkProjects(bookmark),
      access: inferAccess(searchable),
      resource: inferResource(searchable, bookmark),
      matchReasons: matchReasons(title, group.safe.display, groupIds, bookmark),
      score: Math.log1p(visitCount) * 12 + (ageDays <= 7 ? 30 : ageDays <= 30 ? 12 : 0) + (bookmark ? 5 : 0),
    };
  });
}

function frequencyMatches(item: HistoryCatalogItem, values: HistoryFrequencyFacet[], now: number): boolean {
  if (values.length === 0) return true;
  const ageDays = Math.max(0, now - item.lastVisitTime) / DAY_MS;
  return values.some((value) => {
    if (value === "once") return item.visitCount === 1;
    if (value === "2-5") return item.visitCount >= 2 && item.visitCount <= 5;
    if (value === "6-20") return item.visitCount >= 6 && item.visitCount <= 20;
    if (value === "20+") return item.visitCount > 20;
    return item.visitCount >= 3 && ageDays <= 14;
  });
}

function timeMatches(item: HistoryCatalogItem, values: HistoryTimeFacet[], now: number): boolean {
  if (values.length === 0) return true;
  const date = new Date(item.lastVisitTime);
  const current = new Date(now);
  const dayStart = new Date(current.getFullYear(), current.getMonth(), current.getDate()).getTime();
  return values.some((value) => {
    if (value === "today") return item.lastVisitTime >= dayStart;
    if (value === "yesterday") return item.lastVisitTime >= dayStart - DAY_MS && item.lastVisitTime < dayStart;
    if (value === "7d") return item.lastVisitTime >= now - 7 * DAY_MS;
    if (value === "30d") return item.lastVisitTime >= now - 30 * DAY_MS;
    return date.getFullYear() === current.getFullYear();
  });
}

function quickViewMatches(item: HistoryCatalogItem, view: HistoryQuickView, now: number): boolean {
  const ageDays = Math.max(0, now - item.lastVisitTime) / DAY_MS;
  if (view === "all" || view === "smart") return true;
  if (view === "tasks") return ageDays <= 7;
  if (view === "repeated") return item.visitCount >= 3 && ageDays <= 14;
  if (view === "resources") return item.resource === "mine" || item.resource === "candidate";
  return !item.bookmarked && item.visitCount >= 6;
}

export function filterHistoryCatalog(
  items: HistoryCatalogItem[],
  filters: HistoryCatalogFilters,
  now = Date.now(),
): HistoryCatalogItem[] {
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const filtered = items.filter((item) => {
    const text = [item.title, item.displayUrl, item.description, ...item.projects].filter(Boolean).join(" ").toLocaleLowerCase("zh-CN");
    return quickViewMatches(item, filters.quickView, now)
      && (!query || text.includes(query))
      && (filters.categoryIds.length === 0 || filters.categoryIds.some((value) => item.categoryIds.includes(value)))
      && (filters.groupIds.length === 0 || filters.groupIds.some((value) => item.groupIds.includes(value)))
      && (filters.projects.length === 0 || filters.projects.some((value) => item.projects.includes(value)))
      && (filters.types.length === 0 || filters.types.some((value) => item.types.includes(value)))
      && timeMatches(item, filters.times, now)
      && (filters.access.length === 0 || filters.access.some((value) => item.access.includes(value)))
      && (filters.resource.length === 0 || filters.resource.includes(item.resource))
      && frequencyMatches(item, filters.frequencies, now)
      && (filters.bookmarkStates.length === 0 || filters.bookmarkStates.some((value) => value === (item.bookmarked ? "bookmarked" : "unbookmarked")));
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === "recent") return b.lastVisitTime - a.lastVisitTime;
    if (filters.sort === "visits") return b.visitCount - a.visitCount || b.lastVisitTime - a.lastVisitTime;
    if (filters.sort === "oldest") return a.lastVisitTime - b.lastVisitTime;
    return b.score - a.score || b.lastVisitTime - a.lastVisitTime;
  });
}

export function paginateHistoryCatalog(items: HistoryCatalogItem[], requestedPage: number, pageSize = 30) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, Math.floor(requestedPage) || 1));
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageCount,
    total: items.length,
  };
}
