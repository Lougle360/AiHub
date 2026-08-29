import { describe, expect, it } from "vitest";
import { HISTORY_TAXONOMY } from "@/domain/historyTaxonomy";

describe("history taxonomy", () => {
  it("keeps the approved second-level categories and stable third-level ids", () => {
    expect(HISTORY_TAXONOMY.map((category) => category.title)).toEqual([
      "知识与学习",
      "工具与服务",
      "工作平台",
      "内容与媒体",
      "资源库",
      "商业与生活",
      "其他",
    ]);

    const groupIds = HISTORY_TAXONOMY.flatMap((category) => category.groups.map((group) => group.id));
    expect(new Set(groupIds).size).toBe(groupIds.length);
    expect(HISTORY_TAXONOMY.find((category) => category.id === "history-knowledge")?.groups)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ id: "history-knowledge-api-docs", title: "API 文档" }),
        expect.objectContaining({ id: "history-knowledge-tutorial", title: "教程" }),
      ]));
  });
});
