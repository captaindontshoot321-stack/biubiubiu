import { Scene, GameObjects } from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SCENE_KEYS, scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../core/config';
import { getGameState } from '../core/game-state';
import { AwakeningSystem } from '../systems/awakening/AwakeningSystem';
import { ItemSystem } from '../systems/item/ItemSystem';
import { MercenarySystem } from '../systems/mercenary/MercenarySystem';
import { HERO_DATA } from '../data/tables/hero-data';
import { fitImageInBox, getLoadedCharFrameTextureKey } from '../utils/ab-resources';

export interface MercenaryCampSceneData {
  mercenaryPlan?: Array<string | null>;
}

export class MercenaryCampScene extends Scene {
  private mercenarySystem!: MercenarySystem;
  private awakeningSystem!: AwakeningSystem;
  private itemSystem!: ItemSystem;
  private slotLabels: GameObjects.Text[] = [];
  private upgradeButtons: GameObjects.Text[] = [];
  private awakeningButtons: GameObjects.Text[] = [];
  private slotActorLayers: GameObjects.Container[] = [];
  private slotActorTweens: Array<Phaser.Tweens.Tween | null> = [];
  private ambientTweens: Phaser.Tweens.Tween[] = [];
  private summaryText!: GameObjects.Text;
  private flameTimer: Phaser.Time.TimerEvent | null = null;
  private mercenaryPreviewTimers: Phaser.Time.TimerEvent[] = [];
  private readonly slotPositions = [
    { x: scaleX(255), y: scaleY(690), pose: 'sit_left' },
    { x: scaleX(375), y: scaleY(732), pose: 'stand' },
    { x: scaleX(495), y: scaleY(690), pose: 'sit_right' },
  ] as const;

  constructor() {
    super({ key: SCENE_KEYS.MERCENARY_CAMP });
  }

  init(data: MercenaryCampSceneData): void {
    const gameState = getGameState();
    this.mercenarySystem = gameState.mercenarySystem;
    this.awakeningSystem = gameState.awakeningSystem;
    this.itemSystem = gameState.itemSystem;

    if (this.mercenarySystem.getOwnedMercenaries().length === 0) {
      this.mercenarySystem.initDefaultMercenaries();
      this.mercenarySystem.autoDeployAll(this.getCurrentHeroJob());
    }

    this.mercenarySystem.sanitizeDeployPlan(this.getCurrentHeroJob());

    if (data.mercenaryPlan && data.mercenaryPlan.length > 0) {
      this.mercenarySystem.setDeployPlan(data.mercenaryPlan);
      this.mercenarySystem.sanitizeDeployPlan(this.getCurrentHeroJob());
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0b1020);

    this.drawCampBackground();
    this.drawMercenaryArea();
    this.createUi();
    this.refreshSlots();

    this.events.once('shutdown', () => {
      this.destroySceneAnimations();
    });
  }

  private drawCampBackground(): void {
    const g = this.add.graphics();

    // 夜空渐层块
    g.fillStyle(0x0b1020, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 远山
    g.fillStyle(0x132036, 1);
    g.fillTriangle(0, scaleY(500), scaleX(140), scaleY(320), scaleX(300), scaleY(500));
    g.fillTriangle(scaleX(210), scaleY(500), scaleX(380), scaleY(280), scaleX(560), scaleY(500));
    g.fillTriangle(scaleX(470), scaleY(500), scaleX(620), scaleY(330), GAME_WIDTH, scaleY(500));

    // 近景地面
    g.fillStyle(0x1c2b1f, 1);
    g.fillEllipse(GAME_WIDTH / 2, scaleY(790), scaleX(980), scaleY(620));
    g.fillStyle(0x223524, 1);
    g.fillEllipse(GAME_WIDTH / 2, scaleY(860), scaleX(760), scaleY(300));

    // 帐篷主体
    g.fillStyle(0x6b4a33, 1);
    g.fillTriangle(scaleX(225), scaleY(530), scaleX(375), scaleY(315), scaleX(525), scaleY(530));
    g.fillStyle(0x7d563b, 1);
    g.fillTriangle(scaleX(375), scaleY(315), scaleX(525), scaleY(530), scaleX(452), scaleY(530));
    g.fillStyle(0x533826, 1);
    g.fillTriangle(scaleX(375), scaleY(315), scaleX(225), scaleY(530), scaleX(298), scaleY(530));
    g.fillStyle(0x2f2118, 1);
    g.fillRect(scaleX(333), scaleY(448), scaleX(84), scaleY(82));
    g.fillStyle(0xffcc66, 0.18);
    g.fillRect(scaleX(348), scaleY(455), scaleX(54), scaleY(68));

    // 篝火
    g.fillStyle(0x553322, 1);
    g.fillRect(scaleX(350), scaleY(646), scaleX(50), scaleY(8));
    g.fillRect(scaleX(351), scaleY(656), scaleX(48), scaleY(8));
    g.fillStyle(0x3b281d, 1);
    g.fillEllipse(scaleX(375), scaleY(668), scaleX(116), scaleY(34));

    // 篝火光晕
    const glow = this.add.graphics();
    glow.fillStyle(0xffaa22, 0.15);
    glow.fillCircle(scaleX(375), scaleY(630), scaleUi(110));
    this.ambientTweens.push(this.tweens.add({
      targets: glow,
      alpha: 0.35,
      duration: 800,
      yoyo: true,
      repeat: -1,
    }));

    // 火焰主体 flicker
    const flame = this.add.graphics().setDepth(2);
    const drawFlame = (scale: number) => {
      flame.clear();
      flame.fillStyle(0xff7a1a, 0.95);
      flame.fillTriangle(scaleX(356), scaleY(646), scaleX(375), scaleY(592 - 8 * scale), scaleX(394), scaleY(646));
      flame.fillStyle(0xffd24a, 0.9);
      flame.fillTriangle(scaleX(363), scaleY(645), scaleX(375), scaleY(606 - 6 * scale), scaleX(387), scaleY(645));
    };
    drawFlame(1);
    this.flameTimer = this.time.addEvent({
      delay: 120,
      loop: true,
      callback: () => drawFlame(0.8 + Math.random() * 0.6),
    });
  }

  private drawMercenaryArea(): void {
    this.slotPositions.forEach((pos, index) => {
      const marker = this.add.circle(pos.x, pos.y + scaleY(42), scaleUi(34), 0x000000, 0.18);
      marker.setDepth(1);

      const ring = this.add.circle(pos.x, pos.y + scaleY(30), scaleUi(38), 0x44aa88, 0.08);
      ring.setStrokeStyle(2, 0x88ccaa, 0.18).setDepth(1);

      const actorLayer = this.add.container(0, 0).setDepth(2);
      this.slotActorLayers.push(actorLayer);

      const label = this.add.text(pos.x, pos.y + scaleY(88), '', {
        fontSize: `${scaleUi(14)}px`,
        color: '#ffffff',
        fontFamily: 'Arial',
        backgroundColor: '#223344cc',
        padding: { x: scaleX(10), y: scaleY(6) },
        align: 'center',
      }).setOrigin(0.5).setDepth(3).setInteractive({ useHandCursor: true });

      label.on('pointerdown', () => this.cycleSlot(index));
      this.slotLabels.push(label);

      const upgradeBtn = this.add.text(pos.x, pos.y + scaleY(148), '升星', {
        fontSize: `${scaleUi(12)}px`, color: '#ffffff', fontFamily: 'Arial',
        backgroundColor: '#6b4f9b', padding: { x: scaleX(10), y: scaleY(5) },
      }).setOrigin(0.5).setDepth(3).setInteractive({ useHandCursor: true });
      upgradeBtn.on('pointerdown', () => this.upgradeSlot(index));
      this.upgradeButtons.push(upgradeBtn);

      const awakeningBtn = this.add.text(pos.x, pos.y + scaleY(178), '觉醒', {
        fontSize: `${scaleUi(12)}px`, color: '#ffffff', fontFamily: 'Arial',
        backgroundColor: '#4f6b9b', padding: { x: scaleX(10), y: scaleY(5) },
      }).setOrigin(0.5).setDepth(3).setInteractive({ useHandCursor: true });
      awakeningBtn.on('pointerdown', () => this.awakenSlot(index));
      this.awakeningButtons.push(awakeningBtn);

      this.ambientTweens.push(this.tweens.add({
        targets: ring,
        alpha: 0.2,
        scaleX: 1.06,
        scaleY: 1.06,
        duration: 1200 + index * 120,
        yoyo: true,
        repeat: -1,
      }));
    });
  }

  private createUi(): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.add.text(GAME_WIDTH / 2, scaleY(56), 'Mercenary Camp', {
      fontSize: fs(30), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, scaleY(96), `帐篷前的3个驻扎位，当前英雄：${this.getCurrentHeroName()} (${this.getCurrentHeroJob()})`, {
      fontSize: bodyFs(14), color: '#9bb0c8', fontFamily: 'Arial',
    }).setOrigin(0.5);

    this.summaryText = this.add.text(GAME_WIDTH / 2, scaleY(136), '', {
      fontSize: bodyFs(13), color: '#eaf4ff', fontFamily: 'Arial', align: 'center',
      backgroundColor: '#102236cc', padding: { x: scaleX(14), y: scaleY(8) }, lineSpacing: scaleY(4),
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, scaleY(860), '点击驻扎位切换佣兵；满足重复卡与金币要求后可直接升星', {
      fontSize: bodyFs(12), color: '#90a0b0', fontFamily: 'Arial',
    }).setOrigin(0.5);

    const backBtn = this.add.text(scaleX(100), scaleY(60), '[ Back ]', {
      fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#334455', padding: { x: scaleX(16), y: scaleY(10) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      this.scene.start(SCENE_KEYS.CAMP, {
        mercenaryPlan: this.mercenarySystem.getDeployPlan(),
      });
    });

    const autoBtn = this.add.text(GAME_WIDTH / 2 - scaleX(110), scaleY(905), '[ Auto Deploy ]', {
      fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#2d6a4f', padding: { x: scaleX(14), y: scaleY(8) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    autoBtn.on('pointerdown', () => {
      this.mercenarySystem.autoDeployAll(this.getCurrentHeroJob());
      this.refreshSlots();
      this.showToast('已按当前拥有佣兵自动驻扎');
    });

    const clearBtn = this.add.text(GAME_WIDTH / 2 + scaleX(110), scaleY(905), '[ Clear Slots ]', {
      fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#6b3f3f', padding: { x: scaleX(14), y: scaleY(8) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    clearBtn.on('pointerdown', () => {
      this.mercenarySystem.setDeployPlan([null, null, null]);
      this.refreshSlots();
      this.showToast('已清空驻扎槽位');
    });
  }

  private cycleSlot(index: number): void {
    const owned = this.mercenarySystem.getOwnedMercenariesForJob(this.getCurrentHeroJob()).map(m => m.mercId);
    const options: Array<string | null> = [null, ...owned];
    const current = this.mercenarySystem.getDeploySlots()[index].mercId;
    const currentIdx = options.findIndex(v => v === current);

    for (let step = 1; step <= options.length; step++) {
      const next = options[(currentIdx + step) % options.length];
      if (this.mercenarySystem.setDeploySlot(index, next, this.getCurrentHeroJob())) {
        this.refreshSlots();
        break;
      }
    }
  }

  private refreshSlots(): void {
    this.clearPreviewTimers();
    this.clearSlotTweens();

    const deployedCount = this.mercenarySystem.getDeploySlots().filter(slot => !!slot.mercId).length;
    const ownedCount = this.mercenarySystem.getOwnedMercenaries().length;
    const tentRatioPct = Math.round(this.mercenarySystem.getTentRatio() * 100);
    this.summaryText.setText(
      `Owned ${ownedCount}   Deployed ${deployedCount}/3   Gold ${this.itemSystem.getCount('gold')}\nTent Lv.${this.mercenarySystem.getTentLevel()} · 驻扎转化 ${tentRatioPct}% · ${this.awakeningSystem.getSharedCooldownText()}`,
    );

    this.mercenarySystem.getDeploySlots().forEach((slot, index) => {
      const pos = this.slotPositions[index];
      const mercId = slot.mercId;
      const merc = mercId ? this.mercenarySystem.getConfig(mercId) : undefined;
      const label = this.slotLabels[index];
      const upgradeBtn = this.upgradeButtons[index];
      const awakeningBtn = this.awakeningButtons[index];
      const actorLayer = this.slotActorLayers[index];

      actorLayer.removeAll(true);

      if (!merc) {
        label.setText(`驻扎位 ${index + 1}\n空槽位\n点击切换`);
        label.setStyle({ backgroundColor: '#223344' });
        upgradeBtn?.setText('未上阵');
        upgradeBtn?.setStyle({ backgroundColor: '#555555' });
        upgradeBtn?.setAlpha(0.4);
        awakeningBtn?.setText('未觉醒');
        awakeningBtn?.setStyle({ backgroundColor: '#555555' });
        awakeningBtn?.setAlpha(0.4);
        return;
      }

      const color = `#${merc.color}`;
      const actorColor = parseInt(merc.color, 16);
      const textureKey = getLoadedCharFrameTextureKey(this, merc.charResourceId);

      if (textureKey) {
        const shadow = this.add.ellipse(pos.x, pos.y + scaleY(36), scaleUi(62), scaleUi(16), 0x000000, 0.22);
        const actor = this.add.image(pos.x, pos.y + scaleY(10), textureKey).setOrigin(0.5, 0.7);
        fitImageInBox(actor, pos.pose === 'stand' ? scaleUi(74) : scaleUi(68), pos.pose === 'stand' ? scaleUi(90) : scaleUi(62));
        if (pos.pose !== 'stand') {
          actor.setAngle(pos.pose === 'sit_left' ? -8 : 8);
          actor.setY(pos.y - scaleY(4));
        }
        actorLayer.add([shadow, actor]);
        this.slotActorTweens[index] = this.tweens.add({ targets: actor, y: '+=2', duration: 1000, yoyo: true, repeat: -1 });
        this.startPreviewAnimation(actor, merc.charResourceId);
      } else if (pos.pose === 'stand') {
        const shadow = this.add.ellipse(pos.x, pos.y + scaleY(46), scaleUi(56), scaleUi(16), 0x000000, 0.25);
        const body = this.add.rectangle(pos.x, pos.y, scaleUi(52), scaleUi(88), actorColor);
        const head = this.add.circle(pos.x, pos.y - scaleY(56), scaleUi(18), actorColor);
        actorLayer.add([shadow, body, head]);
        this.slotActorTweens[index] = this.tweens.add({ targets: [body, head], y: '+=3', duration: 900, yoyo: true, repeat: -1 });
      } else {
        const shadow = this.add.ellipse(pos.x, pos.y + scaleY(36), scaleUi(62), scaleUi(16), 0x000000, 0.22);
        const body = this.add.ellipse(pos.x, pos.y + scaleY(8), scaleUi(68), scaleUi(42), actorColor);
        const headOffset = pos.pose === 'sit_left' ? -scaleX(14) : scaleX(14);
        const head = this.add.circle(pos.x + headOffset, pos.y - scaleY(18), scaleUi(17), actorColor);
        const back = this.add.rectangle(pos.x, pos.y - scaleY(6), scaleUi(58), scaleUi(18), actorColor, 0.65);
        actorLayer.add([shadow, back, body, head]);
        this.slotActorTweens[index] = this.tweens.add({ targets: [body, head], y: '+=2', duration: 1100, yoyo: true, repeat: -1 });
      }

      const state = this.mercenarySystem.getMercenaryState(merc.id);
      const dup = state?.duplicateCount || 0;
      const needDup = this.mercenarySystem.getRequiredDuplicates(merc.id);
      const needGold = this.mercenarySystem.getStarUpgradeCost(merc.id);
      const star = state?.star || merc.initStar;
      const note = this.mercenarySystem.getStarNote(merc.id);
      const awakening = this.mercenarySystem.getAwakeningBranch(merc.id);
      const canUpgrade = star < 10 && dup >= needDup && this.itemSystem.canAfford('gold', needGold);
      const canAwaken = this.awakeningSystem.isSharedCooldownReady()
        && getGameState().shrineSystem.isAwakeningUnlocked()
        && this.mercenarySystem.isAwakeningEligible(merc.id);

      label.setText(
        `驻扎位 ${index + 1}\n${merc.name} ☆${star}\n${this.getAbnormalLabel(merc.grantAbnormal)} ${Math.round(merc.grantRate * 100)}%\n${note || '基础协战已激活'}\n觉醒 ${awakening?.name || '未觉醒'}`,
      );
      label.setStyle({ backgroundColor: color });
      upgradeBtn?.setText(star >= 10 ? '满星' : `升星 ${dup}/${needDup} · ${needGold}G`);
      upgradeBtn?.setStyle({ backgroundColor: canUpgrade ? '#3e8e41' : '#6b4f9b' });
      upgradeBtn?.setAlpha(star >= 10 ? 0.75 : 1);
      awakeningBtn?.setText(awakening ? `已觉醒 ${awakening.name}` : (star >= 10 ? '觉醒' : '觉醒需☆10'));
      awakeningBtn?.setStyle({ backgroundColor: awakening ? '#8a6d1d' : (canAwaken ? '#2d7d7d' : '#4a4a4a') });
      awakeningBtn?.setAlpha(awakening || star >= 10 ? 1 : 0.55);
    });
  }

  private upgradeSlot(index: number): void {
    const mercId = this.mercenarySystem.getDeploySlots()[index]?.mercId;
    if (!mercId) {
      this.showToast('该槽位暂无佣兵');
      return;
    }

    const success = this.mercenarySystem.tryUpgradeStar(
      mercId,
      (amount) => this.itemSystem.consumeItem('gold', amount),
    );

    const state = this.mercenarySystem.getMercenaryState(mercId);
    const needGold = this.mercenarySystem.getStarUpgradeCost(mercId);
    const needDup = this.mercenarySystem.getRequiredDuplicates(mercId);

    this.refreshSlots();
    this.showToast(success
      ? `${this.mercenarySystem.getConfig(mercId)?.name || mercId} 升至 ☆${state?.star || 0}`
      : (needGold > 0 ? `需要重复卡 ${state?.duplicateCount || 0}/${needDup} 与金币 ${needGold}` : '已满星'));
  }

  private awakenSlot(index: number): void {
    const mercId = this.mercenarySystem.getDeploySlots()[index]?.mercId;
    if (!mercId) {
      this.showToast('该槽位暂无佣兵');
      return;
    }

    if (!getGameState().shrineSystem.isAwakeningUnlocked()) {
      this.showToast('Need Shrine Lv.10');
      return;
    }

    if (!this.mercenarySystem.isAwakeningEligible(mercId)) {
      this.showToast('Need ☆10 mercenary');
      return;
    }

    if (!this.awakeningSystem.isSharedCooldownReady()) {
      this.showToast(this.awakeningSystem.getSharedCooldownText());
      return;
    }

    const branch = this.mercenarySystem.tryAwakenMercenary(mercId);
    if (!branch) {
      this.showToast('Awakening unavailable');
      return;
    }

    this.awakeningSystem.consumeSharedCooldown();
    this.refreshSlots();
    this.showToast(`${this.mercenarySystem.getConfig(mercId)?.name || mercId} 觉醒：${branch.name} · ${branch.description}`);
  }

  private getCurrentHeroJob(): string {
    const heroId = getGameState().campSelection.heroId;
    return HERO_DATA[heroId]?.job || 'all';
  }

  private getCurrentHeroName(): string {
    const heroId = getGameState().campSelection.heroId;
    return HERO_DATA[heroId]?.name || heroId;
  }

  private getAbnormalLabel(type: string): string {
    switch (type) {
      case 'float': return '浮空';
      case 'knockback': return '击退';
      case 'knockdown': return '倒地';
      default: return type;
    }
  }

  private showToast(message: string): void {
    const text = this.add.text(GAME_WIDTH / 2, scaleY(930), message, {
      fontSize: `${scaleUi(16)}px`, color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#00000088', padding: { x: scaleX(12), y: scaleY(6) },
    }).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: text,
      y: scaleY(890),
      alpha: 0,
      duration: 1200,
      onComplete: () => text.destroy(),
    });
  }

  private startPreviewAnimation(actor: GameObjects.Image, resourceId: string): void {
    const textureKey = getLoadedCharFrameTextureKey(this, resourceId);
    if (!textureKey) {
      return;
    }

    actor.setTexture(textureKey);
  }

  private clearPreviewTimers(): void {
    this.mercenaryPreviewTimers.forEach(timer => timer.destroy());
    this.mercenaryPreviewTimers = [];
  }

  private clearSlotTweens(): void {
    this.slotActorTweens.forEach((tween, index) => {
      tween?.remove();
      this.slotActorTweens[index] = null;
    });
  }

  private destroySceneAnimations(): void {
    this.clearPreviewTimers();
    this.clearSlotTweens();
    this.ambientTweens.forEach(tween => tween.remove());
    this.ambientTweens = [];
    this.flameTimer?.destroy();
    this.flameTimer = null;
  }
}
