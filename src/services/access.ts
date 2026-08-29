import {
  decideExtensionAccess,
  isGoogleChromeEnvironment,
  type ExtensionAccessResult,
} from "@/domain/access";

interface NavigatorWithUserAgentData extends Navigator {
  userAgentData?: {
    brands?: Array<{ brand: string; version: string }>;
  };
}

export async function verifyExtensionAccess(): Promise<ExtensionAccessResult> {
  const currentNavigator = navigator as NavigatorWithUserAgentData;
  const browserAllowed = isGoogleChromeEnvironment({
    userAgent: currentNavigator.userAgent,
    brands: currentNavigator.userAgentData?.brands?.map(({ brand }) => brand),
  });
  if (!browserAllowed) {
    return decideExtensionAccess({ browserAllowed, profileEmail: "" });
  }

  if (
    typeof chrome === "undefined" ||
    !chrome.identity?.getProfileUserInfo
  ) {
    return decideExtensionAccess({ browserAllowed, profileEmail: "" });
  }

  try {
    const profile = await chrome.identity.getProfileUserInfo({
      accountStatus: "ANY",
    });
    return decideExtensionAccess({
      browserAllowed,
      profileEmail: profile.email,
    });
  } catch {
    return decideExtensionAccess({ browserAllowed, profileEmail: "" });
  }
}
