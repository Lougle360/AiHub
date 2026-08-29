import type { BookmarkCategory, CategoryIcon } from "@/domain/types";

interface HistoryGroupDefinition {
  id: string;
  title: string;
  keywords: readonly RegExp[];
}

interface HistoryCategoryDefinition {
  id: string;
  title: string;
  icon: CategoryIcon;
  groups: readonly HistoryGroupDefinition[];
}

const definitions: readonly HistoryCategoryDefinition[] = [
  {
    id: "history-knowledge",
    title: "知识与学习",
    icon: "book",
    groups: [
      { id: "history-knowledge-tutorial", title: "教程", keywords: [/教程|课程|入门|学习|指南|教学|tutorial|course|learn|guide/i] },
      { id: "history-knowledge-official-docs", title: "官方文档", keywords: [/官方文档|documentation|official docs|\bdocs?\b/i] },
      { id: "history-knowledge-api-docs", title: "API 文档", keywords: [/\bapi\b|接口文档|开发文档|developer reference/i] },
      { id: "history-knowledge-kb", title: "知识库", keywords: [/知识库|百科|wiki|knowledge base/i] },
      { id: "history-knowledge-industry", title: "行业资讯", keywords: [/行业|趋势|industry|insight/i] },
      { id: "history-knowledge-report", title: "研究报告", keywords: [/研究|报告|白皮书|research|report|paper/i] },
      { id: "history-knowledge-qa", title: "问答社区", keywords: [/问答|知乎|stackoverflow|stack exchange|quora/i] },
    ],
  },
  {
    id: "history-tools",
    title: "工具与服务",
    icon: "tools",
    groups: [
      { id: "history-tools-ai-tool", title: "AI 工具", keywords: [/\bai\b|人工智能|chatgpt|claude|豆包|gemini|生成式/i] },
      { id: "history-tools-dev", title: "开发工具", keywords: [/开发工具|developer tool|github|gitlab|npmjs|codepen|编辑器|ide\b/i] },
      { id: "history-tools-image", title: "图片工具", keywords: [/图片|图像|抠图|photo|image|canvas/i] },
      { id: "history-tools-video", title: "视频工具", keywords: [/视频工具|剪辑|video editor|remotion/i] },
      { id: "history-tools-office", title: "办公工具", keywords: [/办公|office|表格|spreadsheet|文档处理/i] },
      { id: "history-tools-data", title: "数据工具", keywords: [/数据工具|database|sql|analytics|bi\b/i] },
      { id: "history-tools-search", title: "搜索引擎", keywords: [/搜索|search|baidu\.com|bing\.com|google\.com/i] },
      { id: "history-tools-convert", title: "在线转换工具", keywords: [/转换|convert|converter|压缩|compress/i] },
    ],
  },
  {
    id: "history-work",
    title: "工作平台",
    icon: "briefcase",
    groups: [
      { id: "history-work-admin", title: "管理后台", keywords: [/控制台|管理后台|工作台|仪表盘|console|dashboard|admin/i] },
      { id: "history-work-developer", title: "开发者平台", keywords: [/开发者平台|developer portal|developer console/i] },
      { id: "history-work-docs", title: "云文档", keywords: [/云文档|docs\.google|feishu|notion|yuque|语雀|石墨/i] },
      { id: "history-work-mail", title: "邮箱", keywords: [/邮箱|邮件|mail|outlook|gmail/i] },
      { id: "history-work-collaboration", title: "协作平台", keywords: [/协作|slack|飞书|lark|teams|trello|asana/i] },
      { id: "history-work-crm", title: "CRM", keywords: [/\bcrm\b|客户管理|salesforce/i] },
      { id: "history-work-dashboard", title: "数据看板", keywords: [/数据看板|dashboard|analytics|统计后台/i] },
      { id: "history-work-publishing", title: "内容发布后台", keywords: [/发布后台|创作者中心|creator|publisher|公众号后台/i] },
    ],
  },
  {
    id: "history-content",
    title: "内容与媒体",
    icon: "article",
    groups: [
      { id: "history-content-video", title: "视频", keywords: [/视频|bilibili|youtube|vimeo|douyin/i] },
      { id: "history-content-article", title: "图文文章", keywords: [/文章|博客|blog|article|medium/i] },
      { id: "history-content-wechat", title: "公众号", keywords: [/公众号|mp\.weixin|weixin\.qq/i] },
      { id: "history-content-social", title: "社交平台", keywords: [/社交|微博|小红书|twitter|x\.com|facebook|reddit/i] },
      { id: "history-content-news", title: "新闻资讯", keywords: [/新闻|资讯|news/i] },
      { id: "history-content-audio", title: "音频", keywords: [/音频|播客|podcast|audio|music/i] },
      { id: "history-content-live", title: "直播", keywords: [/直播|live stream|livestream/i] },
    ],
  },
  {
    id: "history-resources",
    title: "资源库",
    icon: "archive",
    groups: [
      { id: "history-resources-code", title: "代码资源", keywords: [/代码|源码|github|gitlab|source code/i] },
      { id: "history-resources-image", title: "图片素材", keywords: [/图片素材|图库|stock photo|unsplash|pexels/i] },
      { id: "history-resources-video", title: "视频素材", keywords: [/视频素材|stock video|footage/i] },
      { id: "history-resources-ppt", title: "PPT 模板", keywords: [/ppt|演示模板|presentation template/i] },
      { id: "history-resources-download", title: "文件下载", keywords: [/下载|download|附件|attachment/i] },
      { id: "history-resources-drive", title: "云盘", keywords: [/云盘|网盘|drive|dropbox|onedrive/i] },
      { id: "history-resources-model", title: "模型资源", keywords: [/模型资源|huggingface|modelscope|civitai/i] },
      { id: "history-resources-software", title: "插件与软件", keywords: [/插件|软件|extension|plugin|software|应用商店/i] },
    ],
  },
  {
    id: "history-business",
    title: "商业与生活",
    icon: "shopping",
    groups: [
      { id: "history-business-commerce", title: "电商", keywords: [/电商|商城|淘宝|京东|amazon|shop/i] },
      { id: "history-business-payment", title: "支付", keywords: [/支付|账单|payment|alipay|paypal/i] },
      { id: "history-business-finance", title: "金融投资", keywords: [/金融|投资|股票|证券|finance|stock|fund/i] },
      { id: "history-business-logistics", title: "物流", keywords: [/物流|快递|shipping|logistics/i] },
      { id: "history-business-travel", title: "出行", keywords: [/出行|旅行|航班|火车|travel|trip/i] },
      { id: "history-business-map", title: "地图", keywords: [/地图|map|导航|navigation/i] },
      { id: "history-business-life", title: "生活服务", keywords: [/生活服务|外卖|天气|挂号|本地生活/i] },
    ],
  },
  {
    id: "history-other",
    title: "其他",
    icon: "globe",
    groups: [
      { id: "history-other-internal", title: "浏览器内部页面", keywords: [/^chrome:|^edge:|^about:/i] },
      { id: "history-other-login", title: "登录与跳转页面", keywords: [/登录|跳转|login|signin|oauth|authorize|redirect/i] },
      { id: "history-other-unknown", title: "暂时无法识别", keywords: [] },
      { id: "history-other-dead", title: "失效网址", keywords: [/404|not found|页面不存在|已失效/i] },
    ],
  },
];

export const HISTORY_GROUP_KEYWORDS: Readonly<Record<string, readonly RegExp[]>> = Object.fromEntries(
  definitions.flatMap((category) => category.groups.map((group) => [group.id, group.keywords])),
);

export const HISTORY_TAXONOMY: BookmarkCategory[] = definitions.map((category) => ({
  id: category.id,
  title: category.title,
  icon: category.icon,
  bookmarkIds: [],
  groups: category.groups.map((group) => ({
    id: group.id,
    title: group.title,
    collapsed: false,
    bookmarkIds: [],
  })),
}));
