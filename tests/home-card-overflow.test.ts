import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("首页常用网址卡片", () => {
  it("限制长标题和域名，避免文字越过卡片边界", () => {
    const css = readFileSync(
      join(process.cwd(), "src/styles/approved-directory.css"),
      "utf8",
    );

    expect(css).toContain(".directory-shell .view-home .deep-usage-copy {");
    expect(css).toContain("-webkit-line-clamp:2");
    expect(css).toContain("overflow-wrap:anywhere");
    expect(css).toContain("text-overflow:ellipsis");
  });
});
