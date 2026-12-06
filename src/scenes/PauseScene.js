/**
 * PauseScene.js —— 暂停弹窗场景
 * ============================================================
 * 【它负责什么】
 *   按 ESC 时弹出来的那层"暂停面板"：继续 / 重新开始 / 返回主菜单。
 *
 * 【为什么暂停要单独做成一个"场景"】
 *   两种做法：
 *     ① 在游戏场景里画个面板 —— 简单，但面板会和游戏元素混在一起管理，越写越乱
 *     ② 用一个独立场景叠在游戏场景上面 —— 推荐！
 *        好处：本场景有自己的输入、自己的层级，永远不会被游戏画面挡住；
 *              而且 this.scene.pause() 能真正"冻结"游戏场景（计时器、物理全停），
 *              不会出现"暂停了敌人还在动"的经典 bug。
 *
 * 【关键点】
 *   GameScene 里是先 launch(暂停场景) 再 pause(自己)，
 *   所以玩家看到的是"游戏画面定格 + 上面盖一块面板"。
 */

import { SCENE, GAME, COLOR, TEXT_COLOR, FONT, DEPTH } from '../config/constants.js';
import { GameState } from '../core/GameState.js';
import Modal from '../ui/Modal.js';

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE.PAUSE });
  }

  create() {
    // 这个场景默认是"透明背景"，下面的游戏画面能透出来，所以不用画背景
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');

    /* ---------- ① 弹窗 ---------- */
    this.modal = new Modal(this, {
      title: '游戏暂停',
      width: 500,
      height: 400
    });

    // 一小段说明文字
    this.modal.addText('按 ESC 也可以直接继续游戏', -58, {
      fontFamily: FONT.FAMILY,
      fontSize: '16px',
      color: TEXT_COLOR.SUB
    });

    // 当前分数，让玩家随时知道进度
    this.modal.addText(`当前分数　${GameState.get('score')}`, -6, {
      fontFamily: FONT.FAMILY,
      fontSize: '22px',
      color: TEXT_COLOR.ACCENT
    });

    /* ---------- ② 三个按钮 ---------- */
    this.modal.addButton('继续游戏', () => this.resumeGame());
    this.modal.addButton('重新开始', () => this.restartGame(), 'ghost');
    this.modal.addButton('返回主菜单', () => this.backToMenu(), 'ghost');

    this.modal.show();

    /* ---------- ③ 键盘快捷键 ---------- */
    this.input.keyboard.on('keydown-ESC', () => this.resumeGame());
    this.input.keyboard.on('keydown-P', () => this.resumeGame());
  }

  /* =========================================================
   * 三个按钮对应的操作
   * ======================================================= */

  /** 继续游戏：解除暂停状态 → 恢复游戏场景 → 关掉自己 */
  resumeGame() {
    GameState.setPaused(false);

    // resume：让被冻结的游戏场景重新运转
    this.scene.resume(SCENE.GAME);

    // stop：关闭当前这个暂停场景（不加这行，面板会一直留在屏幕上）
    this.scene.stop();
  }

  /**
   * 重新开始：
   * scene.start(SCENE.GAME) 会自动"关掉暂停中的游戏场景"并重新创建它，
   * 同时把当前这个暂停场景也关掉，所以一行就够了。
   */
  restartGame() {
    GameState.setPaused(false);
    this.scene.start(SCENE.GAME);
  }

  /** 返回主菜单：先确保游戏场景被关掉，避免它在后台继续跑 */
  backToMenu() {
    GameState.setPaused(false);
    this.scene.stop(SCENE.GAME);
    this.scene.start(SCENE.MENU);
  }
}
