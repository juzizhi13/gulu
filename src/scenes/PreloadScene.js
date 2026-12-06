/**
 * PreloadScene.js —— 资源加载场景（进度条）
 * ============================================================
 * 【它负责什么】
 *   1. 显示加载进度条
 *   2. 加载 three 张图片素材（舞台背景、玩家、目标角色）
 *   3. 用代码"画"出苹果和吉他的贴图（暂时没有对应的图片文件）
 *
 * 【素材来源】
 *   assets/images/bg-stage.jpg   ← 红色幕布舞台（你给的第二张图）
 *   assets/images/player.png     ← 主角（第一张图，已抠掉背景和字幕）
 *   assets/images/goal.png       ← 追逐目标（第三张图，原本就是透明底）
 */

import { SCENE, GAME, COLOR, TEXT_COLOR, FONT } from '../config/constants.js';
import { createWhitePixel, createHeartTexture } from '../utils/textures.js';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE.PRELOAD });
  }

  /** 接收上一个场景传来的参数（用于 ?dev=game 调试跳转） */
  init(data) {
    this.nextSceneKey = (data && data.next) || SCENE.MENU;
  }

  /** preload：真正的资源加载阶段 */
  preload() {
    this.buildLoadingUI();

    this.load.on('progress', (progress) => this.setProgress(progress));

    // 图片素材（路径相对 index.html）
    this.load.image('bg-stage', 'assets/images/bg-stage.jpg');
    this.load.image('player', 'assets/images/player.png');
    this.load.image('goal', 'assets/images/goal.png');

    // 加载失败时给个提示，方便排查"图片路径写错了"
    this.load.on('loaderror', (file) => {
      console.error('[素材加载失败]', file.src, '—— 请检查 assets 目录和文件名');
    });
  }

  /** create：加载完成后执行 */
  create() {
    this.setProgress(1);

    // 苹果和吉他没有图片素材，用代码画
    this.createAppleTexture();
    this.createGuitarTexture();

    // 通用小贴图：生命爱心、粒子用的白点
    createHeartTexture(this, 'heart-full', 22, 0xef476f);
    createHeartTexture(this, 'heart-empty', 22, 0x4a2b33);
    createWhitePixel(this, 'white-pixel');

    this.scene.start(this.nextSceneKey);
  }

  /* =========================================================
   * 加载界面
   * ======================================================= */

  buildLoadingUI() {
    const cx = GAME.WIDTH / 2;
    const cy = GAME.HEIGHT / 2;
    const barWidth = 420;
    const barHeight = 12;

    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, COLOR.BG_DEEP).setOrigin(0);

    this.add
      .text(cx, cy - 90, GAME.TITLE, {
        fontFamily: FONT.FAMILY,
        fontSize: '40px',
        color: TEXT_COLOR.MAIN,
        fontStyle: 'bold'
      })
      .setOrigin(0.5);

    this.add.rectangle(cx, cy + 10, barWidth, barHeight, 0x1d2532).setOrigin(0.5);

    this.barFill = this.add
      .rectangle(cx - barWidth / 2, cy + 10, 0, barHeight, COLOR.PRIMARY)
      .setOrigin(0, 0.5);

    this.barWidth = barWidth;

    this.progressText = this.add
      .text(cx, cy + 44, '0%', {
        fontFamily: FONT.FAMILY,
        fontSize: '16px',
        color: TEXT_COLOR.SUB
      })
      .setOrigin(0.5);
  }

  setProgress(progress) {
    const p = Phaser.Math.Clamp(progress, 0, 1);
    if (this.barFill) this.barFill.width = this.barWidth * p;
    if (this.progressText) this.progressText.setText(`${Math.round(p * 100)}%`);
  }

  /* =========================================================
   * 程序化贴图（没有图片素材时用代码画）
   * ======================================================= */

  /**
   * 苹果：红色果身 + 深色果梗 + 绿叶 + 高光
   * 尺寸 44x46，和 balance.obstacles 里的配置一致
   */
  createAppleTexture() {
    if (this.textures.exists('obstacle-apple')) return;

    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // ① 果身：一个圆
    g.fillStyle(0xd93b45, 1);
    g.fillCircle(22, 28, 18);

    // ② 底部暗一点，做出球体感
    g.fillStyle(0xb02a33, 1);
    g.fillEllipse(22, 40, 30, 14);

    // ③ 高光
    g.fillStyle(0xffffff, 0.35);
    g.fillEllipse(15, 20, 12, 9);

    // ④ 果梗
    g.fillStyle(0x5a3a22, 1);
    g.fillRect(21, 6, 3, 10);

    // ⑤ 叶子
    g.fillStyle(0x5aa469, 1);
    g.fillEllipse(33, 10, 16, 9);

    g.generateTexture('obstacle-apple', 44, 46);
    g.destroy();
  }

  /**
   * 吉他：横躺在地上的木吉他（低而宽，适合跳过）
   * 尺寸 92x46
   */
  createGuitarTexture() {
    if (this.textures.exists('obstacle-guitar')) return;

    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // 先画一层"描边"（深色、稍大），再盖浅色，做出黑边效果
    g.fillStyle(0x3d2415, 1);
    g.fillCircle(68, 24, 19);
    g.fillCircle(46, 24, 15);
    g.fillRect(10, 20, 40, 9);
    g.fillRect(0, 18, 12, 13);

    // 浅色主体
    g.fillStyle(0xc98449, 1);
    g.fillCircle(68, 24, 16);
    g.fillCircle(46, 24, 12);

    // 琴颈
    g.fillStyle(0x8a5a33, 1);
    g.fillRect(12, 22, 40, 5);

    // 琴头
    g.fillStyle(0x5a3a22, 1);
    g.fillRect(2, 21, 11, 7);

    // 音孔
    g.fillStyle(0x2b1a12, 1);
    g.fillCircle(64, 24, 5);

    // 琴弦（三条细线）
    g.fillStyle(0xe8dcc8, 0.9);
    g.fillRect(13, 22, 48, 1);
    g.fillRect(13, 24, 48, 1);
    g.fillRect(13, 26, 48, 1);

    // 品位（竖线）
    g.fillStyle(0x5a3a22, 1);
    g.fillRect(22, 21, 1, 7);
    g.fillRect(32, 21, 1, 7);
    g.fillRect(42, 21, 1, 7);

    g.generateTexture('obstacle-guitar', 92, 46);
    g.destroy();
  }
}
