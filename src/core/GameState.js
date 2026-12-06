/**
 * GameState.js —— 全局游戏状态（"本局数据看板"）
 * ============================================================
 * 【作用】
 *   存放"当前这一局"的所有数据：分数、血量、当前关卡、是否暂停、是否结束。
 *   任何模块都能 import 它来读写数据，不需要层层传参。
 *
 * 【和 EventBus 的分工】
 *   GameState = 存数据（是什么）
 *   EventBus  = 通知变化（发生了）
 *   本文件在数据变化时会自动广播事件，UI 就能立刻跟着更新。
 *
 * 【为什么不用 Phaser 的 registry】
 *   registry 是全局的、没有"变化通知"，数据一多就难维护。
 *   自己写一个小的状态对象，逻辑清晰，也方便以后扩展（比如存档）。
 */

import { EVENT, STORAGE_KEY } from '../config/constants.js';
import { BALANCE } from '../config/balance.js';
import { EventBus } from './EventBus.js';
import { loadJSON, saveJSON } from '../utils/storage.js';
import { clamp } from '../utils/math.js';

/* =========================================================
 * 内部状态对象：只在本文件内部读写。
 * 外部一律通过下面的 GameState 方法访问 ——
 * 这样"谁能改数据"是可控的，不会出现某个模块偷偷改了血量你还找不到。
 * ======================================================= */
const state = {
  score: 0,                            // 本局得分
  bestScore: 0,                        // 历史最高分（会存进浏览器）
  bestBeforeRun: 0,                    // "本局开始前"的最高分（用来判断本局是不是新纪录）
  hp: BALANCE.player.lives,            // 当前生命（跑酷里就是剩余条数）
  maxHp: BALANCE.player.lives,         // 最大生命
  levelIndex: 0,                       // 关卡/地图主题下标（无尽跑酷暂时用不到，留给以后做"换场景"）
  isPaused: false,                     // 是否暂停中
  isGameOver: false                    // 本局是否已结束（防止重复触发结算）
};

export const GameState = {
  /* ---------------- 读 ---------------- */

  /** 取单个字段，例如 GameState.get('score') */
  get(key) {
    return state[key];
  },

  /** 取一份完整数据的"副本"。返回副本，防止外部直接改到内部对象 */
  snapshot() {
    return { ...state };
  },

  /* ---------------- 写 ---------------- */

  /**
   * 设置分数（同时刷新最高分、广播事件）
   * @param {number} value 新分数，最小为 0
   */
  setScore(value) {
    const oldScore = state.score;
    state.score = Math.max(0, value);

    // 超过历史最高分就顺手更新（真正写进浏览器在 saveBestScore 里做）
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
    }

    EventBus.emit(EVENT.SCORE_CHANGED, {
      score: state.score,
      best: state.bestScore,
      delta: state.score - oldScore
    });

    return state.score;
  },

  /** 加分（最常用），delta 可以是负数，表示扣分 */
  addScore(delta) {
    return this.setScore(state.score + delta);
  },

  /**
   * 设置血量，自动夹在 0 ~ maxHp 之间，并广播
   * @param {number} value 目标血量
   */
  setHp(value) {
    state.hp = clamp(value, 0, state.maxHp);
    EventBus.emit(EVENT.HP_CHANGED, { hp: state.hp, maxHp: state.maxHp });
    return state.hp;
  },

  /** 扣血 / 回血，delta 可为正负数 */
  addHp(delta) {
    return this.setHp(state.hp + delta);
  },

  /** 设置当前关卡下标 */
  setLevel(index) {
    state.levelIndex = index;
  },

  /**
   * 设置暂停状态并广播（暂停/继续弹窗靠这个事件联动）
   * @param {boolean} paused
   */
  setPaused(paused) {
    state.isPaused = paused;
    EventBus.emit(paused ? EVENT.GAME_PAUSED : EVENT.GAME_RESUMED, {});
  },

  /**
   * 结束本局并广播（带分数和胜负，结算页要用）
   * @param {boolean} win true=通关胜利，false=失败
   */
  endGame(win) {
    // 已经结束过就不再重复触发，避免弹出两次结算页
    if (state.isGameOver) return;

    state.isGameOver = true;
    EventBus.emit(EVENT.GAME_OVER, { score: state.score, win: win });
  },

  /* ---------------- 新一局 / 持久化 ---------------- */

  /** 开始新一局：重置所有"本局数据"（最高分不清零） */
  resetRun() {
    // 关键：先把"开局前的最高分"记下来。
    // 因为 setScore 会实时更新 bestScore，如果不记，
    // 结算时就永远看不出"这局到底有没有破纪录"。
    state.bestBeforeRun = state.bestScore;

    state.score = 0;
    state.hp = state.maxHp;
    state.isPaused = false;
    state.isGameOver = false;
    state.levelIndex = 0;

    EventBus.emit(EVENT.SCORE_CHANGED, { score: 0, best: state.bestScore, delta: 0 });
    EventBus.emit(EVENT.HP_CHANGED, { hp: state.hp, maxHp: state.maxHp });
  },

  /** 从浏览器读取历史最高分（游戏启动时调用一次） */
  loadBestScore() {
    const saved = loadJSON(STORAGE_KEY.BEST_SCORE, 0);
    state.bestScore = Number(saved) || 0;
    return state.bestScore;
  },

  /** 把最高分写进浏览器（结算时调用） */
  saveBestScore() {
    saveJSON(STORAGE_KEY.BEST_SCORE, state.bestScore);
  }
};
