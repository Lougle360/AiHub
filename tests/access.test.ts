import { describe, expect, it } from "vitest";
import {
  ALLOWED_CHROME_ACCOUNT_EMAIL,
  decideExtensionAccess,
  isGoogleChromeEnvironment,
} from "@/domain/access";

describe("extension access policy", () => {
  it("only allows the configured primary Chrome account", () => {
    expect(ALLOWED_CHROME_ACCOUNT_EMAIL).toBe("gechaoqun@gmail.com");
    expect(
      decideExtensionAccess({
        browserAllowed: true,
        profileEmail: " GeChaoQun@GMAIL.com ",
      }),
    ).toEqual({
      allowed: true,
      email: "gechaoqun@gmail.com",
    });
  });

  it("denies unsigned and different Chrome accounts", () => {
    expect(
      decideExtensionAccess({ browserAllowed: true, profileEmail: "" }),
    ).toMatchObject({ allowed: false, reason: "account-missing" });
    expect(
      decideExtensionAccess({
        browserAllowed: true,
        profileEmail: "someone@example.com",
      }),
    ).toMatchObject({
      allowed: false,
      reason: "account-mismatch",
      email: "someone@example.com",
    });
  });

  it("recognizes Google Chrome and rejects other common Chromium browsers", () => {
    const chromeUa =
      "Mozilla/5.0 AppleWebKit/537.36 Chrome/151.0.0.0 Safari/537.36";
    expect(
      isGoogleChromeEnvironment({
        userAgent: chromeUa,
        brands: ["Chromium", "Google Chrome"],
      }),
    ).toBe(true);
    expect(
      isGoogleChromeEnvironment({
        userAgent: `${chromeUa} Edg/151.0.0.0`,
        brands: ["Chromium", "Microsoft Edge"],
      }),
    ).toBe(false);
    expect(
      isGoogleChromeEnvironment({
        userAgent: `${chromeUa} OPR/121.0.0.0`,
        brands: ["Chromium", "Opera"],
      }),
    ).toBe(false);
    expect(
      decideExtensionAccess({
        browserAllowed: false,
        profileEmail: "gechaoqun@gmail.com",
      }),
    ).toMatchObject({ allowed: false, reason: "browser-not-allowed" });
  });
});
