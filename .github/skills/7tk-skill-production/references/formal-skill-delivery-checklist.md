# Formal Skill Delivery Checklist

本清单用于保证“新技能”不是只停留在设计稿、样例或聊天结论里，而是确实落到正式版本。

## Default Rule

除非用户明确说“只做方案”或“只出设计稿”，否则新增技能默认按正式落地处理，不以文档收尾。

## Mandatory Path

每次新增技能必须依次完成：

1. 先完成技能设计单
   - 用 templates/skill-design-template.md 填完设计目标、升级结构、配表映射、运行时落点、验收方案。

2. 写回正式 Skill 配置源
   - 把技能落到 scripts/gen-skill-xlsx.ts。
   - 不允许只写在 examples 或 markdown 文档中。
   - targetingMode、数值、升级结构、触发方式等技能设定必须写入正式配置源，不允许靠代码写死。

3. 生成正式 Skill.xlsx
   - 运行 `npx tsx scripts/gen-skill-xlsx.ts`。
   - 确认 data_excel/Skill.xlsx 已包含新技能。

4. 导出运行时表产物
   - 运行 `npm run export`。
   - 确认 src/data/tables/skill-data.ts 已生成对应条目。

5. 补正式 AB 资源
   - skill 的 iconResourceId 必须对应真实可加载的 AB 资源，不能只填一个字符串占位。
   - 至少要补齐技能图标，避免 SkillPickPanel、技能栏或其他入口出现空图或错图。
   - AB 资源未补齐时，不算“已正式接入”。

6. 接运行时逻辑
   - 若技能是新行为，必须在 BattleScene / SkillManager / Projectile / MeleeSwing 等处接真实逻辑。
   - 若只是已有模式复用，也要确认现有分支能覆盖新技能，而不是假设会自动生效。
   - 运行时代码只能消费 Skill.xlsx 导出的正式数据，不允许用技能 ID 特判把技能设定本身写死在代码里替代配表。

7. 确认可进入技能池
   - common 技要确认会进入 SkillManager common pool。
   - exclusive / weapon / rage 要确认绑定条件正确。
   - 不能只靠 URL 预置验证，必须确认正常升级流程中也能出现。

8. 补验收入口
   - 把新技能对应的直达战斗链接写入 docs/dev-battle-shortcuts.md。

9. 通过工程校验
   - 跑 `npm run typecheck`
   - 跑 `npm run build`

## Stop Condition

以下任一情况存在，都不算“已落地到正式版本”：

- 只写了设计文档，没写配置源
- 写了 Skill.xlsx，但没导表
- 配了 iconResourceId，但对应 AB 资源不存在或游戏里显示为空
- 代码里写死了 targetingMode、数值、升级结构或触发条件来覆盖 Skill.xlsx
- skill-data.ts 有条目，但没有运行时分支
- URL 强制预置可用，但正常升级流程里不会出现
- typecheck 或 build 仍然是红的

## Final Confirmation

一个新技能只有同时满足下面 5 条，才能对外说“已正式接入”：

- 正式配置存在
- AB 资源存在且显示正常
- 运行时逻辑存在
- 游戏中正常可出现
- 构建验证通过