/**
 * MenuScene.js —— 主菜单场景
 * ============================================================
 * 【它负责什么】
 *   玩家打开游戏看到的第一个有内容的页面：
 *   舞台背景、标题、开始按钮、操作提示、最高分、音效开关。
 *
 * 【设计要点】
 *   1. 直接用游戏里的舞台背景 + 两个角色站在台上，让菜单和游戏"是一个世界"
 *   2. 按钮够大够明显（新手最容易卡在"不知道点哪"）
 *   3. 支持键盘 Enter / 空格开始，不用非得用鼠标
 */

import { SCENE, GAME, COLOR, TEXT_COLOR, FONT, DEPTH } from '../config/constants.js';
import { BALANCE } from '../config/balance.js';
import { GameState } from '../core/GameState.js';
import AudioSystem from '../systems/AudioSystem.js';
import Button from '../ui/Button.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE.MENU });
  }

  create() {
    /* ---------- ① 背景：舞台 + 角色 ---------- */
    this.drawStage();

    /* ---------- ② 音频系统 ---------- */
    this.audio = new AudioSystem(this).init();

    /* ---------- ③ 标题 ---------- */
    this.titleText = this.add
      .text(GAME.WIDTH / 2, 150, GAME.TITLE, {
        fontFamily: FONT.FAMILY,
        fontSize: '64px',
        color: TEXT_COLOR.MAIN,
        fontStyle: 'bold',
        stroke: '#1a0508',
        strokeThickness: 10,
        shadow: {
          offsetX: 0,
          offsetY: 8,
          color: '#000000',
          blur: 20,
          fill: true
        }
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.UI);

    // 标题轻轻上下浮动，让首页"活"起来
    this.tweens.add({
      targets: this.titleText,
      y: 140,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    /* ---------- ④ 副标题 ---------- */
    this.add
      .text(GAME.WIDTH / 2, 206, `坚持 ${BALANCE.world.runDurationSec} 秒，别让她跑掉`, {
        fontFamily: FONT.FAMILY,
        fontSize: '18px',
        color: '#f0d9d9'
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.UI);

    /* ---------- ⑤ 开始按钮 ---------- */
    this.startButton = new Button(this, GAME.WIDTH / 2, 300, '开始追逐', {
      width: 300,
      height: 64,
      fontSize: 26,
      onClick: () => this.startGame()
    });
    this.startButton.setDepth(DEPTH.UI);

    /* ---------- ⑥ 操作提示 ---------- */
    this.add
      .text(GAME.WIDTH / 2, 368, '空格 / ↑ / W 跳跃　·　ESC 暂停', {
        fontFamily: FONT.FAMILY,
        fontSize: '16px',
        color: '#d9c3c3'
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.UI);

    /* ---------- ⑦ 历史最高分（右上角） ---------- */
    this.add
      .text(GAME.WIDTH - 28, 26, `最高分  ${GameState.get('bestScore')}`, {
        fontFamily: FONT.FAMILY,
        fontSize: '17px',
        color: TEXT_COLOR.ACCENT
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.UI);

    /* ---------- ⑧ 音效开关（左上角） ---------- */
    this.muteButton = new Button(this, 100, 46, this.audio.muted ? '音效：关' : '音效：开', {
      width: 150,
      height: 44,
      fontSize: 16,
      variant: 'ghost',
      onClick: () => this.toggleMute()
    });
    this.muteButton.setDepth(DEPTH.UI);

    /* ---------- ⑨ 版本号（右下角） ---------- */
    this.add
      .text(GAME.WIDTH - 28, GAME.HEIGHT - 22, GAME.VERSION, {
        fontFamily: FONT.FAMILY,
        fontSize: '13px',
        color: '#8f7a7a'
      })
      .setOrigin(1, 1)
      .setDepth(DEPTH.UI);

    /* ---------- ⑩ 键盘快捷键 ---------- */
    this.input.keyboard.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard.on('keydown-SPACE', () => this.startGame());

    /* ---------- ⑪ 淡入 ---------- */
    this.cameras.main.fadeIn(280, 0, 0, 0);
  }

  /* =========================================================
   * 交互
   * ======================================================= */

  /** 开始游戏 */
  startGame() {
    // 防止连点两次：一旦开始进入就不再响应
    if (this.isStarting) return;
    this.isStarting = true;

    if (this.startButton) this.startButton.setEnabled(false);

    this.audio.playSfx('click');

    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENE.GAME);
    });
  }

  /** 切换音效开关 */
  toggleMute() {
    const muted = this.audio.toggleMute();
    this.muteButton.label.setText(muted ? '音效：关' : '音效：开');
  }

  /* =========================================================
   * 画面
   * ======================================================= */

  /** 舞台背景 + 压暗 + 两个角色站在台上 */
  drawStage() {
    // 舞台背景图
    this.add
      .image(0, 0, 'bg-stage')
      .setOrigin(0, 0)
      .setDisplaySize(GAME.WIDTH, GAME.HEIGHT)
      .setDepth(DEPTH.BACKGROUND);

    // 整体压暗一层，让文字看得清（不然红幕布会抢视觉）
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x150407, 0.45)
      .setOrigin(0, 0)
      .setDepth(DEPTH.BACKGROUND + 1);

    // 主角站在左前方
    this.add
      .image(190, BALANCE.world.groundY, 'player')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.WORLD);

    // 目标角色站在右前方（她是你追的人）
    this.goalSprite = this.add
      .image(772, BALANCE.world.groundY, 'goal')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.WORLD);

    // 她也在轻轻浮动，和游戏里保持一致
    this.tweens.add({
      targets: this.goalSprite,
      y: BALANCE.world.groundY - 6,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // 两个角色脚下的影子
    this.add
      .ellipse(190, BALANCE.world.groundY + 6, 78, 14, 0x000000, 0.35)
      .setDepth(DEPTH.WORLD - 1);

    this.add
      .ellipse(772, BALANCE.world.groundY + 6, 56, 12, 0x000000, 0.3)
      .setDepth(DEPTH.WORLD - 1);

    // 顶部渐暗带
    const band = this.add.graphics().setDepth(DEPTH.BACKGROUND + 2);
    band.fillStyle(0x000000, 0.35);
    band.fillRect(0, 0, GAME.WIDTH, 100);
    band.fillStyle(COLOR.PRIMARY, 0.03);
    band.fillRect(0, 0, GAME.WIDTH, 240);
  }
}
