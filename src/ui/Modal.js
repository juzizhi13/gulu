/**
 * Modal.js —— 弹窗基类（暂停弹窗、结算弹窗共用）
 * ============================================================
 * 【作用】
 *   暂停、结算、设置……这些弹窗长得都差不多：
 *     半透明黑色遮罩 + 居中的圆角面板 + 标题 + 一行按钮。
 *   与其每个弹窗都重写一遍布局，不如写一个"母版"，
 *   每个弹窗只需说"我的标题是什么、有哪些按钮"，省事又统一。
 *
 * 【用法】
 *   const modal = new Modal(this, { title: '游戏暂停' });
 *   modal.addButton('继续游戏', () => { ... });
 *   modal.addButton('返回主菜单', () => { ... }, 'ghost');
 *   modal.show();   // 播放淡入动画
 */

import { GAME, COLOR, TEXT_COLOR, FONT, DEPTH } from '../config/constants.js';
import Button from './Button.js';

export default class Modal extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {Object} [options]
   * @param {string} [options.title='']        标题文字
   * @param {number} [options.width=520]       面板宽
   * @param {number} [options.height=400]      面板高
   */
  constructor(scene, options = {}) {
    // 容器放在屏幕正中央，之后里面的元素都用"相对中心的坐标"
    super(scene, GAME.WIDTH / 2, GAME.HEIGHT / 2);

    const { title = '', width = 520, height = 400 } = options;

    this.panelWidth = width;
    this.panelHeight = height;
    this.buttonCount = 0;   // 记录已经加了几个按钮，用来算纵向位置

    /* ---------- ① 全屏遮罩：挡住背后的游戏画面 ---------- */
    // 它有两个作用：视觉上压暗背景 + 拦住点击（防止玩家点到下面暂停的游戏画面）
    this.backdrop = scene.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05070b, 0.75)
      .setOrigin(0, 0)
      .setInteractive()       // 有交互区域 → 点击不会穿透
      .setDepth(DEPTH.OVERLAY);

    /* ---------- ② 面板背景 ---------- */
    this.panelBg = scene.add.graphics();
    this.panelBg.fillStyle(COLOR.PANEL, 0.98);
    this.panelBg.fillRoundedRect(-width / 2, -height / 2, width, height, 20);

    // 面板描边，让面板和背景分得开
    this.panelBg.lineStyle(2, COLOR.PANEL_BORDER, 1);
    this.panelBg.strokeRoundedRect(-width / 2, -height / 2, width, height, 20);

    /* ---------- ③ 标题 ---------- */
    this.titleText = scene.add
      .text(0, -height / 2 + 48, title, {
        fontFamily: FONT.FAMILY,
        fontSize: '28px',
        color: TEXT_COLOR.MAIN,
        fontStyle: 'bold'
      })
      .setOrigin(0.5);

    // 标题下面一条装饰线
    this.divider = scene.add.graphics();
    this.divider.lineStyle(2, COLOR.PANEL_BORDER, 0.9);
    this.divider.lineBetween(-width / 2 + 60, -height / 2 + 78, width / 2 - 60, -height / 2 + 78);

    /* ---------- ④ 组装 ---------- */
    this.add([this.panelBg, this.titleText, this.divider]);

    // 容器整体放在遮罩之上（数字更大 = 更靠前）
    this.setDepth(DEPTH.OVERLAY + 1);

    // 让弹窗有"自己的尺寸"（方便以后做拖拽等功能，这里先记录）
    this.setSize(width, height);

    scene.add.existing(this);
  }

  /**
   * 在面板底部依次添加按钮（自动纵向排列）
   * @param {string} label      按钮文字
   * @param {Function} onClick  点击回调
   * @param {string} [variant]  'primary' | 'ghost'
   * @returns {Button} 生成好的按钮实例（方便以后想改文字/禁用）
   */
  addButton(label, onClick, variant = 'primary') {
    // 每加一个按钮就往下挪一段距离
    const startY = this.panelHeight / 2 - 60;
    const gap = 72;
    const y = startY - this.buttonCount * gap;

    const button = new Button(this.scene, 0, y, label, {
      width: this.panelWidth - 140,
      height: 54,
      fontSize: 20,
      variant: variant,
      onClick: onClick
    });

    this.add(button);
    this.buttonCount += 1;
    return button;
  }

  /**
   * 在面板中间区域加一段说明文字（例如"本局得分：120"）
   * @param {string} content 文字内容
   * @param {number} offsetY 相对面板中心的纵向偏移，负数在上
   * @param {Object} [style] 额外的文字样式（字号、颜色）
   * @returns {Phaser.GameObjects.Text}
   */
  addText(content, offsetY = 0, style = {}) {
    const text = this.scene.add
      .text(0, offsetY, content, {
        fontFamily: FONT.FAMILY,
        fontSize: '20px',
        color: TEXT_COLOR.MAIN,
        align: 'center',
        lineSpacing: 8,
        ...style
      })
      .setOrigin(0.5);

    this.add(text);
    return text;
  }

  /** 淡入 + 略微放大的出现动画 */
  show() {
    this.setAlpha(0);
    this.setScale(0.92);

    this.scene.tweens.add({
      targets: this,
      alpha: 1,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut'
    });

    // 遮罩单独淡入，避免"啪"一下变黑
    this.backdrop.setAlpha(0);
    this.scene.tweens.add({
      targets: this.backdrop,
      alpha: 1,
      duration: 200
    });
  }

  /** 关闭：淡出后销毁（容器和遮罩都要销毁，否则会残留在画面上） */
  close(onComplete) {
    this.scene.tweens.add({
      targets: [this, this.backdrop],
      alpha: 0,
      duration: 140,
      onComplete: () => {
        if (onComplete) onComplete();
        this.backdrop.destroy();
        this.destroy();
      }
    });
  }
}
