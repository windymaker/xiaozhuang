// ============================================================
// 小状 · 状态机逻辑
//
// 这个文件只做三件事：
//   1. 认识心情和规则（下面两张表）
//   2. 把当前心情画到页面上
//   3. 按钮被按下时，按规则换心情
// ============================================================

// ---------- 一、六种心情的资料 ----------
// icon 是 sprites.js 里的图标名字
const MOODS = {
  daze: {
    name: '发呆',
    code: 'DAZE',
    icon: 'dots',
    desc: '脑子里空空的，只有此刻。',
  },
  happy: {
    name: '开心',
    code: 'HAPPY',
    icon: 'heart',
    desc: '尾巴尖都像在冒泡泡。',
  },
  sleepy: {
    name: '犯困',
    code: 'SLEEPY',
    icon: 'zzz',
    desc: '眼皮越来越重……',
  },
  angry: {
    name: '生气',
    code: 'ANGRY',
    icon: 'anger',
    desc: '毛都炸起来了！',
  },
  curious: {
    name: '好奇',
    code: 'CURIOUS',
    icon: 'question',
    desc: '咦，那是什么？',
  },
  zen: {
    name: '悟了',
    code: 'ZEN',
    icon: 'star',
    desc: '原来，只要记住此刻就好。',
    secret: true, // 这是隐藏的第 6 种心情
  },
};

// 前五种是普通心情，集齐它们之后，提示会告诉你隐藏心情的线索
const NORMAL_MOODS = ['daze', 'happy', 'sleepy', 'angry', 'curious'];

// ---------- 二、状态转移表 ----------
// 读法：TRANSITIONS[现在的心情][动作] = 下一个心情
//
// 动作有四个：
//   pet  摸摸
//   feed 小鱼干
//   poke 戳一下
//   wait 等一等
//
// 这张表就是小状全部的“性格”。改一改，它就会变成另一只猫。
const TRANSITIONS = {
  daze:    { pet: 'happy',   feed: 'curious', poke: 'angry', wait: 'sleepy' },
  happy:   { pet: 'happy',   feed: 'sleepy',  poke: 'angry', wait: 'daze'   },
  sleepy:  { pet: 'daze',    feed: 'happy',   poke: 'angry', wait: 'sleepy' },
  angry:   { pet: 'daze',    feed: 'happy',   poke: 'angry', wait: 'daze'   },
  curious: { pet: 'happy',   feed: 'happy',   poke: 'angry', wait: 'daze'   },
  zen:     { pet: 'happy',   feed: 'zen',     poke: 'zen',   wait: 'zen'    },
};

// ---------- 三、小状会说的话 ----------
// REACTIONS[现在的心情][动作] = 做完动作后，小状说的话
const REACTIONS = {
  daze: {
    pet: '呼噜呼噜……（它眯起眼睛，往你手心里蹭）',
    feed: '咦？（它闻到了小鱼干的味道，凑了过来）',
    poke: '……？（它被戳得晃了一下，炸起了毛）',
    wait: '（没人理它，它慢慢打起了瞌睡……）',
  },
  happy: {
    pet: '再摸一下，也不是不可以。',
    feed: '吃饱了……好困……',
    poke: '喵！玩过头了！（它气鼓鼓地缩成一团）',
    wait: '（它自己待了一会儿，又发起呆来。）',
  },
  sleepy: {
    pet: '唔……（被摸醒了，迷迷糊糊地发呆）',
    feed: '小鱼干！（它一闻到味道，立刻清醒了）',
    poke: '喵——！（被戳醒了，起床气很大）',
    wait: '（它睡得更沉了，还打起了小呼噜。）',
  },
  angry: {
    pet: '哼……（被顺了顺毛，好像没那么气了）',
    feed: '……好吧，小鱼干可以原谅一切。',
    poke: '还戳！（它把尾巴拍得啪啪响）',
    wait: '（过了一会儿，它的气慢慢消了。）',
  },
  curious: {
    pet: '（它回过神，开心地蹭了蹭你）',
    feed: '原来是吃的！（它高兴地扑向小鱼干）',
    poke: '喵！（它被戳得往后一缩，生气了）',
    wait: '（它看了一会儿，又发起呆来。）',
  },
  zen: {
    pet: '（它回过神来，轻轻蹭了蹭你的手。）',
    feed: '它看了看小鱼干，又抬头望着星星。',
    poke: '它没有生气，只是慢慢眨了眨眼。',
    wait: '它安静地坐着，像在听很远的地方。',
  },
};

// 其他时候说的话
const LINES = {
  start: '……（它正坐在垫子上，盯着半空发呆。）',
  reset: '（它抖了抖毛，又变回那只爱发呆的小猫。）',
  hidden: '（黑暗中，它忽然安静下来，眼睛里亮起了星星……）',
  lampOff: '（咔哒一声，房间暗了下来，只剩月光和它的眼睛。）',
  lampOn: '（咔哒一声，灯又亮了。）',
  zenDark: '（它和夜色融在了一起。）',
  zenLight: '（灯亮了，它只是眨了眨眼睛。）',
};

// 四个动作飘出来的小图标
const ACTION_FX = {
  pet: 'heart',
  feed: 'fish',
  poke: 'exclaim',
  wait: 'dots',
};

// ---------- 四、页面元素 ----------
const scene = document.getElementById('scene');
const catArt = document.getElementById('catArt');
const catPop = document.getElementById('catPop');
const catArea = document.getElementById('catArea');
const fxLayer = document.getElementById('fxLayer');
const brainPanel = document.getElementById('brainPanel');
const nowIcon = document.getElementById('nowIcon');
const nowName = document.getElementById('nowName');
const nowCode = document.getElementById('nowCode');
const nowDesc = document.getElementById('nowDesc');
const countEl = document.getElementById('count');
const progressEl = document.getElementById('progress');
const moodCardsEl = document.getElementById('moodCards');
const hintText = document.getElementById('hintText');
const speech = document.getElementById('speech');
const lampBtn = document.getElementById('lampBtn');
const lampVisual = document.getElementById('lampVisual');
const resetBtn = document.getElementById('resetBtn');
const toast = document.getElementById('toast');
const transitionTable = document.getElementById('transitionTable');
const actionButtons = document.querySelectorAll('.action-btn');

// ---------- 五、小状现在在哪里 ----------
// 这里是整个网页的“记忆”
let currentMood = 'daze';        // 小状现在的心情
let visited = new Set(['daze']); // 已经见过的心情（Set 会自动去重）
let lampOn = true;               // 房间的灯亮着吗
let idleTimer = null;            // 用来实现“没人理它，时间也会让它换心情”
let toastTimer = null;           // 顶部小提示的计时器
let cardEls = {};                // 心情卡片：{ 心情id: 卡片元素 }
let tableRows = {};              // 转移表的行：{ 心情id: 表格行 }

// 多久没人理它，它就会自己换心情（单位：毫秒）
const IDLE_DELAY = 10000;

// ============================================================
// 六、像素画渲染
// ============================================================

// 把字符画变成一个个小方块
// art 是一个字符串数组，比如 ['..kk..', '.kppk.']
function drawPixelArt(box, art) {
  box.classList.add('pixel-art');
  box.innerHTML = '';

  // 每一列是一个小方块；--px 决定方块多大（在 CSS 里设置）
  box.style.gridTemplateColumns = `repeat(${art[0].length}, var(--px, 4px))`;

  for (const row of art) {
    for (const ch of row) {
      const pixel = document.createElement('span');
      const color = COLORS[ch];
      if (color) {
        pixel.style.background = color;
      }
      box.appendChild(pixel);
    }
  }
}

// 把 HTML 里写好 data-icon / data-prop 的像素画都画出来
function renderStaticArt() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    drawPixelArt(el, ICON_ART[el.dataset.icon]);
  });
  document.querySelectorAll('[data-prop]').forEach((el) => {
    drawPixelArt(el, PROP_ART[el.dataset.prop]);
  });
}

// ============================================================
// 七、生成页面上的小零件
// ============================================================

// 进度条：一共有几种心情，就画几格
function buildProgress() {
  progressEl.innerHTML = '';
  for (let i = 0; i < Object.keys(MOODS).length; i++) {
    const seg = document.createElement('span');
    seg.className = 'progress-seg';
    progressEl.appendChild(seg);
  }
}

// 心情图鉴卡片
function buildMoodCards() {
  moodCardsEl.innerHTML = '';
  cardEls = {};

  for (const id in MOODS) {
    const mood = MOODS[id];
    const card = document.createElement('li');
    card.className = 'mood-card';
    card.dataset.mood = id;
    card.innerHTML = `
      <span class="mood-icon" data-icon="${mood.icon}"></span>
      <span class="mood-info">
        <span class="mood-name">${mood.name}</span>
        <span class="mood-code">${mood.code}</span>
      </span>
      <span class="mood-mark" data-icon="check"></span>
    `;
    moodCardsEl.appendChild(card);

    // 画上卡片里的小图标和对勾
    drawPixelArt(card.querySelector('.mood-icon'), ICON_ART[mood.icon]);
    drawPixelArt(card.querySelector('.mood-mark'), ICON_ART.check);

    cardEls[id] = card;
  }
}

// 把规则表变成 HTML 表格（在“偷看脑回路”里）
function buildTransitionTable() {
  const actions = [
    { key: 'pet', label: '摸摸' },
    { key: 'feed', label: '小鱼干' },
    { key: 'poke', label: '戳一下' },
    { key: 'wait', label: '等一等' },
  ];

  let html = '<table class="rule-table"><thead><tr><th>现在的心情</th>';
  for (const action of actions) {
    html += `<th>${action.label}</th>`;
  }
  html += '</tr></thead><tbody>';

  for (const id in MOODS) {
    html += `<tr data-row-mood="${id}"><th>${MOODS[id].name}</th>`;
    for (const action of actions) {
      const nextId = TRANSITIONS[id][action.key];
      html += `<td>${MOODS[nextId].name}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  transitionTable.innerHTML = html;

  tableRows = {};
  transitionTable.querySelectorAll('tbody tr').forEach((row) => {
    tableRows[row.dataset.rowMood] = row;
  });
}

// ============================================================
// 八、更新界面
// ============================================================

// 根据“见过哪些心情”，决定底部提示说点什么
function getHintText() {
  if (visited.has('zen')) {
    return '它想通了：记不住昨天也没关系，此刻是真的就好。';
  }
  if (NORMAL_MOODS.every((id) => visited.has(id))) {
    return '它好像还藏着一种心情……在它好奇的时候，关掉房间的灯试试。';
  }
  return '同一个动作，在它不同心情下会有不同的结果。它自己待久了，也会悄悄换心情。';
}

// 更新整页上和“当前心情”有关的东西
function renderMood() {
  const mood = MOODS[currentMood];

  // 1. 告诉 CSS 现在是什么心情（换身体动作、特效和主题色）
  scene.dataset.mood = currentMood;
  brainPanel.dataset.mood = currentMood;

  // 2. 换上对应心情的小状
  drawPixelArt(catArt, CAT_ART[currentMood]);

  // 3. 更新“现在的心情”
  drawPixelArt(nowIcon, ICON_ART[mood.icon]);
  nowName.textContent = mood.name;
  nowCode.textContent = mood.code;
  nowDesc.textContent = mood.desc;

  // 4. 更新收集进度
  const total = Object.keys(MOODS).length;
  countEl.textContent = `${visited.size} / ${total}`;
  [...progressEl.children].forEach((seg, index) => {
    seg.classList.toggle('is-filled', index < visited.size);
  });

  // 5. 更新心情卡片
  for (const id in MOODS) {
    const card = cardEls[id];
    const info = MOODS[id];
    const isVisited = visited.has(id);
    const secretLocked = info.secret && !isVisited;

    card.classList.toggle('is-visited', isVisited);
    card.classList.toggle('is-locked', !isVisited);
    card.classList.toggle('is-current', id === currentMood);

    // 隐藏心情在遇见之前，名字显示成 ???
    card.querySelector('.mood-name').textContent = secretLocked ? '???' : info.name;
    card.querySelector('.mood-code').textContent = secretLocked ? 'SECRET' : info.code;
  }

  // 6. 更新提示文字
  hintText.textContent = getHintText();

  // 7. 高亮规则表里当前心情的那一行
  for (const id in tableRows) {
    tableRows[id].classList.toggle('is-current-row', id === currentMood);
  }
}

// 换一句台词，让对话框轻轻弹一下
function showSpeech(text) {
  speech.textContent = text;
  speech.classList.remove('is-pop');
  void speech.offsetWidth; // 让浏览器重新开始动画
  speech.classList.add('is-pop');
}

// 让小状弹一下
function popCat() {
  catPop.classList.remove('is-pop');
  void catPop.offsetWidth;
  catPop.classList.add('is-pop');
}

// 顶部小提示：解锁新心情时出现
function showToast(text, special = false) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.classList.toggle('is-special', special);
  toast.classList.add('is-show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('is-show');
  }, 2400);
}

// ============================================================
// 九、飘起来的小图标
// ============================================================

// 在小状头顶冒出一个像素小图标
// iconName: ICON_ART 里的名字；offset: 水平偏移（像素）；delay: 延迟（毫秒）
function spawnBurst(iconName, offset = 0, delay = 0) {
  if (delay > 0) {
    setTimeout(() => spawnBurst(iconName, offset), delay);
    return;
  }

  const box = document.createElement('span');
  box.className = 'burst-icon';
  box.style.left = `calc(50% + ${offset}px)`;
  box.style.top = '8%';
  drawPixelArt(box, ICON_ART[iconName]);
  fxLayer.appendChild(box);

  // 动画结束后把它删掉（再留一个保险的定时删除）
  box.addEventListener('animationend', () => box.remove());
  setTimeout(() => box.remove(), 1300);
}

// 悟了的时候，星星从头顶冒出来
function celebrate() {
  const offsets = [-72, -36, 0, 36, 72];
  offsets.forEach((offset, index) => {
    spawnBurst('star', offset, index * 90);
  });
}

// ============================================================
// 十、核心：换心情
// ============================================================

// 把“等待时间”清零，重新开始计时
// 如果“等一等”不会改变当前心情（比如已经犯困、悟了），就不用计时
function scheduleIdle() {
  clearTimeout(idleTimer);
  idleTimer = null;

  const next = TRANSITIONS[currentMood].wait;
  if (next === currentMood) {
    return;
  }

  idleTimer = setTimeout(() => {
    doAction('wait', true); // true 表示这是时间到了自动触发的
  }, IDLE_DELAY);
}

// 真正切换心情：更新画面、台词、图鉴和提示
function setMood(nextMood, line) {
  const isNew = !visited.has(nextMood);
  visited.add(nextMood);
  currentMood = nextMood;

  renderMood();
  showSpeech(line);
  popCat();

  // 第一次见到这种心情：弹提示、点亮卡片
  if (isNew) {
    const info = MOODS[nextMood];
    if (info.secret) {
      showToast(`★ 隐藏心情解锁：${info.name}`, true);
      celebrate();
    } else {
      showToast(`★ 解锁新心情：${info.name}`);
    }

    const card = cardEls[nextMood];
    card.classList.remove('is-new');
    void card.offsetWidth;
    card.classList.add('is-new');
    setTimeout(() => card.classList.remove('is-new'), 800);
  }

  scheduleIdle();
}

// 做一个动作：查表 → 得到下一个心情 → 换过去
function doAction(action, isAuto = false) {
  const before = currentMood;
  let next = TRANSITIONS[before][action] || before;
  let line = REACTIONS[before][action];

  // 隐藏规则：房间暗着的时候，它一进入“好奇”，就会直接变成“悟了”
  if (next === 'curious' && !lampOn) {
    next = 'zen';
  }

  // 从别的心情进入“悟了”时，换一句特别的话
  if (next === 'zen' && before !== 'zen') {
    line = LINES.hidden;
  }

  setMood(next, line);

  // 手点按钮时，飘出一个小图标
  if (!isAuto) {
    const offset = Math.round(Math.random() * 36 - 18);
    spawnBurst(ACTION_FX[action], offset);
  }
}

// ============================================================
// 十一、开关灯
// ============================================================

function renderLamp() {
  scene.classList.toggle('is-dark', !lampOn);

  const label = lampOn ? '关灯' : '开灯';
  lampBtn.setAttribute('aria-label', label);
  lampVisual.setAttribute('aria-label', label);
}

function toggleLamp() {
  lampOn = !lampOn;
  renderLamp();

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

// ============================================================
// 十二、重新认识它
// ============================================================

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

// ============================================================
// 十三、启动
// ============================================================

function init() {
  // 1. 把静态的像素画都画出来
  renderStaticArt();

  // 2. 生成进度条、心情卡片、规则表
  buildProgress();
  buildMoodCards();
  buildTransitionTable();

  // 3. 画第一帧
  renderLamp();
  renderMood();
  showSpeech(LINES.start);
  scheduleIdle();

  // 4. 绑定按钮
  actionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      doAction(button.dataset.action);
    });
  });

  lampBtn.addEventListener('click', toggleLamp);
  lampVisual.addEventListener('click', toggleLamp);
  resetBtn.addEventListener('click', resetGame);

  // 直接点小状，也算“摸摸”
  catArea.addEventListener('click', () => {
    doAction('pet');
  });
}

init();
