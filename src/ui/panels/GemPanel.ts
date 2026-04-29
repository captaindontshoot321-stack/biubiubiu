import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';
import type { GemInstance, GemSystem } from '../../systems/gem/GemSystem';
import { fitImageInBox, getLoadedItemIconTextureKey } from '../../utils/ab-resources';

type GemFilter = 'all' | 'unsocketed' | 'socketed' | 'exotic';

const PAGE_SIZE = 8;

export interface GemActionResult {
  title: string;
  message: string;
  gems?: GemInstance[];
}

export interface GemPanelOptions {
  gemSystem: GemSystem;
  getGems: () => GemInstance[];
  getSocketedCount: () => number;
  getActiveSetText: () => string;
  onForge: () => GemActionResult;
  onAutoSocket: () => GemActionResult;
  onSynthesize: (gemUids: [number, number, number]) => GemActionResult;
  onClose?: () => void;
}

export class GemPanel {
  private readonly scene: Scene;
  private root: GameObjects.Container;
  private options: GemPanelOptions | null = null;
  private filter: GemFilter = 'all';
  private page = 0;
  private resultOverlay: GameObjects.Container | null = null;
  private selectedGemUids: number[] = [];

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(540).setVisible(false);
  }

  show(options: GemPanelOptions): void {
    this.options = options;
    this.filter = 'all';
    this.page = 0;
    this.selectedGemUids = [];
    this.render();
    this.root.setVisible(true);
  }

  hide(): void {
    this.resultOverlay?.destroy(true);
    this.resultOverlay = null;
    this.selectedGemUids = [];
    this.root.setVisible(false);
    this.root.removeAll(true);
  }

  destroy(): void {
    this.hide();
    this.root.destroy();
  }

  private render(): void {
    if (!this.options) return;

    this.root.removeAll(true);
    this.resultOverlay = null;

    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const panelWidth = width - scaleUi(52);
    const panelHeight = height - scaleUi(86);
    const centerX = width / 2;
    const centerY = height / 2;

    const bg = this.scene.add.rectangle(centerX, centerY, width, height, 0x000000, 0.82).setInteractive();
    this.root.add(bg);

    const panel = this.scene.add.rectangle(centerX, centerY, panelWidth, panelHeight, 0x151f31, 0.985)
      .setStrokeStyle(scaleUi(2), 0x8665d6, 0.92);
    this.root.add(panel);

    this.root.add(this.scene.add.text(centerX, scaleUi(74), 'Gem Vault', {
      fontSize: fs(26), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const close = this.scene.add.text(width - scaleUi(92), scaleUi(74), '[ Close ]', {
      fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#7f2f2f', padding: { x: scaleUi(12), y: scaleUi(6) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.hide();
      this.options?.onClose?.();
    });
    this.root.add(close);

    this.root.add(this.scene.add.text(scaleUi(64), scaleUi(112), `${this.options.getSocketedCount()} socketed · ${this.options.getGems().length} total · ${this.options.getActiveSetText()}`, {
      fontSize: bodyFs(13), color: '#c8d6ea', fontFamily: 'Arial',
    }));

    this.createActionButton(scaleUi(120), scaleUi(154), 'Forge Gem', '#6b57d8', () => {
      this.selectedGemUids = [];
      const result = this.options?.onForge();
      this.render();
      if (result) this.showResult(result);
    });
    this.createActionButton(scaleUi(272), scaleUi(154), 'Auto Socket', '#3f8a5e', () => {
      this.selectedGemUids = [];
      const result = this.options?.onAutoSocket();
      this.render();
      if (result) this.showResult(result);
    });
    const synthReady = this.selectedGemUids.length === 3;
    this.createActionButton(scaleUi(438), scaleUi(154), 'Synthesize', synthReady ? '#b66a2c' : '#4f4b46', () => {
      if (!this.options || this.selectedGemUids.length !== 3) return;
      const result = this.options.onSynthesize(this.selectedGemUids as [number, number, number]);
      this.selectedGemUids = [];
      this.render();
      this.showResult(result);
    });

    const synthStatus = this.getSynthesisStatusText();
    this.root.add(this.scene.add.text(scaleUi(64), scaleUi(184), synthStatus, {
      fontSize: fs(12), color: '#e4cfab', fontFamily: 'Arial',
    }));

    const filters: Array<{ id: GemFilter; label: string }> = [
      { id: 'all', label: 'All' },
      { id: 'unsocketed', label: 'Unsocketed' },
      { id: 'socketed', label: 'Socketed' },
      { id: 'exotic', label: 'Exotic' },
    ];
    filters.forEach((entry, index) => {
      const active = this.filter === entry.id;
      const btn = this.scene.add.text(scaleUi(112) + index * scaleUi(124), scaleUi(206), entry.label, {
        fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: active ? '#6553b2' : '#33465f', padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        this.filter = entry.id;
        this.page = 0;
        this.render();
      });
      this.root.add(btn);
    });

    const filtered = this.getFilteredGems();
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    this.page = Math.max(0, Math.min(this.page, pageCount - 1));
    const visible = filtered.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);

    let emptyText = 'No gems under this filter';
    if (visible.length === 0) {
      this.root.add(this.scene.add.text(centerX, centerY + 20, emptyText, {
        fontSize: fs(16), color: '#93a6bf', fontFamily: 'Arial',
      }).setOrigin(0.5));
    }

    visible.forEach((gem, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      this.renderGemCard(gem, scaleUi(72) + column * scaleUi(332), scaleUi(248) + row * scaleUi(94));
    });

    if (pageCount > 1) {
      this.createActionButton(centerX - scaleUi(88), height - scaleUi(72), 'Prev', this.page > 0 ? '#32445d' : '#1f2a38', () => {
        if (this.page <= 0) return;
        this.page--;
        this.render();
      });
      this.root.add(this.scene.add.text(centerX, height - scaleUi(72), `${this.page + 1} / ${pageCount}`, {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      this.createActionButton(centerX + scaleUi(88), height - scaleUi(72), 'Next', this.page < pageCount - 1 ? '#32445d' : '#1f2a38', () => {
        if (this.page >= pageCount - 1) return;
        this.page++;
        this.render();
      });
    }
  }

  private getFilteredGems(): GemInstance[] {
    if (!this.options) return [];
    const gems = this.options.getGems();
    switch (this.filter) {
      case 'unsocketed': return gems.filter((gem) => !gem.socketed);
      case 'socketed': return gems.filter((gem) => gem.socketed);
      case 'exotic': return gems.filter((gem) => gem.isExotic);
      default: return gems;
    }
  }

  private renderGemCard(gem: GemInstance, x: number, y: number): void {
    if (!this.options) return;
    const gemSystem = this.options.gemSystem;
    const fs = uiFontPx;
    const selected = this.selectedGemUids.includes(gem.uid);
    const selectable = this.isSelectableForSynthesis(gem);
    const accent = selected ? 0xf0c36c : gem.isExotic ? 0xd96c93 : 0x7356d1;

    const card = this.scene.add.rectangle(x + scaleUi(150), y + scaleUi(34), scaleUi(288), scaleUi(76), 0x1d2940, 0.98)
      .setStrokeStyle(scaleUi(2), accent, 0.84);
    if (selectable) {
      card.setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => this.toggleGemSelection(gem));
    }
    this.root.add(card);

    const iconResourceId = gemSystem.getGemIconResourceId(gem.varietyId);
    const iconKey = iconResourceId ? getLoadedItemIconTextureKey(this.scene, iconResourceId) : null;
    if (iconKey) {
      const icon = this.scene.add.image(x + scaleUi(28), y + scaleUi(34), iconKey).setOrigin(0.5);
      fitImageInBox(icon, scaleUi(30), scaleUi(30));
      this.root.add(icon);
    } else {
      this.root.add(this.scene.add.text(x + scaleUi(28), y + scaleUi(34), '◈', {
        fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
    }

    this.root.add(this.scene.add.text(x + scaleUi(52), y + scaleUi(14), gemSystem.getGemDisplayName(gem), {
      fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    this.root.add(this.scene.add.text(x + scaleUi(52), y + scaleUi(36), gemSystem.getGemStatDesc(gem), {
      fontSize: fs(11), color: '#c7d3e2', fontFamily: 'Arial',
    }));
    this.root.add(this.scene.add.text(x + scaleUi(52), y + scaleUi(55), gem.socketed ? 'Socketed' : 'In Bag', {
      fontSize: fs(11), color: gem.socketed ? '#81d8a8' : '#aebbd0', fontFamily: 'Arial', fontStyle: 'bold',
    }));

    if (selected) {
      this.root.add(this.scene.add.text(x + scaleUi(250), y + scaleUi(12), `SELECTED ${this.selectedGemUids.indexOf(gem.uid) + 1}`, {
        fontSize: fs(10), color: '#fff4d6', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#8a6124', padding: { x: scaleUi(6), y: scaleUi(3) },
      }).setOrigin(1, 0));
    } else if (selectable) {
      this.root.add(this.scene.add.text(x + scaleUi(250), y + scaleUi(12), 'Tap To Select', {
        fontSize: fs(10), color: '#d6e5f7', fontFamily: 'Arial',
      }).setOrigin(1, 0));
    }
  }

  private isSelectableForSynthesis(gem: GemInstance): boolean {
    if (gem.socketed) return false;
    if (this.selectedGemUids.includes(gem.uid)) return true;
    if (this.selectedGemUids.length >= 3) return false;
    if (this.selectedGemUids.length === 0) return true;

    const selectedBase = this.getSelectedSynthesisBase();
    if (!selectedBase) return true;
    return gem.varietyId === selectedBase.varietyId && gem.qualityId === selectedBase.qualityId;
  }

  private toggleGemSelection(gem: GemInstance): void {
    const existingIndex = this.selectedGemUids.indexOf(gem.uid);
    if (existingIndex >= 0) {
      this.selectedGemUids.splice(existingIndex, 1);
      this.render();
      return;
    }

    if (!this.isSelectableForSynthesis(gem)) return;
    this.selectedGemUids.push(gem.uid);
    this.render();
  }

  private getSelectedSynthesisBase(): GemInstance | null {
    if (!this.options || this.selectedGemUids.length === 0) return null;
    return this.options.getGems().find((gem) => gem.uid === this.selectedGemUids[0]) || null;
  }

  private getSynthesisStatusText(): string {
    if (!this.options) return '';
    if (this.selectedGemUids.length === 0) {
      return 'Select 3 unsocketed gems with the same type and quality to synthesize.';
    }

    const selected = this.options.getGems().filter((gem) => this.selectedGemUids.includes(gem.uid));
    if (selected.length === 0) {
      return 'Select 3 unsocketed gems with the same type and quality to synthesize.';
    }

    const label = this.options.gemSystem.getGemDisplayName(selected[0]);
    return `${label} selected ${selected.length}/3 for synthesis.`;
  }

  private createActionButton(x: number, y: number, label: string, backgroundColor: string, onClick: () => void): void {
    const fs = uiFontPx;
    const btn = this.scene.add.text(x, y, label, {
      fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor, padding: { x: scaleUi(14), y: scaleUi(8) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => onClick());
    this.root.add(btn);
  }

  private showResult(result: GemActionResult): void {
    if (!this.options) return;
    this.resultOverlay?.destroy(true);
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.resultOverlay = this.scene.add.container(0, 0).setDepth(560);
    const overlay = this.resultOverlay;
    overlay.add(this.scene.add.rectangle(centerX, centerY, width, height, 0x000000, 0.35).setInteractive());
    overlay.add(this.scene.add.rectangle(centerX, centerY, scaleUi(420), scaleUi(220), 0x1a2438, 0.98).setStrokeStyle(scaleUi(2), 0x8a73de, 0.92));
    overlay.add(this.scene.add.text(centerX, centerY - 76, result.title, {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));
    overlay.add(this.scene.add.text(centerX, centerY - 40, result.message, {
      fontSize: bodyFs(13), color: '#d0daea', fontFamily: 'Arial', align: 'center', wordWrap: { width: scaleUi(360) },
    }).setOrigin(0.5));

    (result.gems || []).slice(0, 3).forEach((gem, index) => {
      const resourceId = this.options?.gemSystem.getGemIconResourceId(gem.varietyId);
      const iconKey = resourceId ? getLoadedItemIconTextureKey(this.scene, resourceId) : null;
      const x = centerX - scaleUi(84) + index * scaleUi(84);
      if (iconKey) {
        const icon = this.scene.add.image(x, centerY + 30, iconKey).setOrigin(0.5);
        fitImageInBox(icon, scaleUi(28), scaleUi(28));
        overlay.add(icon);
      } else {
        overlay.add(this.scene.add.text(x, centerY + 30, '◈', {
          fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5));
      }
      overlay.add(this.scene.add.text(x, centerY + 56, this.options?.gemSystem.getGemDisplayName(gem) || '', {
        fontSize: fs(10), color: '#ffffff', fontFamily: 'Arial', align: 'center', wordWrap: { width: scaleUi(72) },
      }).setOrigin(0.5, 0));
    });

    const close = this.scene.add.text(centerX, centerY + 88, 'OK', {
      fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#5d4ab4', padding: { x: scaleUi(16), y: scaleUi(8) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.resultOverlay?.destroy(true);
      this.resultOverlay = null;
    });
    overlay.add(close);
    this.root.add(overlay);
  }
}