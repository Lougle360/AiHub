# Ai Hub Bookmark Marketplace Home Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an ecommerce-style bookmark home with eight 30-day deep-usage shortcuts and multidimensional faceted filtering.

**Architecture:** Keep the existing workspace hierarchy as the single structural source of truth. Add pure domain functions for rolling usage and facet derivation, then render focused React components on the Home view while preserving the existing Collection directory editor.

**Tech Stack:** React 19, TypeScript, Dexie, Chrome MV3 APIs, Vitest, Testing Library, WXT.

**Spec:** `docs/superpowers/specs/2026-08-29-bookmark-marketplace-home-design.md`

## Global Constraints

- Run exactly one `npm run release:local` after all project edits.
- Preserve extension ID `akbemgeeppcdocpjimlkbhfoambjigej`.
- Do not change the three-segment production package version.
- Count dwell only while Chrome is focused, the tab is active, and the user is not idle.
- Preserve the existing Collection directory editing workflow.
- Do not perform Git add, commit, or push without user approval.

---

### Task 1: Rolling 30-day effective usage

**Files:**
- Modify: `src/domain/types.ts`
- Modify: `src/domain/usage.ts`
- Modify: `src/domain/history.ts`
- Modify: `src/services/database.ts`
- Test: `tests/usage-tracking.test.ts`
- Test: `tests/history.test.ts`

**Interfaces:**
- Produces: `UsageStat.dailyActiveMs?: Record<string, number>`
- Produces: `activeMsInWindow(stat: UsageStat, now: number, days: number): number`
- Produces: `rankDeepUsageBookmarks(bookmarks, history, usage, now, limit): RankedBookmark[]`

- [x] Write failing tests proving daily samples accumulate and only the latest 30 local-date buckets count.
- [x] Run `npm run test:run -- tests/usage-tracking.test.ts tests/history.test.ts` and confirm the new assertions fail.
- [x] Add optional daily buckets and pure rolling-window calculations.
- [x] Update `addUsageSample` to merge the current local date and prune buckets older than 45 days.
- [x] Run the two test files and confirm they pass.

### Task 2: Bookmark facet engine

**Files:**
- Create: `src/domain/bookmarkMarketplace.ts`
- Modify: `src/domain/types.ts`
- Test: `tests/bookmark-marketplace.test.ts`

**Interfaces:**
- Produces: `BookmarkTypeFacet`, `BookmarkUsageFacet`, `BookmarkMarketplaceFilters`, `BookmarkMarketplaceItem`
- Produces: `deriveBookmarkTypeFacets(bookmark, placementLabels): BookmarkTypeFacet[]`
- Produces: `filterBookmarkMarketplace(input): BookmarkMarketplaceItem[]`

- [x] Write failing tests for type inference, category filtering, OR-within-row, AND-across-rows, and result sorting.
- [x] Run `npm run test:run -- tests/bookmark-marketplace.test.ts` and confirm failure because the module does not exist.
- [x] Implement deterministic, explainable facet derivation from explicit fields, tags, title, URL, summary, category and group labels.
- [x] Implement category, type, status, usage and optional project filters without duplicating bookmark records.
- [x] Run the marketplace domain tests and confirm they pass.

### Task 3: Home deep-usage and filter UI

**Files:**
- Create: `src/app/DeepUsageWorkspace.tsx`
- Create: `src/app/BookmarkMarketplace.tsx`
- Modify: `src/app/App.tsx`
- Modify: `src/app/HomeNavigation.tsx`
- Modify: `src/styles/main.css`
- Test: `tests/app-category-scroll.test.ts`
- Test: `tests/app-bookmark-marketplace.test.tsx`

**Interfaces:**
- Consumes: `rankDeepUsageBookmarks(...)`
- Consumes: `filterBookmarkMarketplace(...)`
- Produces: accessible regions named `深度使用` and `网址筛选`

- [x] Write failing component tests for exactly eight ranked cards, cold-start wording, left-category filtering, type filters, selected chips, clear-all and result counts.
- [x] Run the targeted UI tests and confirm the missing regions and controls fail.
- [x] Add a compact deep-usage card grid with formatted durations and direct URL opening.
- [x] Add the faceted filter panel, result toolbar and bookmark result grid.
- [x] Show sidebar categories on Home; route Home category clicks to the marketplace filter while retaining Collection scroll behavior.
- [x] Add responsive styles: eight columns on wide screens, four-by-two on normal desktop, two columns on narrow screens.
- [x] Run targeted UI tests and fix regressions.

### Task 4: Product documentation and release verification

**Files:**
- Modify: `../客户需求.md`
- Modify: `../prd.md`
- Modify: `../书签管理方案.md`

**Interfaces:**
- Produces: user-readable requirements matching the shipped page.

- [x] Record the two-dimensional classification model, ecommerce interaction, eight-card 30-day ranking and cold-start behavior.
- [x] Run a placeholder and contradiction scan across the spec, plan and product documents.
- [ ] Run exactly one `npm run release:local`.
- [ ] Verify all tests and build exit with code 0, then verify manifest version, version name, fixed ID, `newtab.html`, and `background.js`.
- [ ] Reload the extension in the real Chrome profile and verify `深度使用`, eight cards or cold-start state, `网址筛选`, left categories and interactive result changes.
