# 📡 AIBuilderRadar

> 面向 AI Builder、独立开发者、AI 创业者的全球 AI 活动与创业机会导航站

**一句话定位：** 不只是 AI 活动日历，而是 AI 创业机会导航站。

---

## 核心栏目

| 栏目 | 内容 |
|------|------|
| ⚡ AI 黑客松 | 国内外 AI Hackathon、Agent 比赛、开发者挑战赛 |
| 🚀 AI 创业比赛 | 创业大赛、Demo Day、创新奖项、加速器招募 |
| 📅 AI 活动日历 | 线下沙龙、开发者大会、路演、创投活动 |
| 💎 AI 机会库 | 奖金、导师、投资人、资源、报名截止时间 |
| 🏆 AI 项目案例 | 优秀获奖项目、值得学习的 AI 产品、赛题拆解 |

## 技术栈

- **框架：** Next.js 16 (App Router)
- **样式：** Tailwind CSS v4
- **数据库：** Supabase（PostgreSQL）
- **类型：** TypeScript
- **部署：** Vercel（推荐）

## 快速开始

```bash
# 安装依赖
npm install

# 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填入 Supabase 配置

# 本地开发
npm run dev

# 生产构建
npm run build
```

## 目录结构

```
src/
├── app/
│   ├── page.tsx              # 首页
│   ├── hackathon/            # AI 黑客松栏目
│   ├── startup/              # AI 创业比赛栏目
│   ├── calendar/             # AI 活动日历栏目
│   ├── opportunity/          # AI 机会库栏目
│   ├── cases/                # AI 项目案例栏目
│   ├── events/[slug]/        # 活动详情页
│   ├── subscribe/            # 订阅页面
│   └── submit/               # 活动提交页
├── components/
│   ├── Navbar.tsx            # 导航栏
│   ├── Footer.tsx            # 页脚
│   ├── EventCard.tsx         # 活动卡片
│   ├── EventListPage.tsx     # 栏目列表页模板
│   └── SubscribeBanner.tsx   # 订阅横幅
├── lib/
│   ├── data.ts               # 种子数据 & 查询函数
│   ├── supabase.ts           # Supabase 客户端
│   └── utils.ts              # 工具函数
└── types/
    └── index.ts              # 类型定义
supabase/
└── schema.sql                # 数据库结构（在 Supabase 中执行）
```

## 活动数据结构

每个活动包含以下结构化字段：

- 活动名称、主办方、类型
- 时间（开始/结束/报名截止）
- 地点、是否线上、地区（国内/海外/全球）
- 适合人群（学生/独立开发者/创业者/企业）
- 参赛门槛（新手/有经验/高门槛）
- 奖金/资源描述
- 推荐指数（1-5星）
- **越哥点评**（编辑主观评价）

## 数据录入

### 方式1：直接修改种子数据（MVP阶段）

编辑 `src/lib/data.ts` 中的 `SEED_EVENTS` 数组添加活动。

### 方式2：Supabase 数据库（规模化后）

1. 在 [Supabase](https://app.supabase.com) 创建项目
2. 执行 `supabase/schema.sql` 建立数据库结构
3. 在 `.env.local` 配置连接信息
4. 修改 `src/lib/data.ts` 中的查询函数改为 Supabase 查询

## 商业化路径

1. **内容流量**：AI 活动周报 → 公众号/视频号/小红书
2. **社群转化**：AI Builder 机会群（399/999）
3. **培训变现**：AI 产品训练营、黑客松陪跑、BP 辅导
4. **B 端合作**：活动推广、报名导流、联合训练营
5. **数据资产**：AI 创业生态数据库

---

由 [越哥](https://aibuilderradar.com) 出品 · 为 AI Builder 而建
