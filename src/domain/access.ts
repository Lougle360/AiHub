export const ALLOWED_CHROME_ACCOUNT_EMAIL = "gechaoqun@gmail.com";

export interface BrowserFingerprint {
  userAgent: string;
  brands?: string[];
}

export type ExtensionAccessDeniedReason =
  | "browser-not-allowed"
  | "account-missing"
  | "account-mismatch";

export type ExtensionAccessResult =
  | {
      allowed: true;
      email: string;
    }
  | {
      allowed: false;
      reason: ExtensionAccessDeniedReason;
      email?: string;
    };

const EXCLUDED_BROWSER_MARKERS = [
  "Edg/",
  "EdgiOS/",
  "EdgA/",
  "OPR/",
  "Opera",
  "Vivaldi/",
  "YaBrowser/",
  "SamsungBrowser/",
  "Firefox/",
  "FxiOS/",
];

const EXCLUDED_BROWSER_BRANDS = [
  "microsoft edge",
  "opera",
  "brave",
  "vivaldi",
  "yandex",
];

export function isGoogleChromeEnvironment({
  userAgent,
  brands = [],
}: BrowserFingerprint): boolean {
  if (EXCLUDED_BROWSER_MARKERS.some((marker) => userAgent.includes(marker))) {
    return false;
  }

  const normalizedBrands = brands.map((brand) => brand.trim().toLowerCase());
  if (
    normalizedBrands.some((brand) =>
      EXCLUDED_BROWSER_BRANDS.some((excluded) => brand.includes(excluded)),
    )
  ) {
    return false;
  }
  if (normalizedBrands.length > 0) {
    return normalizedBrands.some((brand) => brand === "google chrome");
  }

  return /\bChrome\/\d+/i.test(userAgent) && !/\bChromium\/\d+/i.test(userAgent);
}

export function decideExtensionAccess({
  browserAllowed,
  profileEmail,
}: {
  browserAllowed: boolean;
  profileEmail?: string;
}): ExtensionAccessResult {
  if (!browserAllowed) {
    return { allowed: false, reason: "browser-not-allowed" };
  }

  const email = profileEmail?.trim().toLowerCase() ?? "";
  if (!email) {
    return { allowed: false, reason: "account-missing" };
  }
  if (email !== ALLOWED_CHROME_ACCOUNT_EMAIL) {
    return { allowed: false, reason: "account-mismatch", email };
  }
  return { allowed: true, email };
}
