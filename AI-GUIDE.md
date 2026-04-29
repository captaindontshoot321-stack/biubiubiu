# 7T_King - AI 开发指导索引

> 本文件供 AI（Claude/GPT/Copilot 等）在读取项目时快速定位所需资料。
> 每次开始新对话时，请先阅读本文件，再按需读取对应模块文件。

---

## 快速入门（AI 必读）

1. 读完本文件后，**立即读 `harness.json`** — 它定义了任务编排规则和当前任务状态。
2. 读 `docs/memory/project-memory.md` — 了解项目核心事实和已确认的设计决策。
3. 读 `docs/adr/README.md` — 了解重要的架构决策记录。
4. 按需读取 `module-yaml/` 下的系统 YAML。

### 事实源优先级（从高到低）

1. `src/` 运行时代码（一旦存在，以代码为准）
2. `module-yaml/*.yaml`（系统设计规则）
3. `docs/*.xlsx`（数值数据表）
4. `docs/adr/*.md`（架构决策）
5. `docs/memory/*.md`（长期记忆）
6. `AI-GUIDE.md`（本文件）
7. `docs/game-design-document.md`（设计案总文档，历史参考）

---

## 项目概述

- **项目名称**: 7T_King
- **类型**: 吸血鬼like（Survivor-Like）3D手游，当前做 2D MVP 原型
- **技术栈**: Phaser.js 3 + TypeScript
- **设计案总文档**: `docs/game-design-document.md`
- **开发计划**: `docs/dev-plan.md`

---

## 文件结构总览

```
7T_King/
├── AI-GUIDE.md                  ← 你正在读的文件（AI 索引入口）
├── harness.json                 ← 任务编排与状态文件（必读）
├── dev.bat                      ← 项目启动器（双击启动开发服务器）
├── 导表.bat                     ← 导表工具（双击执行 data_excel → src/data/tables）
├── data_excel/                  ← 策划配置表目录（正式 xlsx，参与导表）
├── scripts/
│   ├── gen-item-xlsx.ts         ← 通用道具表生成脚本
│   ├── gen-foundation-xlsx.ts   ← Attribute/Drop/Unit/Shop/Task 基础表生成脚本
│   └── export-tables.ts         ← 导表脚本（tsx，读 xlsx 输出 .ts）
├── docs/
│   ├── game-design-document.md  ← 完整设计案总文档
│   ├── dev-plan.md              ← MVP 开发计划（4阶段）
│   ├── memory/
│   │   ├── README.md            ← memory 目录说明
│   │   └── project-memory.md    ← 项目核心事实汇总（必读）
│   ├── adr/
│   │   ├── README.md            ← ADR 目录说明
│   │   └── 0001-ai-context-bootstrap.md ← AI 上下文引导策略
│   ├── weapons-data.xlsx        ← 武器数据表（升星/洗炼/词缀）
│   ├── heroes-data.xlsx         ← 英雄数据表（属性/技能/觉醒分支）
│   ├── mercenaries-data.xlsx    ← 佣兵数据表（18个佣兵完整设计）
│   ├── gems-data.xlsx           ← 宝石数据表（品种/品质/异种/套装词缀）
│   ├── equipment-data.xlsx      ← 装备数据表（部位/属性/品质）
│   ├── skills-data.xlsx         ← 局内技能数据表（3选1技能池）
│   ├── dungeons-data.xlsx       ← 副本数据表（章节/难度/怪物）
│   └── bonds-data.xlsx          ← 羁绊数据表（英雄羁绊条件/效果）
├── module-yaml/
│   ├── combat-system.yaml       ← 战斗核心系统设定
│   ├── weapon-system.yaml       ← 武器系统设定
│   ├── equipment-system.yaml    ← 装备系统设定
│   ├── gem-system.yaml          ← 宝石系统设定
│   ├── hero-system.yaml         ← 英雄系统设定
│   ├── mercenary-system.yaml    ← 佣兵系统设定
│   ├── awakening-system.yaml    ← 觉醒系统设定
│   ├── bond-system.yaml         ← 羁绊系统设定
│   ├── shrine-system.yaml       ← 神像与神侍系统设定
│   ├── gacha-system.yaml        ← 抽卡系统设定
│   ├── dungeon-system.yaml      ← 副本系统设定
│   ├── camp-ui.yaml             ← 营地UI布局设定
│   ├── attribute-system.yaml    ← 全属性注册表设定
│   ├── item-system.yaml         ← 通用道具表设定
│   ├── drop-system.yaml         ← 通用掉落随机表设定
│   ├── unit-system.yaml         ← 角色资源管控表设定
│   ├── shop-system.yaml         ← 通用商店表设定
│   ├── task-system.yaml         ← 任务和成就表设定
│   └── stat-distribution.yaml   ← 数值投放分布规则
├── .github/
│   └── skills/
│       └── 7tk-config-table/    ← 表格规范 skill（XLSX 设计/导出约定）
│           └── SKILL.md
├── src/
│   ├── core/                    ← 核心框架（游戏入口/全局管理/事件总线）
│   ├── scenes/
│   │   ├── camp/                ← 营地场景
│   │   ├── battle/              ← 战斗场景
│   │   └── ui-screens/          ← 各功能UI界面场景
│   ├── systems/
│   │   ├── combat/              ← 战斗系统（伤害计算/异常状态/怒气）
│   │   ├── weapon/              ← 武器系统（升星/洗炼/词缀）
│   │   ├── equipment/           ← 装备系统（穿戴/属性计算）
│   │   ├── gem/                 ← 宝石系统（镶嵌/合成/异种/套装）
│   │   ├── hero/                ← 英雄系统（属性/升级/切换）
│   │   ├── mercenary/           ← 佣兵系统（驻扎/帐篷/登场/连锁）
│   │   ├── awakening/           ← 觉醒系统（局内觉醒/场外觉醒/神侍）
│   │   ├── bond/                ← 羁绊系统（条件检测/效果应用）
│   │   ├── shrine/              ← 神像系统（信仰值/等级/觉醒入口）
│   │   ├── talent/              ← 天赋系统
│   │   ├── gacha/               ← 抽卡系统
│   │   └── dungeon/             ← 副本系统（进度/刷怪/BOSS）
│   ├── entities/
│   │   ├── hero/                ← 英雄实体（移动/动画/状态）
│   │   ├── enemy/               ← 敌人实体（AI/类型/BOSS）
│   │   ├── mercenary/           ← 佣兵实体（登场/AI/离场）
│   │   └── projectile/          ← 弹道实体
│   ├── ui/
│   │   ├── components/          ← 通用UI组件（按钮/进度条/弹窗）
│   │   ├── panels/              ← 功能面板（装备面板/宝石面板等）
│   │   └── hud/                 ← 战斗HUD（血条/技能/进度条）
│   ├── data/
│   │   ├── configs/             ← 配置文件（常量/枚举/全局配置）
│   │   └── tables/              ← 数据表加载（从XLSX或JSON读取）
│   ├── types/                   ← TypeScript 类型定义
│   └── utils/                   ← 工具函数
├── assets/
│   └── images/                  ← 图片资源（按类型分子目录）
└── public/                      ← 静态资源/HTML入口
```

---

## Harness 架构

本项目使用 `harness.json` 管理 AI 任务编排：

- **harness.json** — 任务编排引擎，定义 skill 注册表、关键词路由、工作流阶段
- **docs/memory/** — 长期知识存储（项目核心事实、已确认决策）
- **docs/adr/** — 架构决策记录（重要技术方案和设计规则）
- **.github/skills/** — 领域 skill 文档（按需创建，当前已有 `7tk-skill-production`、`7tk-ui-design`、`7tk-config-table`、`7tk-stat`）

### Skill 注册总览（13 个）

| Skill | 领域 | 阶段 | SKILL.md |
|-------|------|------|----------|
| 7tk-project | 项目上下文引导 | bootstrap | 内嵌于 harness.json |
| 7tk-combat | 战斗 + 副本 | domain | 待创建 |
| 7tk-hero | 英雄 + 觉醒 + 神像 | domain | 待创建 |
| 7tk-weapon | 武器升星/洗炼 | domain | 待创建 |
| 7tk-equipment | 装备 + 宝石 | domain | 待创建 |
| 7tk-mercenary | 佣兵 + 帐篷 | domain | 待创建 |
| 7tk-bond | 羁绊 | domain | 待创建 |
| 7tk-gacha | 抽卡 | domain | 待创建 |
| 7tk-skill-production | 局内技能设计与制作 | domain | `.github/skills/7tk-skill-production/SKILL.md` |
| 7tk-ui-design | UI 交互决策 | domain | `.github/skills/7tk-ui-design/SKILL.md` |
| 7tk-camp-ui | 营地UI | domain | 待创建 |
| 7tk-stat | 数值投放/平衡 | domain | `.github/skills/7tk-stat/SKILL.md` |
| 7tk-config-table | XLSX 表格规范 | domain | `.github/skills/7tk-config-table/SKILL.md` |

---

## 按任务类型的阅读指引

### 要实现某个系统时

1. **先读 `harness.json`** — 确认当前任务状态和 skill 路由
2. 读 `module-yaml/{系统名}.yaml` — 了解系统规则和数据结构
3. 读对应的 `docs/{系统名}-data.xlsx` — 了解具体数值和实例
4. 如需了解该系统与其他系统的关联，读 `module-yaml/stat-distribution.yaml`
5. 如需完整上下文，读 `docs/game-design-document.md` 中对应章节

### 各系统对应文件速查

| 要做的事 | 读YAML | 读数据表 | 代码位置 |
|---------|--------|---------|---------|
| 战斗核心循环 | combat-system.yaml | skills-data.xlsx | src/systems/combat/ + src/scenes/battle/ |
| 武器升星/洗炼 | weapon-system.yaml | weapons-data.xlsx | src/systems/weapon/ |
| 装备穿戴/属性 | equipment-system.yaml | equipment-data.xlsx | src/systems/equipment/ |
| 宝石镶嵌/套装 | gem-system.yaml | gems-data.xlsx | src/systems/gem/ |
| 英雄属性/切换 | hero-system.yaml | heroes-data.xlsx | src/systems/hero/ + src/entities/hero/ |
| 佣兵驻扎/登场 | mercenary-system.yaml | mercenaries-data.xlsx | src/systems/mercenary/ + src/entities/mercenary/ |
| 觉醒/神侍 | awakening-system.yaml | heroes-data.xlsx | src/systems/awakening/ |
| 羁绊 | bond-system.yaml | bonds-data.xlsx | src/systems/bond/ |
| 神像/信仰 | shrine-system.yaml | — | src/systems/shrine/ |
| 抽卡 | gacha-system.yaml | — | src/systems/gacha/ |
| 副本/关卡 | dungeon-system.yaml | dungeons-data.xlsx | src/systems/dungeon/ |
| 营地UI | camp-ui.yaml | — | src/scenes/camp/ |
| 属性注册 | attribute-system.yaml | data_excel/Attribute.xlsx | src/data/attribute-registry.ts |
| 通用道具 | item-system.yaml | data_excel/Item.xlsx | src/systems/item/ |
| 掉落奖励 | drop-system.yaml | data_excel/Drop.xlsx | src/systems/reward/ |
| 单位资源 | unit-system.yaml | data_excel/Unit.xlsx | src/data/unit-registry.ts |
| 商店 | shop-system.yaml | data_excel/Shop.xlsx | src/systems/shop/ + src/ui/panels/ShopPanel.ts |
| 任务/成就 | task-system.yaml | data_excel/Task.xlsx | src/systems/task/ + src/ui/panels/TaskPanel.ts |
| 数值平衡 | stat-distribution.yaml | 所有数据表 | — |

### 要修改数值/配置时

- 先读 `.github/skills/7tk-stat/SKILL.md` — 做归属、曲线、边界、回归四类数值检查
- 再读 `.github/skills/7tk-config-table/SKILL.md` — 确认表格规范和字段落地
- 再修改 `module-yaml/` 下的 YAML 文件和 `docs/` 下的 XLSX 数据表
- YAML 记录规则和逻辑，XLSX 记录具体实例和数值

### 要做局内技能设计 / 普攻升级 / 主动被动怒气制作时

1. **先读 `.github/skills/7tk-skill-production/SKILL.md`** — 确认技能设计约束、制作链路和验收标准
2. 如涉及字段或导表改动，补读 `.github/skills/7tk-config-table/SKILL.md`
3. 如涉及 HUD 或技能选择信息表达，补读 `.github/skills/7tk-ui-design/SKILL.md`
4. 再读 `src/data/tables/skill-data.ts`、`src/scenes/BattleScene.ts`、`src/systems/weapon/WeaponSystem.ts`、`src/systems/combat/SkillManager.ts`
5. 最后再开始改技能表、提示文本和运行时逻辑，避免只做单侧修改

### 要创建或修改数据表时

1. **先读 `.github/skills/7tk-config-table/SKILL.md`** — 了解表格规范
2. 读 `module-yaml/stat-distribution.yaml` — 确认属性归属
3. 读对应的 `module-yaml/{系统名}.yaml` — 确认系统规则
4. 在 `data_excel/` 下创建正式 XLSX 配表
5. 在 `scripts/export-tables.ts` 的 `TABLE_REGISTRY` 中注册
6. 运行 `导表.bat` 验证导出

### 要做 UI / HUD / 面板 / 弹窗 / 交互流时

1. **先读 `.github/skills/7tk-ui-design/SKILL.md`** — 先做信息架构、路径、风险和反馈决策
2. 如涉及营地主界面，补读 `module-yaml/camp-ui.yaml`
3. 如涉及战斗 HUD，补读 `docs/adr/0002-skillbar-hud-interaction.md`
4. 再读对应的运行时代码：`src/ui/`、`src/scenes/` 下相关文件
5. 最后再开始具体界面实现，避免直接跳进摆控件

### 要开发新系统时（重要！）

1. **先设计策划配置表** — 字段有疑问先与用户确认
2. 配表落地到 `data_excel/` 并接入导表流程
3. 然后才开始编写系统代码

### 基础配置模块补充

- `Attribute.xlsx`：全属性注册表，只记录归属和展示语义，不承载成长数值
- `Item.xlsx`：货币、券、材料、消耗品统一主表
- `Drop.xlsx`：副本/评分/活动奖励统一掉落包与掉落组
- `Unit.xlsx`：英雄/佣兵/怪物展示资源注册表
- `Shop.xlsx`：商店页签与商品池
- `Task.xlsx`：主线任务与成就任务

### 要了解全貌时

- 读 `docs/game-design-document.md`（完整设计案）
- 读 `docs/memory/project-memory.md`（核心事实汇总）
- 重点看最后的"数值投放分布原则"和"系统关联总览"章节

---

## 关键设计原则（AI请牢记）

1. **数值分布不重叠** — 6大模块各管各的属性维度，见 `stat-distribution.yaml`
2. **武器独立于装备** — 武器是独立系统，不在装备5栏之内
3. **佣兵装备绑槽位** — 装备绑在驻扎槽位上，不是绑在佣兵个体上
4. **佣兵异种宝石无效** — 佣兵装备上的异种宝石套装词缀不生效
5. **觉醒CD共享** — 英雄觉醒和佣兵觉醒共享1天CD
6. **神侍仅被动** — 神侍只提供觉醒被动，不提供普攻增强和怒气技增强
7. **套装词缀纯机制** — 套装效果不做数值加成，只做机制效果
8. **体力宽松** — 普通玩家每天30-40局无压力
