/**
 * GameScene.js —— 游戏主场景（横板无尽跑酷 · 舞台追逐版）
 * ============================================================
 * 【玩法】
 *   舞台上，你在左边不停奔跑，右边永远有个追不到的身影。
 *   苹果和吉他不断从右侧飞来，跳过去。
 *   撞 3 次结束；坚持满 60 秒 = 胜利。
 *
 * 【场景 = 总导演】
 *   它不实现"怎么跳""怎么刷障碍"，只做四件事：
 *     1. 把模块创建出来、连起来
 *     2. 每帧推进时间（先算速度 → 再更新世界 → 再更新玩家 → 刷怪 → 刷新分数/倒计时）
 *     3. 处理碰撞结果（掉命、特效、判负）
 *     4. 决定何时暂停、何时结束
 */

import { SCENE, GAME, DEPTH, EVENT } from '../config/constants.js';
import { BALANCE } from '../config/balance.js';
import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import Player from '../entities/Player.js';
import HUD from '../ui/HUD.js';
import AudioSystem from '../systems/AudioSystem.js';
import DifficultySystem from '../systems/DifficultySystem.js';
import Spawner from '../systems/Spawner.js';
import { burst, floatText, shakeCamera, flashCamera } from '../systems/EffectSystem.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE.GAME });
  }

  /* =========================================================
   * create：搭建舞台
   * ======================================================= */
  create() {
    /* ---------- ① 重置本局数据 ---------- */
    GameState.resetRun();

    /* ---------- ② 物理世界 ---------- */
    this.physics.world.setBounds(0, 0, GAME.WIDTH, GAME.HEIGHT);
    this.physics.world.gravity.y = 0;   // 全局无重力，只有玩家自己受重力

    /* ---------- ③ 舞台与地面 ---------- */
    this.buildStage();
    this.buildGround();

    /* ---------- ④ 玩家 ---------- */
    this.player = new Player(this, BALANCE.world.playerX, BALANCE.world.groundY);
    this.physics.add.collider(this.player, this.groundBody);

    // 脚下的影子：跳起来会变小变淡，玩家能看清自己离地多高
    this.playerShadow = this.add
      .ellipse(BALANCE.world.playerX, BALANCE.world.groundY + 6, 78, 14, 0x000000, 0.35)
      .setDepth(DEPTH.ENTITY - 1);

    /* ---------- ⑤ 追逐目标（右侧那个身影） ---------- */
    this.buildGoal();

    /* ---------- ⑥ 障碍 ---------- */
    this.obstacles = this.physics.add.group();
    this.physics.add.overlap(this.player, this.obstacles, this.handleHit, null, this);

    /* ---------- ⑦ 系统 ---------- */
    this.audio = new AudioSystem(this).init();
    this.difficulty = new DifficultySystem();
    this.spawner = new Spawner(this, this.obstacles);

    /* ---------- ⑧ HUD ---------- */
    this.hud = new HUD(this);

    /* ---------- ⑨ 状态变量 ---------- */
    this.lastScore = -1;
    this.isGameOver = false;
    this.timeLeftMs = BALANCE.world.runDurationSec * 1000;
    this.lastSecond = -1;

    /* ---------- ⑩ 输入 & 生命周期 ---------- */
    this.input.keyboard.on('keydown-ESC', this.pauseGame, this);
    this.events.once('shutdown', this.handleShutdown, this);

    this.cameras.main.fadeIn(220, 0, 0, 0);
  }

  /* =========================================================
   * update：每帧（约 60 次/秒）
   * ======================================================= */
  update(time, delta) {
    if (this.isGameOver) return;

    // ① 难度：拿到当前速度
    const speed = this.difficulty.update(delta);

    // ② 环境动效（浮尘飘动）
    this.updateAmbient(speed, delta);

    // ③ 障碍同步速度 + 回收出屏的
    this.updateObstacles(speed);

    // ④ 玩家跳跃/落地
    if (this.player && this.player.active) {
      this.player.updateEntity(time, delta);
    }

    // ⑤ 刷障碍
    this.spawner.update(delta, speed, this.difficulty.progress);

    // ⑥ 分数、影子、倒计时
    this.updateScore();
    this.updateShadow();
    this.updateTimer(delta);
  }

  /* =========================================================
   * 每帧的各个子任务
   * ======================================================= */

  /** 分数只在整数变化时刷新 UI */
  updateScore() {
    const score = this.difficulty.score;
    if (score !== this.lastScore) {
      this.lastScore = score;
      GameState.setScore(score);
    }
  }

  /** 倒计时：每秒更新一次 UI，归零就赢 */
  updateTimer(delta) {
    this.timeLeftMs = Math.max(0, this.timeLeftMs - delta);

    // 向上取整：60.0 → 60，59.2 → 60，这样"最后一秒"显示的是 1 而不是 0
    const remainSec = Math.ceil(this.timeLeftMs / 1000);

    if (remainSec !== this.lastSecond) {
      this.lastSecond = remainSec;
      EventBus.emit(EVENT.TIME_CHANGED, {
        remain: remainSec,
        total: BALANCE.world.runDurationSec
      });
    }

    if (this.timeLeftMs <= 0) {
      this.winGame();
    }
  }

  /** 影子：玩家跳得越高，影子越小越淡 */
  updateShadow() {
    if (!this.player || !this.playerShadow) return;

    // lift: 0 = 站在地上，1 = 跳到最高
    const lift = Phaser.Math.Clamp(
      (BALANCE.world.groundY - this.player.y) / 120,
      0,
      1
    );

    this.playerShadow.setScale(1 - lift * 0.45);
    this.playerShadow.setAlpha(0.35 - lift * 0.18);
  }

  /** 浮尘：一点点向后飘的亮屑，让静态背景看起来"在动" */
  updateAmbient(speed, delta) {
    const dt = delta / 1000;

    for (const mote of this.motes) {
      mote.obj.x -= speed * mote.factor * dt;

      // 飘出左边就绕回右边
      if (mote.obj.x < -10) {
        mote.obj.x = GAME.WIDTH + 10;
        mote.obj.y = Phaser.Math.Between(80, BALANCE.world.groundY - 20);
      }
    }
  }

  /** 障碍：同步当前速度，并回收跑出屏幕的 */
  updateObstacles(speed) {
    // slice() 复制一份：销毁会改变数组，直接遍历会漏项
    const list = this.obstacles.getChildren().slice();

    for (const obstacle of list) {
      if (!obstacle.active) continue;
      obstacle.setWorldSpeed(speed);
      obstacle.updateEntity(this.time.now, 0);
    }
  }

  /* =========================================================
   * 碰撞
   * ======================================================= */

  /**
   * 玩家撞到障碍
   * @param {Player} player
   * @param {Phaser.GameObjects.GameObject} obstacle
   */
  handleHit(player, obstacle) {
    if (this.isGameOver) return;
    if (!player || !player.alive || player.invincible) return;

    // ① 撞碎障碍：不然它会在玩家身上持续判定，一次贴脸掉光三条命
    if (obstacle && obstacle.active) {
      burst(this, obstacle.x, obstacle.y - obstacle.height / 2, 0xffd166, 10);
      obstacle.destroySelf();
    }

    // ② 扣命
    const isDead = player.hurt(1);

    // ③ 反馈：震屏 + 闪红 + 飘字
    shakeCamera(this, BALANCE.fx.shakeIntensity, BALANCE.fx.shakeDuration);
    flashCamera(this, 140, 30, 50, BALANCE.fx.flashDuration);
    floatText(this, player.x, player.y - 110, '-1 ♥', { color: '#ef476f', fontSize: 24 });

    this.audio.playSfx('hit');

    // ④ 命没了 → 结束
    if (isDead) {
      this.gameOver();
    }
  }

  /* =========================================================
   * 结束：胜利 / 失败
   * ======================================================= */

  /**
   * 胜利：坚持满 60 秒
   * 最带感的处理是"目标停下来等你" —— 她终于不再跑远，而是回头靠近你。
   */
  winGame() {
    if (this.isGameOver) return;
    this.isGameOver = true;

    GameState.endGame(true);
    GameState.saveBestScore();

    // 停掉上下浮动，让她能平稳地跑过来
    if (this.goalBobTween) this.goalBobTween.stop();

    this.tweens.add({
      targets: this.goal,
      x: this.player.x + 100,
      duration: 900,
      ease: 'Quad.easeInOut'
    });

    // 撒花
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 110, () => {
        burst(
          this,
          Phaser.Math.Between(150, 810),
          Phaser.Math.Between(150, 380),
          Phaser.Utils.Array.GetRandom([0xffd166, 0xff6b6b, 0x4cc9f0, 0xffffff]),
          14
        );
      });
    }

    this.cameras.main.flash(220, 255, 220, 160);

    this.time.delayedCall(1500, () => {
      this.scene.start(SCENE.RESULT, { win: true });
    });
  }

  /** 失败：生命耗尽 */
  gameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;

    GameState.endGame(false);
    GameState.saveBestScore();

    // 目标越跑越远（视觉上强化"没追上"）
    this.tweens.add({
      targets: this.goal,
      x: GAME.WIDTH + 120,
      duration: 800,
      ease: 'Quad.easeIn'
    });

    this.time.delayedCall(900, () => {
      this.scene.start(SCENE.RESULT, { win: false });
    });
  }

  /** 暂停（ESC） */
  pauseGame() {
    if (GameState.get('isPaused') || this.isGameOver) return;

    GameState.setPaused(true);
    this.scene.launch(SCENE.PAUSE);
    this.scene.pause();
  }

  /** 场景关闭时清理 */
  handleShutdown() {
    this.input.keyboard.off('keydown-ESC', this.pauseGame, this);

    if (this.hud && this.hud.active) this.hud.destroy();
    this.hud = null;

    this.player = null;
    this.obstacles = null;
    this.spawner = null;
    this.difficulty = null;
    this.motes = null;
  }

  /* =========================================================
   * 画面搭建
   * ======================================================= */

  /** 舞台背景 + 暗角 + 浮尘 */
  buildStage() {
    // 红色幕布舞台（你给的第二张图）
    this.add
      .image(0, 0, 'bg-stage')
      .setOrigin(0, 0)
      .setDisplaySize(GAME.WIDTH, GAME.HEIGHT)
      .setDepth(DEPTH.BACKGROUND);

    // 上下压暗：顶部让标题/倒计时更清楚，底部让观众席退到后面
    // 用多层渐变而不是一块纯色，否则会出现一条很生硬的横线
    this.drawFadeBand(0, 96, 0x000000, 0.5, 'top');
    this.drawFadeBand(GAME.HEIGHT - 70, 70, 0x000000, 0.45, 'bottom');

    // 浮尘：十几颗缓慢左移的小亮点，给静态背景一点"运动感"
    this.motes = [];
    for (let i = 0; i < 16; i++) {
      const obj = this.add
        .circle(
          Phaser.Math.Between(0, GAME.WIDTH),
          Phaser.Math.Between(80, BALANCE.world.groundY - 20),
          Phaser.Math.FloatBetween(1, 2.4),
          0xffe6c0,
          Phaser.Math.FloatBetween(0.05, 0.18)
        )
        .setDepth(DEPTH.WORLD);

      this.motes.push({
        obj: obj,
        factor: Phaser.Math.FloatBetween(0.15, 0.4)   // 每颗速度不同 → 有层次
      });
    }
  }

  /**
   * 画一条"渐变压暗带"
   * 【为什么不用一块纯色矩形】
   *   纯色矩形和背景之间会有一条生硬的直线，看起来很廉价。
   *   这里用 10 条透明度递减的窄矩形叠起来，肉眼看着就是渐变。
   *
   * @param {number} y          带的起始 y
   * @param {number} height     带的高度
   * @param {number} color      颜色
   * @param {number} maxAlpha   最浓那一侧的透明度
   * @param {'top'|'bottom'} direction 浓的一侧在上还是在下
   */
  drawFadeBand(y, height, color, maxAlpha, direction) {
    const g = this.add.graphics().setDepth(DEPTH.BACKGROUND + 1);
    const steps = 10;
    const stepH = height / steps;

    for (let i = 0; i < steps; i++) {
      // t 从 1 降到 0：i=0 最浓，越往后越淡
      const t = 1 - i / steps;

      g.fillStyle(color, maxAlpha * t * t);   // 平方 → 过渡更自然

      const stripY =
        direction === 'top'
          ? y + i * stepH                     // 第 0 条贴在最上面
          : y + height - (i + 1) * stepH;     // 第 0 条贴在最下面

      // +1 是为了盖住条与条之间可能出现的 1 像素缝隙
      g.fillRect(0, stripY, GAME.WIDTH, stepH + 1);
    }
  }

  /** 看不见的地面碰撞体（玩家靠它站住） */  buildGround() {
    const groundY = BALANCE.world.groundY;

    this.groundBody = this.add.rectangle(
      GAME.WIDTH / 2,
      groundY + 30,      // 中心点在地面线下方 30
      GAME.WIDTH * 2,    // 够宽，跑多远都在脚下
      60                 // 高度 60 → 上边缘正好等于 groundY
    );
    this.groundBody.setVisible(false);

    // 第二个参数 true = 静态物体
    this.physics.add.existing(this.groundBody, true);
  }

  /** 右侧的追逐目标 */
  buildGoal() {
    const cfg = BALANCE.goal;

    // 影子
    this.add
      .ellipse(cfg.x, BALANCE.world.groundY + 6, 56, 12, 0x000000, 0.3)
      .setDepth(DEPTH.WORLD + 1);

    // 角色本体：origin(0.5, 1) 让 y 直接是"脚底"
    this.goal = this.add
      .image(cfg.x, BALANCE.world.groundY, 'goal')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.WORLD + 2);

    // 轻微上下浮动，像在跑动
    this.goalBobTween = this.tweens.add({
      targets: this.goal,
      y: BALANCE.world.groundY - cfg.bobHeight,
      duration: cfg.bobDuration,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // 轻微摇摆
    this.tweens.add({
      targets: this.goal,
      angle: { from: -2, to: 2 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }
}
