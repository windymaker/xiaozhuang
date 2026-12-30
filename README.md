# 小状 · 一只只有六种心情的黑猫

> 一个用 HTML / CSS / 原生 JavaScript 写成的像素风小网页。  
> 它只有 6 种心情，下一步会怎样，只看“现在的心情”和“你的输入”。  
> 它的内核，是一台小小的**有限状态机**。

**English** — *Xiaozhuang* is a pixel-art black cat with only six moods. What it does next depends on nothing but its current mood and your input: under the hood it is a tiny finite-state machine, written in plain HTML, CSS and vanilla JavaScript with no build step, no dependencies and no network requests.

- **Live demo (GitHub Pages):** <https://windymaker.github.io/xiaozhuang/>
- **Source code:** <https://github.com/windymaker/xiaozhuang>

To run it locally, open `index.html` in a browser, or serve this folder with any static server (for example `python -m http.server 8000`).

![小状预览](assets/preview.png)

## 打开方式

- 双击 `index.html`，用浏览器打开即可（推荐新版 Chrome / Edge / Firefox / Safari）。
- 不需要服务器，不需要安装依赖，也不需要联网；字体、图标、截图都在 `assets/` 里。
- 想分享的话，把整个 `xiaozhuang` 文件夹发给对方就行。

## 怎么玩

- 四个动作：**摸摸**、**小鱼干**、**戳一下**、**等一等**。
- 同一个动作，在它不同心情下结果不同；它自己待 10 秒也会换心情（时间也是输入）。
- 收集 6 种心情。第 6 种是隐藏的，集齐前 5 种后，右下角的小提示会给出线索。
- 隐藏心情怎么来？在它**好奇**的时候关灯（或关着灯让它变好奇）。
- 也可以直接点小状（等于“摸摸”）；点房间里的挂灯或右上角按钮，可以开关灯。
- 页面底部的“偷看小状的脑回路”里，有一张由代码自动生成的**状态转移表**。

## 它和课程的关系：状态机

这不是一个讲状态机的教程，而是让状态机变成一只猫：

- **状态**：发呆、开心、犯困、生气、好奇、悟了，一共 6 种。
- **输入**：四个动作 + 时间（10 秒无人操作自动“等一等”）+ 灯光（开 / 关）。
- **转移规则**：`script.js` 里的 `TRANSITIONS` 表；`TRANSITIONS[现在的心情][动作] = 下一个心情`。
- **没有别的记忆**：当前状态就是它全部的“过去”。所以同一个“摸摸”，对发呆的它是安慰，对犯困的它是打扰。
- **隐藏状态**：房间暗着的时候，只要它进入“好奇”，就会直接变成隐藏的“悟了”（两句台词和星形眼睛是它的专属彩蛋）。
- **状态图鉴**：6 张卡片、6 格进度条，都是根据“见过哪些状态”实时更新的。
- **规则与界面分离**：页面下方的转移表也是从同一张 `TRANSITIONS` 表生成的，不是另写一份 HTML。

## 文件结构

```
xiaozhuang/
├─ index.html        页面结构：房间、对话框、图鉴、说明
├─ style.css         像素风样式、动画、响应式
├─ sprites.js        像素画数据：调色板 + 猫咪 + 图标 + 道具（纯字符画）
├─ script.js         状态机、台词、图鉴、灯光、时间、小特效
├─ CODE-GUIDE.md     逐段 / 逐行代码讲解（带行号、执行路径、答辩问答）
├─ LICENSE           MIT 许可（原创代码与像素画；字体许可见 assets/）
├─ assets/
│  ├─ fusion-pixel-12px-zh_hans.woff2   像素中文字体
│  ├─ FONT-LICENSE.txt / font-licenses/  字体许可证
│  ├─ favicon.png
│  ├─ preview.png / preview-zen.png      预览截图（后者含隐藏状态）
└─ README.md
```

## 代码怎么读（新手向）

> 更细的逐段/逐行讲解、三条执行路径和答辩问答，见 [CODE-GUIDE.md](CODE-GUIDE.md)。

1. **`sprites.js`（数据）**
   - `COLORS`：字符 → 颜色。例如 `k` 是黑毛、`y` 是琥珀黄、`p` 是粉。
   - `CAT_ART`：六种心情的黑猫，每个字符串是一行像素，`.` 表示透明。
   - `ICON_ART`：按钮、图鉴、小特效用的图标；`PROP_ART`：坐垫、盆栽、小鱼碗。
   - 想改小猫的样子，直接改这些字符画就行（每行保持一样长）。

2. **`script.js` 开头（规则）**
   - `MOODS`：每种心情的名字、英文、图标、简介。
   - `TRANSITIONS`：**核心状态转移表**，四行动作一列一列写得很直白。
   - `REACTIONS`：每个动作之后小状说的话；`LINES`：开场、重置、关灯、隐藏状态等台词。
   - `ACTION_FX`：四个动作分别飘出什么小图标。

3. **`script.js` 中间（界面）**
   - `drawPixelArt()`：把字符画渲染成 DOM 小方块。
   - `renderMood()`：把当前心情同步到小猫、现在的心情、图鉴、进度、提示和规则表。
   - `showSpeech()` / `popCat()` / `showToast()`：对话框、弹一下、顶部提示。
   - `spawnBurst()`：从猫头顶飘出的小图标。

4. **`script.js` 后半段（行为）**
   - `doAction()`：查表 → 得到下一个心情 → 换过去；如果房间暗着且要进入“好奇”，就改写成“悟了”。
   - `toggleLamp()`：开关灯；如果它正好奇，关灯会触发隐藏状态。
   - `scheduleIdle()`：10 秒没人理，自动执行一次“等一等”；如果“等一等”不会改变当前心情（犯困、悟了），就不计时。
   - `resetGame()`：清空图鉴、回到发呆、开灯。
   - `init()`：渲染第一帧、绑定按钮；文件末尾调用。

5. **`style.css`**
   - 顶部是颜色变量和字体；每一节有中文注释。
   - 像素方块大小由几个 CSS 变量控制：`--cat-px`、`--cushion-px`、`--prop-px`、`--moon-px`、`--px`。
   - 不同心情的身体动作、特效、主题色都由 `data-mood` 切换，不需要 JavaScript 直接改样式。
   - 亮灯 / 关灯由 `.scene.is-dark` 控制；窄屏样式在文件末尾。

## 想自由发挥？几个容易改的地方

- **改台词**：改 `REACTIONS` / `LINES` 里的句子。
- **改性格**：改 `TRANSITIONS`。比如把 `angry.pet` 从 `'daze'` 改成 `'angry'`，它就会“越摸越气”；页面会按新规则自动运行。
- **加一种心情**：
  1. 在 `MOODS` 里加一项（可选 `secret: true`）；
  2. 在 `CAT_ART` 里加一张 26 × 24 的字符画；
  3. 在 `ICON_ART` 里加一个图标；
  4. 在 `TRANSITIONS` 里加一行，并在其他心情的转移里引用它；
  5. 在 `REACTIONS` 里给它补上四个动作的台词；
  6. 如果它是普通心情，把它加进 `NORMAL_MOODS`。  
  进度条、图鉴卡片、转移表都会自动多出一格 / 一张 / 一行。
- **改像素画**：改 `CAT_ART` / `ICON_ART` / `PROP_ART`；一个字符就是一个方块。
- **改配色**：改 `COLORS`（像素画颜色）、`style.css` 顶部的 `:root` 变量，以及各个 `[data-mood]` 的主题色。
- **加存档**：这一版为了简单没有用 `localStorage`；可以把 `visited`、`currentMood`、`lampOn` 存起来，刷新后恢复。
- **加声音**：这一版没有音效；可以给按钮加很小的 Web Audio 提示音。
- **想更“课程作业”一点**：可以在页面上再加一个小面板，实时显示“当前状态 + 输入 → 下一状态”，或者做一个“自己设计状态机”的编辑器；现在的 `TRANSITIONS` 结构很适合直接接。

## 关于设计

- 为什么不是直接做一个“状态机演示器”？因为希望先好玩，再谈概念：先有一只看起来有脾气的小猫，有“摸它、喂它、戳它”的直觉，然后才会好奇“它为什么这样反应”。状态机在体验里，最后再用一张可展开的规则表把机制说清楚。
- 隐藏心情“悟了”是给玩家的一个“原来还有这一层”的小惊喜：它需要把“好奇”和“黑暗”两个输入组合起来，也顺便展示了状态机里的条件转移。
- 所有像素画都是字符画，页面里没有用任何图片素材（除了字体和 favicon）；所以想改造型、加状态、换配色都很直接。

## 我做过的检查

- 功能：六种心情的到达、所有动作转移、隐藏状态的两条触发路径、重置、直接点猫、点挂灯、自动等待、规则表的高亮与内容。
- 响应式：360 ～ 1280 像素之间多档宽度（含 500 / 501、560 等临界宽度）下无横向溢出；手机端规则表可完整显示。
- 运行：直接用 `file://` 打开，无控制台报错，不请求任何外部资源。

## 字体与素材

- 字体：[缝合像素字体 / Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font)，12px 比例版（简体中文）。SIL Open Font License 1.1；许可证见 `assets/FONT-LICENSE.txt` 与 `assets/font-licenses/`。
- 黑猫、图标、房间小物件：本页面手绘的字符画。
- 页面底部的小字标注了技术栈（原生 HTML / CSS / JavaScript，无第三方库）、字体及其开源许可；点击字体名可直接打开许可证文件。
- 预览截图：`assets/preview.png`（初始状态）；`assets/preview-zen.png`（隐藏状态，剧透注意）。
- 代码与像素画：原创，MIT 许可（© 2026 Windy），见 [LICENSE](LICENSE)。

## Credits and license

- **Code and pixel art** — original work by **Windy**, © 2026 Windy, released under the [MIT License](LICENSE). The black cat, icons, room props, effects, copy and page design were all made for this project. No third-party code, libraries, frameworks, images or icon sets are used. The only reused material is the font below.
- **Font** — [Fusion Pixel Font / 缝合像素字体](https://github.com/TakWolf/fusion-pixel-font), 12px proportional version (Simplified Chinese), by TakWolf, licensed under the **SIL Open Font License 1.1**. Font file: `assets/fusion-pixel-12px-zh_hans.woff2`. License texts: `assets/FONT-LICENSE.txt` (Fusion Pixel Font) and `assets/font-licenses/` (`ark-pixel/OFL.txt`, `cubic-11/OFL.txt`, `galmuri/LICENSE.txt`, covering the upstream fonts Fusion Pixel Font builds on).
- **Screenshots** — `assets/preview.png` and `assets/preview-zen.png` are screenshots of this project and are covered by the same MIT License as the code and pixel art.
- **Privacy** — no analytics, cookies, browser storage, external requests or third-party embeds; the page runs fully offline.
