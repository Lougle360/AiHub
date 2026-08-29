import { beforeEach, describe, expect, it } from "vitest";
import { addUsageSample, database } from "@/services/database";

describe("usage database daily buckets", () => {
  beforeEach(async () => {
    await database.usage.clear();
  });

  it("accumulates the same local day and prunes buckets older than 45 days", async () => {
    const now = new Date(2026, 7, 29, 12).getTime();
    await database.usage.put({
      urlKey: "https://example.com/",
      url: "https://example.com/",
      title: "Example",
      activeMs: 90_000,
      dailyActiveMs: { "2026-06-01": 30_000, "2026-08-29": 60_000 },
      lastActiveAt: now - 60_000,
      updatedAt: now - 60_000,
    });

    await addUsageSample({
      urlKey: "https://example.com/",
      url: "https://example.com/",
      title: "Example",
      activeMs: 30_000,
      dailyActiveMs: { "2026-08-29": 30_000 },
      lastActiveAt: now,
      updatedAt: now,
    });

    const stored = await database.usage.get("https://example.com/");
    expect(stored?.activeMs).toBe(120_000);
    expect(stored?.dailyActiveMs).toEqual({ "2026-08-29": 90_000 });
  });
});
