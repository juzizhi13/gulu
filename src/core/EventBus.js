/**
 * EventBus.js —— 全局事件总线（模块之间的"广播电台"）
 * ============================================================
 * 【一句话理解】
 *   它就是一个"广播站"：谁有消息就喊一声，谁关心就自己来听。
 *   喊的人不需要知道有谁在听，听的人也不需要知道是谁喊的。
 *
 * 【为什么需要它（举例）】
 *   玩家吃到星星 → 分数 +10。
 *   如果直接写死：
 *       this.hud.setScore(...)      // 玩家类要认识 HUD
 *       this.sound.play(...)        // 还要认识音频系统
 *   只要 UI 改个名字，玩家类就得跟着改，越写越乱。
 *
 *   用事件总线后：
 *       玩家类只喊一句：EventBus.emit(EVENT.SCORE_CHANGED, { score: 10 })
 *       HUD 自己在旁边听着，听到就更新文字。
 *   两者互不认识，各自独立修改，这就是"解耦"。
 *
 * 【用法】
 *   监听：EventBus.on(EVENT.SCORE_CHANGED, this.onScore, this)
 *   广播：EventBus.emit(EVENT.SCORE_CHANGED, { score: 10, delta: 10 })
 *   取消：EventBus.off(EVENT.SCORE_CHANGED, this.onScore, this)
 *
 * 【重要】一定要成对使用 on / off！
 *   如果只 on 不 off，场景重新开始时会重复监听，
 *   分数就会"一次加两倍"，这是新手最常见的 bug 之一。
 */

// Phaser 自带一个事件发射器（EventEmitter），我们直接复用它，
// 保证整个游戏只有这一个实例（单例）。
export const EventBus = new Phaser.Events.EventEmitter();

/**
 * 清空某个上下文下注册的所有监听。
 * 场景关闭时调用一次，能一次性回收该场景的全部监听，防止内存泄漏。
 * @param {Object} context 通常是场景实例 (this)
 */
export function clearBusListeners(context) {
  EventBus.removeAllListeners();
  // 说明：Phaser 的 removeAllListeners() 会清空全部监听。
  // 因为本游戏是单场景玩法结构，清空是安全的；
  // 如果以后出现"两个场景同时存活且都要收事件"，就改成分事件逐个 off。
  void context;
}
