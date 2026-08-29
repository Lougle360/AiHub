import { ClockCountdown, Sparkle } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { RankedBookmark } from "@/domain/types";
import type { AppRuntime } from "@/services/runtime";
import { BookmarkIcon } from "./BookmarkIcon";

function formatActiveTime(activeMs: number): string {
  if (activeMs < 60_000) return "不足1分钟";
  const totalMinutes = Math.round(activeMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}分钟`;
  return minutes === 0 ? `${hours}小时` : `${hours}小时${minutes}分钟`;
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function DeepUsageWorkspace({
  items,
  runtime,
  openInNewTab,
  action,
}: {
  items: RankedBookmark[];
  runtime: AppRuntime;
  openInNewTab: boolean;
  action?: ReactNode;
}) {
  const usesFallback = items.length > 0 && items.some((item) => item.activeMs === 0);
  return (
    <section className="deep-usage-workspace" aria-label="常用网址">
      <header>
        <span className="deep-usage-emblem"><ClockCountdown size={21} weight="duotone" /></span>
        <div>
          <h1>常用网址</h1>
          <p>最近经常使用的 10 个网址</p>
        </div>
        <div className="deep-usage-header-actions">
          {usesFallback && <small><Sparkle size={14} />正在积累使用数据，当前按访问频率排序</small>}
          {action}
        </div>
      </header>
      {items.length > 0 ? (
        <div className="deep-usage-grid">
          {items.slice(0, 10).map((item) => (
            <button
              type="button"
              key={item.bookmark.id}
              aria-label={item.bookmark.title}
              title={`${item.bookmark.title}\n${item.bookmark.url}`}
              onClick={(event) => void runtime.openUrl(item.bookmark.url, event.ctrlKey || event.metaKey || event.shiftKey || openInNewTab)}
              onAuxClick={(event) => { if (event.button === 1) void runtime.openUrl(item.bookmark.url, true); }}
            >
              <BookmarkIcon bookmark={item.bookmark} source={runtime.faviconUrl(item.bookmark)} />
              <span className="deep-usage-copy">
                <strong>{item.bookmark.title}</strong>
                <span>{hostname(item.bookmark.url)}</span>
              </span>
              <small className={item.activeMs > 0 ? "is-measured" : "is-fallback"}>
                {item.activeMs > 0 ? formatActiveTime(item.activeMs) : "频率推荐"}
              </small>
            </button>
          ))}
        </div>
      ) : (
        <div className="deep-usage-empty">使用已收藏的网址后，这里会自动出现最多 10 个常用入口。</div>
      )}
    </section>
  );
}
