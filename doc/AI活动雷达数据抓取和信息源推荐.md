# AI 活动雷达：数据抓取与信息源完全指南

> 适用于 AIBuilderRadar 项目的内容运营团队和技术团队。
> 目标：以最低成本，持续获取高质量的 AI 活动、黑客松、创业比赛信息。

---

## 一、信息源全景图

信息来源分为三个层级：**结构化平台**（可直接抓取）、**半结构化平台**（需解析）、**非结构化渠道**（人工整理）。

```
┌─────────────────────────────────────────────────────┐
│                    信息源全景                          │
├──────────────┬──────────────────┬───────────────────┤
│  结构化平台   │   半结构化平台    │   非结构化渠道     │
│（有API/RSS）  │  （需爬取解析）   │   （人工+AI辅助）  │
├──────────────┼──────────────────┼───────────────────┤
│ Devpost API  │ MLH Season Page  │ 微信公众号推文     │
│ Kaggle API   │ Lablab.ai        │ 微信群消息         │
│ Luma API     │ 天池大赛         │ X/Twitter         │
│ Eventbrite   │ 飞桨 AI Studio   │ 知乎/小红书        │
│ HuggingFace  │ DataFountain     │ 投资机构周报       │
│ GitHub API   │ 竞赛信息网       │ 开发者社区         │
└──────────────┴──────────────────┴───────────────────┘
```

---

## 二、海外核心信息源

### 🥇 一级来源（最重要，必须覆盖）

#### 1. Devpost — 全球最大黑客松平台

- **网址：** https://devpost.com/hackathons
- **数据质量：** ⭐⭐⭐⭐⭐
- **更新频率：** 每天都有新活动
- **抓取方式：** 有非官方 API + 直接爬取
- **关键字段：** 活动名、截止时间、奖金、主办方、参赛要求、标签

```
# 列表页（支持筛选参数）
https://devpost.com/hackathons?challenge_type[]=online&status[]=upcoming

# 参数说明
challenge_type: online（线上）/ in-person（线下）
status: upcoming（即将）/ open（报名中）/ ended（已结束）
themes: ai-ml（AI方向）

# 单个活动数据（JSON格式）
https://devpost.com/software/search?query=ai
```

**推荐爬取策略：**
```python
import requests
from bs4 import BeautifulSoup

# Devpost 有 JSON API 端点
url = "https://devpost.com/hackathons.json?challenge_type[]=online&themes[]=ai-ml&status[]=upcoming"
resp = requests.get(url, headers={"Accept": "application/json"})
data = resp.json()  # 返回结构化数据
```

---

#### 2. MLH（Major League Hacking）— 高校黑客松权威

- **网址：** https://mlh.io/seasons/2026/events
- **数据质量：** ⭐⭐⭐⭐⭐
- **特点：** 主要面向学生，认证活动质量有保证
- **抓取方式：** 页面爬取，结构规整

```
# 当前赛季活动列表
https://mlh.io/seasons/2026/events

# 数据特点：每个活动卡片包含标准字段
# 名称、日期、地点、是否线上、报名链接
```

---

#### 3. Lablab.ai — AI 专属黑客松平台

- **网址：** https://lablab.ai/event
- **数据质量：** ⭐⭐⭐⭐⭐
- **特点：** 专注 AI 赛道，质量高，有 OpenAI/Anthropic/Google 背书
- **抓取方式：** GraphQL API（非官方）

```
# 活动列表
https://lablab.ai/event

# GraphQL 端点（可通过浏览器 Network 面板获取）
POST https://lablab.ai/api/trpc/hackathons.getAllHackathons
```

**高价值活动类型：**
- AI Agents Hackathon（Agent 赛道，月月有）
- LLM 应用挑战赛
- 各大模型厂商赞助赛

---

#### 4. Hugging Face — AI 开源社区赛事

- **网址：** https://huggingface.co/competitions
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 技术深度高，面向研究型开发者
- **API：** 有官方 API

```python
# HuggingFace Hub API
import huggingface_hub

# 获取竞赛列表
competitions = huggingface_hub.list_competitions()

# 或直接请求
url = "https://huggingface.co/api/competitions"
```

---

#### 5. Luma — 开发者活动聚合平台

- **网址：** https://lu.ma/ai
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 硅谷 AI 线下活动的主要发布平台，YC/a16z 圈子常用
- **API：** 有公开 API

```
# Luma 公开 API
GET https://api.lu.ma/public/v1/calendar/list-events

# 搜索 AI 相关活动
GET https://api.lu.ma/public/v1/event/search?q=AI+hackathon
```

---

#### 6. Kaggle — 数据科学/AI 竞赛

- **网址：** https://www.kaggle.com/competitions
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 奖金高，企业赞助，技术门槛较高
- **API：** 有官方 API（Kaggle SDK）

```python
from kaggle.api.kaggle_api_extended import KaggleApiExtended

api = KaggleApiExtended()
api.authenticate()
competitions = api.competitions_list(category='featured', sort_by='deadline')
```

---

#### 7. Devfolio — 印度/全球黑客松平台

- **网址：** https://devfolio.co/hackathons
- **数据质量：** ⭐⭐⭐
- **特点：** Web3 + AI 活动多，部分有高额奖金

---

#### 8. Y Combinator — 顶级加速器

- **官网：** https://www.ycombinator.com/apply
- **数据获取：** 关注官网 + HN（Hacker News）

```
# YC 批次信息通常发布在：
https://news.ycombinator.com/item?id=xxxxx  # 搜索 "YC batch"
https://www.ycombinator.com/blog  # 官方博客
```

---

### 🥈 二级来源（定期检查）

| 平台 | 网址 | 特点 | 更新频率 |
|------|------|------|----------|
| Warp Speed | https://warpspeed.so | AI 创业加速器 | 每季度 |
| Pioneer | https://pioneer.app | 全球独立开发者比赛 | 每月 |
| Product Hunt Ship | https://www.producthunt.com/ship | 产品发布机会 | 持续 |
| AngelList/Wellfound | https://wellfound.com | 创业资源 | 持续 |
| F6S | https://www.f6s.com/programs | 创业加速器数据库 | 持续 |
| Startup Battlefield | https://techcrunch.com/events | TechCrunch 创业大赛 | 年度 |
| GitHub Stars | https://stars.github.com | 开源开发者认可 | 不定期 |

---

## 三、国内核心信息源

### 🥇 一级来源（国内必覆盖）

#### 1. 阿里云天池 — 国内最大 AI 竞赛平台

- **网址：** https://tianchi.aliyun.com/competition/activeList
- **数据质量：** ⭐⭐⭐⭐⭐
- **特点：** 奖金高（10万~100万），企业赞助，数据集完整
- **抓取方式：** 有公开接口

```
# 活动列表接口
GET https://tianchi.aliyun.com/api/competition/v2/queryActiveList

# 参数：pageIndex=1&pageSize=20&status=1（进行中）
```

---

#### 2. 百度飞桨 AI Studio — 百度 AI 生态

- **网址：** https://aistudio.baidu.com/competition
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 百度 AI 技术栈，飞桨框架，学生友好

```
# 竞赛列表
GET https://aistudio.baidu.com/bdaceapi/competition/list
```

---

#### 3. DataFountain — 竞赛聚合平台

- **网址：** https://www.datafountain.cn/competitions
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 聚合了大量国内 AI/数据科学竞赛，更新及时

---

#### 4. 和鲸社区 — 数据科学社区

- **网址：** https://www.heywhale.com/home/competition
- **数据质量：** ⭐⭐⭐
- **特点：** 社区氛围好，学生团队多

---

#### 5. 华为云大赛 — 华为生态

- **网址：** https://competition.huaweicloud.com
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 奖金高，与华为 Ascend AI 生态深度绑定

---

#### 6. 科大讯飞 AI 大赛

- **网址：** https://challenge.xfyun.cn
- **数据质量：** ⭐⭐⭐⭐
- **特点：** 语音/NLP/教育 AI 方向强，每年大赛奖金百万级

---

#### 7. 竞赛信息网（大学生竞赛聚合）

- **网址：** https://www.jingsai.org
- **数据质量：** ⭐⭐⭐
- **特点：** 专注高校竞赛，覆盖全国学科竞赛和 AI 赛事

---

#### 8. 中国国际大学生创新大赛（原互联网+）

- **官网：** https://cy.ncss.cn
- **数据质量：** ⭐⭐⭐⭐⭐
- **特点：** 教育部主办，国家级，对学生履历价值极高

---

#### 9. 36Kr / 创业邦 — 创业赛事信息

```
# 搜索关键词
site:36kr.com "AI大赛" OR "黑客松" OR "创业比赛"
site:cyzone.cn "AI" OR "人工智能" "比赛" OR "大赛"
```

---

#### 10. 各大云厂商官网

| 厂商 | 活动页 |
|------|--------|
| 阿里云 | https://developer.aliyun.com/competition |
| 腾讯云 | https://cloud.tencent.com/developer/competition |
| 华为云 | https://competition.huaweicloud.com |
| 字节跳动 | https://www.bytedance.com/en/innovation |
| 百度 | https://aistudio.baidu.com |
| Moonshot (Kimi) | 关注官方公众号 |
| 智谱 AI | 关注官方公众号 |

---

## 四、社交媒体监控

### Twitter/X — 海外活动第一手信息

**关键账号监控列表：**

```
# AI 活动主办方账号
@OpenAI          @AnthropicAI      @GoogleDeepMind
@HuggingFace     @LangChainAI      @LlamaIndex
@devpost         @MLHacks          @lablabai

# AI 黑客松组织者
@LabLabAI        @buildspace_      @hackerhouse
@AIHackathon     @AIforGood

# 关键 KOL（他们会转发活动）
@swyx            @karpathy         @sama
@benedictevans   @garrytan

# 搜索关键词
"hackathon" "AI" filter:verified -filter:retweets
"AI competition" "$prize" "register"
```

**工具推荐：**
- TweetDeck / 官方高级搜索
- [nitter.net](https://nitter.net) 免登录搜索

---

### 国内微信公众号 — 国内活动第一手信息

**必关注公众号列表：**

```
科技/AI 资讯类：
- 机器之心（aigcopen）
- 量子位（QbitAI）
- 新智元（AI_era）
- 极客公园（GeekPark）
- InfoQ 中文站

开发者社区类：
- 开源中国（oschina2013）
- CSDN
- 掘金开发者社区
- HelloGitHub

AI 创业生态类：
- 36氪（wow36kr）
- 创业邦（ichuangyebang）
- 硅星人
- AI产品榜

活动/黑客松专项类：
- Hackathon China（如有）
- 各大云厂商服务号
```

**搜一搜关键词（微信内搜索）：**
```
AI黑客松 2026
AI创业大赛 报名
人工智能比赛 2026
Agent挑战赛
```

---

### 知乎 — 赛事经验贴

```
# 搜索策略
知乎话题关注：#人工智能竞赛# #黑客松#
搜索：AI 黑客松 参赛经验 2026
搜索：AI创业比赛 获奖 复盘
```

---

### 小红书 — 学生人群最活跃

```
# 关键词搜索
"AI黑客松"  "AI比赛报名"  "AI创业大赛"
"AI竞赛"    "人工智能比赛"  "开发者大赛"
```

---

## 五、开源参考项目

### 🔧 爬虫/数据采集工具

#### 1. Firecrawl — AI 时代最推荐的爬虫工具

- **GitHub：** https://github.com/mendableai/firecrawl
- **Stars：** 30k+
- **特点：** 专为 LLM 数据准备设计，输出 Markdown，可直接喂给 AI 处理
- **适用场景：** 爬取活动详情页，让 AI 提取结构化字段

```python
from firecrawl import FirecrawlApp

app = FirecrawlApp(api_key="fc-xxx")

# 爬取活动列表页
result = app.scrape_url(
    "https://devpost.com/hackathons?themes[]=ai-ml",
    params={"formats": ["markdown", "extract"],
            "extract": {"schema": {
                "events": [{
                    "title": "string",
                    "deadline": "string", 
                    "prize": "string",
                    "url": "string"
                }]
            }}}
)
```

---

#### 2. Crawlee — 现代爬虫框架

- **GitHub：** https://github.com/apify/crawlee
- **Stars：** 16k+
- **语言：** Node.js / Python
- **特点：** Apify 出品，反爬处理好，支持 Playwright

```javascript
import { PlaywrightCrawler } from 'crawlee';

const crawler = new PlaywrightCrawler({
    async requestHandler({ page, request }) {
        // 处理 Devpost 活动列表
        const events = await page.evaluate(() => {
            return Array.from(document.querySelectorAll('.challenge-listing')).map(el => ({
                title: el.querySelector('h2')?.textContent?.trim(),
                deadline: el.querySelector('.deadline')?.textContent?.trim(),
                url: el.querySelector('a')?.href
            }));
        });
        console.log(events);
    },
});

await crawler.run(['https://devpost.com/hackathons?themes[]=ai-ml&status[]=upcoming']);
```

---

#### 3. Scrapy — Python 爬虫经典框架

- **GitHub：** https://github.com/scrapy/scrapy
- **Stars：** 53k+
- **适用：** 批量结构化数据爬取

```python
import scrapy

class DevpostSpider(scrapy.Spider):
    name = 'devpost'
    start_urls = [
        'https://devpost.com/hackathons.json?themes[]=ai-ml&status[]=upcoming'
    ]

    def parse(self, response):
        data = response.json()
        for hackathon in data.get('hackathons', []):
            yield {
                'title': hackathon['title'],
                'deadline': hackathon['submission_period_dates'],
                'prize': hackathon['prize_amount'],
                'url': hackathon['url'],
                'organizer': hackathon['organization_name'],
                'tags': hackathon['themes']
            }
```

---

#### 4. Playwright — 处理 JS 渲染页面

- **GitHub：** https://github.com/microsoft/playwright
- **Stars：** 70k+
- **适用：** 需要登录或 JS 渲染的页面（如 Lablab.ai）

```python
from playwright.async_api import async_playwright

async def scrape_lablab():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        await page.goto("https://lablab.ai/event")
        
        # 等待活动卡片加载
        await page.wait_for_selector('[data-testid="event-card"]')
        
        events = await page.evaluate('''() => {
            return Array.from(document.querySelectorAll('.event-card')).map(card => ({
                title: card.querySelector('h3')?.textContent,
                date: card.querySelector('.date')?.textContent,
                url: card.querySelector('a')?.href
            }))
        }''')
        
        await browser.close()
        return events
```

---

#### 5. Apify Actors — 云端爬虫市场

- **网址：** https://apify.com/store
- **特点：** 别人写好的爬虫，直接调用，按次付费

**可直接用的 Actor：**
```
apify/eventbrite-scraper     # Eventbrite 活动
apify/web-scraper            # 通用爬虫
apify/cheerio-scraper        # 快速HTML解析
```

---

#### 6. n8n — 低代码自动化工作流

- **GitHub：** https://github.com/n8n-io/n8n
- **Stars：** 50k+
- **推荐理由：** 不会写代码也能搭建数据采集流水线

**示例工作流：**
```
定时触发 → HTTP 请求（Devpost API）→ AI 提取字段（Claude/GPT）
→ 去重过滤 → 写入 Supabase → 发送飞书/微信通知
```

---

#### 7. Dify Workflow — AI 增强的信息处理

结合 Dify 可以做一个半自动化的信息处理流：

```
输入: 活动URL / 截图 / 文本
↓
Dify Workflow:
  1. 爬取页面内容（HTTP 节点）
  2. AI 提取结构化字段（LLM 节点）
  3. 评分和点评生成（LLM 节点）
  4. 写入数据库（Supabase 节点）
↓
输出: 结构化活动数据 + 越哥点评草稿
```

---

## 六、AI 辅助提取字段

爬到原始内容后，可以用 AI 自动提取结构化字段：

### Prompt 模板

```
你是一个 AI 活动信息提取专家。请从以下活动页面内容中提取结构化信息，
以 JSON 格式输出。

活动页面内容：
{content}

请提取以下字段（无法确定的字段填 null）：
{
  "title": "活动名称",
  "organizer": "主办方",
  "start_date": "YYYY-MM-DD",
  "end_date": "YYYY-MM-DD",
  "registration_deadline": "YYYY-MM-DD",
  "location": "地点（线上则填「线上」）",
  "is_online": true/false,
  "region": "domestic（国内）/ overseas（海外）/ global（全球）",
  "prize": "奖金描述",
  "resources": "资源支持",
  "audience": ["student", "indie_dev", "startup", "enterprise"],
  "difficulty": "beginner / intermediate / advanced",
  "tags": ["标签1", "标签2"],
  "description": "100字以内的活动简介",
  "registration_url": "报名链接"
}
```

### 批量处理脚本思路

```python
import anthropic
import json

client = anthropic.Anthropic()

def extract_event_info(raw_content: str) -> dict:
    message = client.messages.create(
        model="claude-opus-4-5",
        max_tokens=1024,
        messages=[{
            "role": "user",
            "content": f"""从以下内容提取 AI 活动结构化信息，JSON 格式输出：

{raw_content}

输出字段：title, organizer, start_date, registration_deadline, 
location, is_online, prize, audience（数组）, difficulty, 
tags（数组）, description（100字以内）, registration_url"""
        }]
    )
    
    return json.loads(message.content[0].text)
```

---

## 七、推荐数据采集方案（按阶段）

### 阶段一：MVP（0~3个月）——人工 + AI 辅助

**日常工作流（每天 30 分钟）：**

```
早上检查（10分钟）：
└── 看 Devpost 新活动（过滤 AI 主题）
└── 看 Lablab.ai 新赛事  
└── 看微信公众号（机器之心/量子位）

下午处理（20分钟）：
└── 发现的活动 → 复制URL → Firecrawl 提取 → AI 生成简介
└── 人工添加「越哥点评」
└── 填入 Supabase / 数据文件
```

**工具组合：**
- Firecrawl（爬取）+ Claude（提取字段+点评草稿）+ Supabase（存储）

---

### 阶段二：半自动化（3~6个月）

**搭建 n8n 自动采集流水线：**

```
┌──────────────────────────────────────────────────┐
│               n8n 自动采集流水线                    │
├──────────────────────────────────────────────────┤
│  定时任务（每天 9:00）                              │
│       ↓                                           │
│  并行请求多个数据源                                 │
│  ├── Devpost API                                  │
│  ├── MLH 页面爬取                                 │
│  ├── 天池大赛 API                                 │
│  └── Lablab.ai 爬取                              │
│       ↓                                           │
│  AI 提取字段（Claude API）                         │
│       ↓                                           │
│  去重检查（Supabase 查询）                          │
│       ↓                                           │
│  写入「待审核」队列                                 │
│       ↓                                           │
│  飞书/微信通知运营人员审核                           │
└──────────────────────────────────────────────────┘
```

---

### 阶段三：全自动（6个月后）

- 完整爬虫系统（Scrapy + Playwright）
- AI 自动评分和点评
- 人工只负责最终发布审核
- 接入 RSS 聚合多平台

---

## 八、RSS 订阅源

部分平台提供 RSS，可以用 RSSHub 或直接订阅：

```yaml
# 可直接订阅的 RSS
- https://devpost.com/hackathons.rss?themes[]=ai-ml
- https://hnrss.org/newest?q=hackathon+AI  # Hacker News AI黑客松
- https://www.reddit.com/r/MachineLearning/search.rss?q=competition

# RSSHub（自建或公共实例）
- https://rsshub.app/kaggle/discussions/competitions

# 微信公众号转 RSS（需工具）
- WeRSS: https://werss.app
- RSSHub 微信插件
```

---

## 九、数据质量控制

爬到数据后，需要过滤低质量内容：

### 质量评分标准（自动打分参考）

```python
def score_event(event: dict) -> int:
    score = 0
    
    # 有明确截止时间 +1
    if event.get('registration_deadline'):
        score += 1
    
    # 主办方知名度 +1
    known_orgs = ['OpenAI', 'Google', 'Meta', 'Anthropic', 'HuggingFace', 
                  '阿里云', '百度', '华为', '腾讯']
    if any(org in event.get('organizer', '') for org in known_orgs):
        score += 1
    
    # 有奖金信息 +1
    if event.get('prize'):
        score += 1
    
    # 是 AI 相关（检查标签和描述）+1
    ai_keywords = ['AI', 'LLM', 'Agent', 'GPT', '人工智能', 'ML']
    text = (event.get('title', '') + event.get('description', '')).lower()
    if any(kw.lower() in text for kw in ai_keywords):
        score += 1
    
    # 截止时间未过 +1
    from datetime import datetime
    deadline = event.get('registration_deadline')
    if deadline and datetime.strptime(deadline, '%Y-%m-%d') > datetime.now():
        score += 1
    
    return score  # 0-5分，建议只收录 3分以上
```

---

## 十、快速启动清单

新手运营者第一周行动清单：

- [ ] 注册并关注 Devpost（书签列表页，每天刷）
- [ ] 关注 MLH 官方 Twitter @MLHacks
- [ ] 注册 Lablab.ai，打开活动通知
- [ ] 微信关注「机器之心」「量子位」「量子位」「AI产品榜」
- [ ] 注册天池大赛账号，开启邮件通知
- [ ] 在微信搜一搜设置关键词「AI黑客松」提醒
- [ ] 注册 Firecrawl 账号（免费额度够用）
- [ ] 申请 Claude API（用于 AI 字段提取）
- [ ] 创建 Supabase 项目，执行 schema.sql
- [ ] 建立飞书多维表格作为审核缓冲区

---

*最后更新：2026年6月 | 由 AIBuilderRadar 编辑部整理*
