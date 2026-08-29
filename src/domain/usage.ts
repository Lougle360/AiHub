import { normalizeHistoryUrl } from "@/domain/history";
import type { UsageSession, UsageStat } from "@/domain/types";

const MIN_ACTIVE_MS = 15_000;
const MAX_SESSION_MS = 4 * 60 * 60 * 1_000;

export function usageDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function usageWindowStartKey(now: number, days: number): string {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - Math.max(0, days - 1));
  return usageDateKey(start.getTime());
}

export function activeMsInWindow(stat: UsageStat, now = Date.now(), days = 30): number {
  const startKey = usageWindowStartKey(now, days);
  const endKey = usageDateKey(now);
  return Object.entries(stat.dailyActiveMs ?? {}).reduce(
    (total, [dateKey, activeMs]) =>
      dateKey >= startKey && dateKey <= endKey ? total + Math.max(0, activeMs) : total,
    0,
  );
}

export function isTrackableHistoryUrl(url: string): boolean {
  return normalizeHistoryUrl(url) !== undefined;
}

export function createUsageSession(
  tabId: number,
  windowId: number,
  url: string,
  title: string,
  startedAt = Date.now(),
): UsageSession {
  return { tabId, windowId, url, title, startedAt };
}

export function settleUsageSession(session: UsageSession, endedAt = Date.now()): UsageStat | undefined {
  const urlKey = normalizeHistoryUrl(session.url);
  const elapsed = Math.min(MAX_SESSION_MS, Math.max(0, endedAt - session.startedAt));
  if (!urlKey || elapsed < MIN_ACTIVE_MS) return undefined;
  return {
    urlKey,
    url: session.url,
    title: session.title,
    activeMs: elapsed,
    dailyActiveMs: { [usageDateKey(endedAt)]: elapsed },
    lastActiveAt: endedAt,
    updatedAt: endedAt,
  };
}
