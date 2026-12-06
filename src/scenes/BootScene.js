/**
 * BootScene.js —— 启动场景（游戏运行的第一个场景）
 * ============================================================
 * 【它负责什么】
 *   读存档、决定下一步去哪，然后立刻跳转。
 *
 * 【调试小技巧（很实用）】
 *   浏览器地址后面加 ?dev=game 可以跳过菜单，直接进游戏。
 *   比如：http://127.0.0.1:8080/index.html?dev=game
 *   调玩法时每次都点一遍"开始游戏"很烦，这个参数能省一半时间。
 */

import { SCENE } from '../config/constants.js';
import { GameState } from '../core/GameState.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE.BOOT });
  }

  create() {
    // ① 从浏览器读回历史最高分（关掉网页也还在）
    GameState.loadBestScore();

    // ② 判断是不是调试模式
    // URLSearchParams 是浏览器自带的工具，专门用来读地址栏参数
    const params = new URLSearchParams(window.location.search);
    const isDevGame = params.get('dev') === 'game';

    // ③ 跳到加载场景，并告诉它"加载完去哪个场景"
    this.scene.start(SCENE.PRELOAD, {
      next: isDevGame ? SCENE.GAME : SCENE.MENU
    });
  }
}
