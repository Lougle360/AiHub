import type { UsageSession } from "@/domain/types";
import { createUsageSession, isTrackableHistoryUrl, settleUsageSession } from "@/domain/usage";
import { addUsageSample } from "@/services/database";

let session: UsageSession | undefined;
let userIdle = false;

async function settle(now = Date.now()): Promise<void> {
  if (!session) return;
  const sample = settleUsageSession(session, now);
  session = undefined;
  if (sample) await addUsageSample(sample);
}

async function refreshActiveTab(now = Date.now()): Promise<void> {
  await settle(now);
  if (userIdle) return;
  const window = await chrome.windows.getLastFocused().catch(() => undefined);
  if (!window?.focused || window.id === undefined) return;
  const [tab] = await chrome.tabs.query({ active: true, windowId: window.id });
  if (tab?.id === undefined || !tab.url || !isTrackableHistoryUrl(tab.url)) return;
  session = createUsageSession(tab.id, window.id, tab.url, tab.title || tab.url, now);
}

export function startUsageTracking(): void {
  chrome.idle.setDetectionInterval(60);
  chrome.tabs.onActivated.addListener(() => void refreshActiveTab());
  chrome.tabs.onUpdated.addListener((tabId, changes) => {
    if (tabId !== session?.tabId || (!changes.url && changes.status !== "complete")) return;
    void refreshActiveTab();
  });
  chrome.tabs.onRemoved.addListener((tabId) => {
    if (tabId === session?.tabId) void settle();
  });
  chrome.windows.onFocusChanged.addListener(() => void refreshActiveTab());
  chrome.idle.onStateChanged.addListener((state) => {
    userIdle = state !== "active";
    void refreshActiveTab();
  });
  setInterval(() => void refreshActiveTab(), 30_000);
  void refreshActiveTab();
}
