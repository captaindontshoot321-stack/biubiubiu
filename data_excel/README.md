# data_excel/ — 策划配置表目录

> 存放所有正式的策划配置表（.xlsx），由导表脚本转换为运行时 TypeScript 数据。

## 导表命令

```bash
双击根目录的 导表.bat
# 或
npm run export
```

## 规范

- 详细规范见 `.github/skills/7tk-config-table/SKILL.md`
- 设计参考数据见 `docs/*.xlsx`（历史设计稿，不参与导表）

## 命名规则

文件名使用 PascalCase，与系统名对应：

| 文件 | 对应系统 | 状态 |
|------|---------|------|
| Attribute.xlsx | 全属性注册表 | 已创建 |
| Item.xlsx | 通用道具表 | 已创建 |
| Drop.xlsx | 通用掉落随机表 | 已创建 |
| Unit.xlsx | 角色资源管控表 | 已创建 |
| Shop.xlsx | 通用商店表 | 已创建 |
| Task.xlsx | 任务和成就表 | 已创建 |
| Hero.xlsx | 英雄系统 | 待创建 |
| Weapon.xlsx | 武器系统 | 待创建 |
| Equipment.xlsx | 装备系统 | 待创建 |
| Gem.xlsx | 宝石系统 | 待创建 |
| Mercenary.xlsx | 佣兵系统 | 待创建 |
| Skill.xlsx | 技能系统 | 待创建 |
| Dungeon.xlsx | 副本系统 | 待创建 |
| Bond.xlsx | 羁绊系统 | 待创建 |
| Gacha.xlsx | 抽卡系统 | 待创建 |

## 当前生成入口

- `npm run gen:item`：生成 Item.xlsx
- `npm run gen:foundation`：生成 Attribute.xlsx、Drop.xlsx、Unit.xlsx、Shop.xlsx、Task.xlsx

## 导出目标

```
data_excel/*.xlsx  →  scripts/export-tables.ts  →  src/data/tables/*.ts
```
