/**
 * gameConfig.js —— Phaser 游戏的"总配置单"
 * ============================================================
 * 【作用】
 *   创建游戏时，Phaser 需要一个配置对象，告诉它：
 *   画布多大、用什么渲染、要不要物理引擎、有哪些场景……
 *   这个文件就是生成这份配置的地方，是整个游戏启动的"说明书"。
 *
 * 【注意】
 *   这里用到了全局的 Phaser 对象（由 index.html 先加载引擎，再加载本文件）。
 *   所以不要把这个文件单独拿去运行，必须通过 index.html 启动。
 */

import { GAME, COLOR } from './constants.js';

/**
 * 生成 Phaser 配置对象
 * @param {Array} sceneList 场景类数组，顺序 = 启动顺序（第一个最先运行）
 * @returns {Object} Phaser.Game 所需的配置对象
 */
export function createGameConfig(sceneList) {
  return {
    /* ---------- 渲染方式 ---------- */
    // AUTO：浏览器支持 WebGL 就用 WebGL（更快），否则退回 Canvas（兼容性更好）
    type: Phaser.AUTO,

    /* ---------- 画布挂载位置 ---------- */
    parent: GAME.PARENT_ID,   // 对应 index.html 里的 <div id="game-root">

    /* ---------- 逻辑分辨率 ---------- */
    // 注意：这是"逻辑"尺寸，不是真实像素尺寸。
    // 无论屏幕多大，游戏内部坐标永远是 960x600，方便写代码（写死坐标也不会错位）。
    width: GAME.WIDTH,
    height: GAME.HEIGHT,

    /* ---------- 背景色 ---------- */
    backgroundColor: COLOR.BG_DARK,

    /* ---------- 缩放策略（适配各种屏幕） ---------- */
    scale: {
      // FIT：等比缩放，完整显示游戏画面，多出来的地方留黑边（不会被裁掉）
      mode: Phaser.Scale.FIT,
      // 自动水平垂直居中
      autoCenter: Phaser.Scale.CENTER_BOTH
    },

    /* ---------- 物理引擎 ---------- */
    // arcade：Phaser 自带的最简单物理系统，只处理矩形/圆形碰撞，速度快、够用
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 0 },   // 俯视角游戏不需要重力；做跳跃类游戏时改成 800 之类
        debug: false         // 改成 true 会在画面上画出碰撞框，调试时很好用
      }
    },

    /* ---------- 场景列表 ---------- */
    // 数组第一个会被自动启动
    scene: sceneList,

    /* ---------- 其他 ---------- */
    // 关闭右键菜单，避免玩游戏时右键弹出浏览器菜单
    disableContextMenu: true
  };
}
