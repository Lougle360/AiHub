import { createElement } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import { DEFAULT_SETTINGS } from "@/domain/constants";
import {
  buildWorkspaceFromBookmarks,
  createCategory,
  createGroup,
  moveBookmarkInWorkspace,
} from "@/domain/layout";
import {
  CATEGORY_ICON_VALUES,
  type BookmarkRecord,
} from "@/domain/types";
import { database } from "@/services/database";
import type { AppRuntime } from "@/services/runtime";
import { saveSettings, saveWorkspace } from "@/services/storage";

vi.mock("@/services/favicon", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/favicon")>();
  return {
    ...actual,
    preloadFaviconCollection: vi.fn(async () => undefined),
    resolveFavicon: vi.fn(async () => ({ status: "failed" as const })),
  };
});

const bookmarks: BookmarkRecord[] = [
  {
    id: "bookmark-one",
    title: "One",
    url: "https://one.example.com",
    source: "preview",
    folderPath: [],
    tags: [],
    aiTags: [],
    dateAdded: 2,
  },
  {
    id: "bookmark-two",
    title: "Two",
    url: "https://two.example.com",
    source: "preview",
    folderPath: [],
    tags: [],
    aiTags: [],
    dateAdded: 1,
  },
];

const runtime: AppRuntime = {
  kind: "preview",
  loadBookmarks: vi.fn(async () => structuredClone(bookmarks)),
  saveBookmark: vi.fn(),
  deleteBookmark: vi.fn(async () => undefined),
  restoreBookmarks: vi.fn(async () => []),
  openUrl: vi.fn(async () => undefined),
  faviconUrl: vi.fn(() => undefined),
  requestHostPermissions: vi.fn(async () => true),
    notifyBackground: vi.fn(async () => undefined),
    searchHistory: vi.fn(async () => []),
    loadUsageStats: vi.fn(async () => []),
};

const CATEGORY_TEST_SETTINGS = {
  ...DEFAULT_SETTINGS,
};

describe("App cross-category content", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    await Promise.all([
      database.jobs.clear(),
      database.metadata.clear(),
      saveSettings(CATEGORY_TEST_SETTINGS),
    ]);
    vi.stubGlobal(
      "requestAnimationFrame",
      (callback: FrameRequestCallback) => window.setTimeout(callback, 0),
    );
    vi.stubGlobal(
      "cancelAnimationFrame",
      (handle: number) => window.clearTimeout(handle),
    );
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("opens on 首页 by default and keeps homepage setup out of the primary rail", async () => {
    render(createElement(App, { runtime }));

    const homeButton = await screen.findByRole("button", { name: "首页" });
    expect(homeButton).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("group", { name: "收藏网址二级分类" })).not.toBeInTheDocument();
    expect(document.querySelector(".workspace-frame")).not.toHaveClass("has-category-panel");

    expect(screen.queryByRole("button", { name: "设为首页" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "收藏网址" }));
    expect(await screen.findByRole("group", { name: "收藏网址二级分类" })).toBeInTheDocument();
  });

  it("shows only the selected category and switches it from the fixed sidebar", async () => {
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    const tools = createCategory(
      "工具",
      workspace.categories.map((category) => category.icon),
    );
    const toolsGroup = createGroup("常用工具");
    tools.groups.push(toolsGroup);
    workspace.categories.push(tools);
    moveBookmarkInWorkspace(
      workspace,
      "bookmark-two",
      tools.id,
      toolsGroup.id,
    );
    workspace.activeCategoryId = workspace.categories[0]!.id;
    await saveWorkspace(workspace);

    const { container } = render(createElement(App, { runtime, initialHomeView: "category" }));
    await waitFor(() =>
      expect(container.querySelectorAll("[data-category-section]")).toHaveLength(
        1,
      ),
    );
    expect(screen.getByRole("button", { name: "搜索" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "收藏网址" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "历史记录" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "拖拽分组" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "我最常访问" })).toBeInTheDocument();
    expect(screen.getByLabelText("未分类书签与分组")).toBeInTheDocument();
    expect(screen.queryByLabelText("工具书签与分组")).not.toBeInTheDocument();
    expect(container.querySelector(".app-shell.directory-shell")).toBeInTheDocument();
    expect(container.querySelector(".background-photo img")).toHaveAttribute(
      "src",
      "/assets/misty-mountains.png",
    );
    const firstBookmark = screen.getByRole("button", { name: "One" });
    expect(within(firstBookmark).getByText("one.example.com")).toBeInTheDocument();
    const workspaceFrame = container.querySelector(".workspace-frame")!;
    expect(workspaceFrame).toHaveClass("has-category-panel");
    expect(container.querySelector(".bookmark-primary-rail")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /展开书签栏目|收起书签栏目/ })).not.toBeInTheDocument();
    const viewport = container.querySelector<HTMLElement>(
      ".workspace-scroll-region",
    )!;
    const searchBar = container.querySelector<HTMLElement>(".search-bar")!;
    const initialSection = container.querySelector<HTMLElement>(
      "[data-category-section]",
    )!;
    expect(viewport).toContainElement(initialSection);
    expect(viewport).not.toContainElement(searchBar);
    const initialRailButton = container.querySelector<HTMLButtonElement>(
      `[data-sidebar-category-id="${workspace.categories[0]!.id}"]`,
    )!;
    const targetRailButton = container.querySelector<HTMLButtonElement>(
      `[data-sidebar-category-id="${tools.id}"]`,
    )!;
    expect(initialRailButton).toHaveAttribute("aria-current", "true");
    expect(initialRailButton).toHaveTextContent("其它分类");
    expect(targetRailButton).toHaveTextContent("工具");

    const scrollIntoView = vi.mocked(HTMLElement.prototype.scrollIntoView);
    scrollIntoView.mockClear();
    fireEvent.click(targetRailButton);

    await waitFor(() => {
      expect(targetRailButton).toHaveAttribute("aria-current", "true");
      expect(container.querySelectorAll("[data-category-section]")).toHaveLength(
        1,
      );
      expect(
        container.querySelector(`[data-category-id="${tools.id}"]`),
      ).toBeInTheDocument();
    });
    expect(screen.queryByLabelText("未分类书签与分组")).not.toBeInTheDocument();
    expect(screen.getByLabelText("工具书签与分组")).toBeInTheDocument();
    await waitFor(() =>
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      }),
    );

    const groupCard = screen.getByLabelText("常用工具分组");

    const openGroupButton = within(groupCard).getByRole("button", {
      name: "常用工具",
    });
    fireEvent.click(openGroupButton);
    const groupDialog = await screen.findByRole("dialog", {
      name: "常用工具",
    });
    expect(within(groupDialog).getByRole("button", { name: "Two" })).toBeInTheDocument();
    fireEvent.click(
      within(groupDialog).getByRole("button", { name: "关闭分组" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "常用工具" }),
      ).not.toBeInTheDocument(),
    );

    const groupMenuButton = within(groupCard).getByRole("button", {
      name: "分组菜单",
    });
    fireEvent.click(groupMenuButton);
    expect(
      screen.getByRole("menu", { name: "常用工具分组菜单" }),
    ).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    await waitFor(() =>
      expect(
        screen.queryByRole("menu", { name: "常用工具分组菜单" }),
      ).not.toBeInTheDocument(),
    );

    fireEvent.click(groupMenuButton);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.queryByRole("menu", { name: "常用工具分组菜单" }),
      ).not.toBeInTheDocument(),
    );

    scrollIntoView.mockClear();
    fireEvent.click(targetRailButton);

    await waitFor(() =>
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      }),
    );
    expect(container.querySelector(".category-header")).toBeNull();

    fireEvent.contextMenu(targetRailButton);
    const menu = await screen.findByRole("menu", {
      name: "工具大分类菜单",
    });
    expect(
      within(menu).getByRole("menuitem", { name: "新建分组" }),
    ).toBeInTheDocument();
    const editCategory = within(menu).getByRole("menuitem", {
      name: "编辑名称与图标",
    });
    expect(editCategory).toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "删除大分类" }),
    ).toBeInTheDocument();

    fireEvent.click(editCategory);
    const editor = await screen.findByRole("dialog", {
      name: "编辑大分类",
    });
    expect(within(editor).getAllByRole("radio")).toHaveLength(
      CATEGORY_ICON_VALUES.length,
    );
    expect(
      within(editor).getByRole("region", { name: "AI" }),
    ).toBeInTheDocument();
    expect(within(editor).getByDisplayValue("工具")).toBeInTheDocument();
  });

  it("replaces the right category rail with the left bookmark sidebar", async () => {
    await saveSettings({
      ...CATEGORY_TEST_SETTINGS,
      screenDisplay: {
        ...DEFAULT_SETTINGS.screenDisplay,
        alwaysShowCategoryRail: false,
      },
    });

    const { container } = render(createElement(App, { runtime, initialHomeView: "category" }));
    await screen.findByLabelText("未分类书签与分组");

    expect(container.querySelector(".category-rail-reveal")).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "书签与功能导航" })).toBeInTheDocument();
  });

  it("uses 收藏网址 for bookmark search and 历史记录 for the history page", async () => {
    render(createElement(App, { runtime, initialHomeView: "category" }));

    const collectionButton = await screen.findByRole("button", { name: "收藏网址" });
    const historyButton = screen.getByRole("button", { name: "历史记录" });
    expect(collectionButton).toHaveClass("active");

    fireEvent.click(historyButton);
    expect(await screen.findByRole("region", { name: "浏览记录" })).toBeInTheDocument();
    expect(historyButton).toHaveClass("active");

    fireEvent.click(collectionButton);
    expect(await screen.findByRole("heading", { name: "收藏网址", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "搜索收藏网址" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "网址筛选" })).toBeInTheDocument();
  });

  it("opens former core features from the settings center secondary navigation", async () => {
    const { container } = render(createElement(App, { runtime }));
    await screen.findByRole("navigation", { name: "书签与功能导航" });

    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    const settingsTabs = await screen.findByRole("tablist", { name: "设置页面" });
    fireEvent.click(within(settingsTabs).getByRole("tab", { name: "书签体检" }));

    expect(await screen.findByRole("heading", { name: "书签体检", level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Ai Hub 设置" })).not.toBeInTheDocument();
    expect(container.querySelector(".workspace-scroll-region .settings-content.embedded")).toBeInTheDocument();
  });

  it("renders groups and loose bookmarks in one mixed draggable order", async () => {
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    const category = workspace.categories[0]!;
    const group = createGroup("常用");
    category.groups.push(group);
    moveBookmarkInWorkspace(
      workspace,
      "bookmark-two",
      category.id,
      group.id,
    );
    category.rootOrder = [group.id, "bookmark-one"];
    await saveWorkspace(workspace);

    const { container } = render(createElement(App, { runtime, initialHomeView: "category" }));
    await screen.findByLabelText("常用分组");
    const items = Array.from(
      container.querySelectorAll(
        ".category-item-grid > [data-group-id], .category-item-grid > [data-bookmark-id]",
      ),
    );

    expect(
      items.map(
        (item) =>
          item.getAttribute("data-group-id") ??
          item.getAttribute("data-bookmark-id"),
      ),
    ).toEqual([group.id, "bookmark-one"]);
    expect(
      container.querySelector("[data-group-id] .group-tile"),
    ).toHaveAttribute("tabindex", "0");
  });

  it("hides an empty unclassified category and activates the first visible category", async () => {
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    const uncategorizedId = workspace.categories[0]!.id;
    const tools = createCategory(
      "工具",
      workspace.categories.map((category) => category.icon),
    );
    workspace.categories.push(tools);
    moveBookmarkInWorkspace(workspace, "bookmark-one", tools.id);
    moveBookmarkInWorkspace(workspace, "bookmark-two", tools.id);
    workspace.activeCategoryId = uncategorizedId;
    await Promise.all([
      saveWorkspace(workspace),
      saveSettings({
        ...CATEGORY_TEST_SETTINGS,
        screenDisplay: {
          ...DEFAULT_SETTINGS.screenDisplay,
          showEmptyUncategorizedCategory: false,
        },
      }),
    ]);

    const { container } = render(createElement(App, { runtime, initialHomeView: "category" }));

    await screen.findByLabelText("工具书签与分组");
    expect(screen.queryByLabelText("未分类书签与分组")).not.toBeInTheDocument();
    expect(
      container.querySelector(`[data-sidebar-category-id="${uncategorizedId}"]`),
    ).toBeNull();
    expect(
      container.querySelector(`[data-sidebar-category-id="${tools.id}"]`),
    ).toHaveAttribute("aria-current", "true");
  });

  it("lists evidence-matched search results and opens a grouped bookmark before highlighting it", async () => {
    const searchBookmarks: BookmarkRecord[] = Array.from(
      { length: 8 },
      (_, index) => ({
        id: `seo-${index + 1}`,
        title: `SEO ${index + 1}`,
        url: `https://seo-${index + 1}.example.com`,
        source: "preview",
        folderPath: [],
        tags: ["SEO"],
        aiTags: [],
      }),
    );
    const workspace = buildWorkspaceFromBookmarks(searchBookmarks);
    const tools = createCategory(
      "工具",
      workspace.categories.map((category) => category.icon),
    );
    const seoGroup = createGroup("SEO 工具");
    tools.groups.push(seoGroup);
    workspace.categories.push(tools);
    moveBookmarkInWorkspace(workspace, "seo-8", tools.id, seoGroup.id);
    await Promise.all([
      saveWorkspace(workspace),
      saveSettings({
        ...DEFAULT_SETTINGS,
        provider: {
          ...DEFAULT_SETTINGS.provider,
          enabled: true,
          endpoint: "https://provider.example.com/v1",
          model: "test-model",
          apiKey: "test-only-key",
        },
      }),
    ]);
    const searchRuntime: AppRuntime = {
      ...runtime,
      loadBookmarks: vi.fn(async () => structuredClone(searchBookmarks)),
    };
    let providerCall = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/v1/backgrounds")) {
          return Response.json({ backgrounds: [] });
        }
        expect(url).toContain("/chat/completions");
        providerCall += 1;
        return Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify(
                  providerCall === 1
                    ? {
                        searchMode: "topic",
                        interpretation: "查找 SEO 相关书签",
                        exactTerms: ["SEO"],
                        equivalentTerms: ["Search Engine Optimization", "搜索引擎优化"],
                        relatedTerms: ["关键词研究", "排名监控"],
                        requiredConcepts: [],
                        downrankTerms: [],
                      }
                    : {
                        unexpected: "search should only make one planning call",
                      },
                ),
              },
            },
          ],
        });
      }),
    );

    const { container } = render(createElement(App, { runtime: searchRuntime, initialHomeView: "category" }));
    fireEvent.click(await screen.findByRole("button", { name: "收藏网址" }));
    const input = screen.getByRole("textbox", { name: "AI 搜索本地网址" });
    fireEvent.change(input, { target: { value: "SEO" } });
    fireEvent.submit(input.closest("form")!);

    const feedback = await screen.findByLabelText("书签搜索结果");
    expect(providerCall).toBe(1);
    const searchArea = container.querySelector<HTMLElement>(".search-area")!;
    expect(searchArea).toContainElement(input.closest(".search-bar"));
    expect(searchArea).toContainElement(feedback);
    expect(feedback.parentElement).toBe(searchArea);
    expect(within(feedback).getByText("找到 8 个相关书签")).toBeInTheDocument();
    expect(within(feedback).getByText("查找 SEO 相关书签")).toBeInTheDocument();
    expect(within(feedback).getAllByRole("button")).toHaveLength(8);
    expect(within(feedback).getByText(/工具 \/ SEO 工具/)).toBeInTheDocument();

    const scrollIntoView = vi.mocked(HTMLElement.prototype.scrollIntoView);
    scrollIntoView.mockClear();
    fireEvent.click(
      within(feedback).getByRole("button", { name: /SEO 8/ }),
    );

    const dialog = await screen.findByRole("dialog", { name: "SEO 工具" });
    const target = within(dialog).getByRole("button", { name: "SEO 8" });
    await waitFor(() => expect(target).toHaveClass("highlighted"));
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
      inline: "center",
    });
  });

  it("uses the new-tab preference for bookmark tiles and keeps modifier clicks explicit", async () => {
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    await Promise.all([
      saveWorkspace(workspace),
      saveSettings({
        ...CATEGORY_TEST_SETTINGS,
        openInNewTab: false,
      }),
    ]);

    render(createElement(App, { runtime, initialHomeView: "category" }));
    const bookmark = await screen.findByRole("button", { name: "One" });

    fireEvent.click(bookmark);
    expect(runtime.openUrl).toHaveBeenLastCalledWith(
      "https://one.example.com",
      false,
    );

    fireEvent.click(bookmark, { ctrlKey: true });
    expect(runtime.openUrl).toHaveBeenLastCalledWith(
      "https://one.example.com",
      true,
    );

    fireEvent(
      bookmark,
      new MouseEvent("auxclick", { bubbles: true, button: 1 }),
    );
    expect(runtime.openUrl).toHaveBeenLastCalledWith(
      "https://one.example.com",
      true,
    );
  });

  it("applies the new-tab preference inside groups", async () => {
    const workspace = buildWorkspaceFromBookmarks(bookmarks);
    const group = createGroup("常用");
    workspace.categories[0]!.groups.push(group);
    moveBookmarkInWorkspace(
      workspace,
      "bookmark-two",
      workspace.categories[0]!.id,
      group.id,
    );
    await Promise.all([
      saveWorkspace(workspace),
      saveSettings({
        ...CATEGORY_TEST_SETTINGS,
        openInNewTab: true,
      }),
    ]);

    render(createElement(App, { runtime, initialHomeView: "category" }));
    const groupCard = await screen.findByLabelText("常用分组");
    fireEvent.click(within(groupCard).getByRole("button", { name: "常用" }));
    const dialog = await screen.findByRole("dialog", { name: "常用" });

    fireEvent.click(within(dialog).getByRole("button", { name: "Two" }));
    expect(runtime.openUrl).toHaveBeenLastCalledWith(
      "https://two.example.com",
      true,
    );
  });

});
