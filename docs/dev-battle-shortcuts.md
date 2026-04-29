# 战斗直达验收链接

当前本地预览地址：

- http://127.0.0.1:4174/

说明：

- 以下链接默认使用 chapter_1 + diff_easy，便于快速观察演出和命中反馈。
- 所有 skills 参数都按 技能ID:等级 传入，BattleScene 会自动补到目标等级上限。
- 怒气技目前没有 URL 直充怒气参数，怒气验收链接用于快速进场，进场后打几波怪即可手动释放。

## 普攻与主动技主验收

- 剑盾 + 影刃冲刺 + 嗜血本能
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_sword_shield&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_sword_shield:10,skill_shadow_dash:5,skill_blood_instinct:5

- 大剑 + 影刃冲刺 + 守护意志
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_greatsword&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_greatsword:10,skill_shadow_dash:5,skill_guardian_will:5

- 法杖 + 连锁闪电 + 法力共鸣
  http://127.0.0.1:4174/?autobattle=1&hero=hero_abyss_mage&weapon=weapon_staff&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_staff:10,skill_chain_lightning:5,skill_mana_resonance:5

- 法书 + 冰霜新星 + 法力共鸣
  http://127.0.0.1:4174/?autobattle=1&hero=hero_abyss_mage&weapon=weapon_tome&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_tome:10,skill_frost_nova:5,skill_mana_resonance:5

- 十字弩 + 多重射击 + 致命精准
  http://127.0.0.1:4174/?autobattle=1&hero=hero_blood_hunter&weapon=weapon_crossbow&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_crossbow:10,skill_multi_shot:5,skill_lethal_precision:5

- 长弓 + 多重射击 + 致命精准
  http://127.0.0.1:4174/?autobattle=1&hero=hero_blood_hunter&weapon=weapon_longbow&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_longbow:10,skill_multi_shot:5,skill_lethal_precision:5

## 被动质变验收

- 战士被动组：力量光环 + 守护意志 + 生命泉涌
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_sword_shield&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_sword_shield:10,skill_power_aura:5,skill_guardian_will:5,skill_life_spring:5

- 法师被动组：法力共鸣
  http://127.0.0.1:4174/?autobattle=1&hero=hero_abyss_mage&weapon=weapon_staff&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_staff:10,skill_chain_lightning:5,skill_mana_resonance:5

- 游侠被动组：致命精准
  http://127.0.0.1:4174/?autobattle=1&hero=hero_blood_hunter&weapon=weapon_longbow&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_longbow:10,skill_lethal_precision:5,skill_multi_shot:5

## 新增异常通用技能验收

- 裂空升流 + 烈焰龙卷
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_sword_shield&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_sword_shield:10,skill_gale_lift:5,skill_fire_tornado:5

- 铁潮横推 + 守护意志
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_greatsword&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_greatsword:10,skill_iron_tide:5,skill_guardian_will:5

- 坠星钉阵 + 法力共鸣
  http://127.0.0.1:4174/?autobattle=1&hero=hero_abyss_mage&weapon=weapon_staff&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_staff:10,skill_falling_star_nail:5,skill_mana_resonance:5

## 异常被动验收

- 凌空印记 + 裂空升流
  http://127.0.0.1:4174/?autobattle=1&hero=hero_abyss_mage&weapon=weapon_staff&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_staff:10,skill_gale_lift:5,skill_sky_seal:5

- 震退共振 + 铁潮横推
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_greatsword&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_greatsword:10,skill_iron_tide:5,skill_repel_resonance:5

- 倒地收割 + 坠星钉阵
  http://127.0.0.1:4174/?autobattle=1&hero=hero_blood_hunter&weapon=weapon_longbow&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_longbow:10,skill_falling_star_nail:5,skill_fall_harvest:5

- 三被动混测：凌空印记 + 震退共振 + 倒地收割
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_sword_shield&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_sword_shield:10,skill_sky_seal:5,skill_repel_resonance:5,skill_fall_harvest:5


## 怒气技验收

- 剑气风暴
  http://127.0.0.1:4174/?autobattle=1&hero=hero_shadow_knight&weapon=weapon_sword_shield&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_sword_shield:10,skill_shadow_dash:5

- 陨石天降
  http://127.0.0.1:4174/?autobattle=1&hero=hero_abyss_mage&weapon=weapon_staff&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_staff:10,skill_chain_lightning:5

- 血之箭雨
  http://127.0.0.1:4174/?autobattle=1&hero=hero_blood_hunter&weapon=weapon_longbow&chapter=chapter_1&difficulty=diff_easy&skills=skill_weapon_longbow:10,skill_multi_shot:5