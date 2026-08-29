import { normalizeHistoryUrl } from "@/domain/history";
import { activeMsInWindow } from "@/domain/usage";
import type {
  BookmarkCategory,
  BookmarkRecord,
  BookmarkTypeFacet,
  HistoryEntry,
  UsageStat,
} from "@/domain/types";

export type BookmarkUsageFacet = "frequent" | "recent" | "new" | "long-unused" | "never-revisited";
export type BookmarkMarketplaceSort = "relevance" | "recent" | "visits" | "added" | "dwell";

export interface BookmarkMarketplaceFilters {
  categoryIds: string[];
  groupIds: string[];
  types: BookmarkTypeFacet[];
  usage: BookmarkUsageFacet[];
  projects: string[];
}

export interface BookmarkMarketplaceItem {
  bookmark: BookmarkRecord;
  categoryId?: string;
  categoryTitle?: string;
  groupTitle?: string;
  groupId?: string;
  types: BookmarkTypeFacet[];
  usage: BookmarkUsageFacet[];
  projects: string[];
  visitCount: number;
  lastVisitTime: number;
  activeMs: number;
  score: number;
}

export const BOOKMARK_TYPE_LABELS: Record<BookmarkTypeFacet, string> = {
  tutorial: "教程",
  tool: "工具",
  resource: "资源素材",
  documentation: "技术文档",
  admin: "管理后台",
  account: "账号入口",
  collaboration: "沟通协作",
  reference: "资讯参考",
  payment: "支付交易",
};

export const BOOKMARK_USAGE_LABELS: Record<BookmarkUsageFacet, string> = {
  frequent: "常用",
  recent: "最近使用",
  new: "最近新增",
  "long-unused": "长期未用",
  "never-revisited": "从未再次打开",
};

const TYPE_PATTERNS: Array<[BookmarkTypeFacet, RegExp]> = [
  ["tutorial", /教程|课程|入门|学习|指南|教学|tutorial|course|learn|guide/i],
  ["documentation", /技术文档|开发文档|接口文档|\bapi\b|\bdocs?\b|developer|reference/i],
  ["admin", /控制台|管理后台|工作台|仪表盘|console|dashboard|admin/i],
  ["account", /登录|账号|账户|身份|邮箱|mail|login|account|passport/i],
  ["collaboration", /沟通|协作|会议|邮箱|飞书|notion|slack|mail|meeting|chat/i],
  ["payment", /银行|支付|支付宝|证券|账单|发票|bank|payment|wallet|finance/i],
  ["resource", /资源|素材|模板|字体|模型|下载|提示词|asset|template|font|download|prompt/i],
  ["tool", /工具|生成器|编辑器|助手|豆包|chatgpt|tool|generator|editor|assistant/i],
  ["reference", /资讯|新闻|报告|案例|百科|参考|news|report|case|wiki/i],
];

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

export function deriveBookmarkTypeFacets(
  bookmark: BookmarkRecord,
  placementLabels: string[] = [],
): BookmarkTypeFacet[] {
  const explicit = bookmark.facetTypes ?? [];
  const text = [
    bookmark.title,
    bookmark.url,
    bookmark.summary,
    ...bookmark.tags,
    ...bookmark.aiTags,
    ...bookmark.folderPath,
    ...placementLabels,
  ].filter(Boolean).join(" ");
  const inferred = TYPE_PATTERNS.flatMap(([type, pattern]) => pattern.test(text) ? [type] : []);
  return unique([...explicit, ...inferred]);
}

function extractProjects(bookmark: BookmarkRecord): string[] {
  const taggedProjects = [...bookmark.tags, ...bookmark.aiTags].flatMap((tag) => {
    const match = tag.match(/^(?:项目|project)\s*[:：]\s*(.+)$/i);
    return match?.[1]?.trim() ? [match[1].trim()] : [];
  });
  return unique([...(bookmark.projectIds ?? []), ...taggedProjects]);
}

function findPlacement(categories: BookmarkCategory[], bookmarkId: string) {
  for (const category of categories) {
    if (category.bookmarkIds.includes(bookmarkId)) {
      return { categoryId: category.id, categoryTitle: category.title };
    }
    for (const group of category.groups) {
      if (group.bookmarkIds.includes(bookmarkId)) {
        return { categoryId: category.id, categoryTitle: category.title, groupId: group.id, groupTitle: group.title };
      }
    }
  }
  return {};
}

export function buildBookmarkMarketplaceItems({
  bookmarks,
  categories,
  history,
  usage,
  now = Date.now(),
}: {
  bookmarks: BookmarkRecord[];
  categories: BookmarkCategory[];
  history: HistoryEntry[];
  usage: UsageStat[];
  now?: number;
}): BookmarkMarketplaceItem[] {
  const historyByUrl = new Map(history.map((entry) => [normalizeHistoryUrl(entry.url), entry]));
  const usageByUrl = new Map(usage.map((entry) => [entry.urlKey, entry]));
  return bookmarks.map((bookmark) => {
    const placement = findPlacement(categories, bookmark.id);
    const urlKey = normalizeHistoryUrl(bookmark.url);
    const visit = urlKey ? historyByUrl.get(urlKey) : undefined;
    const stat = urlKey ? usageByUrl.get(urlKey) : undefined;
    const activeMs = stat ? activeMsInWindow(stat, now, 30) : 0;
    const lastVisitTime = Math.max(visit?.lastVisitTime ?? 0, stat?.lastActiveAt ?? 0);
    const ageDays = lastVisitTime ? (now - lastVisitTime) / 86_400_000 : Number.POSITIVE_INFINITY;
    const addedAgeDays = bookmark.dateAdded ? (now - bookmark.dateAdded) / 86_400_000 : Number.POSITIVE_INFINITY;
    const usageFacets: BookmarkUsageFacet[] = [];
    if ((visit?.visitCount ?? 0) >= 10 || activeMs >= 60 * 60 * 1_000) usageFacets.push("frequent");
    if (ageDays <= 7) usageFacets.push("recent");
    if (addedAgeDays <= 30) usageFacets.push("new");
    if (ageDays >= 90) usageFacets.push("long-unused");
    if ((visit?.visitCount ?? 0) <= 1) usageFacets.push("never-revisited");
    const types = deriveBookmarkTypeFacets(bookmark, [placement.categoryTitle ?? "", placement.groupTitle ?? ""]);
    const score = Math.log1p(visit?.visitCount ?? 0) * 10
      + Math.log1p(activeMs / 60_000) * 8
      + (ageDays <= 7 ? 25 : ageDays <= 30 ? 10 : 0)
      + (addedAgeDays <= 30 ? 3 : 0);
    return {
      bookmark,
      ...placement,
      types,
      usage: usageFacets,
      projects: extractProjects(bookmark),
      visitCount: visit?.visitCount ?? 0,
      lastVisitTime,
      activeMs,
      score,
    };
  });
}

export function filterBookmarkMarketplace(
  items: BookmarkMarketplaceItem[],
  filters: BookmarkMarketplaceFilters,
  sort: BookmarkMarketplaceSort,
): BookmarkMarketplaceItem[] {
  const filtered = items.filter((item) =>
    (filters.categoryIds.length === 0 || (item.categoryId ? filters.categoryIds.includes(item.categoryId) : false))
    && (filters.groupIds.length === 0 || (item.groupId ? filters.groupIds.includes(item.groupId) : false))
    && (filters.types.length === 0 || filters.types.some((type) => item.types.includes(type)))
    && (filters.usage.length === 0 || filters.usage.some((usage) => item.usage.includes(usage)))
    && (filters.projects.length === 0 || filters.projects.some((project) => item.projects.includes(project)))
  );
  const compare = (a: BookmarkMarketplaceItem, b: BookmarkMarketplaceItem) => {
    if (sort === "dwell") return b.activeMs - a.activeMs || b.lastVisitTime - a.lastVisitTime;
    if (sort === "recent") return b.lastVisitTime - a.lastVisitTime;
    if (sort === "visits") return b.visitCount - a.visitCount || b.lastVisitTime - a.lastVisitTime;
    if (sort === "added") return (b.bookmark.dateAdded ?? 0) - (a.bookmark.dateAdded ?? 0);
    return b.score - a.score || b.lastVisitTime - a.lastVisitTime;
  };
  return [...filtered].sort(compare);
}
