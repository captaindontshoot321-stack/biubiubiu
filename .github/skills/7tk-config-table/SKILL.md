---
name: 7tk-config-table
description: "Use when designing, reviewing, creating, or modifying XLSX data tables, defining field schemas, export conventions, or table-to-runtime data pipelines for 7T_King."
---

# 7T_King Config Table Skill

## Context Bootstrap

Before creating or modifying any data table, refresh these files in order:

1. `docs/memory/project-memory.md`
2. `docs/adr/0001-ai-context-bootstrap.md`
3. `module-yaml/stat-distribution.yaml` — 确认属性维度归属
4. The relevant `module-yaml/{system}.yaml` — 确认系统规则
5. `AI-GUIDE.md` — 确认文件位置映射

## Use When

- 你在创建新的 XLSX 数据表。
- 你在修改现有数据表的结构、字段或数值。
- 你在设计从 XLSX 到 TypeScript 运行时数据的导出链路。
- 你需要审查表结构是否符合项目规范。
- 你需要确认某个属性/字段应该放在哪张表里。

## Authority

- 数值分布以 `module-yaml/stat-distribution.yaml` 为最终权威。
- 系统规则以各模块 `module-yaml/*.yaml` 为权威。
- 如果 XLSX 数据与 YAML 规则冲突，以 YAML 为准并同步修正 XLSX。
- 一旦运行时代码存在且与 XLSX 字段名不一致，以代码为准并同步修正 XLSX。

## Current Tables

| 文件 | Sheet 数 | 内容 | 对应系统 YAML |
|------|---------|------|--------------|
| weapons-data.xlsx | 10 | 总览/6条升星路线/升星消耗/词缀池/分解 | weapon-system.yaml |
| heroes-data.xlsx | 6 | 总览/3英雄觉醒分支/专属技能/公共技能 | hero-system.yaml, awakening-system.yaml |
| mercenaries-data.xlsx | 3 | 18佣兵总览/升星表/觉醒示例 | mercenary-system.yaml |
| gems-data.xlsx | 4 | 品种/品质/套装词缀/孔概率 | gem-system.yaml |
| equipment-data.xlsx | 3 | 栏位/品质/副属性池 | equipment-system.yaml |
| skills-data.xlsx | 2 | 专属技能池/公共技能池 | combat-system.yaml |
| dungeons-data.xlsx | 2 | 章节/难度 | dungeon-system.yaml |
| bonds-data.xlsx | 4 | 品质条数/暗影剑士/深渊法师/效果池 | bond-system.yaml |

## Table Structure Standard

每张 XLSX 工作表应包含以下逻辑行（从上到下）：

1. **字段名行**（必须）：英文 camelCase 字段名，作为导出键名
2. **类型行**（必须）：字段类型标注
3. **中文注释行**（必须）：中文字段说明，便于策划阅读
4. **数据行**（必须）：实际数据，从第 4 行开始

### 字段名规则

- 必须使用英文 camelCase：`attackSpeed`、`critRate`、`starLevel`
- 第一列为主键，字段名固定为 `id`
- 空字段名的列不导出
- 禁止以数字开头

### 类型系统

基础类型：

- `int` — 整数（默认类型）
- `float` — 浮点数
- `string` — 字符串
- `boolean` — 布尔值

数组类型：

- `int[]` — 整数数组
- `float[]` — 浮点数数组
- `string[]` — 字符串数组

特殊约定：

- 百分比字段存储为小数：`critRate: 0.05` 表示 5%
- ID 引用字段类型为 `string`，格式 `{系统前缀}_{编号}`
- 枚举字段类型为 `string`，值域在注释行说明

### 数组分隔符

- 数组值使用 `;` 分隔：`skill_001;skill_002;skill_003`
- 空数组留空即可（导出为 `null`）
- 需要空数组对象时写 `empty`

## Key Composition Rules

- 主键（第一列 `id`）支持 `int` 或 `string` 类型
- 推荐使用有语义的 string 主键：`weapon_shadow_blade`、`hero_shadow_knight`
- 如需复合键，使用 `_` 连接：`{类型}_{名称}_{变体}`

## Attribute Ownership Guard

创建或修改属性字段前，**必须**检查 `stat-distribution.yaml` 确认该属性归属哪个模块：

| 属性 | 唯一归属模块 | 禁止出现在 |
|------|------------|-----------|
| 攻击范围/攻速/怒气获取/移速/普攻目标数 | 武器升星表 | 装备/宝石/洗炼表 |
| 攻击力固定值/暴击率/暴击伤害/技能伤害%/异常触发率 | 武器洗炼（词缀表） | 装备副属性/宝石表 |
| 攻击力%/防御力%/生命值%/伤害减免%/CD缩减% | 装备副属性表 | 武器/宝石表 |
| 固定攻防生命/移速/经验/拾取/生命恢复 | 宝石品种表 | 武器/装备表 |
| 免死/轨迹/怒气刷新/分裂/反伤/冲击波 | 套装词缀表 | 任何数值表 |

**违反此规则的修改必须拒绝。**

## Export Pipeline

策划配置表通过导表脚本转换为运行时 TypeScript 数据：

```
data_excel/*.xlsx → scripts/export-tables.ts → src/data/tables/*.ts
```

### 导表命令

```bash
双击根目录 导表.bat
# 或
npm run export
```

### 导出规则

- **输入目录**：`data_excel/`（正式策划配置表）
- **输出目录**：`src/data/tables/`
- **输出格式**：TypeScript 常量文件
- **设计参考**：`docs/*.xlsx` 仅作历史参考，不参与导表

### 导出文件格式

每张 XLSX 的每个可导出 Sheet 生成一个 TS 文件：

```typescript
// src/data/tables/hero-data.ts
// Auto-generated from data_excel/Hero.xlsx — DO NOT EDIT

export interface HeroRow {
  id: string;
  name: string;
  job: string;
  hp: number;
  attack: number;
  // ...
}

export const HERO_DATA: Record<string, HeroRow> = {
  "hero_shadow_knight": {
    id: "hero_shadow_knight",
    name: "暗影剑士",
    job: "warrior",
    hp: 1000,
    attack: 120,
    // ...
  },
  // ...
} as const;
```

### 导出约定

- 文件名：kebab-case（`hero-data.ts`、`weapon-data.ts`）
- 常量名：UPPER_SNAKE_CASE（`HERO_DATA`、`WEAPON_STAR_DATA`）
- 接口名：PascalCase + Row 后缀（`HeroRow`、`WeaponStarRow`）
- 主键类型保持原样（string 或 int）
- 数组字段导出为 TypeScript 数组
- 每个导出文件头部标注 `Auto-generated — DO NOT EDIT`
- 运行时代码只读 `src/data/tables/*.ts`，不直接读 xlsx

### 新增配表的开发流程

1. 在 `module-yaml/{system}.yaml` 中确认系统数据结构
2. 参考 `docs/{system}-data.xlsx`（设计稿）了解预期字段
3. 在 `data_excel/` 创建正式 XLSX 配表（遵循本文档的表结构标准）
4. 如有疑问（字段归属、类型选择、主键设计等），先与用户确认方案
5. 在 `scripts/export-tables.ts` 的 TABLE_REGISTRY 中注册新表
6. 运行 `导表.bat` 验证导出产物
7. 在系统代码中 `import` 导出的 TS 数据常量

### Delivery Requirements

- 配表任务未完成，直到：
  - `.xlsx` 文件已落地在 `data_excel/`
  - 导表脚本已注册该表
  - `导表.bat` 运行后 `src/data/tables/` 下有对应 `.ts` 产物
- 若用户在任务中更新了 xlsx，以用户版本为准进行修正，不盲目覆盖

## Workbook Formatting Baseline

所有 XLSX 工作表应遵循：

- **字体大小**: 10
- **对齐**: 水平居中 + 垂直居中
- **行高**: 24
- **表头行背景色**:
  - 字段名行：深蓝底白字
  - 类型行：浅蓝底黑字
  - 注释行：浅灰底黑字
- **主键列**: 加粗
- **冻结窗格**: 冻结前 3 行（表头区域）

## Sheet Naming Rules

- Sheet 名使用英文：`Overview`、`StarUpgrade`、`AffixPool`
- 以 `_` 开头的 Sheet 为内部参考，不导出：`_Notes`、`_Draft`
- 中文 Sheet 名不导出（仅作策划备注用）

## Validation Checklist

创建或修改表格后必须检查：

- [ ] 所有字段名是否为合法的英文 camelCase
- [ ] 类型行是否完整（每个导出字段都有类型标注）
- [ ] 中文注释行是否完整
- [ ] 主键列是否唯一且无空值
- [ ] 数组字段是否使用 `;` 分隔
- [ ] 百分比字段是否存储为小数（不是整数百分比）
- [ ] 属性字段是否符合 stat-distribution.yaml 的归属规则
- [ ] 格式是否符合 Formatting Baseline
- [ ] Sheet 名是否符合命名规则

## Common Pitfalls

- **不要在多个表中放置同一维度的属性** — 严格遵守六维分离
- **不要用整数存百分比** — `5` 不代表 5%，应写 `0.05`
- **不要混用 ID 和显示文本** — ID 字段和名称字段必须分开
- **不要假设空数组等于 null** — 区分"没有"（空）和"空列表"（`empty`）
- **不要修改主键格式** — 一旦主键格式确定，下游代码可能依赖它

## Guardrails

- 本 skill 仅定义表结构和导出规范，不做游戏设计决策。
- 游戏设计决策参考对应的 module-yaml 文件。
- 数值平衡参考 stat-distribution.yaml。
- 当 XLSX 与 YAML 规则冲突时，修正 XLSX 而非 YAML。
