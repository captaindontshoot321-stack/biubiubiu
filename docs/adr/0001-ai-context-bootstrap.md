# ADR-0001: AI 上下文引导策略

- **状态**: accepted
- **日期**: 2026-04-13
- **决策者**: 项目负责人

## 背景

本项目使用多个 AI 工具（Claude/GPT/Copilot）交叉开发。每次开始新对话时，AI 需要快速理解项目全貌、当前进度和设计约束，避免重复询问或做出违反既定规则的修改。

## 决策

采用 harness 架构管理 AI 上下文引导：

1. **入口文件** `AI-GUIDE.md` 作为 AI 首次进入的索引。
2. **harness.json** 作为任务编排与状态文件，定义 bootstrap 阅读顺序、skill 注册和任务路由。
3. **docs/memory/project-memory.md** 作为长期事实存储，记录已确认的设计决策和进度。
4. **docs/adr/** 记录重要的架构决策。
5. **module-yaml/** 下的 13 个 YAML 文件作为各系统的设计规则源。
6. **.github/skills/** 存放领域 skill 文档（按需创建）。

### 事实源优先级

1. `src/` 下的运行时代码（一旦代码存在，以代码为准）
2. `module-yaml/*.yaml`（系统设计规则）
3. `docs/*.xlsx`（数值数据表）
4. `docs/adr/*.md`（架构决策）
5. `docs/memory/*.md`（长期记忆）
6. `AI-GUIDE.md`（索引入口）
7. `docs/game-design-document.md`（设计案总文档，作为历史参考）

### Bootstrap 阅读顺序

1. `AI-GUIDE.md`
2. `harness.json`
3. `docs/memory/project-memory.md`
4. `docs/adr/README.md`
5. `module-yaml/stat-distribution.yaml`（数值分布核心原则）

## 后果

- AI 每次新对话有明确的入口和阅读路径，减少上下文丢失
- 长期事实与临时任务状态分离（memory vs harness.currentTask）
- 设计规则集中在 YAML 中管理，代码实现与设计案可对照验证
- 需要在每次重大变更后维护 memory 和相关文档的同步
