# AI Industry Wiki System

基于 Flue 框架构建的多 Agent 蜂群系统，用于 AI 产业研究。

## 系统架构

```
Orchestrator Agent (主编排器)
├── Wiki Agent (知识库抓取)
└── SEC Agent (财务文件分析)
    └── Curator Agent (整理同步)
```

## 快速开始

### 1. 安装依赖

```bash
cd ai-wiki
pnpm install
```

### 2. 配置环境

创建 `.env` 文件：
```bash
FIRECRAWL_API_KEY=your_api_key
ANTHROPIC_API_KEY=your_api_key
```

### 3. 启动开发服务器

```bash
pnpm dev
```

### 4. 触发研究任务

```bash
curl -X POST http://localhost:3000/agents/orchestrator \
  -H "Content-Type: application/json" \
  -d '{"topic": "AI chip supply chain", "companies": ["NVIDIA", "AMD", "Intel"]}'
```

## 目录结构

```
ai-wiki/
├── .flue/
│   ├── agents/           # Agent 定义
│   │   ├── orchestrator.ts
│   │   ├── wiki-agent.ts
│   │   ├── sec-agent.ts
│   │   └── curator-agent.ts
│   ├── roles/            # 角色定义
│   │   ├── researcher.md
│   │   ├── analyst.md
│   │   └── curator.md
│   └── skills/           # Skill 定义
│       ├── research-coordinator.md
│       ├── cross-validate.md
│       ├── obsidian-sync.md
│       ├── web-researcher.md
│       └── sec-researcher.md
└── obsidian-vault/       # Obsidian 同步目标
    ├── AI-Companies/
    ├── AI-Products/
    ├── AI-Research/
    ├── AI-Sec-Filings/
    └── AI-Fund/
```

## Obsidian 同步

研究结果自动同步到 `obsidian-vault/` 目录。使用 Obsidian 打开该目录即可。

### Dataview 查询示例

```dataview
TABLE company, last-updated, tags
FROM "AI-Companies"
WHERE contains(tags, "AI")
SORT last-updated DESC
```