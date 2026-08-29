import type { BookmarkRecord } from "./types";

export interface BookmarkImportSummary {
  bookmarkCount: number;
  folderCount: number;
  lastReadAt: number;
}

export interface BookmarkSyncChanges {
  added: number;
  updated: number;
  removed: number;
}

export function compareBookmarkImports(
  previous: BookmarkRecord[],
  current: BookmarkRecord[],
): BookmarkSyncChanges {
  const previousById = new Map(previous.map((bookmark) => [bookmark.id, bookmark]));
  const currentById = new Map(current.map((bookmark) => [bookmark.id, bookmark]));
  let added = 0;
  let updated = 0;

  for (const bookmark of current) {
    const existing = previousById.get(bookmark.id);
    if (!existing) {
      added += 1;
      continue;
    }
    if (
      existing.title !== bookmark.title ||
      existing.url !== bookmark.url ||
      JSON.stringify(existing.folderPath) !== JSON.stringify(bookmark.folderPath)
    ) {
      updated += 1;
    }
  }

  let removed = 0;
  for (const bookmark of previous) {
    if (!currentById.has(bookmark.id)) removed += 1;
  }

  return { added, updated, removed };
}

export function createBookmarkImportSummary(
  bookmarks: BookmarkRecord[],
  lastReadAt = Date.now(),
): BookmarkImportSummary {
  const folders = new Set<string>();
  for (const bookmark of bookmarks) {
    for (let depth = 1; depth <= bookmark.folderPath.length; depth += 1) {
      folders.add(JSON.stringify(bookmark.folderPath.slice(0, depth)));
    }
  }
  return {
    bookmarkCount: bookmarks.length,
    folderCount: folders.size,
    lastReadAt,
  };
}
