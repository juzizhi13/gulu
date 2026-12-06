# 星火小冒险 · 舞台追逐

一款用 **HTML + JavaScript + Phaser 3** 写的网页小游戏，零基础也能看懂、能改。

**玩法**：红色幕布舞台上，你在左侧奔跑，右侧永远有个追不到的身影。
苹果和吉他不断从右边飞来，跳过它们——**坚持 60 秒就胜利**，撞满 3 次结束。

---

## 一、怎么运行（30 秒）

### 方式 A：打开网址就能玩（已部署 / 待部署）

如果你已经按 [docs/03-部署到GitHubPages.md](docs/03-部署到GitHubPages.md) 部署过，
直接用浏览器（手机也行）访问：

```
https://<你的GitHub用户名>.github.io/my-phaser-game/
```

不需要装任何东西，不用双击 bat，网址就是游戏入口。

### 方式 B：本机离线玩

1. 双击项目根目录里的 **`启动游戏.bat`**
2. 等 2 秒，浏览器自动打开 `http://127.0.0.1:8080/index.html`
3. 玩完关掉那个黑色命令行窗口即可

> **为什么不直接双击 index.html？**
> 代码用了 ES 模块（`import/export`），浏览器不允许 `file://` 加载模块，直接双击会白屏。
> 必须通过本地服务器打开（bat 就是干这个的）。
>
> 没有 Python？用 VS Code 装 `Live Server` 插件，右键 `index.html` → Open with Live Server。

**调试小技巧**：地址后面加 `?dev=game` 可以跳过菜单直接进游戏。
例：`http://127.0.0.1:8080/index.html?dev=game`

---

## 二、操作方式

| 操作 | 按键 |
| --- | --- |
| 跳跃 | `空格` / `↑` / `W` |
| 暂停 / 继续 | `ESC` |
| 菜单里开始 | 点击按钮 / `Enter` |

生命 3 条，撞一次掉 1 条，受击后有 1.2 秒无敌（角色闪烁）。
倒计时走到 `00:00` 就算赢；中途掉光 3 条命就结束。

---

## 三、目录结构（速查）

```
my-phaser-game/
├── index.html              网页入口：加载引擎 → 启动 src/main.js
├── 启动游戏.bat            一键启动本地服务器
├── libs/                   phaser.min.js（已内置 3.80.1，离线可用）
├── 404.html                访问错路径时的中文兜底页（自动跳回首页）
├── .nojekyll               告诉 GitHub Pages 不要用 Jekyll 处理
├── .github/workflows/      deploy-pages.yml：push 即自动发布到 Pages
├── assets/
│   └── images/             bg-stage.jpg（舞台）、player.png（主角）、goal.png（目标）
├── src/
│   ├── main.js             总入口：登记场景、启动引擎
│   ├── config/             常量、游戏配置、数值平衡
│   ├── core/               事件总线、全局状态
│   ├── scenes/             六个场景：启动/加载/菜单/游戏/暂停/结算
│   ├── entities/           玩家、障碍物（公共基类 BaseEntity）
│   ├── ui/                 按钮、弹窗、HUD（分数/倒计时/爱心）
│   ├── systems/            难度、刷怪、计分、音频、特效
│   ├── utils/              数学、存储、程序化贴图
│   └── styles/             网页外壳样式
├── docs/
│   ├── 01-项目架构说明.md   每个文件为什么存在 + 素材 key 对照表
│   ├── 02-需求调研.md       需求决策记录 + 待定项
│   ├── 03-部署到GitHubPages.md  从零上线到公网网址的完整步骤 + 排错
│   ├── preview-menu.png    菜单画面预览
│   └── preview-game.png    游戏画面预览
└── README.md
```

---

## 四、最常改的几个地方

| 想做什么 | 改哪个文件 / 改哪一行 |
| --- | --- |
| **改时长**：60 秒太长/太短 | `balance.js` → `world.runDurationSec` |
| **改生命数** | `balance.js` → `player.lives` |
| **改难度**：跑多快、加速多快 | `balance.js` → `world.baseSpeed / maxSpeed / acceleration` |
| **改障碍疏密** | `balance.js` → `spawn.gapTimeMin / gapTimeMax`（单位是秒） |
| **改跳跃手感** | `balance.js` → `player.jumpPower`（跳更高）、`player.gravity`（落更快） |
| 加一种新障碍 | `balance.js` 的 `obstacles` 数组 + `PreloadScene` 里加贴图 |
| 换角色图片 | 直接替换 `assets/images/player.png`（保持文件名）。想改大小就换一张新尺寸的 png，碰撞体会自动跟着算 |
| 换追逐目标 / 舞台背景 | 替换 `assets/images/goal.png` / `bg-stage.jpg`（背景建议 960×600） |
| 改玩法逻辑 | `src/scenes/GameScene.js` |

改完保存 → **刷新浏览器**就能看到效果（不用重启服务器）。

---

## 五、常见问题

**Q：打开是一片黑屏？**
按 `F12` 看 Console。最常见原因：
1. 没用服务器打开（见第一节）
2. 图片路径不对 → 控制台会打印 `[素材加载失败]` 提示

**Q：角色浮空 / 陷进地面？**
`balance.js` 里 `world.groundY` 是地面线高度；`player.height` 是角色图片高度。
换图后尺寸变了要一起调。

**Q：想完全离线玩？**
已经内置了：`libs/phaser.min.js`（Phaser 3.80.1，1.18 MB）。
`index.html` 本地优先加载它，只有文件缺失时才回退 CDN，所以断网也能玩。

**Q：改了代码没变化？**
按 `Ctrl + F5` 强制刷新。

---

## 六、开发进度

- [x] 工程化骨架（场景分层、事件总线、全局状态、配置分离）
- [x] 跑酷核心：跑、跳、加速、刷障碍、3 条命
- [x] 舞台背景 + 主角 + 追逐目标 + 苹果/吉他障碍
- [x] 60 秒存活胜利、失败/胜利两套演出
- [x] 倒计时 HUD、生命爱心
- [ ] 音效 / BGM（接口已留好）
- [ ] 手机触屏跳跃
- [ ] 真实图片版苹果和吉他
