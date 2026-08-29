import { describe, expect, it } from "vitest";

import { getCategoryBookmarkIds } from "@/domain/layout";
import { createPreviewWorkspace, PREVIEW_BOOKMARKS } from "@/domain/seed";

describe("preview bookmark categories", () => {
  it("shows the six approved demo categories under 收藏网址", () => {
    const workspace = createPreviewWorkspace();

    expect(workspace.categories.map((category) => category.title)).toEqual([
      "日常办公",
      "图片设计",
      "视频制作",
      "商业经营",
      "金融炒股",
      "AI应用",
    ]);
  });

  it("places every preview bookmark in exactly one demo category", () => {
    const workspace = createPreviewWorkspace();
    const placedBookmarkIds = workspace.categories.flatMap((category) =>
      getCategoryBookmarkIds(category),
    );

    expect(workspace.categories.every((category) => getCategoryBookmarkIds(category).length > 0)).toBe(true);
    expect(placedBookmarkIds).toHaveLength(PREVIEW_BOOKMARKS.length);
    expect(new Set(placedBookmarkIds).size).toBe(PREVIEW_BOOKMARKS.length);
    expect([...placedBookmarkIds].sort()).toEqual(
      PREVIEW_BOOKMARKS.map((bookmark) => bookmark.id).sort(),
    );
  });
});
