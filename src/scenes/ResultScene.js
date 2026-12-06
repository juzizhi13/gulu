/**
 * ResultScene.js —— 结算场景
 * ============================================================
 * 【它负责什么】
 *   一局结束后显示成绩：本局得分、历史最高、是否通关，并给出两个选择
 *   （再玩一次 / 返回主菜单）。
 *
 * 【数据怎么传进来】
 *   GameScene 里写的是：this.scene.start(SCENE.RESULT, { win: true })
 *   第二个参数就是"随场景携带的数据"，在 init(data) 里能收到。
 *   这是 Phaser 场景之间传数据的标准方式。
 *
 * 【新纪录提示】
 *   如果本局分数 >= 历史最高分，会显示"新纪录！"，这是最廉价也最有效的正反馈。
 */

import { SCENE, GAME, COLOR, TEXT_COLOR, FONT, DEPTH } from '../config/constants.js';
import { GameState } from '../core/GameState.js';
import Modal from '../ui/Modal.js';

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE.RESULT });
  }

  /**
   * init 在 create 之前执行，用来接收上一场景传来的数据
   * @param {Object} data { win: boolean }
   */
  init(data) {
    // 传了就用，没传就当作失败处理（防止直接打开结算页时报错）
    this.resultData = data || { win: false };
  }

  create() {
    // 结算页是独立画面，需要自己的背景（否则会看到上一场景残留或黑屏）
    this.cameras.main.setBackgroundColor(COLOR.BG_DEEP);
    this.drawBackground();

    const win = this.resultData.win === true;
    const score = GameState.get('score');
    // 用"开局前的最高分"来对比，才能真正判断本局有没有破纪录
    const bestBefore = GameState.get('bestBeforeRun');
    const best = Math.max(bestBefore, score);

    /* ---------- ① 弹窗 ---------- */
    const modal = new Modal(this, {
      title: win ? '你追到她了！' : '她跑远了…',
      width: 540,
      height: 470
    });

    /* ---------- ② 本局得分（大字，最显眼） ---------- */
    modal.addText(`${score}`, -66, {
      fontFamily: FONT.FAMILY,
      fontSize: '64px',
      color: win ? TEXT_COLOR.ACCENT : TEXT_COLOR.MAIN,
      fontStyle: 'bold'
    });

    // 得分上方的小标签
    modal.addText('本局得分', -112, {
      fontFamily: FONT.FAMILY,
      fontSize: '16px',
      color: TEXT_COLOR.SUB
    });

    /* ---------- ③ 历史最高 / 新纪录 ---------- */
    // 本局分数超过"开局前的最高分"，才算破纪录
    const isNewRecord = score > bestBefore && score > 0;

    modal.addText(
      isNewRecord ? `新纪录！历史最高 ${best}` : `历史最高　${best}`,
      -8,
      {
        fontFamily: FONT.FAMILY,
        fontSize: '18px',
        color: isNewRecord ? TEXT_COLOR.PRIMARY : TEXT_COLOR.SUB
      }
    );

    /* ---------- ④ 一句鼓励语 ---------- */
    const tip = win
      ? '整整一分钟，你都没有让她跑掉 ✨'
      : '再坚持一会儿，她就在前面';

    modal.addText(tip, 44, {
      fontFamily: FONT.FAMILY,
      fontSize: '17px',
      color: TEXT_COLOR.SUB
    });

    /* ---------- ⑤ 两个按钮 ---------- */
    modal.addButton('再玩一次', () => this.replay(), 'primary');
    modal.addButton('返回主菜单', () => this.backToMenu(), 'ghost');

    modal.show();

    /* ---------- ⑥ 键盘快捷键 ---------- */
    this.input.keyboard.on('keydown-ENTER', () => this.replay());
    this.input.keyboard.on('keydown-ESC', () => this.backToMenu());

    /* ---------- ⑦ 胜利时撒点星星 ---------- */
    if (win) {
      this.spawnConfetti();
    }
  }

  /* =========================================================
   * 操作
   * ======================================================= */

  /** 再玩一次：直接重新进入游戏场景（create 里会重置所有数据） */
  replay() {
    this.scene.start(SCENE.GAME);
  }

  /** 回主菜单 */
  backToMenu() {
    this.scene.start(SCENE.MENU);
  }

  /* =========================================================
   * 视觉
   * ======================================================= */

  /** 背景：深色 + 网格（和游戏场景风格保持一致） */
  drawBackground() {
    const g = this.add.graphics().setDepth(DEPTH.BACKGROUND);

    g.fillStyle(COLOR.BG_DEEP, 1);
    g.fillRect(0, 0, GAME.WIDTH, GAME.HEIGHT);

    g.lineStyle(1, 0x131a26, 1);
    for (let x = 0; x <= GAME.WIDTH; x += 60) {
      g.lineBetween(x, 0, x, GAME.HEIGHT);
    }
    for (let y = 0; y <= GAME.HEIGHT; y += 60) {
      g.lineBetween(0, y, GAME.WIDTH, y);
    }
  }

  /**
   * 胜利彩带：从画面上方飘落一些小方块
   * 纯装饰，用几行 tween 就能实现，成本极低但气氛很好
   */
  spawnConfetti() {
    for (let i = 0; i < 26; i++) {
      const x = Phaser.Math.Between(0, GAME.WIDTH);
      const color = Phaser.Utils.Array.GetRandom([
        COLOR.ACCENT,
        COLOR.PRIMARY,
        COLOR.DANGER,
        0x90be6d
      ]);

      const piece = this.add
        .rectangle(x, -20, 8, 14, color, 0.9)
        .setDepth(DEPTH.FX)
        .setAngle(Phaser.Math.Between(0, 360));

      // 一边下落一边旋转，落到屏幕外就销毁
      this.tweens.add({
        targets: piece,
        y: GAME.HEIGHT + 40,
        angle: piece.angle + Phaser.Math.Between(180, 720),
        x: x + Phaser.Math.Between(-80, 80),
        duration: Phaser.Math.Between(2200, 4200),
        delay: Phaser.Math.Between(0, 800),
        ease: 'Sine.easeIn',
        onComplete: () => piece.destroy()
      });
    }
  }
}
