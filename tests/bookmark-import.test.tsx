import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookmarkImportStatus } from "@/app/BookmarkImportStatus";
import {
  compareBookmarkImports,
  createBookmarkImportSummary,
} from "@/domain/bookmarkImport";
import type { BookmarkRecord } from "@/domain/types";

afterEach(cleanup);

const bookmark = (
  id: string,
  folderPath: string[],
): BookmarkRecord => ({
  id,
  title: id,
  url: `https://${id}.example.com`,
  source: "chrome",
  folderPath,
  tags: [],
  aiTags: [],
});

describe("Chrome bookmark import", () => {
  it("counts bookmarks and every unique nested Chrome folder", () => {
    expect(
      createBookmarkImportSummary(
        [
          bookmark("one", ["工作", "项目甲"]),
          bookmark("two", ["工作", "项目乙"]),
          bookmark("three", ["工作", "项目甲"]),
          bookmark("four", []),
        ],
        1_777_777_777_000,
      ),
    ).toEqual({
      bookmarkCount: 4,
      folderCount: 3,
      lastReadAt: 1_777_777_777_000,
    });
  });

  it("reports newly added, updated and removed Chrome bookmarks", () => {
    const previous = [bookmark("one", ["工作"]), bookmark("removed", [])];
    const current = [
      { ...bookmark("one", ["工作"]), title: "one updated" },
      bookmark("two", ["资料"]),
    ];

    expect(compareBookmarkImports(previous, current)).toEqual({
      added: 1,
      updated: 1,
      removed: 1,
    });
  });

  it("shows the import result and supports a manual re-read", () => {
    const onRefresh = vi.fn(async () => undefined);
    const onDismiss = vi.fn();
    render(
      <BookmarkImportStatus
        summary={{ bookmarkCount: 286, folderCount: 17, lastReadAt: Date.now() }}
        onRefresh={onRefresh}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByRole("status", { name: "Chrome 书签导入结果" })).toHaveTextContent("286");
    expect(screen.getByRole("status", { name: "Chrome 书签导入结果" })).toHaveTextContent("17");
    fireEvent.click(screen.getByRole("button", { name: "重新读取 Chrome 书签" }));
    fireEvent.click(screen.getByRole("button", { name: "关闭导入结果" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
