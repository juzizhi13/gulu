/**
 * main.js —— 项目总入口（"把所有人召集起来开会"的地方）
 * ============================================================
 * 【它负责什么】
 *   1. 把六个场景按顺序登记到 Phaser
 *   2. 生成游戏配置
 *   3. 启动游戏引擎
 *
 * 【为什么场景顺序重要】
 *   Phaser 会"自动启动"列表里的第一个场景。
 *   所以 BootScene 必须排第一 —— 它负责读存档、做初始化。
 *   其余场景只是"登记在册"，等被 start() 调用才运行。
 *
 * 【它为什么用 import】
 *   这是 ES Module（模块）语法：每个文件是一个"独立包裹"，
 *   用 export 决定"对外提供什么"，用 import 决定"要用别人什么"。
 *   好处：不会命名打架、依赖关系一眼看得清、还能按需只加载用到的代码。
 */

import { createGameConfig } from './config/gameConfig.js';

// 六个场景，按"需要被启动的顺序"排列
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import PauseScene from './scenes/PauseScene.js';
import ResultScene from './scenes/ResultScene.js';

// 把所有场景登记成数组（第一个 BootScene 会被自动启动）
const SCENES = [
  BootScene,
  PreloadScene,
  MenuScene,
  GameScene,
  PauseScene,
  ResultScene
];

/**
 * 启动游戏
 * 说明：new Phaser.Game(config) 之后，Phaser 会自动接管页面上的 canvas，
 *       从第一个场景开始，一路通过 scene.start() 往下走。
 */
function bootGame() {
  const config = createGameConfig(SCENES);

  // 把游戏实例挂到 window 上，方便你在浏览器控制台里调试，例如：
  //   window.game.scene.getScenes(true)   // 看现在有哪些场景在跑
  window.game = new Phaser.Game(config);

  console.log(
    '%c[游戏已启动]',
    'color:#4cc9f0;font-weight:bold',
    '按 F12 打开控制台可以看到这条日志。'
  );
}

/* =========================================================
 * 等页面准备就绪再启动
 * 因为 main.js 是动态插入的脚本，页面通常已经加载完（complete），
 * 但为了保险，这里把两种情况都处理了。
 * ======================================================= */
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  bootGame();
} else {
  window.addEventListener('DOMContentLoaded', bootGame, { once: true });
}
