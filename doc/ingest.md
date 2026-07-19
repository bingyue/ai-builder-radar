# AI 活动采集器运行手册

采集器把公开信息源的 AI 活动数据抓下来，转换成项目的 `Event` 结构，去重后写入 Supabase 的 `events` 表。

代码位置：`scripts/ingest/`，TypeScript 编写，通过 `tsx` 运行，与网站共用同一套类型定义（`src/types`）。

---

## 快速开始

```bash
npm install
npm run ingest:dry     # 不配置任何环境变量，先看采集结果（不写库）
```

`ingest:dry` 只打印结果，不碰数据库，可以放心反复运行。

---

## 命令

| 命令 | 说明 |
| --- | --- |
| `npm run ingest:dry` | dry-run：抓取 + 转换 + 去重，只打印结果 |
| `npm run ingest` | 正式运行：结果写入 Supabase |
| `npm test` | 单元测试（全离线，用真实响应快照做夹具） |

参数放在 `--` 之后：

```bash
npm run ingest:dry -- --source=tianchi,datafountain   # 只跑指定源
npm run ingest:dry -- --limit=20                      # 每源最多 20 条
npm run ingest:dry -- --all                           # 关闭 AI 相关性过滤
npm run ingest:dry -- --out=/tmp/events.json          # 导出 JSON 供人工审核
npm run ingest:dry -- --timeout=30000                 # 单次请求超时（毫秒）
```

---

## 环境变量

```bash
cp .env.example .env.local
```

| 变量 | 用途 | 必需 |
| --- | --- | --- |
| `SUPABASE_URL` | Supabase 项目地址（可回落到 `NEXT_PUBLIC_SUPABASE_URL`） | 写库时必需 |
| `SUPABASE_SERVICE_ROLE_KEY` | 服务端密钥，用于绕过 RLS 写入 | 写库时必需 |

**两个变量缺任意一个，采集器会自动进入 dry-run 模式**，打印提示后只输出结果，不会失败退出。

`events` 表的 RLS 只对公众开放 `SELECT`，写入必须用 service role key。该密钥拥有绕过 RLS 的完整读写权限，因此只放在本地 `.env.local`（已被 `.gitignore` 忽略）或 CI Secrets 里，**绝不能**加 `NEXT_PUBLIC_` 前缀——那会把它打包进前端 JS。采集器不会把密钥打印到日志。

---

## 数据库准备

在 Supabase SQL Editor 中依次执行：

1. `supabase/schema.sql` —— 建表（如果还没建过）
2. `supabase/migrations/0001_add_event_source_columns.sql` —— 为采集补充来源字段

迁移给 `events` 表加了 `source`、`source_id`、`source_url` 三个字段，并建立唯一索引 `(source, source_id)`。

该索引刻意不加 `WHERE source IS NOT NULL` 谓词：采集器用 `upsert(onConflict: 'source,source_id')` 写入，而 Postgres 的 `ON CONFLICT` 无法把部分唯一索引当作仲裁索引，加谓词会在运行时报 `no unique or exclusion constraint matching the ON CONFLICT specification`。完整唯一索引不影响人工录入——Postgres 视 NULL 之间互不相等，`source` 为 `NULL` 的人工活动可以有任意多条。

---

## 信息源现状

以 2026-07-18 实测为准。一轮完整采集约 109 条原始数据，AI 过滤后 25 条。

### ✅ 天池（阿里云）— 国内第一优先

```
GET https://tianchi.aliyun.com/v3/proxy/competition/api/race/page?pageNum=1&pageSize=50&isActive=1
```

- 实测 31 条活跃赛事，是国内字段最全的源：同时有报名截止、数字奖金、标签、赛题子结构
- `isActive` 必须传整数，传 `true` 会被服务端判为类型错误
- 接口路径来自竞赛列表页加载的前端资源，非官方公开 API，适配器对字段做了充分的可选处理

**两个坑已在代码里处理**：

1. 返回的是不带时区的北京时间字符串（`"2026-07-17 00:00:00"`）。直接交给 `Date` 会按运行机器的本地时区解释，在 UTC 的 CI 上整体偏移 8 小时，足以让「今天截止」变成「昨天已截止」，因此显式补 `+08:00`。
2. 部分赛题没有 `signupEndTime`。此时不能让 `normalize` 回落到开始时间——进行中的比赛开始时间在过去，会被错误标成「报名已截止」。改用赛事结束时间兜底。

### ✅ DataFountain — 国内第二

```
GET https://www.datafountain.cn/api/competitions?page=1&size=100
```

- 接口最规范、参数最听话，共 369 条
- 没有独立的报名截止字段，用 `isOpenSignup` 判断：**只收录 `isOpenSignup === 1` 的比赛**，报名截止用赛事结束时间兜底（保守上界，不会误报已截止）

### ✅ MLH — 海外黑客松第一

```
GET https://www.mlh.com/seasons/<赛季>/events
```

- 实测 63 场 upcoming
- 站点是 Inertia.js，整页数据以 JSON 内嵌在 `<script data-page="app" type="application/json">` 里。**解析这份 JSON 而不是 HTML** —— 它是页面真正的数据源，字段名的变化频率远低于 DOM 结构
- 必须请求 `www.mlh.com`；`mlh.io` 返回 409 + `x-inertia-location` 跳转头
- 唯一自带线上/线下判定（`formatType`: digital / physical / hybrid）的源
- 线上活动的 `venueAddress` 是占位值（city/state 都是 `"FPH"`），只有线下场次可用
- 赛季按学年划分，采集器按当前月份自动推算（6 月及以后翻到下一赛季）
- 不提供报名截止时间

### ✅ Devfolio

```
POST https://api.devfolio.co/api/search/hackathons
```

- 实测 23 条，字段齐全（uuid、起止时间、报名截止、主题、奖项、参与人数、国家）
- `type` 只接受 `application_open` 和 `upcoming`，其余取值返回 422

### ❌ Devpost — 被 WAF 拦截

覆盖面最好的黑客松平台，适配器已按其 JSON 接口写好（`sources/devpost.ts`）并有测试覆盖，但**当前无法从普通 HTTP 客户端访问**。

```
$ curl -sD - 'https://devpost.com/api/hackathons?search=ai' -o /dev/null
HTTP/2 202
server: awselb/2.0
x-amzn-waf-action: challenge
```

`/hackathons`、`/hackathons.json`、`/software/search`、`/hackathons.rss` 均返回同样的 `202 + challenge`。**Devpost 没有可用 RSS。**

**注意 202 落在 `fetch` 的 `response.ok` 成功区间内**，响应体却是空的。采集器显式检查 `x-amzn-waf-action` 响应头，否则真实原因会被后续的「Unexpected end of JSON input」掩盖。

恢复途径（按推荐顺序）：浏览器自动化（Playwright 解 JS 挑战后取 cookie）→ 住宅出口代理 → 人工补录。适配器的解析逻辑无需改动。

### ❌ lablab.ai — Cloudflare 挑战

`/event`、`/api/hackathons`、`/sitemap.xml`、`/rss.xml` 全部 `403 + cf-mitigated: challenge`。纯 HTTP 无解，需 headless browser。

### 已评估但未接入

| 源 | 状态 | 未接入原因 |
| --- | --- | --- |
| Kaggle | 可用 | 需 XSRF 两步握手，且所有过滤参数被忽略，要全量拉 747 条本地过滤（约 8 次请求） |
| 百度飞桨 AI Studio | 可用（46 条活跃） | `pageSize` 被服务端锁死为 10，需多次翻页 |
| Luma | 可用 | 无关键词搜索，需枚举 81 个城市 |
| 和鲸 heywhale | 可用（528 条） | 与天池/DataFountain 重复度高，且缺奖金与报名截止 |
| Eventbrite | 可用（10000+） | 噪声极大，多为付费 workshop 而非竞赛 |
| 科大讯飞 | 可用 | 公开接口只返回 3 条，完整列表需登录 |
| RSSHub | 不可用 | 对 Devpost / lablab / MLH / 天池均无路由 |

---

## 处理流程

```
各源并发 fetch（单源失败不影响整轮）
    ↓  RawEvent[]（来源无关的中间结构）
AI 相关性过滤（--all 可关闭）
    ↓
normalize() → EventInsert（项目的 Event 结构），字段不完整的被拒绝
    ↓
三层去重
    ↓
写入 Supabase（upsert）或 dry-run 输出
```

### AI 相关性过滤

站点定位是 AI 垂直，默认只保留 AI 相关活动。判定基于标题、简介、主题、标签里的关键词（中英双语）。

匹配规则要求关键词左侧是非字母数字字符，避免 `ai` 命中 `chair`、`ml` 命中 `html`；右侧放行常见词形后缀（`agent` → `agentic`/`agents`，`llm` → `llms`）。

过滤比例通常很高——MLH 的高校黑客松大多是通用赛事。实测 109 条里 26 条 AI 相关。这是预期行为，想看全量加 `--all`。

### 去重

1. **批内、同来源**：按 `source + source_id`
2. **批内、跨来源**：按规范化后的活动地址。规范化会统一协议与域名大小写、去掉 `www.`、去掉 `utm_*` / `spm` / `from` 等追踪参数、去掉末尾斜杠
3. **与数据库已有记录**：写入前拉取同来源记录比对，区分新增与更新；实际写入用 `upsert`

跨来源重复时保留优先级靠前的来源，顺序定义在 `index.ts` 的 `ALL_SOURCES`。国内源排在前面——站点缺的就是国内活动，且它们的字段更全。

### 不自动生成的字段

| 字段 | 原因 |
| --- | --- |
| `editor_note`（越哥点评） | 平台的核心差异化在于主观判断，不能让机器生成的文字冒充编辑观点 |
| `featured` | 固定 `false`，首页推荐位由人工决定 |

`recommendation_score` 会按客观信号（参与人数、奖金规模）给 1–5 的初值，默认 3 分，人工可覆盖。

---

## 定时运行

```yaml
name: ingest-events
on:
  schedule:
    - cron: '0 22 * * *' # UTC 22:00 = 北京时间次日 06:00
  workflow_dispatch:

jobs:
  ingest:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run ingest
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
```

GitHub Actions 的出口 IP 属于数据中心网段，Devpost 与 lablab.ai 的 WAF 在这类网段上更容易触发拦截，预期仍然失败。

---

## 新增信息源

在 `scripts/ingest/sources/` 下实现 `EventSource` 接口：

```ts
export const mySource: EventSource = {
  name: 'my-source',
  homepage: 'https://example.com',
  region: 'domestic',
  async fetch({ limit, timeoutMs }) {
    // 失败时返回 { source, events: [], error }，不要抛异常，
    // 否则会中断整轮采集
    return { source: 'my-source', events: [] }
  },
}
```

然后加进 `index.ts` 的 `ALL_SOURCES`（顺序即去重优先级）。

建议同时把一份真实响应存成 `__fixtures__/` 下的快照，并为解析函数补测试——测试全部离线运行，不依赖网络。
