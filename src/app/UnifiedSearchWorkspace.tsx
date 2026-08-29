import { ArrowSquareOut, BookmarksSimple, ClockCounterClockwise } from "@phosphor-icons/react";
import { useState } from "react";
import type { BookmarkRecord, HistoryEntry } from "@/domain/types";
import type { AppRuntime } from "@/services/runtime";
import { BookmarkIcon } from "./BookmarkIcon";

interface UnifiedItem {
  key: string;
  title: string;
  url: string;
  bookmark?: BookmarkRecord;
  history?: HistoryEntry;
}

function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return url;
  }
}

export function UnifiedSearchWorkspace({ query, bookmarks, history, runtime, openInNewTab }: {
  query: string;
  bookmarks: BookmarkRecord[];
  history: HistoryEntry[];
  runtime: AppRuntime;
  openInNewTab: boolean;
}) {
  const [source, setSource] = useState<"all" | "bookmarks" | "history">("all");
  const merged = new Map<string, UnifiedItem>();
  for (const bookmark of bookmarks) {
    const key = normalizeUrl(bookmark.url);
    merged.set(key, { key, title: bookmark.title, url: bookmark.url, bookmark });
  }
  for (const entry of history) {
    const key = normalizeUrl(entry.url);
    const existing = merged.get(key);
    merged.set(key, existing ? { ...existing, history: entry } : { key, title: entry.title, url: entry.url, history: entry });
  }
  const needle = query.trim().toLocaleLowerCase();
  const results = [...merged.values()]
    .filter((item) => source === "all" || (source === "bookmarks" ? Boolean(item.bookmark) : Boolean(item.history)))
    .filter((item) => !needle || `${item.title} ${item.url} ${item.bookmark?.tags.join(" ") ?? ""} ${item.bookmark?.aiTags.join(" ") ?? ""}`.toLocaleLowerCase().includes(needle))
    .sort((a, b) => (b.history?.lastVisitTime ?? b.bookmark?.dateAdded ?? 0) - (a.history?.lastVisitTime ?? a.bookmark?.dateAdded ?? 0))
    .slice(0, 60);

  return (
    <section className="unified-search-workspace" aria-label="综合搜索工作区">
      <header><span>UNIFIED RETRIEVAL</span><h1>找到曾经见过的那个网址</h1><p>同时检索收藏与浏览记录，再通过来源和时间逐层缩小范围。</p></header>
      <div className="unified-search-layout">
        <aside className="unified-search-facets" role="region" aria-label="搜索范围">
          <section>
            <span>来源</span>
            {([[
              "all", "全部来源"
            ], ["bookmarks", "收藏网址"], ["history", "浏览历史"]] as const).map(([value, label]) => (
              <button type="button" key={value} className={source === value ? "active" : ""} aria-pressed={source === value} onClick={() => setSource(value)}>{label}</button>
            ))}
          </section>
          <section>
            <span>检索字段</span>
            <p>标题 · 域名 · 标签</p>
          </section>
          <section>
            <span>时间范围</span>
            <p>全部时间</p>
          </section>
        </aside>
        <div className="unified-search-result-column">
          <div className="unified-search-summary"><strong>{results.length}</strong><span>{needle ? `条与“${query.trim()}”相关的结果` : "条最近使用的网址"}</span></div>
          <div className="unified-search-results">
        {results.map((item) => (
          <button type="button" key={item.key} onClick={() => void runtime.openUrl(item.url, openInNewTab)}>
            {item.bookmark ? <BookmarkIcon bookmark={item.bookmark} source={runtime.faviconUrl(item.bookmark)} /> : <span className="unified-history-mark">{item.title.slice(0, 1).toUpperCase()}</span>}
            <span className="unified-search-copy"><strong>{item.title}</strong><small>{item.url}</small></span>
            <span className="unified-search-sources">
              {item.bookmark && <small><BookmarksSimple size={12} />已收藏</small>}
              {item.history && <small><ClockCounterClockwise size={12} />访问 {item.history.visitCount} 次</small>}
            </span>
            <ArrowSquareOut size={16} />
          </button>
        ))}
        {results.length === 0 && <div className="unified-search-empty">没有匹配的网址，试试缩短关键词或切换搜索引擎。</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
