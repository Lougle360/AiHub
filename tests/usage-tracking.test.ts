import { describe, expect, it } from "vitest";
import {
  activeMsInWindow,
  createUsageSession,
  isTrackableHistoryUrl,
  settleUsageSession,
} from "@/domain/usage";
import type { UsageStat } from "@/domain/types";

describe("effective dwell tracking", () => {
  it("only accepts ordinary web pages", () => {
    expect(isTrackableHistoryUrl("https://example.com/page")).toBe(true);
    expect(isTrackableHistoryUrl("http://example.com/page")).toBe(true);
    expect(isTrackableHistoryUrl("chrome://settings")).toBe(false);
    expect(isTrackableHistoryUrl("chrome-extension://abc/newtab.html")).toBe(false);
  });

  it("ignores visits shorter than fifteen seconds", () => {
    const session = createUsageSession(1, 2, "https://example.com", "Example", 1_000);
    expect(settleUsageSession(session, 15_999)).toBeUndefined();
    expect(settleUsageSession(session, 16_000)?.activeMs).toBe(15_000);
  });

  it("caps one continuous settlement at four hours", () => {
    const session = createUsageSession(1, 2, "https://example.com", "Example", 0);
    expect(settleUsageSession(session, 10 * 60 * 60 * 1_000)?.activeMs).toBe(4 * 60 * 60 * 1_000);
  });

  it("records effective time in a local-day bucket and only totals the requested rolling window", () => {
    const endedAt = new Date(2026, 7, 29, 10, 0, 0).getTime();
    const session = createUsageSession(
      1,
      2,
      "https://example.com/deep-work",
      "Deep work",
      endedAt - 60_000,
    );
    const sample = settleUsageSession(session, endedAt)!;

    expect(sample.dailyActiveMs).toEqual({ "2026-08-29": 60_000 });

    const stat: UsageStat = {
      ...sample,
      activeMs: 150_000,
      dailyActiveMs: {
        "2026-07-29": 90_000,
        "2026-08-01": 30_000,
        "2026-08-29": 60_000,
      },
    };
    expect(activeMsInWindow(stat, endedAt, 30)).toBe(90_000);
  });
});
