/**
 * AudioSystem.js —— 音频系统（背景音乐 + 音效统一管理）
 * ============================================================
 * 【当前状态】
 *   框架已就绪：开关、静音、播放接口都写好了，
 *   但项目里还没有音频文件，所以目前调用 playSfx 不会有声音（也不会报错）。
 *   等你在需求调研里确定音效风格、我们把音频放进 assets/audio 后，
 *   只要在 PreloadScene 里 load.audio(...)，这里的所有调用立刻生效，一行都不用改。
 *
 * 【重要：浏览器的自动播放限制】
 *   现代浏览器禁止网页"未经用户操作就自动播放声音"，
 *   所以音乐必须在玩家点第一次按钮之后才能开始（我们就在主菜单开始按钮里调用 playBgm）。
 *   这不是 bug，是浏览器规则。
 *
 * 【用法】
 *   const audio = new AudioSystem(scene);        // 场景创建时
 *   audio.init();                                // 读取静音设置
 *   audio.playSfx('pickup');                     // 播一个音效
 *   audio.playBgm('main');                       // 播背景音乐
 *   audio.toggleMute();                          // 开关静音
 */

import { STORAGE_KEY } from '../config/constants.js';
import { loadJSON, saveJSON } from '../utils/storage.js';

export default class AudioSystem {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.muted = false;      // 是否静音
    this.currentBgm = null;  // 当前正在播放的背景音乐对象
    this.bgmKey = null;      // 当前背景音乐的名字（避免重复播同一首）
  }

  /**
   * 初始化：读取上次保存的静音设置
   * 为什么要把设置存起来？玩家关掉音乐后下次进来应该还是关的，这是体验细节。
   */
  init() {
    const settings = loadJSON(STORAGE_KEY.SETTINGS, {});
    this.muted = Boolean(settings.muted);

    // 全局音量设为 0 或正常
    this.scene.sound.mute = this.muted;
    return this;
  }

  /**
   * 播放一次音效
   * @param {string} key      音效名（必须先在 PreloadScene 里 load.audio 加载过）
   * @param {Object} [config] Phaser 的音效配置，例如 { volume: 0.6 }
   */
  playSfx(key, config = {}) {
    // 静音时直接跳过，省性能
    if (this.muted) return;

    // 检查这个音效是否真的被加载过；没有就什么都不做（防止报错）
    if (!this.scene.cache.audio.exists(key)) {
      // 开发阶段提示一下，方便你以后加音效时确认名字有没有写错
      // 正式发布时可以把这行注释掉
      // console.debug('[audio] 音效尚未加载：', key);
      return;
    }

    this.scene.sound.play(key, { volume: 0.7, ...config });
  }

  /**
   * 播放背景音乐（自动循环）
   * @param {string} key 音乐名
   * @param {number} [volume=0.4]
   */
  playBgm(key, volume = 0.4) {
    // 已经在播同一首，就不要打断重来
    if (this.bgmKey === key && this.currentBgm && this.currentBgm.isPlaying) return;

    if (!this.scene.cache.audio.exists(key)) {
      // 还没加载音乐资源时，只记录名字，等资源到位就能用
      this.bgmKey = key;
      return;
    }

    // 先停掉上一首，避免两首音乐叠在一起
    this.stopBgm();

    this.currentBgm = this.scene.sound.add(key, { loop: true, volume: volume });
    this.bgmKey = key;

    if (!this.muted) {
      this.currentBgm.play();
    }
  }

  /** 停止背景音乐 */
  stopBgm() {
    if (this.currentBgm) {
      this.currentBgm.stop();
      this.currentBgm.destroy();
      this.currentBgm = null;
    }
  }

  /**
   * 切换静音开关
   * @returns {boolean} 切换后的静音状态（true = 已静音）
   */
  toggleMute() {
    this.muted = !this.muted;

    // Phaser 全局静音开关，一改所有声音都停
    this.scene.sound.mute = this.muted;

    // 记住设置，下次打开游戏保持
    saveJSON(STORAGE_KEY.SETTINGS, { muted: this.muted });

    return this.muted;
  }
}
