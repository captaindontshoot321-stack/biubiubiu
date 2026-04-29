/**
 * CampScene — 营地主界面
 *
 * Phase 2 补完：
 * - 英雄展示 + 切换
 * - 武器切换 + 星级显示
 * - 装备背包入口
 * - 佣兵驻扎入口
 * - 抽卡入口
 * - 体力显示
 * - 章节/难度选择
 * - 出战按钮
 */

import { Scene, GameObjects, Math as PhaserMath } from 'phaser';
import { SCENE_KEYS, GAME_WIDTH, scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../core/config';
import { getGameState } from '../core/game-state';
import { EquipmentSystem, type EquipmentItem } from '../systems/equipment/EquipmentSystem';
import { GemSystem } from '../systems/gem/GemSystem';
import { GachaSystem } from '../systems/gacha/GachaSystem';
import { StaminaSystem } from '../systems/gacha/StaminaSystem';
import { MercenarySystem } from '../systems/mercenary/MercenarySystem';
import { ShrineSystem } from '../systems/shrine/ShrineSystem';
import { AwakeningSystem } from '../systems/awakening/AwakeningSystem';
import { WeaponSystem } from '../systems/weapon/WeaponSystem';
import { HERO_DATA } from '../data/tables/hero-data';
import { WEAPON_DATA } from '../data/tables/weapon-data';
import { SKILL_DATA } from '../data/tables/skill-data';
import { CHAPTER_DATA } from '../data/tables/chapter-data';
import { DIFFICULTY_DATA } from '../data/tables/difficulty-data';
import { GachaPanel } from '../ui/panels/GachaPanel';
import { TalentPanel } from '../ui/panels/TalentPanel';
import { CodexPanel } from '../ui/panels/CodexPanel';
import { ActionConfirmPanel } from '../ui/panels/ActionConfirmPanel';
import { ShopPanel } from '../ui/panels/ShopPanel';
import { TaskPanel } from '../ui/panels/TaskPanel';
import { BagWorkbenchPanel, type BagWorkbenchTabId } from '../ui/workbench/BagWorkbenchPanel';
import { MERCENARY_DATA } from '../data/tables/mercenary-data';
import { BOND_DATA } from '../data/tables/bond-data';
import {
  cropImageToFirstFrameIfStrip,
  fitImageInBox,
  getLoadedCharFrameTextureKey,
} from '../utils/ab-resources';

/** 职业颜色 */
const JOB_COLORS: Record<string, number> = {
  warrior: 0xe74c3c,
  mage: 0x9b59b6,
  ranger: 0x2ecc71,
};

export class CampScene extends Scene {
  private equipmentSystem!: EquipmentSystem;
  private staminaSystem!: StaminaSystem;
  private mercenarySystem!: MercenarySystem;
  private weaponSystem!: WeaponSystem;
  private gemSystem!: GemSystem;
  private shrineSystem!: ShrineSystem;
  private awakeningSystem!: AwakeningSystem;
  private gachaSystem!: GachaSystem;
  private selectedShopTabId: string = 'shop_common';
  private selectedTaskCategory: string = 'growth';

  private selectedHeroId: string = 'hero_shadow_knight';
  private selectedWeaponId: string = '';
  private selectedChapterId: string = 'chapter_1';
  private selectedDifficultyId: string = 'diff_easy';
  private currentCampOverlay: string = 'home';

  // UI 元素
  private heroSprite!: GameObjects.Container;
  private heroClickZone: GameObjects.Rectangle | null = null;
  private heroNameText!: GameObjects.Text;
  private staminaText!: GameObjects.Text;
  private morePanel!: GameObjects.Container;
  private gachaPanel!: GachaPanel;
  private bagWorkbenchPanel!: BagWorkbenchPanel;
  private talentPanel!: TalentPanel;
  private codexPanel!: CodexPanel;
  private actionConfirmPanel!: ActionConfirmPanel;
  private shopPanel!: ShopPanel;
  private taskPanel!: TaskPanel;
  private questChipTitleText!: GameObjects.Text;
  private questChipProgressText!: GameObjects.Text;
  private questChipNoticeDot: GameObjects.Arc | null = null;
  private primaryBattleButton!: GameObjects.Text;
  private mercenaryGateTitleText!: GameObjects.Text;
  private mercenaryGateStatusText!: GameObjects.Text;
  private mercenaryGateHintText!: GameObjects.Text;
  private bottomWorkbench!: GameObjects.Container;
  private bottomWorkbenchCenterText: GameObjects.Text | null = null;
  private readonly bottomWorkbenchButtons = new Map<string, GameObjects.Text>();
  private readonly bottomWorkbenchButtonBacks = new Map<string, GameObjects.Rectangle>();
  private lastGachaResults: string[] = [];
  private selectedGachaPoolId: string = 'pool_hero';
  private selectedCodexTabId: string = 'heroes';
  private readonly selectedCodexPageByTab: Record<string, number> = {};
  private previewHeroId: string = '';
  private previewWeaponId: string = '';
  private previewEquipmentUid: number = 0;
  private talentNoticeDot: GameObjects.Arc | null = null;
  private codexNoticeDot: GameObjects.Arc | null = null;
  private readonly refineLockButtons: GameObjects.Text[] = [];
  private heroPreviewTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super({ key: SCENE_KEYS.CAMP });
  }

  init(data?: { mercenaryPlan?: Array<string | null> }): void {
    const gameState = getGameState();
    this.equipmentSystem = gameState.equipmentSystem;
    this.staminaSystem = gameState.staminaSystem;
    this.mercenarySystem = gameState.mercenarySystem;
    this.weaponSystem = gameState.weaponSystem;
    this.gemSystem = gameState.gemSystem;
    this.shrineSystem = gameState.shrineSystem;
    this.awakeningSystem = gameState.awakeningSystem;
    this.gachaSystem = gameState.gachaSystem;
    this.selectedTaskCategory = gameState.taskSystem.getAchievementCategories()[0] || 'growth';

    this.selectedHeroId = gameState.campSelection.heroId;
    this.selectedWeaponId = gameState.campSelection.weaponId;
    this.selectedChapterId = gameState.campSelection.chapterId;
    this.selectedDifficultyId = gameState.campSelection.difficultyId;

    if (data?.mercenaryPlan && data.mercenaryPlan.length > 0) {
      this.mercenarySystem.setDeployPlan(data.mercenaryPlan);
    }
  }

  create(): void {
    this.resetUiReferences();
    this.cameras.main.setBackgroundColor(0x0d0d1a);

    this.createCampBackground();
    this.createTopStatusBar();
    this.createMercenaryGate();
    this.createHeroAnchor();
    this.createQuestChip();
    this.createPrimaryBattleButton();
    this.createBottomWorkbench();

    this.gachaPanel = new GachaPanel(this);
    this.bagWorkbenchPanel = new BagWorkbenchPanel(this);
    this.talentPanel = new TalentPanel(this);
    this.codexPanel = new CodexPanel(this);
    this.actionConfirmPanel = new ActionConfirmPanel(this);
    this.shopPanel = new ShopPanel(this);
    this.taskPanel = new TaskPanel(this);
    this.createMorePanel();

    // 初始显示
    this.refreshDisplay();
    this.startHomeAmbientMotion();

    this.events.once('shutdown', () => {
      this.resetUiReferences();
      this.stopHeroPreviewAnimation();
      this.gachaPanel?.destroy();
      this.bagWorkbenchPanel?.destroy();
      this.talentPanel?.destroy();
      this.codexPanel?.destroy();
      this.actionConfirmPanel?.destroy();
      this.shopPanel?.destroy();
      this.taskPanel?.destroy();
    });
  }

  /** 刷新英雄/武器/背包显示 */
  private refreshDisplay(): void {
    const gameState = getGameState();
    const unlockedHeroes = Object.values(HERO_DATA).filter(hero => gameState.isConditionMet(hero.unlockCondition));
    if (!unlockedHeroes.find(hero => hero.id === this.selectedHeroId)) {
      this.selectedHeroId = unlockedHeroes[0]?.id || 'hero_shadow_knight';
    }

    const unlockedChapters = Object.values(CHAPTER_DATA).filter(chapter => gameState.isConditionMet(chapter.unlockCondition));
    if (!unlockedChapters.find(chapter => chapter.id === this.selectedChapterId)) {
      this.selectedChapterId = unlockedChapters[0]?.id || 'chapter_1';
    }

    const unlockedDifficulties = Object.values(DIFFICULTY_DATA).filter(diff => gameState.isConditionMet(diff.unlockCondition));
    if (!unlockedDifficulties.find(diff => diff.id === this.selectedDifficultyId)) {
      this.selectedDifficultyId = unlockedDifficulties[0]?.id || 'diff_easy';
    }

    const hero = HERO_DATA[this.selectedHeroId];
    if (!hero) return;

    this.mercenarySystem.sanitizeDeployPlan(hero.job);
    this.stopHeroPreviewAnimation();

    const weapons = Object.values(WEAPON_DATA).filter(w => w.job === hero.job);
    if (!this.selectedWeaponId || !weapons.find(w => w.id === this.selectedWeaponId)) {
      this.selectedWeaponId = weapons[0]?.id || '';
    }
    if (this.selectedWeaponId) {
      this.weaponSystem.equipWeapon(this.selectedWeaponId);
    }

    const color = JOB_COLORS[hero.job] || 0xffffff;
    const cx = GAME_WIDTH / 2 - scaleX(46);
    const cy = scaleY(836);
    const size = scaleUi(186);

    this.heroSprite.removeAll(true);

    const glow = this.add.graphics();
    glow.fillStyle(0xffc47a, 0.22);
    glow.fillEllipse(cx + scaleX(34), cy + scaleY(96), scaleX(230), scaleY(84));
    this.heroSprite.add(glow);

    const heroTextureKey = getLoadedCharFrameTextureKey(this, hero.charResourceId);
    if (heroTextureKey) {
      const heroImage = this.add.image(cx, cy + scaleY(34), heroTextureKey).setOrigin(0.5, 0.72);
      cropImageToFirstFrameIfStrip(heroImage);
      fitImageInBox(heroImage, size, size * 1.14);
      this.heroSprite.add(heroImage);
    } else {
      this.stopHeroPreviewAnimation();
      const fallback = this.add.graphics();
      fallback.fillStyle(color, 1);
      fallback.fillRoundedRect(cx - size / 2, cy - size / 2, size, size, 12);
      fallback.fillStyle(0xffffff, 0.3);
      fallback.fillTriangle(cx + size / 2 - 8, cy, cx + size / 2 - 20, cy - 8, cx + size / 2 - 20, cy + 8);
      this.heroSprite.add(fallback);
    }

    this.heroNameText.setText(hero.name);

    this.refreshTopResourceText();
    this.flushTaskNotices();
    this.refreshMercenaryGate();
    this.refreshQuestChip();
    this.refreshBottomWorkbench();

    this.syncCampSelection();
  }

  update(_time: number, delta: number): void {
    this.staminaSystem.update(delta);

    if (this.staminaText) {
      this.refreshTopResourceText();
    }
  }

  private stopHeroPreviewAnimation(): void {
    this.heroPreviewTimer?.destroy();
    this.heroPreviewTimer = null;
  }

  private startHomeAmbientMotion(): void {
    this.tweens.add({
      targets: this.heroSprite,
      y: -scaleY(10),
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.tweens.add({
      targets: this.heroNameText,
      alpha: 0.82,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.tweens.add({
      targets: [this.mercenaryGateTitleText, this.mercenaryGateHintText],
      alpha: 0.7,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.tweens.add({
      targets: this.mercenaryGateHintText,
      y: this.mercenaryGateHintText.y + scaleY(6),
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    this.tweens.add({
      targets: this.primaryBattleButton,
      scaleX: 1.035,
      scaleY: 1.035,
      alpha: 0.92,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    if (this.questChipNoticeDot) {
      this.tweens.add({
        targets: this.questChipNoticeDot,
        scaleX: 1.18,
        scaleY: 1.18,
        alpha: 0.55,
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
  }

  private refreshTopResourceText(): void {
    const itemSystem = getGameState().itemSystem;
    const nextRegen = Math.ceil(this.staminaSystem.getNextRegenSeconds());
    const suffix = nextRegen > 0 ? ` · ${nextRegen}s` : '';
    this.staminaText.setText(
      `钻石 ${itemSystem.getCount('diamond')}   金币 ${itemSystem.getCount('gold')}   体力 ${this.staminaSystem.getCurrent()}/${this.staminaSystem.getMax()}${suffix}`,
    );
  }

  private createCampBackground(): void {
    const centerX = GAME_WIDTH / 2;
    const height = this.scale.height;

    const bg = this.add.graphics().setDepth(0);
    bg.fillStyle(0x10212a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, height);
    bg.fillStyle(0x173844, 0.5);
    bg.fillEllipse(centerX, scaleY(192), scaleX(520), scaleY(220));
    bg.fillStyle(0x0d1d24, 0.92);
    bg.fillTriangle(scaleX(120), scaleY(194), scaleX(190), scaleY(520), scaleX(42), scaleY(520));
    bg.fillTriangle(GAME_WIDTH - scaleX(120), scaleY(194), GAME_WIDTH - scaleX(190), scaleY(520), GAME_WIDTH - scaleX(42), scaleY(520));
    bg.fillStyle(0x28474f, 0.25);
    bg.fillEllipse(centerX, scaleY(540), scaleX(640), scaleY(330));

    const road = this.add.graphics().setDepth(2);
    road.fillStyle(0x7da08b, 0.44);
    road.fillTriangle(centerX - scaleX(72), scaleY(254), centerX - scaleX(258), scaleY(990), centerX + scaleX(258), scaleY(990));
    road.fillTriangle(centerX + scaleX(72), scaleY(254), centerX - scaleX(258), scaleY(990), centerX + scaleX(258), scaleY(990));
    road.fillStyle(0xbad7c7, 0.16);
    road.fillTriangle(centerX - scaleX(28), scaleY(264), centerX - scaleX(110), scaleY(930), centerX + scaleX(110), scaleY(930));
    road.fillTriangle(centerX + scaleX(28), scaleY(264), centerX - scaleX(110), scaleY(930), centerX + scaleX(110), scaleY(930));

    const props = this.add.graphics().setDepth(3);
    props.fillStyle(0x365547, 0.62);
    props.fillRoundedRect(scaleX(88), scaleY(254), scaleX(84), scaleY(124), scaleUi(18));
    props.fillRoundedRect(GAME_WIDTH - scaleX(172), scaleY(276), scaleX(90), scaleY(132), scaleUi(18));
    props.fillStyle(0xffb35d, 0.35);
    props.fillCircle(scaleX(140), scaleY(306), scaleUi(18));
    props.fillCircle(GAME_WIDTH - scaleX(126), scaleY(328), scaleUi(18));
    props.fillStyle(0xffffff, 0.12);
    props.fillCircle(scaleX(204), scaleY(352), scaleUi(6));
    props.fillCircle(GAME_WIDTH - scaleX(214), scaleY(370), scaleUi(6));

    const campfire = this.add.graphics().setDepth(18);
    campfire.fillStyle(0xffc880, 0.18);
    campfire.fillEllipse(centerX + scaleX(64), scaleY(954), scaleX(250), scaleY(108));
    campfire.fillStyle(0x49311e, 1);
    campfire.fillTriangle(centerX + scaleX(36), scaleY(950), centerX + scaleX(112), scaleY(980), centerX + scaleX(74), scaleY(910));
    campfire.fillTriangle(centerX + scaleX(104), scaleY(952), centerX + scaleX(166), scaleY(982), centerX + scaleX(126), scaleY(910));
    campfire.fillStyle(0xffa347, 0.95);
    campfire.fillTriangle(centerX + scaleX(88), scaleY(892), centerX + scaleX(46), scaleY(962), centerX + scaleX(126), scaleY(960));
    campfire.fillStyle(0xffdd88, 0.82);
    campfire.fillTriangle(centerX + scaleX(88), scaleY(906), centerX + scaleX(64), scaleY(952), centerX + scaleX(112), scaleY(950));
  }

  private createTopStatusBar(): void {
    const fs = uiFontPx;
    const topBar = this.add.graphics().setDepth(40);
    topBar.fillStyle(0x0d1824, 0.72);
    topBar.fillRoundedRect(scaleX(16), scaleY(18), GAME_WIDTH - scaleX(32), scaleY(70), scaleUi(22));
    topBar.lineStyle(scaleUi(2), 0x385a6f, 0.45);
    topBar.strokeRoundedRect(scaleX(16), scaleY(18), GAME_WIDTH - scaleX(32), scaleY(70), scaleUi(22));

    this.add.circle(scaleX(54), scaleY(53), scaleUi(28), 0x6d88b4, 1).setDepth(42);
    this.add.text(scaleX(54), scaleY(53), '营', {
      fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(43);
    this.add.text(scaleX(94), scaleY(40), 'Lv.2', {
      fontSize: fs(12), color: '#dfeaff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(43);

    this.staminaText = this.add.text(GAME_WIDTH - scaleX(24), scaleY(53), '', {
      fontSize: uiBodyFontPx(12), color: '#e6f1ff', fontFamily: 'Arial', align: 'right',
    }).setOrigin(1, 0.5).setDepth(43);
  }

  private createMercenaryGate(): void {
    const centerX = GAME_WIDTH / 2;
    const gateY = scaleY(290);
    const outerPoints = [
      new PhaserMath.Vector2(centerX, gateY - scaleY(126)),
      new PhaserMath.Vector2(centerX + scaleX(96), gateY - scaleY(44)),
      new PhaserMath.Vector2(centerX + scaleX(68), gateY + scaleY(126)),
      new PhaserMath.Vector2(centerX - scaleX(68), gateY + scaleY(126)),
      new PhaserMath.Vector2(centerX - scaleX(96), gateY - scaleY(44)),
    ];
    const innerPoints = [
      new PhaserMath.Vector2(centerX, gateY - scaleY(116)),
      new PhaserMath.Vector2(centerX + scaleX(82), gateY - scaleY(40)),
      new PhaserMath.Vector2(centerX + scaleX(58), gateY + scaleY(112)),
      new PhaserMath.Vector2(centerX - scaleX(58), gateY + scaleY(112)),
      new PhaserMath.Vector2(centerX - scaleX(82), gateY - scaleY(40)),
    ];
    const frame = this.add.graphics().setDepth(14);
    frame.lineStyle(scaleUi(8), 0xe9ffff, 0.92);
    frame.strokePoints(outerPoints, true, true);
    frame.fillStyle(0xd9ffff, 0.08);
    frame.fillPoints(innerPoints, true);

    this.mercenaryGateTitleText = this.add.text(centerX, gateY + scaleY(12), '佣兵营地', {
      fontSize: uiFontPx(22), color: '#f7ffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(16);
    this.mercenaryGateStatusText = this.add.text(centerX, gateY + scaleY(56), '', {
      fontSize: uiBodyFontPx(12), color: '#d7fff7', fontFamily: 'Arial', align: 'center',
    }).setOrigin(0.5).setDepth(16);
    this.mercenaryGateHintText = this.add.text(centerX, gateY + scaleY(100), '点击进入', {
      fontSize: uiFontPx(12), color: '#eefeff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(16);

    const hit = this.add.rectangle(centerX, gateY + scaleY(6), scaleX(236), scaleY(298), 0xffffff, 0.001)
      .setDepth(17)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      this.tweens.add({
        targets: [this.mercenaryGateTitleText, this.mercenaryGateStatusText, this.mercenaryGateHintText],
        alpha: 0.25,
        duration: 150,
        yoyo: true,
        onComplete: () => {
          this.scene.start(SCENE_KEYS.MERCENARY_CAMP, {
            mercenaryPlan: this.mercenarySystem.getDeployPlan(),
          });
        },
      });
    });
  }

  private createHeroAnchor(): void {
    this.heroSprite = this.add.container(0, 0).setDepth(20);
    this.heroClickZone = this.add.rectangle(GAME_WIDTH / 2 - scaleX(50), scaleY(842), scaleX(180), scaleY(220), 0xffffff, 0.001)
      .setDepth(24)
      .setInteractive({ useHandCursor: true });
    this.heroClickZone.on('pointerdown', () => this.openHeroSystemPanel());
    this.heroNameText = this.add.text(GAME_WIDTH / 2 - scaleX(50), scaleY(986), '', {
      fontSize: uiFontPx(18), color: '#fff3d8', fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#4b2c17', strokeThickness: scaleUi(3),
    }).setOrigin(0.5).setDepth(25);
  }

  private createQuestChip(): void {
    const chip = this.add.graphics().setDepth(60);
    chip.fillStyle(0x552d77, 0.95);
    chip.fillRoundedRect(scaleX(18), scaleY(930), scaleX(136), scaleY(90), scaleUi(18));
    chip.lineStyle(scaleUi(2), 0xd38cff, 0.85);
    chip.strokeRoundedRect(scaleX(18), scaleY(930), scaleX(136), scaleY(90), scaleUi(18));

    this.questChipTitleText = this.add.text(scaleX(34), scaleY(950), '主线任务', {
      fontSize: uiFontPx(12), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0, 0).setDepth(61);
    this.questChipProgressText = this.add.text(scaleX(34), scaleY(982), '', {
      fontSize: uiBodyFontPx(12), color: '#f3d9ff', fontFamily: 'Arial',
    }).setOrigin(0, 0).setDepth(61);
    this.questChipNoticeDot = this.add.circle(scaleX(138), scaleY(946), scaleUi(7), 0xff5c6c, 1)
      .setDepth(62)
      .setVisible(false);
    const hit = this.add.rectangle(scaleX(86), scaleY(975), scaleX(136), scaleY(90), 0xffffff, 0.001)
      .setDepth(63)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => this.openTaskPanel());
  }

  private createPrimaryBattleButton(): void {
    this.primaryBattleButton = this.add.text(GAME_WIDTH / 2, scaleY(1092), '开始战斗', {
      fontSize: uiFontPx(28), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#de6340', padding: { x: scaleX(46), y: scaleY(18) },
    }).setOrigin(0.5).setDepth(80).setInteractive({ useHandCursor: true });
    this.primaryBattleButton.on('pointerdown', () => this.startBattleFromCamp());
  }

  private createBottomWorkbench(): void {
    const centerX = GAME_WIDTH / 2;
    const barTop = scaleY(1148);
    const barHeight = this.scale.height - barTop;

    this.bottomWorkbench = this.add.container(0, 0).setDepth(700);
    const bg = this.add.graphics();
    bg.fillStyle(0x0b1422, 0.96);
    bg.fillRoundedRect(scaleX(12), barTop + scaleY(8), GAME_WIDTH - scaleX(24), barHeight - scaleY(16), scaleUi(28));
    bg.lineStyle(scaleUi(2), 0x28425f, 0.95);
    bg.strokeRoundedRect(scaleX(12), barTop + scaleY(8), GAME_WIDTH - scaleX(24), barHeight - scaleY(16), scaleUi(28));
    this.bottomWorkbench.add(bg);

    const items: Array<{ id: string; label: string; onClick: () => void }> = [
      { id: 'weapon', label: '武器', onClick: () => this.openWeaponHub() },
      { id: 'backpack', label: '背包', onClick: () => this.openBackpackPanel() },
      { id: 'camp', label: '营地', onClick: () => this.returnToCampHome() },
      { id: 'talent', label: '天赋', onClick: () => this.openTalentPanel() },
      { id: 'dungeon', label: '副本', onClick: () => this.openDungeonHub() },
    ];

    const spacing = scaleX(240);
    const buttonY = barTop + scaleY(92);
    const buttonWidth = scaleX(180);
    const buttonHeight = scaleY(98);

    items.forEach((item, index) => {
      const x = centerX + (index - 2) * spacing;
      const isCenter = item.id === 'camp';
      const buttonBg = this.add.rectangle(x, buttonY, buttonWidth, isCenter ? scaleY(108) : buttonHeight, isCenter ? 0x4b3624 : 0x182739, 0.98)
        .setDepth(701)
        .setStrokeStyle(scaleUi(2), isCenter ? 0xc99c62 : 0x4f6f92, 0.95)
        .setInteractive({ useHandCursor: true });
      buttonBg.on('pointerdown', item.onClick);
      this.bottomWorkbench.add(buttonBg);
      this.bottomWorkbenchButtonBacks.set(item.id, buttonBg);

      const box = this.add.text(x, buttonY, item.label, {
        fontSize: uiFontPx(item.id === 'camp' ? 28 : 26),
        color: '#eef4ff',
        fontFamily: 'Arial',
        fontStyle: 'bold',
        align: 'center',
      }).setOrigin(0.5).setDepth(702).setInteractive({ useHandCursor: true });
      box.on('pointerdown', item.onClick);
      this.bottomWorkbench.add(box);
      this.bottomWorkbenchButtons.set(item.id, box);
      if (item.id === 'camp') {
        this.bottomWorkbenchCenterText = box;
      }
    });
  }

  private refreshMercenaryGate(): void {
    const deployedCount = this.mercenarySystem.getDeployPlan().filter(Boolean).length;
    const totalSlots = this.mercenarySystem.getDeployPlan().length;
    this.mercenaryGateStatusText.setText(`${deployedCount}/${totalSlots} 已驻扎`);
  }

  private refreshQuestChip(): void {
    const taskSystem = getGameState().taskSystem;
    const mainTask = taskSystem.getCurrentMainTask();
    if (!mainTask) {
      this.questChipTitleText.setText('主线任务');
      this.questChipProgressText.setText('暂无');
      this.questChipNoticeDot?.setVisible(false);
      return;
    }

    const progress = Math.min(taskSystem.getProgress(mainTask.behaviorType), mainTask.targetCount);
    this.questChipTitleText.setText(mainTask.name);
    this.questChipProgressText.setText(`${progress}/${mainTask.targetCount}`);
    this.questChipNoticeDot?.setVisible(progress >= mainTask.targetCount);
  }

  private refreshBottomWorkbench(): void {
    this.bottomWorkbenchButtons.forEach((btn, id) => {
      const isHome = this.currentCampOverlay === 'home';
      const isCenter = id === 'camp';
      const active = (isCenter && isHome) || (!isCenter && this.currentCampOverlay === id);
      const bg = this.bottomWorkbenchButtonBacks.get(id);

      btn.setStyle({ color: active ? '#fff4cf' : '#eef4ff' });
      btn.setAlpha(active ? 1 : 0.92);
      bg?.setFillStyle(active ? (isCenter ? 0x80552f : 0x27415d) : (isCenter ? 0x4b3624 : 0x182739), 0.98);
      bg?.setStrokeStyle(scaleUi(2), active ? 0xf0c17a : (isCenter ? 0xc99c62 : 0x4f6f92), 0.95);

      this.tweens.killTweensOf(btn);
      if (bg) {
        this.tweens.killTweensOf(bg);
      }
      btn.setScale(1);
      bg?.setScale(1);
      if (active) {
        this.tweens.add({
          targets: [btn, bg].filter(Boolean),
          scaleX: id === 'camp' ? 1.06 : 1.04,
          scaleY: id === 'camp' ? 1.06 : 1.04,
          duration: 180,
          ease: 'Quad.Out',
        });
      }
    });

    if (this.bottomWorkbenchCenterText) {
      this.bottomWorkbenchCenterText.setText(this.currentCampOverlay === 'home' ? '营地' : '回营地');
    }
  }

  private setActiveCampOverlay(overlayId: string): void {
    this.currentCampOverlay = overlayId;
    this.refreshBottomWorkbench();
  }

  private hideAllCampPanels(): void {
    this.gachaPanel?.hide();
    this.bagWorkbenchPanel?.hide();
    this.talentPanel?.hide();
    this.codexPanel?.hide();
    this.actionConfirmPanel?.hide();
    this.shopPanel?.hide();
    this.taskPanel?.hide();
    this.morePanel?.setVisible(false);
  }

  private returnToCampHome(): void {
    this.hideAllCampPanels();
    this.setActiveCampOverlay('home');
  }

  private openHeroSystemPanel(): void {
    this.openBagWorkbench('hero');
  }

  private openWeaponHub(): void {
    this.openBagWorkbench('weapon');
  }

  private openDungeonHub(): void {
    this.hideAllCampPanels();
    this.setActiveCampOverlay('dungeon');
    const chapter = CHAPTER_DATA[this.selectedChapterId];
    const difficulty = DIFFICULTY_DATA[this.selectedDifficultyId];
    const bestRating = getGameState().getBestRating(this.selectedChapterId, this.selectedDifficultyId);
    const cost = difficulty?.staminaCost || 5;
    this.actionConfirmPanel.show({
      title: '副本入口',
      subtitle: '当前先用轻量预览窗承接副本入口，后续会替换成正式副本界面。',
      badgeText: chapter?.name || this.selectedChapterId,
      accent: 0x4b6584,
      confirmLabel: '进入当前战斗',
      confirmColor: 0x4b6584,
      sections: [
        {
          title: '当前副本',
          body: `${chapter?.name || '未知章节'}\n${difficulty?.name || '未知难度'} · 体力 ${cost}${bestRating ? ` · 最佳 ${bestRating}` : ''}`,
        },
        {
          title: '说明',
          accent: 0x7aa6d8,
          body: '这一入口后续会承接正式副本系统。目前可直接用当前章节和难度进入战斗。',
        },
      ],
      onConfirm: () => {
        this.setActiveCampOverlay('home');
        this.startBattleFromCamp();
      },
      onClose: () => this.setActiveCampOverlay('home'),
    });
  }

  private selectHeroFromCamp(heroId: string): void {
    const hero = HERO_DATA[heroId];
    if (!hero) return;
    if (!getGameState().isConditionMet(hero.unlockCondition)) {
      this.showToast('该英雄尚未解锁');
      return;
    }

    this.selectedHeroId = heroId;
    this.selectedWeaponId = '';
    this.refreshDisplay();
    this.previewHeroId = this.selectedHeroId;
    this.previewWeaponId = this.selectedWeaponId;
    this.openBagWorkbench('hero');
  }

  private selectWeaponFromCamp(weaponId: string): void {
    const weapon = WEAPON_DATA[weaponId];
    const hero = HERO_DATA[this.selectedHeroId];
    if (!weapon || !hero) return;
    if (weapon.job !== hero.job) {
      this.showToast('当前英雄无法装备这把武器');
      return;
    }

    this.selectedWeaponId = weaponId;
    this.weaponSystem.equipWeapon(weaponId);
    this.refreshDisplay();
    this.previewWeaponId = this.selectedWeaponId;
    this.openBagWorkbench('weapon');
  }

  private previewHeroInBagWorkbench(heroId: string): void {
    this.previewHeroId = heroId;
    this.openBagWorkbench('hero');
  }

  private previewWeaponInBagWorkbench(weaponId: string): void {
    this.previewWeaponId = weaponId;
    this.openBagWorkbench('weapon');
  }

  private previewEquipmentInBagWorkbench(uid: number): void {
    this.previewEquipmentUid = uid;
    this.openBagWorkbench('equipment');
  }

  private openBagWorkbench(tabId: BagWorkbenchTabId = 'equipment'): void {
    this.hideAllCampPanels();
    this.previewHeroId = this.previewHeroId || this.selectedHeroId;
    this.previewWeaponId = this.previewWeaponId || this.selectedWeaponId;
    const inventory = this.equipmentSystem.getInventory();
    if (!this.previewEquipmentUid || !inventory.some((item) => item.uid === this.previewEquipmentUid)) {
      this.previewEquipmentUid = inventory[0]?.uid || 0;
    }

    const hero = HERO_DATA[this.selectedHeroId];
    if (hero) {
      const compatibleWeapons = Object.values(WEAPON_DATA).filter((weapon) => weapon.job === hero.job);
      if (!this.previewWeaponId || !compatibleWeapons.some((weapon) => weapon.id === this.previewWeaponId)) {
        this.previewWeaponId = this.selectedWeaponId || compatibleWeapons[0]?.id || '';
      }
    }

    this.setActiveCampOverlay('backpack');
    this.bagWorkbenchPanel.show({
      resourceText: this.getBagWorkbenchResourceText(),
      activeTabId: tabId,
      heroTab: this.buildHeroWorkbenchOptions(),
      weaponTab: this.buildWeaponWorkbenchOptions(),
      equipmentTab: this.buildEquipmentWorkbenchOptions(),
      onSelectTab: (nextTabId) => this.openBagWorkbench(nextTabId),
    });
  }

  private getBagWorkbenchResourceText(): string {
    const itemSystem = getGameState().itemSystem;
    return `体力 ${this.staminaSystem.getCurrent()}/${this.staminaSystem.getMax()}   金币 ${itemSystem.getCount('gold')}   钻石 ${itemSystem.getCount('diamond')}`;
  }

  private buildHeroWorkbenchOptions() {
    const gameState = getGameState();
    const previewHeroId = this.previewHeroId || this.selectedHeroId;
    const heroes = Object.values(HERO_DATA).map((hero) => {
      const locked = !gameState.isConditionMet(hero.unlockCondition);
      const branches = this.awakeningSystem.getBranches(hero.id);
      const activeBranch = this.awakeningSystem.getOutsideBranch(hero.id);
      const bondViews = gameState.bondSystem.getActiveBonds(hero.id, this.mercenarySystem, (condition) => gameState.isConditionMet(condition));
      const activeBonds = bondViews.filter((entry) => entry.active);
      const compatibleWeapons = Object.values(WEAPON_DATA).filter((weapon) => weapon.job === hero.job);
      const heroWeapon = compatibleWeapons.find((weapon) => weapon.id === (hero.id === this.selectedHeroId ? this.selectedWeaponId : this.previewWeaponId)) || compatibleWeapons[0];
      return {
        id: hero.id,
        name: hero.name,
        job: hero.job,
        quality: hero.quality,
        positioning: hero.positioning,
        defense: hero.baseDefense,
        hp: hero.baseHp,
        awakeningTitle: activeBranch ? activeBranch.name : '未激活方向',
        awakeningSummary: `已激活 ${activeBranch ? 1 : 0} 条 / 可延展 ${Math.max(branches.length - (activeBranch ? 1 : 0), 0)} 条`,
        bondTitle: activeBonds[0]?.name || '未激活羁绊',
        bondSummary: bondViews.length > 0 ? `当前进度 ${activeBonds.length}/${bondViews.length}` : '暂无羁绊配置',
        normalSkillName: heroWeapon?.skillName || '普通攻击',
        normalSkillDesc: heroWeapon?.skillDesc || '普通攻击由当前武器决定，点击可前往武器页查看。',
        normalSkillIconResourceId: heroWeapon ? SKILL_DATA[heroWeapon.skillId]?.iconResourceId || '' : '',
        rageSkillName: hero.rageSkillName,
        rageSkillDesc: hero.rageSkillDesc,
        rageSkillIconResourceId: SKILL_DATA[hero.rageSkillId]?.iconResourceId || '',
        charResourceId: hero.charResourceId,
        selected: hero.id === previewHeroId,
        isCurrent: hero.id === this.selectedHeroId,
        locked,
        statusText: hero.id === this.selectedHeroId ? '当前出战' : (locked ? '未解锁' : '可设为出战'),
      };
    });

    return {
      heroes,
      onSelectHero: (heroId: string) => this.previewHeroInBagWorkbench(heroId),
      onConfirmHero: (heroId: string) => this.selectHeroFromCamp(heroId),
      onOpenWeaponTab: () => this.openBagWorkbench('weapon'),
      onOpenAwakening: () => this.openTalentPanel(),
      onOpenBond: () => this.openTalentPanel(),
      onShowSkillTip: (title: string, desc: string, jumpToWeapon?: boolean) => this.showHeroSkillTipFromWorkbench(title, desc, jumpToWeapon),
    };
  }

  private showHeroSkillTipFromWorkbench(title: string, desc: string, jumpToWeapon: boolean = false): void {
    this.actionConfirmPanel.show({
      title,
      subtitle: jumpToWeapon ? '普通技能由武器决定，确认后可直接切到武器页继续查看与切换。' : '当前英雄怒气技能说明。',
      badgeText: jumpToWeapon ? '普通技能' : '怒气技能',
      accent: jumpToWeapon ? 0x4b6584 : 0x8d5b35,
      confirmLabel: jumpToWeapon ? '前往武器' : '知道了',
      confirmColor: jumpToWeapon ? 0x4b6584 : 0x8d5b35,
      sections: [
        {
          title: '技能说明',
          body: desc,
        },
      ],
      onConfirm: () => {
        if (jumpToWeapon) {
          this.openBagWorkbench('weapon');
          return;
        }
        this.setActiveCampOverlay('backpack');
      },
      onClose: () => this.setActiveCampOverlay('backpack'),
    });
  }

  private buildWeaponWorkbenchOptions() {
    const hero = HERO_DATA[this.selectedHeroId];
    const previewWeaponId = this.previewWeaponId || this.selectedWeaponId;
    const weapons = Object.values(WEAPON_DATA).map((weapon) => {
      const state = this.weaponSystem.getWeaponState(weapon.id);
      const affixes = this.weaponSystem.getAffixes(weapon.id);
      const refineSummary = affixes.length > 0
        ? affixes.slice(0, 3).map((affix) => `${affix.name} +${Math.round(affix.value)}`)
        : [
            `洗炼 ${state?.refineCount || 0}/${this.weaponSystem.getRefineQuota(weapon.id)}`,
            `重复件 ${state?.duplicateCount || 0}`,
            `射程 ${weapon.attackRange}`,
          ];

      return {
        id: weapon.id,
        name: weapon.name,
        job: weapon.job,
        skillName: weapon.skillName,
        skillDesc: weapon.skillDesc,
        attack: `伤害倍率 ${weapon.baseAttackMultiplier.toFixed(1)}x`,
        bonus: `攻速 ${weapon.attackSpeed}ms · 弹体 ${weapon.projectileCount}`,
        refineSummary,
        levelText: `☆${state?.starLevel || 1} · Ref.${state?.refineCount || 0}`,
        statusText: weapon.id === this.selectedWeaponId ? '当前出战武器' : (weapon.job === hero?.job ? '当前职业可装备' : '当前职业不可装备'),
        refineCostText: `洗炼花费 ${this.weaponSystem.getRefineCost(weapon.id)} 金币`,
        upgradeCostText: (() => {
          const nextConfig = this.weaponSystem.getStarConfig((state?.starLevel || 1) + 1);
          return nextConfig
            ? `升星消耗 ${nextConfig.costSameWeapon} 本体 / ${nextConfig.costStarStone} 星石`
            : '已到最高星级';
        })(),
        selected: weapon.id === previewWeaponId,
        isCurrent: weapon.id === this.selectedWeaponId,
        compatible: weapon.job === hero?.job,
      };
    });

    return {
      weapons,
      onSelectWeapon: (weaponId: string) => this.previewWeaponInBagWorkbench(weaponId),
      onConfirmWeapon: (weaponId: string) => this.selectWeaponFromCamp(weaponId),
      onRefineWeapon: (weaponId: string) => this.refineWeaponFromWorkbench(weaponId),
      onUpgradeWeapon: (weaponId: string) => this.upgradeWeaponStarFromWorkbench(weaponId),
      onEnhanceWeapon: (weaponId: string) => this.enhanceWeaponFromWorkbench(weaponId),
    };
  }

  private buildEquipmentWorkbenchOptions() {
    const hero = HERO_DATA[this.selectedHeroId];
    const equipped = this.equipmentSystem.getAllEquipped();
    const inventory = this.equipmentSystem.getInventory();
    const previewItem = inventory.find((item) => item.uid === this.previewEquipmentUid) || null;
    const equippedItems = Object.values(equipped).filter(Boolean) as EquipmentItem[];
    const basePower = (hero?.baseAttack || 0) * 8 + (hero?.baseDefense || 0) * 6 + Math.round((hero?.baseHp || 0) / 10);
    const equipmentPower = equippedItems.reduce((sum, item) => sum + item.mainStatValue + item.subStats.reduce((subSum, sub) => subSum + (sub.isPercent ? Math.round(sub.value * 100) : Math.round(sub.value)), 0), 0);
    const weaponState = this.selectedWeaponId ? this.weaponSystem.getWeaponState(this.selectedWeaponId) : null;
    const totalPower = basePower + equipmentPower + ((weaponState?.starLevel || 1) * 120) + ((weaponState?.refineCount || 0) * 18);
    const equippedInPreviewSlot = previewItem ? equipped[previewItem.slotId] : null;
    const selectedItemTitle = previewItem ? `${previewItem.qualityName}${this.getEquipmentSlotShortName(previewItem.slotId)}` : '从下方选择一件装备';
    const selectedItemSlotText = previewItem ? this.getEquipmentSlotName(previewItem.slotId) : '未选择候选';
    const selectedItemMainStat = previewItem ? this.getEquipmentMainStatText(previewItem) : '主词条 --';
    const selectedItemSubStat = previewItem ? this.getEquipmentSubStatSummary(previewItem) : '副词条 --';
    const selectedItemCompareText = previewItem
      ? equippedInPreviewSlot
        ? `当前栏位 ${equippedInPreviewSlot.qualityName}${this.getEquipmentSlotShortName(equippedInPreviewSlot.slotId)} · ${this.getEquipmentMainStatText(equippedInPreviewSlot)}`
        : '当前栏位未装备，可直接穿戴'
      : '选择后可在这里对比当前栏位';

    return {
      heroName: hero?.name || this.selectedHeroId,
      heroResourceId: hero?.charResourceId || '',
      powerText: `战力 ${totalPower}`,
      weaponName: this.selectedWeaponId ? (WEAPON_DATA[this.selectedWeaponId]?.name || '当前武器') : '未装备武器',
      slots: this.equipmentSystem.getSlots().map((slot) => {
        const item = equipped[slot.id];
        const gemCount = item?.gemSockets.filter((gem) => gem.gemUid !== null).length || 0;
        return {
          id: slot.id,
          name: slot.name,
          equippedName: item ? `${item.qualityName}${slot.name}` : null,
          gemSummary: item ? `宝石 ${gemCount}/${item.gemSockets.length}` : '宝石 0/0',
          equipped: Boolean(item),
        };
      }),
      inventory: inventory.slice(0, 12).map((item) => ({
        uid: item.uid,
        label: `${item.qualityName}${this.getEquipmentSlotShortName(item.slotId)}`,
        slotName: this.getEquipmentSlotShortName(item.slotId),
        mainStatText: this.getEquipmentMainStatText(item),
        subStatText: this.getEquipmentSubStatSummary(item),
        gemSummary: `宝石 ${item.gemSockets.filter((gem) => gem.gemUid !== null).length}/${item.gemSockets.length}`,
        equipped: false,
        selected: item.uid === this.previewEquipmentUid,
        slotId: item.slotId,
      })),
      selectedItemUid: previewItem?.uid || null,
      selectedItemTitle,
      selectedItemSlotText,
      selectedItemMainStat,
      selectedItemSubStat,
      selectedItemCompareText,
      selectedActionLabel: previewItem ? `穿戴到${this.getEquipmentSlotShortName(previewItem.slotId)}` : '选择一件装备',
      selectedActionEnabled: Boolean(previewItem),
      onOpenWeaponTab: () => this.openBagWorkbench('weapon'),
      onUnequipSlot: (slotId: string) => this.unequipSlotFromWorkbench(slotId),
      onSelectItem: (uid: number) => this.previewEquipmentInBagWorkbench(uid),
      onEquipItem: (uid: number) => this.equipInventoryItemFromWorkbench(uid),
      onAutoEquip: () => this.autoEquipFromWorkbench(),
    };
  }

  private getEquipmentSlotName(slotId: string): string {
    return this.equipmentSystem.getSlots().find((slot) => slot.id === slotId)?.name || slotId;
  }

  private getEquipmentSlotShortName(slotId: string): string {
    const names: Record<string, string> = {
      slot_helmet: '头',
      slot_chest: '胸',
      slot_pants: '腿',
      slot_boots: '鞋',
      slot_accessory: '饰',
    };
    return names[slotId] || slotId;
  }

  private getEquipmentMainStatText(item: EquipmentItem): string {
    const value = item.mainStatType === 'moveSpeed'
      ? item.mainStatValue.toFixed(1)
      : Math.round(item.mainStatValue).toString();
    return `主词条 ${item.mainStatType} +${value}`;
  }

  private getEquipmentSubStatSummary(item: EquipmentItem): string {
    if (item.subStats.length === 0) {
      return '副词条 无';
    }

    const summary = item.subStats
      .slice(0, 2)
      .map((sub) => `${sub.name}+${sub.isPercent ? `${Math.round(sub.value * 100)}%` : Math.round(sub.value)}`)
      .join(' / ');
    return `副词条 ${summary}`;
  }

  private refineWeaponFromWorkbench(weaponId: string): void {
    const success = this.weaponSystem.tryRefineWeapon(weaponId);
    this.refreshDisplay();
    this.previewWeaponId = weaponId;
    this.openBagWorkbench('weapon');

    if (success) {
      this.showToast('武器洗炼完成');
      return;
    }

    const state = this.weaponSystem.getWeaponState(weaponId);
    const quota = this.weaponSystem.getRefineQuota(weaponId);
    const cost = this.weaponSystem.getRefineCost(weaponId);
    const reason = (state?.refineCount || 0) >= quota ? '洗炼次数已满' : `需要 ${cost} 金币`;
    this.showToast(reason);
  }

  private upgradeWeaponStarFromWorkbench(weaponId: string): void {
    const success = this.weaponSystem.tryUpgradeStar(weaponId);
    if (success) {
      getGameState().taskSystem.recordProgress('upgradeWeaponStar', 1);
    }
    this.refreshDisplay();
    this.previewWeaponId = weaponId;
    this.openBagWorkbench('weapon');
    this.showToast(success ? '武器升星成功' : '需要重复武器和升星石');
  }

  private enhanceWeaponFromWorkbench(weaponId: string): void {
    const weapon = WEAPON_DATA[weaponId];
    const state = this.weaponSystem.getWeaponState(weaponId);
    const itemSystem = getGameState().itemSystem;
    const refineCost = this.weaponSystem.getRefineCost(weaponId);
    const refineQuota = this.weaponSystem.getRefineQuota(weaponId);
    const nextStarConfig = this.weaponSystem.getStarConfig((state?.starLevel || 1) + 1);
    const canRefine = (state?.refineCount || 0) < refineQuota && itemSystem.canAfford('gold', refineCost);
    const canUpgrade = Boolean(nextStarConfig)
      && (state?.duplicateCount || 0) >= (nextStarConfig?.costSameWeapon || 0)
      && itemSystem.canAfford('starStone', nextStarConfig?.costStarStone || 0);

    this.actionConfirmPanel.show({
      title: '武器强化',
      subtitle: '把当前武器的强化决策收口到一个面板里，避免点下去只有占位提示。',
      badgeText: weapon ? `${weapon.name} ☆${state?.starLevel || 1}` : weaponId,
      accent: 0x8d5f34,
      confirmLabel: canUpgrade ? '立即升星' : canRefine ? '执行洗炼' : '前往抽卡',
      confirmColor: 0x8d5f34,
      confirmEnabled: true,
      confirmHint: canUpgrade
        ? '当前资源已满足升星条件，确认后会直接消耗本体和升星石。'
        : canRefine
          ? `当前可先做洗炼，花费 ${refineCost} 金币。`
          : '当前既不能直接升星，也不适合继续洗炼，建议先补重复件或升星石。',
      sections: [
        {
          title: '当前状态',
          body: `${weapon?.name || weaponId}\n星级 ☆${state?.starLevel || 1} · 洗炼 ${(state?.refineCount || 0)}/${refineQuota}\n重复件 ${state?.duplicateCount || 0} · 升星石 ${itemSystem.getCount('starStone')}`,
        },
        {
          title: '洗炼路径',
          accent: 0x5f7da8,
          body: `本次洗炼花费 ${refineCost} 金币\n${canRefine ? '当前可以立即执行洗炼。' : '当前金币不足或洗炼次数已满。'}`,
        },
        {
          title: '升星路径',
          accent: 0xb88a46,
          body: nextStarConfig
            ? `下一星需要 本体 ${nextStarConfig.costSameWeapon} / 升星石 ${nextStarConfig.costStarStone}\n${canUpgrade ? '当前资源满足，可直接升星。' : '当前资源还不够，建议先补抽卡与材料。'}`
            : '当前已到最高星级，无需继续升星。',
        },
      ],
      onConfirm: () => {
        if (canUpgrade) {
          this.upgradeWeaponStarFromWorkbench(weaponId);
          return;
        }
        if (canRefine) {
          this.refineWeaponFromWorkbench(weaponId);
          return;
        }
        this.openGachaPanel();
      },
      onClose: () => this.setActiveCampOverlay('backpack'),
    });
  }

  private equipInventoryItemFromWorkbench(uid: number): void {
    const item = this.equipmentSystem.getInventory().find((entry) => entry.uid === uid);
    if (!item) {
      this.showToast('装备不存在');
      return;
    }

    this.equipmentSystem.equip(item);
    this.refreshDisplay();
    this.openBagWorkbench('equipment');
    this.showToast('装备已穿上');
  }

  private unequipSlotFromWorkbench(slotId: string): void {
    const item = this.equipmentSystem.getEquipped(slotId);
    if (!item) {
      this.showToast('该栏位没有装备');
      return;
    }

    this.equipmentSystem.unequip(slotId);
    this.refreshDisplay();
    this.openBagWorkbench('equipment');
    this.showToast('装备已卸下');
  }

  private autoEquipFromWorkbench(): void {
    const count = this.autoEquipBest();
    this.refreshDisplay();
    this.openBagWorkbench('equipment');
    this.showToast(count > 0 ? `自动装备 ${count} 件` : '没有更优装备');
  }

  private startBattleFromCamp(): void {
    const diff = DIFFICULTY_DATA[this.selectedDifficultyId];
    const cost = diff?.staminaCost || 5;
    if (!this.staminaSystem.canAfford(cost)) {
      this.showToast('体力不足');
      return;
    }
    this.staminaSystem.consume(cost);

    this.scene.start(SCENE_KEYS.BATTLE, {
      heroId: this.selectedHeroId,
      weaponId: this.selectedWeaponId || undefined,
      chapterId: this.selectedChapterId,
      difficultyId: this.selectedDifficultyId,
      mercenaryPlan: this.mercenarySystem.getDeployPlan(),
    });
  }

  private resetUiReferences(): void {
    this.refineLockButtons.length = 0;
    this.bottomWorkbenchButtons.clear();
    this.bottomWorkbenchButtonBacks.clear();
  }

  /** 简易 Toast 提示 */
  private showToast(message: string): void {
    const text = this.add.text(GAME_WIDTH / 2, scaleY(1260), message, {
      fontSize: uiBodyFontPx(16), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#00000088', padding: { x: scaleX(12), y: scaleY(6) },
    }).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: text,
      y: scaleY(1210),
      alpha: 0,
      duration: 1500,
      onComplete: () => text.destroy(),
    });
  }

  private createMorePanel(): void {
    const fs = uiFontPx;
    const centerX = GAME_WIDTH / 2;
    const centerY = this.scale.height / 2;
    const panelWidth = scaleX(520);
    const panelHeight = scaleY(360);

    this.morePanel = this.add.container(0, 0).setDepth(520).setVisible(false);

    const blocker = this.add.rectangle(centerX, centerY, GAME_WIDTH, this.scale.height, 0x000000, 0.68)
      .setInteractive({ useHandCursor: false });
    blocker.on('pointerdown', () => this.hideMorePanel());
    this.morePanel.add(blocker);

    const panelBg = this.add.rectangle(centerX, centerY, panelWidth, panelHeight, 0x141c2f, 0.98)
      .setStrokeStyle(2, 0x5b76a1, 0.95);
    this.morePanel.add(panelBg);

    this.morePanel.add(this.add.text(centerX, centerY - panelHeight / 2 + scaleY(28), 'More Actions', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const closeBtn = this.add.text(centerX + panelWidth / 2 - scaleX(32), centerY - panelHeight / 2 + scaleY(28), '×', {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.hideMorePanel());
    this.morePanel.add(closeBtn);

    const actions = [
      { label: 'Shrine', color: '#4b6584', onClick: () => this.requestShrineUpgrade() },
      { label: 'Awaken', color: '#6b4f9b', onClick: () => this.requestAwakenHero() },
      { label: 'Tent +', color: '#3b7a57', onClick: () => this.upgradeTent() },
      { label: 'Auto Equip', color: '#2d5b84', onClick: () => {
        const count = this.autoEquipBest();
        this.refreshDisplay();
        this.showToast(count > 0 ? `Equipped ${count} item(s)` : 'No better gear found');
      } },
      { label: 'Talent', color: '#365271', onClick: () => this.openTalentPanel() },
      { label: 'Codex', color: '#5b4d73', onClick: () => this.openCodexPanel() },
    ];

    actions.forEach((action, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = centerX + (col - 1) * scaleX(156);
      const y = centerY - scaleY(72) + row * scaleY(72);
      const btn = this.add.text(x, y, action.label, {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial',
        backgroundColor: action.color, padding: { x: scaleX(18), y: scaleY(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        this.hideMorePanel();
        action.onClick();
      });
      this.morePanel.add(btn);
    });

    this.morePanel.add(this.add.text(centerX, centerY + scaleY(92), 'Affix Locks', {
      fontSize: fs(13), color: '#9bb0c8', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    for (let i = 0; i < 3; i++) {
      const x = centerX + (i - 1) * scaleX(110);
      const y = centerY + scaleY(132);
      const btn = this.add.text(x, y, `L${i + 1}:OFF`, {
        fontSize: fs(12), color: '#ffffff', fontFamily: 'Arial',
        backgroundColor: '#555555', padding: { x: scaleX(12), y: scaleY(6) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (!this.selectedWeaponId) return;
        const toggled = this.weaponSystem.toggleAffixLock(this.selectedWeaponId, i);
        this.refreshDisplay();
        this.showToast(toggled ? `Lock ${i + 1} toggled` : 'No affix in this slot');
      });
      this.refineLockButtons.push(btn);
      this.morePanel.add(btn);
    }
  }

  private hideMorePanel(): void {
    this.morePanel.setVisible(false);
  }

  private openBackpackPanel(): void {
    this.openBagWorkbench('equipment');
  }

  private openTalentPanel(): void {
    this.hideAllCampPanels();
    this.setActiveCampOverlay('talent');
    const gameState = getGameState();
    const hero = HERO_DATA[this.selectedHeroId];
    const weapon = this.selectedWeaponId ? WEAPON_DATA[this.selectedWeaponId] : null;
    const weaponState = this.selectedWeaponId ? this.weaponSystem.getWeaponState(this.selectedWeaponId) : null;
    const activeBonds = gameState.bondSystem
      .getActiveBonds(this.selectedHeroId, this.mercenarySystem, (condition) => gameState.isConditionMet(condition))
      .filter((entry) => entry.active);
    const activeSet = this.gemSystem.getActiveSetBonus(this.equipmentSystem);
    const tentCost = this.mercenarySystem.getTentUpgradeCost();
    const shrineCost = this.shrineSystem.getUpgradeCost();
    const awakenGate = this.awakeningSystem.canRollOutsideAwakening(
      this.selectedHeroId,
      this.shrineSystem.isAwakeningUnlocked(),
      activeBonds.length > 0,
    );
    const activeSetLabel = activeSet ? `${activeSet.name} Lv${activeSet.totalLevel}` : 'no_set';
    const weaponStateTag = `${this.selectedWeaponId || 'none'}:${weaponState?.starLevel || 1}:${weaponState?.refineCount || 0}:${weaponState?.duplicateCount || 0}`;
    const sectionCombatId = `talent:combat:${this.selectedHeroId}:${weaponStateTag}:${activeSetLabel}:${activeBonds.length}`;
    const sectionProgressId = `talent:progress:${this.shrineSystem.getLevel()}:${this.shrineSystem.getFaith()}:${this.mercenarySystem.getTentLevel()}:${tentCost}:${shrineCost}:${this.awakeningSystem.getSharedCooldownText()}`;
    const sectionAdviceId = `talent:advice:${shrineCost}:${tentCost}:${activeBonds.length}:${weaponState?.duplicateCount || 0}:${awakenGate.reason}`;

    this.talentPanel.show({
      title: 'Talent Board',
      subtitle: '把当前长期成长状态、缺口和下一步入口收口在一个面板里，避免玩家只看到按钮看不到成长路径。',
      sections: [
        {
          id: sectionCombatId,
          title: '当前出战成长',
          summary: [
            `${hero?.name || this.selectedHeroId} · ${hero?.job || 'unknown'} · ${this.awakeningSystem.getStatusText(this.selectedHeroId)}`,
            `${weapon ? `${weapon.name} ☆${weaponState?.starLevel || 1}` : '未选择武器'} · Refine ${weaponState?.refineCount || 0}/${this.selectedWeaponId ? this.weaponSystem.getRefineQuota(this.selectedWeaponId) : 0}`,
            `${activeSet ? `宝石套装 ${activeSet.name} Lv${activeSet.totalLevel}` : '暂无激活宝石套装'} · Active Bond ${activeBonds.length}`,
          ].join('\n'),
          detail: [
            `英雄当前以 ${hero?.job || 'unknown'} 流派推进，核心成长集中在武器星级、洗炼和宝石套装。`,
            `当前武器状态：${weapon ? `${weapon.name} ☆${weaponState?.starLevel || 1}` : '未装备武器'}。`,
            `当前联动状态：羁绊 ${activeBonds.length} 条，宝石套装 ${activeSet ? `${activeSet.name} Lv${activeSet.totalLevel}` : '未激活'}。`,
          ].join('\n'),
          description: [
            weapon ? `${weapon.skillName}：${weapon.skillDesc}` : '建议先选择一把当前职业武器。',
            weaponState && (weaponState.duplicateCount || 0) > 0 ? `当前有 ${weaponState.duplicateCount} 个武器重复件，可考虑先升星。` : '当前没有武器重复件，短期提升更适合走洗炼或抽卡。',
            activeBonds.length > 0 ? '已有羁绊激活，成长收益更偏向“强化现有组合”。' : '当前羁绊未成型，建议优先补佣兵组合。',
          ].join('\n'),
          accent: 0x5f7da8,
          isNew: !gameState.hasSeenTalentEntry(sectionCombatId),
        },
        {
          id: sectionProgressId,
          title: '永久成长轴',
          summary: [
            `Shrine Lv.${this.shrineSystem.getLevel()} · Faith ${this.shrineSystem.getFaith()}${shrineCost > 0 ? ` · Next ${shrineCost}` : ' · Max or blocked'}`,
            `Tent Lv.${this.mercenarySystem.getTentLevel()}${tentCost > 0 ? ` · Next ${tentCost} gold` : ' · Max or blocked'}`,
            `${this.awakeningSystem.getSharedCooldownText()} · ${awakenGate.ok ? '可尝试场外觉醒' : awakenGate.reason}`,
          ].join('\n'),
          detail: [
            `神像：${this.shrineSystem.getSummaryText()}`,
            `帐篷：Lv.${this.mercenarySystem.getTentLevel()}${tentCost > 0 ? `，下一次升级需要 ${tentCost} gold` : '，当前已封顶或不可升级'}`,
            `觉醒：${awakenGate.ok ? '当前满足场外觉醒条件' : awakenGate.reason}`,
          ].join('\n'),
          description: [
            '这一组代表不会随单局结束而清空的长期成长。',
            shrineCost > 0 ? `神像的下一跳成本是 ${shrineCost} Faith，通常应优先关注是否接近门槛。` : '神像当前没有可见的下一跳成本。',
            awakenGate.ok ? '当前可以把“场外觉醒”当作高价值目标来执行。' : '若想推进觉醒，先补足神像等级或羁绊条件。',
          ].join('\n'),
          accent: 0x6b57d8,
          isNew: !gameState.hasSeenTalentEntry(sectionProgressId),
        },
        {
          id: sectionAdviceId,
          title: '建议下一步',
          summary: [
            shrineCost > 0 ? `神像还能升级，优先补信仰到 ${shrineCost}` : '神像当前不可继续升级',
            activeBonds.length > 0 ? `已激活 ${activeBonds.length} 条羁绊，可考虑冲觉醒或提升帐篷` : '当前未激活觉醒羁绊，先补佣兵组合',
            (weaponState?.duplicateCount || 0) > 0 ? `当前武器有 ${weaponState?.duplicateCount || 0} 个重复，可尝试升星` : '当前武器无重复，先从抽卡补重复件',
          ].join('\n'),
          detail: [
            shrineCost > 0 ? `短期目标一：补 Faith 到 ${shrineCost}，推进神像。` : '短期目标一：神像不再是当前优先级。',
            activeBonds.length > 0 ? `短期目标二：已有 ${activeBonds.length} 条羁绊，可转向觉醒或帐篷成长。` : '短期目标二：先补佣兵来激活关键羁绊。',
            (weaponState?.duplicateCount || 0) > 0 ? `短期目标三：当前武器可升星。` : '短期目标三：先从抽卡补武器重复件。',
          ].join('\n'),
          description: [
            '这张卡不是规则说明，而是当前账号状态下的推荐优先级。',
            '当神像等级、帐篷等级、羁绊数量或武器重复件变化时，这张卡会自动被当作新内容重新提示。',
          ].join('\n'),
          accent: 0x3f8d76,
          isNew: !gameState.hasSeenTalentEntry(sectionAdviceId),
        },
      ],
      actions: [
        { id: 'shrine', label: 'Shrine', color: 0x4b6584 },
        { id: 'awaken', label: 'Awaken', color: 0x6b4f9b },
        { id: 'backpack', label: 'Backpack', color: 0x2f698d },
        { id: 'gacha', label: 'Gacha', color: 0xb88429 },
        { id: 'battle', label: 'Battle', color: 0xc4533b },
      ],
      onVisibleSections: (sectionIds) => {
        gameState.markTalentEntriesSeen(sectionIds);
        this.updateTalentNotice();
      },
      onSectionViewed: (sectionId) => {
        gameState.markTalentEntriesSeen([sectionId]);
        this.updateTalentNotice();
      },
      onAction: (actionId) => {
        if (actionId === 'shrine') {
          this.requestShrineUpgrade();
          return;
        }
        if (actionId === 'awaken') {
          this.requestAwakenHero();
          return;
        }
        if (actionId === 'backpack') {
          this.openBackpackPanel();
          return;
        }
        if (actionId === 'gacha') {
          this.openGachaPanel();
          return;
        }
        if (actionId === 'battle') {
          this.startBattleFromCamp();
        }
      },
      onClose: () => this.setActiveCampOverlay('home'),
    });
  }

  private updateTalentNotice(): void {
    const gameState = getGameState();
    const hero = HERO_DATA[this.selectedHeroId];
    const weapon = this.selectedWeaponId ? WEAPON_DATA[this.selectedWeaponId] : null;
    const weaponState = this.selectedWeaponId ? this.weaponSystem.getWeaponState(this.selectedWeaponId) : null;
    const activeBonds = gameState.bondSystem
      .getActiveBonds(this.selectedHeroId, this.mercenarySystem, (condition) => gameState.isConditionMet(condition))
      .filter((entry) => entry.active);
    const activeSet = this.gemSystem.getActiveSetBonus(this.equipmentSystem);
    const tentCost = this.mercenarySystem.getTentUpgradeCost();
    const shrineCost = this.shrineSystem.getUpgradeCost();
    const awakenGate = this.awakeningSystem.canRollOutsideAwakening(
      this.selectedHeroId,
      this.shrineSystem.isAwakeningUnlocked(),
      activeBonds.length > 0,
    );
    const activeSetLabel = activeSet ? `${activeSet.name} Lv${activeSet.totalLevel}` : 'no_set';
    const weaponStateTag = `${this.selectedWeaponId || 'none'}:${weaponState?.starLevel || 1}:${weaponState?.refineCount || 0}:${weaponState?.duplicateCount || 0}:${weapon?.name || 'none'}:${hero?.job || 'unknown'}`;
    const sectionIds = [
      `talent:combat:${this.selectedHeroId}:${weaponStateTag}:${activeSetLabel}:${activeBonds.length}`,
      `talent:progress:${this.shrineSystem.getLevel()}:${this.shrineSystem.getFaith()}:${this.mercenarySystem.getTentLevel()}:${tentCost}:${shrineCost}:${this.awakeningSystem.getSharedCooldownText()}`,
      `talent:advice:${shrineCost}:${tentCost}:${activeBonds.length}:${weaponState?.duplicateCount || 0}:${awakenGate.reason}`,
    ];
    this.talentNoticeDot?.setVisible(sectionIds.some((entryId) => !gameState.hasSeenTalentEntry(entryId)));
  }

  private openCodexPanel(): void {
    const gameState = getGameState();
    const ownedMercs = new Set(this.mercenarySystem.getOwnedMercenaries().map((entry) => entry.mercId));
    const unlockedHeroes = Object.values(HERO_DATA).filter((hero) => gameState.isConditionMet(hero.unlockCondition));
    const unlockedChapters = Object.values(CHAPTER_DATA).filter((chapter) => gameState.isConditionMet(chapter.unlockCondition));
    const currentHero = HERO_DATA[this.selectedHeroId];
    const heroQualityColor = (quality: string): number => {
      const map: Record<string, number> = { SR: 0x4d9cff, SSR: 0xc287ff, UR: 0xffbf66 };
      return map[quality] || 0x6f87a8;
    };
    const weaponAccent = (job: string): number => JOB_COLORS[job] || 0x9a6a22;
    const buildCodexEntryId = (tabId: string, entryId: string) => `codex:${tabId}:${entryId}`;
    const tabs = [
      {
        id: 'heroes',
        label: 'Heroes',
        accent: 0x6b57d8,
        header: `英雄图鉴 ${unlockedHeroes.length}/${Object.keys(HERO_DATA).length}`,
        summary: `展示已解锁英雄、定位和当前场外觉醒状态。`,
        entries: Object.values(HERO_DATA).map((hero) => {
          const unlocked = gameState.isConditionMet(hero.unlockCondition);
          const awakenText = unlocked ? this.awakeningSystem.getStatusText(hero.id) : `解锁条件: ${hero.unlockCondition}`;
          const entryId = buildCodexEntryId('heroes', hero.id);
          const isActive = hero.id === this.selectedHeroId;
          return {
            id: entryId,
            title: hero.name,
            subtitle: `${hero.quality} · ${hero.job} · ${hero.positioning}`,
            detail: `${isActive ? '当前出战英雄\n' : ''}${awakenText}`,
            description: `怒气技：${hero.rageSkillName}\n${hero.rageSkillDesc}\n基础属性：HP ${hero.baseHp} / ATK ${hero.baseAttack} / DEF ${hero.baseDefense} / SPD ${hero.baseMoveSpeed}`,
            accent: heroQualityColor(hero.quality),
            locked: !unlocked,
            isNew: unlocked && !gameState.hasSeenCodexEntry(entryId),
            isActive,
            qualityLabel: hero.quality,
            charResourceId: hero.charResourceId,
            badgeText: hero.name.charAt(0),
            primaryActionLabel: unlocked ? (isActive ? '当前出战' : '设为出战') : undefined,
            primaryActionEnabled: unlocked && !isActive,
          };
        }),
      },
      {
        id: 'weapons',
        label: 'Weapons',
        accent: 0x9a6a22,
        header: `武器图鉴 ${Object.keys(WEAPON_DATA).length}/${Object.keys(WEAPON_DATA).length}`,
        summary: `展示各职业武器的当前升星、洗炼和重复件状态。`,
        entries: Object.values(WEAPON_DATA).map((weapon) => {
          const state = this.weaponSystem.getWeaponState(weapon.id);
          const entryId = buildCodexEntryId('weapons', weapon.id);
          const isActive = weapon.id === this.selectedWeaponId;
          const compatible = weapon.job === currentHero?.job;
          return {
            id: entryId,
            title: weapon.name,
            subtitle: `${weapon.job} · ${weapon.skillName}`,
            detail: `${isActive ? '当前武器\n' : compatible ? '可供当前英雄切换\n' : `当前英雄不可装备\n`}星级 ☆${state?.starLevel || 1} · Dup ${state?.duplicateCount || 0}\nRefine ${state?.refineCount || 0}/${this.weaponSystem.getRefineQuota(weapon.id)} · Range ${weapon.attackRange}`,
            description: `${weapon.skillDesc}\n攻速 ${weapon.attackSpeed}ms · 弹体 ${weapon.projectileCount} · AOE ${weapon.aoeRadius}`,
            accent: weaponAccent(weapon.job),
            locked: false,
            isNew: !gameState.hasSeenCodexEntry(entryId),
            isActive,
            qualityLabel: weapon.job.toUpperCase(),
            badgeText: weapon.name.charAt(0),
            primaryActionLabel: isActive ? '当前武器' : (compatible ? '装备此武器' : `${weapon.job}专属`),
            primaryActionEnabled: compatible && !isActive,
          };
        }),
      },
      {
        id: 'mercs',
        label: 'Mercs',
        accent: 0x3f8d76,
        header: `佣兵图鉴 ${ownedMercs.size}/${Object.keys(MERCENARY_DATA).length}`,
        summary: `展示已拥有佣兵、职业限制和当前驻扎状态。`,
        entries: Object.values(MERCENARY_DATA).map((merc) => {
          const owned = ownedMercs.has(merc.id);
          const state = this.mercenarySystem.getMercenaryState(merc.id);
          const deployed = this.mercenarySystem.getDeployPlan().includes(merc.id) ? ' · 已驻扎' : '';
          const entryId = buildCodexEntryId('mercs', merc.id);
          return {
            id: entryId,
            title: merc.name,
            subtitle: `${merc.quality} · ${merc.classLimit} · ${merc.skillName}`,
            detail: owned
              ? `☆${state?.star || merc.initStar} · ${merc.triggerCondition} -> ${merc.grantAbnormal}${deployed}`
              : `未拥有 · 解锁后可提供 ${merc.grantAbnormal} 协同`,
            description: `${merc.skillDesc}\nATK ${merc.attack} / HP ${merc.hp} / DEF ${merc.defense} / SPD ${merc.moveSpeed}\n登场 CD ${merc.baseCd}s · 触发率 ${Math.round(merc.grantRate * 100)}%`,
            accent: parseInt(merc.color, 16) || heroQualityColor(merc.quality),
            locked: !owned,
            isNew: owned && !gameState.hasSeenCodexEntry(entryId),
            qualityLabel: merc.quality,
            charResourceId: merc.charResourceId,
            badgeText: merc.name.charAt(0),
          };
        }),
      },
      {
        id: 'progress',
        label: 'Progress',
        accent: 0x4b6584,
        header: `推进图鉴 ${unlockedChapters.length}/${Object.keys(CHAPTER_DATA).length}`,
        summary: `展示章节解锁、最佳评分与当前羁绊解锁进度。`,
        entries: [
          ...Object.values(CHAPTER_DATA).map((chapter) => {
            const unlocked = gameState.isConditionMet(chapter.unlockCondition);
            const bestEasy = gameState.getBestRating(chapter.id, 'diff_easy');
            const bestNormal = gameState.getBestRating(chapter.id, 'diff_normal');
            const entryId = buildCodexEntryId('progress', chapter.id);
            const themeEnemies = chapter.themeEnemies ?? [];
            return {
              id: entryId,
              title: chapter.name,
              subtitle: unlocked ? '章节已开放' : `解锁条件 ${chapter.unlockCondition}`,
              detail: `Easy ${bestEasy || '-'} · Normal ${bestNormal || '-'}\nBoss ${chapter.finalBossId}`,
              description: `主题敌人：${themeEnemies.join(' / ')}\n单局时长 ${chapter.duration}s`,
              accent: unlocked ? 0x5f86c2 : 0x59697c,
              locked: !unlocked,
              isNew: unlocked && !gameState.hasSeenCodexEntry(entryId),
              qualityLabel: unlocked ? 'OPEN' : 'LOCKED',
              badgeText: `Ch${chapter.id.replace('chapter_', '')}`,
            };
          }),
          ...Object.values(BOND_DATA).map((bond) => {
            const unlocked = gameState.isConditionMet(bond.unlockCondition);
            const active = gameState.bondSystem
              .getActiveBonds(bond.heroId, this.mercenarySystem, (condition) => gameState.isConditionMet(condition))
              .some((entry) => entry.id === bond.id && entry.active);
            const entryId = buildCodexEntryId('progress', bond.id);
            const requiredMercIds = bond.requiredMercIds ?? [];
            const requiredStars = bond.requiredStars ?? [];
            return {
              id: entryId,
              title: bond.name,
              subtitle: bond.heroId,
              detail: active
                ? `已激活 · ATK+${Math.round(bond.attackPct * 100)}% HP+${Math.round(bond.hpPct * 100)}% DEF+${Math.round(bond.defensePct * 100)}%`
                : unlocked
                  ? `已解锁未激活 · 需求 ${requiredMercIds.join(' / ')}`
                  : `未解锁 · ${bond.unlockCondition}`,
              description: `${bond.description}\n需求星级：${requiredStars.join(' / ') || '1'}\n佣兵需求：${requiredMercIds.join(' / ')}`,
              accent: active ? 0x73d3a2 : unlocked ? 0x8ea7cf : 0x59697c,
              locked: !unlocked,
              isNew: unlocked && !gameState.hasSeenCodexEntry(entryId),
              qualityLabel: active ? 'ACTIVE' : unlocked ? 'OPEN' : 'LOCKED',
              badgeText: 'Bond',
            };
          }),
        ],
      },
    ].map((tab) => ({
      ...tab,
      hasNew: tab.entries.some((entry) => entry.isNew),
    }));

    if (!tabs.some((tab) => tab.id === this.selectedCodexTabId)) {
      this.selectedCodexTabId = tabs[0]?.id || 'heroes';
    }

    const activePage = this.selectedCodexPageByTab[this.selectedCodexTabId] || 0;

    this.codexPanel.show({
      activeTabId: this.selectedCodexTabId,
      activePage,
      tabs,
      onSelectTab: (tabId) => {
        this.selectedCodexTabId = tabId;
        this.selectedCodexPageByTab[tabId] = 0;
        this.openCodexPanel();
      },
      onChangePage: (page) => {
        this.selectedCodexPageByTab[this.selectedCodexTabId] = Math.max(0, page);
        this.openCodexPanel();
      },
      onVisibleEntries: (entryIds) => {
        gameState.markCodexEntriesSeen(entryIds);
        this.updateCodexNotice();
      },
      onEntryViewed: (entryId) => {
        gameState.markCodexEntriesSeen([entryId]);
        this.updateCodexNotice();
      },
      onEntryPrimaryAction: (entryId) => {
        const [, tabId, targetId] = entryId.split(':');
        if (tabId === 'heroes') {
          this.selectHeroFromCamp(targetId);
          return;
        }
        if (tabId === 'weapons') {
          this.selectWeaponFromCamp(targetId);
        }
      },
      onClose: () => this.setActiveCampOverlay('home'),
    });
  }

  private updateCodexNotice(): void {
    const gameState = getGameState();
    const hasNewHeroes = Object.values(HERO_DATA).some((hero) => {
      const entryId = `codex:heroes:${hero.id}`;
      return gameState.isConditionMet(hero.unlockCondition) && !gameState.hasSeenCodexEntry(entryId);
    });
    const hasNewWeapons = Object.values(WEAPON_DATA).some((weapon) => !gameState.hasSeenCodexEntry(`codex:weapons:${weapon.id}`));
    const ownedMercs = new Set(this.mercenarySystem.getOwnedMercenaries().map((entry) => entry.mercId));
    const hasNewMercs = Object.values(MERCENARY_DATA).some((merc) => ownedMercs.has(merc.id) && !gameState.hasSeenCodexEntry(`codex:mercs:${merc.id}`));
    const hasNewProgress = [
      ...Object.values(CHAPTER_DATA).filter((chapter) => gameState.isConditionMet(chapter.unlockCondition)).map((chapter) => `codex:progress:${chapter.id}`),
      ...Object.values(BOND_DATA).filter((bond) => gameState.isConditionMet(bond.unlockCondition)).map((bond) => `codex:progress:${bond.id}`),
    ].some((entryId) => !gameState.hasSeenCodexEntry(entryId));

    this.codexNoticeDot?.setVisible(hasNewHeroes || hasNewWeapons || hasNewMercs || hasNewProgress);
  }

  private openGachaPanel(): void {
    this.hideAllCampPanels();
    this.setActiveCampOverlay('gacha');
    const pools = this.gachaSystem.getAllPools();
    if (pools.length === 0) {
      this.showToast('No gacha pools configured');
      return;
    }

    if (!pools.some(pool => pool.id === this.selectedGachaPoolId)) {
      this.selectedGachaPoolId = pools[0].id;
    }

    this.gachaPanel.show({
      currencyText: this.gachaSystem.getCurrencySummary(),
      activePoolId: this.selectedGachaPoolId,
      pools: pools.map(pool => ({
        id: pool.id,
        name: pool.name,
        themeColor: pool.themeColor || '#6C5CE7',
        pityText: pool.pityCount > 0
          ? `保底 ${this.gachaSystem.getPityCount(pool.id)}/${pool.pityCount}`
          : '无保底',
        singleCostText: `${pool.singleCostAmount} ${pool.singleCostType}`,
        tenCostText: `${pool.tenCostAmount} ${pool.tenCostType}`,
        wheelSlots: this.gachaSystem.getWheelSlots(pool.id),
        selectedIndex: this.gachaSystem.getLastHitIndex(pool.id),
      })),
      resultLines: this.lastGachaResults,
      onSelectPool: (poolId) => {
        this.selectedGachaPoolId = poolId;
        this.openGachaPanel();
      },
      onSingle: (poolId) => this.handleGachaPull(poolId, false),
      onTen: (poolId) => this.handleGachaPull(poolId, true),
      onClose: () => this.setActiveCampOverlay('home'),
    });
  }

  private openShopPanel(): void {
    this.hideAllCampPanels();
    this.setActiveCampOverlay('shop');
    const gameState = getGameState();
    const tabs = gameState.shopSystem.getTabs().filter((tab) => gameState.isConditionMet(tab.unlockCondition));
    if (tabs.length === 0) {
      this.showToast('No shop unlocked');
      return;
    }

    if (!tabs.some((tab) => tab.id === this.selectedShopTabId)) {
      this.selectedShopTabId = tabs[0].id;
    }

    const activeTab = tabs.find((tab) => tab.id === this.selectedShopTabId) || tabs[0];
    const goods = gameState.shopSystem.getDisplayedGoods(activeTab.id)
      .filter((entry) => gameState.isConditionMet(entry.unlockCondition))
      .map((entry) => {
        const itemMeta = gameState.itemSystem.getConfig(entry.itemId);
        const currencyMeta = gameState.itemSystem.getDisplayMeta(entry.currencyItemId);
        const purchased = gameState.shopSystem.getPurchasedCount(entry.id);
        const remaining = entry.dailyLimit > 0 ? Math.max(0, entry.dailyLimit - purchased) : 0;
        return {
          id: entry.id,
          name: itemMeta?.name || entry.itemId,
          icon: itemMeta?.icon || '📦',
          description: itemMeta?.description || 'No description',
          quality: itemMeta?.quality || 'R',
          amount: entry.itemCount,
          priceText: `${currencyMeta.icon} ${entry.price}`,
          limitText: entry.dailyLimit > 0 ? `Left ${remaining}/${entry.dailyLimit}` : 'No daily limit',
          canBuy: entry.dailyLimit === 0 || remaining > 0,
        };
      });

    this.shopPanel.show({
      currencyText: gameState.itemSystem.getSummaryText(),
      activeTabId: activeTab.id,
      tabs: tabs.map((tab) => ({
        id: tab.id,
        name: tab.name,
        description: tab.description,
        icon: tab.icon,
        refreshText: tab.refreshType === 'manual'
          ? `Refresh ${gameState.itemSystem.getDisplayMeta(tab.refreshCostItemId).icon} ${tab.refreshCostAmount}`
          : 'Refresh',
      })),
      goods,
      onSelectTab: (tabId) => {
        this.selectedShopTabId = tabId;
        this.openShopPanel();
      },
      onRefreshTab: (tabId) => {
        const success = gameState.shopSystem.refreshTab(tabId, true);
        if (!success) {
          this.showToast('Cannot refresh shop');
          return;
        }
        this.refreshDisplay();
        this.openShopPanel();
      },
      onBuy: (goodsId) => {
        const success = gameState.shopSystem.buy(goodsId);
        if (!success) {
          this.showToast('Purchase failed');
          return;
        }
        this.refreshDisplay();
        this.openShopPanel();
        this.showToast('Purchase complete');
      },
      onClose: () => this.setActiveCampOverlay('home'),
    });
  }

  private openTaskPanel(): void {
    this.hideAllCampPanels();
    this.setActiveCampOverlay('task');
    const gameState = getGameState();
    const taskSystem = gameState.taskSystem;
    const mainTask = taskSystem.getCurrentMainTask();
    const categories = taskSystem.getAchievementCategories();

    if (!categories.includes(this.selectedTaskCategory)) {
      this.selectedTaskCategory = categories[0] || 'growth';
    }

    const mainTaskView = mainTask
      ? {
          name: mainTask.name,
          description: mainTask.description,
          progressText: `${Math.min(taskSystem.getProgress(mainTask.behaviorType), mainTask.targetCount)}/${mainTask.targetCount}`,
          jumpLabel: `Go ${mainTask.jumpTarget || 'Open'}`,
          rewards: (mainTask.rewardItemIds ?? []).map((itemId, index) => {
            const meta = gameState.itemSystem.getDisplayMeta(itemId);
            return { icon: meta.icon, label: `${meta.name} x${mainTask.rewardAmounts?.[index] ?? 1}` };
          }),
        }
      : null;

    const achievementViews = taskSystem
      .getAchievementTasks(this.selectedTaskCategory)
      .filter((task) => gameState.isConditionMet(task.unlockCondition))
      .map((task) => ({
        id: task.id,
        name: task.name,
        description: task.description,
        progressText: `${Math.min(taskSystem.getProgress(task.behaviorType), task.targetCount)}/${task.targetCount}`,
        completed: taskSystem.isAchievementCompleted(task.id),
        rewards: (task.rewardItemIds ?? []).map((itemId, index) => {
          const meta = gameState.itemSystem.getDisplayMeta(itemId);
          return { icon: meta.icon, label: `${meta.name} x${task.rewardAmounts?.[index] ?? 1}` };
        }),
      }));

    this.taskPanel.show({
      activeCategory: this.selectedTaskCategory,
      mainTask: mainTaskView,
      categories: categories.map((category) => ({
        id: category,
        label: category === 'growth' ? 'Growth' : category === 'combat' ? 'Combat' : 'Collection',
      })),
      achievements: achievementViews,
      onSelectCategory: (category) => {
        this.selectedTaskCategory = category;
        this.openTaskPanel();
      },
      onJumpMainTask: () => {
        if (!mainTask) return;
        this.taskPanel.hide();
        this.jumpToTaskTarget(mainTask.jumpTarget);
      },
      onClose: () => this.setActiveCampOverlay('home'),
    });
  }

  private handleGachaPull(poolId: string, isTen: boolean): void {
    const gameState = getGameState();
    this.selectedGachaPoolId = poolId;

    const results = isTen
      ? this.gachaSystem.pullTen(poolId)
      : (() => {
          const single = this.gachaSystem.pullSingle(poolId);
          return single ? [single] : null;
        })();

    if (!results) {
      this.showToast('货币不足');
      return;
    }

    const lines: string[] = [];
    for (const result of results) {
      if (result.itemType === 'weapon') {
        this.weaponSystem.addDuplicate(result.itemId, 1);
        this.weaponSystem.addStarStones(result.itemId, 10);
      } else if (result.itemType === 'mercenary') {
        this.mercenarySystem.addOwnedMercenary(result.itemId);
      } else if (result.itemType === 'hero') {
        const faithGain = this.shrineSystem.getFaithFromHeroQuality(result.quality);
        if (faithGain > 0) {
          this.shrineSystem.addFaith(faithGain);
        }
      }

      const extraText = result.itemType === 'hero'
        ? ` +Faith ${this.shrineSystem.getFaithFromHeroQuality(result.quality)}`
        : '';
      lines.push(`${result.icon} ${result.label} [${result.quality}]${extraText}${result.isPity ? ' [PITY]' : ''}`);
    }

    this.lastGachaResults = lines;
    gameState.taskSystem.recordProgress('gachaPull', results.length);
    this.refreshDisplay();
    this.openGachaPanel();
    this.showToast(isTen ? '十连完成' : '抽卡完成');
  }

  private jumpToTaskTarget(target: string): void {
    switch (target) {
      case 'battle':
        this.startBattleFromCamp();
        break;
      case 'gacha':
        this.openGachaPanel();
        break;
      case 'bag':
        this.openBackpackPanel();
        break;
      case 'mercenary':
        this.scene.start(SCENE_KEYS.MERCENARY_CAMP, {
          mercenaryPlan: this.mercenarySystem.getDeployPlan(),
        });
        break;
      case 'weapon':
        this.openWeaponHub();
        break;
      case 'shrine':
        this.openTalentPanel();
        break;
      default:
        this.showToast('No route configured');
        break;
    }
  }

  private autoEquipBest(): number {
    let equippedCount = 0;

    for (const slot of this.equipmentSystem.getSlots()) {
      const candidates = this.equipmentSystem
        .getInventory()
        .filter(item => item.slotId === slot.id);

      if (candidates.length === 0) continue;

      const current = this.equipmentSystem.getEquipped(slot.id);
      const best = candidates.reduce((prev, next) => {
        return this.getEquipmentScore(next) > this.getEquipmentScore(prev) ? next : prev;
      });

      if (!current || this.getEquipmentScore(best) > this.getEquipmentScore(current)) {
        this.equipmentSystem.equip(best);
        equippedCount++;
      }
    }

    this.gemSystem.tryAutoSocketIntoEquipped(this.equipmentSystem, 99);
    return equippedCount;
  }

  private getEquipmentScore(item: EquipmentItem | null): number {
    if (!item) return -1;

    const subScore = item.subStats.reduce((sum, sub) => {
      return sum + (sub.isPercent ? sub.value * 100 : sub.value);
    }, 0);

    return item.mainStatValue + subScore + item.gemSockets.length * 8;
  }

  private upgradeTent(): void {
    const itemSystem = getGameState().itemSystem;
    const cost = this.mercenarySystem.getTentUpgradeCost();
    const success = this.mercenarySystem.tryUpgradeTent((amount) => itemSystem.consumeItem('gold', amount));
    if (success) {
      getGameState().taskSystem.recordProgress('upgradeTent', 1);
    }
    this.refreshDisplay();
    this.showToast(success ? `Tent upgraded to Lv.${this.mercenarySystem.getTentLevel()}` : (cost > 0 ? `Need ${cost} gold` : 'Tent already max level'));
  }

  private requestShrineUpgrade(): void {
    const next = this.shrineSystem.getNextLevelPreview();
    const totals = this.shrineSystem.getAccumulatedBonusPreview();
    const cost = this.shrineSystem.getUpgradeCost();
    const faith = this.shrineSystem.getFaith();
    const currentLevel = this.shrineSystem.getLevel();
    const canUpgrade = Boolean(next) && faith >= cost;
    const unlocksAwakening = Boolean(next?.unlockAwakening) && !this.shrineSystem.isAwakeningUnlocked();

    this.actionConfirmPanel.show({
      title: 'Upgrade Shrine',
      subtitle: '先确认成本、下一级增量和是否带解锁，再决定是否投入 Faith。',
      badgeText: next ? `Lv.${currentLevel} -> Lv.${next.level}` : 'MAX LEVEL',
      accent: 0x4b6584,
      confirmLabel: next ? `Spend ${cost} Faith` : 'Max Level',
      confirmColor: 0x4b6584,
      confirmEnabled: canUpgrade,
      confirmHint: next
        ? canUpgrade
          ? '确认后会立即扣除 Faith，并把全队常驻神像增益推进到下一层。'
          : `Faith 不足：当前 ${faith}/${cost}`
        : '神像已满级，当前无需继续投入。',
      sections: [
        {
          title: 'Current Status',
          body: `Shrine Lv.${currentLevel}\nFaith ${faith}${next ? `/${cost}` : ''}\n累计加成 ATK +${Math.round(totals.attackPct * 100)}% · HP +${Math.round(totals.hpPct * 100)}% · DEF +${Math.round(totals.defensePct * 100)}% · Rage +${Math.round(totals.rageGainPct * 100)}%`,
        },
        {
          title: 'Next Gain',
          accent: 0x7aa6d8,
          body: next
            ? `${next.note}\n本级增量 ATK +${Math.round(next.attackPct * 100)}% · HP +${Math.round(next.hpPct * 100)}% · DEF +${Math.round(next.defensePct * 100)}% · Rage +${Math.round(next.rageGainPct * 100)}%${unlocksAwakening ? '\n达到该等级后会解锁场外觉醒。' : ''}`
            : '已经到达神像上限，没有后续等级可预览。',
        },
        {
          title: 'Decision Note',
          accent: 0x6f809a,
          body: next
            ? unlocksAwakening
              ? '这是解锁节点，适合在准备做觉醒前优先推进。'
              : '神像收益是全队常驻增益，适合在资源够用时做稳定型投入。'
            : '后续可以把资源优先转向武器、宝石或佣兵。',
        },
      ],
      onConfirm: () => {
        const success = this.shrineSystem.tryUpgrade();
        this.refreshDisplay();
        this.setActiveCampOverlay('talent');
        this.showToast(success ? `Shrine upgraded to Lv.${this.shrineSystem.getLevel()}` : (cost > 0 ? `Faith 不足：当前 ${faith}/${cost}` : 'Shrine already max level'));
      },
      onClose: () => this.setActiveCampOverlay('talent'),
    });
  }

  private requestAwakenHero(): void {
    const gameState = getGameState();
    const activeBonds = gameState.bondSystem
      .getActiveBonds(this.selectedHeroId, this.mercenarySystem, (condition) => gameState.isConditionMet(condition))
      .filter((entry) => entry.active);
    const gate = this.awakeningSystem.canRollOutsideAwakening(
      this.selectedHeroId,
      this.shrineSystem.isAwakeningUnlocked(),
      activeBonds.length > 0,
    );
    const hero = HERO_DATA[this.selectedHeroId];

    this.actionConfirmPanel.show({
      title: 'Awaken Hero',
      subtitle: '在执行场外觉醒前，先确认解锁条件和当前羁绊状态。',
      badgeText: hero ? hero.name : this.selectedHeroId,
      accent: 0x6b4f9b,
      confirmLabel: gate.ok ? '执行觉醒' : '条件不足',
      confirmColor: 0x6b4f9b,
      confirmEnabled: gate.ok,
      confirmHint: gate.ok ? '确认后会立即为当前英雄抽取并写入一条场外觉醒方向。' : gate.reason,
      sections: [
        {
          title: 'Current Gate',
          body: `神像解锁 ${this.shrineSystem.isAwakeningUnlocked() ? '已满足' : '未满足'}\n激活羁绊 ${activeBonds.length}\n状态 ${gate.ok ? '可执行' : gate.reason}`,
        },
        {
          title: 'Current Hero',
          accent: 0x8b76d8,
          body: `${hero?.name || this.selectedHeroId} · ${hero?.job || 'unknown'}\n${this.awakeningSystem.getStatusText(this.selectedHeroId)}`,
        },
      ],
      onConfirm: () => {
        this.awakenHero();
        this.setActiveCampOverlay('talent');
      },
      onClose: () => this.setActiveCampOverlay('talent'),
    });
  }

  private awakenHero(): void {
    const gameState = getGameState();
    const activeBonds = gameState.bondSystem
      .getActiveBonds(this.selectedHeroId, this.mercenarySystem, (condition) => gameState.isConditionMet(condition))
      .filter(entry => entry.active);

    const gate = this.awakeningSystem.canRollOutsideAwakening(
      this.selectedHeroId,
      this.shrineSystem.isAwakeningUnlocked(),
      activeBonds.length > 0,
    );
    if (!gate.ok) {
      this.showToast(gate.reason);
      return;
    }

    const branch = this.awakeningSystem.rollOutsideAwakening(this.selectedHeroId, true, true);
    this.refreshDisplay();
    this.showToast(branch ? `Permanent Awakening: ${branch.name}` : 'Awakening unavailable');
  }

  private syncCampSelection(): void {
    const gameState = getGameState();
    gameState.setCampSelection({
      heroId: this.selectedHeroId,
      weaponId: this.selectedWeaponId,
      chapterId: this.selectedChapterId,
      difficultyId: this.selectedDifficultyId,
    });
  }

  private flushTaskNotices(): void {
    const notices = getGameState().taskSystem.consumeNotices();
    for (const notice of notices) {
      const rewardText = notice.rewardSummary.join(', ');
      this.showToast(`Task Complete: ${notice.taskName}${rewardText ? ` · ${rewardText}` : ''}`);
    }
  }

}
