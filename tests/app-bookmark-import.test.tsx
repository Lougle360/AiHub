import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import type { BookmarkRecord } from "@/domain/types";
import { database } from "@/services/database";
import type { AppRuntime } from "@/services/runtime";

vi.mock("@/services/favicon", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/favicon")>();
  return {
    ...actual,
    preloadFaviconCollection: vi.fn(async () => undefined),
    resolveFavicon: vi.fn(async () => ({ status: "failed" as const })),
  };
});

const bookmark = (id: string, folder: string): BookmarkRecord => ({
  id,
  title: `网址 ${id}`,
  url: `https://${id}.example.com`,
  source: "chrome",
  folderPath: [folder],
  tags: [],
  aiTags: [],
});

function eventStub() {
  return { addListener: vi.fn(), removeListener: vi.fn() };
}

describe("App Chrome bookmark import", () => {
  beforeEach(async () => {
    localStorage.clear();
    await Promise.all([
      database.jobs.clear(),
      database.metadata.clear(),
      database.backgrounds.clear(),
    ]);
    vi.stubGlobal("chrome", {
      bookmarks: {
        onCreated: eventStub(),
        onChanged: eventStub(),
        onMoved: eventStub(),
        onRemoved: eventStub(),
      },
      runtime: { onMessage: eventStub() },
    });
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ backgrounds: [] })));
    vi.stubGlobal(
      "requestAnimationFrame",
      (callback: FrameRequestCallback) => window.setTimeout(callback, 0),
    );
    vi.stubGlobal(
      "cancelAnimationFrame",
      (handle: number) => window.clearTimeout(handle),
    );
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("syncs new Chrome bookmarks from the home page and lists them immediately", async () => {
    const firstRead = [bookmark("one", "工作")];
    const secondRead = [...firstRead, bookmark("two", "资料")];
    const loadBookmarks = vi
      .fn<() => Promise<BookmarkRecord[]>>()
      .mockResolvedValueOnce(firstRead)
      .mockResolvedValueOnce(secondRead);
    const runtime: AppRuntime = {
      kind: "chrome",
      loadBookmarks,
      saveBookmark: vi.fn(),
      deleteBookmark: vi.fn(async () => undefined),
      restoreBookmarks: vi.fn(async () => []),
      openUrl: vi.fn(async () => undefined),
      faviconUrl: vi.fn(() => undefined),
      requestHostPermissions: vi.fn(async () => true),
      notifyBackground: vi.fn(async () => undefined),
      searchHistory: vi.fn(async () => []),
      loadUsageStats: vi.fn(async () => []),
    };

    render(<App runtime={runtime} />);

    const deepUsage = await screen.findByRole("region", { name: "常用网址" });
    expect(within(deepUsage).getByRole("button", { name: "同步 Chrome 书签" })).toBeInTheDocument();

    const status = await screen.findByRole("status", { name: "Chrome 书签导入结果" });
    expect(status).toHaveTextContent("1 个网址");
    expect(status).toHaveTextContent("1 个文件夹");

    fireEvent.click(screen.getByRole("button", { name: "同步 Chrome 书签" }));
    await waitFor(() => {
      expect(screen.getByRole("status", { name: "Chrome 书签导入结果" })).toHaveTextContent("2 个网址");
    });
    expect(screen.getByRole("status", { name: "Chrome 书签导入结果" })).toHaveTextContent("新增 1 个");
    expect((await screen.findAllByRole("button", { name: "网址 two" })).length).toBeGreaterThan(0);
    expect(loadBookmarks).toHaveBeenCalledTimes(2);
  });
});
