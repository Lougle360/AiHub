import type { ReactNode } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { displayCategoryTitle } from "@/domain/categoryLabels";
import { getCategoryBookmarkIds } from "@/domain/layout";
import type { BookmarkCategory, BookmarkRecord, RankedBookmark } from "@/domain/types";
import type { AppRuntime } from "@/services/runtime";
import { BookmarkIcon } from "./BookmarkIcon";
import { DeepUsageWorkspace } from "./DeepUsageWorkspace";
import { CategoryGlyph } from "./icons";

export function PersonalDirectoryHome({
  frequentItems,
  categories,
  bookmarks,
  runtime,
  openInNewTab,
  action,
  onCategory,
}: {
  frequentItems: RankedBookmark[];
  categories: BookmarkCategory[];
  bookmarks: BookmarkRecord[];
  runtime: AppRuntime;
  openInNewTab: boolean;
  action?: ReactNode;
  onCategory(categoryId: string): void;
}) {
  const bookmarkMap = new Map(bookmarks.map((bookmark) => [bookmark.id, bookmark]));

  return (
    <section className="personal-directory-home" aria-label="个人网址导航首页">
      <div className="personal-directory-intro">
        <span>PERSONAL DIRECTORY</span>
        <h1>今天要去哪里？</h1>
        <p>搜索只是入口之一，全部收藏都能沿着稳定分类找到。</p>
      </div>

      <DeepUsageWorkspace
        items={frequentItems}
        runtime={runtime}
        openInNewTab={openInNewTab}
        action={action}
      />

      <div className="personal-directory-catalog">
        <nav className="personal-directory-index" aria-label="首页全部分类">
          <header><strong>全部分类</strong><span>{categories.length}</span></header>
          {categories.map((category, index) => (
            <button
              type="button"
              key={category.id}
              aria-label={`定位到 ${displayCategoryTitle(category)} 分类`}
              onClick={() => onCategory(category.id)}
            >
              <small>{String(index + 1).padStart(2, "0")}</small>
              <span>{displayCategoryTitle(category)}</span>
              <ArrowRight size={12} />
            </button>
          ))}
        </nav>

        <div className="personal-directory-categories" role="region" aria-label="首页分类网址">
          <header className="personal-directory-heading">
            <div><strong>全部网址</strong><span>分类保持稳定，内部按使用情况排序</span></div>
          </header>
          {categories.map((category, index) => {
            const items = getCategoryBookmarkIds(category)
              .map((id) => bookmarkMap.get(id))
              .filter((bookmark): bookmark is BookmarkRecord => Boolean(bookmark))
              .slice(0, 8);
            const title = displayCategoryTitle(category);
            return (
              <section className="personal-directory-category" key={category.id}>
                <header>
                  <div><span className="personal-directory-category-icon"><CategoryGlyph name={category.icon} size={17} /></span><small>{String(index + 1).padStart(2, "0")}</small><h2>{title}</h2></div>
                  <button type="button" aria-label={`查看 ${title} 分类`} onClick={() => onCategory(category.id)}>展开全部 {getCategoryBookmarkIds(category).length}</button>
                </header>
                {items.length > 0 ? (
                  <div className="personal-directory-sites">
                    {items.map((bookmark) => (
                      <button
                        type="button"
                        key={bookmark.id}
                        aria-label={bookmark.title}
                        title={`${bookmark.title}\n${bookmark.url}`}
                        onClick={(event) => void runtime.openUrl(bookmark.url, event.ctrlKey || event.metaKey || event.shiftKey || openInNewTab)}
                        onAuxClick={(event) => { if (event.button === 1) void runtime.openUrl(bookmark.url, true); }}
                      >
                        <BookmarkIcon bookmark={bookmark} source={runtime.faviconUrl(bookmark)} />
                        <span>{bookmark.title}</span>
                      </button>
                    ))}
                  </div>
                ) : <p className="personal-directory-empty">这个分类暂时没有网址。</p>}
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
}
