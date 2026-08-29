import { ArrowClockwise, CheckCircle, FolderSimple, X } from "@phosphor-icons/react";
import type {
  BookmarkImportSummary,
  BookmarkSyncChanges,
} from "@/domain/bookmarkImport";

interface BookmarkImportStatusProps {
  summary: BookmarkImportSummary;
  busy?: boolean;
  onRefresh(): Promise<void> | void;
  onDismiss?: () => void;
  compact?: boolean;
  changes?: BookmarkSyncChanges;
}

export function BookmarkImportStatus({
  summary,
  busy = false,
  onRefresh,
  onDismiss,
  compact = false,
  changes,
}: BookmarkImportStatusProps) {
  const readTime = new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(summary.lastReadAt));

  return (
    <section
      className={`bookmark-import-status${compact ? " is-compact" : ""}`}
      role="status"
      aria-label="Chrome 书签导入结果"
    >
      <span className="bookmark-import-emblem"><CheckCircle size={24} weight="fill" /></span>
      <div className="bookmark-import-copy">
        <strong>Chrome 书签已读取</strong>
        <p>
          已载入 <b>{summary.bookmarkCount}</b> 个网址、识别 <b>{summary.folderCount}</b> 个文件夹；
          原有 Chrome 书签没有被移动或修改。
        </p>
        {changes && (
          <p className="bookmark-import-changes">
            本次同步：新增 <b>{changes.added}</b> 个、更新 <b>{changes.updated}</b> 个、
            移除 <b>{changes.removed}</b> 个。
          </p>
        )}
        <small><FolderSimple size={14} /> 最近读取：{readTime}</small>
      </div>
      <button
        type="button"
        className="bookmark-import-refresh"
        disabled={busy}
        onClick={() => void onRefresh()}
        aria-label="重新读取 Chrome 书签"
      >
        <ArrowClockwise size={17} className={busy ? "is-spinning" : undefined} />
        {busy ? "正在读取…" : "重新读取"}
      </button>
      {onDismiss && (
        <button
          type="button"
          className="bookmark-import-dismiss"
          onClick={onDismiss}
          aria-label="关闭导入结果"
        >
          <X size={17} />
        </button>
      )}
    </section>
  );
}
