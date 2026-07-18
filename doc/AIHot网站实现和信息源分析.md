

# AIHot 网站实现与信息源分析

> 分析对象：https://aihot.virxact.com/
> 分析目的：为 AIBuilderRadar 项目提供可参考的产品实现、数据采集与信息源策略
> 分析时间：2026-07-02

---

## 一、网站定位与核心价值

### 一句话定位

**AI HOT = 中文 AI 行业动态聚合 · 每日精选与 AI 日报**

它不是简单的 RSS 阅读器，而是：

```
多信源采集 → LLM 摘要/打分/去重 → 人工风格「推荐理由」→ 精选流 + 热点榜 + 日报
```

### 与 AIBuilderRadar 的本质差异

| 维度 | AI HOT | AIBuilderRadar |
|------|--------|----------------|
| 内容类型 | AI **行业动态/新闻**（高频、碎片化） | AI **活动/机会**（低频、结构化） |
| 更新节奏 | 小时级，每日数十~上百条 | 周级，每条需人工判断价值 |
| 核心壁垒 | **信源广度 + AI 筛选质量 + 中文体验** | **机会结构化 + 人群匹配 + 越哥点评** |
| 商业化 | 非商业化个人项目，流量资产 | 社群/培训/B端合作 |
| 可借鉴 | 采集流水线、热点算法、API 分发 | 活动字段设计、订阅转化 |

**结论：AI HOT 值得参考的是「怎么低成本跑起来一个信息雷达」，而不是直接复制它的内容模型。**

---

## 二、产品功能架构

### 2.1 页面结构（从 Sitemap 反推）

```
/                    首页 · 精选流 + 今日热点 TOP 5
/all                 全部 AI 动态（分页，40条/页，上限50页）
/daily               当日 AI 日报
/daily/archive       日报存档
/daily/{YYYY-MM-DD}  历史日报
/items/{id}          内容详情页（富文本 + 中文翻译 + 关联讨论）
/agent               Agent 接入说明（Skill / RSS / API）
/about               关于页（创始人 + 公众号/飞书群）
/changelog           更新日志（产品迭代透明）
/feedback            用户反馈（飞书群通知）
/mp                  公众号爆文（内部，不公开）
```

### 2.2 核心功能模块

#### ① 精选流（主菜单）

- 默认展示 AI 精选内容，按 `publishedAt` 倒序
- 每条带：**来源、评分（0-100）、分类标签、推荐理由（编辑风格短评）**
- 支持 5 类筛选：模型 / 产品 / 行业 / 论文 / 技巧
- 支持关键词搜索（服务端 pg_trgm 索引，2-6ms）

#### ② 当前热点 TOP 5

- 置顶展示多信源聚合的热点事件
- **排序依据：独立信源数量 + 时间衰减**（不是单纯按发布时间）
- 同一事件跨语言、跨措辞自动归组（如中英文报道合并）
- 热度自然消退，无热点时板块自动隐藏

#### ③ AI 日报

- 每日 UTC 整日切片，编辑式编排
- 5 个版块：模型发布 / 产品发布 / 行业动态 / 论文研究 / 技巧与观点
- 报纸式排版（手机端重新设计）
- 支持 RSS、API、Markdown 导出

#### ④ 详情页（站内读完）

- 外文内容自动翻译中文（术语保留英文）
- 富文本渲染：表格、代码块、图片、标题层级
- 原文图片走自建代理（解决 GFW + 压缩 webp）
- 自动剥离站点导航/广告/弹窗
- 「关联讨论」折叠同事件的其他报道
- 支持导出 Markdown（含完整归因）

#### ⑤ 三轨 Agent 接入

| 方式 | 路径 | 适用场景 |
|------|------|----------|
| Skill | `/aihot-skill/SKILL.md` | Claude Code / Cursor / Codex 等 Agent |
| RSS | `/feed.xml` / `/feed/all.xml` / `/feed/daily.xml` | Reeder / Folo / Inoreader |
| REST API | `/api/public/*` | 自定义集成，OpenAPI 3.1 |

#### ⑥ 用户侧轻功能

- 本机收藏（localStorage，不同步）
- 已读置灰（localStorage）
- 深色/浅色/跟随系统主题
- 手机半屏速览 + 分享海报
- 反馈页 → 飞书群

---

## 三、技术实现分析

### 3.1 技术栈（从 HTTP 响应与页面结构反推）

| 层级 | 技术 | 证据 |
|------|------|------|
| 前端框架 | **Next.js App Router** | `vary: rsc, next-router-state-tree` 响应头 |
| UI 组件库 | **Arco Design** | `document.body.setAttribute('arco-theme', ...)` |
| 反向代理 | **nginx 1.18 (Ubuntu)** | Server 响应头 |
| 数据库 | **PostgreSQL** | OpenAPI 文档提及 `pg_trgm GIN` 全文搜索 |
| ID 生成 | **CUID** | item id 格式 `cmr3n0nvi006usl7l9bxrmouw` |
| 认证 | **login.virxact.com** | 内部员工 SSO，admin 后台 |
| 组织 | **虚实传媒 Virxact** | schema.org Organization 元数据 |
| 创始人 | **卡兹克（数字生命卡兹克）** | about 页、X @Khazix0918 |

### 3.2 数据模型（从 OpenAPI + RSS 反推）

```typescript
interface Item {
  id: string                    // CUID
  title: string                 // 中文标题
  title_en?: string             // 英文原标题
  url: string                   // 原文链接
  permalink: string             // 站内详情页
  source: string                // 信源名称（如 "IT之家（RSS）"）
  publishedAt: string           // ISO 8601 真实发布时间
  summary: string               // LLM 生成摘要
  category: 'ai-models' | 'ai-products' | 'industry' | 'paper' | 'tip'
  score: number                 // AI 评分 0-100
  selected: boolean             // 是否进入精选池
  aiSelected?: boolean          // LLM 精选判定
  aiRelevance?: number          // 相关性评分（<60 不展示）
  duplicateOfId?: string        // 去重：指向主条目
  clusterPrimary?: boolean      // 事件聚类主卡片
  tags?: string[]               // 智能体/OpenAI/编码 等
  editorNote?: string           // 推荐理由（LLM 生成，编辑风格）
  contentHtml?: string          // 富文本正文
  contentZh?: string            // 中文翻译
  sourceCount?: number          // 热点：关联信源数
  relatedItems?: Item[]         // 关联讨论
}

interface DailyReport {
  date: string                  // YYYY-MM-DD
  sections: {
    label: string               // 模型发布/更新 等中文标签
    items: Item[]
  }[]
}

interface HotTopic {
  title: string
  sourceCount: number           // 多少独立信源在报
  sources: string[]             // 信源列表
  items: Item[]                 // 关联条目
  decayScore: number            // 时间衰减后的热度
}
```

### 3.3 数据处理流水线（核心）

```
┌─────────────────────────────────────────────────────────────────┐
│                        AI HOT 数据流水线                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  【采集层】                                                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │ RSS 订阅  │ │ X/Twitter│ │ 微信公众号│ │ 网页监控  │           │
│  │ ~100+源  │ │ 账号列表  │ │ ~20+官方号│ │ 官网/Blog│           │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘           │
│       └────────────┴────────────┴────────────┘                  │
│                          ↓                                      │
│  【清洗层】                                                       │
│  · 去 HTML 杂质（导航/页脚/广告/弹窗）                              │
│  · 提取正文 + 元数据（标题/时间/作者/链接）                          │
│  · 图片代理 + webp 压缩（X 头像/媒体走自建代理）                     │
│  · 车讯等噪音源头过滤                                             │
│                          ↓                                      │
│  【AI 处理层】                                                    │
│  · LLM 摘要生成（100-300字中文摘要）                               │
│  · LLM 相关性评分 aiRelevance（0-100，<60 丢弃）                   │
│  · LLM 精选判定 aiSelected（Claude Fable 5 训练）                 │
│  · LLM 分类（5类：模型/产品/行业/论文/技巧）                        │
│  · LLM 推荐理由生成（编辑风格短评，1-2句）                          │
│  · 外文 → 中文翻译（术语保留英文）                                  │
│  · 事件签名 + 跨语言归组（同事件合并，信源计数）                      │
│                          ↓                                      │
│  【编排层】                                                       │
│  · 精选流：aiSelected=true，cluster primary only                 │
│  · 热点榜：多信源 + 时间衰减算法                                   │
│  · 日报编排：UTC 日切片 + 5版块分组                                │
│                          ↓                                      │
│  【分发层】                                                       │
│  · 网站（Next.js SSR/SSG）                                       │
│  · RSS（feed.xml / all / daily / category）                     │
│  · REST API（/api/public/*，600 req/min）                       │
│  · Skill（SKILL.md 标准，一行安装）                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 3.4 关键技术细节

#### 热点算法

```
热度 = f(独立信源数, 官方一手权重, 时间衰减)

规则：
- 同一账号连发多条不刷热度
- 官方一手发布权重更高
- 事件随时间从 TOP1 → TOP2 → TOP3 自然消退
- 几天内自动退场
- 安静日自动隐藏热点板块
```

#### 事件归组（跨语言 dedup）

```
问题：Claude Sonnet 5 发布 → 14个信源各自报道，不能显示14条

方案：
1. 事件签名机制（entity + action + product）
2. 跨语言语义匹配（中英文同一事件合并）
3. cluster primary 保留主卡片
4. secondary / related 收进「关联讨论」
5. 防误合并：同公司不同事件不会乱合
```

#### 精选算法（Claude Fable 5）

```
训练数据：创始人手工标注的几百条「该选/不该选」

压下去的内容：
- 官方 PR 通稿、企业客户案例、营销软文
- 看不懂也用不上的底层训练技巧论文

保留的内容：
- 重大模型/产品发布
- AI 公司诉讼、监管动向
- 有实用价值的 Agent/编码技巧
- 对创业者有认知价值的研究

原则：宁缺毋滥，精选量比之前更少
```

#### 基础设施细节

- nginx UA 黑名单挡商业爬虫（SemrushBot/AhrefsBot 等 403）
- AI 检索 bot 全放行（GPTBot/ClaudeBot 等）
- API 需带浏览器 UA，默认 curl UA 被 403
- nginx proxy_cache 5 分钟
- 单 IP 600 req/min 限流
- PostgreSQL pg_trgm GIN 索引做关键词搜索

---

## 四、信息源完整清单

> 以下从 AI HOT 实际展示内容 + changelog + OpenAPI 文档反推，是目前已接入或明确监控的信源。

### 4.1 信源类型分布

```
┌────────────────────────────────────────┐
│           AI HOT 信源结构               │
├──────────────┬─────────────────────────┤
│ RSS 订阅     │ ~60%  （最稳定、最低成本）│
│ X/Twitter    │ ~25%  （最快、需代理）    │
│ 微信公众号    │ ~10%  （国内独家、分钟级） │
│ 网页监控      │ ~5%   （官网/Blog 直抓）  │
└──────────────┴─────────────────────────┘
```

### 4.2 海外 RSS 信源（已确认接入）

| 信源名称 | 类型 | 内容特点 |
|----------|------|----------|
| Anthropic Newsroom | 官网 | 模型发布、Claude 产品 |
| Claude Blog | 官网 | 技术教程、Agent 实践 |
| OpenAI 官网动态 | 官网 | 模型/产品/研究（排除企业案例） |
| Google DeepMind Blog | 官网 | 模型研究 |
| Google Developers Blog | 官网 | 开发者工具、ADK |
| Meta Engineering Blog | 官网 | 基础设施、训练 |
| Apple Newsroom | 官网 | Creator Studio 等 |
| xAI News | 网页 | Grok 产品 |
| TechCrunch AI | RSS | 创业/融资/产品 |
| The Verge AI | RSS | 行业新闻 |
| The Decoder | RSS | AI 新闻深度报道 |
| Ars Technica AI | RSS | 技术深度 |
| MarkTechPost | RSS | 论文/模型/工具 |
| Hacker News 热门 | RSS (buzzing.cc 中文翻译) | 开发者社区热点 |
| Claude Code GitHub Releases | RSS | 版本更新 |
| Cloudflare Blog | RSS | 基础设施 |
| Simon Willison 博客 | RSS | 开发者实践 |
| Dwarkesh Patel Podcast | RSS | 深度访谈 |
| Ethan Mollick (One Useful Thing) | RSS | AI 应用观察 |
| Tomer Tunguz 博客 | RSS | VC 视角 AI 分析 |

### 4.3 海外 X/Twitter 账号（已确认监控）

| 账号 | 类型 |
|------|------|
| @AnthropicAI / @claudeai / @ClaudeDevs | 官方 |
| @OpenAI / @sama | 官方 |
| @GoogleAI / @GoogleDeepMind | 官方 |
| @xai | 官方 |
| @HuggingFace | 社区 |
| @OpenRouter | 平台 |
| @testingcatalog (Testing Catalog) | 资讯 |
| @kimmonismus | 爆料/资讯 |
| @rohanpaul_ai | AI 资讯 |
| @shao__meng (meng shao) | 开发者 |
| @dotey (宝玉) | 中文 AI 圈 |
| @xiaohu (小互) | 中文 AI 圈 |
| @Khazix0918 (卡兹克) | 创始人 |
| @NotebookLM | 官方 |
| @Zai_org (智谱) | 官方 |
| @AISafetyMemes | 社区 |

### 4.4 国内信源（已确认接入）

| 信源名称 | 类型 | 内容特点 |
|----------|------|----------|
| IT之家 | RSS | 国内 AI 新闻最快之一 |
| 公众号：千问APP（阿里） | 微信 | 通义千问官方 |
| 公众号：昆仑万维（天工） | 微信 | 天工 AI 官方 |
| 公众号：龙猫LongCat（美团） | 微信 | LongCat 官方 |
| 公众号：数字生命卡兹克 | 微信 | 创始人自己的号 |
| 公众号：卡尔的AI沃茨 | 微信 | AI 资讯 |
| Hacker News（buzzing.cc 中文翻译） | 聚合 | 海外社区中文 |

> changelog 提到：已接入 **20+ AI 领域公众号**，主体是主流大模型厂商官方号，**分钟级准实时**感知。

### 4.5 推测但未在公开流中大量出现的信源

根据 changelog 和 OpenAPI 文档推断，后台可能还监控：

| 类型 | 推测来源 |
|------|----------|
| arXiv 论文 | arxiv-anthropic / deepmind / deepseek / openai 子源（全部动态中过滤，走 paper 分类） |
| 更多 RSS | 机器之心、量子位、36Kr AI 等（可能通过 RSS 或公众号间接覆盖） |
| GitHub Releases | 除 Claude Code 外可能还有 LangChain、OpenRouter 等 |
| 用户提报 | 曾开放信源提报（现已关闭公开入口） |

---

## 五、公开 API 与 RSS 接口

### 5.1 REST API 端点

Base URL: `https://aihot.virxact.com`

**注意：所有 `/api/public/*` 请求必须带浏览器 User-Agent，否则 nginx 返回 403。**

```bash
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"

# 精选条目（默认）
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/items?mode=selected&take=50"

# 全部动态
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/items?mode=all&take=50"

# 按分类
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/items?mode=selected&category=ai-models"

# 时间窗（最近7天内）
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/items?mode=selected&since=2026-06-25T00:00:00Z"

# 关键词搜索
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/items?q=OpenAI"

# 当前热点
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/hot-topics"

# 最新日报
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/daily"

# 指定日期日报
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/daily/2026-07-01"

# 日报存档列表
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/dailies?take=30"

# OpenAPI 规范
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/openapi.yaml"
```

### 5.2 RSS 订阅

| Feed | URL | 内容 |
|------|-----|------|
| 精选 | `/feed.xml` | 最新 50 条精选，含全文 |
| 全部 | `/feed/all.xml` | 最新 50 条全部动态 |
| 日报 | `/feed/daily.xml` | 最新 30 期日报 |
| 分类 | `/feed/category/paper.xml` | 按分类订阅 |

别名：`/feed`、`/rss`、`/feed.xml` 均可订阅。

### 5.3 Skill 安装

```bash
# 一行安装到 Agent
curl -fsSL https://aihot.virxact.com/aihot-skill/install.sh | bash

# 或让 Agent 执行
帮我安装这个 skill：https://aihot.virxact.com/aihot-skill/
```

Skill 文档：`https://aihot.virxact.com/aihot-skill/SKILL.md`

---

## 六、对 AIBuilderRadar 的可借鉴点

### 6.1 直接可抄的实现

| AI HOT 做法 | AIBuilderRadar 对应 |
|-------------|---------------------|
| 每条内容带「推荐理由」短评 | **越哥点评**（已有，继续强化） |
| 0-100 评分 + 精选判定 | **推荐指数 1-5 星**（可升级为双维度：价值分+紧急度） |
| 热点 = 多信源聚类 | **即将截止**板块（活动版「热点」） |
| 5 类分类筛选 | 5 大栏目（已有） |
| 详情页站内读完 | 活动详情页结构化展示（已有） |
| RSS + API + Skill 三轨分发 | 可新增 RSS/API，让 Agent 查 AI 活动 |
| 本机收藏 + 已读置灰 | 活动收藏功能（localStorage MVP） |
| 反馈页 → 飞书 | 活动提交页 → 飞书通知 |
| changelog 透明迭代 | 网站底部「更新日志」 |
| 分享海报 | 活动详情页「生成分享图」 |

### 6.2 信息源策略可借鉴

AI HOT 的信源策略对 AIBuilderRadar **活动采集**的启发：

```
AI HOT 做法                    →  AIBuilderRadar 活动版
─────────────────────────────────────────────────────
RSS 订阅官方 Blog/Newsroom      →  RSS 订阅 Devpost/MLH/云厂商活动页
X 账号监控 @OpenAI 等           →  X 监控 @devpost @MLHacks @lablabai
微信公众号分钟级监控             →  微信群/公众号监控「AI比赛」「黑客松」
buzzing.cc 中文翻译 HN          →  中文翻译海外活动页面（降低门槛）
用户提报信源（曾开放）           →  活动提交页（已有 /submit）
LLM 自动摘要+打分               →  LLM 提取活动结构化字段+评分
```

### 6.3 不建议照搬的部分

| AI HOT 特性 | 为什么不适合 AIBuilderRadar |
|-------------|---------------------------|
| 小时级全自动采集 | 活动信息分散、非结构化，需人工判断 |
| 数百信源 | 活动源少而精（Devpost/天池/公众号）即可 |
| 跨语言事件归组 | 活动不需要，每条活动独立 |
| 日报编排 | 更适合「活动周报」而非日报 |
| Claude Fable 5 精选 | MVP 阶段人工+AI辅助足够 |

---

## 七、如果借鉴 AI HOT 架构，AIBuilderRadar 的推荐实现路线

### 阶段一：MVP（当前，已完成）

```
种子数据 + 静态页面 + 人工录入
```

### 阶段二：半自动（1-2个月，参考 AI HOT 采集层）

```
定时任务（n8n / cron）
  ├── Devpost JSON API（每天拉 AI 主题 hackathon）
  ├── 天池大赛 API
  ├── Lablab.ai 页面爬取
  └── 微信公众号监控（AI 比赛类关键词）
       ↓
  Firecrawl 提取详情
       ↓
  Claude 提取结构化字段 + 生成越哥点评草稿
       ↓
  写入 Supabase「待审核」表
       ↓
  飞书通知 → 人工确认发布
```

### 阶段三：产品化（3-6个月，参考 AI HOT 分发层）

```
网站（Next.js + Supabase，已有）
  +
RSS 订阅（/feed.xml 活动周报）
  +
公开 API（/api/public/events?category=hackathon&region=domestic）
  +
Skill（让 Agent 帮用户查「最近值得参加的 AI 黑客松」）
  +
活动周报邮件/公众号推送
```

### 阶段四：差异化壁垒（6个月+）

```
AI HOT 没有的：
  · 适合人群匹配（学生/独立开发者/创业者/企业）
  · 参赛门槛标注（新手友好/高门槛）
  · 截止倒计时 + 即将截止预警
  · 历史活动案例库（获奖项目拆解）
  · 培训/陪跑转化链路
```

---

## 八、AI HOT 信息源 → AIBuilderRadar 活动源映射表

| AI HOT 信源类型 | 具体来源 | AIBuilderRadar 活动对应源 |
|----------------|----------|--------------------------|
| 官方 RSS | OpenAI/Anthropic/Google Blog | 各平台 Hackathon 页面、活动 RSS |
| 开发者社区 | Hacker News | Devpost、MLH、Lablab.ai |
| 中文媒体 RSS | IT之家 | 36Kr 创业、创业邦、竞赛信息网 |
| 微信公众号 | 20+ AI 官方号 | AI 比赛/Hackathon 类公众号 |
| X/Twitter | @devpost @MLHacks 等 | 同上 + @OpenAI @Anthropic 活动推文 |
| 云厂商 | （间接覆盖） | 阿里云天池、百度飞桨、华为云大赛 |
| 用户提报 | 信源提报页 | /submit 活动提交页（已有） |

### AIBuilderRadar 应优先接入的活动源（按 AI HOT 思路排序）

**第一优先级（结构化、可 API/RSS）：**
1. Devpost（JSON API，全球最大 Hackathon）
2. 天池大赛（国内 API）
3. Lablab.ai（AI 专属 Hackathon）
4. MLH（高校 Hackathon）

**第二优先级（需爬取 + AI 提取）：**
5. 百度飞桨 AI Studio 竞赛
6. DataFountain
7. Hugging Face Competitions
8. Luma（线下 AI 活动）

**第三优先级（人工+AI监控）：**
9. 微信公众号（AI 比赛/Hackathon 类，参考 AI HOT 分钟级监控）
10. X/Twitter 活动账号
11. 36Kr / 创业邦 创业大赛报道
12. 高校竞赛平台（互联网+、挑战杯）

---

## 九、关键结论

1. **AI HOT 的核心不是「信息多」，而是「AI 帮你筛」** — 这对 AIBuilderRadar 同样适用：价值在「哪些活动值得参加、适合谁」，不在「活动列表有多全」。

2. **技术选型高度一致** — Next.js + PostgreSQL + LLM 流水线，AIBuilderRadar 现有架构完全匹配，无需调整。

3. **最值得抄的三件事：**
   - **LLM 点评/推荐理由**（AI HOT 的「推荐理由」= AIBuilderRadar 的「越哥点评」）
   - **三轨分发**（网站 + RSS/API + Skill，让 Agent 也能查活动）
   - **微信公众号监控**（国内活动第一手信息，AI HOT 已验证分钟级可行）

4. **不要抄的一件事：**
   - 全自动小时级采集 — 活动信息需要人工判断价值，半自动 + 人工审核更合适

5. **AI HOT 创始人卡兹克的路径值得参考：**
   - 个人项目 → 公众号引流 → 飞书群 → Skill 分发 → 非商业化但建立影响力
   - AIBuilderRadar 可以走：网站 → 活动周报 → 社群（399/999）→ 培训转化

---

## 附录

### A. AI HOT 相关链接

| 资源 | URL |
|------|-----|
| 网站 | https://aihot.virxact.com/ |
| Agent 接入 | https://aihot.virxact.com/agent |
| OpenAPI | https://aihot.virxact.com/openapi.yaml |
| Skill 文档 | https://aihot.virxact.com/aihot-skill/SKILL.md |
| Skill 安装 | https://aihot.virxact.com/aihot-skill/install.sh |
| 精选 RSS | https://aihot.virxact.com/feed.xml |
| 更新日志 | https://aihot.virxact.com/changelog |
| 创始人 X | https://x.com/Khazix0918 |
| Skills 合集 | https://github.com/KKKKhazix/khazix-skills |

### B. 验证 API 的完整命令

```bash
# 设置 UA（必须，否则 403）
export UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"

# 拉精选 + 看结构
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/items?mode=selected&take=3" | python3 -m json.tool

# 拉热点
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/hot-topics" | python3 -m json.tool

# 拉今日日报
curl -sH "User-Agent: $UA" \
  "https://aihot.virxact.com/api/public/daily" | python3 -m json.tool
```

---

*分析基于 2026-07-02 对 aihot.virxact.com 的公开页面、API、RSS、Skill 文档及 changelog 的逆向研究。*
*为 AIBuilderRadar 项目整理，供产品与工程团队参考。*
