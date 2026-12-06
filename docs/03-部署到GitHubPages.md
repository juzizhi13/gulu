# 03 · 部署到 GitHub Pages(输网址就能玩)

> 目标:把这个项目变成一个**永久网址** —— `https://<你的用户名>.github.io/my-phaser-game/`
> 任何人(包括手机)打开就能玩,不用装 Python、不用双击 bat。

---

## 一、为什么这个项目能"零构建"直接托管

| 特征 | 本项目 | 意味着什么 |
| --- | --- | --- |
| 无打包工具 | 没有 webpack / vite / npm | 不需要 `npm run build`,不存在"构建失败" |
| 纯静态文件 | HTML + CSS + JS + 图片 | 任何静态托管都能原样吃下 |
| 原生 ES 模块 | `import ... from './xxx.js'` | 需要 HTTP 服务(不能 `file://` 双击),但 Pages 天然就是 HTTP |
| 路径全相对 | `./src/main.js`、`assets/images/...` | **可以直接放在 `/仓库名/` 子路径下**,不会 404 |
| 引擎已本地化 | `libs/phaser.min.js`(1.18 MB) | 访客不依赖 CDN,不会因为网络白屏 |

`index.html` 的引擎加载顺序是 **本地优先**:先试 `./libs/phaser.min.js`,成功就直接用;只有本地文件缺失时才回退到 jsDelivr / unpkg / BootCDN。这是"国内网络 + 公开分享"最稳的组合。

---

## 二、仓库里已经准备好的部署零件

| 文件 | 作用 |
| --- | --- |
| `.github/workflows/deploy-pages.yml` | 每次 push 到 `main` 自动发布;也可以手动触发 |
| `.nojekyll` | 告诉 GitHub Pages"别用 Jekyll 处理",避免以 `_`/`.` 开头的文件被忽略 |
| `404.html` | 访问错路径时显示中文提示,并 2 秒后自动跳回首页 |
| `libs/phaser.min.js` | Phaser 3.80.1,离线可用 |

### 工作流做了什么

```
push 到 main
   → checkout 取代码
   → configure-pages 配置（读仓库的 Pages 设置）
   → upload-pages-artifact 把根目录打包成静态产物（无构建）
   → deploy-pages 发布
```

用的是官方四件套(`actions/checkout@v4`、`configure-pages@v5`、`upload-pages-artifact@v3`、`deploy-pages@v4`),不是第三方野路子。

---

## 三、上线步骤(二选一)

### 路线 ①:网页拖拽上传(不装任何软件,推荐新手)

1. Edge 打开 <https://github.com/new>,仓库名填 `my-phaser-game`,选 **Public**(Pages 免费版要求公开仓库),**不要**勾选 README/gitignore/license(避免和本地文件打架),点 Create。
2. 新仓库页面点 **uploading an existing file**。
3. **直接把整个 `my-phaser-game` 文件夹里的内容**(不是文件夹本身)拖进浏览器窗口 —— 包括 `.github`、`.nojekyll`、`libs`、`src`、`assets`。
   *注意:拖进去的必须是项目里的文件,不是外层的文件夹;拖完确认文件树里有 `index.html` 在**根目录**。*
4. 底部 Commit changes。
5. 仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**(如果你拖上去了 `.github/workflows/deploy-pages.yml`),或者选 **Deploy from a branch → main → /(root)**(`.nojekyll` 会让它原样发布)。
6. 等 1–2 分钟,在 **Actions** 页看到绿色对勾,或 Settings → Pages 顶部出现 `Your site is live at ...`。
7. 打开网址:`https://<用户名>.github.io/my-phaser-game/`

> 手机验证:用手机流量(不连家里 WiFi)打开同一个网址,能玩就说明真的公网可访问。

### 路线 ②:给我一个 Token,脚本一次性推完(60 秒)

适合"不想手动拖 40 个文件"的情况。

1. Edge 打开 <https://github.com/settings/tokens/new>(Classic token)。
2. Note 填 `dsh-deploy`,Expiration 选 7 days,勾选 **`repo`** 和 **`workflow`** 两个 scope。
3. 生成后复制 `ghp_...` 开头的字符串,发给我。
4. 我执行:建仓库 → 用 Git Data API 逐个写入全部文件 → 开启 Pages(Source = GitHub Actions)→ 把这一个 commit 推上去。
5. 之后你把 token 删掉(<https://github.com/settings/tokens>),它就用不到了。

**安全说明**:token 只在本次会话内使用、只用于这一个仓库,用完即删;不要把它写进任何项目文件。

---

## 四、以后怎么更新

| 情况 | 做法 |
| --- | --- |
| 用路线 ① 上传的 | 在 GitHub 网页直接编辑文件(比如改 `balance.js` 的 `runDurationSec`),提交后 1 分钟自动生效 |
| 以后装了 Git | `git add -A && git commit -m "改了什么" && git push`,Actions 自动重新部署 |
| 只想本地玩 | 双击 `启动游戏.bat`,访问 `http://127.0.0.1:8080/index.html` |

---

## 五、排错清单

| 现象 | 原因 / 解法 |
| --- | --- |
| 页面 404 | Pages 还没构建完,等 1–2 分钟;或 Source 没选对 |
| 打开全黑,Console 报 `Failed to load module script` / MIME 错误 | 说明是用了根绝对路径或 `file://`;本项目都是相对路径,若你自己加代码请保持 `./` 开头 |
| 图片不显示 | 检查 `assets/images/` 有没有被上传(拖拽时容易漏掉子文件夹) |
| Console 报 Phaser 加载失败 | `libs/phaser.min.js` 没上传成功;重新上传即可 |
| 改了代码网页没变 | `Ctrl + F5` 强刷,或等 Actions 跑完 |
| 国内打开很慢/间歇性打不开 | `github.io` 域名在部分网络下不稳定,这是域名层面的问题,不是项目问题;可换 Cloudflare Pages/Netlify,或绑定自定义域名 |

---

## 六、本项目的路径自检结论(已实测)

用本地服务器把项目放在 `/my-phaser-game/` 子路径下模拟 Pages 环境,逐个请求全部 36 个文件:

- 全部返回 `200`
- `index.html` → `text/html`、`*.js` → `text/javascript`、`*.jpg/png` → `image/jpeg|png`
- 无一条根绝对路径引用(`/src/...` 这种),因此子路径部署安全

复现方式(在项目**上一级**目录执行):

```powershell
python -m http.server 8123
# 然后访问 http://127.0.0.1:8123/my-phaser-game/
```
