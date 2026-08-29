import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccessGate } from "@/app/AccessGate";
import type { ExtensionAccessResult } from "@/domain/access";

afterEach(cleanup);

describe("AccessGate", () => {
  it("does not construct or render the private app when access is denied", async () => {
    const renderProtectedContent = vi.fn(() => <div>私人书签首页</div>);
    const verifyAccess = vi.fn<() => Promise<ExtensionAccessResult>>(async () => ({
      allowed: false,
      reason: "account-mismatch",
      email: "someone@example.com",
    }));

    render(
      <AccessGate verifyAccess={verifyAccess}>
        {renderProtectedContent}
      </AccessGate>,
    );

    expect(await screen.findByRole("heading", { name: "此首页仅限本人使用" })).toBeInTheDocument();
    expect(screen.getByText("someone@example.com")).toBeInTheDocument();
    expect(renderProtectedContent).not.toHaveBeenCalled();
    expect(screen.queryByText("私人书签首页")).not.toBeInTheDocument();
  });

  it("renders the private app after the allowed account is verified", async () => {
    const renderProtectedContent = vi.fn(() => <div>私人书签首页</div>);
    render(
      <AccessGate
        verifyAccess={async () => ({
          allowed: true,
          email: "gechaoqun@gmail.com",
        })}
      >
        {renderProtectedContent}
      </AccessGate>,
    );

    expect(await screen.findByText("私人书签首页")).toBeInTheDocument();
    expect(renderProtectedContent).toHaveBeenCalledTimes(1);
  });

  it("can retry verification after the Chrome account changes", async () => {
    const verifyAccess = vi
      .fn<() => Promise<ExtensionAccessResult>>()
      .mockResolvedValueOnce({
        allowed: false,
        reason: "account-missing",
      })
      .mockResolvedValueOnce({
        allowed: true,
        email: "gechaoqun@gmail.com",
      });

    render(
      <AccessGate verifyAccess={verifyAccess}>
        {() => <div>私人书签首页</div>}
      </AccessGate>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "重新检查账号" }));

    await waitFor(() => {
      expect(screen.getByText("私人书签首页")).toBeInTheDocument();
    });
    expect(verifyAccess).toHaveBeenCalledTimes(2);
  });
});
