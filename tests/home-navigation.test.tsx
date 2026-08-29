import { createElement } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectorySidebar } from "@/app/HomeNavigation";
import { HISTORY_TAXONOMY } from "@/domain/historyTaxonomy";
import { createCategory } from "@/domain/layout";

describe("V1.1 home navigation", () => {
  afterEach(cleanup);

  it("一级产品导航使用稳定编号和栏目名称且不提供展开操作", () => {
    const onCategory = vi.fn();
    const category = createCategory("工作", []);
    const { container } = render(createElement(DirectorySidebar, {
      categories: [category],
      view: "collection",
      onHome: vi.fn(),
      onCollection: vi.fn(),
      onCategory,
      onHistory: vi.fn(),
      onOpen: vi.fn(),
      onSetHomepage: vi.fn(),
    }));

    expect(screen.getByRole("navigation", { name: "书签与功能导航" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "全部分类" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "工作" })).toBeInTheDocument();
    expect(container.querySelector(".bookmark-primary-rail")).toBeInTheDocument();
    expect(container.querySelectorAll(".bookmark-sidebar-nav-number")).toHaveLength(5);
    expect(screen.getByRole("button", { name: "首页" })).toHaveTextContent("01首页");
    expect(screen.getByRole("button", { name: "设置" })).toHaveTextContent("05设置");
    expect(screen.queryByRole("button", { name: /展开书签栏目|收起书签栏目/ })).not.toBeInTheDocument();
  });

  it("uses 首页 as the default first-level destination and exposes the homepage action", () => {
    const onHistory = vi.fn();
    const onOpen = vi.fn();
    const onHome = vi.fn();
    const onCollection = vi.fn();
    const onSearch = vi.fn();
    const onSetHomepage = vi.fn();
    const category = createCategory("AI 写作", []);
    render(createElement(DirectorySidebar, {
      categories: [category],
      view: "home",
      onHome,
      onCollection,
      onSearch,
      onCategory: vi.fn(),
      onHistory,
      onOpen,
      onSetHomepage,
    }));

    const firstLevel = screen.getByRole("group", { name: "一级栏目" });
    expect(within(firstLevel).getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "首页",
      "收藏网址",
      "历史记录",
      "综合搜索",
      "设置",
    ]);
    expect(screen.queryByRole("group", { name: "收藏网址二级分类" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "AI整理" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "书签体检" })).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: "首页" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "首页" }));
    expect(onHome).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "收藏网址" }));
    expect(onCollection).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "历史记录" }));
    expect(onHistory).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "综合搜索" }));
    expect(onSearch).toHaveBeenCalledOnce();
    expect(onSetHomepage).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    expect(onOpen).toHaveBeenCalledWith("settings");
  });

  it("把无法归类的网址显示为其它分类而不是处理状态", () => {
    const category = createCategory("未分类", []);
    category.id = "category-uncategorized";
    const regularCategory = createCategory("工作与项目", [category.icon]);
    render(createElement(DirectorySidebar, {
      categories: [category, regularCategory],
      view: "collection",
      onHome: vi.fn(),
      onCollection: vi.fn(),
      onSearch: vi.fn(),
      onCategory: vi.fn(),
      onHistory: vi.fn(),
      onOpen: vi.fn(),
      onSetHomepage: vi.fn(),
    }));

    expect(screen.getByRole("button", { name: "其它分类" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "待确认" })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "收藏网址二级分类" }).querySelectorAll("button")[2]).toHaveAccessibleName("其它分类");
  });

  it("pins 设置 in a separate footer at the bottom of the sidebar", () => {
    const { container } = render(createElement(DirectorySidebar, {
      categories: [],
      view: "settings",
      onHome: vi.fn(),
      onCollection: vi.fn(),
      onCategory: vi.fn(),
      onHistory: vi.fn(),
      onOpen: vi.fn(),
      onSetHomepage: vi.fn(),
    }));

    const footer = container.querySelector(".bookmark-sidebar-footer");
    expect(footer).toContainElement(screen.getByRole("button", { name: "设置" }));
    expect(footer?.parentElement?.lastElementChild).toBe(footer);
  });

  it("收藏网址的二级类目与三级分组使用两个永久独立栏目", () => {
    const onGroup = vi.fn();
    const category = createCategory("AI 与自动化", []);
    category.groups = [
      { id: "group-ai-tools", title: "AI 工具", collapsed: false, bookmarkIds: ["one"] },
      { id: "group-ai-docs", title: "技术文档", collapsed: false, bookmarkIds: ["two"] },
    ];

    const { container } = render(createElement(DirectorySidebar, {
      categories: [category],
      counts: { "group-ai-tools": 1 },
      activeCategoryId: category.id,
      activeGroupId: "group-ai-tools",
      view: "collection",
      onHome: vi.fn(),
      onCollection: vi.fn(),
      onCategory: vi.fn(),
      onGroup,
      onHistory: vi.fn(),
      onOpen: vi.fn(),
      onSetHomepage: vi.fn(),
    }));

    expect(screen.queryByText("网站分类")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AI 与自动化" })).not.toHaveAttribute("aria-roledescription", "sortable");
    expect(screen.getByRole("button", { name: "AI 与自动化" })).toHaveTextContent("AI 与自动化");
    expect(screen.getByRole("button", { name: "AI 与自动化" })).not.toHaveTextContent("2");
    expect(screen.getByText("收藏类目")).toBeInTheDocument();
    expect(screen.getByText("AI 与自动化", { selector: ".bookmark-sidebar-tertiary h2" })).toBeInTheDocument();
    expect(container.querySelector(".bookmark-sidebar-secondary")).toBeInTheDocument();
    expect(container.querySelector(".bookmark-sidebar-tertiary")).toBeInTheDocument();
    expect(container.querySelectorAll(".bookmark-sidebar-group-mark")).toHaveLength(2);
    const secondLevel = screen.getByRole("group", { name: "AI 与自动化三级分类" });
    expect(within(secondLevel).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "AI 工具1",
      "技术文档1",
    ]);
    expect(within(secondLevel).getByRole("button", { name: "AI 工具，1 个网址" })).toHaveAttribute("aria-current", "true");

    fireEvent.click(within(secondLevel).getByRole("button", { name: "技术文档，1 个网址" }));
    expect(onGroup).toHaveBeenCalledWith(category.id, "group-ai-docs");

    expect(screen.queryByRole("button", { name: /收起 AI 与自动化三级分类|展开 AI 与自动化三级分类/ })).not.toBeInTheDocument();
  });

  it("访问记录使用自己的二三级网站分类且快捷视图不进入左栏", () => {
    render(createElement(DirectorySidebar, {
      categories: HISTORY_TAXONOMY,
      counts: { "history-knowledge": 42 },
      view: "history",
      onHome: vi.fn(),
      onCollection: vi.fn(),
      onCategory: vi.fn(),
      onHistory: vi.fn(),
      onOpen: vi.fn(),
      onSetHomepage: vi.fn(),
    }));

    expect(screen.getByRole("group", { name: "访问记录二级分类" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "全部分类" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "知识与学习，42 个网址" })).toBeInTheDocument();
    expect(screen.queryByText("智能找回")).not.toBeInTheDocument();
    expect(screen.queryByText("全部网址")).not.toBeInTheDocument();
    expect(screen.queryByText("我的资源")).not.toBeInTheDocument();
  });

  it("切换到访问记录后默认停留在全部分类且不展开三级分类", () => {
    const handlers = {
      onHome: vi.fn(),
      onCollection: vi.fn(),
      onCategory: vi.fn(),
      onHistory: vi.fn(),
      onOpen: vi.fn(),
      onSetHomepage: vi.fn(),
    };
    const original = createCategory("原收藏分类", []);
    const { rerender } = render(createElement(DirectorySidebar, {
      categories: [original],
      view: "home",
      ...handlers,
    }));

    rerender(createElement(DirectorySidebar, {
      categories: HISTORY_TAXONOMY,
      view: "history",
      ...handlers,
    }));

    expect(screen.getByRole("button", { name: "全部分类" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("全部分类", { selector: ".bookmark-sidebar-tertiary h2" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "知识与学习三级分类" })).not.toBeInTheDocument();
  });
});
