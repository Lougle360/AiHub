import {
  ArrowSquareOut,
  BookmarksSimple,
  ClockCounterClockwise,
  FunnelSimple,
  MagnifyingGlass,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import {
  EMPTY_HISTORY_FILTERS,
  buildHistoryCatalog,
  filterHistoryCatalog,
  paginateHistoryCatalog,
  type HistoryAccessFacet,
  type HistoryBookmarkState,
  type HistoryCatalogFilters,
  type HistoryFrequencyFacet,
  type HistoryQuickView,
  type HistoryResourceFacet,
  type HistoryTimeFacet,
} from "@/domain/historyCatalog";
import type { BookmarkRecord, BookmarkTypeFacet, HistoryEntry } from "@/domain/types";
import type { AppRuntime } from "@/services/runtime";

const PAGE_SIZE = 30;

const QUICK_VIEWS: Array<{ id: HistoryQuickView; label: string; note: string }> = [
  { id: "smart", label: "智能找回", note: "搜索与多条件定位" },
  { id: "all", label: "全部网址", note: "所有去重网址" },
  { id: "tasks", label: "最近任务", note: "按近期活动暂代" },
  { id: "repeated", label: "近期常用", note: "14 天内多次使用" },
  { id: "resources", label: "我的资源", note: "已确认与候选入口" },
  { id: "unbookmarked", label: "高频未收藏", note: "访问 6 次以上" },
];

const TYPE_OPTIONS: Array<[BookmarkTypeFacet, string]> = [
  ["tutorial", "教程"], ["tool", "工具"], ["documentation", "技术文档"],
  ["resource", "资源素材"], ["admin", "管理后台"], ["account", "账号入口"],
  ["collaboration", "沟通协作"], ["reference", "资讯参考"], ["payment", "支付交易"],
];
const TIME_OPTIONS: Array<[HistoryTimeFacet, string]> = [
  ["today", "今天"], ["yesterday", "昨天"], ["7d", "最近 7 天"], ["30d", "最近 30 天"], ["year", "今年"],
];
const ACCESS_OPTIONS: Array<[HistoryAccessFacet, string]> = [
  ["public", "无需登录"], ["login-optional", "可选登录"], ["login-required", "必须登录"], ["unknown", "无法判断"],
];
const RESOURCE_OPTIONS: Array<[HistoryResourceFacet, string]> = [
  ["mine", "我的资源"], ["candidate", "我的资源候选"], ["public", "公共资源"],
];
const FREQUENCY_OPTIONS: Array<[HistoryFrequencyFacet, string]> = [
  ["once", "1 次"], ["2-5", "2–5 次"], ["6-20", "6–20 次"], ["20+", "20 次以上"], ["repeated", "最近反复访问"],
];
const BOOKMARK_OPTIONS: Array<[HistoryBookmarkState, string]> = [
  ["bookmarked", "已收藏"], ["unbookmarked", "未收藏"],
];

interface HistoryPageProps {
  runtime: AppRuntime;
  bookmarks: BookmarkRecord[];
  categoryIds: string[];
  groupIds: string[];
  onCategoryIdsChange(value: string[]): void;
  onGroupIdsChange(value: string[]): void;
  onFacetCountsChange?(counts: Record<string, number>): void;
}

function toggleValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function formatDate(value: number): string {
  return new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(value);
}

export function HistoryPage({
  runtime,
  bookmarks,
  categoryIds,
  groupIds,
  onCategoryIdsChange,
  onGroupIdsChange,
  onFacetCountsChange,
}: HistoryPageProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryInput, setQueryInput] = useState(EMPTY_HISTORY_FILTERS.query);
  const [localFilters, setLocalFilters] = useState<HistoryCatalogFilters>(() => ({ ...EMPTY_HISTORY_FILTERS }));
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    setLoading(true);
    void runtime.searchHistory({ text: "", maxResults: 10_000 }).then((result) => {
      if (!active) return;
      setEntries(result);
      setLoading(false);
    });
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLocalFilters((current) => ({ ...current, query: queryInput }));
      setPage(1);
    }, queryInput ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  const items = useMemo(() => buildHistoryCatalog(entries, bookmarks, now), [bookmarks, entries, now]);
  const filters = useMemo(() => ({ ...localFilters, categoryIds, groupIds }), [categoryIds, groupIds, localFilters]);
  const filteredItems = useMemo(() => filterHistoryCatalog(items, filters, now), [filters, items, now]);
  const paginated = useMemo(() => paginateHistoryCatalog(filteredItems, page, PAGE_SIZE), [filteredItems, page]);
  const quickCounts = useMemo(() => Object.fromEntries(QUICK_VIEWS.map((view) => [
    view.id,
    filterHistoryCatalog(items, { ...EMPTY_HISTORY_FILTERS, quickView: view.id }, now).length,
  ])) as Record<HistoryQuickView, number>, [items, now]);
  const projects = useMemo(() => [...new Set(items.flatMap((item) => item.projects))].sort((a, b) => a.localeCompare(b, "zh-CN")), [items]);

  useEffect(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      for (const categoryId of item.categoryIds) counts[categoryId] = (counts[categoryId] ?? 0) + 1;
      for (const groupId of item.groupIds) counts[groupId] = (counts[groupId] ?? 0) + 1;
    }
    onFacetCountsChange?.(counts);
  }, [items, onFacetCountsChange]);

  function updateFilters(updater: (current: HistoryCatalogFilters) => HistoryCatalogFilters) {
    setLocalFilters(updater);
    setPage(1);
  }

  function clearAll() {
    setQueryInput("");
    setLocalFilters({ ...EMPTY_HISTORY_FILTERS });
    onCategoryIdsChange([]);
    onGroupIdsChange([]);
    setPage(1);
  }

  const selectedLabels: Array<{ key: string; label: string; remove(): void }> = [];
  if (queryInput.trim()) selectedLabels.push({ key: "query", label: `搜索：${queryInput.trim()}`, remove: () => setQueryInput("") });
  for (const [key, label] of TYPE_OPTIONS.filter(([key]) => localFilters.types.includes(key))) selectedLabels.push({ key: `type-${key}`, label, remove: () => updateFilters((current) => ({ ...current, types: toggleValue(current.types, key) })) });
  for (const [key, label] of TIME_OPTIONS.filter(([key]) => localFilters.times.includes(key))) selectedLabels.push({ key: `time-${key}`, label, remove: () => updateFilters((current) => ({ ...current, times: toggleValue(current.times, key) })) });
  for (const [key, label] of ACCESS_OPTIONS.filter(([key]) => localFilters.access.includes(key))) selectedLabels.push({ key: `access-${key}`, label, remove: () => updateFilters((current) => ({ ...current, access: toggleValue(current.access, key) })) });
  for (const [key, label] of RESOURCE_OPTIONS.filter(([key]) => localFilters.resource.includes(key))) selectedLabels.push({ key: `resource-${key}`, label, remove: () => updateFilters((current) => ({ ...current, resource: toggleValue(current.resource, key) })) });
  for (const [key, label] of FREQUENCY_OPTIONS.filter(([key]) => localFilters.frequencies.includes(key))) selectedLabels.push({ key: `frequency-${key}`, label, remove: () => updateFilters((current) => ({ ...current, frequencies: toggleValue(current.frequencies, key) })) });
  for (const [key, label] of BOOKMARK_OPTIONS.filter(([key]) => localFilters.bookmarkStates.includes(key))) selectedLabels.push({ key: `bookmark-${key}`, label, remove: () => updateFilters((current) => ({ ...current, bookmarkStates: toggleValue(current.bookmarkStates, key) })) });
  for (const project of localFilters.projects) selectedLabels.push({ key: `project-${project}`, label: project, remove: () => updateFilters((current) => ({ ...current, projects: toggleValue(current.projects, project) })) });
  if (categoryIds.length || groupIds.length) selectedLabels.push({ key: "classification", label: "左侧网站分类", remove: () => { onCategoryIdsChange([]); onGroupIdsChange([]); } });

  return (
    <section className="history-page" aria-label="浏览记录">
      <div className="history-command-deck">
        <header className="history-titlebar">
          <span className="history-title-icon"><ClockCounterClockwise size={22} weight="duotone" /></span>
          <span><span className="directory-page-eyebrow">BROWSING HISTORY CATALOG</span><strong>历史记录</strong><small>按访问意图、时间和来源找回浏览过的网址。</small></span>
          <span className="history-local-badge">仅保存在本机</span>
        </header>

        <label className="history-main-search">
          <Sparkle size={18} weight="fill" />
          <input type="search" aria-label="搜索访问记录" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="搜索标题、网址或项目，例如：Chrome API" />
          <MagnifyingGlass size={20} />
        </label>

        {selectedLabels.length > 0 && (
          <div className="history-selected-filters" aria-label="已选条件">
            <span><FunnelSimple size={15} /> 已选</span>
            {selectedLabels.map((item) => <button type="button" key={item.key} onClick={item.remove}>{item.label}<X size={12} /></button>)}
            <button type="button" className="history-clear-all" onClick={clearAll}>清空全部</button>
          </div>
        )}

        <div className="history-facet-matrix history-core-facets">
          <FacetRow label="网站类型" ariaLabel="网站类型筛选" options={TYPE_OPTIONS} selected={localFilters.types} onToggle={(value) => updateFilters((current) => ({ ...current, types: toggleValue(current.types, value) }))} />
          <FacetRow label="访问时间" ariaLabel="访问时间筛选" options={TIME_OPTIONS} selected={localFilters.times} onToggle={(value) => updateFilters((current) => ({ ...current, times: toggleValue(current.times, value) }))} />
        </div>

        <button type="button" className="history-filter-toggle" aria-expanded={advancedOpen} aria-controls="history-advanced-filters" onClick={() => setAdvancedOpen((open) => !open)}>
          <FunnelSimple size={15} />{advancedOpen ? "收起更多筛选" : "展开更多筛选"}
        </button>

        {advancedOpen && <div id="history-advanced-filters" className="history-advanced-filters">
          <nav className="history-quick-views" aria-label="访问记录快捷视图">
            <div role="tablist" aria-label="访问记录视图">
            {QUICK_VIEWS.map((view) => (
              <button type="button" role="tab" aria-selected={localFilters.quickView === view.id} className={localFilters.quickView === view.id ? "active" : ""} key={view.id} title={view.note} onClick={() => updateFilters((current) => ({ ...current, quickView: view.id }))}>
                <span>{view.label}</span><strong>{quickCounts[view.id]}</strong>
              </button>
            ))}
            </div>
          </nav>
          <div className="history-facet-matrix history-advanced-facet-matrix">
            {projects.length > 0 && <FacetRow label="项目" ariaLabel="项目筛选" options={projects.map((project) => [project, project])} selected={localFilters.projects} onToggle={(value) => updateFilters((current) => ({ ...current, projects: toggleValue(current.projects, value) }))} />}
            <FacetRow label="登录状态" ariaLabel="登录状态筛选" options={ACCESS_OPTIONS} selected={localFilters.access} onToggle={(value) => updateFilters((current) => ({ ...current, access: toggleValue(current.access, value) }))} />
            <FacetRow label="资源归属" ariaLabel="资源归属筛选" options={RESOURCE_OPTIONS} selected={localFilters.resource} onToggle={(value) => updateFilters((current) => ({ ...current, resource: toggleValue(current.resource, value) }))} />
            <FacetRow label="访问频率" ariaLabel="访问频率筛选" options={FREQUENCY_OPTIONS} selected={localFilters.frequencies} onToggle={(value) => updateFilters((current) => ({ ...current, frequencies: toggleValue(current.frequencies, value) }))} />
            <FacetRow label="收藏状态" ariaLabel="收藏状态筛选" options={BOOKMARK_OPTIONS} selected={localFilters.bookmarkStates} onToggle={(value) => updateFilters((current) => ({ ...current, bookmarkStates: toggleValue(current.bookmarkStates, value) }))} />
          </div>
        </div>}
      </div>

      <div className="history-result-toolbar">
        <div><h2>网址结果 <strong>{paginated.total}</strong></h2></div>
        <label>排序<select value={localFilters.sort} onChange={(event) => updateFilters((current) => ({ ...current, sort: event.target.value as HistoryCatalogFilters["sort"] }))}><option value="relevance">综合排序</option><option value="recent">最近访问</option><option value="visits">访问最多</option><option value="oldest">最早访问</option></select></label>
      </div>

      <div className="history-results" aria-live="polite">
        {loading ? <p className="history-empty">正在读取本机浏览记录…</p> : paginated.total === 0 ? <div className="history-empty"><strong>没有符合全部条件的网址</strong><span>可以删除一项筛选条件，或清空后重新搜索。</span></div> : paginated.items.map((item) => (
          <article className="history-result-card" data-testid="history-result" key={item.urlKey}>
            <div className="history-site-mark" aria-hidden="true">{item.hostname.slice(0, 1).toUpperCase()}</div>
            <div className="history-result-main">
              <div className="history-result-heading"><h3>{item.title}</h3><span>{item.displayUrl}</span></div>
              <p className={item.description ? "" : "history-description-empty"}>{item.description ?? "尚未保存正文，当前仅可按标题、网址与访问行为检索。"}</p>
              <div className="history-result-tags">
                {item.projects.map((project) => <span className="project" key={project}>{project}</span>)}
                {item.resource === "mine" && <span className="resource">我的资源</span>}
                {item.resource === "candidate" && <span className="candidate">我的资源候选</span>}
                {item.bookmarked && <span><BookmarksSimple size={12} /> 已收藏</span>}
                {item.matchReasons.slice(0, 2).map((reason) => <span key={reason}>{reason}</span>)}
              </div>
            </div>
            <div className="history-result-facts"><strong>{item.visitCount}</strong><span>累计访问</span><time>{formatDate(item.lastVisitTime)}</time></div>
            <button type="button" className="history-open-url" aria-label={`打开 ${item.title}`} onClick={() => void runtime.openUrl(item.url, true)}><ArrowSquareOut size={17} /><span>打开</span></button>
          </article>
        ))}
      </div>

      {paginated.total > 0 && (
        <nav className="history-pagination" aria-label="访问记录分页">
          <button type="button" disabled={paginated.page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>上一页</button>
          <span>第 {paginated.page} / {paginated.pageCount} 页</span>
          <button type="button" disabled={paginated.page >= paginated.pageCount} onClick={() => setPage((value) => Math.min(paginated.pageCount, value + 1))}>下一页</button>
        </nav>
      )}
    </section>
  );
}

function FacetRow<T extends string>({ label, ariaLabel, options, selected, onToggle }: {
  label: string;
  ariaLabel: string;
  options: Array<readonly [T, string]>;
  selected: T[];
  onToggle(value: T): void;
}) {
  return (
    <div className="history-facet-row" role="group" aria-label={ariaLabel}>
      <strong>{label}</strong>
      <div>{options.map(([value, optionLabel]) => <button type="button" className={selected.includes(value) ? "active" : ""} aria-pressed={selected.includes(value)} key={value} onClick={() => onToggle(value)}>{optionLabel}</button>)}</div>
    </div>
  );
}
