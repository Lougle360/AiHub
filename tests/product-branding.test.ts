import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/domain/product";

describe("Ai Hub product branding", () => {
  it("uses the approved product name and personal-workbench positioning", () => {
    expect(PRODUCT_NAME).toBe("Ai Hub");
    expect(PRODUCT_TAGLINE).toBe("我的 AI 工作台");
  });

  it("publishes Ai Hub as the extension name in every Chrome locale", () => {
    for (const locale of ["zh_CN", "zh_TW", "en", "ja", "ko"]) {
      const messages = JSON.parse(
        readFileSync(
          join(process.cwd(), "public", "_locales", locale, "messages.json"),
          "utf8",
        ),
      ) as { appName: { message: string } };
      expect(messages.appName.message, locale).toBe("Ai Hub");
    }
  });

  it("uses Ai Hub as both the extension and preview document title", () => {
    const newTabHtml = readFileSync(
      join(process.cwd(), "src", "entrypoints", "newtab", "index.html"),
      "utf8",
    );
    const previewHtml = readFileSync(join(process.cwd(), "index.html"), "utf8");
    expect(newTabHtml).toContain("<title>Ai Hub</title>");
    expect(previewHtml).toContain("<title>Ai Hub</title>");
  });

  it("publishes local builds under the AiHub artifact name", () => {
    const result = spawnSync(
      process.execPath,
      ["scripts/build-local-extension.mjs", "--print-target"],
      { cwd: process.cwd(), encoding: "utf8" },
    );

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim()).toBe("AiHub-local-extension");
  });
});
