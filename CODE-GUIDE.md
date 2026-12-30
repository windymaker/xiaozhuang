# 小状 · 代码逐段讲解

> 适合一边打开代码一边看。下面的行号以当前版本为准：
> `index.html` 275 行 · `style.css` 1901 行 · `sprites.js` 416 行 · `script.js` 565 行。
>
> 建议顺序：先看「一、全景」，再按 `sprites.js → index.html → script.js → style.css` 读；
> 最后看「六、三条执行路径」和「七、答辩问答」。
>
> 说明：为了讲解方便，文中的代码块是**摘录**，个别注释有增补/压缩；逻辑与源文件一致，精确内容以源文件为准。

---

## 一、全景：一行数据怎么变成一只猫

```text
用户点击 / 计时器到点 / 点灯
          │
          ▼
   doAction(动作) 或 toggleLamp()
          │
          ├─ 查 TRANSITIONS[现在的心情][动作] ──▶ 下一个心情
          ├─ 查 REACTIONS[现在的心情][动作]   ──▶ 这句台词
          ├─ 隐藏规则：暗处进入“好奇” → 改成“悟了”
          │
          ▼
   setMood(下一个心情, 台词)
          │
          ├─ 把新心情记进 visited（图鉴用）
          ├─ 更新 currentMood
          ├─ renderMood()  ──▶ 重画猫、现在的心情、进度、卡片、提示、规则表
          ├─ showSpeech / popCat / 解锁提示
          └─ scheduleIdle() ──▶ 重新开始 10 秒倒计时
          │
          ▼
   CSS：.scene[data-mood="…"] 决定动作、特效、主题色；.is-* 类决定卡片/灯/提示状态
```

三句话记住这个项目：

1. **规则在 `TRANSITIONS`**：小状怎么反应，全查这张表。
2. **所有换心情都走 `setMood()` → `renderMood()`**：界面是状态的“投影”，不手动东改一处西改一处。
3. **JS 只管数据和类名，长相交给 CSS**：`data-mood`、`is-dark`、`is-current` 这些属性/类名就是两者之间的暗号。

### 两种“记忆”，不要混淆

| 变量 | 是什么 | 谁在用 |
| --- | --- | --- |
| `currentMood` | 小状**当前的状态**，是它自己的全部“记忆” | `TRANSITIONS`、`REACTIONS`、所有判断 |
| `visited` | 页面用来收集图鉴、判断提示和弹窗的**外挂记录** | 提示、卡片、进度、toast；**不参与转移计算** |

也就是说：小状的下一步**只取决于** `currentMood` 和输入，不取决于 `visited` 里存了什么。这是“有限状态机”的关键；`visited` 只是给玩家看的收集进度。

### 四个文件

| 文件 | 角色 | 你在这里改什么 |
| --- | --- | --- |
| `sprites.js` | 像素画“数据” | 猫、图标、坐垫、盆栽、小鱼碗、调色板 |
| `index.html` | 页面结构 | 房间、面板、按钮、文案、挂载点 |
| `script.js` | 状态机与交互逻辑 | 心情、规则、台词、倒计时、灯、图鉴、特效 |
| `style.css` | 长相与动效 | 布局、像素风、动画、暗色房间、响应式 |

---

## 二、`sprites.js`（416 行）：把所有像素画当数据

这个文件没有一行逻辑，全是“字符画 + 颜色表”。

### 2.1 `COLORS`（10–33 行）

```js
const COLORS = {
  k: '#1c1628', // 黑毛
  y: '#ffd166', // 琥珀黄
  p: '#ff9eb5', // 粉
  c: '#f6e7c6', // 奶油色
  ...
};
```

- 左边是**一个字符**，右边是颜色值。
- 字符画里出现 `.` 时，`COLORS['.']` 是 `undefined`，渲染器就不给它涂色，等于透明。
- 改配色最直接的办法就是改这里；想加新颜色就加一行，例如 `z: '#abcdef'`，然后字符画里就能用 `z`。

### 2.2 `CAT_ART`（36–194 行）

六种心情各一张字符画，每张都是 **26 列 × 24 行**：

| 心情 | 起始行 |
| --- | --- |
| `daze` 发呆 | 37 |
| `happy` 开心 | 63 |
| `sleepy` 犯困 | 89 |
| `angry` 生气 | 115 |
| `curious` 好奇 | 141 |
| `zen` 悟了 | 167 |

例如发呆猫脸部附近的几行：

```js
'.....hkkyyykkkkyyykkh.....', // 眼睛第一行
'.....hkywyyykkywyyykh.....', // y=琥珀，w=眼神光
'.....hkyyddykkyyddykh.....', // d=瞳孔
'.....hkyyddykkyyddykh.....',
'.....hkkyyykkkkyyykkh.....',
'.....hppkkkkppkkkkpph.....', // p=腮红和鼻子
'.....hkkkkkcddckkkkkh.....', // c=嘴角，d=张开的嘴
'......hkkkkkcckkkkkh......', // 下巴
```

规律：

- 一行就是一个字符串；**每行长度必须相同**，否则渲染出来会错位。
- 一个字符 = 一个像素方块。
- `k` 是黑毛，`h` 是黑毛上的高光，`y/w/d` 拼出眼睛，`c` 拼出胸口的星形和白爪子，`p` 拼出耳朵、腮红和鼻子。
- 不同心情之间的差别主要在：耳朵（`sleepy` 用短耳朵）、眼睛、嘴、尾巴（`angry` 炸毛、`sleepy` 摊在地上）、胸口星星（`zen` 变成金色）。

### 2.3 `ICON_ART`（196–369 行）

所有图标都在这里，也是字符画：

| 图标 | 行 | 用在哪里 |
| --- | --- | --- |
| `paw` | 197 | “摸摸”按钮 |
| `fish` | 209 | “小鱼干”按钮 / 喂食时飘出的小鱼 |
| `pointer` | 218 | “戳一下”按钮 |
| `exclaim` | 231 | 戳一下时飘出的感叹号 |
| `hourglass` | 241 | “等一等”按钮 |
| `moon` | 252 | 关灯按钮 / 窗户里的月亮 |
| `sun` | 263 | 开灯按钮 |
| `heart` | 274 | “开心”图标 / 爱心特效 / 页脚 |
| `zzz` | 284 | “犯困”图标 / Zzz 特效 |
| `anger` | 293 | “生气”图标 / 青筋特效 |
| `question` | 304 | “好奇”图标 / 问号特效 |
| `star` | 315 | “悟了”图标 / 星星特效 |
| `dots` | 326 | “发呆”图标 / 省略号特效 |
| `check` | 332 | 图鉴卡片上的已收集对勾 |
| `minicat` | 340 | 页眉 logo、对话框名牌、favicon 来源 |
| `bulb` | 357 | 小提示旁的灯泡 |

### 2.4 `PROP_ART`（372–415 行）

| 道具 | 行 | 说明 |
| --- | --- | --- |
| `cushion` | 373 | 猫坐的紫红色坐垫，带金色滚边 |
| `plant` | 384 | 右侧的盆栽 |
| `bowl` | 404 | 左侧的小鱼碗，碗里露出一截鱼尾巴 |

### 2.5 为什么用字符画 + DOM 方块，而不是 Canvas？

- 字符画在代码里直接可读、可改；改一个字符就换一个像素，不用学绘图 API。
- 每个彩色像素是一个 `<span>`，它的尺寸由 CSS 的 `--px` 控制；所以同一张图可以按不同大小显示（大猫 7–10px/格，图标 2–4px/格）。
- 缺点是 DOM 节点多（大猫 26 × 24 = 624 个方块），但这个量级完全没问题。
- 如果以后要做逐像素操作或更大的画布，Canvas 会更合适；这里 DOM 方块和 CSS 动画配合更简单。

---

## 三、`index.html`（275 行）：结构、挂载点与暗号

HTML 不写“效果”，只搭骨架；大量元素是给 JavaScript 用的“挂载点”。

### 3.1 `<head>`（1–11 行）

- 字符集 `UTF-8`、视口 `viewport`、标题、描述、主题色。
- `favicon.png` 是当前文件夹里的像素猫小图标。
- 只引入一个 `style.css`；字体通过 CSS 的 `@font-face` 加载。

### 3.2 页头（15–28 行）

- 左侧：`brand` → 迷你猫（`data-icon="minicat"`）+ 标题“小状”+ 副标题。
- 右侧：`state-badge` 小牌子“有限状态机 · 6 种心情”。

### 3.3 左栏（33–164 行）

#### 像素房间 `#scene`（37–131 行）

```html
<div class="scene" id="scene" data-mood="daze">
```

- `data-mood="daze"`：JS 之后会把它改成当前心情；CSS 用它切换猫的动作、特效和主题色。
- 房间里的**装饰**（墙 `wall`、地板 `floor`、踢脚线 `baseboard`、窗 `window`、窗台 `window-sill`、光晕 `lamp-glow` / `floor-glow`、挂灯 `lamp`、道具 `prop-*`）基本都是 HTML + CSS 画的。
- 挂灯 `#lampVisual` 是一个真正的 `<button>`，点它也能开关灯（70–79 行）。
- 窗户里的月亮是像素画：`<div class="window-moon pixel-art" data-icon="moon"></div>`（59 行）；`data-icon` 会被 JS 扫描并画出来。
- 道具：`data-prop="bowl|plant|cushion"`（82–84 行），由 JS 从 `PROP_ART` 里取图。

#### 小状和特效（86–118 行）

```html
<div class="cat-area" id="catArea" title="摸摸小状">
  <div class="cat-bounce" id="catBounce">
    <div class="cat-pop" id="catPop">
      <div class="cat-art pixel-art" id="catArt"></div>
    </div>
  </div>
  <div class="fx-layer" id="fxLayer"> ...特效... </div>
</div>
```

- 三层包裹是故意的：
  - `cat-bounce`：给 CSS 做**不同心情的持续动作**（呼吸、跳、发抖、漂浮）。
  - `cat-pop`：做“每次换心情/动作时弹一下”的短动画。两层分开，动画的 `transform` 就不会互相覆盖。
  - `cat-art`：猫的字符画会被 JS 重画。
- `#catArea` 绑定了点击事件 → 等同于“摸摸”。
- `#fxLayer` 里是**随心情显示的特效**：省略号、爱心、Zzz、青筋+蒸汽、问号、星星。它们都带 `data-icon`，初始被画成像素图标；CSS 用 `.scene[data-mood="happy"] .fx-heart` 这种选择器控制哪组显示并播放动画。
- 现在浮层 `fx-layer` 也用于 JS 动态生成的“飘图标”（`spawnBurst`）。

#### 灯开关（120–130 行）

```html
<button class="lamp-btn" id="lampBtn" type="button" aria-label="关灯">
  <span class="lamp-btn-state when-on"> ...月亮图标 + 关灯... </span>
  <span class="lamp-btn-state when-off"> ...太阳图标 + 开灯... </span>
</button>
```

- 两套文案都在 DOM 里；CSS 根据 `.scene.is-dark` 决定显示哪套，JS 只负责切类名和更新 `aria-label`。

#### 对话框（133–141 行）

- 名牌 `nameplate`（迷你猫头像 + “小状”）。
- 台词 `#speech` 带 `aria-live="polite"`：内容变化时读屏器会读出来。
- 右下角的小三角 `▼` 纯装饰，做闪烁提示。

#### 互动按钮（143–161 行）

- 四个按钮都有 `data-action`：`pet` / `feed` / `poke` / `wait`。
- JS 一次性给所有 `.action-btn` 绑定点击，读取 `dataset.action`，再调用 `doAction(action)`；不需要写四个监听器。

### 3.4 右栏：它的小脑瓜（166–214 行）

- 外层 `#brainPanel` 也有 `data-mood="daze"`，用于让“现在的心情”卡片拿到主题色 `--mood-color`。
- “现在的心情”：`#nowIcon`、`#nowName`、`#nowCode`、`#nowDesc`。
- 收集进度：`#count` 文本 + `#progress` 容器（里面的格子由 JS 生成）。
- `#moodCards` 是空 `<ul>`，六张卡片全部由 JS 生成。
- 小提示：`#hintText`，文案由 JS 按收集情况更新。
- `#resetBtn` 重置按钮。

### 3.5 说明与规则表（217–249 行）

- `about` 区域是静态文字说明；其中 `rule-box` 用视觉化的方式写出“现在的心情 + 输入 → 下一个心情”。
- `<details class="brain-details">` 是折叠的“偷看脑回路”；里面的 `#transitionTable` 是空容器，由 JS 根据 `TRANSITIONS` 生成表格。
- `table-note` 写明了隐藏输入“关灯”的额外规则。

### 3.6 页脚、toast、noscript、脚本（251–274 行）

- 页脚：上面是一句收束的话；下面的 `.footer-small` 是技术栈 + 字体 + 许可说明，字体名是指向 `assets/FONT-LICENSE.txt` 的链接。
- `#toast` 是全局提示条，`role="status"` + `aria-live="polite"`，由 JS 控制显示/隐藏。
- `noscript` 是禁用 JavaScript 时的提示。
- 最后两行：

```html
<script src="sprites.js"></script>
<script src="script.js"></script>
```

顺序很重要：`sprites.js` 先定义好 `COLORS / CAT_ART / ICON_ART / PROP_ART`，`script.js` 才能直接用；脚本放在 `</body>` 前，因此运行时页面元素都已经存在，不需要 `DOMContentLoaded`。

### 3.7 HTML 挂载点 ↔ JS 对照表

| HTML 里的 id / 选择器 | JS 里的变量 | 作用 |
| --- | --- | --- |
| `#scene` | `scene` | 设置 `data-mood`、`is-dark` |
| `#catArt` | `catArt` | 每次渲染重画猫咪 |
| `#catPop` | `catPop` | 弹一下动画 |
| `#catArea` | `catArea` | 点击 = 摸摸 |
| `#fxLayer` | `fxLayer` | 动态飘图标放入这里 |
| `#brainPanel` | `brainPanel` | 同步 `data-mood` |
| `#nowIcon` / `#nowName` / `#nowCode` / `#nowDesc` | 同名 | 现在的心情 |
| `#count` / `#progress` | `countEl` / `progressEl` | 收集进度 |
| `#moodCards` | `moodCardsEl` | 生成心情卡片 |
| `#hintText` | `hintText` | 提示文案 |
| `#speech` | `speech` | 台词 |
| `#lampBtn` / `#lampVisual` | `lampBtn` / `lampVisual` | 开关灯 |
| `#resetBtn` | `resetBtn` | 重置 |
| `#toast` | `toast` | 解锁提示 |
| `#transitionTable` | `transitionTable` | 规则表 |
| `.action-btn` | `actionButtons` | 四个动作按钮 |

### 3.8 无障碍（顺手做到的）

- 装饰性像素画加 `aria-hidden="true"`，避免读屏器读一堆无意义的方块。
- 对话框和 toast 用 `aria-live="polite"`。
- 所有可点元素是原生 `<button>`，可以 Tab 聚焦、按空格/回车触发。
- 灯的按钮有 `aria-label`，JS 切换时同步成“关灯/开灯”。
- 动画遵循系统的“减少动态效果”设置（见 CSS 最后一节）。

---

## 四、`script.js`（565 行）：逐段 + 关键处逐行

### 4.1 数据区（10–168 行）

#### `MOODS`（12–50 行）

```js
const MOODS = {
  daze: { name: '发呆', code: 'DAZE', icon: 'dots', desc: '脑子里空空的，只有此刻。' },
  ...
  zen: { name: '悟了', code: 'ZEN', icon: 'star', desc: '原来，只要记住此刻就好。', secret: true },
};
```

- 键 `daze / happy / sleepy / angry / curious / zen` 是**心情 id**，同时用于 CSS 的 `data-mood`、规则表、`CAT_ART` 等。
- `icon` 是 `ICON_ART` 里的图标名。
- `secret: true` 让“悟了”在没解锁前显示为 `??? / SECRET`。
- `Object.keys(MOODS)` 的顺序就是卡片顺序和规则表行顺序（普通心情在前，隐藏心情在最后）。

`NORMAL_MOODS`（53 行）是前五种普通心情；集齐它们、但还没见过 `zen` 时，提示会给出隐藏线索。

#### `TRANSITIONS`（65–72 行）

```js
const TRANSITIONS = {
  daze:    { pet: 'happy',   feed: 'curious', poke: 'angry', wait: 'sleepy' },
  happy:   { pet: 'happy',   feed: 'sleepy',  poke: 'angry', wait: 'daze'   },
  sleepy:  { pet: 'daze',    feed: 'happy',   poke: 'angry', wait: 'sleepy' },
  angry:   { pet: 'daze',    feed: 'happy',   poke: 'angry', wait: 'daze'   },
  curious: { pet: 'happy',   feed: 'happy',   poke: 'angry', wait: 'daze'   },
  zen:     { pet: 'happy',   feed: 'zen',     poke: 'zen',   wait: 'zen'    },
};
```

读法：`TRANSITIONS[现在的心情][动作] = 下一个心情`。

- 行是状态，列是输入；`pet` 摸摸、`feed` 小鱼干、`poke` 戳一下、`wait` 等一等。
- 有些格子指向自己，就是“自环”：比如 `happy.pet = 'happy'`（开心时再摸还是开心），`sleepy.wait = 'sleepy'`（犯困时再等还是犯困，持续沉睡），`zen.feed = 'zen'`（悟了以后喂鱼干也还是悟了）。
- 隐藏规则**不在这张表里**（“关灯”不是四个动作之一），它在 `doAction` / `toggleLamp` 里作为额外条件出现。这样写是为了让表保持直观，同时灯光条件不会把表弄得很难读。

#### `REACTIONS`（76–113 行）

`REACTIONS[现在的心情][动作] = 台词`。

- 台词是按“动作发生前的心情 + 动作”查的，不是按“结果心情”查的。
- 因此同一对（心情, 动作）只有一句台词；即使动作结果是自环，也有对应台词（例如 `happy.pet`：“再摸一下，也不是不可以。”）。
- 如果动作触发了隐藏状态，台词会被 `LINES.hidden` 覆盖（见 `doAction`）。

#### `LINES`（116–124 行）

不跟四个动作绑定的台词：开场、重置、进入隐藏、关灯/开灯、悟了状态下开灯/关灯。

#### `ACTION_FX`（127–132 行）

动作 → 飘出来的小图标名：摸摸→爱心、小鱼干→鱼、戳一下→感叹号、等一等→省略号。

#### DOM 引用（134–155 行）

把 HTML 里所有需要操作的节点一次性取出来，之后直接用这些变量，避免每次重新查询。`actionButtons` 用 `querySelectorAll` 取一组按钮。

#### 状态变量与常量（157–168 行）

```js
let currentMood = 'daze';        // 小状现在的心情
let visited = new Set(['daze']); // 已经见过的心情（Set 自动去重）
let lampOn = true;               // 房间的灯亮着吗
let idleTimer = null;            // 10 秒自动换心情的计时器
let toastTimer = null;           // 顶部提示的隐藏计时器
let cardEls = {};                // { 心情id: 卡片元素 }
let tableRows = {};              // { 心情id: 表格行 }
const IDLE_DELAY = 10000;        // 10 秒
```

- `Set` 用来记录“见过哪些心情”，重复 add 同一个值不会重复；`visited.size` 就是收集数量。
- `cardEls` / `tableRows` 是“id → DOM 元素”的查找表，渲染时不用每次去 `querySelector`。
- `idleTimer` / `toastTimer` 保存计时器 id，方便用 `clearTimeout` 取消。
- 这些变量就是整个网页运行时的“状态”；只有 `currentMood` 和 `lampOn` 参与小状的行为决策。

### 4.2 像素画渲染（170–203 行）

#### `drawPixelArt(box, art)`（176–193 行）逐行

```js
function drawPixelArt(box, art) {
  box.classList.add('pixel-art');                                  // ①
  box.innerHTML = '';                                              // ②

  box.style.gridTemplateColumns =
    `repeat(${art[0].length}, var(--px, 4px))`;                    // ③

  for (const row of art) {                                         // ④
    for (const ch of row) {                                        // ⑤
      const pixel = document.createElement('span');                // ⑥
      const color = COLORS[ch];                                    // ⑦
      if (color) {                                                 // ⑧
        pixel.style.background = color;
      }
      box.appendChild(pixel);                                      // ⑨
    }
  }
}
```

1. 给容器加上 `.pixel-art`（对应 CSS 的 `display: grid`）。
2. 清空旧内容；**换心情时同一个容器会被重画**，必须先清掉之前的方块。
3. 设网格列数 = 字符画的列数（猫是 26 列）；每个格子的大小用 CSS 变量 `--px`，没设置时默认 4px。这样同一个渲染函数能画大猫、小图标和特效图标。
4. 外层循环遍历每一行。
5. 内层循环遍历这一行的每个字符。
6. 每个字符创建一个 `<span>`。
7. 去 `COLORS` 查字符对应的颜色；`.` 查不到，就是 `undefined`。
8. 有颜色才设置背景色；没有就保持透明。
9. 把方块塞进容器。

因为 CSS 里给子元素设了 `width: var(--px); height: var(--px)`，所以这里只需要建方块、涂色、按格子排好即可。

#### `renderStaticArt()`（196–203 行）

- 扫描页面中所有 `[data-icon]` 元素，用 `ICON_ART[el.dataset.icon]` 画图；扫描所有 `[data-prop]` 元素，用 `PROP_ART[...]` 画图。
- 它只在 `init()` 里调用一次，负责**静态图标**（按钮图标、窗月、页眉猫、特效图标等）。
- 动态生成的卡片图标不在这里画（那时还没有），而是在 `buildMoodCards()` 里单独调用 `drawPixelArt`。

### 4.3 生成页面上的小零件（205–277 行）

#### `buildProgress()`（210–217 行）

- 先清空 `#progress`；
- 按 `Object.keys(MOODS).length` 生成对应数量的 `.progress-seg` 小方格（当前是 6 个）；
- 以后加一种心情，进度条会自动多一格。

#### `buildMoodCards()`（220–245 行）

- 遍历 `MOODS`，每个心情生成一个 `<li class="mood-card" data-mood="id">`。
- 卡片里放：图标 `<span class="mood-icon">`、名字、英文代号、对勾 `<span class="mood-mark">`。
- 生成后立即画图标和对勾（因为它们是新节点，没被 `renderStaticArt` 扫到）。
- 把卡片存进 `cardEls[id]`，并设置 `data-mood`，供 CSS 给每张卡片不同的主题色。
- `data-icon`、`data-mood` 都是“给 CSS/JS 看的暗号”。

#### `buildTransitionTable()`（248–277 行）

- 定义一个 `actions` 小数组：键（`pet` 等）+ 显示名字（“摸摸”等）。
- 先拼表头，再按 `MOODS` 遍历每一行：行首是心情名，后面四格查 `TRANSITIONS[id][action.key]`，再翻译成 `MOODS[nextId].name`。
- 把拼好的 HTML 放进 `#transitionTable`。
- 再把生成的每一行按 `data-row-mood` 存进 `tableRows`，供后面高亮当前行用。
- 这里体现了“**同一份规则，生成界面**”：表格不是手写的，改 `TRANSITIONS` 后表格会自动变。

### 4.4 更新界面（279–367 行）

#### `getHintText()`（284–292 行）

优先级从高到低：

1. 已经见过 `zen`：显示“它想通了……”；
2. 前五种普通心情全都见过：提示“它好像还藏着一种心情……在它好奇的时候，关掉房间的灯试试。”；
3. 其他：默认玩法提示。

用到了 `visited.has()`、`NORMAL_MOODS.every(...)`、`Set` 的遍历。

#### `renderMood()`（295–341 行）：整个界面的“渲染函数”

只做一件事：**让所有 DOM 与 `currentMood`、`visited` 对齐**。分七步：

1. **告诉 CSS 当前心情**（299–300 行）：`scene.dataset.mood = currentMood`、`brainPanel.dataset.mood = currentMood`。  
   `data-mood` 在 CSS 里控制猫的动作、特效、主题色。
2. **重画猫**（303 行）：`drawPixelArt(catArt, CAT_ART[currentMood])`。
3. **更新“现在的心情”**（306–309 行）：图标、名字、英文代号、描述。
4. **更新进度**（312–316 行）：`countEl` 写“已见数 / 总数”；遍历进度格子，用 `classList.toggle('is-filled', index < visited.size)` 点亮前 N 格。  
   `toggle(类名, 条件)` 的第二参数是布尔值：条件真就加上，假就移除。
5. **更新六张卡片**（319–332 行）：
   - `is-visited`：见过（显示对勾）
   - `is-locked`：没见过（变暗、图标去色）
   - `is-current`：当前心情（边框/文字用主题色）
   - 隐藏心情未见时，名字显示 `???`，代号显示 `SECRET`。
6. **更新提示**（335 行）：调用 `getHintText()`。
7. **高亮规则表当前行**（338–340 行）：遍历 `tableRows`，只给 `id === currentMood` 的行加 `is-current-row`。

这个函数是幂等的：不管从哪来，只要状态确定了，重复调用都会得到一致的界面。

#### `showSpeech` / `popCat` / `showToast`（344–367 行）

```js
function showSpeech(text) {
  speech.textContent = text;
  speech.classList.remove('is-pop');
  void speech.offsetWidth;        // 触发一次重排，让动画能重新开始
  speech.classList.add('is-pop');
}
```

- 改台词后，先移掉动画类、强制浏览器重排（读一次 `offsetWidth`），再加回类，CSS 动画就会从头播放。`void` 只是表示“我故意不要这个返回值”。
- `popCat()` 同理，让猫弹一下。
- `showToast(text, special=false)`：
  - 先 `clearTimeout(toastTimer)`，避免上一条提示的隐藏计时器提前把这一条关掉；
  - 写文字，按 `special` 切换 `.is-special`（隐藏心情用金色样式）；
  - 加 `.is-show` 显示，2.4 秒后移除。

### 4.5 飘起来的小图标（369–399 行）

#### `spawnBurst(iconName, offset, delay)`（375–391 行）

- 如果传了 `delay`，用 `setTimeout` 延迟再调用自己（`celebrate()` 用它做星星依次出现）。
- 创建 `<span class="burst-icon">`，用 `left: calc(50% + offset)`、`top: 8%` 定位在猫头顶附近。
- 用 `drawPixelArt` 把图标画出来，追加到 `#fxLayer`。
- 动画结束时移除节点（`animationend`）；再加一个 1.3 秒的兜底定时器，防止某些情况下动画事件没触发。
- CSS 的 `.burst-icon` 定义了上飘淡出的 `burst-up` 动画。

#### `celebrate()`（394–399 行）

隐藏心情解锁时，用五个不同横向偏移的星星，按 90ms 间隔依次飘出。

### 4.6 核心：换心情（401–474 行）

#### `scheduleIdle()`（407–419 行）逐行

```js
function scheduleIdle() {
  clearTimeout(idleTimer);              // 取消上一次倒计时
  idleTimer = null;

  const next = TRANSITIONS[currentMood].wait;  // 如果现在“等一等”，下一状态是什么
  if (next === currentMood) {           // 自环：等一等也不变（犯困、悟了）
    return;                             // 就不用计时了
  }

  idleTimer = setTimeout(() => {
    doAction('wait', true);             // true = 这是定时器自动触发的
  }, IDLE_DELAY);
}
```

- 每次换心情、开关灯、重置、初始化后都会调用它，相当于“重新开始 10 秒无人操作计时”。
- 如果当前状态下 `wait` 是自环（`sleepy` 和 `zen`），就不设置定时器，避免无意义地反复触发。
- 时间也是输入：到点后自动执行一次 `wait` 动作。

#### `setMood(nextMood, line)`（422–449 行）逐行

```js
function setMood(nextMood, line) {
  const isNew = !visited.has(nextMood);   // 以前见过吗？
  visited.add(nextMood);                 // 记进图鉴
  currentMood = nextMood;                // 更新小状当前状态

  renderMood();                          // 界面全部按新状态刷新
  showSpeech(line);                      // 换台词
  popCat();                              // 猫弹一下

  if (isNew) {                           // 第一次见到
    const info = MOODS[nextMood];
    if (info.secret) {                   // 隐藏心情
      showToast(`★ 隐藏心情解锁：${info.name}`, true);
      celebrate();                       // 星星
    } else {
      showToast(`★ 解锁新心情：${info.name}`);
    }

    const card = cardEls[nextMood];      // 卡片弹一下
    card.classList.remove('is-new');
    void card.offsetWidth;
    card.classList.add('is-new');
    setTimeout(() => card.classList.remove('is-new'), 800);
  }

  scheduleIdle();                        // 重新开始无人操作倒计时
}
```

要点：

- 先记录 `isNew`，再 `visited.add`，否则就判断不出“新”了。
- 只有这里是真正修改 `currentMood` 的地方（重置函数除外），所以“所有状态变化都经过这里”。
- 顺序：更新状态 → 刷新 DOM → 台词/动画 → 新解锁反馈 → 重新计时。
- 新解锁的卡片的 `is-new` 动画通过“移除类 → 读 offsetWidth → 加类”重新触发。

#### `doAction(action, isAuto = false)`（452–474 行）逐行

```js
function doAction(action, isAuto = false) {
  const before = currentMood;                               // 动作发生前的心情
  let next = TRANSITIONS[before][action] || before;         // 查表
  let line = REACTIONS[before][action];                     // 查台词

  // 隐藏规则：房间暗着的时候，它一进入“好奇”，就会直接变成“悟了”
  if (next === 'curious' && !lampOn) {
    next = 'zen';
  }

  // 从别的心情进入“悟了”时，换一句特别的话
  if (next === 'zen' && before !== 'zen') {
    line = LINES.hidden;
  }

  setMood(next, line);                                      // 切换并刷新

  if (!isAuto) {                                            // 手动点击才飘图标
    const offset = Math.round(Math.random() * 36 - 18);     // -18 ~ 18 的随机偏移
    spawnBurst(ACTION_FX[action], offset);
  }
}
```

逐行解释：

- `before` 保存旧状态，后面查表和判断“是不是从别的心情进入悟了”都要用。
- `TRANSITIONS[before][action] || before`：正常查表；加 `|| before` 是防御性写法，万一动作名写错，就保持原状态不崩溃。
- `REACTIONS[before][action]` 取台词（也是按“旧心情 + 动作”查）。
- 隐藏规则：如果“原本要去好奇”但房间是暗的，就把目标改成 `zen`。这处理了“关着灯让它变好奇”的情况。
- 如果目标是从其他心情进入 `zen`，用特别的隐藏台词；如果本来就在 `zen`（例如再喂小鱼干），保留 `REACTIONS.zen` 里的台词。
- 调用 `setMood` 完成状态切换和全部界面刷新。
- 非自动触发时，随机左右偏移飘一个小图标；自动等待不飘图标，避免打扰。

### 4.7 开关灯（476–507 行）

#### `renderLamp()`（480–486 行）

- 根据 `lampOn` 给 `#scene` 切换 `.is-dark` 类（CSS 据此把房间调暗、隐藏灯光光晕、调暗道具、强化月光等）。
- 同步两个灯控按钮的 `aria-label`（“关灯”/“开灯”）。按钮上显示哪套文字由 CSS 负责。

#### `toggleLamp()`（488–507 行）逐行

```js
function toggleLamp() {
  lampOn = !lampOn;                       // 翻转
  renderLamp();                           // 更新场景和按钮

  // 关灯时，如果它正好奇，就会进入隐藏的“悟了”
  if (!lampOn && currentMood === 'curious') {
    setMood('zen', LINES.hidden);
    return;
  }

  // 其他情况下，灯只是灯，心情不变
  let line = lampOn ? LINES.lampOn : LINES.lampOff;
  if (currentMood === 'zen') {
    line = lampOn ? LINES.zenLight : LINES.zenDark;
  }

  showSpeech(line);
  popCat();
  scheduleIdle();
}
```

- 先翻转再渲染，所以条件里用的是新状态。
- 两种隐藏触发路径之一：**它已经好奇，关灯** → 直接 `setMood('zen', ...)`，`return` 不再走普通流程。
- 其他情况：选一句“开灯/关灯”台词（在 `zen` 下用专属台词），换台词、弹一下、重新计时，心情不变。
- 另一条隐藏路径在 `doAction` 里：**灯已经关着，再让它变好奇**。

### 4.8 重置（509–527 行）

```js
function resetGame() {
  clearTimeout(idleTimer);
  clearTimeout(toastTimer);
  toast.classList.remove('is-show');

  currentMood = 'daze';
  visited = new Set(['daze']);
  lampOn = true;

  renderLamp();
  renderMood();
  showSpeech(LINES.reset);
  popCat();
  scheduleIdle();
}
```

- 先清掉两个计时器并关闭正在显示的提示。
- 重置三个状态：心情、收集记录、灯；注意 `visited` 是重新赋值为新的 `Set`，不是 `.clear()`（两种都行，这里是换新对象）。
- 重新渲染全部界面，说重置台词、弹一下、开始新计时。
- 重置不刷新页面，所以 `cardEls`、`tableRows` 等仍可复用。

### 4.9 启动 `init()`（533–565 行）逐行

```js
function init() {
  renderStaticArt();        // 1. 画所有静态像素画（按钮、图标、道具、特效）
  buildProgress();          // 2. 生成进度条格子
  buildMoodCards();         // 3. 生成六张心情卡片
  buildTransitionTable();   // 4. 生成规则表
  renderLamp();             // 5. 应用初始灯状态
  renderMood();             // 6. 画第一帧（猫 + 图鉴 + 提示 + 表格高亮）
  showSpeech(LINES.start);  // 7. 开场台词
  scheduleIdle();           // 8. 开始第一次 10 秒倒计时

  actionButtons.forEach((button) => {
    button.addEventListener('click', () => doAction(button.dataset.action));
  });
  lampBtn.addEventListener('click', toggleLamp);
  lampVisual.addEventListener('click', toggleLamp);
  resetBtn.addEventListener('click', resetGame);
  catArea.addEventListener('click', () => doAction('pet'));
}

init();
```

- 顺序不能乱：`buildMoodCards` / `buildTransitionTable` 要先建好卡片和表格行，`renderMood` 才能给它们加类、找行；`renderStaticArt` 要先用静态像素画填满页面。
- 事件只绑一次：按钮触发 `doAction(dataset.action)`；两个灯控都触发 `toggleLamp`；重置按钮触发 `resetGame`；点猫等于 `pet`。
- 最后一行直接调用 `init()` 启动。

### 4.10 调用关系速查

```text
init()
 ├─ renderStaticArt() ── drawPixelArt()
 ├─ buildProgress()
 ├─ buildMoodCards() ── drawPixelArt()
 ├─ buildTransitionTable()
 ├─ renderLamp()
 ├─ renderMood() ── drawPixelArt() / getHintText()
 ├─ showSpeech() / popCat()
 ├─ scheduleIdle() ──⏱ 10s ──▶ doAction('wait', true)
 └─ 绑定事件
       ├─ 动作按钮 ── doAction() ── setMood() ── renderMood() / showToast() / celebrate() / scheduleIdle()
       ├─ 挂灯/灯按钮 ── toggleLamp() ── setMood() 或 showSpeech()/scheduleIdle()
       ├─ 重置 ── resetGame()
       └─ 点猫 ── doAction('pet')
```

---

## 五、`style.css`（1901 行）：按节理解，不用背

CSS 看起来很长，主要是像素美术和位置微调。先掌握三个机制，再按注释小节查即可。

### 5.1 三个核心机制

1. **CSS 变量（自定义属性）**
   - 颜色：`--cream`、`--amber`、`--panel` 等，定义在 `:root`（约 24–47 行）。
   - 每只猫/房间的像素大小：`--cat-px`、`--cushion-px`、`--prop-px`、`--moon-px`，定义在 `.scene`（201–222 行），在不同屏幕宽度下改这几个变量就能整体缩放像素画。
   - 心情主题色：`[data-mood="happy"] { --mood-color: #ff9eb5; }` 等（50–56 行）。任何带 `data-mood` 的元素都能读 `var(--mood-color)`；现在的心情卡片、当前卡片边框、代号都用它。
2. **`data-*` 属性选择器**
   - `.scene[data-mood="happy"] .cat-bounce { animation: cat-hop ... }`：JS 只改 `scene.dataset.mood`，对应的动作/特效自动生效。
   - `.scene[data-mood="sleepy"] .fx-zzz { ... }`：特效元素始终在 DOM 里，只有匹配心情时才显示/播放。
3. **状态类名**
   - `.scene.is-dark`：关灯后的房间
   - `.mood-card.is-visited / .is-locked / .is-current / .is-new`
   - `.progress-seg.is-filled`
   - `.speech.is-pop`、`.cat-pop.is-pop`、`.toast.is-show / .is-special`
   - 这些类名都由 JS 按状态增删，CSS 只负责表现。

### 5.2 九个章节

| 章节 | 行号 | 内容 |
| --- | --- | --- |
| 1. 字体与颜色变量 | 15–56 | `@font-face`、`:root` 颜色、字体、心情主题色 |
| 2. 基础排版、页头 | 58–173 | 重置样式、背景点阵、标题、页头、右侧小牌子 |
| 3. 主布局 | 174–199 | `.layout` 两栏网格、左右栏、通用 `.panel` 像素边框 |
| 4. 像素房间 | 200–804 | 场景、墙地、窗、灯、光晕、道具、小状、动作、特效 |
| 5. 对话框与按钮 | 805–917 | 纸色对话框、名牌、台词、箭头、四个动作按钮 |
| 6. 右侧图鉴 | 918–1224 | 现在的心情、进度、卡片、提示、重置 |
| 7. 说明与页脚 | 1225–1473 | 说明排版、规则框、折叠面板、规则表、页脚与许可 |
| 8. 提示条与动画 | 1474–1616 | `toast` 和所有 `@keyframes` |
| 9. 响应式与减少动效 | 1617–1901 | 1040 / 920 / 700 / 560 / 500 断点，以及 `prefers-reduced-motion` |

### 5.3 像素房间（200–804 行）重点

- `.scene`（201）：`position: relative` + `aspect-ratio: 4/3` + `overflow: hidden` + `isolation: isolate`。所有房间元素都在里面用 `position: absolute` + 百分比坐标定位；`overflow: hidden` 让光晕和溢出部分被裁掉；`isolation` 让 z-index 只在场景内部比较。
- 房间的层级靠 `z-index`：墙/地板 0 → 窗/踢脚线 1（窗台在 2）→ 光晕 2 → 道具 3 → 挂灯 4 → 小状 5 → 灯按钮 8。可以对照各块 CSS 的 `z-index` 看。
- **墙和地板**：用 `background-color` + 半透明渐变条纹做出像素纹理；颜色来自 `--wall` / `--floor` / `--baseboard`，关灯时 `.scene.is-dark` 改这三个变量，所以房间整体自然变暗。
- **窗**：`window` 用 border 做木框、`::before/::after` 做十字窗格；`window-sky` 用硬分段渐变做夜空；`window-moon` 是像素画；`skyline` 用 `clip-path` 的阶梯多边形做屋顶剪影；小星星是带闪烁动画的小方块。
- **灯**：`lamp` 是按钮；`lamp-cord` 线、四行 `.shade-row` 从窄到宽拼成像素灯罩、`lamp-bulb` 灯泡。灯光氛围来自 `.lamp-glow`（大圆形径向渐变）和 `.floor-glow`（地面椭圆光斑）；关灯时它们的 `opacity` 变 0。
- **挂灯按钮**：用 `.scene.is-dark .when-on / .when-off` 切换两套 DOM 的显示。
- **道具**：`.prop-*` 用 `--px` 设大小、用 `left/right/bottom` 定位；关灯时用 `filter: brightness(...) saturate(...)` 整体压暗。
- **小状**：
  - `.cat-area` 定位在房间下方居中；`::before` 是“悟了”时出现的金色光晕。
  - `.cat-art` 的 `--px: var(--cat-px)` 控制方块大小。
  - `.cat-bounce` 用六条 `[data-mood]` 规则挂不同的持续动画（`cat-breathe / cat-hop / cat-doze / cat-shake / cat-peek / cat-float`）。
  - `.cat-pop.is-pop` 负责“弹一下”。
- **特效**：`.fx` 默认 `opacity: 0`；每个特效的位置、大小、延时由自己的类（如 `.fh1`、`.fz2`）设；只有匹配心情时才有 `animation`，因此只有当前心情的特效会显示。`fx-steam` 是纯 CSS 小方块，不是字符画。
- **飘图标**：`.burst-icon` 是绝对定位 + `animation: burst-up 1s ease-out forwards`；`forwards` 让动画停在结束状态，之后 JS 把节点删掉。

### 5.4 对话框与按钮（805–917 行）

- 对话框用奶油纸色 + 深色粗边 + 硬阴影，像复古 RPG 对话框；名牌用绝对定位压在左上角。
- 按钮用 `--accent` 变量区分动作颜色（粉/琥珀/珊瑚/蓝紫）；`hover` 上移 2px、`active` 下压 3px，配合硬阴影产生“按下去”的像素按钮手感。
- `.action-icon { --px: 3px; }` 控制按钮图标大小。

### 5.5 图鉴与页脚（918–1473 行）

- `.brain-panel` 是纵向弹性布局；`.now-card::before` 用 `var(--mood-color)` 做左侧色条。
- 进度条、卡片状态、提示框、重置按钮都按语义类名组织；卡片当前状态/锁定状态/已收集状态的区别都在 1075–1162 行附近。
- 规则表：`tr.is-current-row` 用左侧 4px 琥珀色内阴影 + 高亮底色标出当前心情。
- 页脚：上一行是 tagline，下面 `.footer-small` 用 flex 换行，放“技术 / 字体 / 像素画”三条，窄屏自动换行；字体名链接到许可证文件。

### 5.6 动画（1474–1616 行）

- 猫的持续动画：`cat-breathe`（呼吸）、`cat-hop`（跳）、`cat-doze`（打盹下沉）、`cat-shake`（左右抖）、`cat-peek`（好奇探头）、`cat-float`（漂浮）。
- 操作反馈：`cat-pop`（弹）、`speech-pop`（台词弹）、`card-pop`（卡片弹）。
- 特效：`fx-dots`、`fx-float`、`fx-zzz`、`fx-anger`、`fx-steam`、`fx-question`、`fx-star`。
- 飘图标：`burst-up`；星星/窗星/省略号还有单独的闪烁动画。
- 有些动画特意用 `steps(2)` / `steps(3)`，是为了保留像素感，而不是平滑过渡。

### 5.7 响应式（1617–1901 行）

- `max-width: 1040px`：两栏保留，侧栏变窄，猫/坐垫/道具/月亮像素尺寸变小。
- `max-width: 920px`：改单栏；恢复较大的像素尺寸；卡片变三列；说明区变单栏。
- `max-width: 700px`：页面内边距变小、标题缩小、猫缩到 8px/格。
- `max-width: 560px`：动作按钮变 2×2；猫 7px/格；窗、灯、灯按钮、字号等整体缩小；卡片回到两列；说明区更紧凑。
- `max-width: 500px`：场景改成 1:1 正方形，给竖屏更多高度。
- `prefers-reduced-motion: reduce`：把所有动画/过渡压到约 0，照顾对动效敏感的用户；功能逻辑仍然正常（测试过）。

---

## 六、三条执行路径（把代码串起来）

### 6.1 普通动作：发呆时“戳一下”

1. 点“戳一下”按钮 → `init()` 里绑的监听器 → `doAction('poke')`（`script.js:452`）。
2. `before = 'daze'`；`next = TRANSITIONS.daze.poke = 'angry'`；`line = REACTIONS.daze.poke`。
3. 不满足“暗处好奇”和“进入悟了”，直接 `setMood('angry', line)`（422）。
4. `isNew = true` → `visited.add('angry')` → `currentMood = 'angry'`。
5. `renderMood()`：
   - `scene.dataset.mood = 'angry'`
   - 换上 `CAT_ART.angry`
   - 现在的心情改为“生气 / ANGRY / 毛都炸起来了！”
   - 进度变 2/6，前两格亮
   - 生气卡片加 `.is-visited`、`.is-current`、当前卡片名字变珊瑚色
   - 提示不变（还没集齐 5 个）
   - 规则表“生气”行高亮
6. `showSpeech()` 显示生气台词；`popCat()` 让猫弹一下。
7. 新解锁：`showToast('★ 解锁新心情：生气')`，生气卡片播 `is-new` 动画。
8. `scheduleIdle()`：生气状态“等一等”会变回发呆，所以设置 10 秒计时。
9. 非自动：`spawnBurst('exclaim', 随机偏移)` 飘出感叹号。
10. CSS 看到 `data-mood="angry"`：猫换炸毛图、左右抖、青筋+蒸汽出现；按钮/图鉴边框自然变色。

### 6.2 自动等待：放置 10 秒

1. 任意一次进入状态都会 `scheduleIdle()`；如果当前状态的 `wait` 不是自环，就 `setTimeout(..., 10000)`。
2. 10 秒到 → `doAction('wait', true)`（`isAuto = true`）。
3. 查表，例如 `daze.wait = 'sleepy'`；`line = REACTIONS.daze.wait`。
4. `setMood('sleepy', line)`：解锁“犯困”、换猫、台词“它慢慢打起了瞌睡……”，并重新 `scheduleIdle()`。
5. 进入 `sleepy` 后，`TRANSITIONS.sleepy.wait === 'sleepy'`，`scheduleIdle()` 直接返回，不会再自动变；需要玩家互动才会离开。
6. 因为 `isAuto = true`，不会飘动作图标。

### 6.3 隐藏状态“悟了”的两条路径

**路径 A：先好奇，再关灯**

1. 灯亮着，小状是 `curious`。
2. 点关灯（挂灯或右上角按钮）→ `toggleLamp()`（488）：
   - `lampOn` 变 `false`，`renderLamp()` 给场景加 `.is-dark`；
   - 条件 `!lampOn && currentMood === 'curious'` 成立；
   - `setMood('zen', LINES.hidden)`，然后 `return`。
3. `setMood` 解锁隐藏心情：toast 变成“隐藏心情解锁：悟了”，`celebrate()` 撒星星；`renderMood()` 让 `data-mood="zen"`，CSS 播放金色光晕和星眼动作。
4. 因为 `zen.wait === 'zen'`，不会再自动换心情；只有“摸摸”会让它回到开心，或重置。

**路径 B：先关灯，再让它好奇**

1. 灯是关的（`lampOn = false`），小状是 `daze`。
2. 点“小鱼干” → `doAction('feed')`：
   - 查表得 `next = 'curious'`；
   - 隐藏规则 `if (next === 'curious' && !lampOn) next = 'zen'` 生效；
   - 因为目标从别的心情进入 `zen`，台词换成 `LINES.hidden`；
   - 之后和路径 A 一样。
3. 这解释了为什么两个地方都有判断：输入可能是动作，也可能是灯；两种先后顺序都要能触发。

### 6.4 重置与点猫

- 点“重新认识它” → `resetGame()`：清理计时器、隐藏 toast、重置三个状态、重画全部界面、说重置台词、重新计时。页面不会重新加载。
- 点猫身（`#catArea`）→ `doAction('pet')`；和点击“摸摸”按钮走同一条路径。也就是说，猫本身是一个“快捷摸摸键”。

---

## 七、答辩 / 讲解时可能会被问到

**Q1：状态机体现在哪里？**
状态集合是 6 种心情；输入是四个动作 + 时间（自动 wait）+ 灯光（dark/light）；转移由 `TRANSITIONS` 表决定，另有两个隐藏守卫规则（暗处进入好奇 → 悟了）。初始状态是 `daze`，每一步只根据“当前状态 + 输入”决定下一个状态，输出（台词/动画/特效）也由当前状态与输入决定。所以它是一个带输出的有限状态机（Mealy 型）。

**Q2：它的“记忆”是什么？**
`currentMood` 一个变量。它记不住更早发生过什么；当前状态就是它全部的“过去”。页面里的 `visited` 只是图鉴收集记录，不参与小状的行为判断。

**Q3：`visited` 不会让状态变无限吗？**
不会。小状的转移函数里根本没有读 `visited`：`doAction` 只读 `currentMood`、`lampOn` 和输入。`visited` 只影响提示、图鉴、toast。如果把“见过哪些心情”也纳入行为，系统可以看作带额外记忆位的扩展状态机；当前设计刻意没有这么做，所以小状的行为始终只由 6 个状态 + 当前输入决定。

**Q4：为什么同一个“摸摸”结果不一样？**
因为转移函数有两个参数：`TRANSITIONS[现在的心情][动作]`；台词表也是 `REACTIONS[现在的心情][动作]`。例如 `daze.pet = happy`，而 `sleepy.pet = daze`、`angry.pet = daze`。

**Q5：隐藏状态怎么实现？为什么不在转移表里？**
“灯”不是四个动作之一，而且是条件式的：只有“暗 + 好奇”才触发。实现上分两处处理（动作时、关灯时），让主表保持四列、直观易读。要写成表也可以，相当于把 `dark/light` 也当作输入列，或在表外加守卫条件。

**Q6：时间是输入，怎么实现？**
`scheduleIdle()` 在每次状态变化后起一个 10 秒定时器；到点调用 `doAction('wait', true)`。如果当前状态的 `wait` 是自环（犯困、悟了），就不设计时器。任何互动都会重置计时。

**Q7：为什么不用框架？**
页面状态不复杂、只有一个页面；用原生 DOM 反而更容易看清“查表 → 改状态 → 刷新界面”的过程，也符合课程里“理解底层”的目标。代码用函数和普通对象组织，没有构建步骤，双击就能打开。

**Q8：为什么不用 Canvas？**
这里需要的是“整块像素画随状态切换 + CSS 动画/布局”，用字符画转 DOM 方块最直观，也方便按 CSS 变量缩放。Canvas 更适合逐像素处理（比如隐写），不是这个场景的必需品。

**Q9：为什么代码比较好读？**
- 数据与逻辑分开：`sprites.js` 只有图画，`TRANSITIONS` 只有规则；
- 所有界面更新集中在一个 `renderMood()`；
- 事件→动作→查表→换状态→渲染，路径单一；
- 加心情只需要在几个字典里各加一份，进度条/卡片/表格自动适配；
- 大量中文注释，命名直白；`README` 和本文件给出改法。

**Q10：如果现在要加一种心情，怎么做？**
1. `MOODS` 加一项；2. `CAT_ART` 加 26×24 字符画；3. `ICON_ART` 加图标；4. `TRANSITIONS` 加一行，并在其他心情中引用它；5. `REACTIONS` 加四句台词；6. 如果是普通心情，加进 `NORMAL_MOODS`。进度条、图鉴卡片、转移表会自动适配；如果想要专属的身体动作或飘浮特效，需要在 HTML / CSS / `ACTION_FX` 里另外补。

**Q11：哪里最容易改坏？**
- 字符画每行长度不一致 → 图案错位；`script.js` 的 `drawPixelArt` 假定每行等长。
- 改 HTML 的 id 但没改 JS 引用；或给动作按钮换了 `data-action` 值，但 `TRANSITIONS`/`REACTIONS`/`ACTION_FX` 里没有对应键。
- 加了心情但忘记在 `TRANSITIONS` 各行的四个动作里都写目标 → 查表时得到 `undefined`，`doAction` 的 `|| before` 会兜底保持原状态，所以要检查。
- 改 `CAT_ART` 的列数时，记得 `--px` 和场景里的位置可能需要重新调。

**Q12：没有做的部分（可扩展方向）？**
无音效、无存档（可加 `localStorage` 记住 `visited` / `currentMood`）、无后端、没有“自己编辑状态机”的界面。当前把 `TRANSITIONS` / `REACTIONS` 写成普通对象，就是为了将来接可视化编辑器或存档时比较容易。

---

## 八、常见问题：这些写法是什么意思？

- **`el.dataset.mood` 是什么？** 它对应 HTML 的 `data-mood` 属性；`dataset.rowMood` 对应 `data-row-mood`（连字符转驼峰）。读写它就是读写 `data-*`。
- **`classList.toggle('is-x', condition)`**：第二个参数是“强制开关”；条件为真则加类，为假则删类。
- **`void el.offsetWidth` 是什么？** 读取布局属性会强制浏览器立即重排；配合“先删动画类、再加回”可以重新播放 CSS 动画。`void` 只是丢弃返回值。
- **为什么脚本放在 `</body>` 前？** 此时页面节点已存在；`script.js` 可以立刻 `getElementById`，也不用等 `DOMContentLoaded`。`sprites.js` 必须先于 `script.js` 加载，因为后者用到了前者定义的常量。
- **为什么 `init()` 里先建卡片再 `renderMood()`？** `renderMood()` 会访问 `cardEls[id]` 和 `tableRows[id]`，所以必须先生成它们；`buildMoodCards` / `buildTransitionTable` 里的 `drawPixelArt` 负责各自的图标。
- **为什么 `drawPixelArt` 里 `if (color)`？** `.` 没有颜色，留空就是透明；透明像素让背景透出来（头部轮廓、尾巴间隙都依赖这个）。
- **为什么状态更新用 `textContent`，卡片生成用 `innerHTML`？** 文本更新用 `textContent` 最简单、也避免注入问题；卡片模板是固定字符串 + 本地数据，用 `innerHTML` 写起来更短。
- **为什么 `showToast` 要 `clearTimeout`？** 快速连续解锁两个心情时，旧计时器可能提前把新提示关掉；先清掉旧计时器。
- **`spawnBurst` 为什么既监听 `animationend` 又 `setTimeout`？** 动画结束时清理节点是最准的；再用 1.3 秒兜底，防止“减少动态效果”等情况下动画事件不触发导致节点残留。
- **`is-dark` 与 `data-mood` 为什么是两套属性？** `data-mood` 是心情（6 选 1），`is-dark` 是灯（开/关），两个维度相互独立；心情和灯可以自由组合（如“生气 + 关灯”）。

---

## 九、行号速查

- `script.js`
  - 数据：`MOODS` 12 · `NORMAL_MOODS` 53 · `TRANSITIONS` 65 · `REACTIONS` 76 · `LINES` 116 · `ACTION_FX` 127
  - 变量：159–168
  - 渲染：`drawPixelArt` 176 · `renderStaticArt` 196 · `buildProgress` 210 · `buildMoodCards` 220 · `buildTransitionTable` 248
  - 界面：`getHintText` 284 · `renderMood` 295 · `showSpeech` 344 · `popCat` 352 · `showToast` 359
  - 特效：`spawnBurst` 375 · `celebrate` 394
  - 核心：`scheduleIdle` 407 · `setMood` 422 · `doAction` 452
  - 其他：`renderLamp` 480 · `toggleLamp` 488 · `resetGame` 513 · `init` 533 · `init()` 565
- `sprites.js`：`COLORS` 10 · `CAT_ART` 36（daze 37 / happy 63 / sleepy 89 / angry 115 / curious 141 / zen 167）· `ICON_ART` 196 · `PROP_ART` 372
- `style.css`：字体变量 15 · 基础/页头 58 · 布局 174 · 房间 200 · 对话框按钮 805 · 图鉴 918 · 说明页脚 1225 · toast/动画 1474 · 响应式 1617 · 减少动效 1892
- `index.html`：页头 15 · 左栏 33 · 房间 36 · 对话框 133 · 按钮 143 · 右栏 166 · 说明 217 · 页脚 251 · toast/脚本 265–273

> 如果之后改了代码，行号会变化；以函数名/选择器名为准即可。
