/**
 * BattleScene — 核心战斗场景
 *
 * 串联所有战斗子系统：
 * - HeroEntity + VirtualJoystick（移动控制）
 * - WeaponSystem（自动普攻调度）
 * - SpawnSystem（刷怪）
 * - EnemyEntity 对象池（怪物管理）
 * - Projectile / MeleeSwing 对象池（普攻表现）
 * - ExpOrb 对象池（经验球）
 * - BattleHUD（血条/经验/怒气/计时）
 * - 碰撞检测（普攻→怪物、怪物→英雄）
 */

import { Scene, Physics, GameObjects, Math as PMath } from 'phaser';
import type { Types } from 'phaser';
import { SCENE_KEYS, GAME_WIDTH, GAME_HEIGHT, COLORS, scaleBattle, scaleUi, scaleY, uiBodyFontPx, uiFontPx } from '../core/config';
import { EventBus, GameEvents } from '../core/event-bus';
import { rollConfiguredDropPack } from '../systems/reward/RewardDropSystem';
import { getGameState } from '../core/game-state';
import { HeroEntity } from '../entities/hero/HeroEntity';
import { EnemyEntity } from '../entities/enemy/EnemyEntity';
import { Projectile } from '../entities/projectile/Projectile';
import { MeleeSwing } from '../entities/projectile/MeleeSwing';
import { ExpOrb } from '../entities/hero/ExpOrb';
import { HeroSystem } from '../systems/hero/HeroSystem';
import { AwakeningSystem } from '../systems/awakening/AwakeningSystem';
import { WeaponSystem, type AttackRequest } from '../systems/weapon/WeaponSystem';
import { SpawnSystem } from '../systems/combat/SpawnSystem';
import { AbnormalStateSystem, type ActiveAbnormal } from '../systems/combat/AbnormalStateSystem';
import { MercenarySystem } from '../systems/mercenary/MercenarySystem';
import { DungeonSystem, type MilestoneEvent } from '../systems/dungeon/DungeonSystem';
import { EquipmentSystem } from '../systems/equipment/EquipmentSystem';
import { ShrineSystem } from '../systems/shrine/ShrineSystem';
import { GemSystem, type ActiveSetBonus } from '../systems/gem/GemSystem';
import { BattleHUD } from '../ui/hud/BattleHUD';
import { SkillBarHUD } from '../ui/hud/SkillBarHUD';
import { MercenaryHUD } from '../ui/hud/MercenaryHUD';
import { VirtualJoystick } from '../ui/components/VirtualJoystick';
import { SkillPickPanel } from '../ui/panels/SkillPickPanel';
import { AwakeningPickPanel } from '../ui/panels/AwakeningPickPanel';
import { BattleResultPanel, type BattleResultRewardCard, type BattleResultRewardSection } from '../ui/panels/BattleResultPanel';
import { ActionConfirmPanel } from '../ui/panels/ActionConfirmPanel';
import { SkillManager } from '../systems/combat/SkillManager';
import { MercenaryEntity, type MercenarySkillCallback } from '../entities/mercenary/MercenaryEntity';
import type { MonsterRow } from '../data/tables/monster-data';
import { MONSTER_DATA } from '../data/tables/monster-data';
import { HERO_DATA } from '../data/tables/hero-data';
import { EQUIP_SLOT_DATA } from '../data/tables/equip-slot-data';
import type { SkillRow } from '../data/tables/skill-data';
import type { AcquiredSkill } from '../systems/combat/SkillManager';
import { getArcadeBodySweepSegment, getSweepHitProgress } from '../utils/sweep-hit';
import { createMeleeConeGeometry, type MeleeConeGeometry } from '../utils/melee-cone';

/** BattleScene 启动时传入的数据 */
export interface BattleSceneData {
  heroId: string;
  weaponId?: string;
  chapterId?: string;
  difficultyId?: string;
  mercenaryPlan?: Array<string | null>;
}

interface HeroDamageFromEnemyRequest {
  enemy: EnemyEntity;
  damage: number;
  abnormalType?: string;
  abnormalRate?: number;
  dirX?: number;
  dirY?: number;
}

interface CollisionCircle {
  x: number;
  y: number;
  radius: number;
}

// 对象池大小
const POOL_ENEMIES = 100;
const POOL_PROJECTILES = 50;
const POOL_ENEMY_PROJECTILES = 30;
const POOL_SWINGS = 10;
const POOL_ORBS = 200;
const RAGE_FREEZE_FRAMES = 20;
const RAGE_FREEZE_MS = Math.round((1000 / 60) * RAGE_FREEZE_FRAMES);

const HERO_FACING_INDICATOR_RADIUS = scaleBattle(28);
const HERO_FACING_INDICATOR_ARROW_LENGTH = scaleBattle(16);
const HERO_FACING_INDICATOR_ARROW_WIDTH = scaleBattle(8);
const HERO_FACING_INDICATOR_FOOT_OFFSET = scaleBattle(14);
const HERO_PUSH_AVOID_MIN_SPEED = scaleBattle(24);
const HERO_PUSH_AVOID_ALIGNMENT = 0.78;

export class BattleScene extends Scene {
  private readonly BATTLE_CAMERA_ZOOM = 1.1;
  private readonly DIRECTIONAL_CAST_OFFSET_FACTOR = 0.6;
  private readonly DIRECTIONAL_SKILL_HALF_ANGLE_DEGREES = 52;
  private readonly DASH_PATH_WIDTH_FACTOR = 0.55;
  private readonly DASH_DISTANCE_FACTOR = 2.15;

  // 系统
  private heroSystem!: HeroSystem;
  private weaponSystem!: WeaponSystem;
  private spawnSystem!: SpawnSystem;
  private abnormalSystem!: AbnormalStateSystem;
  private mercenarySystem!: MercenarySystem;
  private skillManager!: SkillManager;
  private dungeonSystem!: DungeonSystem;
  private equipmentSystem!: EquipmentSystem;
  private gemSystem!: GemSystem;
  private shrineSystem!: ShrineSystem;
  private awakeningSystem!: AwakeningSystem;

  // 实体
  private hero!: HeroEntity;
  private joystick!: VirtualJoystick;
  private heroFacingIndicator!: GameObjects.Graphics;
  private playerChargeTelegraphGraphics: GameObjects.Graphics | null = null;
  private playerMeleeDebugGraphics: GameObjects.Graphics | null = null;
  private playerMeleeDebugEnabled = false;

  // 对象池组
  private enemyGroup!: Physics.Arcade.Group;
  private projectileGroup!: Physics.Arcade.Group;
  private enemyProjectileGroup!: Physics.Arcade.Group;
  private swingGroup!: Physics.Arcade.Group;
  private orbGroup!: Physics.Arcade.Group;

  // HUD
  private hud!: BattleHUD;
  private skillBarHUD!: SkillBarHUD;
  private mercenaryHUD!: MercenaryHUD;
  private skillPickPanel!: SkillPickPanel;
  private awakeningPickPanel!: AwakeningPickPanel;
  private battleResultPanel!: BattleResultPanel;
  private actionConfirmPanel!: ActionConfirmPanel;

  // 佣兵实体池（最多同时出现 3 个）
  private mercenaryEntities: MercenaryEntity[] = [];

  // 状态
  private killCount: number = 0;
  private isPaused: boolean = false;
  /** 有待处理的升级次数（攒多级时逐一弹窗） */
  private pendingLevelUps: number = 0;

  /** 额外异常触发概率（来自佣兵/宝石/洗炼等） */
  private abnormalTriggerRates: Map<string, number> = new Map();
  private heroActiveAbnormals: ActiveAbnormal[] = [];
  private activeSetBonus: ActiveSetBonus | null = null;
  private gemExpMultiplier: number = 0;
  private gemPickupRadiusBonus: number = 0;
  private gemHpRegen: number = 0;
  private gemRegenTimer: number = 0;
  private setHitCounter: number = 0;
  private immortalCharges: number = 0;
  private invulnerableUntil: number = 0;
  private rageWindowUntil: number = 0;
  private trailTimer: number = 0;
  private lifeSpringPulseTimer: number = 0;
  private passiveSkillDamagePct: number = 0;
  private passiveCritPct: number = 0;
  private passiveHealOnKillPct: number = 0;
  private powerAuraAttackCounter: number = 0;
  private guardianWillCooldownUntil: number = 0;
  private bloodInstinctWindowUntil: number = 0;
  private bloodInstinctBerserkUntil: number = 0;
  private bloodInstinctAttackSpeedBonusMs: number = 0;
  private manaResonanceCastCounter: number = 0;
  private skySealMarks: Map<number, number> = new Map();
  private repelResonancePrimedUntil: Map<number, number> = new Map();
  private queuedFallHarvests: Map<number, { triggerAt: number; x: number; y: number }> = new Map();
  private lightningStallUntil: Map<number, number> = new Map();
  private splitterSpawnedUids: Set<number> = new Set();
  private awakeningResolved: boolean = false;
  private enemyFreezeUntil: number = 0;
  private battleResolutionState: 'active' | 'victory_pending' | 'defeat_pending' | 'resolved' = 'active';

  // 地图边界（比屏幕大，允许怪物在外围）
  private readonly WORLD_WIDTH = GAME_WIDTH * 3;
  private readonly WORLD_HEIGHT = GAME_HEIGHT * 3;

  constructor() {
    super({ key: SCENE_KEYS.BATTLE });
  }

  init(data: BattleSceneData): void {
    const gameState = getGameState();
    const searchParams = new URLSearchParams(globalThis.location?.search || '');

    this.heroSystem = new HeroSystem();
    this.weaponSystem = gameState.weaponSystem;
    this.spawnSystem = new SpawnSystem();
    this.abnormalSystem = new AbnormalStateSystem();
    this.mercenarySystem = gameState.mercenarySystem;
    this.skillManager = new SkillManager();
    this.dungeonSystem = new DungeonSystem();
    this.equipmentSystem = gameState.equipmentSystem;
    this.gemSystem = gameState.gemSystem;
    this.shrineSystem = gameState.shrineSystem;
    this.awakeningSystem = gameState.awakeningSystem;

    this.killCount = 0;
    this.isPaused = false;
    this.pendingLevelUps = 0;
    this.activeSetBonus = null;
    this.heroActiveAbnormals = [];
    this.gemExpMultiplier = 0;
    this.gemPickupRadiusBonus = 0;
    this.gemHpRegen = 0;
    this.gemRegenTimer = 0;
    this.setHitCounter = 0;
    this.immortalCharges = 0;
    this.invulnerableUntil = 0;
    this.rageWindowUntil = 0;
    this.trailTimer = 0;
    this.skySealMarks.clear();
    this.repelResonancePrimedUntil.clear();
    this.queuedFallHarvests.clear();
    this.splitterSpawnedUids.clear();
    this.awakeningResolved = false;
    this.enemyFreezeUntil = 0;
    this.battleResolutionState = 'active';
    this.playerMeleeDebugEnabled = searchParams.get('meleeDebug') === '1';

    // 佣兵方案沿用营地共享状态，可被启动参数覆盖
    if (this.mercenarySystem.getOwnedMercenaries().length === 0) {
      this.mercenarySystem.initDefaultMercenaries();
      this.mercenarySystem.autoDeployAll(HERO_DATA[data.heroId]?.job || 'all');
    }
    if (data.mercenaryPlan && data.mercenaryPlan.length > 0) {
      this.mercenarySystem.setDeployPlan(data.mercenaryPlan);
    }
    this.mercenarySystem.sanitizeDeployPlan(HERO_DATA[data.heroId]?.job || 'all');
    this.mercenarySystem.resetBattleState();

    // 额外异常触发率 = 佣兵赋予 + 宝石/洗炼加成
    this.abnormalTriggerRates.clear();

    // 叠加佣兵赋予的异常率
    const mercRates = this.mercenarySystem.getGrantedAbnormalRates();
    for (const [type, rate] of mercRates.entries()) {
      const existing = this.abnormalTriggerRates.get(type) || 0;
      this.abnormalTriggerRates.set(type, existing + rate);
    }

    // 初始化英雄，并应用营地已穿戴装备属性
    this.heroSystem.initHero(data.heroId);
    this.heroSystem.updateStatSource(
      'equipment',
      this.equipmentSystem.calculateEquipmentStats(),
    );
    const gemStats = this.gemSystem.calculateEquippedGemStats(this.equipmentSystem);
    this.heroSystem.updateStatSource('gem', {
      attack: Math.round(gemStats.attack),
      defense: Math.round(gemStats.defense),
      maxHp: Math.round(gemStats.hp),
      hp: Math.round(gemStats.hp),
      moveSpeed: Math.round(gemStats.moveSpeed),
    });
    this.gemExpMultiplier = gemStats.expGain;
    this.gemPickupRadiusBonus = gemStats.pickupRange;
    this.gemHpRegen = gemStats.hpRegen;
    const universalAbnormal = gemStats.abnormalRate;
    this.abnormalTriggerRates.set('float', (this.abnormalTriggerRates.get('float') || 0) + universalAbnormal + gemStats.floatRate);
    this.abnormalTriggerRates.set('knockback', (this.abnormalTriggerRates.get('knockback') || 0) + universalAbnormal + gemStats.knockbackRate);
    this.abnormalTriggerRates.set('knockdown', (this.abnormalTriggerRates.get('knockdown') || 0) + universalAbnormal + gemStats.knockdownRate);
    this.activeSetBonus = this.gemSystem.getActiveSetBonus(this.equipmentSystem);
    if (this.activeSetBonus?.setAffixId === 'immortal' && this.activeSetBonus.threshold >= 2) {
      this.immortalCharges = this.activeSetBonus.threshold >= 8 ? 2 : 1;
    }
    const heroBaseStats = this.heroSystem.getState()!.statSources.base;
    this.heroSystem.updateStatSource(
      'tent',
      this.mercenarySystem.getTentStatBonus(),
    );
    this.heroSystem.updateStatSource(
      'bond',
      gameState.bondSystem.getHeroBondBonus(
        data.heroId,
        heroBaseStats,
        this.mercenarySystem,
        (condition) => gameState.isConditionMet(condition),
      ),
    );
    this.heroSystem.updateStatSource(
      'shrine',
      this.shrineSystem.getBattleStatBonus(heroBaseStats),
    );
    this.heroSystem.heal(999999);

    // 记录当前营地选择，并初始化副本
    gameState.setCampSelection({
      heroId: data.heroId,
      weaponId: data.weaponId || '',
      chapterId: data.chapterId || 'chapter_1',
      difficultyId: data.difficultyId || 'diff_easy',
    });

    this.dungeonSystem.startDungeon(
      data.chapterId || 'chapter_1',
      data.difficultyId || 'diff_easy',
    );

    // 装备武器
    if (data.weaponId) {
      this.weaponSystem.equipWeapon(data.weaponId);
    } else {
      const heroConfig = this.heroSystem.getHeroConfig(data.heroId);
      if (heroConfig) {
        this.weaponSystem.equipDefaultForJob(heroConfig.job);
      }
    }

    const equippedWeaponId = this.weaponSystem.getEquippedWeapon()?.id;
    if (equippedWeaponId) {
      this.heroSystem.updateStatSource('weaponStar', this.weaponSystem.getStarStatBonus(equippedWeaponId));
      this.heroSystem.updateStatSource('weaponAffix', this.weaponSystem.getAffixStatBonus(equippedWeaponId));
      const affixAbnormalBonus = this.weaponSystem.getAffixAbnormalTriggerBonus(equippedWeaponId);
      if (affixAbnormalBonus > 0) {
        this.abnormalTriggerRates.set('float', (this.abnormalTriggerRates.get('float') || 0) + affixAbnormalBonus);
        this.abnormalTriggerRates.set('knockback', (this.abnormalTriggerRates.get('knockback') || 0) + affixAbnormalBonus);
        this.abnormalTriggerRates.set('knockdown', (this.abnormalTriggerRates.get('knockdown') || 0) + affixAbnormalBonus);
      }
    }

    // 初始化技能池
    this.skillManager.init(data.heroId, equippedWeaponId || null);
    this.applyDebugSkillPreset();
    this.refreshPassiveSkillRuntime();
    this.awakeningSystem.startBattle(data.heroId);
  }

  create(): void {
    this.physics.world.resume();

    // ── 世界设置 ──
    this.physics.world.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor(COLORS.BG_DARK);

    // 网格地面（MVP 占位）
    this.createGridBackground();
    this.showStageBanner();
    if (this.activeSetBonus) {
      const bonusText = this.add.text(this.WORLD_WIDTH / 2, this.WORLD_HEIGHT / 2 - 145, `${this.activeSetBonus.name} Lv${this.activeSetBonus.totalLevel}`, {
        fontSize: uiBodyFontPx(16), color: '#ffe27a', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#00000088', padding: { x: 12, y: 6 },
      }).setOrigin(0.5).setDepth(40);
      this.tweens.add({
        targets: bonusText,
        y: bonusText.y - 20,
        alpha: 0,
        duration: 1600,
        onComplete: () => bonusText.destroy(),
      });
    }

    // ── 创建英雄 ──
    const heroConfig = this.heroSystem.getHeroConfig(
      this.heroSystem.getState()!.heroId,
    )!;
    this.hero = new HeroEntity(
      this,
      this.WORLD_WIDTH / 2,
      this.WORLD_HEIGHT / 2,
      heroConfig,
    );
    this.createHeroFacingIndicator();
    this.playerChargeTelegraphGraphics = this.add.graphics().setDepth(23).setVisible(false);
    if (this.playerMeleeDebugEnabled) {
      this.playerMeleeDebugGraphics = this.add.graphics().setDepth(26);
    }

    // 摄像机跟随英雄
    this.cameras.main.setZoom(this.BATTLE_CAMERA_ZOOM);
    this.cameras.main.startFollow(this.hero, true, 0.1, 0.1);
    this.cameras.main.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);

    // ── 虚拟摇杆 ──
    this.joystick = new VirtualJoystick(this, GAME_WIDTH, GAME_HEIGHT);

    // ── 对象池 ──
    this.enemyGroup = this.physics.add.group({
      classType: EnemyEntity,
      maxSize: POOL_ENEMIES,
      runChildUpdate: false,
    });
    // 预生成
    for (let i = 0; i < POOL_ENEMIES; i++) {
      const e = new EnemyEntity(this, -100, -100);
      this.enemyGroup.add(e, true);
      e.deactivate();
    }

    this.projectileGroup = this.physics.add.group({
      classType: Projectile,
      maxSize: POOL_PROJECTILES,
      runChildUpdate: true,
    });
    for (let i = 0; i < POOL_PROJECTILES; i++) {
      const p = new Projectile(this, -100, -100);
      this.projectileGroup.add(p, true);
      p.deactivate();
    }

    this.enemyProjectileGroup = this.physics.add.group({
      classType: Projectile,
      maxSize: POOL_ENEMY_PROJECTILES,
      runChildUpdate: true,
    });
    for (let i = 0; i < POOL_ENEMY_PROJECTILES; i++) {
      const p = new Projectile(this, -100, -100);
      this.enemyProjectileGroup.add(p, true);
      p.deactivate();
    }

    this.swingGroup = this.physics.add.group({
      classType: MeleeSwing,
      maxSize: POOL_SWINGS,
      runChildUpdate: true,
    });
    for (let i = 0; i < POOL_SWINGS; i++) {
      const s = new MeleeSwing(this, -100, -100);
      this.swingGroup.add(s, true);
      s.deactivate();
    }

    this.orbGroup = this.physics.add.group({
      classType: ExpOrb,
      maxSize: POOL_ORBS,
      runChildUpdate: false,
    });
    for (let i = 0; i < POOL_ORBS; i++) {
      const o = new ExpOrb(this, -100, -100);
      this.orbGroup.add(o, true);
      o.deactivate();
    }

    // ── 碰撞 ──
    // 弹体 vs 怪物
    this.physics.add.overlap(
      this.projectileGroup,
      this.enemyGroup,
      this.onProjectileHitEnemy as Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );
    this.physics.add.overlap(
      this.enemyProjectileGroup,
      this.hero,
      this.onEnemyProjectileHitHero as Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );
    // 近战挥砍 vs 怪物
    this.physics.add.overlap(
      this.swingGroup,
      this.enemyGroup,
      this.onSwingHitEnemy as Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );
    // 怪物 vs 英雄（接触伤害）
    this.physics.add.overlap(
      this.hero,
      this.enemyGroup,
      this.onEnemyContactHero as Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );
    // 英雄 vs 怪物（轻量分离，避免穿模重叠）
    this.physics.add.collider(
      this.hero,
      this.enemyGroup,
      undefined,
      this.shouldSeparateHeroAndEnemy,
      this,
    );
    // 怪物 vs 怪物（轻量分离，避免叠成一团）
    this.physics.add.collider(
      this.enemyGroup,
      this.enemyGroup,
      undefined,
      this.shouldSeparateEnemies,
      this,
    );

    // ── HUD ──
    this.hud = new BattleHUD(this);
    this.hud.onRagePressed = () => this.onRageActivated();
    this.hud.onSettingsPressed = () => this.openBattleSettings();
    this.hud.setRageSkill(this.skillManager.getRageSkill(this.heroSystem.getState()!.heroId));
    this.hud.setProgressMilestones(this.dungeonSystem.getMilestones());

    // ── 技能栏 HUD ──
    this.skillBarHUD = new SkillBarHUD(this);
    this.skillBarHUD.refresh(this.getDisplayedSkills());

    // ── 佣兵 HUD ──
    this.mercenaryHUD = new MercenaryHUD(this);
    this.mercenaryHUD.update(
      this.mercenarySystem.getDeploySlots(),
      (mercId) => this.mercenarySystem.getConfig(mercId),
    );

    // ── 3选1技能面板 ──
    this.skillPickPanel = new SkillPickPanel(this, (skillId: string) => {
      this.onSkillPicked(skillId);
    });
    this.awakeningPickPanel = new AwakeningPickPanel(this, (branchId: string) => {
      this.onAwakeningPicked(branchId);
    });
    this.battleResultPanel = new BattleResultPanel(this);
    this.actionConfirmPanel = new ActionConfirmPanel(this);

    // ── 佣兵实体池 ──
    this.mercenaryEntities = [];
    for (let i = 0; i < 3; i++) {
      const merc = new MercenaryEntity(this, -100, -100);
      this.mercenaryEntities.push(merc);
    }

    // ── 事件监听 ──
    EventBus.on(GameEvents.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.on(GameEvents.HERO_DIED, this.onHeroDied, this);

    this.spawnGuaranteedVisibleWave(5);

    EventBus.emit(GameEvents.BATTLE_START, {});
  }

  private shouldSeparateHeroAndEnemy(heroObj: unknown, enemyObj: unknown): boolean {
    const hero = heroObj as HeroEntity;
    const enemy = enemyObj as EnemyEntity;
    const heroBody = hero.body as Physics.Arcade.Body | undefined;
    const enemyBody = enemy.body as Physics.Arcade.Body | undefined;
    const heroCanPush = hero.getWeight() >= enemy.getWeight();

    if (heroBody) {
      heroBody.pushable = !heroCanPush;
    }
    if (enemyBody) {
      enemyBody.pushable = heroCanPush;
    }

    if (heroCanPush && heroBody && enemyBody) {
      const heroSpeed = Math.hypot(heroBody.velocity.x, heroBody.velocity.y);
      if (heroSpeed >= HERO_PUSH_AVOID_MIN_SPEED) {
        const toEnemyX = enemy.x - hero.x;
        const toEnemyY = enemy.y - hero.y;
        const distance = Math.hypot(toEnemyX, toEnemyY);
        if (distance > 0.001) {
          const moveX = heroBody.velocity.x / heroSpeed;
          const moveY = heroBody.velocity.y / heroSpeed;
          const alignToEnemy = (moveX * toEnemyX + moveY * toEnemyY) / distance;
          if (alignToEnemy >= HERO_PUSH_AVOID_ALIGNMENT) {
            enemy.applyHeroPushAvoidance(hero.x, hero.y, moveX, moveY, alignToEnemy);
          }
        }
      }
    }

    return hero.active && enemy.active && !enemy.runtimeData?.isKnockedBack;
  }

  private shouldSeparateEnemies(firstObj: unknown, secondObj: unknown): boolean {
    const first = firstObj as EnemyEntity;
    const second = secondObj as EnemyEntity;
    if (!first.active || !second.active || first === second) {
      return false;
    }
    return !first.runtimeData?.isKnockedBack && !second.runtimeData?.isKnockedBack;
  }

  update(_time: number, delta: number): void {
    if (this.isPaused) return;

    const state = this.heroSystem.getState();
    if (!state) return;

    const finalStats = this.heroSystem.getFinalStats();
    const enemyFrozen = this.time.now < this.enemyFreezeUntil;
    this.updateHeroAbnormals(delta);
    const heroMoveDisabled = this.abnormalSystem.isMoveDisabled(this.heroActiveAbnormals);
    const heroAttackDisabled = this.abnormalSystem.isAttackDisabled(this.heroActiveAbnormals);

    // ── 摇杆 → 英雄移动 ──
    if (heroMoveDisabled) {
      this.hero.moveInput.set(0, 0);
    } else {
      this.hero.moveInput.set(this.joystick.direction.x, this.joystick.direction.y);
    }
    this.hero.updateMovement(finalStats);
    this.hero.syncHp(state.currentHp, finalStats.maxHp);
    this.updateHeroFacingIndicator();
    this.applyGemAndSetPassives(delta, finalStats);

    // ── 刷怪 ──
    const activeEnemies = this.enemyGroup.getChildren().filter(c => c.active);
    if (!enemyFrozen) {
      this.spawnSystem.setEnemyCount(activeEnemies.length);
      const viewWidth = this.cameras.main.width / this.cameras.main.zoom;
      const viewHeight = this.cameras.main.height / this.cameras.main.zoom;
      const spawnRequests = this.spawnSystem.updateWithView(delta, this.hero.x, this.hero.y, viewWidth, viewHeight);

      this.spawnEnemiesFromRequests(spawnRequests);

      if (activeEnemies.length === 0 && this.spawnSystem.getElapsed() > 0.6) {
        this.spawnGuaranteedVisibleWave(4);
      }
    }

    // ── 怪物 AI（朝英雄移动）+ 异常状态更新 ──
    for (const child of activeEnemies) {
      const enemy = child as EnemyEntity;
      if (enemyFrozen) {
        enemy.setVelocity(0, 0);
        continue;
      }
      const lightningStallUntil = this.lightningStallUntil.get(enemy.runtimeData.uid) || 0;
      if (lightningStallUntil > this.time.now) {
        enemy.setVelocity(0, 0);
        continue;
      }
      if (lightningStallUntil > 0) {
        this.lightningStallUntil.delete(enemy.runtimeData.uid);
      }
      // 更新异常状态持续时间
      if (enemy.runtimeData.activeAbnormals.length > 0) {
        const previousAbnormals = [...enemy.runtimeData.activeAbnormals];
        enemy.runtimeData.activeAbnormals = this.abnormalSystem.updateAbnormals(
          enemy.runtimeData.activeAbnormals, delta,
        );
        if (enemy.runtimeData.activeAbnormals.length !== previousAbnormals.length) {
          const activeStateIds = new Set(enemy.runtimeData.activeAbnormals.map(ab => ab.stateId));
          for (const expired of previousAbnormals) {
            if (!activeStateIds.has(expired.stateId)) {
              EventBus.emit(GameEvents.ABNORMAL_EXPIRED, {
                stateId: expired.stateId,
                enemyUid: enemy.runtimeData.uid,
              });
            }
          }
          enemy.syncAbnormalPresentation(
            enemy.runtimeData.activeAbnormals,
            stateId => this.abnormalSystem.getConfig(stateId),
          );
        }
      }
      const stopDistance = Math.max(
        this.getEnemyDesiredStopDistance(enemy),
        this.hero.getContactRadius() + enemy.getContactRadius() - scaleBattle(10),
      );
      enemy.moveToward(this.hero.x, this.hero.y, stopDistance);
      this.tryPerformEnemyMeleeAttack(enemy, delta);
      this.tryFireEnemyProjectile(enemy, delta);
    }

    this.resolvePlayerSwingHits(activeEnemies as EnemyEntity[]);
    this.resolveProjectileSweepHits(activeEnemies as EnemyEntity[]);
    this.resolveEnemyProjectileSweepHit();

    // ── 自动普攻 ──
    const equippedWeapon = this.weaponSystem.getEquippedWeapon();
    const weaponSkill = equippedWeapon ? this.skillManager.getWeaponSkill(equippedWeapon.id) : null;
    const acquiredWeaponSkill = weaponSkill ? this.skillManager.getAcquiredSkill(weaponSkill.id) : null;
    const weaponSkillLevel = acquiredWeaponSkill?.level ?? 1;
    const facingVec = this.getSkillAimVector(weaponSkill);
    const playerAttackReady = !heroAttackDisabled && this.weaponSystem.updateCooldown(delta);
    if (!playerAttackReady) {
      this.updatePlayerChargeTelegraph(weaponSkill, weaponSkillLevel, facingVec.x, facingVec.y, heroAttackDisabled, activeEnemies.length > 0);
    } else if (this.playerChargeTelegraphGraphics) {
      this.playerChargeTelegraphGraphics.clear();
      this.playerChargeTelegraphGraphics.setVisible(false);
    }
    if (playerAttackReady && activeEnemies.length > 0) {
      const req = this.weaponSystem.createAttackRequest(
        finalStats,
        this.hero.x,
        this.hero.y,
        facingVec.x,
        facingVec.y,
        acquiredWeaponSkill ? this.skillManager.getEffectValue(acquiredWeaponSkill) : equippedWeapon?.baseAttackMultiplier,
        weaponSkillLevel,
        this.getWeaponSkillAttackSpeedReduction(weaponSkill, weaponSkillLevel) + this.getBloodInstinctAttackSpeedReduction(),
        this.getWeaponSkillCooldownOverrideMs(weaponSkill),
      );
      if (req) {
        this.executeAttack(req);
        this.handlePassiveOnWeaponAttack(req, weaponSkill, weaponSkillLevel);
      }
    }

    for (const mercenary of this.mercenaryEntities) {
      if (!mercenary.active) continue;
      mercenary.updateBehavior(delta, (x, y) => this.getNearestEnemyTarget(x, y));
    }

    // ── 经验球吸收 ──
    const activeOrbs = this.orbGroup.getChildren().filter(c => c.active);
    for (const child of activeOrbs) {
      const orb = child as ExpOrb;
      const exp = orb.updateCollection(this.hero.x, this.hero.y, this.gemPickupRadiusBonus);
      if (exp > 0) {
        const scaledExp = Math.max(1, Math.round(exp * (1 + this.gemExpMultiplier)));
        const didLevelUp = this.heroSystem.addExp(scaledExp);
        if (didLevelUp) {
          this.pendingLevelUps++;
          this.showLevelUpFlash();
          if (this.pendingLevelUps === 1) {
            if (!this.tryOpenAwakeningFlow()) {
              this.showSkillPick();
            }
          }
        }
      }
    }

    // ── 佣兵 CD 更新 ──
    this.mercenarySystem.updateCooldowns(delta);
    this.mercenaryHUD.update(
      this.mercenarySystem.getDeploySlots(),
      (mercId) => this.mercenarySystem.getConfig(mercId),
    );

    // ── 主动技能 CD 更新 + 自动释放 ──
    if (!heroAttackDisabled) {
      const readySkills = this.skillManager.update(delta);
      for (const skill of readySkills) {
        this.executeActiveSkill(skill);
      }
    }
    this.updatePassiveSkillProcs(delta);
    this.skillBarHUD.refresh(this.getDisplayedSkills());

    // ── HUD 更新 ──
    this.hud.update({
      hpPercent: state.currentHp / this.heroSystem.getFinalStats().maxHp,
      expPercent: this.heroSystem.getExpProgress(),
      ragePercent: this.heroSystem.getRageProgress(),
      level: state.level,
      elapsed: this.spawnSystem.getElapsed(),
      kills: this.killCount,
      rageReady: state.currentRage >= 100,
      dungeonProgress: this.dungeonSystem.getProgress(),
    });
  }

  // ── 普攻执行 ──────────────────────────────────────

  private getWeaponSkillAttackSpeedReduction(skill: SkillRow | null, level: number): number {
    return Math.round(this.getUpgradeValue(skill, level, 'attackIntervalMs'));
  }

  private isChargeEnabled(skill: Pick<SkillRow, 'chargeEnabled'> | null): boolean {
    return (skill?.chargeEnabled || 0) > 0;
  }

  private getWeaponSkillCooldownOverrideMs(skill: Pick<SkillRow, 'cooldown'> | null): number | undefined {
    if (!skill || skill.cooldown <= 0) {
      return undefined;
    }

    return Math.round(skill.cooldown * 1000);
  }

  private getChargeTelegraphStyle(skill: SkillRow | null): {
    color: number;
    outerFillAlpha: number;
    outerEdgeAlpha: number;
    innerFillAlpha: number;
    innerEdgeAlpha: number;
    guideAlpha: number;
    outlineWidth: number;
    lockFlashAlpha: number;
    segmentCount: number;
  } {
    const baseColor = parseInt(skill?.color || 'f1c40f', 16) || 0xf1c40f;
    switch (skill?.id) {
      case 'skill_weapon_greatsword':
        return {
          color: baseColor,
          outerFillAlpha: 0.06,
          outerEdgeAlpha: 0.42,
          innerFillAlpha: 0.22,
          innerEdgeAlpha: 0.9,
          guideAlpha: 0.52,
          outlineWidth: scaleBattle(3),
          lockFlashAlpha: 0.3,
          segmentCount: 1,
        };
      case 'skill_weapon_sword_shield':
      default:
        return {
          color: baseColor,
          outerFillAlpha: 0.05,
          outerEdgeAlpha: 0.36,
          innerFillAlpha: 0.18,
          innerEdgeAlpha: 0.84,
          guideAlpha: 0.44,
          outlineWidth: scaleBattle(2),
          lockFlashAlpha: 0.24,
          segmentCount: skill?.id === 'skill_weapon_sword_shield' ? 2 : 1,
        };
    }
  }

  private getUpgradeValue(
    skill: Pick<SkillRow, 'upgradeTags' | 'upgradeValues'> | null,
    level: number,
    tag: string,
  ): number {
    if (!skill || level <= 1) {
      return 0;
    }

    const upgradeTags = skill.upgradeTags || [];
    const upgradeValues = skill.upgradeValues || [];
    const index = upgradeTags.indexOf(tag);
    if (index < 0) {
      return 0;
    }

    return (upgradeValues[index] || 0) * (level - 1);
  }

  private getMaxUpgradeValue(
    skill: Pick<SkillRow, 'maxLevel' | 'maxUpgradeTags' | 'maxUpgradeValues'> | null,
    level: number,
    tag: string,
  ): number {
    if (!skill || skill.maxLevel <= 0 || level < skill.maxLevel) {
      return 0;
    }

    const maxUpgradeTags = skill.maxUpgradeTags || [];
    const maxUpgradeValues = skill.maxUpgradeValues || [];
    const index = maxUpgradeTags.indexOf(tag);
    if (index < 0) {
      return 0;
    }

    return maxUpgradeValues[index] || 0;
  }

  private getInnateMaxValue(skill: Pick<SkillRow, 'maxLevel' | 'maxUpgradeTags' | 'maxUpgradeValues'> | null, tag: string): number {
    return this.getMaxUpgradeValue(skill, Math.max(1, skill?.maxLevel || 1), tag);
  }

  private getSwordShieldAttackProfile(skill: SkillRow | null, skillLevel: number, baseRange: number): { radius: number; arcDegrees: number; color: number } {
    return {
      radius: this.scaleBattleDistance((skill?.radius || baseRange) + this.getUpgradeValue(skill, skillLevel, 'radius')),
      arcDegrees: (skill?.coneAngleDeg || 104) + this.getUpgradeValue(skill, skillLevel, 'meleeArcDeg'),
      color: parseInt(skill?.color || 'f1c40f', 16) || 0xf1c40f,
    };
  }

  private getGreatswordAttackProfile(skill: SkillRow | null, skillLevel: number, baseRange: number): { radius: number; arcDegrees: number; color: number } {
    return {
      radius: this.scaleBattleDistance((skill?.radius || baseRange) + this.getUpgradeValue(skill, skillLevel, 'radius')),
      arcDegrees: (skill?.coneAngleDeg || 84) + this.getUpgradeValue(skill, skillLevel, 'shockwaveWidth'),
      color: parseInt(skill?.color || 'c98b2c', 16) || 0xc98b2c,
    };
  }

  private getChargeTelegraphCone(skill: SkillRow | null, skillLevel: number, facingX: number, facingY: number): MeleeConeGeometry | null {
    const equippedWeapon = this.weaponSystem.getEquippedWeapon();
    if (!equippedWeapon || equippedWeapon.rangeType !== 'melee') {
      return null;
    }

    const starBonuses = this.weaponSystem.getStarBonuses(equippedWeapon.id);
    const baseRange = equippedWeapon.attackRange + starBonuses.attackRangeBonus;

    switch (skill?.id) {
      case 'skill_weapon_sword_shield': {
        const profile = this.getSwordShieldAttackProfile(skill, skillLevel, baseRange);
        return this.createPlayerMeleeCone(facingX, facingY, profile.radius, profile.arcDegrees);
      }
      case 'skill_weapon_greatsword': {
        const profile = this.getGreatswordAttackProfile(skill, skillLevel, baseRange);
        return this.createPlayerMeleeCone(facingX, facingY, profile.radius, profile.arcDegrees);
      }
      default:
        return null;
    }
  }

  private updatePlayerChargeTelegraph(
    skill: SkillRow | null,
    skillLevel: number,
    facingX: number,
    facingY: number,
    heroAttackDisabled: boolean,
    hasActiveEnemies: boolean,
  ): void {
    const graphics = this.playerChargeTelegraphGraphics;
    if (!graphics) {
      return;
    }

    graphics.clear();

    if (heroAttackDisabled || !hasActiveEnemies || !this.isChargeEnabled(skill)) {
      graphics.setVisible(false);
      return;
    }

    const cooldownState = this.weaponSystem.getCooldownState();
    if (cooldownState.remaining <= 0 || cooldownState.total <= 0) {
      graphics.setVisible(false);
      return;
    }

    const fullCone = this.getChargeTelegraphCone(skill, skillLevel, facingX, facingY);
    if (!fullCone) {
      graphics.setVisible(false);
      return;
    }

    const progress = PMath.Clamp(1 - cooldownState.remaining / cooldownState.total, 0, 1);
    const easedProgress = PMath.Easing.Cubic.Out(progress);
    const visibleProgress = skill?.id === 'skill_weapon_greatsword'
      ? Math.min(easedProgress, 0.94)
      : easedProgress;
    const currentRadius = fullCone.radius * visibleProgress;
    const directionAngle = Math.atan2(fullCone.facingY, fullCone.facingX);
    const startAngle = directionAngle - fullCone.halfAngleRad;
    const endAngle = directionAngle + fullCone.halfAngleRad;
    const style = this.getChargeTelegraphStyle(skill);
    const fullEdgeX1 = fullCone.centerX + Math.cos(startAngle) * fullCone.radius;
    const fullEdgeY1 = fullCone.centerY + Math.sin(startAngle) * fullCone.radius;
    const fullEdgeX2 = fullCone.centerX + Math.cos(endAngle) * fullCone.radius;
    const fullEdgeY2 = fullCone.centerY + Math.sin(endAngle) * fullCone.radius;
    const fullTipX = fullCone.centerX + Math.cos(directionAngle) * fullCone.radius;
    const fullTipY = fullCone.centerY + Math.sin(directionAngle) * fullCone.radius;
    const chargeEdgeX1 = fullCone.centerX + Math.cos(startAngle) * currentRadius;
    const chargeEdgeY1 = fullCone.centerY + Math.sin(startAngle) * currentRadius;
    const chargeEdgeX2 = fullCone.centerX + Math.cos(endAngle) * currentRadius;
    const chargeEdgeY2 = fullCone.centerY + Math.sin(endAngle) * currentRadius;
    const chargeTipX = fullCone.centerX + Math.cos(directionAngle) * currentRadius;
    const chargeTipY = fullCone.centerY + Math.sin(directionAngle) * currentRadius;

    graphics.setVisible(true);
    graphics.fillStyle(style.color, style.outerFillAlpha);
    graphics.lineStyle(style.outlineWidth, style.color, style.outerEdgeAlpha);
    graphics.beginPath();
    graphics.moveTo(fullCone.centerX, fullCone.centerY);
    graphics.arc(fullCone.centerX, fullCone.centerY, fullCone.radius, startAngle, endAngle, false);
    graphics.closePath();
    graphics.fillPath();
    graphics.strokePath();

    if (currentRadius > scaleBattle(1.5)) {
      graphics.fillStyle(style.color, style.innerFillAlpha);
      graphics.lineStyle(style.outlineWidth, 0xfff6d9, style.innerEdgeAlpha);
      graphics.beginPath();
      graphics.moveTo(fullCone.centerX, fullCone.centerY);
      graphics.arc(fullCone.centerX, fullCone.centerY, currentRadius, startAngle, endAngle, false);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
    }

    graphics.lineStyle(scaleBattle(2), 0xfff4d4, style.guideAlpha);
    graphics.beginPath();
    graphics.moveTo(fullCone.centerX, fullCone.centerY);
    graphics.lineTo(fullEdgeX1, fullEdgeY1);
    graphics.moveTo(fullCone.centerX, fullCone.centerY);
    graphics.lineTo(fullEdgeX2, fullEdgeY2);
    graphics.moveTo(fullCone.centerX, fullCone.centerY);
    graphics.lineTo(fullTipX, fullTipY);
    graphics.strokePath();

    if (style.segmentCount > 1) {
      const segmentRadiusStep = fullCone.radius / style.segmentCount;
      for (let segmentIndex = 1; segmentIndex <= style.segmentCount; segmentIndex++) {
        const segmentProgress = segmentIndex / style.segmentCount;
        const segmentRadius = segmentRadiusStep * segmentIndex;
        const segmentReached = visibleProgress >= segmentProgress - 0.001;
        const segmentArcHalf = fullCone.halfAngleRad * 0.58;
        const segmentStart = directionAngle - segmentArcHalf;
        const segmentEnd = directionAngle + segmentArcHalf;
        const segmentCenterX = fullCone.centerX + Math.cos(directionAngle) * segmentRadius;
        const segmentCenterY = fullCone.centerY + Math.sin(directionAngle) * segmentRadius;

        graphics.lineStyle(
          scaleBattle(2),
          segmentReached ? 0xfff9e8 : 0xffe9b7,
          segmentReached ? 0.88 : 0.26,
        );
        graphics.beginPath();
        graphics.arc(fullCone.centerX, fullCone.centerY, segmentRadius, segmentStart, segmentEnd, false);
        graphics.strokePath();

        graphics.fillStyle(segmentReached ? 0xffffff : style.color, segmentReached ? 0.22 : 0.08);
        graphics.fillCircle(segmentCenterX, segmentCenterY, scaleBattle(segmentReached ? 3.2 : 2.4));
      }
    }

    if (currentRadius > scaleBattle(4)) {
      graphics.lineStyle(scaleBattle(2), 0xffffff, 0.18 + visibleProgress * 0.42);
      graphics.beginPath();
      graphics.moveTo(chargeEdgeX1, chargeEdgeY1);
      graphics.arc(fullCone.centerX, fullCone.centerY, currentRadius, startAngle, endAngle, false);
      graphics.lineTo(chargeEdgeX2, chargeEdgeY2);
      graphics.strokePath();

      graphics.fillStyle(0xffffff, 0.1 + visibleProgress * 0.18);
      graphics.fillCircle(chargeTipX, chargeTipY, scaleBattle(skill?.id === 'skill_weapon_greatsword' ? 7 : 5));
    }
  }

  private playChargeLockFlash(cone: MeleeConeGeometry, skill: SkillRow | null, heavy: boolean): void {
    const style = this.getChargeTelegraphStyle(skill);
    const flash = this.add.graphics().setDepth(25);
    flash.setPosition(cone.centerX, cone.centerY);
    const centerAngle = Math.atan2(cone.facingY, cone.facingX);
    const state = { alpha: 1, scale: 0.98 };

    const redraw = () => {
      flash.clear();
      flash.fillStyle(0xffffff, style.lockFlashAlpha * state.alpha);
      flash.beginPath();
      flash.moveTo(0, 0);
      flash.arc(0, 0, cone.radius, centerAngle - cone.halfAngleRad, centerAngle + cone.halfAngleRad, false);
      flash.closePath();
      flash.fillPath();

      flash.lineStyle(heavy ? 4 : 3, 0xfff8e8, 0.96 * state.alpha);
      flash.beginPath();
      flash.moveTo(0, 0);
      flash.arc(0, 0, cone.radius, centerAngle - cone.halfAngleRad, centerAngle + cone.halfAngleRad, false);
      flash.strokePath();

      flash.lineStyle(heavy ? 2.5 : 2, style.color, 0.74 * state.alpha);
      flash.beginPath();
      flash.moveTo(0, 0);
      flash.lineTo(Math.cos(centerAngle) * cone.radius, Math.sin(centerAngle) * cone.radius);
      flash.strokePath();
      flash.setScale(state.scale, state.scale);
    };

    redraw();
    this.tweens.add({
      targets: state,
      alpha: 0,
      scale: heavy ? 1.08 : 1.05,
      duration: heavy ? 90 : 72,
      onUpdate: redraw,
      onComplete: () => flash.destroy(),
    });
  }

  private getBloodInstinctAttackSpeedReduction(): number {
    return this.time.now < this.bloodInstinctBerserkUntil ? this.bloodInstinctAttackSpeedBonusMs : 0;
  }

  private getSkillDamageMultiplier(): number {
    return 1 + this.passiveSkillDamagePct;
  }

  private getPlayerCritChance(): number {
    return Math.max(0, Math.min(0.95, this.passiveCritPct));
  }

  private rollPlayerCriticalDamage(baseDamage: number): { damage: number; isCrit: boolean } {
    const isCrit = Math.random() < this.getPlayerCritChance();
    return {
      damage: isCrit ? Math.max(1, Math.round(baseDamage * 1.5)) : baseDamage,
      isCrit,
    };
  }

  private refreshPassiveSkillRuntime(): void {
    const state = this.heroSystem.getState();
    if (!state) {
      return;
    }

    const passiveBuffs = this.skillManager.getPassiveBuffs();
    const passiveBase = {
      attack: state.statSources.base.attack
        + (state.statSources.weaponStar.attack || 0)
        + (state.statSources.weaponAffix.attack || 0)
        + (state.statSources.equipment.attack || 0)
        + (state.statSources.gem.attack || 0)
        + (state.statSources.bond.attack || 0)
        + (state.statSources.tent.attack || 0)
        + (state.statSources.shrine.attack || 0)
        + (state.statSources.awakening.attack || 0),
      defense: state.statSources.base.defense
        + (state.statSources.weaponStar.defense || 0)
        + (state.statSources.weaponAffix.defense || 0)
        + (state.statSources.equipment.defense || 0)
        + (state.statSources.gem.defense || 0)
        + (state.statSources.bond.defense || 0)
        + (state.statSources.tent.defense || 0)
        + (state.statSources.shrine.defense || 0)
        + (state.statSources.awakening.defense || 0),
      maxHp: state.statSources.base.maxHp
        + (state.statSources.weaponStar.maxHp || 0)
        + (state.statSources.weaponAffix.maxHp || 0)
        + (state.statSources.equipment.maxHp || 0)
        + (state.statSources.gem.maxHp || 0)
        + (state.statSources.bond.maxHp || 0)
        + (state.statSources.tent.maxHp || 0)
        + (state.statSources.shrine.maxHp || 0)
        + (state.statSources.awakening.maxHp || 0),
    };

    const previousPassiveHp = state.statSources.attendant.maxHp || 0;
    const passiveSource = {
      attack: Math.round(passiveBase.attack * passiveBuffs.attackPct),
      defense: Math.round(passiveBase.defense * passiveBuffs.defensePct),
      maxHp: Math.round(passiveBase.maxHp * passiveBuffs.hpPct),
      hp: Math.round(passiveBase.maxHp * passiveBuffs.hpPct),
    };
    this.heroSystem.updateStatSource('attendant', passiveSource);
    const hpDelta = passiveSource.maxHp - previousPassiveHp;
    if (hpDelta > 0) {
      this.heroSystem.heal(hpDelta);
    }

    this.passiveSkillDamagePct = passiveBuffs.skillDmgPct;
    this.passiveCritPct = passiveBuffs.critPct;
    this.passiveHealOnKillPct = passiveBuffs.healOnKillPct;

    const bloodInstinct = this.skillManager.getAcquiredSkill('skill_blood_instinct');
    if (!bloodInstinct || bloodInstinct.level < bloodInstinct.config.maxLevel) {
      this.bloodInstinctWindowUntil = 0;
      this.bloodInstinctBerserkUntil = 0;
      this.bloodInstinctAttackSpeedBonusMs = 0;
    } else {
      this.bloodInstinctAttackSpeedBonusMs = Math.round(this.getMaxUpgradeValue(bloodInstinct.config, bloodInstinct.level, 'berserkAttackSpeedMs'));
    }
  }

  private handlePassiveOnWeaponAttack(
    req: AttackRequest,
    weaponSkill: SkillRow | null,
    weaponSkillLevel: number,
  ): void {
    const powerAura = this.skillManager.getAcquiredSkill('skill_power_aura');
    if (!powerAura || powerAura.level < powerAura.config.maxLevel) {
      this.powerAuraAttackCounter = 0;
      return;
    }

    const triggerEvery = Math.max(1, Math.round(this.getMaxUpgradeValue(powerAura.config, powerAura.level, 'attackPulseEvery') || 8));
    this.powerAuraAttackCounter += 1;
    if (this.powerAuraAttackCounter % triggerEvery !== 0) {
      return;
    }

    const aimX = req.facingX || this.getSkillAimVector(weaponSkill).x;
    const aimY = req.facingY || this.getSkillAimVector(weaponSkill).y;
    this.triggerPowerAuraPulse(aimX, aimY);
    if (weaponSkillLevel >= 1) {
      this.showAbnormalText(this.hero.x, this.hero.y - this.scaleBattleDistance(18), '冲击波!', '#ff8c66');
    }
  }

  private triggerPowerAuraPulse(dirX: number, dirY: number): void {
    const pulseRadius = this.scaleBattleDistance(62);
    const centerX = this.hero.x + dirX * this.scaleBattleDistance(64);
    const centerY = this.hero.y + dirY * this.scaleBattleDistance(64);
    const damage = Math.max(1, Math.round(this.heroSystem.getFinalStats().attack * 0.6));

    this.playHeroProcAura(this.hero.x, this.hero.y, 0xff7e57, this.scaleBattleDistance(26), 4, 160);
    this.playLinearSkillTrace(this.hero.x, this.hero.y, centerX, centerY, 0xff7e57, 5, 140);
    this.playTerminalBurstEffect(centerX, centerY, 0xff7e57, pulseRadius * 0.9);
    const wave = this.add.graphics().setDepth(24);
    wave.lineStyle(4, 0xffb18a, 0.85);
    wave.strokeCircle(centerX, centerY, pulseRadius * 0.68);
    wave.lineStyle(2, 0xfff3de, 0.72);
    wave.strokeCircle(centerX, centerY, pulseRadius * 0.96);
    this.tweens.add({
      targets: wave,
      alpha: 0,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 180,
      onComplete: () => wave.destroy(),
    });

    const activeEnemies = this.enemyGroup.getChildren().filter(child => child.active) as EnemyEntity[];
    for (const enemy of activeEnemies) {
      const dx = enemy.x - centerX;
      const dy = enemy.y - centerY;
      const hitRadius = pulseRadius + enemy.getContactRadius();
      if (dx * dx + dy * dy > hitRadius * hitRadius) {
        continue;
      }
      this.applySkillDamage(enemy, damage, centerX, centerY);
    }
  }

  private tryTriggerGuardianWill(enemy: EnemyEntity): void {
    const guardianWill = this.skillManager.getAcquiredSkill('skill_guardian_will');
    if (!guardianWill || guardianWill.level < guardianWill.config.maxLevel) {
      return;
    }

    const cooldownMs = Math.max(1, Math.round(this.getMaxUpgradeValue(guardianWill.config, guardianWill.level, 'guardCooldownMs') || 6000));
    if (this.time.now < this.guardianWillCooldownUntil) {
      return;
    }
    this.guardianWillCooldownUntil = this.time.now + cooldownMs;

    const radius = this.scaleBattleDistance(this.getMaxUpgradeValue(guardianWill.config, guardianWill.level, 'guardShockwaveRadius') || 90);
    this.playHeroProcAura(this.hero.x, this.hero.y, 0x7ea7ff, radius * 0.42, 6, 260);
    const wave = this.add.graphics().setDepth(24);
    wave.lineStyle(3, 0x90b7ff, 0.88);
    wave.strokeCircle(this.hero.x, this.hero.y, radius);
    wave.fillStyle(0x5a78ff, 0.12);
    wave.fillCircle(this.hero.x, this.hero.y, radius);
    this.tweens.add({
      targets: wave,
      alpha: 0,
      duration: 260,
      onComplete: () => wave.destroy(),
    });

    for (const child of this.enemyGroup.getChildren()) {
      const target = child as EnemyEntity;
      if (!target.active) continue;
      if (!this.isEnemyWithinRadius(target, this.hero.x, this.hero.y, radius)) continue;
      const dx = target.x - this.hero.x;
      const dy = target.y - this.hero.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      target.applyKnockback(dx / len, dy / len, this.scaleBattleDistance(56));
    }

    enemy.setVelocity(0, 0);
    this.showAbnormalText(this.hero.x, this.hero.y, '护体!', '#9fc1ff');
    this.showSkillNameText(guardianWill.config.name, 0x5a78ff);
    this.cameras.main.shake(110, 0.0026);
  }

  private tryTriggerBloodInstinctBerserk(): void {
    const bloodInstinct = this.skillManager.getAcquiredSkill('skill_blood_instinct');
    if (!bloodInstinct || bloodInstinct.level < bloodInstinct.config.maxLevel) {
      return;
    }

    const killWindowMs = Math.max(1, Math.round(this.getMaxUpgradeValue(bloodInstinct.config, bloodInstinct.level, 'berserkKillWindowMs') || 1400));
    const berserkDurationMs = Math.max(1, Math.round(this.getMaxUpgradeValue(bloodInstinct.config, bloodInstinct.level, 'berserkDurationMs') || 2500));
    if (this.time.now <= this.bloodInstinctWindowUntil) {
      this.bloodInstinctBerserkUntil = this.time.now + berserkDurationMs;
      this.playHeroProcAura(this.hero.x, this.hero.y, 0xff5b5b, this.scaleBattleDistance(34), 5, 300);
      this.showAbnormalText(this.hero.x, this.hero.y, '狂热!', '#ff6b6b');
      this.showSkillNameText(bloodInstinct.config.name, 0xaa0000);
      this.cameras.main.shake(120, 0.0028);
    }
    this.bloodInstinctWindowUntil = this.time.now + killWindowMs;
  }

  private tryTriggerManaResonanceEcho(): void {
    const manaResonance = this.skillManager.getAcquiredSkill('skill_mana_resonance');
    if (!manaResonance || manaResonance.level < manaResonance.config.maxLevel) {
      this.manaResonanceCastCounter = 0;
      return;
    }

    const triggerEvery = Math.max(1, Math.round(this.getMaxUpgradeValue(manaResonance.config, manaResonance.level, 'echoTriggerEvery') || 3));
    this.manaResonanceCastCounter += 1;
    if (this.manaResonanceCastCounter % triggerEvery !== 0) {
      return;
    }

    const echoCount = Math.max(1, Math.round(this.getMaxUpgradeValue(manaResonance.config, manaResonance.level, 'echoProjectileCount') || 2));
    const damageFactor = this.getMaxUpgradeValue(manaResonance.config, manaResonance.level, 'echoDamageFactor') || 0.55;
    const damage = Math.max(1, Math.round(this.heroSystem.getFinalStats().attack * damageFactor));
    const speed = this.scaleBattleDistance(420);
    const range = this.scaleBattleDistance(180);

    for (let index = 0; index < echoCount; index++) {
      const nearest = this.getNearestEnemyTarget(this.hero.x + index * 2, this.hero.y + index * 2);
      const dir = nearest
        ? { x: (nearest.x - this.hero.x) / Math.max(1, nearest.distance), y: (nearest.y - this.hero.y) / Math.max(1, nearest.distance) }
        : this.getFacingVector();
      this.playLinearSkillTrace(this.hero.x, this.hero.y, this.hero.x + dir.x * this.scaleBattleDistance(44), this.hero.y + dir.y * this.scaleBattleDistance(44), 0xb794ff, 3, 110);
      this.spawnPlayerProjectile(this.hero.x, this.hero.y, dir.x, dir.y, speed, damage, range, false, 0, 'mana_echo', manaResonance.config.id, manaResonance.level, 'mana_echo');
    }

    this.playHeroProcAura(this.hero.x, this.hero.y, 0xb794ff, this.scaleBattleDistance(24), 4, 200);
    this.showAbnormalText(this.hero.x, this.hero.y - this.scaleBattleDistance(18), '追击法弹!', '#b894ff');
    this.showSkillNameText(manaResonance.config.name, 0x7722cc);
  }

  private tryTriggerLethalPrecisionCritKill(originX: number, originY: number, baseDamage: number): void {
    const lethalPrecision = this.skillManager.getAcquiredSkill('skill_lethal_precision');
    if (!lethalPrecision || lethalPrecision.level < lethalPrecision.config.maxLevel) {
      return;
    }

    const arrowCount = Math.max(1, Math.round(this.getMaxUpgradeValue(lethalPrecision.config, lethalPrecision.level, 'critKillArrowCount') || 1));
    const damageFactor = this.getMaxUpgradeValue(lethalPrecision.config, lethalPrecision.level, 'critKillArrowDamageFactor') || 0.85;
    const pierce = this.getMaxUpgradeValue(lethalPrecision.config, lethalPrecision.level, 'critKillArrowPierce') > 0;
    const spread = arrowCount > 1 ? 18 : 0;
    const angles = this.getSpreadAngles(arrowCount, spread);
    const nearest = this.getNearestEnemyTarget(originX, originY);
    const baseDir = nearest
      ? { x: (nearest.x - originX) / Math.max(1, nearest.distance), y: (nearest.y - originY) / Math.max(1, nearest.distance) }
      : this.getFacingVector();

    for (const angle of angles) {
      const dir = this.rotateVector(baseDir.x, baseDir.y, angle);
      this.playLinearSkillTrace(originX, originY, originX + dir.x * this.scaleBattleDistance(52), originY + dir.y * this.scaleBattleDistance(52), 0x8cff66, 3, 90);
      this.spawnPlayerProjectile(originX, originY, dir.x, dir.y, this.scaleBattleDistance(560), Math.max(1, Math.round(baseDamage * damageFactor)), this.scaleBattleDistance(180), pierce, 0, 'crit_kill_arrow', lethalPrecision.config.id, lethalPrecision.level, 'crit_kill_arrow');
    }

    this.playHeroProcAura(originX, originY, 0x8cff66, this.scaleBattleDistance(20), 3, 160);
    this.showAbnormalText(originX, originY - this.scaleBattleDistance(12), '补射!', '#7ef08d');
  }

  private pruneTimedEnemyMap(timedMap: Map<number, number>): void {
    const now = this.time.now;
    for (const [enemyUid, expiresAt] of timedMap.entries()) {
      if (expiresAt <= now || !this.findEnemyByUid(enemyUid)) {
        timedMap.delete(enemyUid);
      }
    }
  }

  private processQueuedFallHarvests(): void {
    if (this.queuedFallHarvests.size === 0) {
      return;
    }

    const harvest = this.skillManager.getAcquiredSkill('skill_fall_harvest');
    if (!harvest) {
      this.queuedFallHarvests.clear();
      return;
    }

    const now = this.time.now;
    for (const [enemyUid, pending] of Array.from(this.queuedFallHarvests.entries())) {
      if (pending.triggerAt > now) {
        continue;
      }

      this.queuedFallHarvests.delete(enemyUid);
      const target = this.findEnemyByUid(enemyUid);
      this.triggerFallHarvestStrike(harvest, target, pending.x, pending.y);
    }
  }

  private handlePassiveAbnormalTrigger(enemy: EnemyEntity, stateId: string, dirX: number, dirY: number): void {
    switch (stateId) {
      case 'float':
        this.tryPrimeSkySeal(enemy);
        break;
      case 'knockback':
        this.tryTriggerRepelResonance(enemy, dirX, dirY);
        break;
      case 'knockdown':
        this.tryQueueFallHarvest(enemy);
        break;
      default:
        break;
    }
  }

  private tryPrimeSkySeal(enemy: EnemyEntity): void {
    const skySeal = this.skillManager.getAcquiredSkill('skill_sky_seal');
    if (!skySeal) {
      this.skySealMarks.delete(enemy.runtimeData.uid);
      return;
    }

    const markDuration = skySeal.config.duration + this.getUpgradeValue(skySeal.config, skySeal.level, 'markDuration');
    const expiresAt = this.time.now + Math.max(200, Math.round(markDuration * 1000));
    this.skySealMarks.set(enemy.runtimeData.uid, expiresAt);

    const ringRadius = this.scaleBattleDistance(Math.max(20, skySeal.config.radius * 0.3));
    const ring = this.add.graphics().setDepth(24);
    ring.lineStyle(2, 0xbfefff, 0.9);
    ring.strokeCircle(enemy.x, enemy.y, ringRadius);
    ring.fillStyle(0xbfefff, 0.08);
    ring.fillCircle(enemy.x, enemy.y, ringRadius * 0.92);
    this.tweens.add({
      targets: ring,
      alpha: 0,
      duration: 220,
      onComplete: () => ring.destroy(),
    });
    this.showAbnormalText(enemy.x, enemy.y - this.scaleBattleDistance(12), '印记', '#bfefff');
  }

  private tryTriggerSkySealFollowUp(enemy: EnemyEntity): void {
    const expiresAt = this.skySealMarks.get(enemy.runtimeData.uid);
    if (!expiresAt) {
      return;
    }

    this.skySealMarks.delete(enemy.runtimeData.uid);
    if (expiresAt <= this.time.now) {
      return;
    }

    const skySeal = this.skillManager.getAcquiredSkill('skill_sky_seal');
    if (!skySeal) {
      return;
    }

    const damageFactor = this.skillManager.getEffectValue(skySeal) + this.getUpgradeValue(skySeal.config, skySeal.level, 'markDamageFactor');
    const damage = Math.max(1, Math.round(this.heroSystem.getFinalStats().attack * damageFactor));
    const procColor = 0xbfefff;

    this.playLinearSkillTrace(this.hero.x, this.hero.y, enemy.x, enemy.y, procColor, 3, 110);
    this.playTerminalBurstEffect(enemy.x, enemy.y, procColor, this.scaleBattleDistance(28));
    this.playHeroProcAura(enemy.x, enemy.y, procColor, this.scaleBattleDistance(16), 3, 150);

    if (enemy.active && enemy.getHpPercent() > 0) {
      this.applySkillDamage(enemy, damage, this.hero.x, this.hero.y);
    }

    const echoCount = Math.max(0, Math.round(this.getMaxUpgradeValue(skySeal.config, skySeal.level, 'echoProjectileCount') || 0));
    if (echoCount > 0) {
      const echoDamageFactor = this.getMaxUpgradeValue(skySeal.config, skySeal.level, 'echoDamageFactor') || 0.6;
      const echoDamage = Math.max(1, Math.round(damage * echoDamageFactor));
      const searchRadius = this.scaleBattleDistance(Math.max(skySeal.config.radius, 120));
      const echoTargets = this.getNearestEnemies(enemy.x, enemy.y, echoCount + 1, searchRadius)
        .filter(target => target.runtimeData.uid !== enemy.runtimeData.uid)
        .slice(0, echoCount);

      for (const target of echoTargets) {
        this.playLinearSkillTrace(enemy.x, enemy.y, target.x, target.y, procColor, 2, 100);
        this.applySkillDamage(target, echoDamage, enemy.x, enemy.y);
      }
    }

    this.showAbnormalText(enemy.x, enemy.y - this.scaleBattleDistance(18), '追击!', '#bfefff');
  }

  private tryTriggerRepelResonance(enemy: EnemyEntity, dirX: number, dirY: number): void {
    const resonance = this.skillManager.getAcquiredSkill('skill_repel_resonance');
    if (!resonance) {
      this.repelResonancePrimedUntil.delete(enemy.runtimeData.uid);
      return;
    }

    const dirLength = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
    const normX = dirX / dirLength;
    const normY = dirY / dirLength;
    const now = this.time.now;
    const hadPrime = (this.repelResonancePrimedUntil.get(enemy.runtimeData.uid) || 0) > now;
    this.repelResonancePrimedUntil.delete(enemy.runtimeData.uid);

    const shockwaveWidth = this.scaleBattleDistance(resonance.config.radius + this.getUpgradeValue(resonance.config, resonance.level, 'shockwaveWidth'));
    const shockwaveLength = this.scaleBattleDistance(resonance.config.radius + this.getUpgradeValue(resonance.config, resonance.level, 'shockwaveLength'));
    const damage = Math.max(1, Math.round(this.heroSystem.getFinalStats().attack * this.skillManager.getEffectValue(resonance)));
    const startX = enemy.x;
    const startY = enemy.y;
    const endX = startX + normX * shockwaveLength;
    const endY = startY + normY * shockwaveLength;
    const traceWidth = Math.max(3, shockwaveWidth * 0.1);
    const hasReturnSweep = this.getMaxUpgradeValue(resonance.config, resonance.level, 'returnSweepCount') > 0;

    this.playLinearSkillTrace(startX, startY, endX, endY, 0xf8d07a, traceWidth, 130);
    this.playHeroProcAura(startX, startY, 0xf8d07a, shockwaveWidth * 0.18, 3, 150);

    let hitEnemy = false;
    for (const child of this.enemyGroup.getChildren()) {
      const target = child as EnemyEntity;
      if (!target.active || target.runtimeData.uid === enemy.runtimeData.uid) continue;
      if (!this.isEnemyInsideDashPath(target, startX, startY, endX, endY, shockwaveWidth)) continue;
      hitEnemy = true;
      this.applySkillDamage(target, damage, startX, startY);
      if (hasReturnSweep) {
        this.repelResonancePrimedUntil.set(target.runtimeData.uid, now + 1800);
      }
    }

    if (hadPrime && hasReturnSweep) {
      this.triggerRepelResonanceReturnSweep(resonance, startX, startY, -normX, -normY, damage);
      hitEnemy = true;
    }

    if (hitEnemy) {
      this.showAbnormalText(startX, startY - this.scaleBattleDistance(14), '共振!', '#f8d07a');
    }
  }

  private triggerRepelResonanceReturnSweep(
    resonance: import('../systems/combat/SkillManager').AcquiredSkill,
    originX: number,
    originY: number,
    dirX: number,
    dirY: number,
    baseDamage: number,
  ): void {
    const sweepRadius = this.scaleBattleDistance(Math.max(resonance.config.radius, 90));
    const coneDeg = resonance.config.coneAngleDeg || 36;
    const dotThreshold = Math.cos((coneDeg * Math.PI) / 360);
    const damage = Math.max(1, Math.round(baseDamage * (this.getMaxUpgradeValue(resonance.config, resonance.level, 'returnSweepDamageFactor') || 0.55)));
    const traceLength = this.scaleBattleDistance(86);

    for (const angle of this.getSpreadAngles(3, coneDeg)) {
      const dir = this.rotateVector(dirX, dirY, angle);
      this.playLinearSkillTrace(originX, originY, originX + dir.x * traceLength, originY + dir.y * traceLength, 0xffdd97, 3, 120);
    }
    this.playHeroProcAura(originX, originY, 0xffdd97, this.scaleBattleDistance(18), 4, 160);

    for (const target of this.getEnemiesWithinRadius(originX, originY, sweepRadius)) {
      const dx = target.x - originX;
      const dy = target.y - originY;
      const distance = Math.sqrt(dx * dx + dy * dy) || 1;
      if ((dx * dirX + dy * dirY) / distance < dotThreshold) {
        continue;
      }
      this.applySkillDamage(target, damage, originX, originY);
    }

    this.showAbnormalText(originX, originY - this.scaleBattleDistance(18), '回冲!', '#ffdd97');
  }

  private tryQueueFallHarvest(enemy: EnemyEntity): void {
    const harvest = this.skillManager.getAcquiredSkill('skill_fall_harvest');
    if (!harvest) {
      this.queuedFallHarvests.delete(enemy.runtimeData.uid);
      return;
    }

    const delayMs = Math.max(120, Math.round(harvest.config.duration * 1000));
    this.queuedFallHarvests.set(enemy.runtimeData.uid, {
      triggerAt: this.time.now + delayMs,
      x: enemy.x,
      y: enemy.y,
    });

    const markRadius = this.scaleBattleDistance(Math.max(18, harvest.config.radius * 0.35));
    const mark = this.add.graphics().setDepth(23);
    mark.lineStyle(2, 0xd8dde6, 0.78);
    mark.strokeCircle(enemy.x, enemy.y, markRadius);
    mark.lineBetween(enemy.x - markRadius * 0.7, enemy.y - markRadius * 0.7, enemy.x + markRadius * 0.7, enemy.y + markRadius * 0.7);
    this.tweens.add({
      targets: mark,
      alpha: 0,
      duration: delayMs,
      onComplete: () => mark.destroy(),
    });
  }

  private triggerFallHarvestStrike(
    harvest: import('../systems/combat/SkillManager').AcquiredSkill,
    enemy: EnemyEntity | null,
    fallbackX: number,
    fallbackY: number,
  ): void {
    const impactX = enemy?.active ? enemy.x : fallbackX;
    const impactY = enemy?.active ? enemy.y : fallbackY;
    const radius = this.scaleBattleDistance(harvest.config.radius + this.getUpgradeValue(harvest.config, harvest.level, 'radius'));
    const damage = Math.max(1, Math.round(this.heroSystem.getFinalStats().attack * this.skillManager.getEffectValue(harvest)));
    const slash = this.add.graphics().setDepth(24);
    slash.lineStyle(4, 0xd8dde6, 0.9);
    slash.lineBetween(impactX, impactY - radius, impactX, impactY + radius);
    this.tweens.add({
      targets: slash,
      alpha: 0,
      duration: 130,
      onComplete: () => slash.destroy(),
    });
    this.playTerminalBurstEffect(impactX, impactY, 0xd8dde6, radius * 0.7);
    this.cameras.main.shake(harvest.config.impactShakeDuration || 95, harvest.config.impactShakeIntensity || 0.0028);

    let killedByHarvest = false;
    for (const target of this.getEnemiesWithinRadius(impactX, impactY, radius)) {
      const wasAlive = target.active && target.getHpPercent() > 0;
      this.applySkillDamage(target, damage, impactX, impactY);
      if (wasAlive && (!target.active || target.getHpPercent() <= 0)) {
        killedByHarvest = true;
      }
    }

    if (killedByHarvest && this.getMaxUpgradeValue(harvest.config, harvest.level, 'followupProjectileCount') > 0) {
      this.triggerFallHarvestChase(harvest, impactX, impactY, damage);
    }

    this.showAbnormalText(impactX, impactY - this.scaleBattleDistance(16), '收割!', '#d8dde6');
  }

  private triggerFallHarvestChase(
    harvest: import('../systems/combat/SkillManager').AcquiredSkill,
    originX: number,
    originY: number,
    baseDamage: number,
  ): void {
    const dir = this.getFacingVector();
    const chaseDistance = this.scaleBattleDistance(126);
    const chaseWidth = this.scaleBattleDistance(Math.max(42, harvest.config.radius * 0.9));
    const chaseDamage = Math.max(1, Math.round(baseDamage * (this.getMaxUpgradeValue(harvest.config, harvest.level, 'followupDamageFactor') || 0.7)));
    const endX = originX + dir.x * chaseDistance;
    const endY = originY + dir.y * chaseDistance;

    this.playLinearSkillTrace(originX, originY, endX, endY, 0xe8edf5, 4, 130);
    for (const child of this.enemyGroup.getChildren()) {
      const target = child as EnemyEntity;
      if (!target.active) continue;
      if (!this.isEnemyInsideDashPath(target, originX, originY, endX, endY, chaseWidth)) continue;
      this.applySkillDamage(target, chaseDamage, originX, originY);
    }
    this.showAbnormalText(originX, originY - this.scaleBattleDistance(24), '追斩!', '#eef3ff');
  }

  private rotateVector(x: number, y: number, degrees: number): { x: number; y: number } {
    const radians = PMath.DegToRad(degrees);
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return {
      x: x * cos - y * sin,
      y: x * sin + y * cos,
    };
  }

  private getSpreadAngles(count: number, totalSpreadDeg: number): number[] {
    if (count <= 1) {
      return [0];
    }

    const start = -totalSpreadDeg / 2;
    const step = totalSpreadDeg / (count - 1);
    return Array.from({ length: count }, (_, index) => start + step * index);
  }

  private spawnPlayerSwing(cone: MeleeConeGeometry, damage: number, skillId: string): void {
    const swing = this.swingGroup.getFirstDead(false) as MeleeSwing | null;
    if (!swing) {
      return;
    }

    swing.swing(cone, damage, skillId);
  }

  private spawnPlayerProjectile(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    speed: number,
    damage: number,
    maxRange: number,
    pierce: boolean,
    aoeRadius: number,
    attackType: string,
    skillId: string,
    skillLevel: number,
    variant: string = '',
  ): void {
    const projectile = this.projectileGroup.getFirstDead(false) as Projectile | null;
    if (!projectile) {
      return;
    }

    projectile.fire(
      x,
      y,
      dirX,
      dirY,
      speed,
      damage,
      maxRange,
      pierce,
      aoeRadius,
      attackType,
      skillId,
      null,
      skillLevel,
      variant,
    );
  }

  private executeAttack(req: AttackRequest): void {
    const skill = this.skillManager.getSkill(req.skillId);
    switch (req.skillId) {
      case 'skill_weapon_sword_shield':
        this.executeSwordShieldAttack(req, skill);
        return;
      case 'skill_weapon_greatsword':
        this.executeGreatswordAttack(req, skill);
        return;
      case 'skill_weapon_staff':
        this.executeStaffAttack(req, skill);
        return;
      case 'skill_weapon_tome':
        this.executeTomeAttack(req, skill);
        return;
      case 'skill_weapon_crossbow':
        this.executeCrossbowAttack(req, skill);
        return;
      case 'skill_weapon_longbow':
        this.executeLongbowAttack(req, skill);
        return;
      default:
        break;
    }

    if (req.rangeType === 'melee') {
      const cone = this.createPlayerMeleeCone(req.facingX, req.facingY, this.scaleBattleDistance(req.aoeRadius), 136);
      this.spawnPlayerSwing(
        cone,
        req.damage,
        req.skillId,
      );
    } else {
      for (let i = 0; i < req.projectileCount; i++) {
        this.spawnPlayerProjectile(
          req.originX,
          req.originY,
          req.facingX,
          req.facingY,
          this.scaleBattleDistance(req.projectileSpeed),
          req.damage,
          this.scaleBattleDistance(req.attackRange),
          req.projectilePierce,
          this.scaleBattleDistance(req.aoeRadius),
          req.attackType,
          req.skillId,
          req.skillLevel,
        );
      }
    }
  }

  private executeSwordShieldAttack(req: AttackRequest, skill: SkillRow | null): void {
    const { radius, arcDegrees, color } = this.getSwordShieldAttackProfile(skill, req.skillLevel, req.attackRange);
    const slashAngles = [-34, 34];
    const slashArc = Math.max(20, Math.round(arcDegrees * 0.3));
    const slashDamage = Math.max(1, Math.round(req.damage * 0.62));
    for (const slashAngle of slashAngles) {
      const slashDir = this.rotateVector(req.facingX, req.facingY, slashAngle);
      const cone = this.createPlayerMeleeCone(slashDir.x, slashDir.y, radius, slashArc);
      this.playWeaponSwingWake(cone, color, 105, false);
      this.playWeaponMuzzleFlash(req.originX, req.originY, slashDir.x, slashDir.y, color, this.scaleBattleDistance(26), 2.5, 80);
      this.spawnPlayerSwing(cone, slashDamage, req.skillId);
    }

    const comboHits = Math.max(1, this.getMaxUpgradeValue(skill, req.skillLevel, 'comboHits') || 1);
    if (comboHits > 1) {
      const comboInterval = Math.max(60, this.getMaxUpgradeValue(skill, req.skillLevel, 'comboIntervalMs') || 120);
      this.time.delayedCall(comboInterval, () => {
        for (const slashAngle of [40, -40]) {
          const comboDir = this.rotateVector(req.facingX, req.facingY, slashAngle);
          const comboCone = this.createPlayerMeleeCone(comboDir.x, comboDir.y, radius * 1.02, slashArc + 2);
          this.playWeaponSwingWake(comboCone, color, 92, true);
          this.playWeaponMuzzleFlash(req.originX, req.originY, comboDir.x, comboDir.y, color, this.scaleBattleDistance(28), 2.5, 72);
          this.spawnPlayerSwing(comboCone, Math.round(req.damage * 0.46), req.skillId);
        }
      });
    }
  }

  private executeGreatswordAttack(req: AttackRequest, skill: SkillRow | null): void {
    const { radius, arcDegrees } = this.getGreatswordAttackProfile(skill, req.skillLevel, req.attackRange);
    const cone = this.createPlayerMeleeCone(req.facingX, req.facingY, radius, arcDegrees);
    this.playChargeLockFlash(cone, skill, true);
    this.playWeaponSwingWake(cone, 0xe35a30, 150, true);
    this.playWeaponMuzzleFlash(req.originX, req.originY, req.facingX, req.facingY, 0xf0673a, this.scaleBattleDistance(34), 5.5, 115);
    this.spawnPlayerSwing(cone, req.damage, req.skillId);
    const impactX = req.originX + req.facingX * radius * 0.78;
    const impactY = req.originY + req.facingY * radius * 0.78;
    this.executeGreatswordMagmaRift(
      skill,
      impactX,
      impactY,
      req.facingX,
      req.facingY,
      radius * 0.44,
      Math.max(1, Math.round(req.damage * 0.22)),
    );

    if (this.getMaxUpgradeValue(skill, req.skillLevel, 'aftershockHits') > 0) {
      const factor = this.getMaxUpgradeValue(skill, req.skillLevel, 'aftershockDamageFactor') || 0.7;
      this.time.delayedCall(110, () => {
        this.executeGreatswordAftershock(req, skill, Math.round(req.damage * factor), radius * 1.08);
      });
    }
  }

  private executeStaffAttack(req: AttackRequest, skill: SkillRow | null): void {
    const aoeRadius = this.scaleBattleDistance((skill?.radius || req.aoeRadius) + this.getUpgradeValue(skill, req.skillLevel, 'blastRadius'));
    const color = parseInt(skill?.color || '8d5bff', 16) || 0x8d5bff;
    this.playWeaponMuzzleFlash(req.originX, req.originY, req.facingX, req.facingY, color, this.scaleBattleDistance(42), 4, 120);
    this.spawnPlayerProjectile(
      req.originX,
      req.originY,
      req.facingX,
      req.facingY,
      this.scaleBattleDistance(skill?.projectileSpeed || req.projectileSpeed),
      req.damage,
      this.scaleBattleDistance(req.attackRange),
      false,
      aoeRadius,
      req.attackType,
      req.skillId,
      req.skillLevel,
    );
  }

  private executeTomeAttack(req: AttackRequest, skill: SkillRow | null): void {
    const beamLength = this.scaleBattleDistance(req.attackRange + this.getUpgradeValue(skill, req.skillLevel, 'beamLength'));
    const beamWidth = this.scaleBattleDistance(18 + this.getUpgradeValue(skill, req.skillLevel, 'beamWidth'));
    this.playTomeBeamTrace(req.originX, req.originY, req.facingX, req.facingY, beamLength, beamWidth, parseInt(skill?.color || '37b6ff', 16) || 0x37b6ff, false);
    this.spawnPlayerProjectile(req.originX, req.originY, req.facingX, req.facingY, this.scaleBattleDistance(760), req.damage, beamLength, true, beamWidth, req.attackType, req.skillId, req.skillLevel);

    const forkCount = Math.round(this.getMaxUpgradeValue(skill, req.skillLevel, 'forkBeamCount'));
    if (forkCount > 0) {
      const forkAngle = this.getMaxUpgradeValue(skill, req.skillLevel, 'forkBeamAngleDeg') || 24;
      const forkDamageFactor = this.getMaxUpgradeValue(skill, req.skillLevel, 'forkBeamDamageFactor') || 0.6;
      for (let index = 0; index < forkCount; index++) {
        const angle = index === 0 ? -forkAngle : forkAngle;
        const dir = this.rotateVector(req.facingX, req.facingY, angle);
        this.playTomeBeamTrace(req.originX, req.originY, dir.x, dir.y, beamLength * 0.7, beamWidth * 0.82, parseInt(skill?.color || '37b6ff', 16) || 0x37b6ff, true);
        this.spawnPlayerProjectile(req.originX, req.originY, dir.x, dir.y, this.scaleBattleDistance(760), Math.round(req.damage * forkDamageFactor), beamLength * 0.7, true, beamWidth * 0.82, req.attackType, req.skillId, req.skillLevel, 'tome_fork');
      }
    }
  }

  private executeCrossbowAttack(req: AttackRequest, skill: SkillRow | null): void {
    const pierceCount = Math.max(1, Math.round(this.getMaxUpgradeValue(skill, req.skillLevel, 'pierceCount') || 1));
    const sideCount = Math.round(this.getMaxUpgradeValue(skill, req.skillLevel, 'sideProjectileCount'));
    const sideAngle = this.getMaxUpgradeValue(skill, req.skillLevel, 'sideProjectileAngleDeg') || 15;
    const projectileTotal = sideCount > 0 ? sideCount + 1 : 1;
    const color = parseInt(skill?.color || '5fd068', 16) || 0x5fd068;

    for (let index = 0; index < projectileTotal; index++) {
      let dir = { x: req.facingX, y: req.facingY };
      if (projectileTotal === 3) {
        dir = index === 0
          ? this.rotateVector(req.facingX, req.facingY, -sideAngle)
          : index === 1
            ? { x: req.facingX, y: req.facingY }
            : this.rotateVector(req.facingX, req.facingY, sideAngle);
      }

          this.playWeaponMuzzleFlash(req.originX, req.originY, dir.x, dir.y, color, this.scaleBattleDistance(projectileTotal > 1 ? 40 : 34), 3, 95);

      this.spawnPlayerProjectile(
        req.originX,
        req.originY,
        dir.x,
        dir.y,
        this.scaleBattleDistance(req.projectileSpeed),
        req.damage,
        this.scaleBattleDistance(req.attackRange + pierceCount * 26),
        true,
        0,
        req.attackType,
        req.skillId,
        req.skillLevel,
      );
    }
  }

  private executeLongbowAttack(req: AttackRequest, skill: SkillRow | null): void {
    const chargeFactor = 1 + this.getUpgradeValue(skill, req.skillLevel, 'chargeDamageFactor');
    const pierceDistance = this.scaleBattleDistance(req.attackRange + this.getUpgradeValue(skill, req.skillLevel, 'pierceDistance'));
    const color = parseInt(skill?.color || 'f0d36a', 16) || 0xf0d36a;
    this.playCircularCastSigil(req.originX, req.originY, color, this.scaleBattleDistance(20), 150);
    this.playWeaponMuzzleFlash(req.originX, req.originY, req.facingX, req.facingY, color, this.scaleBattleDistance(52), 4, 140);
    this.spawnPlayerProjectile(
      req.originX,
      req.originY,
      req.facingX,
      req.facingY,
      this.scaleBattleDistance(req.projectileSpeed),
      Math.round(req.damage * chargeFactor),
      pierceDistance,
      true,
      0,
      req.attackType,
      req.skillId,
      req.skillLevel,
    );
  }

  private executeGreatswordAftershock(req: AttackRequest, skill: SkillRow | null, damage: number, radius: number): void {
    const waveLength = radius * 1.3;
    const endX = req.originX + req.facingX * waveLength;
    const endY = req.originY + req.facingY * waveLength;
    const waveWidth = Math.max(scaleBattle(28), radius * 0.42);
    const color = parseInt(skill?.color || 'c98b2c', 16) || 0xc98b2c;
    const shockwave = this.add.graphics().setDepth(24);
    shockwave.lineStyle(4, color, 0.82);
    shockwave.beginPath();
    shockwave.moveTo(req.originX, req.originY);
    shockwave.lineTo(endX, endY);
    shockwave.strokePath();
    shockwave.fillStyle(color, 0.16);
    shockwave.fillCircle(endX, endY, waveWidth * 0.58);
    this.tweens.add({
      targets: shockwave,
      alpha: 0,
      duration: 180,
      onComplete: () => shockwave.destroy(),
    });

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      if (!this.isEnemyInsideDashPath(enemy, req.originX, req.originY, endX, endY, waveWidth)) continue;
      this.applySkillDamage(enemy, damage, endX, endY, skill, true);
    }
    this.cameras.main.shake(skill?.impactShakeDuration || 130, (skill?.impactShakeIntensity || 0.0032) * 0.72);
  }

  private executeGreatswordMagmaRift(
    skill: SkillRow | null,
    centerX: number,
    centerY: number,
    facingX: number,
    facingY: number,
    radius: number,
    damagePerPulse: number,
  ): void {
    const durationMs = 1000;
    const pulseCount = 4;
    const graphics = this.add.graphics().setDepth(23);
    const coreColor = 0xe5422b;
    const rimColor = 0xff8b4d;
    const directionAngle = Math.atan2(facingY, facingX);
    const ridgeProfile = [-0.94, -0.68, -0.38, -0.14, 0.08, 0.34, 0.58, 0.82, 1];
    const upperOffsets = [0.12, 0.22, 0.1, 0.3, 0.18, 0.28, 0.12, 0.2, 0.08];
    const lowerOffsets = [0.1, 0.24, 0.16, 0.32, 0.2, 0.26, 0.14, 0.22, 0.1];

    const getRiftEdgePoint = (t: number, offset: number, scale: number, sign: 1 | -1) => {
      const absT = Math.abs(t);
      const width = radius * (0.16 + (1 - absT * 0.82) * 0.34 + offset * 0.09) * scale;
      return {
        x: t * radius * 1.52 * scale,
        y: sign * width,
      };
    };

    const drawClosedRiftShape = (alpha: number, scale: number) => {
      const upper = ridgeProfile.map((t, index) => getRiftEdgePoint(t, upperOffsets[index], scale, -1));
      const lower = ridgeProfile.map((t, index) => getRiftEdgePoint(t, lowerOffsets[index], scale, 1));

      graphics.fillStyle(0x42100b, 0.3 * alpha);
      graphics.beginPath();
      graphics.moveTo(upper[0].x, upper[0].y);
      for (let index = 1; index < upper.length; index++) {
        graphics.lineTo(upper[index].x, upper[index].y);
      }
      for (let index = lower.length - 1; index >= 0; index--) {
        graphics.lineTo(lower[index].x, lower[index].y);
      }
      graphics.closePath();
      graphics.fillPath();

      graphics.lineStyle(scaleBattle(3), rimColor, 0.56 * alpha);
      graphics.beginPath();
      graphics.moveTo(upper[0].x, upper[0].y);
      for (let index = 1; index < upper.length; index++) {
        graphics.lineTo(upper[index].x, upper[index].y);
      }
      graphics.strokePath();
      graphics.beginPath();
      graphics.moveTo(lower[0].x, lower[0].y);
      for (let index = 1; index < lower.length; index++) {
        graphics.lineTo(lower[index].x, lower[index].y);
      }
      graphics.strokePath();

      graphics.fillStyle(coreColor, 0.24 * alpha);
      graphics.beginPath();
      graphics.moveTo(-radius * 1.18 * scale, -radius * 0.18 * scale);
      graphics.lineTo(-radius * 0.76 * scale, -radius * 0.28 * scale);
      graphics.lineTo(-radius * 0.22 * scale, -radius * 0.1 * scale);
      graphics.lineTo(radius * 0.24 * scale, radius * 0.14 * scale);
      graphics.lineTo(radius * 0.84 * scale, radius * 0.22 * scale);
      graphics.lineTo(radius * 1.18 * scale, radius * 0.08 * scale);
      graphics.lineTo(radius * 0.82 * scale, -radius * 0.12 * scale);
      graphics.lineTo(radius * 0.18 * scale, -radius * 0.22 * scale);
      graphics.lineTo(-radius * 0.34 * scale, radius * 0.06 * scale);
      graphics.lineTo(-radius * 0.92 * scale, radius * 0.14 * scale);
      graphics.closePath();
      graphics.fillPath();

      graphics.fillStyle(0xffb06d, 0.16 * alpha);
      graphics.beginPath();
      graphics.moveTo(-radius * 0.88 * scale, -radius * 0.06 * scale);
      graphics.lineTo(-radius * 0.4 * scale, -radius * 0.14 * scale);
      graphics.lineTo(radius * 0.1 * scale, radius * 0.04 * scale);
      graphics.lineTo(radius * 0.62 * scale, radius * 0.12 * scale);
      graphics.lineTo(radius * 0.86 * scale, radius * 0.02 * scale);
      graphics.lineTo(radius * 0.36 * scale, -radius * 0.08 * scale);
      graphics.lineTo(-radius * 0.2 * scale, radius * 0.02 * scale);
      graphics.closePath();
      graphics.fillPath();

      const ruptureX = radius * 1.08 * scale;
      const ruptureY = radius * 0.02 * scale;
      graphics.fillStyle(0xffd39a, 0.2 * alpha);
      graphics.fillEllipse(ruptureX, ruptureY, radius * 0.34 * scale, radius * 0.22 * scale);
      graphics.fillStyle(0xffa05a, 0.28 * alpha);
      graphics.fillEllipse(ruptureX, ruptureY, radius * 0.2 * scale, radius * 0.12 * scale);
      graphics.lineStyle(scaleBattle(2.8), 0xfff1cf, 0.78 * alpha);
      graphics.beginPath();
      graphics.moveTo(ruptureX - radius * 0.18 * scale, ruptureY - radius * 0.04 * scale);
      graphics.lineTo(ruptureX + radius * 0.12 * scale, ruptureY - radius * 0.14 * scale);
      graphics.lineTo(ruptureX + radius * 0.26 * scale, ruptureY);
      graphics.lineTo(ruptureX + radius * 0.08 * scale, ruptureY + radius * 0.16 * scale);
      graphics.lineTo(ruptureX - radius * 0.14 * scale, ruptureY + radius * 0.08 * scale);
      graphics.closePath();
      graphics.strokePath();
      graphics.lineStyle(scaleBattle(2), 0xffc16e, 0.62 * alpha);
      graphics.beginPath();
      graphics.moveTo(ruptureX - radius * 0.08 * scale, ruptureY);
      graphics.lineTo(ruptureX + radius * 0.34 * scale, ruptureY);
      graphics.strokePath();
    };

    const drawCrackVeins = (alpha: number, scale: number, bright: boolean) => {
      const veinColor = bright ? 0xffd27d : rimColor;
      const veinAlpha = bright ? 0.42 * alpha : 0.28 * alpha;
      const width = bright ? scaleBattle(2.2) : scaleBattle(1.6);
      const veins = [
        [
          { x: -1.02, y: -0.04 },
          { x: -0.68, y: -0.18 },
          { x: -0.24, y: 0.02 },
          { x: 0.18, y: -0.08 },
          { x: 0.72, y: 0.12 },
          { x: 1.02, y: 0.02 },
        ],
        [
          { x: -0.76, y: 0.24 },
          { x: -0.38, y: 0.08 },
          { x: 0.02, y: 0.2 },
          { x: 0.42, y: 0.04 },
          { x: 0.84, y: 0.22 },
        ],
        [
          { x: -0.62, y: -0.28 },
          { x: -0.16, y: -0.1 },
          { x: 0.28, y: -0.24 },
          { x: 0.64, y: -0.06 },
        ],
      ];

      for (const vein of veins) {
        graphics.lineStyle(width, veinColor, veinAlpha);
        graphics.beginPath();
        graphics.moveTo(vein[0].x * radius * scale, vein[0].y * radius * scale);
        for (let index = 1; index < vein.length; index++) {
          graphics.lineTo(vein[index].x * radius * scale, vein[index].y * radius * scale);
        }
        graphics.strokePath();
      }
    };

    const redraw = (alpha: number, scale: number) => {
      graphics.clear();
      graphics.setPosition(centerX, centerY);
      graphics.setRotation(directionAngle);
      drawClosedRiftShape(alpha, scale);
      drawCrackVeins(alpha, scale, false);
      drawCrackVeins(alpha, scale * 0.96, true);
    };

    redraw(1, 1);
    this.tweens.add({
      targets: { alpha: 1, scale: 1 },
      alpha: 0,
      scale: 1.08,
      duration: durationMs,
      onUpdate: tween => {
        const target = tween.targets[0] as { alpha: number; scale: number };
        redraw(target.alpha, target.scale);
      },
      onComplete: () => graphics.destroy(),
    });

    for (let pulseIndex = 0; pulseIndex < pulseCount; pulseIndex++) {
      const delay = Math.round((durationMs / pulseCount) * pulseIndex);
      this.time.delayedCall(delay, () => {
        const pulse = this.add.graphics().setDepth(24);
        const pulseAlpha = 1 - pulseIndex / (pulseCount + 1);
        pulse.setPosition(centerX, centerY);
        pulse.setRotation(directionAngle);
        pulse.lineStyle(scaleBattle(2.4), rimColor, 0.54 * pulseAlpha);
        pulse.beginPath();
        pulse.moveTo(-radius * 0.98, -radius * 0.06);
        pulse.lineTo(-radius * 0.62, -radius * 0.2);
        pulse.lineTo(-radius * 0.18, -radius * 0.04);
        pulse.lineTo(radius * 0.26, -radius * 0.18);
        pulse.lineTo(radius * 0.76, radius * 0.08);
        pulse.lineTo(radius * 1.02, radius * 0.02);
        pulse.strokePath();
        pulse.lineStyle(scaleBattle(1.8), 0xffc16e, 0.42 * pulseAlpha);
        pulse.beginPath();
        pulse.moveTo(-radius * 0.82, radius * 0.12);
        pulse.lineTo(-radius * 0.3, radius * 0.02);
        pulse.lineTo(radius * 0.16, radius * 0.16);
        pulse.lineTo(radius * 0.64, radius * 0.04);
        pulse.strokePath();
        pulse.fillStyle(coreColor, 0.1 * pulseAlpha);
        pulse.fillEllipse(0, 0, radius * 1.4, radius * 0.46);
        pulse.fillStyle(0xffd39a, 0.18 * pulseAlpha);
        pulse.fillEllipse(radius * 1.02, 0, radius * 0.24, radius * 0.14);
        pulse.lineStyle(scaleBattle(2), 0xffefcf, 0.54 * pulseAlpha);
        pulse.beginPath();
        pulse.moveTo(radius * 0.86, -radius * 0.06);
        pulse.lineTo(radius * 1.16, 0);
        pulse.lineTo(radius * 0.92, radius * 0.1);
        pulse.strokePath();
        this.tweens.add({
          targets: pulse,
          alpha: 0,
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 180,
          onComplete: () => pulse.destroy(),
        });

        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          const dx = enemy.x - centerX;
          const dy = enemy.y - centerY;
          const localX = dx * Math.cos(directionAngle) + dy * Math.sin(directionAngle);
          const localY = -dx * Math.sin(directionAngle) + dy * Math.cos(directionAngle);
          const normalized = (localX * localX) / Math.pow(radius * 0.98, 2) + (localY * localY) / Math.pow(radius * 0.5, 2);
          if (normalized > 1.2) continue;
          this.applySkillDamage(enemy, damagePerPulse, centerX, centerY, skill, pulseIndex === pulseCount - 1);
        }
      });
    }
  }

  private playTomeBeamTrace(
    startX: number,
    startY: number,
    dirX: number,
    dirY: number,
    length: number,
    width: number,
    color: number,
    isFork: boolean,
  ): void {
    const beam = this.add.graphics().setDepth(24);
    const endX = startX + dirX * length;
    const endY = startY + dirY * length;
    beam.fillStyle(color, isFork ? 0.14 : 0.2);
    beam.fillCircle(startX, startY, width * (isFork ? 0.22 : 0.3));
    beam.lineStyle(Math.max(2, width * 0.42), color, isFork ? 0.42 : 0.52);
    beam.beginPath();
    beam.moveTo(startX, startY);
    beam.lineTo(endX, endY);
    beam.strokePath();
    beam.lineStyle(Math.max(2, width * 0.2), 0xf2fbff, isFork ? 0.72 : 0.86);
    beam.beginPath();
    beam.moveTo(startX, startY);
    beam.lineTo(endX, endY);
    beam.strokePath();
    beam.fillStyle(color, isFork ? 0.12 : 0.16);
    beam.fillCircle(endX, endY, width * (isFork ? 0.38 : 0.45));
    if (!isFork) {
      beam.lineStyle(Math.max(1.5, width * 0.16), 0xf7fcff, 0.72);
      beam.strokeCircle(endX, endY, width * 0.72);
    }
    this.tweens.add({
      targets: beam,
      alpha: 0,
      duration: isFork ? 110 : 140,
      onComplete: () => beam.destroy(),
    });
  }

  /** 自动瞄准最近敌人的朝向向量 */
  private getFacingVector(): { x: number; y: number } {
    const nearest = this.findNearestEnemy();
    if (nearest) {
      const dx = nearest.x - this.hero.x;
      const dy = nearest.y - this.hero.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        return { x: dx / dist, y: dy / dist };
      }
    }

    return this.getManualFacingVector();
  }

  private getManualFacingVector(): { x: number; y: number } {
    if (this.joystick.direction.length() > 0.1) {
      const n = this.joystick.direction.clone().normalize();
      return { x: n.x, y: n.y };
    }

    switch (this.hero.facing) {
      case 'left':
        return { x: -1, y: 0 };
      case 'up':
        return { x: 0, y: -1 };
      case 'down':
        return { x: 0, y: 1 };
      default:
        return { x: 1, y: 0 };
    }
  }

  private getSkillAimVector(skill: Pick<SkillRow, 'targetingMode'> | null): { x: number; y: number } {
    if (skill?.targetingMode === 'type2') {
      return this.getManualFacingVector();
    }
    return this.getFacingVector();
  }

  private resolveSkillCastPoint(skill: Pick<SkillRow, 'targetingMode'>, radius: number): { x: number; y: number } {
    if (skill.targetingMode === 'type1') {
      const nearest = this.findNearestEnemy();
      if (nearest) {
        return { x: nearest.x, y: nearest.y };
      }
    }

    if (!skill.targetingMode) {
      return { x: this.hero.x, y: this.hero.y };
    }

    const aimVec = this.getSkillAimVector(skill);
    const offset = Math.max(scaleBattle(40), radius * this.DIRECTIONAL_CAST_OFFSET_FACTOR);
    return {
      x: this.hero.x + aimVec.x * offset,
      y: this.hero.y + aimVec.y * offset,
    };
  }

  private getDirectionalSkillDotThreshold(): number {
    return Math.cos((this.DIRECTIONAL_SKILL_HALF_ANGLE_DEGREES * Math.PI) / 180);
  }

  private isEnemyInsideDashPath(
    enemy: EnemyEntity,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    pathWidth: number,
  ): boolean {
    const pathDx = endX - startX;
    const pathDy = endY - startY;
    const pathLenSq = pathDx * pathDx + pathDy * pathDy;
    if (pathLenSq <= 1) {
      return this.isEnemyWithinRadius(enemy, startX, startY, pathWidth * 0.5);
    }

    const projection = ((enemy.x - startX) * pathDx + (enemy.y - startY) * pathDy) / pathLenSq;
    const t = Math.max(0, Math.min(1, projection));
    const closestX = startX + pathDx * t;
    const closestY = startY + pathDy * t;
    const dx = enemy.x - closestX;
    const dy = enemy.y - closestY;
    const visualPadding = Math.min(enemy.displayWidth, enemy.displayHeight) * 0.18;
    const effectiveHalfWidth = Math.max(scaleBattle(10), pathWidth * 0.5 - visualPadding);
    return dx * dx + dy * dy <= effectiveHalfWidth * effectiveHalfWidth;
  }

  private executeShadowDashSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const radius = this.scaleBattleDistance(skill.radius);
    const aimVec = this.getSkillAimVector(skill);
    const startX = this.hero.x;
    const startY = this.hero.y;
    const dashDistance = Math.max(radius, radius * this.DASH_DISTANCE_FACTOR) + this.scaleBattleDistance(this.getUpgradeValue(skill, skillLevel, 'dashDistance'));
    const endX = Math.max(0, Math.min(this.WORLD_WIDTH, startX + aimVec.x * dashDistance));
    const endY = Math.max(0, Math.min(this.WORLD_HEIGHT, startY + aimVec.y * dashDistance));
    const pathWidth = Math.max(radius, radius * this.DASH_PATH_WIDTH_FACTOR);

    const dashLine = this.add.graphics().setDepth(25);
    dashLine.lineStyle(4, color, 0.85);
    dashLine.beginPath();
    dashLine.moveTo(startX, startY);
    dashLine.lineTo(endX, endY);
    dashLine.strokePath();
    dashLine.fillStyle(color, 0.14);
    dashLine.fillCircle(endX, endY, radius * 0.45);

    this.tweens.add({
      targets: dashLine,
      alpha: 0,
      duration: 260,
      onComplete: () => dashLine.destroy(),
    });

    const heroBody = this.hero.body as Physics.Arcade.Body | undefined;
    if (heroBody) {
      heroBody.reset(endX, endY);
      heroBody.setVelocity(0, 0);
    }
    this.hero.setPosition(endX, endY);

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      if (!this.isEnemyInsideDashPath(enemy, startX, startY, endX, endY, pathWidth)) continue;
      this.applySkillDamage(enemy, damage, endX, endY, skill, true);
      enemy.applyKnockback(aimVec.x, aimVec.y, this.scaleBattleDistance(48));
    }

    const returnSlashFactor = this.getMaxUpgradeValue(skill, skillLevel, 'returnSlashDamageFactor');
    if (returnSlashFactor > 0) {
      this.time.delayedCall(120, () => {
        const returnSlash = this.add.graphics().setDepth(25);
        returnSlash.lineStyle(4, 0xf4ccd8, 0.9);
        returnSlash.beginPath();
        returnSlash.moveTo(endX, endY);
        returnSlash.lineTo(startX, startY);
        returnSlash.strokePath();
        returnSlash.fillStyle(color, 0.12);
        returnSlash.fillCircle(startX, startY, radius * 0.42);
        this.tweens.add({
          targets: returnSlash,
          alpha: 0,
          duration: 180,
          onComplete: () => returnSlash.destroy(),
        });

        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          if (!this.isEnemyInsideDashPath(enemy, endX, endY, startX, startY, pathWidth * 0.92)) continue;
          this.applySkillDamage(enemy, Math.round(damage * returnSlashFactor), startX, startY, skill, true);
        }
      });
    }

    this.cameras.main.shake(120, 0.003);
    this.showSkillNameText(skill.name, color);
  }

  private isEnemyInsideSkillArea(
    enemy: EnemyEntity,
    skill: Pick<SkillRow, 'targetingMode'>,
    centerX: number,
    centerY: number,
    radius: number,
  ): boolean {
    if (!this.isEnemyWithinRadius(enemy, centerX, centerY, radius)) {
      return false;
    }

    if (skill.targetingMode !== 'type2') {
      return true;
    }

    const aimVec = this.getSkillAimVector(skill);
    const enemyDx = enemy.x - this.hero.x;
    const enemyDy = enemy.y - this.hero.y;
    const enemyDist = Math.sqrt(enemyDx * enemyDx + enemyDy * enemyDy);
    if (enemyDist <= 1) {
      return true;
    }

    return (enemyDx * aimVec.x + enemyDy * aimVec.y) / enemyDist >= this.getDirectionalSkillDotThreshold();
  }

  private createHeroFacingIndicator(): void {
    this.heroFacingIndicator = this.add.graphics();
    this.heroFacingIndicator.setDepth(9);
    this.heroFacingIndicator.setAlpha(0.5);

    const arcStart = -0.72;
    const arcEnd = 0.72;
    const arrowBaseX = HERO_FACING_INDICATOR_RADIUS + scaleBattle(2);
    const arrowTipX = arrowBaseX + HERO_FACING_INDICATOR_ARROW_LENGTH;

    this.heroFacingIndicator.lineStyle(scaleBattle(2), 0xf6d66a, 0.6);
    this.heroFacingIndicator.beginPath();
    this.heroFacingIndicator.arc(0, 0, HERO_FACING_INDICATOR_RADIUS, arcStart, arcEnd, false);
    this.heroFacingIndicator.strokePath();

    this.heroFacingIndicator.fillStyle(0xf6d66a, 0.68);
    this.heroFacingIndicator.fillTriangle(
      arrowTipX,
      0,
      arrowBaseX,
      -HERO_FACING_INDICATOR_ARROW_WIDTH,
      arrowBaseX,
      HERO_FACING_INDICATOR_ARROW_WIDTH,
    );
  }

  private updateHeroFacingIndicator(): void {
    const facingVec = this.getHeroFacingIndicatorVector();
    this.heroFacingIndicator.setPosition(this.hero.x, this.hero.y + HERO_FACING_INDICATOR_FOOT_OFFSET);
    this.heroFacingIndicator.setRotation(Math.atan2(facingVec.y, facingVec.x));
  }

  private getHeroFacingIndicatorVector(): { x: number; y: number } {
    if (this.hero.moveInput.lengthSq() > 0.0025) {
      const normalized = this.hero.moveInput.clone().normalize();
      return { x: normalized.x, y: normalized.y };
    }

    switch (this.hero.facing) {
      case 'left':
        return { x: -1, y: 0 };
      case 'up':
        return { x: 0, y: -1 };
      case 'down':
        return { x: 0, y: 1 };
      default:
        return { x: 1, y: 0 };
    }
  }

  private findNearestEnemy(): EnemyEntity | null {
    let nearest: EnemyEntity | null = null;
    let minDist = Infinity;

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      const dx = enemy.x - this.hero.x;
      const dy = enemy.y - this.hero.y;
      const dist = dx * dx + dy * dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }
    return nearest;
  }

  private getNearestEnemies(originX: number, originY: number, count: number, maxRadius: number): EnemyEntity[] {
    return this.enemyGroup.getChildren()
      .map((child) => child as EnemyEntity)
      .filter((enemy) => enemy.active && this.isEnemyWithinRadius(enemy, originX, originY, maxRadius))
      .sort((left, right) => {
        const leftDx = left.x - originX;
        const leftDy = left.y - originY;
        const rightDx = right.x - originX;
        const rightDy = right.y - originY;
        return leftDx * leftDx + leftDy * leftDy - (rightDx * rightDx + rightDy * rightDy);
      })
      .slice(0, count);
  }

  private getEnemiesWithinRadius(originX: number, originY: number, radius: number): EnemyEntity[] {
    return this.enemyGroup.getChildren()
      .map((child) => child as EnemyEntity)
      .filter((enemy) => enemy.active && this.isEnemyWithinRadius(enemy, originX, originY, radius));
  }

  // ── 碰撞回调 ──────────────────────────────────────

  private onProjectileHitEnemy(
    projObj: GameObjects.GameObject,
    enemyObj: GameObjects.GameObject,
  ): void {
    const proj = projObj as Projectile;
    const enemy = enemyObj as EnemyEntity;
    if (!proj.active || !enemy.active) return;

    if (proj.onHitTarget(enemy.runtimeData.uid)) {
      const weaponSkill = this.skillManager.getSkill(proj.skillId);
      this.applyProjectileImpact(proj, enemy, weaponSkill);
    }
  }

  // 为高速弹体补一层线段扫掠命中，避免 Arcade overlap 漏掉穿透箭。
  private resolveProjectileSweepHits(activeEnemies: EnemyEntity[]): void {
    if (activeEnemies.length === 0) {
      return;
    }

    const activeProjectiles = this.projectileGroup.getChildren().filter(child => child.active) as Projectile[];
    for (const projectile of activeProjectiles) {
      this.resolveProjectileSweepHit(projectile, activeEnemies);
    }
  }

  private resolveProjectileSweepHit(projectile: Projectile, activeEnemies: EnemyEntity[]): void {
    if (!projectile.active) {
      return;
    }

    const body = projectile.body as Physics.Arcade.Body | undefined;
    if (!body) {
      return;
    }

    const segment = getArcadeBodySweepSegment(body);
    const hitCandidates: Array<{ enemy: EnemyEntity; progress: number }> = [];

    for (const enemy of activeEnemies) {
      if (!enemy.active || projectile.hitTargets.has(enemy.runtimeData.uid)) {
        continue;
      }

      const progress = getSweepHitProgress(segment, enemy.x, enemy.y, enemy.getContactRadius() + segment.radius);

      if (progress !== null) {
        hitCandidates.push({ enemy, progress });
      }
    }

    if (hitCandidates.length === 0) {
      return;
    }

    hitCandidates.sort((left, right) => left.progress - right.progress);
    const weaponSkill = this.skillManager.getSkill(projectile.skillId);

    for (const { enemy } of hitCandidates) {
      if (!projectile.active || !enemy.active) {
        break;
      }

      if (projectile.onHitTarget(enemy.runtimeData.uid)) {
        this.applyProjectileImpact(projectile, enemy, weaponSkill);
      }
    }
  }

  private onEnemyProjectileHitHero(
    projObj: GameObjects.GameObject,
    heroObj: GameObjects.GameObject,
  ): void {
    const proj = this.extractProjectileFromObjects(projObj, heroObj);
    if (!proj.active || this.time.now < this.invulnerableUntil || this.time.now < this.enemyFreezeUntil) {
      return;
    }

    this.applyEnemyProjectileImpact(proj);
  }

  private extractProjectileFromObjects(
    firstObj: GameObjects.GameObject,
    secondObj: GameObjects.GameObject,
  ): Projectile {
    if (firstObj instanceof Projectile) {
      return firstObj;
    }

    if (secondObj instanceof Projectile) {
      return secondObj;
    }

    return firstObj as Projectile;
  }

  private resolveEnemyProjectileSweepHit(): void {
    if (this.time.now < this.invulnerableUntil || this.time.now < this.enemyFreezeUntil) {
      return;
    }

    const heroRadius = this.hero.getContactRadius();
    const activeProjectiles = this.enemyProjectileGroup.getChildren().filter(child => child.active) as Projectile[];
    for (const projectile of activeProjectiles) {
      const body = projectile.body as Physics.Arcade.Body | undefined;
      if (!body) {
        continue;
      }

      const segment = getArcadeBodySweepSegment(body);
      const hitProgress = getSweepHitProgress(segment, this.hero.x, this.hero.y, heroRadius + segment.radius);

      if (hitProgress !== null) {
        this.applyEnemyProjectileImpact(projectile);
      }
    }
  }

  private applyEnemyProjectileImpact(proj: Projectile): void {
    if (!proj.active) {
      return;
    }

    const sourceEnemy = this.findEnemyByProjectileSourceUid(proj.sourceEnemyUid);
    if (!sourceEnemy || !sourceEnemy.active || !sourceEnemy.runtimeData) {
      proj.deactivate();
      return;
    }

    const enemySkill = proj.skillId ? this.skillManager.getSkill(proj.skillId) : null;
    const projectileColor = this.getEnemyProjectileVisualColor(enemySkill, sourceEnemy.runtimeData.config.color);
    this.playEnemyProjectileHitEffect(this.hero.x, this.hero.y, projectileColor, enemySkill?.id || '');

    const dx = this.hero.x - sourceEnemy.x;
    const dy = this.hero.y - sourceEnemy.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    this.applyDamageToHeroFromEnemy({
      enemy: sourceEnemy,
      damage: proj.damage,
      abnormalType: enemySkill?.abnormalType,
      abnormalRate: enemySkill?.abnormalTriggerRate,
      dirX: dx / len,
      dirY: dy / len,
    });
    this.cameras.main.shake(
      enemySkill?.impactShakeDuration || 60,
      enemySkill?.impactShakeIntensity || 0.0018,
    );
    proj.deactivate();
  }

  private applyProjectileImpact(
    proj: Projectile,
    primaryEnemy: EnemyEntity,
    skill: Pick<SkillRow, 'abnormalType' | 'abnormalTriggerRate' | 'abnormalShakeDuration' | 'abnormalShakeIntensity'> | null,
  ): void {
    const impactX = primaryEnemy.x;
    const impactY = primaryEnemy.y;
    const impactTargets = proj.aoeRadius > 0
      ? this.getEnemiesWithinRadius(impactX, impactY, proj.aoeRadius)
      : [primaryEnemy];

    const fullSkill = proj.skillId ? this.skillManager.getSkill(proj.skillId) : null;
    this.playPlayerProjectileHitEffect(impactX, impactY, proj, fullSkill);

    const shouldShake = proj.hitTargets.size === 1 || proj.aoeRadius > 0 || proj.variant === 'staff_child' || proj.variant === 'longbow_split';
    if (shouldShake && fullSkill) {
      const shakeFactor = proj.variant === 'staff_child' || proj.variant === 'mana_echo'
        ? 0.42
        : proj.variant === 'longbow_split'
          ? 0.5
          : proj.attackType === 'charge'
            ? 1.2
            : proj.attackType === 'beam'
              ? 0.82
              : proj.variant
                ? 0.55
                : 1;
      this.cameras.main.shake(
        Math.round((fullSkill.impactShakeDuration || 55) * shakeFactor),
        (fullSkill.impactShakeIntensity || 0.0018) * shakeFactor,
      );
    }

    for (const enemy of impactTargets) {
      const critResult = this.rollPlayerCriticalDamage(proj.damage);
      const abMultiplier = this.abnormalSystem.getDamageMultiplier(enemy.runtimeData.activeAbnormals);
      const died = enemy.takeDamage(critResult.damage, abMultiplier);
      this.showDamageNumber(enemy.x, enemy.y, critResult.damage, critResult.isCrit || abMultiplier > 1.0);

      if (died || !enemy.active || enemy.getHpPercent() <= 0) {
        if (critResult.isCrit) {
          this.tryTriggerLethalPrecisionCritKill(enemy.x, enemy.y, critResult.damage);
        }
        continue;
      }

      const dirX = enemy.x - proj.startX;
      const dirY = enemy.y - proj.startY;
      const len = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
      this.tryApplyAbnormal(enemy, dirX / len, dirY / len, skill);
      this.handleSetOnAttack(enemy.x, enemy.y);
    }

    if (fullSkill?.id === 'skill_weapon_staff' && proj.variant !== 'staff_child') {
      const childCount = Math.round(this.getMaxUpgradeValue(fullSkill, proj.skillLevel, 'childProjectileCount'));
      if (childCount > 0) {
        const childDamageFactor = this.getMaxUpgradeValue(fullSkill, proj.skillLevel, 'childProjectileDamageFactor') || 0.45;
        for (let index = 0; index < childCount; index++) {
          const angle = (360 / childCount) * index;
          const dir = this.rotateVector(1, 0, angle);
          this.spawnPlayerProjectile(
            impactX,
            impactY,
            dir.x,
            dir.y,
            this.scaleBattleDistance(Math.max(280, fullSkill.projectileSpeed || 280)),
            Math.round(proj.damage * childDamageFactor),
            this.scaleBattleDistance(132),
            false,
            0,
            proj.attackType,
            proj.skillId,
            proj.skillLevel,
            'staff_child',
          );
        }
      }
    }

    if (fullSkill?.id === 'skill_weapon_longbow' && proj.variant !== 'longbow_split' && proj.hitTargets.size === 1) {
      const splitCount = Math.round(this.getMaxUpgradeValue(fullSkill, proj.skillLevel, 'splitProjectileCount'));
      if (splitCount > 0) {
        const splitAngle = this.getMaxUpgradeValue(fullSkill, proj.skillLevel, 'splitProjectileAngleDeg') || 20;
        const splitDamageFactor = this.getMaxUpgradeValue(fullSkill, proj.skillLevel, 'splitDamageFactor') || 0.55;
        const body = proj.body as Physics.Arcade.Body | undefined;
        const baseVelX = body?.velocity.x || proj.x - proj.startX;
        const baseVelY = body?.velocity.y || proj.y - proj.startY;
        const len = Math.sqrt(baseVelX * baseVelX + baseVelY * baseVelY) || 1;
        const normX = baseVelX / len;
        const normY = baseVelY / len;
        const angles = splitCount >= 2 ? [-splitAngle, splitAngle] : [splitAngle];
        for (const angle of angles) {
          const dir = this.rotateVector(normX, normY, angle);
          this.spawnPlayerProjectile(
            impactX,
            impactY,
            dir.x,
            dir.y,
            this.scaleBattleDistance(Math.max(360, fullSkill.projectileSpeed || 360)),
            Math.round(proj.damage * splitDamageFactor),
            this.scaleBattleDistance(150),
            false,
            0,
            proj.attackType,
            proj.skillId,
            proj.skillLevel,
            'longbow_split',
          );
        }
      }
    }
  }

  private onSwingHitEnemy(
    swingObj: GameObjects.GameObject,
    enemyObj: GameObjects.GameObject,
  ): void {
    const swing = swingObj as MeleeSwing;
    const enemy = enemyObj as EnemyEntity;
    this.tryResolvePlayerSwingHit(swing, enemy);
  }

  private resolvePlayerSwingHits(activeEnemies: EnemyEntity[]): void {
    const activeSwings = this.swingGroup.getChildren().filter(child => child.active) as MeleeSwing[];
    for (const swing of activeSwings) {
      swing.setConeCenter(this.hero.x, this.hero.y);
    }
    this.renderPlayerMeleeDebug(activeSwings, activeEnemies);
    if (activeSwings.length === 0 || activeEnemies.length === 0) {
      return;
    }

    for (const swing of activeSwings) {
      for (const enemy of activeEnemies) {
        this.tryResolvePlayerSwingHit(swing, enemy);
      }
    }
  }

  private tryResolvePlayerSwingHit(swing: MeleeSwing, enemy: EnemyEntity): void {
    if (!swing.active || !enemy.active) return;

    const enemyHitCircle = this.getEnemyHitCircle(enemy);
    if (!swing.canHitTarget(enemyHitCircle.x, enemyHitCircle.y, enemyHitCircle.radius)) {
      return;
    }

    if (swing.onHitTarget(enemy.runtimeData.uid)) {
      const weaponSkill = this.skillManager.getSkill(swing.skillId);
      if (swing.hitTargets.size === 1) {
        this.playPlayerMeleeHitEffect(enemyHitCircle.x, enemyHitCircle.y, weaponSkill);
        if (weaponSkill) {
          this.cameras.main.shake(weaponSkill.impactShakeDuration || 70, weaponSkill.impactShakeIntensity || 0.0018);
        }
      }
      const critResult = this.rollPlayerCriticalDamage(swing.damage);
      const abMultiplier = this.abnormalSystem.getDamageMultiplier(enemy.runtimeData.activeAbnormals);
      const died = enemy.takeDamage(critResult.damage, abMultiplier);
      this.showDamageNumber(enemyHitCircle.x, enemyHitCircle.y, critResult.damage, critResult.isCrit || abMultiplier > 1.0);

      if (died || !enemy.active || enemy.getHpPercent() <= 0) {
        if (critResult.isCrit) {
          this.tryTriggerLethalPrecisionCritKill(enemyHitCircle.x, enemyHitCircle.y, critResult.damage);
        }
        return;
      }

      // 近战击退方向 = 英雄→怪物
      const dx = enemy.x - this.hero.x;
      const dy = enemy.y - this.hero.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      this.tryApplyAbnormal(enemy, dx / len, dy / len, weaponSkill);
      this.handleSetOnAttack(enemy.x, enemy.y);
    }
  }

  private getEnemyHitCircle(enemy: EnemyEntity): CollisionCircle {
    return {
      x: enemy.x,
      y: enemy.y,
      radius: enemy.getContactRadius(),
    };
  }

  private createPlayerMeleeCone(facingX: number, facingY: number, radius: number, arcDegrees: number): MeleeConeGeometry {
    const forwardOffset = this.hero.getContactRadius() * 0.58;
    return createMeleeConeGeometry(
      this.hero.x + facingX * forwardOffset,
      this.hero.y + facingY * forwardOffset,
      facingX,
      facingY,
      radius,
      arcDegrees,
    );
  }

  private renderPlayerMeleeDebug(activeSwings: MeleeSwing[], activeEnemies: EnemyEntity[]): void {
    const debugGraphics = this.playerMeleeDebugGraphics;
    if (!debugGraphics) {
      return;
    }

    debugGraphics.clear();
    if (activeSwings.length === 0) {
      return;
    }

    debugGraphics.fillStyle(0x8df0ff, 0.9);
    debugGraphics.fillCircle(this.hero.x, this.hero.y, scaleBattle(3));

    for (const enemy of activeEnemies) {
      const enemyCircle = this.getEnemyHitCircle(enemy);
      debugGraphics.lineStyle(1, 0xff7070, 0.9);
      debugGraphics.strokeCircle(enemyCircle.x, enemyCircle.y, enemyCircle.radius);
      debugGraphics.fillStyle(0xffc0c0, 0.8);
      debugGraphics.fillCircle(enemyCircle.x, enemyCircle.y, scaleBattle(2));
    }

    for (const swing of activeSwings) {
      const cone = swing.getConeGeometry();
      if (!cone) {
        continue;
      }

      const centerAngle = Math.atan2(cone.facingY, cone.facingX);
      debugGraphics.lineStyle(2, 0x6aff9b, 0.95);
      debugGraphics.fillStyle(0x6aff9b, 0.1);
      debugGraphics.beginPath();
      debugGraphics.moveTo(cone.centerX, cone.centerY);
      debugGraphics.arc(cone.centerX, cone.centerY, cone.radius, centerAngle - cone.halfAngleRad, centerAngle + cone.halfAngleRad, false);
      debugGraphics.closePath();
      debugGraphics.fillPath();
      debugGraphics.strokePath();
      debugGraphics.lineStyle(1, 0xb8ffe1, 0.95);
      debugGraphics.lineBetween(
        cone.centerX,
        cone.centerY,
        cone.centerX + cone.facingX * cone.radius,
        cone.centerY + cone.facingY * cone.radius,
      );
    }
  }

  private onEnemyContactHero(
    _heroObj: GameObjects.GameObject,
    enemyObj: GameObjects.GameObject,
  ): void {
    const enemy = enemyObj as EnemyEntity;
    if (!enemy.active || !enemy.runtimeData) return;
  }

  private applyDamageToHeroFromEnemy(req: HeroDamageFromEnemyRequest): boolean {
    if (this.tryTriggerImmortal(req.damage)) {
      return false;
    }

    const died = this.heroSystem.takeDamage(req.damage);
    this.hero.flashDamage();
    this.handleReflector(req.enemy, req.damage);
    this.tryTriggerGuardianWill(req.enemy);

    if (!died) {
      this.tryApplyHeroAbnormalFromEnemy(req);
    }

    return died;
  }

  private tryApplyHeroAbnormalFromEnemy(req: HeroDamageFromEnemyRequest): void {
    const abnormalType = req.abnormalType || '';
    const abnormalRate = req.abnormalRate || 0;
    if (!abnormalType || abnormalRate <= 0) {
      return;
    }

    const fallbackDx = this.hero.x - req.enemy.x;
    const fallbackDy = this.hero.y - req.enemy.y;
    const dx = req.dirX ?? fallbackDx;
    const dy = req.dirY ?? fallbackDy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const result = this.abnormalSystem.tryTrigger({
      stateId: abnormalType,
      triggerRate: abnormalRate,
      dirX: dx / len,
      dirY: dy / len,
      isBoss: false,
    });

    if (!result.triggered || !result.abnormal || !result.config) {
      return;
    }

    this.heroActiveAbnormals = this.heroActiveAbnormals.filter((ab) => ab.stateId !== abnormalType);
    this.heroActiveAbnormals.push(result.abnormal);
    this.hero.applyAbnormalPresentation(result.abnormal, result.config);

    const abnormalColor = result.config.highlightColor ? `#${result.config.highlightColor}` : '#ffffff';
    this.showAbnormalText(this.hero.x, this.hero.y - this.scaleBattleDistance(20), `${result.config.name}!`, abnormalColor);

    EventBus.emit(GameEvents.ABNORMAL_TRIGGERED, {
      stateId: abnormalType,
      targetType: 'hero',
      sourceEnemyUid: req.enemy.runtimeData.uid,
      sourceEnemyId: req.enemy.runtimeData.config.id,
    });
  }

  private updateHeroAbnormals(delta: number): void {
    if (this.heroActiveAbnormals.length === 0) {
      return;
    }

    const previousAbnormals = [...this.heroActiveAbnormals];
    this.heroActiveAbnormals = this.abnormalSystem.updateAbnormals(this.heroActiveAbnormals, delta);
    if (this.heroActiveAbnormals.length === previousAbnormals.length) {
      return;
    }

    const activeStateIds = new Set(this.heroActiveAbnormals.map((ab) => ab.stateId));
    for (const expired of previousAbnormals) {
      if (!activeStateIds.has(expired.stateId)) {
        EventBus.emit(GameEvents.ABNORMAL_EXPIRED, {
          stateId: expired.stateId,
          targetType: 'hero',
        });
      }
    }

    this.hero.syncAbnormalPresentation(
      this.heroActiveAbnormals,
      (stateId) => this.abnormalSystem.getConfig(stateId),
    );
  }

  private getEnemyDesiredStopDistance(enemy: EnemyEntity): number {
    const meleeSkill = this.getEnemyMeleeSkill(enemy);
    const rangedSkill = this.getEnemyRangedSkill(enemy);

    if (enemy.runtimeData?.config.type === 'boss_final' && meleeSkill && rangedSkill) {
      const meleeRange = this.getEnemySkillRange(meleeSkill);
      const rangedRange = this.getEnemySkillRange(rangedSkill);
      const blendedRange = meleeRange + Math.max(0, rangedRange - meleeRange) * 0.42;
      return Math.min(
        Math.max(scaleBattle(28), rangedRange * 0.8),
        Math.max(meleeRange * 1.18, blendedRange),
      );
    }

    if (enemy.isPriorityEnemy() && meleeSkill) {
      return Math.max(scaleBattle(16), this.getEnemySkillRange(meleeSkill) * 0.68);
    }

    if (rangedSkill) {
      return Math.max(scaleBattle(24), this.getEnemySkillRange(rangedSkill) * 0.72);
    }

    if (meleeSkill) {
      return Math.max(scaleBattle(6), this.getEnemySkillRange(meleeSkill) * 0.62);
    }

    return scaleBattle(6);
  }

  private getEnemyAttackSkill(skillId: string, triggerType: 'enemy_melee' | 'enemy_ranged'): SkillRow | null {
    if (!skillId) {
      return null;
    }

    const skill = this.skillManager.getSkill(skillId);
    if (!skill || skill.triggerType !== triggerType || skill.effectType !== 'damage') {
      return null;
    }

    return skill;
  }

  private getEnemyMeleeSkill(enemy: EnemyEntity): SkillRow | null {
    return enemy.runtimeData ? this.getEnemyAttackSkill(enemy.runtimeData.config.meleeSkillId, 'enemy_melee') : null;
  }

  private getEnemyRangedSkill(enemy: EnemyEntity): SkillRow | null {
    return enemy.runtimeData ? this.getEnemyAttackSkill(enemy.runtimeData.config.rangedSkillId, 'enemy_ranged') : null;
  }

  private getEnemySkillRange(skill: Pick<SkillRow, 'radius'>): number {
    return this.scaleBattleDistance(Math.max(0, skill.radius || 0));
  }

  private getEnemySkillWindupMs(skill: Pick<SkillRow, 'castTime'>): number {
    return Math.max(0, Math.round((skill.castTime || 0) * 1000));
  }

  private getEnemySkillCooldownMs(skill: Pick<SkillRow, 'cooldown'>): number {
    return Math.max(180, Math.round((skill.cooldown || 0) * 1000));
  }

  private getEnemySkillDamage(enemy: EnemyEntity, skill: Pick<SkillRow, 'effectValue'>): number {
    return Math.max(1, Math.round(enemy.runtimeData.attack * Math.max(0.1, skill.effectValue || 1)));
  }

  private getEnemySkillHalfAngleRadians(skill: Pick<SkillRow, 'coneAngleDeg'>): number {
    const degrees = Math.max(32, skill.coneAngleDeg || 88);
    return PMath.DegToRad(degrees * 0.5);
  }

  private getEnemySkillColor(skill: Pick<SkillRow, 'color'> | null, fallbackColor: string): number {
    const parsed = Number.parseInt(skill?.color || fallbackColor, 16);
    return Number.isFinite(parsed) ? parsed : 0xff8844;
  }

  private isHeroInsideEnemyMeleeSkill(enemy: EnemyEntity, skill: SkillRow, facingX: number, facingY: number): boolean {
    const dx = this.hero.x - enemy.x;
    const dy = this.hero.y - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const heroRadius = this.hero.getContactRadius();
    const reach = this.getEnemySkillRange(skill) + heroRadius * 0.55;

    if (distance <= 1 || distance > reach) {
      return false;
    }

    const dot = ((dx / distance) * facingX) + ((dy / distance) * facingY);
    return dot >= Math.cos(this.getEnemySkillHalfAngleRadians(skill));
  }

  private playEnemyMeleeImpact(
    enemy: EnemyEntity,
    skill: SkillRow,
    facingX: number,
    facingY: number,
  ): void {
    const arc = this.add.graphics().setDepth(24);
    const radius = this.getEnemySkillRange(skill);
    const halfAngle = this.getEnemySkillHalfAngleRadians(skill);
    const centerAngle = Math.atan2(facingY, facingX);
    const color = this.getEnemySkillColor(skill, enemy.runtimeData.config.color);
    const skillId = skill.id;

    arc.fillStyle(color, 0.22);
    arc.lineStyle(4, 0xfff2d8, 0.95);
    arc.beginPath();
    arc.moveTo(enemy.x, enemy.y);
    arc.arc(enemy.x, enemy.y, radius, centerAngle - halfAngle, centerAngle + halfAngle, false);
    arc.closePath();
    arc.fillPath();
    arc.strokePath();

    if (skillId === 'skill_enemy_melee_bone_dragon_sweep') {
      arc.lineStyle(3, 0xf7e7c5, 0.82);
      arc.beginPath();
      arc.arc(enemy.x, enemy.y, radius * 0.78, centerAngle - halfAngle * 0.86, centerAngle + halfAngle * 0.86, false);
      arc.strokePath();
      arc.lineStyle(2, color, 0.6);
      arc.beginPath();
      arc.moveTo(enemy.x, enemy.y);
      arc.lineTo(enemy.x + Math.cos(centerAngle) * radius * 1.08, enemy.y + Math.sin(centerAngle) * radius * 1.08);
      arc.strokePath();
    }

    if (skillId === 'skill_enemy_melee_forest_king_crush') {
      arc.lineStyle(4, 0xdff5b2, 0.84);
      arc.strokeCircle(enemy.x, enemy.y, Math.max(scaleBattle(18), enemy.displayWidth * 0.18));
      for (let i = -1; i <= 1; i++) {
        const angle = centerAngle + i * halfAngle * 0.5;
        arc.lineStyle(3, color, 0.68);
        arc.beginPath();
        arc.moveTo(enemy.x + Math.cos(angle) * radius * 0.24, enemy.y + Math.sin(angle) * radius * 0.24);
        arc.lineTo(enemy.x + Math.cos(angle) * radius * 0.92, enemy.y + Math.sin(angle) * radius * 0.92);
        arc.strokePath();
      }
    }

    if (skillId === 'skill_enemy_melee_flame_dragon_burst') {
      arc.fillStyle(0xffd07a, 0.16);
      arc.beginPath();
      arc.moveTo(enemy.x, enemy.y);
      arc.arc(enemy.x, enemy.y, radius * 0.68, centerAngle - halfAngle * 0.72, centerAngle + halfAngle * 0.72, false);
      arc.closePath();
      arc.fillPath();
      for (let i = -2; i <= 2; i++) {
        const angle = centerAngle + i * halfAngle * 0.34;
        arc.lineStyle(2, 0xfff0ba, 0.78);
        arc.beginPath();
        arc.moveTo(enemy.x + Math.cos(angle) * radius * 0.18, enemy.y + Math.sin(angle) * radius * 0.18);
        arc.lineTo(enemy.x + Math.cos(angle) * radius * 1.02, enemy.y + Math.sin(angle) * radius * 1.02);
        arc.strokePath();
      }
    }

    this.tweens.add({
      targets: arc,
      alpha: 0,
      duration: 140,
      onComplete: () => arc.destroy(),
    });
  }

  private resolveEnemyMeleeStrike(enemy: EnemyEntity, skill: SkillRow, facingX: number, facingY: number): void {
    if (!enemy.active || !enemy.runtimeData || this.time.now < this.enemyFreezeUntil) {
      return;
    }

    this.playEnemyMeleeImpact(enemy, skill, facingX, facingY);

    if (!this.isHeroInsideEnemyMeleeSkill(enemy, skill, facingX, facingY)) {
      return;
    }

    this.applyDamageToHeroFromEnemy({
      enemy,
      damage: this.getEnemySkillDamage(enemy, skill),
      abnormalType: skill.abnormalType,
      abnormalRate: skill.abnormalTriggerRate,
      dirX: facingX,
      dirY: facingY,
    });
    this.cameras.main.shake(skill.impactShakeDuration || 80, skill.impactShakeIntensity || 0.0024);
  }

  private tryPerformEnemyMeleeAttack(enemy: EnemyEntity, delta: number): void {
    if (!enemy.active || !enemy.runtimeData) {
      return;
    }

    const meleeSkill = this.getEnemyMeleeSkill(enemy);
    if (!meleeSkill) {
      enemy.runtimeData.meleeAttackCooldownRemaining = 0;
      return;
    }

    enemy.runtimeData.meleeAttackCooldownRemaining = Math.max(0, enemy.runtimeData.meleeAttackCooldownRemaining - delta);

    if (enemy.runtimeData.isKnockedBack || enemy.isPreparingSpecialMelee()) {
      return;
    }
    if (enemy.runtimeData.activeAbnormals.some((ab) => ab.attackDisabled)) {
      return;
    }

    const dx = this.hero.x - enemy.x;
    const dy = this.hero.y - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const triggerRange = this.getEnemySkillRange(meleeSkill) + this.hero.getContactRadius() * 0.55;
    if (distance <= 1 || distance > triggerRange || enemy.runtimeData.meleeAttackCooldownRemaining > 0) {
      return;
    }

    const dirX = dx / distance;
    const dirY = dy / distance;
    enemy.runtimeData.meleeAttackCooldownRemaining = this.getEnemySkillCooldownMs(meleeSkill);
    const started = enemy.beginSpecialMeleeAttack({
      dirX,
      dirY,
      windupMs: this.getEnemySkillWindupMs(meleeSkill),
      range: this.getEnemySkillRange(meleeSkill),
      halfAngleRadians: this.getEnemySkillHalfAngleRadians(meleeSkill),
      color: this.getEnemySkillColor(meleeSkill, enemy.runtimeData.config.color),
      onStrike: () => {
        this.resolveEnemyMeleeStrike(enemy, meleeSkill, dirX, dirY);
      },
    });

    if (!started) {
      enemy.runtimeData.meleeAttackCooldownRemaining = 120;
    }
  }

  private tryFireEnemyProjectile(enemy: EnemyEntity, delta: number): void {
    if (!enemy.active || !enemy.runtimeData) {
      return;
    }

    const rangedSkill = this.getEnemyRangedSkill(enemy);
    if (!rangedSkill) {
      enemy.runtimeData.rangedAttackCooldownRemaining = 0;
      return;
    }

    const attackRange = this.getEnemySkillRange(rangedSkill);
    const projectileSpeed = this.scaleBattleDistance(rangedSkill.projectileSpeed || 0);
    const cooldownMs = this.getEnemySkillCooldownMs(rangedSkill);
    if (attackRange <= 0 || projectileSpeed <= 0 || cooldownMs <= 0) {
      enemy.runtimeData.rangedAttackCooldownRemaining = 0;
      return;
    }

    enemy.runtimeData.rangedAttackCooldownRemaining = Math.max(0, enemy.runtimeData.rangedAttackCooldownRemaining - delta);

    const dx = this.hero.x - enemy.x;
    const dy = this.hero.y - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (enemy.isPriorityEnemy()) {
      const meleeSkill = this.getEnemyMeleeSkill(enemy);
      if (enemy.isPreparingSpecialMelee() || (meleeSkill && distance <= this.getEnemySkillRange(meleeSkill) * 1.08)) {
        return;
      }
    }
    if (distance <= 0 || distance > attackRange || enemy.runtimeData.rangedAttackCooldownRemaining > 0) {
      return;
    }

    const projectile = this.enemyProjectileGroup.getFirstDead(false) as Projectile | null;
    if (!projectile) {
      return;
    }

    const dirX = dx / distance;
    const dirY = dy / distance;
    const projectileColor = this.getEnemyProjectileVisualColor(rangedSkill, enemy.runtimeData.config.color);
    this.playEnemyProjectileMuzzleFlash(rangedSkill.id, enemy.x, enemy.y - scaleBattle(4), dirX, dirY, projectileColor);
    projectile.fire(
      enemy.x,
      enemy.y - scaleBattle(4),
      dirX,
      dirY,
      projectileSpeed,
      this.getEnemySkillDamage(enemy, rangedSkill),
      attackRange,
      false,
      0,
      rangedSkill.projectileVisualType || 'enemy_projectile',
      rangedSkill.id,
      enemy.runtimeData.uid,
    );
    enemy.runtimeData.rangedAttackCooldownRemaining = cooldownMs;
  }

  private findEnemyByProjectileSourceUid(enemyUid: number | null): EnemyEntity | null {
    if (enemyUid == null || !Number.isFinite(enemyUid)) {
      return null;
    }

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (enemy.active && enemy.runtimeData?.uid === enemyUid) {
        return enemy;
      }
    }

    return null;
  }

  private findEnemyByUid(enemyUid: number | null): EnemyEntity | null {
    if (enemyUid == null || !Number.isFinite(enemyUid)) {
      return null;
    }

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (enemy.active && enemy.runtimeData?.uid === enemyUid) {
        return enemy;
      }
    }

    return null;
  }

  private getEnemyProjectileVisualColor(skill: Pick<SkillRow, 'color'> | null, fallbackColor: string): number {
    const parsed = Number.parseInt(skill?.color || fallbackColor, 16);
    return Number.isFinite(parsed) ? parsed : 0xe74c3c;
  }

  private playEnemyProjectileMuzzleFlash(skillId: string, x: number, y: number, dirX: number, dirY: number, color: number): void {
    const flash = this.add.graphics().setDepth(23);
    const trail = this.add.graphics().setDepth(22);
    const flashRadius = scaleBattle(10);
    const trailLength = scaleBattle(18);

    flash.fillStyle(color, 0.42);
    flash.fillCircle(x, y, flashRadius);
    flash.lineStyle(scaleBattle(2), color, 0.88);
    flash.strokeCircle(x, y, flashRadius * 1.25);

    trail.lineStyle(scaleBattle(2), color, 0.5);
    trail.beginPath();
    trail.moveTo(x, y);
    trail.lineTo(x - dirX * trailLength, y - dirY * trailLength);
    trail.strokePath();

    if (skillId === 'skill_enemy_ranged_bone_dragon_breath') {
      flash.lineStyle(scaleBattle(3), 0xf8f1df, 0.78);
      flash.strokeCircle(x, y, flashRadius * 1.7);
      trail.lineStyle(scaleBattle(3), color, 0.34);
      trail.beginPath();
      trail.moveTo(x, y);
      trail.lineTo(x - dirX * trailLength * 1.35, y - dirY * trailLength * 1.35);
      trail.strokePath();
    }

    if (skillId === 'skill_enemy_ranged_forest_king_seed_burst') {
      for (let i = 0; i < 3; i++) {
        const angle = Math.atan2(dirY, dirX) + (i - 1) * 0.42;
        trail.lineStyle(scaleBattle(2), 0xdcf6b0, 0.54);
        trail.beginPath();
        trail.moveTo(x, y);
        trail.lineTo(x - Math.cos(angle) * trailLength * 0.95, y - Math.sin(angle) * trailLength * 0.95);
        trail.strokePath();
      }
    }

    if (skillId === 'skill_enemy_ranged_flame_dragon_fireball') {
      flash.fillStyle(0xffef9a, 0.22);
      flash.fillCircle(x, y, flashRadius * 1.35);
      trail.lineStyle(scaleBattle(3), 0xffc56a, 0.44);
      trail.beginPath();
      trail.moveTo(x, y);
      trail.lineTo(x - dirX * trailLength * 1.2, y - dirY * trailLength * 1.2);
      trail.strokePath();
    }

    this.tweens.add({
      targets: [flash, trail],
      alpha: 0,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 120,
      onComplete: () => {
        flash.destroy();
        trail.destroy();
      },
    });
  }

  private playEnemyProjectileHitEffect(x: number, y: number, color: number, skillId: string = ''): void {
    const burst = this.add.graphics().setDepth(24);
    const ringRadius = scaleBattle(18);

    burst.lineStyle(scaleBattle(3), color, 0.95);
    burst.strokeCircle(x, y, ringRadius);
    burst.fillStyle(color, 0.18);
    burst.fillCircle(x, y, ringRadius * 0.7);

    for (let i = 0; i < 4; i++) {
      const angle = (Math.PI * 2 * i) / 4;
      const innerX = x + Math.cos(angle) * scaleBattle(6);
      const innerY = y + Math.sin(angle) * scaleBattle(6);
      const outerX = x + Math.cos(angle) * scaleBattle(20);
      const outerY = y + Math.sin(angle) * scaleBattle(20);
      burst.lineStyle(scaleBattle(2), color, 0.8);
      burst.beginPath();
      burst.moveTo(innerX, innerY);
      burst.lineTo(outerX, outerY);
      burst.strokePath();
    }

    if (skillId === 'skill_enemy_ranged_bone_dragon_breath') {
      burst.lineStyle(scaleBattle(2), 0xf7f0de, 0.74);
      burst.strokeCircle(x, y, ringRadius * 1.45);
    }

    if (skillId === 'skill_enemy_ranged_forest_king_seed_burst') {
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6;
        const seedX = x + Math.cos(angle) * scaleBattle(12);
        const seedY = y + Math.sin(angle) * scaleBattle(12);
        burst.fillStyle(0xdff6af, 0.7);
        burst.fillCircle(seedX, seedY, scaleBattle(2.4));
      }
    }

    if (skillId === 'skill_enemy_ranged_flame_dragon_fireball') {
      burst.fillStyle(0xffd16e, 0.2);
      burst.fillCircle(x, y, ringRadius);
      burst.lineStyle(scaleBattle(2), 0xfff3bf, 0.86);
      burst.strokeCircle(x, y, ringRadius * 1.28);
    }

    this.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 160,
      onComplete: () => burst.destroy(),
    });
  }

  private playPlayerMeleeHitEffect(
    x: number,
    y: number,
    skill: Pick<SkillRow, 'id' | 'color'> | null,
  ): void {
    const slash = this.add.graphics().setDepth(24);
    slash.setPosition(x, y);
    const tint = skill?.color ? parseInt(skill.color, 16) || 0xffd27a : 0xffd27a;
    if (skill?.id === 'skill_weapon_greatsword') {
      slash.lineStyle(scaleBattle(4), tint, 0.92);
      slash.beginPath();
      slash.moveTo(-scaleBattle(20), scaleBattle(14));
      slash.lineTo(scaleBattle(22), -scaleBattle(16));
      slash.strokePath();
      slash.lineStyle(scaleBattle(2.5), 0xfff3cf, 0.72);
      slash.beginPath();
      slash.moveTo(-scaleBattle(10), scaleBattle(18));
      slash.lineTo(scaleBattle(26), -scaleBattle(6));
      slash.strokePath();
      slash.fillStyle(tint, 0.2);
      slash.fillCircle(0, 0, scaleBattle(12));
      slash.fillStyle(0xf7ead3, 0.12);
      slash.fillCircle(0, 0, scaleBattle(18));
    } else {
      slash.lineStyle(scaleBattle(3), tint, 0.9);
      slash.beginPath();
      slash.moveTo(-scaleBattle(16), scaleBattle(10));
      slash.lineTo(scaleBattle(18), -scaleBattle(12));
      slash.strokePath();
      slash.lineStyle(scaleBattle(2), 0xffffff, 0.65);
      slash.beginPath();
      slash.moveTo(-scaleBattle(6), -scaleBattle(14));
      slash.lineTo(scaleBattle(12), scaleBattle(8));
      slash.strokePath();
      if (skill?.id === 'skill_weapon_sword_shield') {
        slash.lineStyle(scaleBattle(2), tint, 0.58);
        slash.beginPath();
        slash.moveTo(-scaleBattle(18), -scaleBattle(2));
        slash.lineTo(scaleBattle(10), -scaleBattle(18));
        slash.strokePath();
      }
      slash.fillStyle(tint, 0.16);
      slash.fillCircle(0, 0, scaleBattle(10));
    }

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: 1.18,
      scaleY: 1.18,
      duration: 120,
      onComplete: () => slash.destroy(),
    });
  }

  // ── 事件处理 ──────────────────────────────────────

  /**
   * 尝试对怪物应用随机异常状态
   *
   * 遍历当前所有可触发的异常类型，按各自概率独立判定。
   * 同一次攻击最多触发 1 种异常（第一个成功的生效）。
   */
  private tryApplyAbnormal(
    enemy: EnemyEntity,
    dirX: number,
    dirY: number,
    skill: Pick<SkillRow, 'abnormalType' | 'abnormalTriggerRate' | 'abnormalShakeDuration' | 'abnormalShakeIntensity'> | null = null,
  ): void {
    if (!enemy.active || enemy.getHpPercent() <= 0) {
      return;
    }

    const isBoss = enemy.runtimeData.config.type === 'boss_final' ||
                   enemy.runtimeData.config.type === 'boss_elite';

    const abnormalSources = this.collectAbnormalSources(skill);

    for (const source of abnormalSources) {
      if (source.triggerRate <= 0) continue;

      const result = this.abnormalSystem.tryTrigger({
        stateId: source.stateId,
        triggerRate: source.triggerRate,
        dirX,
        dirY,
        isBoss,
      });

      if (result.triggered && result.abnormal) {
        const stateId = source.stateId;
        this.applyTriggeredAbnormal(enemy, result, stateId, isBoss, true, dirX, dirY);

        if (source.shakeDuration > 0 && source.shakeIntensity > 0) {
          this.cameras.main.shake(source.shakeDuration, source.shakeIntensity);
        }

        // 每次攻击最多触发 1 种异常
        break;
      }
    }
  }

  private applyTriggeredAbnormal(
    enemy: EnemyEntity,
    result: NonNullable<ReturnType<AbnormalStateSystem['tryTrigger']>>,
    stateId: string,
    isBoss: boolean,
    triggerMercenaryEnter: boolean,
    dirX: number,
    dirY: number,
  ): void {
    if (!result.abnormal || !result.config) {
      return;
    }

    enemy.runtimeData.activeAbnormals = enemy.runtimeData.activeAbnormals.filter(
      ab => ab.stateId !== stateId,
    );
    enemy.runtimeData.activeAbnormals.push(result.abnormal);
    enemy.applyAbnormalPresentation(result.abnormal, result.config);

    const abnormalColor = result.config.highlightColor ? `#${result.config.highlightColor}` : '#ffffff';
    this.showAbnormalText(enemy.x, enemy.y, `${result.config.name}!`, abnormalColor);

    EventBus.emit(GameEvents.ABNORMAL_TRIGGERED, {
      stateId,
      enemyUid: enemy.runtimeData.uid,
      isBoss,
    });

    if (triggerMercenaryEnter) {
      this.checkMercenaryEnter(stateId, enemy.x, enemy.y);
    }

    this.handlePassiveAbnormalTrigger(enemy, stateId, dirX, dirY);
  }

  private collectAbnormalSources(
    skill: Pick<SkillRow, 'abnormalType' | 'abnormalTriggerRate' | 'abnormalShakeDuration' | 'abnormalShakeIntensity'> | null,
  ): Array<{ stateId: string; triggerRate: number; shakeDuration: number; shakeIntensity: number }> {
    const sources = new Map<string, { stateId: string; triggerRate: number; shakeDuration: number; shakeIntensity: number }>();

    if (skill?.abnormalType && skill.abnormalTriggerRate > 0) {
      sources.set(skill.abnormalType, {
        stateId: skill.abnormalType,
        triggerRate: skill.abnormalTriggerRate,
        shakeDuration: skill.abnormalShakeDuration,
        shakeIntensity: skill.abnormalShakeIntensity,
      });
    }

    for (const [stateId, rate] of this.abnormalTriggerRates.entries()) {
      if (rate <= 0) continue;
      const existing = sources.get(stateId);
      if (existing) {
        existing.triggerRate += rate;
      } else {
        sources.set(stateId, {
          stateId,
          triggerRate: rate,
          shakeDuration: 0,
          shakeIntensity: 0,
        });
      }
    }

    return Array.from(sources.values());
  }

  /** 异常状态文字提示 */
  private showAbnormalText(x: number, y: number, label: string, color: string): void {
    const text = this.add.text(x, y - 30, label, {
      fontSize: `${scaleUi(24)}px`, color, fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: scaleUi(5),
      backgroundColor: '#00000088', padding: { x: scaleUi(8), y: scaleUi(3) },
    }).setOrigin(0.5).setDepth(55);

    this.tweens.add({
      targets: text,
      y: y - scaleBattle(42),
      alpha: 0,
      duration: 900,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * 检查佣兵登场并处理连锁
   *
   * 连锁机制：
   * 1. 异常触发 → 检查有无佣兵响应该异常 → 佣兵登场执行技能
   * 2. 佣兵技能可能对范围内怪物造成异常 → 触发另一佣兵连锁登场
   * 3. 同一连锁中每佣兵最多登场 1 次
   * 4. 3 佣兵全部连锁 = 完美连锁特效
   */
  private checkMercenaryEnter(abnormalType: string, triggerX: number, triggerY: number): void {
    this.mercenarySystem.resetChainFlags();
    this.processMercenaryChain(abnormalType, triggerX, triggerY, 0);
  }

  private processMercenaryChain(
    abnormalType: string,
    triggerX: number,
    triggerY: number,
    chainDepth: number,
  ): void {
    const requests = this.mercenarySystem.checkEnterOnAbnormal(
      abnormalType, triggerX, triggerY,
    );

    if (requests.length === 0) return;

    for (const req of requests) {
      // 获取空闲佣兵实体
      const entity = this.mercenaryEntities.find(e => !e.active);
      if (!entity) continue;

      // 连锁数字提示
      if (chainDepth > 0) {
        this.showChainText(req.triggerX, req.triggerY, chainDepth);
      }

      // 慢镜头效果（短暂）
      this.cameras.main.shake(100, 0.005);
      this.time.timeScale = 0.5;
      this.time.delayedCall(200, () => {
        this.time.timeScale = 1;
      });

      EventBus.emit(GameEvents.MERCENARY_ENTER, {
        mercId: req.mercId,
        chainDepth,
      });
      this.mercenaryHUD.flashEnter(req.slotIndex);

      const heroStats = this.heroSystem.getFinalStats();
      const skillScale = this.mercenarySystem.getSkillDamageScale(req.mercId);
      const extraAttackCount = this.mercenarySystem.getExtraAttackCount(req.mercId);
      const awakening = this.mercenarySystem.getAwakeningBranch(req.mercId);

      // 佣兵登场技能的伤害回调
      const onSkillHit: MercenarySkillCallback = (
        sx: number, sy: number, radius: number, damage: number, grantAbnormal: string,
      ) => {
        // 对范围内所有怪物造成伤害
        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;

          const dx = enemy.x - sx;
          const dy = enemy.y - sy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (this.isEnemyWithinRadius(enemy, sx, sy, radius)) {
            const abMult = this.abnormalSystem.getDamageMultiplier(enemy.runtimeData.activeAbnormals);
            const died = enemy.takeDamage(damage, abMult);
            this.showDamageNumber(enemy.x, enemy.y, damage, true);

            if (died || !enemy.active || enemy.getHpPercent() <= 0) {
              continue;
            }

            // 佣兵技能也可以触发异常（用佣兵自身的赋予率）
            const triggerResult = this.abnormalSystem.tryTrigger({
              stateId: grantAbnormal,
              triggerRate: req.config.grantRate,
              dirX: dx / (dist || 1),
              dirY: dy / (dist || 1),
              isBoss: enemy.runtimeData.config.type === 'boss_final' ||
                      enemy.runtimeData.config.type === 'boss_elite',
            });

            if (triggerResult.triggered && triggerResult.abnormal) {
              this.applyTriggeredAbnormal(
                enemy,
                triggerResult,
                grantAbnormal,
                enemy.runtimeData.config.type === 'boss_final' || enemy.runtimeData.config.type === 'boss_elite',
                false,
                dx / (dist || 1),
                dy / (dist || 1),
              );

              // 连锁：延迟检查下一个佣兵
              this.time.delayedCall(300, () => {
                this.processMercenaryChain(grantAbnormal, enemy.x, enemy.y, chainDepth + 1);

                // 完美连锁检查
                if (this.mercenarySystem.isPerfectChain()) {
                  this.showPerfectChain();
                }
              });
            }
          }
        }
      };

      entity.enter(req.config, req.triggerX, req.triggerY, heroStats.attack * skillScale, onSkillHit, {
        awakened: Boolean(awakening),
        awakeningName: awakening?.name,
      });

      if (awakening) {
        this.showAbnormalText(req.triggerX, req.triggerY - 28, `觉醒 ${awakening.name}`, '#ffe08a');
        this.cameras.main.flash(120, 255, 235, 120);
      }

      if (extraAttackCount > 0) {
        for (let i = 0; i < extraAttackCount; i++) {
          this.time.delayedCall(420 + i * 220, () => {
            if (!entity.active) return;
            onSkillHit(
              entity.x,
              entity.y,
              this.scaleBattleDistance(Math.round(req.config.skillRadius * 0.65)),
              Math.max(1, Math.round(heroStats.attack * (0.9 + i * 0.15))),
              req.config.grantAbnormal,
            );
            this.showAbnormalText(entity.x, entity.y, i === 0 ? '追击!' : '觉醒追击!', '#7ee0a6');
          });
        }
      }
    }

    this.mercenaryHUD.update(
      this.mercenarySystem.getDeploySlots(),
      (mercId) => this.mercenarySystem.getConfig(mercId),
    );
  }

  /** 连锁数字提示 */
  private showChainText(x: number, y: number, chainNum: number): void {
    const text = this.add.text(x, y - 40, `CHAIN ${chainNum + 1}!`, {
      fontSize: uiFontPx(22), color: '#ff6600', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(60);

    this.tweens.add({
      targets: text,
      y: y - 90,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 1000,
      onComplete: () => text.destroy(),
    });
  }

  private getDisplayedSkills(): AcquiredSkill[] {
    const displayed = this.skillManager.getAcquiredSkills().map((skill) => ({
      config: skill.config,
      level: skill.level,
      cdRemaining: skill.cdRemaining,
      cooldownTotalMs: skill.cooldownTotalMs,
    }));

    const equippedWeapon = this.weaponSystem.getEquippedWeapon();
    if (!equippedWeapon) {
      return displayed;
    }

    const cooldownState = this.weaponSystem.getCooldownState();
    return displayed.map((skill) => {
      if (skill.config.id !== equippedWeapon.skillId) {
        return skill;
      }
      return {
        ...skill,
        cdRemaining: cooldownState.remaining,
        cooldownTotalMs: cooldownState.total,
      };
    });
  }

  private applyDebugSkillPreset(): void {
    const searchParams = new URLSearchParams(globalThis.location?.search || '');
    const raw = searchParams.get('skills');
    if (!raw) {
      return;
    }

    const entries = raw
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    for (const entry of entries) {
      const [skillId, levelText] = entry.split(':');
      const config = this.skillManager.getSkill(skillId);
      if (!config) {
        continue;
      }

      const requestedLevel = Math.max(1, Number(levelText) || 1);
      const targetLevel = config.maxLevel > 0 ? Math.min(config.maxLevel, requestedLevel) : requestedLevel;
      while ((this.skillManager.getAcquiredSkill(skillId)?.level || 0) < targetLevel) {
        this.skillManager.selectSkill(skillId);
      }
    }
  }

  private getNearestEnemyTarget(x: number, y: number): { x: number; y: number; distance: number } | null {
    let nearest: EnemyEntity | null = null;
    let minDistance = Number.POSITIVE_INFINITY;

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = enemy;
      }
    }

    if (!nearest) {
      return null;
    }

    return { x: nearest.x, y: nearest.y, distance: minDistance };
  }

  /** 完美连锁特效 */
  private showPerfectChain(): void {
    const cx = this.cameras.main.scrollX + GAME_WIDTH / 2;
    const cy = this.cameras.main.scrollY + GAME_HEIGHT / 2;

    const text = this.add.text(cx, cy, 'PERFECT CHAIN!', {
      fontSize: '32px', color: '#ffdd00', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100);

    this.cameras.main.flash(300, 255, 200, 50);

    this.tweens.add({
      targets: text,
      scaleX: 2,
      scaleY: 2,
      alpha: 0,
      duration: 1500,
      onComplete: () => text.destroy(),
    });

    EventBus.emit(GameEvents.MERCENARY_PERFECT_CHAIN, {});
  }

  // ── 事件处理（怪物/英雄） ──────────────────────────

  private onEnemyKilled(data: { uid: number; config: MonsterRow; x: number; y: number }): void {
    this.killCount++;
    this.skySealMarks.delete(data.uid);
    this.repelResonancePrimedUntil.delete(data.uid);
    this.queuedFallHarvests.delete(data.uid);
    this.handleSetOnKill(data);

    if (this.passiveHealOnKillPct > 0) {
      const healAmount = Math.max(1, Math.round(this.heroSystem.getFinalStats().maxHp * this.passiveHealOnKillPct));
      this.heroSystem.heal(healAmount);
      this.showAbnormalText(data.x, data.y - this.scaleBattleDistance(10), `+${healAmount}`, '#7dff9e');
    }
    this.tryTriggerBloodInstinctBerserk();

    // 掉落经验球
    const expDrop = data.config.expDrop;
    for (let i = 0; i < expDrop; i++) {
      const orb = this.orbGroup.getFirstDead(false) as ExpOrb | null;
      if (orb) {
        orb.drop(data.x, data.y, 1);
      }
    }

    // 掉落怒气
    const rageGain = Math.max(1, Math.round(data.config.rageDrop * this.shrineSystem.getRageGainMultiplier()));
    this.heroSystem.addRage(rageGain);

    // ── 副本进度 ──
    if (data.config.progressValue > 0) {
      const milestoneEvents = this.dungeonSystem.addProgress(data.config.progressValue);

      for (const evt of milestoneEvents) {
        this.spawnMilestoneEnemy(evt);
      }
    }

    // BOSS 击杀检查
    if (data.config.type === 'boss_final') {
      this.dungeonSystem.onBossKilled(data.config.id);
      if (this.dungeonSystem.isCleared()) {
        this.onDungeonCleared();
      }
    }
  }

  private onHeroDied(): void {
    if (this.battleResolutionState !== 'active') {
      return;
    }

    this.battleResolutionState = 'defeat_pending';
    this.freezeBattleForResolution();
    this.isPaused = true;
    this.heroActiveAbnormals = [];
    this.hero.clearAbnormalPresentation();
    this.hero.playDeath();

    this.time.delayedCall(1000, () => {
      this.showDefeatResult();
    });
  }

  private openBattleSettings(): void {
    if (this.battleResolutionState !== 'active' || this.isPaused) {
      return;
    }

    const state = this.heroSystem.getState();
    const selection = getGameState().campSelection;
    const chapter = this.dungeonSystem.getChapter(selection.chapterId);
    const difficulty = this.dungeonSystem.getDifficulty(selection.difficultyId);
    const hpPercent = state ? Math.round((state.currentHp / Math.max(1, this.heroSystem.getFinalStats().maxHp)) * 100) : 0;
    const elapsed = this.spawnSystem.getElapsed();

    this.isPaused = true;
    this.physics.world.pause();
    this.joystick.setEnabled(false);

    this.actionConfirmPanel.show({
      title: '战斗设置',
      subtitle: '可在这里中断本次挑战，但放弃会直接按失败结算。',
      badgeText: `${chapter?.name || selection.chapterId} · ${difficulty?.name || selection.difficultyId}`,
      accent: 0x556b8a,
      cancelLabel: '继续',
      confirmLabel: '放弃',
      confirmColor: 0xb6544b,
      confirmHint: '二次确认用于防止战斗中误触直接退出副本。',
      sections: [
        {
          title: '当前战况',
          body: `战斗时间 ${Math.floor(elapsed / 60)}:${Math.floor(elapsed % 60).toString().padStart(2, '0')}\n击杀 ${this.killCount} · 英雄血量 ${hpPercent}%\n副本进度 ${Math.round(this.dungeonSystem.getProgress() * 100)}%`,
        },
        {
          title: '放弃后结果',
          accent: 0xb6544b,
          body: '本次副本会立即结束，并展示失败结算。\n不会获得通关奖励，但仍可在结算页再次挑战或返回营地。',
        },
      ],
      onConfirm: () => this.abandonBattle(),
      onClose: () => {
        if (this.battleResolutionState !== 'active') {
          return;
        }
        this.isPaused = false;
        this.physics.world.resume();
        this.joystick.setEnabled(true);
      },
    });
  }

  private abandonBattle(): void {
    if (this.battleResolutionState !== 'active') {
      return;
    }

    this.battleResolutionState = 'defeat_pending';
    this.freezeBattleForResolution();
    this.heroActiveAbnormals = [];
    this.hero.clearAbnormalPresentation();
    this.showDefeatResult();
  }

  private onRageActivated(): void {
    const state = this.heroSystem.getState();
    if (!state || this.abnormalSystem.isAttackDisabled(this.heroActiveAbnormals) || !this.heroSystem.consumeRage()) {
      return;
    }

    if (this.activeSetBonus?.setAffixId === 'reaper' && this.activeSetBonus.threshold >= 2) {
      this.rageWindowUntil = this.time.now + 3500;
    }

    const rageSkill = this.skillManager.getRageSkill(state.heroId);
    this.playRageCastFeedback(rageSkill);
    if (rageSkill) {
      this.executeRegisteredSkill(rageSkill, rageSkill.effectValue, true);
      return;
    }

    const fallbackDamage = Math.round(this.heroSystem.getFinalStats().attack * 5 * this.awakeningSystem.getRageSkillMultiplier());
    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      enemy.takeDamage(fallbackDamage);
      this.showDamageNumber(enemy.x, enemy.y, fallbackDamage, true);
    }
    this.cameras.main.flash(300, 255, 200, 50);
  }

  private applyGemAndSetPassives(delta: number, finalStats: { attack: number }): void {
    if (this.gemHpRegen > 0) {
      this.gemRegenTimer += delta;
      const ticks = Math.floor(this.gemRegenTimer / 1000);
      if (ticks > 0) {
        this.gemRegenTimer -= ticks * 1000;
        this.heroSystem.heal(Math.max(1, Math.round(this.gemHpRegen * ticks)));
      }
    }

    if (this.time.now < this.invulnerableUntil) {
      this.hero.setAlpha(this.hero.alpha < 1 ? 1 : 0.45);
    } else if (this.hero.alpha !== 1) {
      this.hero.setAlpha(1);
    }

    if (this.activeSetBonus?.setAffixId !== 'windwalker' || this.activeSetBonus.threshold < 2) {
      return;
    }

    if (this.hero.moveInput.length() <= 0.05) {
      return;
    }

    this.trailTimer -= delta;
    if (this.trailTimer > 0) {
      return;
    }

    this.trailTimer = this.activeSetBonus.threshold >= 12 ? 220 : 420;
    const radius = this.scaleBattleDistance(this.activeSetBonus.threshold >= 12 ? 110 : 78);
    const damageRatio = this.activeSetBonus.threshold >= 8 ? 0.25 : 0.1;
    const damage = Math.max(1, Math.round(finalStats.attack * damageRatio));

    const circle = this.add.graphics().setDepth(22);
    circle.lineStyle(2, 0x66ddff, 0.65);
    circle.strokeCircle(this.hero.x, this.hero.y, radius);
    circle.fillStyle(0x66ddff, 0.08);
    circle.fillCircle(this.hero.x, this.hero.y, radius);
    this.tweens.add({
      targets: circle,
      alpha: 0,
      duration: 280,
      onComplete: () => circle.destroy(),
    });

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      const dx = enemy.x - this.hero.x;
      const dy = enemy.y - this.hero.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (!this.isEnemyWithinRadius(enemy, this.hero.x, this.hero.y, radius)) continue;

      enemy.takeDamage(damage);
      this.showDamageNumber(enemy.x, enemy.y, damage);
      if (this.activeSetBonus.threshold >= 5) {
        enemy.applyKnockback(dx / (dist || 1), dy / (dist || 1), this.scaleBattleDistance(40));
      }
    }
  }

  private handleSetOnAttack(x: number, y: number): void {
    if (this.activeSetBonus?.setAffixId !== 'berserker' || this.activeSetBonus.threshold < 2) {
      return;
    }

    this.setHitCounter++;
    const interval = this.activeSetBonus.threshold >= 8 ? 3 : 5;
    if (this.setHitCounter % interval !== 0) {
      return;
    }

    this.triggerSetShockwave(x, y, this.activeSetBonus.threshold >= 8 ? 0.45 : 0.25, this.activeSetBonus.threshold >= 5 ? 140 : 90, this.activeSetBonus.threshold >= 5);
    this.showAbnormalText(x, y, '冲击波!', '#ff8844');
  }

  private tryTriggerImmortal(incomingDamage: number): boolean {
    if (this.activeSetBonus?.setAffixId !== 'immortal' || this.activeSetBonus.threshold < 2 || this.immortalCharges <= 0) {
      return false;
    }

    const state = this.heroSystem.getState();
    if (!state || state.currentHp > incomingDamage) {
      return false;
    }

    this.immortalCharges--;
    const healRatio = this.activeSetBonus.threshold >= 5 ? 0.3 : 0.12;
    const healAmount = Math.max(1, Math.round(this.heroSystem.getFinalStats().maxHp * healRatio));
    this.heroSystem.heal(healAmount);
    if (this.activeSetBonus.threshold >= 12) {
      this.invulnerableUntil = this.time.now + 3000;
    }
    this.showAbnormalText(this.hero.x, this.hero.y, '不朽!', '#ffe27a');
    return true;
  }

  private handleReflector(enemy: EnemyEntity, damage: number): void {
    if (this.activeSetBonus?.setAffixId !== 'reflector' || this.activeSetBonus.threshold < 2) {
      return;
    }

    const chance = this.activeSetBonus.threshold >= 5 ? 0.25 : 0.15;
    if (Math.random() > chance) {
      return;
    }

    const reflectDamage = Math.max(1, Math.round(damage * (this.activeSetBonus.threshold >= 8 ? 1 : 0.5)));
    enemy.takeDamage(reflectDamage);
    this.showDamageNumber(enemy.x, enemy.y, reflectDamage, true);
    this.showAbnormalText(this.hero.x, this.hero.y, '反噬!', '#88ffaa');

    if (this.activeSetBonus.threshold >= 8) {
      this.heroSystem.heal(Math.max(1, Math.round(reflectDamage * 0.25)));
    }
    if (this.activeSetBonus.threshold >= 12) {
      this.triggerSetShockwave(this.hero.x, this.hero.y, 0.2, 90, false);
    }
  }

  private handleSetOnKill(data: { uid: number; config: MonsterRow; x: number; y: number }): void {
    if (!this.activeSetBonus) {
      return;
    }

    if (this.activeSetBonus.setAffixId === 'reaper' && this.activeSetBonus.threshold >= 2 && this.time.now < this.rageWindowUntil) {
      const rageGain = this.activeSetBonus.threshold >= 12 ? 50 : this.activeSetBonus.threshold >= 5 ? 35 : 20;
      this.heroSystem.addRage(rageGain);
      if (this.activeSetBonus.threshold >= 8) {
        this.triggerSetShockwave(data.x, data.y, 0.35, 105, false);
      }
    }

    if (this.activeSetBonus.setAffixId === 'splitter' && this.activeSetBonus.threshold >= 2) {
      if (this.splitterSpawnedUids.has(data.uid)) {
        this.splitterSpawnedUids.delete(data.uid);
        return;
      }

      const chance = this.activeSetBonus.threshold >= 12 ? 0.5 : this.activeSetBonus.threshold >= 5 ? 0.3 : 0.2;
      if (Math.random() < chance) {
        this.spawnSplitterMinions(data.config, data.x, data.y, this.activeSetBonus.threshold >= 12 ? 3 : 2);
        if (this.activeSetBonus.threshold >= 8) {
          this.triggerSetShockwave(data.x, data.y, 0.2, 80, false);
        }
        this.showAbnormalText(data.x, data.y, '分裂!', '#ff88dd');
      }
    }
  }

  private spawnSplitterMinions(config: MonsterRow, x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const enemy = this.enemyGroup.getFirstDead(false) as EnemyEntity | null;
      if (!enemy) continue;

      const offsetX = (Math.random() - 0.5) * this.scaleBattleDistance(80);
      const offsetY = (Math.random() - 0.5) * this.scaleBattleDistance(80);
      enemy.spawn(config, x + offsetX, y + offsetY, this.dungeonSystem.getStatMultiplier() * 0.45);
      if (enemy.runtimeData) {
        this.splitterSpawnedUids.add(enemy.runtimeData.uid);
      }
    }
  }

  private triggerSetShockwave(originX: number, originY: number, damageRatio: number, radius: number, knockback: boolean): void {
    const damage = Math.max(1, Math.round(this.heroSystem.getFinalStats().attack * damageRatio));
    const scaledRadius = this.scaleBattleDistance(radius);

    const circle = this.add.graphics().setDepth(24);
    circle.lineStyle(3, 0xffaa55, 0.75);
    circle.strokeCircle(originX, originY, scaledRadius);
    circle.fillStyle(0xffaa55, 0.12);
    circle.fillCircle(originX, originY, scaledRadius);
    this.tweens.add({
      targets: circle,
      alpha: 0,
      duration: 250,
      onComplete: () => circle.destroy(),
    });

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      const dx = enemy.x - originX;
      const dy = enemy.y - originY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (!this.isEnemyWithinRadius(enemy, originX, originY, scaledRadius)) continue;

      enemy.takeDamage(damage);
      this.showDamageNumber(enemy.x, enemy.y, damage, true);
      if (knockback) {
        enemy.applyKnockback(dx / (dist || 1), dy / (dist || 1), this.scaleBattleDistance(60));
      }
      const setThreshold = this.activeSetBonus?.threshold ?? 0;
      if (setThreshold >= 12) {
        enemy.applyKnockdownVisual(1000);
      }
    }
  }

  // ── 3选1技能系统 ──────────────────────────────────

  /** 显示3选1技能选择面板 */
  private showSkillPick(): void {
    this.isPaused = true;
    this.physics.world.pause();
    this.joystick.setEnabled(false);
    const candidates = this.skillManager.drawCandidates(3);
    if (candidates.length === 0) {
      // 技能全满级，跳过选择
      this.pendingLevelUps = 0;
      this.isPaused = false;
      this.physics.world.resume();
      this.joystick.setEnabled(true);
      return;
    }

    const acquiredMap = new Map(
      this.skillManager.getAcquiredSkills().map(s => [s.config.id, s]),
    );
    const state = this.heroSystem.getState();
    this.skillPickPanel.show(candidates, acquiredMap, state?.level || 1);
  }

  /** 技能选择回调 */
  private onSkillPicked(skillId: string): void {
    this.skillManager.selectSkill(skillId);
    this.refreshPassiveSkillRuntime();

    // 刷新技能栏
    this.skillBarHUD.refresh(this.getDisplayedSkills());

    // 处理连续升级（攒多级时逐一弹窗）
    this.pendingLevelUps--;
    if (this.pendingLevelUps > 0) {
      this.time.delayedCall(200, () => {
        if (!this.tryOpenAwakeningFlow()) {
          this.showSkillPick();
        }
      });
    } else {
      this.isPaused = false;
      this.physics.world.resume();
      this.joystick.setEnabled(true);
    }
  }

  private tryOpenAwakeningFlow(): boolean {
    const state = this.heroSystem.getState();
    if (!state || this.awakeningResolved || state.level < 10 || !this.shrineSystem.isAwakeningUnlocked()) {
      return false;
    }

    const hero = this.heroSystem.getHeroConfig(state.heroId);
    const outside = this.awakeningSystem.getOutsideBranch(state.heroId);
    this.isPaused = true;
    this.physics.world.pause();
    this.joystick.setEnabled(false);

    if (outside) {
      this.applyAwakeningBranch(outside.id, true);
      this.time.delayedCall(350, () => {
        if (this.pendingLevelUps > 0) {
          this.showSkillPick();
        } else {
          this.isPaused = false;
          this.physics.world.resume();
          this.joystick.setEnabled(true);
        }
      });
      return true;
    }

    const candidates = this.awakeningSystem.drawBattleChoices(state.heroId, 2);
    if (candidates.length === 0) {
      this.isPaused = false;
      this.physics.world.resume();
      this.joystick.setEnabled(true);
      return false;
    }

    this.awakeningPickPanel.show(candidates, hero?.name || state.heroId, false);
    return true;
  }

  private onAwakeningPicked(branchId: string): void {
    this.applyAwakeningBranch(branchId, false);

    if (this.pendingLevelUps > 0) {
      this.time.delayedCall(180, () => this.showSkillPick());
      return;
    }

    this.isPaused = false;
    this.physics.world.resume();
    this.joystick.setEnabled(true);
  }

  private applyAwakeningBranch(branchId: string, divine: boolean): void {
    const state = this.heroSystem.getState();
    if (!state) return;

    const branch = this.awakeningSystem.activateBattleBranch(state.heroId, branchId, divine);
    if (!branch) return;

    this.awakeningResolved = true;
    this.heroSystem.updateStatSource('awakening', this.awakeningSystem.getBattleStatBonus(state.statSources.base));
    this.heroSystem.heal(999999);
    this.showAbnormalText(this.hero.x, this.hero.y, divine ? '神性觉醒!' : '觉醒!', divine ? '#c77dff' : '#5dade2');
    this.showSkillNameText(branch.name, divine ? 0xc77dff : 0x5dade2);
  }

  /** 执行主动技能效果 */
  private executeActiveSkill(skill: import('../systems/combat/SkillManager').AcquiredSkill): void {
    this.executeRegisteredSkill(skill.config, this.skillManager.getEffectValue(skill), false, skill.level);
    this.tryTriggerManaResonanceEcho();
    this.skillBarHUD.refresh(this.getDisplayedSkills());
  }

  private updatePassiveSkillProcs(delta: number): void {
    this.pruneTimedEnemyMap(this.skySealMarks);
    this.pruneTimedEnemyMap(this.repelResonancePrimedUntil);
    this.processQueuedFallHarvests();

    const lifeSpring = this.skillManager.getAcquiredSkill('skill_life_spring');
    if (!lifeSpring || lifeSpring.level < lifeSpring.config.maxLevel) {
      this.lifeSpringPulseTimer = 0;
      return;
    }

    const pulseEvery = this.getMaxUpgradeValue(lifeSpring.config, lifeSpring.level, 'regenPulseEvery');
    if (pulseEvery <= 0) {
      return;
    }

    this.lifeSpringPulseTimer += delta;
    if (this.lifeSpringPulseTimer < pulseEvery * 1000) {
      return;
    }

    this.lifeSpringPulseTimer = 0;
    this.executeLifeSpringPulse(lifeSpring.config, lifeSpring.level);
  }

  private applySkillDamage(
    enemy: EnemyEntity,
    damage: number,
    sourceX: number,
    sourceY: number,
    skill: Pick<SkillRow, 'abnormalType' | 'abnormalTriggerRate' | 'abnormalShakeDuration' | 'abnormalShakeIntensity'> | null = null,
    isCrit: boolean = false,
  ): void {
    const critResult = isCrit ? { damage, isCrit: true } : this.rollPlayerCriticalDamage(damage);
    const abMult = this.abnormalSystem.getDamageMultiplier(enemy.runtimeData.activeAbnormals);
    const died = enemy.takeDamage(critResult.damage, abMult);
    this.showDamageNumber(enemy.x, enemy.y, critResult.damage, critResult.isCrit || abMult > 1.0);
    this.tryTriggerSkySealFollowUp(enemy);

    if (died || !enemy.active || enemy.getHpPercent() <= 0) {
      if (critResult.isCrit) {
        this.tryTriggerLethalPrecisionCritKill(enemy.x, enemy.y, critResult.damage);
      }
      return;
    }

    const dx = enemy.x - sourceX;
    const dy = enemy.y - sourceY;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    this.tryApplyAbnormal(enemy, dx / len, dy / len, skill);
    this.handleSetOnAttack(enemy.x, enemy.y);
  }

  private executeRegisteredSkill(skill: SkillRow, effectValue: number, isRageSkill: boolean, skillLevel: number = 1): void {
    if (isRageSkill || skill.triggerType === 'manual_rage') {
      this.executeRageSkill(skill, effectValue);
      return;
    }

    const heroStats = this.heroSystem.getFinalStats();

    switch (skill.effectType) {
      case 'damage': {
        const damage = Math.round((effectValue + heroStats.attack * 0.5) * this.getSkillDamageMultiplier());
        const color = parseInt(skill.color, 16) || 0xff6600;

        if (skill.id === 'skill_frost_nova') {
          this.executeFrostNovaSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_multi_shot') {
          this.executeMultiShotSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_fire_tornado') {
          this.executeFireTornadoSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_shadow_dash') {
          this.executeShadowDashSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_chain_lightning') {
          this.executeChainLightningSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_gale_lift') {
          this.executeGaleLiftSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_iron_tide') {
          this.executeIronTideSkill(skill, skillLevel, damage, color);
          break;
        }

        if (skill.id === 'skill_falling_star_nail') {
          this.executeFallingStarNailSkill(skill, skillLevel, damage, color);
          break;
        }

        const radius = this.scaleBattleDistance(skill.radius);
        const castPoint = this.resolveSkillCastPoint(skill, radius);
        const aimVec = this.getSkillAimVector(skill);

        const circle = this.add.graphics().setDepth(25);
        if (skill.targetingMode === 'type2') {
          const halfAngle = (this.DIRECTIONAL_SKILL_HALF_ANGLE_DEGREES * Math.PI) / 180;
          const centerAngle = Math.atan2(aimVec.y, aimVec.x);
          circle.fillStyle(color, 0.15);
          circle.lineStyle(3, color, 0.8);
          circle.beginPath();
          circle.moveTo(this.hero.x, this.hero.y);
          circle.arc(this.hero.x, this.hero.y, radius, centerAngle - halfAngle, centerAngle + halfAngle, false);
          circle.closePath();
          circle.fillPath();
          circle.strokePath();
          circle.lineStyle(2, color, 0.7);
          circle.beginPath();
          circle.moveTo(this.hero.x, this.hero.y);
          circle.lineTo(castPoint.x + aimVec.x * scaleBattle(8), castPoint.y + aimVec.y * scaleBattle(8));
          circle.strokePath();
        } else {
          circle.lineStyle(3, color, 0.8);
          circle.strokeCircle(castPoint.x, castPoint.y, radius);
          circle.fillStyle(color, 0.15);
          circle.fillCircle(castPoint.x, castPoint.y, radius);
        }

        this.tweens.add({
          targets: circle,
          alpha: 0,
          duration: 500,
          onComplete: () => circle.destroy(),
        });

        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          if (!this.isEnemyInsideSkillArea(enemy, skill, castPoint.x, castPoint.y, radius)) continue;
          this.applySkillDamage(enemy, damage, castPoint.x, castPoint.y, skill);
        }

        this.showSkillNameText(skill.name, color);
        break;
      }
      case 'heal': {
        const healAmount = Math.round(heroStats.maxHp * effectValue);

        if (skill.id === 'skill_healing_light') {
          this.executeHealingLightSkill(skill, skillLevel, healAmount, heroStats.attack, 0x88ff88);
          break;
        }

        this.heroSystem.heal(healAmount);

        const healText = this.add.text(this.hero.x, this.hero.y - 30, `+${healAmount}`, {
          fontSize: uiFontPx(18), color: '#88ff88', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(50);
        this.tweens.add({
          targets: healText,
          y: this.hero.y - 70,
          alpha: 0,
          duration: 800,
          onComplete: () => healText.destroy(),
        });

        this.showSkillNameText(skill.name, 0x88ff88);

        if (skill.abnormalType && skill.abnormalTriggerRate > 0 && skill.radius > 0) {
          const radius = this.scaleBattleDistance(skill.radius);
          const pulse = this.add.graphics().setDepth(25);
          pulse.lineStyle(3, 0x88ff88, 0.7);
          pulse.strokeCircle(this.hero.x, this.hero.y, radius);
          pulse.fillStyle(0x88ff88, 0.1);
          pulse.fillCircle(this.hero.x, this.hero.y, radius);
          this.tweens.add({
            targets: pulse,
            alpha: 0,
            duration: 400,
            onComplete: () => pulse.destroy(),
          });

          for (const child of this.enemyGroup.getChildren()) {
            const enemy = child as EnemyEntity;
            if (!enemy.active) continue;
            if (!this.isEnemyWithinRadius(enemy, this.hero.x, this.hero.y, radius)) continue;

            const dx = enemy.x - this.hero.x;
            const dy = enemy.y - this.hero.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            this.tryApplyAbnormal(enemy, dx / len, dy / len, skill);
          }
        }
        break;
      }
    }
  }

  private executeFrostNovaSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const aim = this.getSkillAimVector(skill);
    const spikeCount = Math.max(1, skill.hitCount + Math.round(this.getUpgradeValue(skill, skillLevel, 'projectileCount')));
    const spread = skill.coneAngleDeg + this.getUpgradeValue(skill, skillLevel, 'coneAngleDeg');
    const range = this.scaleBattleDistance(skill.radius);
    const speed = this.scaleBattleDistance(skill.projectileSpeed || 420);
    const travelMs = Math.max(120, Math.round((range / Math.max(1, speed)) * 1000));
    const angles = this.getSpreadAngles(spikeCount, spread);

    for (const angle of angles) {
      const dir = this.rotateVector(aim.x, aim.y, angle);
      const endX = this.hero.x + dir.x * range;
      const endY = this.hero.y + dir.y * range;
      this.playLinearSkillTrace(this.hero.x, this.hero.y, endX, endY, color, 3, 160);
      this.spawnPlayerProjectile(this.hero.x, this.hero.y, dir.x, dir.y, speed, damage, range, false, 0, 'frost_spike', skill.id, skillLevel, 'frost_spike');

      const terminalRadius = this.scaleBattleDistance(this.getMaxUpgradeValue(skill, skillLevel, 'terminalBurstRadius'));
      if (terminalRadius > 0) {
        const factor = this.getMaxUpgradeValue(skill, skillLevel, 'terminalBurstDamageFactor') || 0.7;
        this.time.delayedCall(travelMs, () => {
          this.playTerminalBurstEffect(endX, endY, color, terminalRadius);
          for (const child of this.enemyGroup.getChildren()) {
            const enemy = child as EnemyEntity;
            if (!enemy.active) continue;
            if (!this.isEnemyWithinRadius(enemy, endX, endY, terminalRadius)) continue;
            this.applySkillDamage(enemy, Math.round(damage * factor), endX, endY, skill, true);
          }
        });
      }
    }

    this.showSkillNameText(skill.name, color);
  }

  private executeMultiShotSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const aim = this.getSkillAimVector(skill);
    const arrowCount = Math.max(1, skill.hitCount + Math.round(this.getUpgradeValue(skill, skillLevel, 'projectileCount')));
    const spread = skill.coneAngleDeg + this.getUpgradeValue(skill, skillLevel, 'coneAngleDeg');
    const range = this.scaleBattleDistance(skill.radius);
    const speed = this.scaleBattleDistance(skill.projectileSpeed || 460);
    const angles = this.getSpreadAngles(arrowCount, spread);

    for (const angle of angles) {
      const dir = this.rotateVector(aim.x, aim.y, angle);
      this.spawnPlayerProjectile(this.hero.x, this.hero.y, dir.x, dir.y, speed, damage, range, false, 0, 'volley_arrow', skill.id, skillLevel, 'multi_shot');
    }

    if (this.getMaxUpgradeValue(skill, skillLevel, 'followupProjectileCount') > 0) {
      const followupDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'followupDamageFactor') || 1.25;
      const followupPierce = this.getMaxUpgradeValue(skill, skillLevel, 'followupPierce') > 0;
      this.time.delayedCall(160, () => {
        this.spawnPlayerProjectile(this.hero.x, this.hero.y, aim.x, aim.y, speed * 1.12, Math.round(damage * followupDamageFactor), range * 1.2, followupPierce, 0, 'charge', skill.id, skillLevel, 'multi_shot_followup');
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private executeHealingLightSkill(skill: SkillRow, skillLevel: number, healAmount: number, attackValue: number, color: number): void {
    const orbitCount = Math.max(2, 2 + Math.round(this.getUpgradeValue(skill, skillLevel, 'orbitCount')));
    const pulseCount = Math.max(1, skill.hitCount + Math.round(this.getUpgradeValue(skill, skillLevel, 'hitCount')));
    const durationMs = Math.max(800, Math.round(skill.duration * 1000));
    const orbitRadius = this.scaleBattleDistance(skill.radius);
    const pulseHeal = Math.max(1, Math.round(healAmount / pulseCount));
    const pulseDamage = Math.max(1, Math.round(attackValue * 0.45));
    const feathers = Array.from({ length: orbitCount }, () => this.add.graphics().setDepth(25));
    let orbitAngle = 0;

    const drawFeathers = () => {
      orbitAngle += 0.18;
      feathers.forEach((feather, index) => {
        const angle = orbitAngle + (Math.PI * 2 * index) / orbitCount;
        const x = this.hero.x + Math.cos(angle) * orbitRadius;
        const y = this.hero.y + Math.sin(angle) * orbitRadius;
        feather.clear();
        feather.fillStyle(color, 0.18);
        feather.fillCircle(x, y, this.scaleBattleDistance(12));
        feather.lineStyle(2, 0xf6fff0, 0.92);
        feather.beginPath();
        feather.moveTo(x, y - this.scaleBattleDistance(10));
        feather.lineTo(x + this.scaleBattleDistance(6), y + this.scaleBattleDistance(8));
        feather.lineTo(x - this.scaleBattleDistance(6), y + this.scaleBattleDistance(8));
        feather.closePath();
        feather.strokePath();
      });
    };
    drawFeathers();

    const orbitEvent = this.time.addEvent({ delay: 40, loop: true, callback: drawFeathers });
    this.time.delayedCall(durationMs, () => {
      orbitEvent.remove(false);
      feathers.forEach((feather) => feather.destroy());
    });

    for (let index = 0; index < pulseCount; index++) {
      this.time.delayedCall(Math.round((durationMs / pulseCount) * index), () => {
        this.heroSystem.heal(pulseHeal);
        const pulse = this.add.graphics().setDepth(24);
        pulse.lineStyle(3, color, 0.68);
        pulse.strokeCircle(this.hero.x, this.hero.y, orbitRadius);
        pulse.fillStyle(color, 0.08);
        pulse.fillCircle(this.hero.x, this.hero.y, orbitRadius);
        this.tweens.add({
          targets: pulse,
          alpha: 0,
          duration: 220,
          onComplete: () => pulse.destroy(),
        });

        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          if (!this.isEnemyWithinRadius(enemy, this.hero.x, this.hero.y, orbitRadius)) continue;
          this.applySkillDamage(enemy, pulseDamage, this.hero.x, this.hero.y, skill, true);
        }
      });
    }

    const burstProjectileCount = Math.round(this.getMaxUpgradeValue(skill, skillLevel, 'burstProjectileCount'));
    if (burstProjectileCount > 0) {
      const burstDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'burstDamageFactor') || 0.35;
      this.time.delayedCall(durationMs, () => {
        const angles = this.getSpreadAngles(burstProjectileCount, this.getMaxUpgradeValue(skill, skillLevel, 'burstSpreadDeg') || 360);
        for (const angle of angles) {
          const dir = this.rotateVector(1, 0, angle);
          this.spawnPlayerProjectile(this.hero.x, this.hero.y, dir.x, dir.y, this.scaleBattleDistance(440), Math.round(pulseDamage * burstDamageFactor), this.scaleBattleDistance(180), false, 0, 'holy_burst', skill.id, skillLevel, 'healing_burst');
        }
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private executeGaleLiftSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const aim = this.getSkillAimVector(skill);
    const totalRange = this.scaleBattleDistance(skill.radius + this.getUpgradeValue(skill, skillLevel, 'radius'));
    const spread = skill.coneAngleDeg + this.getUpgradeValue(skill, skillLevel, 'coneAngleDeg');
    const segmentCount = Math.max(3, skill.hitCount || 3);
    const segmentRadius = this.scaleBattleDistance(34);
    const segmentDamage = Math.max(1, Math.round(damage * 0.72));

    for (let index = 0; index < segmentCount; index++) {
      const progress = (index + 1) / segmentCount;
      const distance = totalRange * progress;
      const widthAngle = segmentCount === 1 ? 0 : -spread * 0.5 + (spread / Math.max(1, segmentCount - 1)) * index;
      const dir = this.rotateVector(aim.x, aim.y, widthAngle * 0.4);
      const centerX = this.hero.x + dir.x * distance;
      const centerY = this.hero.y + dir.y * distance;

      this.time.delayedCall(index * 90, () => {
        const burst = this.add.graphics().setDepth(24);
        burst.setPosition(centerX, centerY);
        burst.lineStyle(3, color, 0.84);
        burst.beginPath();
        burst.moveTo(-segmentRadius * 0.9, segmentRadius * 0.15);
        burst.lineTo(0, -segmentRadius);
        burst.lineTo(segmentRadius * 0.9, segmentRadius * 0.15);
        burst.strokePath();
        burst.lineStyle(2, 0xf8fdff, 0.7);
        burst.beginPath();
        burst.moveTo(-segmentRadius * 0.55, segmentRadius * 0.36);
        burst.lineTo(0, -segmentRadius * 0.78);
        burst.lineTo(segmentRadius * 0.55, segmentRadius * 0.36);
        burst.strokePath();
        this.tweens.add({
          targets: burst,
          alpha: 0,
          scaleX: 1.16,
          scaleY: 1.16,
          duration: 160,
          onComplete: () => burst.destroy(),
        });

        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          if (!this.isEnemyWithinRadius(enemy, centerX, centerY, segmentRadius * 1.15)) continue;
          this.applySkillDamage(enemy, segmentDamage, centerX, centerY, skill, index === segmentCount - 1);
        }
      });
    }

    const splitCount = Math.round(this.getMaxUpgradeValue(skill, skillLevel, 'splitProjectileCount'));
    if (splitCount > 0) {
      const splitDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'splitDamageFactor') || 0.55;
      this.time.delayedCall(segmentCount * 90 + 60, () => {
        const terminalX = this.hero.x + aim.x * totalRange;
        const terminalY = this.hero.y + aim.y * totalRange;
        const splitAngles = splitCount === 1 ? [0] : [-26, 26].slice(0, splitCount);
        splitAngles.forEach((angle, index) => {
          const dir = this.rotateVector(aim.x, aim.y, angle);
          this.playLinearSkillTrace(terminalX, terminalY, terminalX + dir.x * this.scaleBattleDistance(92), terminalY + dir.y * this.scaleBattleDistance(92), color, 3, 140);
          this.spawnPlayerProjectile(terminalX, terminalY, dir.x, dir.y, this.scaleBattleDistance(skill.projectileSpeed || 480), Math.round(damage * splitDamageFactor), this.scaleBattleDistance(132), false, 0, 'projectile', skill.id, skillLevel, `gale_split_${index}`);
        });
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private executeIronTideSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const aim = this.getSkillAimVector(skill);
    const wallWidth = this.scaleBattleDistance(skill.radius + this.getUpgradeValue(skill, skillLevel, 'radius'));
    const durationMs = Math.max(900, Math.round((skill.duration + this.getUpgradeValue(skill, skillLevel, 'duration')) * 1000));
    const speed = this.scaleBattleDistance(skill.projectileSpeed || 220);
    const wall = this.add.graphics().setDepth(25);
    const hitCooldown = new Map<number, number>();
    const startX = this.hero.x + aim.x * this.scaleBattleDistance(32);
    const startY = this.hero.y + aim.y * this.scaleBattleDistance(32);
    wall.setPosition(startX, startY);
    wall.setRotation(Math.atan2(aim.y, aim.x));

    const redraw = () => {
      wall.clear();
      wall.fillStyle(color, 0.2);
      wall.fillRoundedRect(-this.scaleBattleDistance(18), -wallWidth * 0.5, this.scaleBattleDistance(36), wallWidth, this.scaleBattleDistance(8));
      wall.lineStyle(3, color, 0.82);
      wall.strokeRoundedRect(-this.scaleBattleDistance(18), -wallWidth * 0.5, this.scaleBattleDistance(36), wallWidth, this.scaleBattleDistance(8));
      wall.lineStyle(2, 0xfaf4dd, 0.65);
      wall.beginPath();
      wall.moveTo(-this.scaleBattleDistance(8), -wallWidth * 0.42);
      wall.lineTo(this.scaleBattleDistance(8), 0);
      wall.lineTo(-this.scaleBattleDistance(8), wallWidth * 0.42);
      wall.strokePath();
    };
    redraw();

    this.tweens.add({
      targets: wall,
      x: startX + aim.x * speed * (durationMs / 1000),
      y: startY + aim.y * speed * (durationMs / 1000),
      duration: durationMs,
      onUpdate: () => {
        redraw();
        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          const dx = enemy.x - wall.x;
          const dy = enemy.y - wall.y;
          const along = dx * aim.x + dy * aim.y;
          const side = Math.abs(-dx * aim.y + dy * aim.x);
          if (Math.abs(along) > this.scaleBattleDistance(24) || side > wallWidth * 0.54) continue;
          const uid = enemy.runtimeData?.uid;
          if (uid != null) {
            const nextAllowed = hitCooldown.get(uid) || 0;
            if (this.time.now < nextAllowed) continue;
            hitCooldown.set(uid, this.time.now + 180);
          }
          this.applySkillDamage(enemy, damage, wall.x, wall.y, skill);
        }
      },
      onComplete: () => wall.destroy(),
    });

    const followupCount = Math.round(this.getMaxUpgradeValue(skill, skillLevel, 'followupProjectileCount'));
    if (followupCount > 0) {
      const followupDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'followupDamageFactor') || 0.45;
      this.time.delayedCall(durationMs, () => {
        const endX = startX + aim.x * speed * (durationMs / 1000);
        const endY = startY + aim.y * speed * (durationMs / 1000);
        for (let index = 0; index < followupCount; index++) {
          this.time.delayedCall(index * 90, () => {
            const waveDistance = this.scaleBattleDistance(52 + index * 30);
            const waveX = endX + aim.x * waveDistance;
            const waveY = endY + aim.y * waveDistance;
            const waveRadius = this.scaleBattleDistance(42 + index * 8);
            this.playTerminalBurstEffect(waveX, waveY, color, waveRadius);
            for (const child of this.enemyGroup.getChildren()) {
              const enemy = child as EnemyEntity;
              if (!enemy.active) continue;
              if (!this.isEnemyWithinRadius(enemy, waveX, waveY, waveRadius)) continue;
              this.applySkillDamage(enemy, Math.round(damage * followupDamageFactor), waveX, waveY, skill, true);
            }
          });
        }
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private executeFallingStarNailSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const aim = this.getSkillAimVector(skill);
    const strikeCount = Math.max(1, skill.hitCount + Math.round(this.getUpgradeValue(skill, skillLevel, 'hitCount')));
    const spread = skill.coneAngleDeg + this.getUpgradeValue(skill, skillLevel, 'coneAngleDeg');
    const maxRange = this.scaleBattleDistance(skill.radius);
    const impactRadius = this.scaleBattleDistance(52);
    const angles = this.getSpreadAngles(strikeCount, spread);

    angles.forEach((angle, index) => {
      const progress = 0.42 + (index / Math.max(1, strikeCount - 1)) * 0.58;
      const dir = this.rotateVector(aim.x, aim.y, angle * 0.5);
      const impactX = this.hero.x + dir.x * maxRange * progress;
      const impactY = this.hero.y + dir.y * maxRange * progress;
      const delay = 120 + index * 110;

      const telegraph = this.add.graphics().setDepth(23);
      telegraph.lineStyle(2, color, 0.45);
      telegraph.strokeEllipse(impactX, impactY, impactRadius * 1.1, impactRadius * 0.48);
      this.tweens.add({
        targets: telegraph,
        alpha: 0.2,
        duration: delay,
        onComplete: () => telegraph.destroy(),
      });

      this.time.delayedCall(delay, () => {
        const nail = this.add.graphics().setDepth(25);
        nail.setPosition(impactX, impactY);
        nail.fillStyle(color, 0.24);
        nail.fillTriangle(0, -impactRadius * 1.1, impactRadius * 0.3, impactRadius * 0.4, -impactRadius * 0.3, impactRadius * 0.4);
        nail.lineStyle(3, 0xf8fbff, 0.75);
        nail.strokeTriangle(0, -impactRadius * 1.1, impactRadius * 0.3, impactRadius * 0.4, -impactRadius * 0.3, impactRadius * 0.4);
        nail.lineStyle(2, color, 0.82);
        nail.strokeCircle(0, 0, impactRadius * 0.78);
        this.tweens.add({
          targets: nail,
          alpha: 0,
          scaleX: 1.16,
          scaleY: 1.16,
          duration: 200,
          onComplete: () => nail.destroy(),
        });

        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          if (!this.isEnemyWithinRadius(enemy, impactX, impactY, impactRadius)) continue;
          this.applySkillDamage(enemy, damage, impactX, impactY, skill, true);
        }
      });
    });

    const splitCount = Math.round(this.getMaxUpgradeValue(skill, skillLevel, 'splitProjectileCount'));
    if (splitCount > 0) {
      const splitDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'splitDamageFactor') || 0.65;
      const terminalDelay = 120 + Math.max(0, strikeCount - 1) * 110 + 90;
      this.time.delayedCall(terminalDelay, () => {
        const terminalX = this.hero.x + aim.x * maxRange;
        const terminalY = this.hero.y + aim.y * maxRange;
        const splitAngles = splitCount === 1 ? [0] : [-24, 24].slice(0, splitCount);
        splitAngles.forEach((angle) => {
          const dir = this.rotateVector(aim.x, aim.y, angle);
          const impactX = terminalX + dir.x * this.scaleBattleDistance(66);
          const impactY = terminalY + dir.y * this.scaleBattleDistance(66);
          this.playTerminalBurstEffect(impactX, impactY, color, impactRadius * 0.86);
          for (const child of this.enemyGroup.getChildren()) {
            const enemy = child as EnemyEntity;
            if (!enemy.active) continue;
            if (!this.isEnemyWithinRadius(enemy, impactX, impactY, impactRadius * 0.86)) continue;
            this.applySkillDamage(enemy, Math.round(damage * splitDamageFactor), impactX, impactY, skill, true);
          }
        });
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private playLinearSkillTrace(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    color: number,
    width: number,
    duration: number,
  ): void {
    const trace = this.add.graphics().setDepth(24);
    trace.lineStyle(width + 2, color, 0.26);
    trace.beginPath();
    trace.moveTo(startX, startY);
    trace.lineTo(endX, endY);
    trace.strokePath();
    trace.lineStyle(width, 0xf4feff, 0.88);
    trace.beginPath();
    trace.moveTo(startX, startY);
    trace.lineTo(endX, endY);
    trace.strokePath();
    this.tweens.add({
      targets: trace,
      alpha: 0,
      duration,
      onComplete: () => trace.destroy(),
    });
  }

  private playWeaponMuzzleFlash(
    originX: number,
    originY: number,
    dirX: number,
    dirY: number,
    color: number,
    length: number,
    width: number,
    duration: number,
  ): void {
    const startX = originX + dirX * this.scaleBattleDistance(10);
    const startY = originY + dirY * this.scaleBattleDistance(10);
    const endX = startX + dirX * length;
    const endY = startY + dirY * length;
    this.playLinearSkillTrace(startX, startY, endX, endY, color, width, duration);
  }

  private playCircularCastSigil(x: number, y: number, color: number, radius: number, duration: number): void {
    const sigil = this.add.graphics().setDepth(24);
    sigil.setPosition(x, y);
    sigil.lineStyle(2, color, 0.82);
    sigil.strokeCircle(0, 0, radius);
    sigil.lineStyle(1.5, 0xf8fbff, 0.76);
    sigil.strokeCircle(0, 0, radius * 0.68);
    sigil.fillStyle(color, 0.14);
    sigil.fillCircle(0, 0, radius * 0.52);
    this.tweens.add({
      targets: sigil,
      alpha: 0,
      scaleX: 1.16,
      scaleY: 1.16,
      duration,
      onComplete: () => sigil.destroy(),
    });
  }

  private playWeaponSwingWake(cone: MeleeConeGeometry, color: number, duration: number, heavy: boolean): void {
    const wake = this.add.graphics().setDepth(24);
    wake.setPosition(cone.centerX, cone.centerY);
    const centerAngle = Math.atan2(cone.facingY, cone.facingX);
    const initialScale = heavy ? 0.94 : 0.98;
    const tipRadius = cone.radius * (heavy ? 0.2 : 0.15);
    wake.fillStyle(color, heavy ? 0.22 : 0.14);
    wake.lineStyle(heavy ? 3.5 : 2, heavy ? color : 0xf8fbff, heavy ? 0.82 : 0.84);
    wake.beginPath();
    wake.moveTo(0, 0);
    wake.arc(0, 0, cone.radius, centerAngle - cone.halfAngleRad, centerAngle + cone.halfAngleRad, false);
    wake.closePath();
    wake.fillPath();
    wake.strokePath();
    wake.lineStyle(heavy ? 2.5 : 1.5, 0xfff7ea, heavy ? 0.72 : 0.64);
    wake.beginPath();
    wake.moveTo(0, 0);
    wake.lineTo(Math.cos(centerAngle) * cone.radius, Math.sin(centerAngle) * cone.radius);
    wake.strokePath();
    wake.fillStyle(0xffffff, heavy ? 0.18 : 0.12);
    wake.fillCircle(Math.cos(centerAngle) * cone.radius, Math.sin(centerAngle) * cone.radius, tipRadius);
    const wakeState = { alpha: 1, scale: initialScale };
    this.tweens.add({
      targets: wakeState,
      alpha: 0,
      scale: heavy ? 1.1 : 1.14,
      duration,
      onUpdate: () => {
        wake.setPosition(cone.centerX, cone.centerY);
        wake.setAlpha(wakeState.alpha);
        wake.setScale(wakeState.scale, wakeState.scale);
      },
      onComplete: () => wake.destroy(),
    });
  }

  private playHeroProcAura(
    x: number,
    y: number,
    color: number,
    radius: number,
    spokeCount: number,
    duration: number,
  ): void {
    const aura = this.add.graphics().setDepth(24);
    aura.setPosition(x, y);
    aura.lineStyle(3, color, 0.82);
    aura.strokeCircle(0, 0, radius);
    aura.lineStyle(1.5, 0xf8fbff, 0.78);
    aura.strokeCircle(0, 0, radius * 0.72);
    aura.fillStyle(color, 0.12);
    aura.fillCircle(0, 0, radius * 0.52);

    if (spokeCount > 0) {
      aura.lineStyle(2, color, 0.74);
      for (let index = 0; index < spokeCount; index++) {
        const angle = (Math.PI * 2 * index) / spokeCount;
        const innerX = Math.cos(angle) * radius * 0.3;
        const innerY = Math.sin(angle) * radius * 0.3;
        const outerX = Math.cos(angle) * radius * 1.08;
        const outerY = Math.sin(angle) * radius * 1.08;
        aura.beginPath();
        aura.moveTo(innerX, innerY);
        aura.lineTo(outerX, outerY);
        aura.strokePath();
      }
    }

    this.tweens.add({
      targets: aura,
      alpha: 0,
      scaleX: 1.18,
      scaleY: 1.18,
      duration,
      onComplete: () => aura.destroy(),
    });
  }

  private playTerminalBurstEffect(x: number, y: number, color: number, radius: number): void {
    const burst = this.add.graphics().setDepth(24);
    burst.setPosition(x, y);
    burst.lineStyle(3, color, 0.82);
    burst.strokeCircle(0, 0, radius);
    burst.fillStyle(color, 0.16);
    burst.fillCircle(0, 0, radius * 0.72);
    this.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 1.22,
      scaleY: 1.22,
      duration: 180,
      onComplete: () => burst.destroy(),
    });
  }

  private executeLifeSpringPulse(skill: SkillRow, skillLevel: number): void {
    const healFactor = this.getMaxUpgradeValue(skill, skillLevel, 'regenPulseHealFactor') || 0.08;
    const healAmount = Math.round(this.heroSystem.getFinalStats().maxHp * healFactor);
    this.heroSystem.heal(healAmount);

    const radius = this.scaleBattleDistance(110);
    const pulse = this.add.graphics().setDepth(25);
    pulse.setPosition(this.hero.x, this.hero.y);
    pulse.lineStyle(3, 0x33cc99, 0.7);
    pulse.strokeCircle(0, 0, radius);
    pulse.fillStyle(0x33cc99, 0.12);
    pulse.fillCircle(0, 0, radius);
    this.tweens.add({
      targets: pulse,
      alpha: 0,
      scale: 1.15,
      duration: 360,
      onComplete: () => pulse.destroy(),
    });

    const healText = this.add.text(this.hero.x, this.hero.y - 24, `+${healAmount}`, {
      fontSize: uiFontPx(16), color: '#66ffbf', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(50);
    this.tweens.add({
      targets: healText,
      y: this.hero.y - 60,
      alpha: 0,
      duration: 700,
      onComplete: () => healText.destroy(),
    });

    this.showSkillNameText(skill.name, 0x33cc99);
  }

  private executeFireTornadoSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const aim = this.getSkillAimVector(skill);
    const count = Math.max(1, skill.hitCount + Math.round(this.getUpgradeValue(skill, skillLevel, 'projectileCount')));
    const spread = skill.coneAngleDeg || 24;
    const durationMs = Math.max(1000, Math.round((skill.duration + this.getUpgradeValue(skill, skillLevel, 'duration')) * 1000));
    const radius = this.scaleBattleDistance(skill.radius || 92);
    const speed = this.scaleBattleDistance(skill.projectileSpeed || 280);
    const angles = this.getSpreadAngles(count, spread);

    for (const angle of angles) {
      const dir = this.rotateVector(aim.x, aim.y, angle);
      this.spawnTornadoSweep(skill, this.hero.x, this.hero.y, dir.x, dir.y, speed, durationMs, radius, damage, color, false);
    }

    const returnSweepCount = Math.round(this.getMaxUpgradeValue(skill, skillLevel, 'returnSweepCount'));
    if (returnSweepCount > 0) {
      const returnDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'returnSweepDamageFactor') || 0.65;
      this.time.delayedCall(durationMs, () => {
        if (!this.hero.active || this.battleResolutionState !== 'active') {
          return;
        }
        for (const angle of angles.slice(0, returnSweepCount)) {
          const dir = this.rotateVector(aim.x, aim.y, angle);
          this.spawnTornadoSweep(skill, this.hero.x + dir.x * speed * (durationMs / 1000), this.hero.y + dir.y * speed * (durationMs / 1000), -dir.x, -dir.y, speed, Math.round(durationMs * 0.7), radius, Math.round(damage * returnDamageFactor), color, true);
        }
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private spawnTornadoSweep(
    skill: SkillRow,
    startX: number,
    startY: number,
    dirX: number,
    dirY: number,
    speed: number,
    durationMs: number,
    radius: number,
    damage: number,
    color: number,
    returning: boolean,
  ): void {
    const tornado = this.add.graphics().setDepth(26);
    tornado.setPosition(startX, startY);
    const hitCooldown = new Map<number, number>();
    const durationSec = durationMs / 1000;

    const redraw = () => {
      tornado.clear();
      tornado.lineStyle(3, color, 0.85);
      tornado.fillStyle(color, returning ? 0.24 : 0.18);
      tornado.fillCircle(0, 0, radius);
      tornado.strokeCircle(0, 0, radius);
      tornado.lineStyle(2, 0xffffff, 0.25);
      tornado.strokeCircle(0, 0, radius * 0.55);
    };
    redraw();

    this.tweens.add({
      targets: tornado,
      x: startX + dirX * speed * durationSec,
      y: startY + dirY * speed * durationSec,
      angle: returning ? -360 : 360,
      duration: durationMs,
      onUpdate: () => {
        redraw();
        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          if (!this.isEnemyWithinRadius(enemy, tornado.x, tornado.y, radius)) continue;
          const uid = enemy.runtimeData?.uid;
          if (uid != null) {
            const nextAllowed = hitCooldown.get(uid) || 0;
            if (this.time.now < nextAllowed) continue;
            hitCooldown.set(uid, this.time.now + 220);
          }
          this.applySkillDamage(enemy, damage, tornado.x, tornado.y, skill);
        }
      },
      onComplete: () => tornado.destroy(),
    });
  }

  private playPlayerProjectileHitEffect(
    x: number,
    y: number,
    proj: Pick<Projectile, 'attackType' | 'aoeRadius' | 'variant'>,
    skill: Pick<SkillRow, 'impactShakeDuration' | 'impactShakeIntensity' | 'color'> | null,
  ): void {
    const burst = this.add.graphics().setDepth(24);
    burst.setPosition(x, y);
    const baseColor = skill?.color ? parseInt(skill.color, 16) || 0xffffff : 0xffffff;
    const tint = proj.attackType === 'projectile'
      ? 0x9b59b6
      : proj.attackType === 'mana_echo'
        ? 0xb794ff
      : proj.attackType === 'beam'
        ? 0x3498db
        : proj.attackType === 'rapid'
          ? 0x74d97f
          : proj.attackType === 'crit_kill_arrow'
            ? 0x8cff66
          : proj.attackType === 'charge'
            ? 0xf0d36a
            : baseColor;
    const ringRadius = Math.max(scaleBattle(14), proj.aoeRadius > 0 ? proj.aoeRadius * 0.45 : scaleBattle(14));

    burst.lineStyle(scaleBattle(2), tint, 0.9);
    burst.strokeCircle(0, 0, ringRadius);
    burst.fillStyle(tint, proj.variant ? 0.16 : 0.22);
    burst.fillCircle(0, 0, ringRadius * (proj.variant ? 0.58 : 0.72));

    const spikeCount = proj.attackType === 'beam' ? 5 : proj.attackType === 'mana_echo' ? 6 : 4;
    for (let index = 0; index < spikeCount; index++) {
      const angle = (Math.PI * 2 * index) / spikeCount;
      const innerX = Math.cos(angle) * ringRadius * 0.35;
      const innerY = Math.sin(angle) * ringRadius * 0.35;
      const outerX = Math.cos(angle) * ringRadius * 1.15;
      const outerY = Math.sin(angle) * ringRadius * 1.15;
      burst.beginPath();
      burst.moveTo(innerX, innerY);
      burst.lineTo(outerX, outerY);
      burst.strokePath();
    }

    if (proj.attackType === 'mana_echo') {
      burst.lineStyle(scaleBattle(2), 0xf8fbff, 0.82);
      burst.strokeCircle(0, 0, ringRadius * 0.56);
    } else if (proj.attackType === 'crit_kill_arrow') {
      burst.lineStyle(scaleBattle(2), 0xf4ffe8, 0.84);
      burst.beginPath();
      burst.moveTo(-ringRadius * 0.9, ringRadius * 0.8);
      burst.lineTo(ringRadius, -ringRadius);
      burst.strokePath();
    }

    this.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 1.24,
      scaleY: 1.24,
      duration: proj.variant ? 120 : 160,
      onComplete: () => burst.destroy(),
    });
  }

  private executeChainLightningSkill(skill: SkillRow, skillLevel: number, damage: number, color: number): void {
    const primaryTarget = this.findNearestEnemy();
    if (!primaryTarget) {
      return;
    }

    const chainCount = Math.max(1, (skill.hitCount || 1) + Math.round(this.getUpgradeValue(skill, skillLevel, 'hitCount')));
    const chainRadius = this.scaleBattleDistance(skill.radius + this.getUpgradeValue(skill, skillLevel, 'radius'));
    const chainTargets: EnemyEntity[] = [primaryTarget];
    const visited = new Set<number>([primaryTarget.runtimeData.uid]);

    while (chainTargets.length < chainCount) {
      const previous = chainTargets[chainTargets.length - 1];
      const next = this.findNearestChainLightningTarget(previous.x, previous.y, chainRadius, visited);
      if (!next) {
        break;
      }
      visited.add(next.runtimeData.uid);
      chainTargets.push(next);
    }

    this.playLightningChargeEffect(this.hero.x, this.hero.y, primaryTarget.x, primaryTarget.y, color);

    const initialDelay = 120;
    const hopDelay = 125;
    let previousX = this.hero.x;
    let previousY = this.hero.y;
    let totalDelay = initialDelay;

    chainTargets.forEach((enemy, index) => {
      const sourceX = previousX;
      const sourceY = previousY;
      const segmentDistance = Math.sqrt((enemy.x - sourceX) * (enemy.x - sourceX) + (enemy.y - sourceY) * (enemy.y - sourceY));
      const currentDelay = totalDelay;
      this.time.delayedCall(currentDelay, () => {
        if (!enemy.active) {
          return;
        }

        this.playLightningArcEffect(sourceX, sourceY, enemy.x, enemy.y, color, index === 0 ? 6 : 4);
        this.playLightningImpactEffect(enemy.x, enemy.y, color, index === 0 ? 1.16 : 0.94);
        this.applySkillDamage(enemy, damage, sourceX, sourceY, skill, true);
        this.applyLightningHitStall(enemy, color, index === 0 ? 95 : 72, index === 0 ? 1.08 : 0.9);

        if (index === 0) {
          this.cameras.main.shake(skill.impactShakeDuration || 100, skill.impactShakeIntensity || 0.0022);
        } else {
          this.cameras.main.shake(Math.max(42, Math.round((skill.impactShakeDuration || 100) * 0.5)), (skill.impactShakeIntensity || 0.0022) * 0.55);
        }
      });

      totalDelay += hopDelay + Math.min(90, Math.round(segmentDistance / this.scaleBattleDistance(14)));
      previousX = enemy.x;
      previousY = enemy.y;
    });

    const finalTarget = chainTargets[chainTargets.length - 1];
    const splitCount = Math.round(this.getMaxUpgradeValue(skill, skillLevel, 'splitProjectileCount'));
    if (finalTarget) {
      this.time.delayedCall(totalDelay - Math.max(60, hopDelay), () => {
        if (!finalTarget.active) {
          return;
        }
        this.playLightningTerminalBurst(finalTarget.x, finalTarget.y, color, splitCount > 0 ? 1.2 : 1);
      });
    }

    if (finalTarget && splitCount > 0) {
      const splitRadius = this.scaleBattleDistance(this.getMaxUpgradeValue(skill, skillLevel, 'splitSearchRadius') || 130);
      const splitDamageFactor = this.getMaxUpgradeValue(skill, skillLevel, 'splitDamageFactor') || 0.45;
      const splitTargets = this.getNearestEnemies(finalTarget.x, finalTarget.y, splitCount + 1, splitRadius)
        .filter((enemy) => enemy.active && enemy.runtimeData.uid !== finalTarget.runtimeData.uid)
        .slice(0, splitCount);

      splitTargets.forEach((enemy, index) => {
        this.time.delayedCall(totalDelay + 85 + index * 70, () => {
          if (!enemy.active || !finalTarget.active) {
            return;
          }

          this.playLightningArcEffect(finalTarget.x, finalTarget.y, enemy.x, enemy.y, color, 3);
          this.playLightningImpactEffect(enemy.x, enemy.y, color, 0.74);
          this.applySkillDamage(enemy, Math.round(damage * splitDamageFactor), finalTarget.x, finalTarget.y, skill, true);
          this.applyLightningHitStall(enemy, color, 54, 0.72);
        });
      });
    }

    this.showSkillNameText(skill.name, color);
  }

  private findNearestChainLightningTarget(
    originX: number,
    originY: number,
    maxRadius: number,
    visited: Set<number>,
  ): EnemyEntity | null {
    let nearest: EnemyEntity | null = null;
    let minDistance = Number.POSITIVE_INFINITY;

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active || visited.has(enemy.runtimeData.uid)) {
        continue;
      }

      const dx = enemy.x - originX;
      const dy = enemy.y - originY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > maxRadius || distance >= minDistance) {
        continue;
      }

      minDistance = distance;
      nearest = enemy;
    }

    return nearest;
  }

  private playLightningArcEffect(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    color: number,
    width: number,
  ): void {
    const bolt = this.add.graphics().setDepth(27);
    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.sqrt(dx * dx + dy * dy) || 1;
    const normalX = -dy / distance;
    const normalY = dx / distance;
    const segmentCount = Math.max(4, Math.round(distance / this.scaleBattleDistance(36)));
    const points: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];

    for (let index = 1; index < segmentCount; index++) {
      const t = index / segmentCount;
      const baseX = startX + dx * t;
      const baseY = startY + dy * t;
      const offset = (Math.random() - 0.5) * this.scaleBattleDistance(24) * (index % 2 === 0 ? 1 : -1);
      points.push({
        x: baseX + normalX * offset,
        y: baseY + normalY * offset,
      });
    }
    points.push({ x: endX, y: endY });

    bolt.lineStyle(width + 5, color, 0.18);
    bolt.beginPath();
    bolt.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index++) {
      bolt.lineTo(points[index].x, points[index].y);
    }
    bolt.strokePath();

    bolt.lineStyle(width + 1, color, 0.52);
    bolt.beginPath();
    bolt.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index++) {
      bolt.lineTo(points[index].x, points[index].y);
    }
    bolt.strokePath();

    bolt.lineStyle(width, 0xf4ecff, 0.95);
    bolt.beginPath();
    bolt.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index++) {
      bolt.lineTo(points[index].x, points[index].y);
    }
    bolt.strokePath();

    this.tweens.add({
      targets: bolt,
      alpha: 0,
      duration: 120,
      onComplete: () => bolt.destroy(),
    });
  }

  private playLightningImpactEffect(x: number, y: number, color: number, scaleFactor: number): void {
    const burst = this.add.graphics().setDepth(26);
    const radius = this.scaleBattleDistance(18 * scaleFactor);
    burst.fillStyle(color, 0.2);
    burst.fillCircle(x, y, radius);
    burst.lineStyle(2, 0xf7f2ff, 0.92);
    burst.strokeCircle(x, y, radius * 0.72);

    for (let index = 0; index < 4; index++) {
      const angle = (Math.PI * 2 * index) / 4;
      const innerX = x + Math.cos(angle) * radius * 0.35;
      const innerY = y + Math.sin(angle) * radius * 0.35;
      const outerX = x + Math.cos(angle) * radius * 1.15;
      const outerY = y + Math.sin(angle) * radius * 1.15;
      burst.beginPath();
      burst.moveTo(innerX, innerY);
      burst.lineTo(outerX, outerY);
      burst.strokePath();
    }

    this.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 140,
      onComplete: () => burst.destroy(),
    });
  }

  private applyLightningHitStall(enemy: EnemyEntity, color: number, durationMs: number, scaleFactor: number): void {
    if (!enemy.active || !enemy.runtimeData) {
      return;
    }

    this.lightningStallUntil.set(enemy.runtimeData.uid, this.time.now + durationMs);
    enemy.setVelocity(0, 0);

    const aura = this.add.graphics().setDepth(26);
    const radius = Math.max(scaleBattle(12), enemy.getContactRadius() * (0.9 + scaleFactor * 0.22));
    aura.lineStyle(2, 0xf5eeff, 0.88);
    aura.strokeCircle(enemy.x, enemy.y, radius);
    aura.lineStyle(2, color, 0.72);
    for (let index = 0; index < 5; index++) {
      const angle = (Math.PI * 2 * index) / 5;
      const innerX = enemy.x + Math.cos(angle) * radius * 0.45;
      const innerY = enemy.y + Math.sin(angle) * radius * 0.45;
      const outerX = enemy.x + Math.cos(angle) * radius * 1.08;
      const outerY = enemy.y + Math.sin(angle) * radius * 1.08;
      aura.beginPath();
      aura.moveTo(innerX, innerY);
      aura.lineTo(outerX, outerY);
      aura.strokePath();
    }

    this.tweens.add({
      targets: aura,
      alpha: 0,
      scaleX: 1.14,
      scaleY: 1.14,
      duration: durationMs,
      onUpdate: () => {
        if (!enemy.active) {
          return;
        }
        aura.setPosition(enemy.x, enemy.y);
      },
      onComplete: () => aura.destroy(),
    });
  }

  private playLightningChargeEffect(
    startX: number,
    startY: number,
    targetX: number,
    targetY: number,
    color: number,
  ): void {
    const charge = this.add.graphics().setDepth(26);
    const angle = Math.atan2(targetY - startY, targetX - startX);
    const radius = this.scaleBattleDistance(26);

    charge.lineStyle(3, color, 0.82);
    charge.strokeCircle(startX, startY, radius);
    charge.lineStyle(2, 0xf5edff, 0.92);
    charge.beginPath();
    charge.moveTo(startX, startY);
    charge.lineTo(startX + Math.cos(angle) * radius * 1.35, startY + Math.sin(angle) * radius * 1.35);
    charge.strokePath();
    charge.fillStyle(color, 0.16);
    charge.fillCircle(startX, startY, radius * 0.72);

    this.tweens.add({
      targets: charge,
      alpha: 0,
      scaleX: 1.28,
      scaleY: 1.28,
      duration: 100,
      onComplete: () => charge.destroy(),
    });
  }

  private playLightningTerminalBurst(x: number, y: number, color: number, scaleFactor: number): void {
    const burst = this.add.graphics().setDepth(27);
    const radius = this.scaleBattleDistance(28 * scaleFactor);

    burst.fillStyle(0xf8f3ff, 0.18);
    burst.fillCircle(x, y, radius * 1.08);
    burst.fillStyle(color, 0.24);
    burst.fillCircle(x, y, radius);
    burst.lineStyle(3, 0xf8f3ff, 0.95);
    burst.strokeCircle(x, y, radius * 0.68);
    burst.lineStyle(2, color, 0.46);
    burst.strokeCircle(x, y, radius * 1.18);
    burst.lineStyle(2, color, 0.78);
    for (let index = 0; index < 6; index++) {
      const angle = (Math.PI * 2 * index) / 6;
      const innerX = x + Math.cos(angle) * radius * 0.28;
      const innerY = y + Math.sin(angle) * radius * 0.28;
      const outerX = x + Math.cos(angle) * radius * 1.24;
      const outerY = y + Math.sin(angle) * radius * 1.24;
      burst.beginPath();
      burst.moveTo(innerX, innerY);
      burst.lineTo(outerX, outerY);
      burst.strokePath();
    }

    for (let index = 0; index < 3; index++) {
      const angle = (Math.PI * 2 * index) / 3 + Math.PI / 6;
      const arcX = x + Math.cos(angle) * radius * 0.54;
      const arcY = y + Math.sin(angle) * radius * 0.54;
      burst.lineStyle(2, 0xf8f3ff, 0.82);
      burst.beginPath();
      burst.moveTo(arcX, arcY);
      burst.lineTo(arcX + Math.cos(angle + 0.35) * radius * 0.4, arcY + Math.sin(angle + 0.35) * radius * 0.4);
      burst.lineTo(arcX + Math.cos(angle - 0.2) * radius * 0.82, arcY + Math.sin(angle - 0.2) * radius * 0.82);
      burst.strokePath();
    }

    const halo = this.add.graphics().setDepth(26);
    halo.fillStyle(color, 0.14);
    halo.fillCircle(x, y, radius * 1.42);
    halo.lineStyle(2, 0xf8f3ff, 0.68);
    halo.strokeCircle(x, y, radius * 1.18);

    this.tweens.add({
      targets: [burst, halo],
      alpha: 0,
      scaleX: 1.34,
      scaleY: 1.34,
      duration: 220,
      onComplete: () => {
        burst.destroy();
        halo.destroy();
      },
    });

    this.cameras.main.shake(135, 0.0036);
  }

  private executeRageSkill(skill: SkillRow, effectValue: number): void {
    const heroStats = this.heroSystem.getFinalStats();
    const rageMultiplier = this.awakeningSystem.getRageSkillMultiplier();
    const skillDamageMultiplier = this.getSkillDamageMultiplier();
    const pulseCount = Math.max(1, skill.hitCount || 1);
    const color = parseInt(skill.color, 16) || 0xf39c12;

    switch (skill.id) {
      case 'rage_sword_storm': {
        const radius = this.scaleBattleDistance(skill.radius);
        const interval = pulseCount > 0 ? (skill.duration * 1000) / pulseCount : 0;
        const finisherRadius = this.scaleBattleDistance(this.getInnateMaxValue(skill, 'finisherSlashRadius'));
        const finisherDamageFactor = this.getInnateMaxValue(skill, 'finisherSlashDamageFactor') || 0.85;
        for (let index = 0; index < pulseCount; index++) {
          this.time.delayedCall(Math.round(interval * index), () => {
            const pulseDamage = Math.round((effectValue + heroStats.attack * 0.95) * rageMultiplier * skillDamageMultiplier);
            const circle = this.add.graphics().setDepth(28);
            circle.lineStyle(3, color, 0.85);
            circle.strokeCircle(this.hero.x, this.hero.y, radius);
            circle.fillStyle(color, 0.18);
            circle.fillCircle(this.hero.x, this.hero.y, radius);
            this.tweens.add({
              targets: circle,
              alpha: 0,
              duration: 220,
              onComplete: () => circle.destroy(),
            });

            for (const child of this.enemyGroup.getChildren()) {
              const enemy = child as EnemyEntity;
              if (!enemy.active) continue;
              if (!this.isEnemyWithinRadius(enemy, this.hero.x, this.hero.y, radius)) continue;
              this.applySkillDamage(enemy, pulseDamage, this.hero.x, this.hero.y, skill, true);
            }
          });
        }
        if (finisherRadius > 0) {
          this.time.delayedCall(Math.max(120, Math.round(skill.duration * 1000)), () => {
            const finisher = this.add.graphics().setDepth(29);
            finisher.lineStyle(4, 0xfff0c2, 0.95);
            finisher.strokeCircle(this.hero.x, this.hero.y, finisherRadius);
            finisher.lineStyle(10, color, 0.45);
            finisher.strokeCircle(this.hero.x, this.hero.y, finisherRadius * 0.92);
            this.tweens.add({
              targets: finisher,
              alpha: 0,
              scaleX: 1.12,
              scaleY: 1.12,
              duration: 260,
              onComplete: () => finisher.destroy(),
            });

            const finisherDamage = Math.round((effectValue + heroStats.attack * 1.35) * rageMultiplier * skillDamageMultiplier * finisherDamageFactor);
            for (const child of this.enemyGroup.getChildren()) {
              const enemy = child as EnemyEntity;
              if (!enemy.active) continue;
              if (!this.isEnemyWithinRadius(enemy, this.hero.x, this.hero.y, finisherRadius)) continue;
              this.applySkillDamage(enemy, finisherDamage, this.hero.x, this.hero.y, skill, true);
            }
            this.cameras.main.shake(150, 0.0042);
          });
        }
        this.cameras.main.flash(280, 255, 200, 50);
        break;
      }
      case 'rage_meteor_rain': {
        const view = this.cameras.main.worldView;
        const meteorRadius = this.scaleBattleDistance(skill.radius);
        const interval = pulseCount > 0 ? (skill.duration * 1000) / pulseCount : 0;
        const starburstProjectileCount = Math.round(this.getInnateMaxValue(skill, 'starburstProjectileCount'));
        const starburstDamageFactor = this.getInnateMaxValue(skill, 'starburstDamageFactor') || 0.6;
        for (let index = 0; index < pulseCount; index++) {
          this.time.delayedCall(Math.round(interval * index), () => {
            const impactX = view.left + Math.random() * view.width;
            const impactY = view.top + Math.random() * view.height;
            const meteorDamage = Math.round((effectValue + heroStats.attack * 1.15) * rageMultiplier * skillDamageMultiplier);
            const marker = this.add.graphics().setDepth(28);
            marker.lineStyle(2, color, 0.9);
            marker.strokeCircle(impactX, impactY, meteorRadius);
            marker.fillStyle(color, 0.2);
            marker.fillCircle(impactX, impactY, meteorRadius);
            this.tweens.add({
              targets: marker,
              alpha: 0,
              duration: 260,
              onComplete: () => marker.destroy(),
            });

            for (const child of this.enemyGroup.getChildren()) {
              const enemy = child as EnemyEntity;
              if (!enemy.active) continue;
              if (!this.isEnemyWithinRadius(enemy, impactX, impactY, meteorRadius)) continue;
              this.applySkillDamage(enemy, meteorDamage, impactX, impactY, skill, true);
            }
          });
        }
        if (starburstProjectileCount > 0) {
          this.time.delayedCall(Math.max(160, Math.round(skill.duration * 1000)), () => {
            const centerX = view.centerX;
            const centerY = view.centerY;
            const burstRadius = this.scaleBattleDistance(skill.radius * 1.1);
            const burstDamage = Math.round((effectValue + heroStats.attack * 1.25) * rageMultiplier * skillDamageMultiplier * starburstDamageFactor);
            this.playTerminalBurstEffect(centerX, centerY, color, burstRadius);

            const angles = this.getSpreadAngles(starburstProjectileCount, 360);
            for (const angle of angles) {
              const dir = this.rotateVector(1, 0, angle);
              this.spawnPlayerProjectile(centerX, centerY, dir.x, dir.y, this.scaleBattleDistance(440), burstDamage, this.scaleBattleDistance(skill.radius * 2.2), false, this.scaleBattleDistance(28), 'projectile', skill.id, 1, 'rage_meteor_starburst');
            }

            for (const child of this.enemyGroup.getChildren()) {
              const enemy = child as EnemyEntity;
              if (!enemy.active) continue;
              if (!this.isEnemyWithinRadius(enemy, centerX, centerY, burstRadius)) continue;
              this.applySkillDamage(enemy, burstDamage, centerX, centerY, skill, true);
            }
            this.cameras.main.shake(170, 0.0044);
          });
        }
        this.cameras.main.flash(360, 255, 120, 80);
        break;
      }
      case 'rage_arrow_rain': {
        const view = this.cameras.main.worldView;
        const strikeRadius = this.scaleBattleDistance(skill.radius);
        const interval = pulseCount > 0 ? (skill.duration * 1000) / pulseCount : 0;
        const followupProjectileCount = Math.max(0, Math.round(this.getInnateMaxValue(skill, 'followupProjectileCount')));
        const followupDamageFactor = this.getInnateMaxValue(skill, 'followupDamageFactor') || 0.85;
        const followupPierce = this.getInnateMaxValue(skill, 'followupPierce') > 0;
        for (let index = 0; index < pulseCount; index++) {
          this.time.delayedCall(Math.round(interval * index), () => {
            const strikeX = view.left + (view.width / Math.max(2, pulseCount)) * (index + 0.5);
            const strikeY = view.top + view.height * (0.2 + Math.random() * 0.6);
            const arrowDamage = Math.round((effectValue + heroStats.attack * 0.85) * rageMultiplier * skillDamageMultiplier);
            const line = this.add.graphics().setDepth(28);
            line.lineStyle(4, color, 0.9);
            line.beginPath();
            line.moveTo(strikeX, view.top - this.scaleBattleDistance(40));
            line.lineTo(strikeX, view.bottom + this.scaleBattleDistance(40));
            line.strokePath();
            this.tweens.add({
              targets: line,
              alpha: 0,
              duration: 200,
              onComplete: () => line.destroy(),
            });

            for (const child of this.enemyGroup.getChildren()) {
              const enemy = child as EnemyEntity;
              if (!enemy.active) continue;
              if (!this.isEnemyWithinRadius(enemy, strikeX, strikeY, strikeRadius)) continue;
              this.applySkillDamage(enemy, arrowDamage, strikeX, strikeY, skill, true);
            }
          });
        }
        if (followupProjectileCount > 0) {
          this.time.delayedCall(Math.max(140, Math.round(skill.duration * 1000)), () => {
            const aim = this.getSkillAimVector(skill);
            const baseRange = this.scaleBattleDistance(skill.radius * 3.2);
            const speed = this.scaleBattleDistance(620);
            const burstDamage = Math.round((effectValue + heroStats.attack) * rageMultiplier * skillDamageMultiplier * followupDamageFactor);
            const angles = this.getSpreadAngles(followupProjectileCount, 24);
            for (const angle of angles) {
              const dir = this.rotateVector(aim.x, aim.y, angle);
              this.spawnPlayerProjectile(this.hero.x, this.hero.y, dir.x, dir.y, speed, burstDamage, baseRange, followupPierce, 0, 'charge', skill.id, 1, 'rage_arrow_followup');
              this.playLinearSkillTrace(this.hero.x, this.hero.y, this.hero.x + dir.x * this.scaleBattleDistance(80), this.hero.y + dir.y * this.scaleBattleDistance(80), color, 4, 120);
            }
            this.cameras.main.shake(140, 0.0038);
          });
        }
        this.cameras.main.flash(320, 220, 40, 40);
        break;
      }
      default: {
        const fallbackDamage = Math.round((effectValue + heroStats.attack * 2.4) * rageMultiplier * skillDamageMultiplier);
        for (const child of this.enemyGroup.getChildren()) {
          const enemy = child as EnemyEntity;
          if (!enemy.active) continue;
          this.applySkillDamage(enemy, fallbackDamage, this.hero.x, this.hero.y, skill, true);
        }
        this.cameras.main.flash(300, 255, 200, 50);
        break;
      }
    }

    this.showSkillNameText(skill.name, color);
  }

  private playRageCastFeedback(skill: SkillRow | null): void {
    this.enemyFreezeUntil = Math.max(this.enemyFreezeUntil, this.time.now + RAGE_FREEZE_MS);

    for (const child of this.enemyGroup.getChildren()) {
      const enemy = child as EnemyEntity;
      if (!enemy.active) continue;
      enemy.setVelocity(0, 0);
    }

    this.tweens.killTweensOf(this.cameras.main);
    this.cameras.main.setZoom(this.BATTLE_CAMERA_ZOOM);
    this.tweens.add({
      targets: this.cameras.main,
      zoom: this.BATTLE_CAMERA_ZOOM + 0.16,
      duration: 120,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.cameras.main.flash(120, 255, 236, 160);
    this.cameras.main.shake(110, 0.005);

    if (skill) {
      this.showAbnormalText(this.hero.x, this.hero.y - this.scaleBattleDistance(24), '怒气技!', '#ffd36a');
    }
  }

  /** 技能名飘字 */
  private showSkillNameText(name: string, color: number): void {
    const hexColor = `#${color.toString(16).padStart(6, '0')}`;
    const text = this.add.text(this.hero.x, this.hero.y - 50, name, {
      fontSize: `${scaleUi(22)}px`, color: hexColor, fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#00000088', padding: { x: scaleUi(10), y: scaleUi(4) },
    }).setOrigin(0.5).setDepth(50);
    this.tweens.add({
      targets: text,
      y: this.hero.y - scaleBattle(60),
      alpha: 0,
      duration: 1000,
      onComplete: () => text.destroy(),
    });
  }

  // ── 副本里程碑 ────────────────────────────────────

  /** 在英雄附近生成里程碑 BOSS/精英 */
  private spawnMilestoneEnemy(evt: MilestoneEvent): void {
    const config = MONSTER_DATA[evt.spawnMonsterId];
    if (!config) return;

    // 在英雄前方一定距离生成
    const angle = Math.random() * Math.PI * 2;
    const dist = this.scaleBattleDistance(400);
    const x = this.hero.x + Math.cos(angle) * dist;
    const y = this.hero.y + Math.sin(angle) * dist;

    const enemy = this.enemyGroup.getFirstDead(false) as EnemyEntity | null;
    if (enemy) {
      enemy.spawn(config, x, y, this.dungeonSystem.getStatMultiplier() * (config.type.includes('boss') ? 1.05 : 1));

      // 敌人头顶警告
      const label = config.type === 'boss_final' ? 'BOSS!' : 'ELITE!';
      const color = config.type === 'boss_final' ? '#ff2222' : '#ff8800';
      const warn = this.add.text(x, y - 50, label, {
        fontSize: `${scaleUi(30)}px`, color, fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(50);

      this.tweens.add({
        targets: warn,
        y: y - 100,
        alpha: 0,
        scaleX: 2,
        scaleY: 2,
        duration: 1500,
        onComplete: () => warn.destroy(),
      });

      const cx = this.cameras.main.scrollX + GAME_WIDTH / 2;
      const cy = this.cameras.main.scrollY + GAME_HEIGHT / 2;
      const centerWarn = this.add.text(cx, cy - scaleY(260), `${label} ${config.name}`, {
        fontSize: `${scaleUi(42)}px`, color, fontFamily: 'Arial', fontStyle: 'bold',
        stroke: '#000000', strokeThickness: scaleUi(8),
        backgroundColor: '#00000088', padding: { x: scaleUi(14), y: scaleUi(8) },
      }).setOrigin(0.5).setDepth(260).setScrollFactor(0);

      this.tweens.add({
        targets: centerWarn,
        y: centerWarn.y - scaleY(40),
        alpha: 0,
        scaleX: 1.18,
        scaleY: 1.18,
        duration: 1400,
        onComplete: () => centerWarn.destroy(),
      });

      // 屏幕震动
      this.cameras.main.shake(300, 0.01);
    }
  }

  private scaleBattleDistance(value: number): number {
    return scaleBattle(value);
  }

  private spawnEnemiesFromRequests(requests: Array<{ config: MonsterRow; x: number; y: number }>): void {
    for (const req of requests) {
      const enemy = this.enemyGroup.getFirstDead(false) as EnemyEntity | null;
      if (!enemy) {
        continue;
      }
      enemy.spawn(req.config, req.x, req.y, this.dungeonSystem.getStatMultiplier());
    }
  }

  private spawnGuaranteedVisibleWave(count: number): void {
    const viewWidth = this.cameras.main.width / this.cameras.main.zoom;
    const viewHeight = this.cameras.main.height / this.cameras.main.zoom;
    this.spawnSystem.setEnemyCount(this.enemyGroup.getChildren().filter(c => c.active).length);
    const requests = this.spawnSystem.forceVisibleWave(this.hero.x, this.hero.y, count, viewWidth, viewHeight);
    this.spawnEnemiesFromRequests(requests);
  }

  /** 副本通关处理 */
  private onDungeonCleared(): void {
    if (this.battleResolutionState !== 'active') {
      return;
    }

    this.battleResolutionState = 'victory_pending';
    this.freezeBattleForResolution();
    this.isPaused = true;

    // 闪光 + 延迟结算
    this.cameras.main.flash(500, 255, 255, 200);

    this.time.delayedCall(1500, () => {
      this.showVictoryResult();
    });
  }

  private showVictoryResult(): void {
    this.battleResolutionState = 'resolved';
    const state = this.heroSystem.getState()!;
    const finalStats = this.heroSystem.getFinalStats();
    const hpPercent = state.currentHp / finalStats.maxHp;
    const elapsed = this.spawnSystem.getElapsed();

    const result = this.dungeonSystem.calculateRating(elapsed, this.killCount, hpPercent);
    const chapter = this.dungeonSystem.getChapter(result.chapterId);
    const difficulty = this.dungeonSystem.getDifficulty(result.difficultyId);
    const gameState = getGameState();
    gameState.recordDungeonClear(result.chapterId, result.difficultyId, result.rating);

    const clearRewardConfig = this.dungeonSystem.getClearRewardConfig(result.chapterId, result.difficultyId);
    const baseRewards = clearRewardConfig ? rollConfiguredDropPack(clearRewardConfig.clearRewardDropPackId, {
      itemSystem: gameState.itemSystem,
      equipmentSystem: this.equipmentSystem,
      gemSystem: this.gemSystem,
    }) : { items: [], equipments: [], gems: [] };
    const ratingRewards = rollConfiguredDropPack(`drop_rating_${result.rating.toLowerCase()}`, {
      itemSystem: gameState.itemSystem,
      equipmentSystem: this.equipmentSystem,
      gemSystem: this.gemSystem,
    });
    this.battleResultPanel.show({
      outcome: 'victory',
      title: '胜利',
      subtitle: `${chapter?.name || result.chapterId} · ${difficulty?.name || result.difficultyId}`,
      badgeText: `评级 ${result.rating}`,
      badgeColor: this.getRatingColor(result.rating),
      summaryLines: this.buildBattleSummaryLines(elapsed, state.level, this.killCount, Math.round(hpPercent * 100)),
      rewardSections: this.buildVictoryRewardSections(baseRewards, ratingRewards),
      retryLabel: '再次挑战',
      returnLabel: '返回营地',
      onRetry: () => this.retryBattle(),
      onReturn: () => this.returnToCamp(),
    });
  }

  // ── 视觉效果 ──────────────────────────────────────

  private showDamageNumber(x: number, y: number, damage: number, isCrit: boolean = false): void {
    const color = isCrit ? '#ffaa00' : '#ffffff';
    const size = isCrit ? `${scaleUi(30)}px` : `${scaleUi(24)}px`;
    const text = this.add.text(x, y - 20, String(damage), {
      fontSize: size,
      color,
      fontFamily: 'Arial',
      fontStyle: isCrit ? 'bold' : 'normal',
      stroke: '#000000',
      strokeThickness: scaleUi(5),
    }).setOrigin(0.5).setDepth(50);

    this.tweens.add({
      targets: text,
      y: y - scaleBattle(34),
      alpha: 0,
      duration: 720,
      onComplete: () => text.destroy(),
    });
  }

  private isEnemyWithinRadius(enemy: EnemyEntity, originX: number, originY: number, radius: number): boolean {
    const dx = enemy.x - originX;
    const dy = enemy.y - originY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const visualPadding = Math.min(enemy.displayWidth, enemy.displayHeight) * 0.18;
    return dist <= Math.max(scaleBattle(10), radius - visualPadding);
  }

  private showLevelUpFlash(): void {
    const text = this.add.text(this.hero.x, this.hero.y - 50, 'LEVEL UP!', {
      fontSize: uiFontPx(22), color: '#ffdd00', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(50);

    this.tweens.add({
      targets: text,
      y: this.hero.y - 100,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 1000,
      onComplete: () => text.destroy(),
    });
  }

  private showDefeatResult(): void {
    this.battleResolutionState = 'resolved';
    const state = this.heroSystem.getState()!;
    const selection = getGameState().campSelection;
    const chapter = this.dungeonSystem.getChapter(selection.chapterId);
    const difficulty = this.dungeonSystem.getDifficulty(selection.difficultyId);

    this.battleResultPanel.show({
      outcome: 'defeat',
      title: '失败',
      subtitle: `${chapter?.name || selection.chapterId} · ${difficulty?.name || selection.difficultyId}`,
      summaryLines: this.buildBattleSummaryLines(this.spawnSystem.getElapsed(), state.level, this.killCount, 0),
      rewardSections: [
        {
          title: '本轮结果',
          accentColor: '#ff8b7a',
          cards: [
            {
              icon: '⚠',
              title: '未获得通关奖励',
              detail: '本次挑战未通关，可返回营地调整配置后再战。',
              accentColor: '#ff8b7a',
              rarityTier: 1,
            },
            {
              icon: '↺',
              title: '支持立即重试',
              detail: '保留当前进入流程，直接再次挑战当前副本。',
              accentColor: '#ffb86b',
              rarityTier: 1,
            },
          ],
        },
      ],
      retryLabel: '再次挑战',
      returnLabel: '返回营地',
      onRetry: () => this.retryBattle(),
      onReturn: () => this.returnToCamp(),
    });
  }

  private buildVictoryRewardSections(baseRewards: ReturnType<typeof rollConfiguredDropPack>, ratingRewards: ReturnType<typeof rollConfiguredDropPack>): BattleResultRewardSection[] {
    const allItems = [...baseRewards.items, ...ratingRewards.items];
    const allEquipments = [...baseRewards.equipments, ...ratingRewards.equipments];
    const allGems = [...baseRewards.gems, ...ratingRewards.gems];

    return [
      {
        title: '资源与道具',
        accentColor: '#4dd0e1',
        cards: this.buildItemRewardCards(allItems),
        emptyText: '无资源奖励',
      },
      {
        title: '装备掉落',
        accentColor: '#f4b04f',
        cards: allEquipments.map((item) => ({
          icon: this.slotIconFallback(item.slotId),
          iconResourceId: this.slotIconResourceId(item.slotId),
          title: `${item.qualityName}${this.slotName(item.slotId)}`,
          detail: `${item.mainStatType} +${Math.round(item.mainStatValue)}`,
          accentColor: item.qualityColor || '#f4b04f',
          rarityTier: this.rewardRarityTier(item.qualityId),
        })),
        emptyText: '无装备掉落',
      },
      {
        title: '宝石掉落',
        accentColor: '#9a8cff',
        cards: allGems.map((gem) => ({
          icon: gem.isExotic ? '✦' : '◈',
          iconResourceId: this.gemIconResourceId(gem.varietyId),
          title: this.gemSystem.getGemDisplayName(gem),
          detail: this.gemSystem.getGemStatDesc(gem),
          accentColor: this.gemAccentColor(gem.qualityId, gem.isExotic),
          rarityTier: gem.isExotic ? 4 : this.rewardRarityTier(gem.qualityId),
        })),
        emptyText: '无宝石掉落',
      },
    ];
  }

  private buildBattleSummaryLines(elapsed: number, level: number, kills: number, hpPercent: number): string[] {
    const min = Math.floor(elapsed / 60);
    const sec = Math.floor(elapsed % 60);
    return [
      `战斗时长: ${min}:${sec.toString().padStart(2, '0')}`,
      `本轮击杀: ${kills}`,
      `英雄等级: Lv.${level}`,
      `剩余生命: ${hpPercent}%`,
    ];
  }

  private buildItemRewardCards(entries: Array<{ itemId: string; name: string; icon: string; amount: number; quality: string }>): BattleResultRewardCard[] {
    const merged = new Map<string, { itemId: string; name: string; icon: string; amount: number; quality: string }>();
    for (const entry of entries) {
      const existing = merged.get(entry.itemId);
      if (existing) {
        existing.amount += entry.amount;
        continue;
      }
      merged.set(entry.itemId, { ...entry });
    }

    const itemSystem = getGameState().itemSystem;

    return Array.from(merged.values()).map((entry) => {
      const meta = itemSystem.getDisplayMeta(entry.itemId);
      return {
        icon: this.resolveTextIcon(meta.icon || entry.icon),
        iconResourceId: this.resolveItemIconResourceId(meta.icon || entry.icon),
        title: meta.name || entry.name,
        detail: this.getRewardQualityLabel(meta.quality || entry.quality),
        quantityText: `x${entry.amount}`,
        accentColor: this.itemQualityColor(meta.quality || entry.quality),
        rarityTier: this.rewardRarityTier(meta.quality || entry.quality),
      };
    });
  }

  private itemQualityColor(quality: string): string {
    const colorMap: Record<string, string> = {
      N: '#98a5b8',
      R: '#4dd0e1',
      SR: '#a48cff',
      SSR: '#ffcf6b',
      UR: '#ff8f66',
    };
    return colorMap[quality] || '#4dd0e1';
  }

  private getRewardQualityLabel(quality: string): string {
    const labelMap: Record<string, string> = {
      N: '普通',
      R: '稀有',
      SR: '史诗',
      SSR: '传说',
      UR: '神话',
    };
    return labelMap[quality] || quality;
  }

  private resolveItemIconResourceId(icon: string): string | undefined {
    return icon.startsWith('icon_') ? icon : undefined;
  }

  private resolveTextIcon(icon: string): string {
    return icon.startsWith('icon_') ? '◉' : (icon || '📦');
  }

  private slotIconResourceId(slotId: string): string | undefined {
    return EQUIP_SLOT_DATA[slotId]?.icon;
  }

  private slotIconFallback(slotId: string): string {
    const icons: Record<string, string> = {
      slot_helmet: '⛑',
      slot_chest: '🛡',
      slot_pants: '◫',
      slot_boots: '👢',
      slot_accessory: '✧',
    };
    return icons[slotId] || '▣';
  }

  private gemAccentColor(qualityId: string, isExotic: boolean): string {
    if (isExotic) return '#ff8fb8';
    const colorMap: Record<string, string> = {
      gem_quality_common: '#98a5b8',
      gem_quality_rare: '#4dd0e1',
      gem_quality_epic: '#9a8cff',
      gem_quality_legendary: '#ffcf6b',
    };
    return colorMap[qualityId] || '#9a8cff';
  }

  private gemIconResourceId(varietyId: string): string | undefined {
    return varietyId.startsWith('gem_') ? `icon_${varietyId}` : undefined;
  }

  private rewardRarityTier(quality: string): number {
    const tierMap: Record<string, number> = {
      N: 0,
      R: 1,
      SR: 2,
      SSR: 3,
      UR: 4,
      gem_quality_common: 0,
      gem_quality_rare: 1,
      gem_quality_epic: 2,
      gem_quality_legendary: 3,
      equip_quality_common: 0,
      equip_quality_rare: 1,
      equip_quality_epic: 2,
      equip_quality_legendary: 3,
    };
    return tierMap[quality] ?? 1;
  }

  private getRatingColor(rating: string): string {
    const ratingColors: Record<string, string> = { S: '#ffdd77', A: '#75f08f', B: '#66bdf5', C: '#c4c9d4' };
    return ratingColors[rating] || '#ffdd77';
  }

  private freezeBattleForResolution(): void {
    this.isPaused = true;
    this.joystick?.setEnabled(false);
    this.hero.moveInput.set(0, 0);
    this.physics.world.pause();
    const heroBody = this.hero.body as Physics.Arcade.Body | undefined;
    heroBody?.setVelocity(0, 0);

    const stopGroupBodies = (group: Physics.Arcade.Group): void => {
      for (const child of group.getChildren()) {
        const body = (child as Physics.Arcade.Sprite).body as Physics.Arcade.Body | undefined;
        body?.setVelocity(0, 0);
      }
    };

    stopGroupBodies(this.enemyGroup);
    stopGroupBodies(this.projectileGroup);
    stopGroupBodies(this.enemyProjectileGroup);
    stopGroupBodies(this.swingGroup);

    for (const child of this.projectileGroup.getChildren()) {
      const projectile = child as Projectile;
      if (projectile.active) {
        projectile.deactivate();
      }
    }
    for (const child of this.enemyProjectileGroup.getChildren()) {
      const projectile = child as Projectile;
      if (projectile.active) {
        projectile.deactivate();
      }
    }
    for (const child of this.swingGroup.getChildren()) {
      const swing = child as MeleeSwing;
      if (swing.active) {
        swing.deactivate();
      }
    }
  }

  private retryBattle(): void {
    const selection = getGameState().campSelection;
    EventBus.off(GameEvents.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.off(GameEvents.HERO_DIED, this.onHeroDied, this);
    this.scene.restart({
      heroId: selection.heroId,
      weaponId: selection.weaponId,
      chapterId: selection.chapterId,
      difficultyId: selection.difficultyId,
      mercenaryPlan: this.mercenarySystem.getDeployPlan(),
    });
  }

  private returnToCamp(): void {
    EventBus.off(GameEvents.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.off(GameEvents.HERO_DIED, this.onHeroDied, this);
    this.scene.start(SCENE_KEYS.CAMP);
  }

  private showStageBanner(): void {
    const selection = getGameState().campSelection;
    const chapter = this.dungeonSystem.getChapter(selection.chapterId);
    const difficulty = this.dungeonSystem.getDifficulty(selection.difficultyId);

    const text = this.add.text(this.WORLD_WIDTH / 2, this.WORLD_HEIGHT / 2 - 180, `${chapter?.name || '副本'} · ${difficulty?.name || '难度'}`, {
      fontSize: uiFontPx(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#00000088', padding: { x: 16, y: 8 },
    }).setOrigin(0.5).setDepth(40);

    this.tweens.add({
      targets: text,
      y: text.y - 30,
      alpha: 0,
      duration: 1400,
      onComplete: () => text.destroy(),
    });
  }

  /** 栏位ID转中文名 */
  private slotName(slotId: string): string {
    const names: Record<string, string> = {
      slot_helmet: '头盔', slot_chest: '胸甲', slot_pants: '护腿',
      slot_boots: '鞋子', slot_accessory: '饰品',
    };
    return names[slotId] || slotId;
  }

  private createGridBackground(): void {
    const selection = getGameState().campSelection;
    const chapterColorMap: Record<string, { fill: number; line: number }> = {
      chapter_1: { fill: 0x141726, line: 0x3a3c55 },
      chapter_2: { fill: 0x102219, line: 0x355d47 },
      chapter_3: { fill: 0x2a1712, line: 0x734235 },
    };
    const theme = chapterColorMap[selection.chapterId] || { fill: 0x161b29, line: 0x3a4354 };

    const g = this.add.graphics().setDepth(0);
    g.fillStyle(theme.fill, 1);
    g.fillRect(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);
    g.lineStyle(1, theme.line, 0.32);
    const step = 100;
    for (let x = 0; x <= this.WORLD_WIDTH; x += step) {
      g.lineBetween(x, 0, x, this.WORLD_HEIGHT);
    }
    for (let y = 0; y <= this.WORLD_HEIGHT; y += step) {
      g.lineBetween(0, y, this.WORLD_WIDTH, y);
    }
  }

  shutdown(): void {
    EventBus.off(GameEvents.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.off(GameEvents.HERO_DIED, this.onHeroDied, this);
    this.heroFacingIndicator?.destroy();
    this.playerChargeTelegraphGraphics?.destroy();
    this.playerChargeTelegraphGraphics = null;
    this.playerMeleeDebugGraphics?.destroy();
    this.playerMeleeDebugGraphics = null;
    this.joystick?.destroy();
    this.hud?.destroy();
    this.skillBarHUD?.destroy();
    this.mercenaryHUD?.destroy();
    this.actionConfirmPanel?.destroy();
    this.skillPickPanel?.hide();
    this.awakeningPickPanel?.hide();
    this.battleResultPanel?.destroy();
  }
}
