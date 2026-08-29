import type { BookmarkCategory, BookmarkGroup, BookmarkRecord, CategoryIcon, WorkspaceLayout } from "./types";
import { syncWorkspaceRootOrders, UNCATEGORIZED_CATEGORY_ID, UNCATEGORIZED_TITLE } from "./layout";

interface DomainDefinition {
  title: string;
  icon: CategoryIcon;
  pattern: RegExp;
}

const DOMAIN_DEFINITIONS: DomainDefinition[] = [
  { title: "财务与资产", icon: "wallet", pattern: /银行|支付|支付宝|财务|证券|基金|股票|发票|bank|finance|payment|wallet/i },
  { title: "个人与账户", icon: "certificate", pattern: /登录|账号|账户|身份|邮箱|个人中心|login|account|passport|gmail|mail/i },
  { title: "生活与服务", icon: "home", pattern: /音乐|视频|电影|游戏|旅游|地图|酒店|购物|健康|运动|music|movie|game|travel|shopping|health/i },
  { title: "商业与运营", icon: "marketing", pattern: /营销|运营|增长|销售|商业|电商|生财|流量|关键词|seo|marketing|growth|sales/i },
  { title: "内容与创作", icon: "palette", pattern: /设计|图片|绘画|视频制作|文案|写作|小红书|公众号|素材|字体|figma|design|image|creator|canvas/i },
  { title: "技术与开发", icon: "code", pattern: /代码|编程|开发|技术文档|数据库|服务器|云计算|github|gitlab|\bapi\b|\bnpm\b|developer|cloudflare|vercel/i },
  { title: "AI 与自动化", icon: "robot", pattern: /人工智能|自动化|大模型|机器学习|豆包|chatgpt|deepseek|claude|gemini|seedream|youmind|\bai\b|\bllm\b/i },
  { title: "工作与项目", icon: "briefcase", pattern: /.*/i },
];

const GROUP_PATTERNS: Array<[string, RegExp]> = [
  ["教程资料", /教程|课程|入门|学习|指南|tutorial|course|learn|guide/i],
  ["技术文档", /技术文档|开发文档|接口文档|\bapi\b|\bdocs?\b|developer|reference/i],
  ["沟通文档", /沟通|协作|会议|飞书|notion|slack|meeting|chat/i],
  ["项目文档", /项目|方案|作业|课件|需求|prd|project/i],
  ["管理后台", /控制台|管理后台|工作台|仪表盘|console|dashboard|admin/i],
  ["账号入口", /登录|账号|账户|邮箱|login|account|passport|mail/i],
  ["资源素材", /资源|素材|模板|字体|下载|提示词|asset|template|font|download|prompt/i],
  ["支付资金", /银行|支付|证券|账单|发票|bank|payment|wallet|finance/i],
  ["参考资料", /资讯|新闻|报告|案例|百科|参考|news|report|case|wiki/i],
  ["工具应用", /工具|生成器|编辑器|助手|tool|generator|editor|assistant/i],
];

function searchableText(bookmark: BookmarkRecord): string {
  return [
    bookmark.title,
    bookmark.url,
    bookmark.summary,
    ...bookmark.folderPath,
    ...bookmark.tags,
    ...bookmark.aiTags,
  ].filter(Boolean).join(" ");
}

function inferDomain(bookmark: BookmarkRecord): DomainDefinition {
  const text = searchableText(bookmark);
  return DOMAIN_DEFINITIONS.find((definition) => definition.pattern.test(text))!;
}

function inferGroupTitle(bookmark: BookmarkRecord): string {
  if (bookmark.aiGroup?.trim()) return bookmark.aiGroup.trim();
  const folder = [...bookmark.folderPath].reverse().find((value) => value.trim());
  if (folder) return folder.trim();
  const text = searchableText(bookmark);
  return GROUP_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? "其他网址";
}

export function shouldCreateInitialDomainOrganization(
  workspace: WorkspaceLayout,
  bookmarks: BookmarkRecord[],
): boolean {
  if (bookmarks.length === 0 || Boolean(workspace.placementOverrides && Object.keys(workspace.placementOverrides).length > 0)) return false;
  return workspace.categories.length <= 1 && workspace.categories.every((category) =>
    category.id === UNCATEGORIZED_CATEGORY_ID || category.title === UNCATEGORIZED_TITLE,
  );
}

export function createInitialDomainOrganization(
  current: WorkspaceLayout,
  bookmarks: BookmarkRecord[],
): WorkspaceLayout {
  const grouped = new Map<string, Map<string, string[]>>();
  for (const bookmark of bookmarks) {
    const category = inferDomain(bookmark).title;
    const group = inferGroupTitle(bookmark);
    const categoryGroups = grouped.get(category) ?? new Map<string, string[]>();
    categoryGroups.set(group, [...(categoryGroups.get(group) ?? []), bookmark.id]);
    grouped.set(category, categoryGroups);
  }

  const categories: BookmarkCategory[] = DOMAIN_DEFINITIONS.flatMap((definition, categoryIndex) => {
    const groups = grouped.get(definition.title);
    if (!groups) return [];
    return [{
      id: `initial-category-${categoryIndex}`,
      title: definition.title,
      icon: definition.icon,
      bookmarkIds: [],
      groups: [...groups].map(([title, bookmarkIds], groupIndex): BookmarkGroup => ({
        id: `initial-group-${categoryIndex}-${groupIndex}`,
        title,
        collapsed: false,
        bookmarkIds,
      })),
    }];
  });

  const next: WorkspaceLayout = {
    ...structuredClone(current),
    categories,
    activeCategoryId: categories[0]?.id ?? "",
    updatedAt: Date.now(),
  };
  syncWorkspaceRootOrders(next);
  return next;
}
