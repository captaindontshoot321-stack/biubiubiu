# 7T_King 项目记忆

> 最后更新：2026-04-16

---

## 项目基本信息

- **项目名称**: 7T_King
- **类型**: 吸血鬼like（Survivor-Like）3D手游，当前阶段做 2D MVP 原型
- **技术栈**: Phaser.js 3 + TypeScript
- **文档语言**: 中文；YAML 的 key 用英文、value 用中文
- **数据表格式**: XLSX（使用 exceljs 库）

---

## 核心设计决策

### 数值分布不重叠原则（六维分离）

6 大养成模块各管各的属性维度，绝不重叠：

| 模块 | 管理的属性维度 |
|------|--------------|
| 武器升星 | 攻击范围、攻速、怒气获取、移速、普攻目标数（操作手感） |
| 武器洗炼 | 攻击力固定值、暴击率、暴击伤害、技能伤害%、异常触发率（输出数值） |
| 装备副属性 | 攻击力%、防御力%、生命值%、伤害减免%、CD缩减%（百分比六维） |
| 宝石加成 | 固定值攻防生命、移速、经验、拾取、生命恢复、异常触发率（固定值+功能性） |
| 套装词缀 | 纯机制效果（免死/轨迹/怒气刷新/分裂/反伤/冲击波），不做数值 |
| 英雄羁绊 | 小幅综合多维度加成（收集奖励） |

### 关键架构约束

1. **武器独立于装备** — 武器是独立系统，不在装备5栏之内
2. **佣兵装备绑槽位** — 装备绑在驻扎槽位上，不是绑在佣兵个体上
3. **佣兵异种宝石无效** — 佣兵装备上的异种宝石套装词缀不生效
4. **觉醒CD共享** — 英雄觉醒和佣兵觉醒共享1天CD
5. **神侍仅被动** — 神侍只提供觉醒被动，不提供普攻增强和怒气技增强
6. **套装词缀纯机制** — 套装效果不做数值加成，只做机制效果
7. **营地UI底部无活动横幅**

---

## 系统设计完成度

### 已完成设计案的系统

| 系统 | YAML | 数据表 | 状态 |
|------|------|--------|------|
| 战斗核心 | combat-system.yaml | skills-data.xlsx | 设计完成 |
| 武器 | weapon-system.yaml | weapons-data.xlsx | 设计完成 |
| 装备 | equipment-system.yaml | equipment-data.xlsx | 设计完成 |
| 宝石 | gem-system.yaml | gems-data.xlsx | 设计完成 |
| 英雄 | hero-system.yaml | heroes-data.xlsx | 设计完成 |
| 佣兵 | mercenary-system.yaml | mercenaries-data.xlsx | 设计完成 |
| 觉醒 | awakening-system.yaml | heroes-data.xlsx | 设计完成 |
| 羁绊 | bond-system.yaml | bonds-data.xlsx | 设计完成 |
| 神像/神侍 | shrine-system.yaml | — | 设计完成 |
| 抽卡 | gacha-system.yaml | — | 设计完成 |
| 副本 | dungeon-system.yaml | dungeons-data.xlsx | 设计完成 |
| 营地UI | camp-ui.yaml | — | 设计完成 |
| 属性注册 | attribute-system.yaml | data_excel/Attribute.xlsx | 已接入运行时 |
| 通用道具 | item-system.yaml | data_excel/Item.xlsx | 已接入运行时 |
| 掉落奖励 | drop-system.yaml | data_excel/Drop.xlsx | 已接入运行时 |
| 单位资源 | unit-system.yaml | data_excel/Unit.xlsx | 已接入运行时 |
| 商店 | shop-system.yaml | data_excel/Shop.xlsx | 已接入运行时 |
| 任务/成就 | task-system.yaml | data_excel/Task.xlsx | 已接入运行时 |
| 数值分布 | stat-distribution.yaml | — | 设计完成 |

### 开发进度

- **阶段**: Phase 1 已完成 → Phase 2 待启动
- **已完成**: 设计文档全套、harness 架构、开发计划、Phase 0 骨架、Phase 1 核心战斗循环
- **下一步**: Phase 2 — 养成深度（异常状态/佣兵/宝石/武器升星/抽卡/体力）
- **开发计划详见**: `docs/dev-plan.md`

### 技术栈实际版本

| 包 | 版本 |
|---|---|
| Node.js | v24.14.0 |
| Phaser | 4.0.0（named exports，非 default） |
| TypeScript | 6.0.2（strict mode） |
| Vite | 8.0.8 |

---

## 游戏核心循环

5-10分钟单局 → 虚拟摇杆移动 + 自动普攻 → 杀怪 → 经验球 → 升级3选1技能 → 怒气大招 → 副本进度 → BOSS → 胜利

---

## 英雄与佣兵概览

- **英雄**: 初版3个（暗影剑士/深渊法师/血族猎人），SR/SSR/UR 三档品质
- **佣兵**: 18个（R×3/SR×6/SSR×9），★7解锁额外攻击技，★10解锁觉醒
- **觉醒**: 英雄3分支（50%/35%/15%），佣兵2分支

---

## 技术备忘

- Phaser 4 使用 **named exports**（`import { Game, Scene, AUTO } from 'phaser'`），不支持 `import Phaser from 'phaser'`
- `package.json` 的 `type` 必须为 `"module"`（Vite ESM 要求）
- tsconfig: `target: ES2020`, `module: ESNext`, `moduleResolution: bundler`, `strict: true`
- Phaser 类型声明使用 `declare namespace Phaser` 模式，`Phaser.Types.Core.GameConfig` 等类型仍可用
- 设计分辨率 750x1334（竖屏手游），Scale.FIT + CENTER_BOTH 自适应
- Arcade Physics，gravity = 0（俯视角无重力）
- `src/vite-env.d.ts` 提供 `import.meta.env` 类型支持
- ESM 环境下需用 `fileURLToPath(import.meta.url)` 替代 `__dirname`

---

## 导表流程

- **策划配置表目录**：`data_excel/`（正式配表）
- **设计参考表目录**：`docs/*.xlsx`（历史设计稿，不参与导表）
- **导表脚本**：`scripts/export-tables.ts`（TypeScript，使用 exceljs 库）
- **导表命令**：双击 `导表.bat` 或 `npm run export`
- **导出产物**：`src/data/tables/*.ts`（自动生成，禁止手动编辑）
- **导表规范**：`.github/skills/7tk-config-table/SKILL.md`

### 核心规则

1. **开发新系统前必须先设计配表** — 配表字段有疑问先与用户确认
2. **配表完成后注册到导表流程** — 在 `TABLE_REGISTRY` 中登记
3. **运行时代码只读导出产物** — 不直接读 xlsx
4. **Skill.xlsx 是技能唯一正式可信数据来源** — 技能设计、数值、targetingMode、升级结构、触发条件必须落实到 Skill.xlsx 并导出到 `src/data/tables/skill-data.ts`，禁止在代码中写死技能设定覆盖配表

### 当前已落地的基础配置模块

1. `Attribute.xlsx` → `src/data/tables/attribute-data.ts` → `src/data/attribute-registry.ts`
2. `Item.xlsx` → `src/data/tables/item-data.ts` → `src/systems/item/ItemSystem.ts`
3. `Drop.xlsx` → `src/data/tables/drop-pack-data.ts` / `drop-group-data.ts` → `src/systems/reward/RewardDropSystem.ts`
4. `Unit.xlsx` → `src/data/tables/unit-data.ts` → `src/data/unit-registry.ts`
5. `Shop.xlsx` → `src/data/tables/shop-tab-data.ts` / `shop-goods-data.ts` → `src/systems/shop/ShopSystem.ts`
6. `Task.xlsx` → `src/data/tables/task-main-data.ts` / `task-achievement-data.ts` → `src/systems/task/TaskSystem.ts`
