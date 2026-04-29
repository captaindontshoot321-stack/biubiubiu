import { Scene, GameObjects } from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import type { AwakeningBranchRow } from '../../data/tables/awakening-branch-data';

export type AwakeningPickCallback = (branchId: string) => void;

export class AwakeningPickPanel {
  private scene: Scene;
  private root: GameObjects.Container | null = null;
  private onPick: AwakeningPickCallback;

  constructor(scene: Scene, onPick: AwakeningPickCallback) {
    this.scene = scene;
    this.onPick = onPick;
  }

  show(branches: AwakeningBranchRow[], heroName: string, divine: boolean = false): void {
    this.hide();

    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const cardWidth = scaleUi(220);
    const cardHeight = scaleUi(260);
    const cardGap = scaleUi(22);

    this.root = this.scene.add.container(0, 0).setDepth(12000).setScrollFactor(0);
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.root.add(this.scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.82).setOrigin(0).setScrollFactor(0));
    this.root.add(this.scene.add.text(cx, cy - scaleY(230), divine ? `${heroName} 神性觉醒` : `${heroName} 觉醒`, {
      fontSize: fs(28), color: '#ffe27a', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0));

    this.root.add(this.scene.add.text(cx, cy - scaleY(195), divine ? '已完成场外觉醒，自动转入神性强化' : '请选择一个觉醒分支', {
      fontSize: bodyFs(15), color: '#d8e2ff', fontFamily: 'Arial',
    }).setOrigin(0.5).setScrollFactor(0));

    const totalWidth = branches.length * cardWidth + Math.max(0, branches.length - 1) * cardGap;
    const startX = cx - totalWidth / 2 + cardWidth / 2;

    branches.forEach((branch, index) => {
      const x = startX + index * (cardWidth + cardGap);
      const y = cy;
      const color = divine ? 0x8a5cff : 0x3f5c7a;

      const bg = this.scene.add.rectangle(x, y, cardWidth, cardHeight, 0x172033, 0.96)
        .setStrokeStyle(3, color, 0.95)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0);
      bg.on('pointerdown', () => {
        this.onPick(branch.id);
        this.hide();
      });
      this.root!.add(bg);

      this.root!.add(this.scene.add.text(x, y - scaleY(90), branch.name, {
        fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold', align: 'center',
        wordWrap: { width: cardWidth - scaleX(40) },
      }).setOrigin(0.5).setScrollFactor(0));

      this.root!.add(this.scene.add.text(x, y - scaleY(34), [
        `ATK +${Math.round(branch.attackPct * 100)}%`,
        `HP +${Math.round(branch.hpPct * 100)}%`,
        `DEF +${Math.round(branch.defensePct * 100)}%`,
        `SPD +${branch.moveSpeedFlat}`,
      ].join('\n'), {
        fontSize: bodyFs(13), color: '#9fe0ff', fontFamily: 'Arial', align: 'center', lineSpacing: scaleY(4),
      }).setOrigin(0.5).setScrollFactor(0));

      this.root!.add(this.scene.add.text(x, y + scaleY(58), branch.description, {
        fontSize: bodyFs(12), color: '#d7dcef', fontFamily: 'Arial', align: 'center',
        wordWrap: { width: cardWidth - scaleX(40) }, lineSpacing: scaleY(4),
      }).setOrigin(0.5).setScrollFactor(0));

      this.root!.add(this.scene.add.text(x, y + scaleY(106), '选择', {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#3e7a4a', padding: { x: scaleX(16), y: scaleY(6) },
      }).setOrigin(0.5).setScrollFactor(0));
    });
  }

  hide(): void {
    this.root?.destroy(true);
    this.root = null;
  }
}
