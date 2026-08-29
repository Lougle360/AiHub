import { LockKey, ShieldCheck, UserCircle, WarningCircle } from "@phosphor-icons/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ALLOWED_CHROME_ACCOUNT_EMAIL,
  type ExtensionAccessResult,
} from "@/domain/access";
import { verifyExtensionAccess } from "@/services/access";

interface AccessGateProps {
  children(): ReactNode;
  verifyAccess?: () => Promise<ExtensionAccessResult>;
}

export function AccessGate({
  children,
  verifyAccess = verifyExtensionAccess,
}: AccessGateProps) {
  const [result, setResult] = useState<ExtensionAccessResult>();
  const [checking, setChecking] = useState(true);

  const checkAccess = useCallback(async () => {
    setChecking(true);
    const next = await verifyAccess().catch(
      (): ExtensionAccessResult => ({
        allowed: false,
        reason: "account-missing",
      }),
    );
    setResult(next);
    setChecking(false);
  }, [verifyAccess]);

  useEffect(() => {
    void checkAccess();
  }, [checkAccess]);

  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.identity?.onSignInChanged) {
      return;
    }
    const handleSignInChange = () => void checkAccess();
    chrome.identity.onSignInChanged.addListener(handleSignInChange);
    return () => chrome.identity.onSignInChanged.removeListener(handleSignInChange);
  }, [checkAccess]);

  if (checking || !result) {
    return (
      <main className="access-screen" aria-live="polite">
        <div className="access-card access-card-checking">
          <span className="access-mark is-checking"><ShieldCheck size={30} weight="duotone" /></span>
          <p className="access-kicker">PRIVATE AI HUB</p>
          <h1>正在核对 Chrome 账号</h1>
          <p>验证完成前不会读取书签或浏览记录。</p>
          <span className="access-progress" aria-hidden="true"><i /></span>
        </div>
      </main>
    );
  }

  if (result.allowed) return children();

  const browserDenied = result.reason === "browser-not-allowed";
  const accountMissing = result.reason === "account-missing";
  return (
    <main className="access-screen">
      <section className="access-card access-card-denied" aria-live="assertive">
        <span className="access-mark"><LockKey size={30} weight="duotone" /></span>
        <p className="access-kicker">ACCESS RESTRICTED</p>
        <h1>此首页仅限本人使用</h1>
        <p className="access-explanation">
          {browserDenied
            ? "请使用 Google Chrome 打开。Edge、Firefox、Opera 等其他浏览器不会加载私人首页。"
            : accountMissing
              ? "当前 Chrome 没有可识别的主账号，请先登录指定账号。"
              : "当前 Chrome 主账号不在允许名单中。"}
        </p>
        {!browserDenied && (
          <div className="access-account-comparison">
            <span><UserCircle size={19} /> 当前账号</span>
            <strong>{result.email ?? "未登录"}</strong>
            <span><ShieldCheck size={19} /> 允许账号</span>
            <strong>{ALLOWED_CHROME_ACCOUNT_EMAIL}</strong>
          </div>
        )}
        <div className="access-warning">
          <WarningCircle size={18} weight="fill" />
          <span>账号通过前，本插件不会进入书签首页。</span>
        </div>
        <button type="button" className="access-retry" onClick={() => void checkAccess()}>
          重新检查账号
        </button>
      </section>
    </main>
  );
}
