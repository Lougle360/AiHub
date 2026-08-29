import {
  ArrowSquareOut,
  BookmarksSimple,
  FunnelSimple,
  MagnifyingGlass,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import {
  BOOKMARK_TYPE_LABELS,
  BOOKMARK_USAGE_LABELS,
  filterBookmarkMarketplace,
  type BookmarkMarketplaceFilters,
  type BookmarkMarketplaceItem,
  type BookmarkMarketplaceSort,
  type BookmarkUsageFacet,
} from "@/domain/bookmarkMarketplace";
import type { BookmarkCategory, BookmarkTypeFacet } from "@/domain/types";
import type { AppRuntime } from "@/services/runtime";
import { BookmarkIcon } from "./BookmarkIcon";

const TYPE_ORDER = Object.keys(BOOKMARK_TYPE_LABELS) as BookmarkTypeFacet[];
const USAGE_ORDER = Object.keys(BOOKMARK_USAGE_LABELS) as BookmarkUsageFacet[];
const QUICK_VIEWS: Array<{ label: string; usage?: BookmarkUsageFacet }> = [
  { label: "全部收藏" },
  { label: "常用网址", usage: "frequent" },
  { label: "最近使用", usage: "recent" },
  { label: "最近新增", usage: "new" },
  { label: "长期未用", usage: "long-unused" },
  { label: "待重新发现", usage: "never-revisited" },
];

function toggle<T extends string>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function BookmarkMarketplace({
  items,
  categories,
  filters,
  sort,
  runtime,
  openInNewTab,
  onFiltersChange,
  onSortChange,
}: {
  items: BookmarkMarketplaceItem[];
  categories: BookmarkCategory[];
  filters: BookmarkMarketplaceFilters;
  sort: BookmarkMarketplaceSort;
  runtime: AppRuntime;
  openInNewTab: boolean;
  onFiltersChange(filters: BookmarkMarketplaceFilters): void;
  onSortChange(sort: BookmarkMarketplaceSort): void;
}) {
  const results = filterBookmarkMarketplace(items, filters, sort);
  const [query, setQuery] = useState("");
  const visibleResults = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("zh-CN");
    if (!normalized) return results;
    return results.filter((item) => [
      item.bookmark.title,
      item.bookmark.url,
      item.bookmark.summary,
      item.categoryTitle,
      item.groupTitle,
      ...item.bookmark.tags,
      ...item.bookmark.aiTags,
      ...item.projects,
    ].filter(Boolean).join(" ").toLocaleLowerCase("zh-CN").includes(normalized));
  }, [query, results]);
  const projects = [...new Set(items.flatMap((item) => item.projects))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const selected = [
    ...filters.categoryIds.map((id) => ({ kind: "category" as const, value: id, label: categories.find((category) => category.id === id)?.title ?? id })),
    ...filters.groupIds.map((id) => ({
      kind: "group" as const,
      value: id,
      label: categories.flatMap((category) => category.groups).find((group) => group.id === id)?.title ?? id,
    })),
    ...filters.types.map((value) => ({ kind: "type" as const, value, label: BOOKMARK_TYPE_LABELS[value] })),
    ...filters.usage.map((value) => ({ kind: "usage" as const, value, label: BOOKMARK_USAGE_LABELS[value] })),
    ...filters.projects.map((value) => ({ kind: "project" as const, value, label: value })),
  ];

  function removeSelected(kind: typeof selected[number]["kind"], value: string) {
    if (kind === "category") onFiltersChange({ ...filters, categoryIds: filters.categoryIds.filter((item) => item !== value) });
    if (kind === "group") onFiltersChange({ ...filters, groupIds: filters.groupIds.filter((item) => item !== value) });
    if (kind === "type") onFiltersChange({ ...filters, types: filters.types.filter((item) => item !== value) });
    if (kind === "usage") onFiltersChange({ ...filters, usage: filters.usage.filter((item) => item !== value) });
    if (kind === "project") onFiltersChange({ ...filters, projects: filters.projects.filter((item) => item !== value) });
  }

  return (
    <section className="bookmark-marketplace" aria-label="网址筛选">
      <header className="marketplace-page-header">
        <span className="marketplace-page-icon"><BookmarksSimple size={22} weight="duotone" /></span>
        <div><span className="directory-page-eyebrow">BOOKMARK CATALOG</span><h1>收藏网址</h1><p>先沿类目逐层定位，再用标签、来源和使用情况继续缩小范围。</p></div>
        <span className="marketplace-local-badge">与 Chrome 书签同步</span>
      </header>

      <nav className="marketplace-quick-views" aria-label="收藏快捷视图">
        {QUICK_VIEWS.map((view) => {
          const active = view.usage ? filters.usage.length === 1 && filters.usage[0] === view.usage : filters.usage.length === 0;
          const count = view.usage ? items.filter((item) => item.usage.includes(view.usage!)).length : items.length;
          return <button type="button" key={view.label} className={active ? "active" : ""} aria-pressed={active} onClick={() => onFiltersChange({ ...filters, usage: view.usage ? [view.usage] : [] })}><span>{view.label}</span><strong>{count}</strong></button>;
        })}
      </nav>

      <label className="marketplace-search">
        <Sparkle size={18} weight="fill" />
        <input type="search" aria-label="搜索收藏网址" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题、网址、标签或项目，例如：图片压缩" />
        <MagnifyingGlass size={20} />
      </label>

      <div className="marketplace-filter-heading"><FunnelSimple size={17} weight="duotone" /><strong>组合筛选</strong><span>可以同时选择多个条件</span></div>

      <div className="marketplace-facets">
        <FacetRow label="网址类型">
          {TYPE_ORDER.map((type) => (
            <button type="button" key={type} className={filters.types.includes(type) ? "active" : ""} onClick={() => onFiltersChange({ ...filters, types: toggle(filters.types, type) })}>
              {BOOKMARK_TYPE_LABELS[type]}
            </button>
          ))}
        </FacetRow>
        <FacetRow label="使用状态">
          {USAGE_ORDER.map((usage) => (
            <button type="button" key={usage} className={filters.usage.includes(usage) ? "active" : ""} onClick={() => onFiltersChange({ ...filters, usage: toggle(filters.usage, usage) })}>
              {BOOKMARK_USAGE_LABELS[usage]}
            </button>
          ))}
        </FacetRow>
        {projects.length > 0 && (
          <FacetRow label="所属项目">
            {projects.map((project) => (
              <button type="button" key={project} className={filters.projects.includes(project) ? "active" : ""} onClick={() => onFiltersChange({ ...filters, projects: toggle(filters.projects, project) })}>
                {project}
              </button>
            ))}
          </FacetRow>
        )}
      </div>

      {selected.length > 0 && (
        <div className="marketplace-selected" aria-label="已选筛选条件">
          <span>已选</span>
          {selected.map((item) => (
            <button type="button" key={`${item.kind}-${item.value}`} aria-label={`移除筛选：${item.label}`} onClick={() => removeSelected(item.kind, item.value)}>
              {item.label}<X size={12} />
            </button>
          ))}
          <button type="button" className="marketplace-clear" onClick={() => onFiltersChange({ categoryIds: [], groupIds: [], types: [], usage: [], projects: [] })}>清空筛选</button>
        </div>
      )}

      <div className="marketplace-toolbar">
        <strong>找到 {visibleResults.length} 个网址</strong>
        <label>
          <span>排序</span>
          <select aria-label="排序方式" value={sort} onChange={(event) => onSortChange(event.target.value as BookmarkMarketplaceSort)}>
            <option value="relevance">AI 综合</option>
            <option value="dwell">有效停留</option>
            <option value="recent">最近访问</option>
            <option value="visits">访问频率</option>
            <option value="added">收藏时间</option>
          </select>
        </label>
      </div>

      {visibleResults.length > 0 ? (
        <div className="marketplace-results">
          {visibleResults.map((item) => (
            <button
              type="button"
              className="marketplace-bookmark"
              key={item.bookmark.id}
              aria-label={item.bookmark.title}
              onClick={(event) => void runtime.openUrl(item.bookmark.url, event.ctrlKey || event.metaKey || event.shiftKey || openInNewTab)}
              onAuxClick={(event) => { if (event.button === 1) void runtime.openUrl(item.bookmark.url, true); }}
            >
              <BookmarkIcon bookmark={item.bookmark} source={runtime.faviconUrl(item.bookmark)} />
              <span className="marketplace-bookmark-copy">
                <span className="marketplace-bookmark-heading"><strong>{item.bookmark.title}</strong><small>{hostname(item.bookmark.url)}</small></span>
                <span className={`marketplace-bookmark-summary${item.bookmark.summary ? "" : " is-empty"}`}>{item.bookmark.summary ?? "尚未保存网页描述，可按标题、网址、分类和使用情况查找。"}</span>
                <span className="marketplace-bookmark-meta">
                  {item.categoryTitle && <small>{item.categoryTitle}</small>}
                  {item.groupTitle && <small>{item.groupTitle}</small>}
                  {item.projects.slice(0, 2).map((project) => <small className="project" key={project}>{project}</small>)}
                </span>
              </span>
              <span className="marketplace-bookmark-tags">
                {item.types.slice(0, 2).map((type) => <small key={type}>{BOOKMARK_TYPE_LABELS[type]}</small>)}
              </span>
              <span className="marketplace-open-action"><ArrowSquareOut size={16} />打开</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="marketplace-empty"><strong>没有符合全部条件的网址</strong><span>可以移除一个筛选条件，扩大查找范围。</span></div>
      )}
    </section>
  );
}

function FacetRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="marketplace-facet-row"><strong>{label}</strong><div>{children}</div></div>;
}
