# PixelSRPG-Forge 资源接入盘点

来源：`external_assets/PixelSRPG-Forge/`

用途说明：仅用于当前原型临时占位，后续商业版本需替换为授权清晰资源。

## 当前已解压目录

- `external_assets/PixelSRPG-Forge/Skill_Icons_技能图标/_unpacked/技能图标/`
- `external_assets/PixelSRPG-Forge/UI_Elements_界面元素/_unpacked/IconsPropsMonsters/`
- `external_assets/PixelSRPG-Forge/Characters_角色人物/_unpacked/monster/`
- `external_assets/PixelSRPG-Forge/Buildings_建筑场景/_unpacked/Tiles-SandstoneDungeons/`
- `external_assets/PixelSRPG-Forge/Weapons_武器装备/_unpacked/武器装备-冒险岛/`

## 适合当前项目的优先接入资源

### 1. 技能图标

来源目录：`Skill_Icons_技能图标/_unpacked/技能图标/`

特点：

- 大量独立 png
- 适合当前 3 选 1 技能卡
- 适合战斗 HUD 技能栏

接入方式：

- 需要走 AB
- 分类：`ABFileConfig_ICON_Skill`
- 系统表只引用 skill icon id

建议首批用途：

- `skill_fire_tornado`
- `skill_frost_nova`
- `skill_healing_light`
- `skill_shadow_dash`
- `skill_chain_lightning`
- `skill_multi_shot`
- 通用被动技能 3 个

### 2. 角色/怪物像素图

来源目录：`Characters_角色人物/_unpacked/monster/`

当前可直接利用的怪物类型示例：

- `Bat`
- `Ghost`
- `Slime`
- `Mushroom`
- `Skull`
- `Bee`
- `Plant`
- `Rino`

接入方式：

- 怪物/角色资源如果后续会频繁替换，建议走 AB
- 分类：`ABFileConfig_Char`

当前适合替换：

- 战斗场景敌人占位圆形
- 佣兵营地人物占位块

### 3. UI 元素

来源目录：`UI_Elements_界面元素/_unpacked/IconsPropsMonsters/`

可用方向：

- 物品小图标
- 背景面板底图
- 箱子/地面道具
- 粒子小特效

接入方式：

- 这类稳定 UI 资源可以不走 AB
- 直接放在项目静态资源目录即可

### 4. 建筑/场景资源

来源目录：`Buildings_建筑场景/_unpacked/Tiles-SandstoneDungeons/`

可用方向：

- 营地/副本背景拼块
- 帐篷/门/道具类 tile 参考
- Dungeon 场景氛围升级

接入方式：

- 不走 AB
- 直接作为静态地编资源使用

### 5. 武器图标

来源目录：`Weapons_武器装备/_unpacked/武器装备-冒险岛/`

可用方向：

- 营地武器切换图标
- 抽卡结果图标
- 装备/武器 UI 小图

接入方式：

- 当前武器系统配置如果后续常换图，建议也纳入 AB
- 如果只是 UI 固定小图，可先不走 AB

## AB 规则备忘

后续开发中，以下资源必须先注册到 `ABFileConfig.xlsx`：

- `ICON类技能图标_Skill`
- `ICON类道具图标_Item`
- `Char类角色人物资源_Char`

引用规则：

- 系统表只填资源 id，例如 `id1001`
- 通过对应 AB 分类表读取真实路径
- 不稳定、容易替换的图标/角色资源必须走这条链路

以下资源可以不进 AB：

- `UI Elements`
- `Terrain`
- 不会随配置频繁变化的场景拼块

## 建议的接入顺序

1. 技能图标接入到 3 选 1 技能卡和战斗技能栏
2. 佣兵营地人物替换为像素角色
3. 战斗怪物替换为 3-5 种像素怪
4. 营地/副本背景替换为拼块资源

## 当前落地状态

已完成：

1. `ABFileConfig.xlsx` 已接入导表脚本，`src/data/tables/ab-file-config-*.ts` 可自动生成
2. 已建立统一资源查询层 `src/data/resource-registry.ts` 与运行时预加载辅助层 `src/utils/ab-resources.ts`
3. `Skill.xlsx` 已新增 `iconResourceId`，3 选 1 技能卡与战斗技能栏已改为优先显示 AB 技能图标
4. `Monster.xlsx`、`Mercenary.xlsx` 已新增 `charResourceId` 与 `runCharResourceId`；怪物实体、佣兵战斗实体、佣兵 HUD、佣兵营地显示层已改为优先显示 AB 角色图，其中怪物层已支持移动时 run、静止时 idle 的最小 strip 动画切换
5. `ABFileConfig_Item` 已填入首批装备栏位图标与 Bag 道具图标，营地主界面的装备槽位和 Bag 入口已改为优先显示 Item AB 图标
6. `Hero.xlsx` 已新增 `charResourceId` 与 `runCharResourceId`，CampScene 的主英雄展示已支持 idle 帧动画，BattleScene 的 HeroEntity 已支持 idle/run 双 strip 动画
7. 首批 Skill / Item / Char 资源已复制到 `public/assets/ab/` 并注册到 `ABFileConfig_Skill` / `ABFileConfig_Item` / `ABFileConfig_Char`，其中 3 个佣兵已替换为 Main Characters 人形 idle/run strip；怪物侧 `mon_treant` / `mon_imp` / `mon_golem` / `mon_lava_slime` / `mon_elite_demon` 已切到可播放 idle/run 的资源，`mon_boss_bone_dragon` / `mon_boss_forest_king` / `mon_boss_dragon` 已补入临时 Boss idle/run，`mon_fire_bat` 已补入静态 AB 图；此外 `mon_ghost` / `mon_vine` / `mon_skeleton` / `mon_skeleton_archer` 已通过同 id 资源替换为更合适的 monster 循环贴图

当前剩余工作不再是技术阻塞，而是资源内容扩充：

1. 继续扩充更多怪物/佣兵/Item/Hero 映射，减少回退到几何占位或临时图标的情况；当前 `mon_wolf` / `mon_spider` / `mon_zombie` 等仍主要依赖旧静态图，Boss 虽已接入临时 idle/run，但后续仍应替换为更贴合设定的正式资源
2. 当前 Hero 使用的是 UI Elements 里的主角帧条，已按 strip 方式播放 idle/run 动画；后续若要补更丰富状态（hit/jump/death）再继续扩展更多资源字段或 animation key
3. 当前佣兵已切到 UI Elements Main Characters 的人形 strip 并接通 idle/run；后续可继续补 hit/jump/death 或替换为更贴合设计的正式授权资源
4. 已对 `monster/Skull`、`Trunk`、`Bat`、`Ghost`、`Plant`、`AngryPig`、`FatBird`、`Rino`、`Mushroom`、`Chameleon`、`Rocks` 做过一轮 Boss 候选排查；现有素材能找到少量“主题略相关”的小怪条带，但没有明显优于当前占位、且能支撑 `mon_boss_bone_dragon` / `mon_boss_forest_king` / `mon_boss_dragon` 的正式 Boss 级资源
5. 额外检查了 `Asset_Packs_素材套图/2D Pixel Dungeon Asset Pack.zip`：其中确实包含 skeleton / skull / vampire 等怪物动画帧，但体量和美术定位仍是地牢小怪，不适合作为当前三只 Boss 的正式替代；`Basement of a Thief.zip` 与 `CleanCity.zip` 则是场景/UI 资源，不提供可直接接入的 Boss 角色图。现阶段若要继续走“引入新素材包”路线，必须额外提供更明确的 Boss/龙类资源，或授权我继续深挖 `other_其他素材3万多张` 的未解压内容
6. 由于当前 demo 是 2D 顶视角战斗，原先给 Hero / Mercenary 接入的 Main Characters 侧视 strip 会在营地预览和战斗单位上表现成“只看到侧边线”。已将 3 个 Hero 与 3 个 Mercenary 的 AB 角色资源替换为 `2D Pixel Dungeon Asset Pack` 中的顶视角人物帧，并保留相同资源 id/路径；HeroEntity 也已取消对已配置人物纹理的左右镜像。当前 Hero / Merc 的朝向已与顶视角玩法对齐，后续若继续提升一致性，应再对怪物资源做同样的顶视角审视
7. 已继续把 Monster 层朝向统一到顶视角：亡灵系（`mon_skeleton` / `mon_zombie` / `mon_skeleton_archer` / `mon_ghost` / `mon_elite_knight` / `mon_elite_necro` / `mon_boss_bone_dragon`）改为 `2D Pixel Dungeon Asset Pack` 的顶视角地牢怪动画帧；森林系与熔岩系（如 `mon_treant` / `mon_vine` / `mon_spider` / `mon_golem` / `mon_lava_slime` / `mon_elite_demon` / `mon_boss_forest_king` / `mon_boss_dragon`）则先替换为统一风格的顶视角 token strip，以修正 demo 中“侧视怪贴到顶视角战场”的错位问题。当前怪物层优先解决的是朝向一致性，不是最终正式美术
8. 已继续把森林系与熔岩系的临时 top-down token 升级为更接近正式怪物的像素剪影：`mon_wolf`、`mon_spider`、`mon_golem`、`mon_fire_bat`、`mon_lava_slime`、`mon_imp`、`mon_elite_demon`、`mon_boss_dragon` 以及 `mon_treant` / `mon_elite_ancient` / `mon_boss_forest_king` 等资源，现已改为保留顶视角方向前提下的怪物轮廓帧，而非单纯圆点/徽记式 token。当前仍属于项目内临时美术，不等同于最终授权正式资源，但战场识别度已明显高于上一版。
