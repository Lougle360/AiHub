import { useMemo, type MouseEvent as ReactMouseEvent } from "react";
import { PRODUCT_NAME } from "@/domain/product";
import type { BookmarkCategory } from "@/domain/types";
import { CategoryGlyph } from "./icons";
import brandMarkUrl from "../../assets/brand/smart-ai-new-tab-mark.svg";

export type HomeView = "home" | "collection" | "category" | "history" | "search" | "settings";
export type CoreNavigationTarget = "settings";

interface DirectorySidebarProps {
  categories: BookmarkCategory[];
  counts?: Record<string, number>;
  activeCategoryId?: string;
  activeGroupId?: string;
  view: HomeView;
  onHome(): void;
  onCollection(): void;
  onCategory(categoryId: string): void;
  onGroup?(categoryId: string, groupId: string): void;
  onHistory(): void;
  onSearch?(): void;
  onOpen(target: CoreNavigationTarget): void;
  onSetHomepage(): void;
  onCategoryContext?(event: ReactMouseEvent<HTMLButtonElement>, categoryId: string): void;
  onAddCategory?(): void;
}

export function DirectorySidebar({
  categories,
  counts = {},
  activeCategoryId,
  activeGroupId,
  view,
  onHome,
  onCollection,
  onCategory,
  onGroup,
  onHistory,
  onSearch,
  onOpen,
  onCategoryContext,
}: DirectorySidebarProps) {
  const showCategories = view === "collection" || view === "category" || view === "history";
  const orderedCategories = useMemo(() => [
    ...categories.filter((category) => category.id !== "category-uncategorized"),
    ...categories.filter((category) => category.id === "category-uncategorized"),
  ], [categories]);
  const selectedCategoryId = orderedCategories.some((category) => category.id === activeCategoryId)
    ? activeCategoryId
    : undefined;
  const selectedCategory = orderedCategories.find((category) => category.id === selectedCategoryId);
  const secondaryTitle = view === "history" ? "历史类型" : "收藏类目";

  return (
    <aside className={`bookmark-sidebar${showCategories ? " has-category-panel" : ""}`}>
      <div className="bookmark-primary-rail">
        <header className="bookmark-sidebar-brand" title={PRODUCT_NAME} aria-label={PRODUCT_NAME}>
          <span className="bookmark-sidebar-logo" aria-hidden="true">
            <img src={brandMarkUrl} alt="" />
          </span>
          <span className="bookmark-sidebar-brand-copy"><strong>{PRODUCT_NAME}</strong><small>个人网址导航</small></span>
        </header>

        <nav aria-label="书签与功能导航">
        <div className="bookmark-sidebar-level-one" role="group" aria-label="一级栏目">
          <button
            className={`bookmark-sidebar-home${view === "home" ? " active" : ""}`}
            onClick={onHome}
            aria-label="首页"
            aria-current={view === "home" ? "page" : undefined}
            title="首页"
          >
            <small className="bookmark-sidebar-nav-number">01</small>
            <span>首页</span>
          </button>
          <button
            className={`bookmark-sidebar-collection${view === "collection" || view === "category" ? " active" : ""}`}
            onClick={onCollection}
            aria-label="收藏网址"
            title="收藏网址"
          >
            <small className="bookmark-sidebar-nav-number">02</small>
            <span>收藏网址</span>
          </button>
          <button
            className={`bookmark-sidebar-history${view === "history" ? " active" : ""}`}
            onClick={onHistory}
            aria-label="历史记录"
            title="历史记录"
          >
            <small className="bookmark-sidebar-nav-number">03</small>
            <span>历史记录</span>
          </button>
          <button
            className={`bookmark-sidebar-search${view === "search" ? " active" : ""}`}
            onClick={onSearch}
            aria-label="综合搜索"
            aria-current={view === "search" ? "page" : undefined}
            title="综合搜索"
          >
            <small className="bookmark-sidebar-nav-number">04</small>
            <span>综合搜索</span>
          </button>
          <div className="bookmark-sidebar-footer">
            <button
              className={view === "settings" ? "active" : ""}
              onClick={() => onOpen("settings")}
              aria-label="设置"
              title="设置"
            >
              <small className="bookmark-sidebar-nav-number">05</small>
              <span>设置</span>
            </button>
          </div>
        </div>
        </nav>
      </div>

      {showCategories && (
        <div
          className="bookmark-sidebar-secondary"
          role="group"
          aria-label={view === "history" ? "访问记录二级分类" : "收藏网址二级分类"}
        >
          <header className="bookmark-sidebar-panel-heading">
            <span>LEVEL 02</span>
            <h2>{secondaryTitle}</h2>
          </header>
          <div className="bookmark-sidebar-categories">
            <div className={`bookmark-sidebar-category-branch${selectedCategoryId ? "" : " active"}`}>
              <button
                type="button"
                aria-label="全部分类"
                aria-current={selectedCategoryId ? undefined : "true"}
                className={`bookmark-sidebar-category-select bookmark-sidebar-all-categories${selectedCategoryId ? "" : " active"}`}
                onClick={view === "history" ? onHistory : onCollection}
              >
                <span className="bookmark-sidebar-category-glyph" aria-hidden="true">全</span>
                <span>全部分类</span>
              </button>
            </div>
            {orderedCategories.map((category) => (
              <SidebarCategory
                key={category.id}
                category={category}
                active={category.id === selectedCategoryId}
                count={counts[category.id]}
                onClick={() => {
                  onCategory(category.id);
                }}
                onContext={(event) => onCategoryContext?.(event, category.id)}
              />
            ))}
          </div>
        </div>
      )}
      {showCategories && (
        <div className="bookmark-sidebar-tertiary">
          <header className="bookmark-sidebar-panel-heading">
            <span>LEVEL 03</span>
            <h2>{selectedCategory ? (selectedCategory.id === "category-uncategorized" ? "其它分类" : selectedCategory.title) : "全部分类"}</h2>
          </header>
          {selectedCategory ? <div className="bookmark-sidebar-groups" role="group" aria-label={`${selectedCategory.id === "category-uncategorized" ? "其它分类" : selectedCategory.title}三级分类`}>
            {selectedCategory.groups.map((group) => {
              const groupCount = counts[group.id] ?? group.bookmarkIds.length;
              return <button
                type="button"
                key={group.id}
                className={group.id === activeGroupId ? "active" : ""}
                aria-label={`${group.title}，${groupCount} 个网址`}
                title={`${group.title} · ${groupCount} 个网址`}
                aria-current={group.id === activeGroupId ? "true" : undefined}
                data-sidebar-group-id={group.id}
                onClick={() => onGroup?.(selectedCategory.id, group.id)}
              >
                <i className="bookmark-sidebar-group-mark" aria-hidden="true" />
                <span>{group.title}</span>
                <small aria-hidden="true">{groupCount}</small>
              </button>
            })}
            {selectedCategory.groups.length === 0 && <p className="bookmark-sidebar-empty-groups">暂无三级分类</p>}
          </div> : <p className="bookmark-sidebar-empty-groups">当前显示全部网址。选择左侧分类后，可继续按三级分类缩小范围。</p>}
        </div>
      )}
    </aside>
  );
}

function SidebarCategory({ category, active, count, onClick, onContext }: { category: BookmarkCategory; active: boolean; count?: number; onClick(): void; onContext(event: ReactMouseEvent<HTMLButtonElement>): void }) {
  const label = category.id === "category-uncategorized" ? "其它分类" : category.title;
  const accessibleLabel = typeof count === "number" ? `${label}，${count} 个网址` : label;
  return (
    <div className={`bookmark-sidebar-category-branch${active ? " active" : ""}`}>
      <button type="button" data-sidebar-category-id={category.id} aria-label={accessibleLabel} title={accessibleLabel} aria-current={active ? "true" : undefined} className={`bookmark-sidebar-category-select${active ? " active" : ""}`} onClick={onClick} onContextMenu={onContext}><span className="bookmark-sidebar-category-glyph"><CategoryGlyph name={category.icon} size={18} weight={active ? "duotone" : "regular"} /></span><span>{label}</span>{typeof count === "number" && <small aria-hidden="true">{count}</small>}</button>
    </div>
  );
}
