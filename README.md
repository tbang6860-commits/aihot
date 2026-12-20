# PulseSphere — AI 热点聚合分析平台

> 多源实时热点聚合 · DeepSeek V4 智能分析 · 暗黑高级仪表盘 · AI 对话助手

---

## 快速开始

```bash
# 后端
cd server && npm install && npm start        # http://localhost:3000

# 前端
cd client && npm install && npm run dev      # http://localhost:5173
```

---

## 项目结构

```
aihot/
├── server/                        # Express 5 后端 (Node.js 20+)
│   ├── index.js                   # 入口：Express 实例 + 路由挂载
│   ├── config.js                  # 全局配置：API Key、目标 URL、来源权重
│   ├── db.js                      # JSON 文件持久化 (hotspots.json / snapshots.json)
│   ├── middleware.js              # 限流中间件
│   ├── scheduler.js               # node-cron 30min 定时抓取
│   ├── aggregator.js              # 多源去重 + 热度加权打分
│   ├── fetcher/                   # 数据抓取层
│   │   ├── index.js               # 调度器：串行/并行抓取所有源
│   │   ├── firecrawl.js           # Firecrawl REST API（微博/百度/知乎）
│   │   ├── twitter.js             # twitterapi.io（趋势 + 搜索，含互动量过滤）
│   │   └── direct.js              # 直接 HTTP 抓取（Google News RSS / Reddit / B站 / V2EX / HN / GitHub）
│   ├── ai/                        # DeepSeek V4 分析引擎
│   │   ├── client.js              # OpenAI-compatible SDK 封装
│   │   ├── analyzer.js            # 热点摘要 + 分类 + 情感分析批量接口
│   │   └── prompts.js             # LLM Prompt 模板
│   ├── agents/                    # AI Agent 架构
│   │   ├── skillBase.js           # Skill 抽象基类（schema + validate + run）
│   │   ├── masterAgent.js         # 主代理：Plan → Skill 匹配 → LLM 生成回复
│   │   └── skills/
│   │       ├── analyzeSkill.js    # 深度分析 / 跨源对比 / 趋势预判
│   │       ├── monitorSkill.js    # 新热点 / 飙升话题 / 异常波动
│   │       └── pushSkill.js       # 分类订阅 / 推送管理
│   └── routes/                    # REST API
│       ├── hotspots.js            # 热点列表 / 详情 / 趋势
│       ├── sources.js             # 数据源状态 / 手动刷新
│       ├── agent.js               # AI 助手对话 / 历史清除 / Skill 列表
│       └── analyze.js             # 手动触发 AI 分析
│
├── client/                        # React 19 + Vite 8 前端
│   └── src/
│       ├── App.jsx                # 页面路由 + 全局状态（filters / loading）
│       ├── main.jsx               # React 渲染入口
│       ├── index.css              # 全局样式 + Tailwind + 设计 Token
│       ├── pages/
│       │   ├── Dashboard.jsx      # Bento Grid 热点看板 + 分类筛选 + 空状态
│       │   ├── TopicDetail.jsx    # 热点详情 + AI 分析 + 趋势图表
│       │   ├── Trends.jsx         # 24h 趋势图表 + 热度分布
│       │   ├── Settings.jsx       # 数据源状态 + 系统配置
│       │   └── AgentChat.jsx      # AI 对话助手（脉冲星 Pulsar）
│       ├── components/
│       │   ├── HotCard.jsx        # 热点卡片（Bento 布局）
│       │   ├── FilterToolbar.jsx  # 多维度筛选排序栏（排序 + 热度 + 情感 + 状态 + 高级）
│       │   ├── HeatBadge.jsx      # 热度等级标签
│       │   ├── SourceTag.jsx      # 平台来源标签
│       │   ├── PulseRing.jsx      # 脉冲动画环
│       │   ├── TrendChart.jsx     # SVG 趋势折线图
│       │   └── Navbar.jsx         # 顶部导航 + 刷新按钮
│       └── hooks/
│           └── useNotifications.js # 桌面通知 Hook
│
├── server/data/                   # 运行时数据（JSON）
│   ├── hotspots.json              # 当前热点列表（~50 条）
│   ├── snapshots.json             # 历史快照（24h 趋势数据）
│   └── subscriptions.json         # 用户订阅配置
│
├── TECH_PLAN.md                   # 技术方案详情
├── REQUIREMENTS.md                # 需求文档
├── config.ini                     # 后端环境配置示例
└── README.md                      # 本文件

# ⚠️ 旧目录（已弃用，保留参考）
├── backend/                       # Python 早期版本
└── frontend/                      # 旧版 React 前端
```

---

## 设计系统 — PulseSphere Dark Premium

### 色彩 Token

| Token | Hex | 用途 |
|-------|-----|------|
| `--bg-root` | `#0f0f0f` | 页面根背景 |
| `--bg-card` | `#1a1a1a` | 卡片/表面背景 |
| `--border-card` | `#2a2a2a` | 卡片边框 |
| `--border-active` | `#4cc9f0` | 悬停/激活边框 |
| `--accent` | `#4cc9f0` | 全局高亮色（氰蓝） |
| `--text-primary` | `#ffffff` | 主文本 |
| `--text-secondary` | `#a0a0a0` | 次要文本 |
| `--text-muted` | `#8a8a8a` | 辅助文本（通过 WCAG AA） |

### 热度色阶（动态百分位）

| 等级 | 配色 | 计算方式 |
|------|------|----------|
| 高热 | `#4cc9f0 → #4361ee` | 当前数据集前 33% |
| 中热 | `#3a7bd5 → #3060c0` | 当前数据集中间 33% |
| 低热 | `#2a4a6c → #3a5478` | 当前数据集后 33% |

> 阈值不再写死（旧版 >70 / 30-70 / <30），而是根据每次请求时的实际数据分布动态计算，确保任何数据量下三个档位都有结果。

### 平台来源标签（10 个源）

| 平台 | 配色 | 抓取方式 |
|------|------|----------|
| 微博 | `#ff6498` | Firecrawl |
| 百度 | `#6d90ff` | Firecrawl |
| 知乎 | `#33eaff` | Firecrawl |
| Twitter/X | `#33f092` | twitterapi.io（含互动量 ≥100 过滤） |
| B 站 | `#fb7299` | 直接 HTTP |
| V2EX | `#a0a0a0` | 直接 HTTP |
| HN | `#ff8844` | 直接 HTTP |
| GitHub | `#c8d2dc` | 直接 HTTP |
| Google | `#ea4335` | Google News RSS |
| Reddit | `#ff4500` | Reddit r/popular JSON |

---

## API 端点

### 热点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/hotspots` | 热点列表（支持完整筛选） |
| GET | `/api/hotspots/trends` | 24h 趋势快照数据 |
| GET | `/api/hotspots/:id` | 热点详情 + 相关趋势 + 关联 ID |

**`/api/hotspots` 查询参数：**

| 参数 | 类型 | 说明 | 示例 |
|------|------|------|------|
| `sort` | string | 排序：`heat` / `newest` / `rising` / `cross_source` / `sentiment` | `?sort=rising` |
| `heatLevel` | string | 热度档位：`high` / `medium` / `low` | `?heatLevel=high` |
| `sentiment` | string | 情感：`positive` / `neutral` / `negative` | `?sentiment=positive` |
| `trend` | string | 动态：`new` / `rising` | `?trend=rising` |
| `source` | string | 来源筛选：`weibo` / `baidu` / ... / `reddit` | `?source=weibo` |
| `minSources` | number | 跨平台：至少 N 个来源报道 | `?minSources=2` |
| `onlyNew` | string | 只看新热点：`true` | `?onlyNew=true` |
| `category` | string | 分类：科技/娱乐/社会/财经/体育/国际/军事/健康/教育 | `?category=科技` |
| `limit` | number | 返回条数，默认 30 | `?limit=50` |
| `page` | number | 分页，默认 1 | `?page=1` |

### 数据源 & 刷新

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/sources` | 10 个数据源实时状态 |
| POST | `/api/sources/refresh` | 手动触发一轮完整抓取（限流 1次/分钟） |

### AI Agent

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/agent/chat` | 与脉冲星 Pulsar 对话 |
| POST | `/api/agent/clear` | 清除对话历史 |
| GET | `/api/agent/skills` | 获取可用 Skill 列表 |

### AI 分析

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/analyze` | 手动触发 AI 分析指定热点数组 |

---

## 数据流

```
定时触发 (node-cron 30min) / 手动刷新
    │
    ├─→ Firecrawl API ──→ 微博 / 百度 / 知乎
    ├─→ twitterapi.io ──→ Twitter 趋势 + 搜索（互动量过滤）
    └─→ Direct HTTP ─────→ Google News / Reddit / B站 / V2EX / HN / GitHub
            │
            ▼
    Fetcher Index（并行抓取 + 错误隔离）
            │
            ▼
    Aggregator（Jaccard 2-gram 去重 + 来源可信度加权热度打分）
            │
            ▼
    DeepSeek V4（摘要生成 / 分类 / 情感分析）
            │
            ▼
    db.replaceAllHotspots() ──→ JSON 文件持久化
            │
            ▼
    Express 5 API ──→ React 19 Frontend
```

---

## 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 前端框架 | React | 19.2.5 |
| 构建工具 | Vite | 8.0.10 |
| CSS 框架 | Tailwind CSS | 4.2.4 |
| 动画库 | framer-motion | 12.38.0 |
| 图标库 | lucide-react | 1.14.0 |
| 后端框架 | Express | 5.1.0 |
| 数据存储 | JSON 文件 | — |
| AI 引擎 | DeepSeek V4 | `deepseek-v4-flash`（OpenAI-compatible） |
| 定时任务 | node-cron | 3.0.3 |
| 抓取工具 | Firecrawl REST / axios | — |

---

## 核心功能

### 多维度筛选排序

前端 [FilterToolbar](client/src/components/FilterToolbar.jsx) 提供 5 种排序 + 5 组筛选：

- **排序**：最热 / 最新 / 飙升 / 跨平台 / 情感
- **热度**：高热 / 中热 / 低热（动态百分位）
- **情感**：正面 / 中性 / 负面
- **状态**：新热点（24h 内首次出现）/ 上升中（快照 delta > 0）
- **高级**：来源单选 / 跨平台话题（≥2 源）/ 只看新热点

### AI 助手 — 脉冲星 Pulsar

基于 `masterAgent.js` 的 Skill 架构：
- **analyzeSkill**：深度解读、跨源对比、趋势预判
- **monitorSkill**：新热点发现、飙升检测、异常波动
- **pushSkill**：分类订阅、推送管理

对话风格：热情温暖、口语化、不机械列数据。

---

## 环境变量

Node 后端的 TwitterAPI.io 已停服。如需启用 Blipbird，在 `aihot/server/.env` 设置 `TWITTER_PROVIDER=blipbird` 和独立的 `BLIPBIRD_API_KEY`，重启服务。启动和定时任务每轮读取一次趋势及最多五页搜索结果，按过滤前的结果计费。网页手动刷新不会触发 Blipbird 请求。移除选择变量可恢复原配置，其他来源不受影响。

复制 `server/.env.example` 为 `server/.env`，填入：

```bash
# DeepSeek / OpenAI-compatible
DEEPSEEK_API_KEY=your_key
DEEPSEEK_BASE_URL=https://api.deepseek.com

# Firecrawl（限免费额度，控制抓取频率）
FIRECRAWL_API_KEY=your_key

# Twitter（twitterapi.io）
TWITTER_API_KEY=your_key
TWITTER_BASE_URL=https://api.twitterapi.io
TWITTER_MIN_ENGAGEMENT=100   # 最小互动量（点赞+转发）过滤
```
