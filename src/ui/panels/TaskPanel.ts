import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiBodyFontPx, uiFontPx } from '../../core/config';

export interface TaskRewardView {
  icon: string;
  label: string;
}

export interface MainTaskView {
  name: string;
  description: string;
  progressText: string;
  jumpLabel: string;
  rewards: TaskRewardView[];
}

export interface AchievementTaskView {
  id: string;
  name: string;
  description: string;
  progressText: string;
  completed: boolean;
  rewards: TaskRewardView[];
}

export interface TaskCategoryView {
  id: string;
  label: string;
}

export interface TaskPanelOptions {
  activeCategory: string;
  mainTask: MainTaskView | null;
  categories: TaskCategoryView[];
  achievements: AchievementTaskView[];
  onSelectCategory: (category: string) => void;
  onJumpMainTask: () => void;
  onClose?: () => void;
}

export class TaskPanel {
  private scene: Scene;
  private root: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(530).setVisible(false);
  }

  show(options: TaskPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.root.removeAll(true);
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8).setInteractive();
    this.root.add(bg);

    const panel = this.scene.add.rectangle(width / 2, height / 2, width - scaleUi(56), height - scaleUi(96), 0x151f31, 0.98)
      .setStrokeStyle(scaleUi(2), 0x77a0c8, 0.9);
    this.root.add(panel);

    this.root.add(this.scene.add.text(width / 2, scaleUi(96), 'Task & Achievement', {
      fontSize: fs(26), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const close = this.scene.add.text(width - scaleUi(96), scaleUi(96), '[ Close ]', {
      fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#7f2f2f', padding: { x: scaleUi(12), y: scaleUi(6) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(close);

    this.root.add(this.scene.add.text(scaleUi(78), scaleUi(152), 'Main Task', {
      fontSize: fs(18), color: '#ffd98d', fontFamily: 'Arial', fontStyle: 'bold',
    }));

    const mainBg = this.scene.add.rectangle(width / 2, scaleUi(232), width - scaleUi(110), scaleUi(124), 0x1c2940, 0.96)
      .setStrokeStyle(scaleUi(2), 0x56779f, 0.8);
    this.root.add(mainBg);

    if (options.mainTask) {
      this.root.add(this.scene.add.text(scaleUi(84), scaleUi(188), options.mainTask.name, {
        fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }));
      this.root.add(this.scene.add.text(scaleUi(84), scaleUi(216), options.mainTask.description, {
        fontSize: bodyFs(13), color: '#d5e2f0', fontFamily: 'Arial', wordWrap: { width: width - scaleUi(260) },
      }));
      this.root.add(this.scene.add.text(scaleUi(84), scaleUi(264), options.mainTask.progressText, {
        fontSize: bodyFs(13), color: '#89d3ff', fontFamily: 'Arial',
      }));
      this.root.add(this.scene.add.text(scaleUi(84), scaleUi(288), options.mainTask.rewards.map((reward) => `${reward.icon} ${reward.label}`).join('  '), {
        fontSize: bodyFs(12), color: '#b8d5a4', fontFamily: 'Arial', wordWrap: { width: width - scaleUi(260) },
      }));

      const jumpBtn = this.scene.add.text(width - scaleUi(110), scaleUi(232), options.mainTask.jumpLabel, {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial',
        backgroundColor: '#2f698d', padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      jumpBtn.on('pointerdown', () => options.onJumpMainTask());
      this.root.add(jumpBtn);
    } else {
      this.root.add(this.scene.add.text(width / 2, 232, 'Main task chain completed', {
        fontSize: bodyFs(16), color: '#9cb2cb', fontFamily: 'Arial',
      }).setOrigin(0.5));
    }

    this.root.add(this.scene.add.text(scaleUi(78), scaleUi(338), 'Achievement', {
      fontSize: fs(18), color: '#8fd3ff', fontFamily: 'Arial', fontStyle: 'bold',
    }));

    options.categories.forEach((category, index) => {
      const x = scaleUi(128) + index * scaleUi(128);
      const active = category.id === options.activeCategory;
      const btn = this.scene.add.text(x, scaleUi(372), category.label, {
        fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: active ? '#45688d' : '#32445d', padding: { x: scaleUi(12), y: scaleUi(8) },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => options.onSelectCategory(category.id));
      this.root.add(btn);
    });

    let y = scaleUi(432);
    for (const task of options.achievements.slice(0, 5)) {
      const card = this.scene.add.rectangle(width / 2, y, width - scaleUi(110), scaleUi(84), task.completed ? 0x27412f : 0x182538, 0.96)
        .setStrokeStyle(scaleUi(2), task.completed ? 0x7ad69f : 0x58779d, 0.78);
      this.root.add(card);

      this.root.add(this.scene.add.text(scaleUi(84), y - scaleUi(18), `${task.completed ? '✓' : '•'} ${task.name}`, {
        fontSize: fs(16), color: task.completed ? '#aef0c4' : '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }));
      this.root.add(this.scene.add.text(scaleUi(84), y + scaleUi(6), task.description, {
        fontSize: bodyFs(12), color: '#d6e2ef', fontFamily: 'Arial', wordWrap: { width: width - scaleUi(280) },
      }));
      this.root.add(this.scene.add.text(width - scaleUi(120), y - scaleUi(14), task.progressText, {
        fontSize: fs(13), color: task.completed ? '#aef0c4' : '#8fd3ff', fontFamily: 'Arial', align: 'right',
      }).setOrigin(1, 0));
      this.root.add(this.scene.add.text(width - scaleUi(120), y + scaleUi(10), task.rewards.map((reward) => `${reward.icon}${reward.label}`).join('  '), {
        fontSize: fs(11), color: '#b8d5a4', fontFamily: 'Arial', align: 'right',
      }).setOrigin(1, 0));

      y += scaleUi(94);
    }

    if (options.achievements.length === 0) {
      this.root.add(this.scene.add.text(width / 2, scaleUi(500), 'No achievements in this category yet', {
        fontSize: bodyFs(14), color: '#9cb2cb', fontFamily: 'Arial',
      }).setOrigin(0.5));
    }
  }

  hide(): void {
    this.root.setVisible(false);
    this.root.removeAll(true);
  }

  destroy(): void {
    this.hide();
    this.root.destroy();
  }
}