import { UNCATEGORIZED_CATEGORY_ID } from "./layout";
import type { BookmarkCategory } from "./types";

export function displayCategoryTitle(category: BookmarkCategory): string {
  return category.id === UNCATEGORIZED_CATEGORY_ID ? "其它分类" : category.title;
}
