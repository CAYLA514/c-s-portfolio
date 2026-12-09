/* =====================================================================
   Cayla · 可拖动的黑白线稿形象 + 试穿状态
   ---------------------------------------------------------------------
   0 打底衣 → 1 上衣 → 2 裙子 → 3 丝袜 → 4 鞋子 → 5 包包
   另有两张姿态帧：06-walk 行走、07-bow 鞠躬（穿齐整套时才有意义）
   状态与位置存 sessionStorage，跨页保持“她穿着什么、站在哪”。
   拖动时会向 document 派发 cayla:drag / cayla:dragend，供长廊等页面接管。
   ===================================================================== */
(function () {
  'use strict';
  if (document.body.hasAttribute('data-no-cayla')) return;

  var ITEMS = [
    { zh: '打底衣', en: 'Base Layer', note: '白色背心与短裤' },
    { zh: '上衣', en: 'Printed Polo', note: '黑底印花 · 白领白袖' },
    { zh: '裙子', en: 'Tiered Skirt', note: '白色层叠百褶' },
    { zh: '丝袜', en: 'Dot Stockings', note: '白底黑点 · 灰袜口' },
    { zh: '鞋子', en: 'Court Sneakers', note: '黑面白底 · 白鞋带' },
    { zh: '包包', en: 'Leather Bag', note: '黑色亮面 · 细提手' }
  ];
  var FILES = ['00-base', '01-top', '02-skirt', '03-socks', '04-shoes', '05-bag'];
  var KEY_LV = 'cayla:level';
  var KEY_POS = 'cayla:pos';
  var MODE = document.body.getAttribute('data-cayla-mode') || 'free';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var level = 0;
  try { level = parseInt(sessionStorage.getItem(KEY_LV) || '0', 10) || 0; } catch (e) {}
  level = Math.max(0, Math.min(5, level));

  /* ---------- DOM ---------- */
  var root = document.createElement('div');
  root.className = 'cayla';
  root.id = 'cayla';
  root.setAttribute('data-level', String(level));
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', 'Cayla 的动漫形象，可拖动');

  var shadow = document.createElement('span');
  shadow.className = 'cayla__shadow';

  var fig = document.createElement('div');
  fig.className = 'cayla__fig';

  function addImg(name, on) {
    var im = document.createElement('img');
    im.className = 'cayla__img' + (on ? ' is-on' : '');
    im.src = 'assets/img/char/' + name + '.webp';
    im.alt = '';
    im.draggable = false;
    im.decoding = 'sync';
    fig.appendChild(im);
    return im;
  }
  var stateImgs = FILES.map(function (f, i) {
    return addImg(f, i === level);
  });
  var walkImg = addImg('06-walk', false);
  var bowImg = addImg('07-bow', false);
  stateImgs[0].alt = 'Cayla 的动漫形象';

  var pulse = document.createElement('span');
  pulse.className = 'cayla__pulse';
  fig.appendChild(pulse);

  var bubble = document.createElement('div');
  bubble.className = 'cayla__bubble';
  bubble.textContent = '可以拖动我 · drag me';

  var tag = document.createElement('div');
  tag.className = 'cayla__tag';
  tag.innerHTML = '<span class="cayla__lv">打底 · 0 / 5</span><span class="cayla__dots">' +
    ITEMS.slice(1).map(function () { return '<i></i>'; }).join('') + '</span>';

  root.appendChild(shadow);
  root.appendChild(fig);
  root.appendChild(bubble);
  root.appendChild(tag);
  document.body.appendChild(root);

  /* ---------- 位置 / 拖动 ---------- */
  var x = 0, y = 0, w = 0, h = 0;
  var curF = { fx: 0, fy: 0 };
  var pose = 'stand';

  function measure() { w = fig.offsetWidth; h = fig.offsetHeight; }

  function clampPos(px, py) {
    var m = 8;
    var maxX = Math.max(m, window.innerWidth - w - m);
    var maxY = Math.max(m, window.innerHeight - h - 26);
    return {
      x: Math.min(Math.max(px, m), maxX),
      y: Math.min(Math.max(py, m), maxY)
    };
  }
  function place(px, py, save) {
    measure();
    var p = clampPos(px, py);
    x = p.x; y = p.y;
    root.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
    curF.fx = x / Math.max(1, window.innerWidth - w);
    curF.fy = y / Math.max(1, window.innerHeight - h);
    if (save !== false) savePos();
  }
  function savePos() {
    try { sessionStorage.setItem(KEY_POS, JSON.stringify(curF)); } catch (e) {}
  }
  function defaultPos() {
    var home = document.body.classList.contains('home');
    var right = Math.max(12, window.innerWidth * 0.045);
    var bottom = home ? window.innerHeight * 0.2 : window.innerHeight * 0.11;
    place(window.innerWidth - w - right, window.innerHeight - h - bottom, false);
  }
  function initPos() {
    measure();
    if (MODE === 'walker') { defaultPos(); return; }
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY_POS) || 'null'); } catch (e) {}
    if (saved && typeof saved.fx === 'number' && isFinite(saved.fx)) {
      place(saved.fx * (window.innerWidth - w), saved.fy * (window.innerHeight - h), false);
    } else {
      defaultPos();
    }
  }

  function emit(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
    } catch (e) {
      var ev = document.createEvent('CustomEvent');
      ev.initCustomEvent(name, true, true, detail || {});
      document.dispatchEvent(ev);
    }
  }

  var drag = null;
  fig.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: x, oy: y, lx: e.clientX, moved: false };
    try { fig.setPointerCapture(e.pointerId); } catch (err) {}
    root.classList.add('is-drag');
    hideBubble();
    if (MODE === 'walker') setPose('walk');
    e.preventDefault();
  });
  fig.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx;
    var dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (MODE === 'walker') {
      emit('cayla:drag', { dx: e.clientX - drag.lx, total: dx });
    } else {
      place(drag.ox + dx, drag.oy + dy, false);
    }
    drag.lx = e.clientX;
    e.preventDefault();
  });
  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    drag = null;
    root.classList.remove('is-drag');
    savePos();
    if (MODE === 'walker') {
      setTimeout(function () { setPose('stand'); }, 260);
    }
    emit('cayla:dragend', { moved: moved });
    if (!moved) {
      root.classList.remove('is-nudge');
      void root.offsetWidth;
      root.classList.add('is-nudge');
      setTimeout(function () { root.classList.remove('is-nudge'); }, 780);
    }
  }
  fig.addEventListener('pointerup', endDrag);
  fig.addEventListener('pointercancel', endDrag);
  fig.addEventListener('lostpointercapture', endDrag);

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      measure();
      if (MODE === 'walker') { defaultPos(); return; }
      place(curF.fx * (window.innerWidth - w), curF.fy * (window.innerHeight - h), true);
    }, 160);
  });

  /* ---------- 气泡 / 提示 ---------- */
  var bubbleTimer;
  function showBubble(text, ms) {
    if (text) bubble.textContent = text;
    root.classList.add('is-bubble');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, ms || 4600);
  }
  function hideBubble() {
    clearTimeout(bubbleTimer);
    root.classList.remove('is-bubble');
  }

  var toastEl = document.createElement('div');
  toastEl.className = 'dress-toast';
  document.body.appendChild(toastEl);
  var toastTimer;
  function toast(item) {
    if (!item) return;
    toastEl.innerHTML = '已换上 <b>' + item.zh + '</b> · ' + item.en;
    toastEl.classList.add('is-in');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-in'); }, 2200);
  }

  /* ---------- 换装 / 姿态 ---------- */
  function paint() {
    stateImgs.forEach(function (im, i) {
      im.classList.toggle('is-on', i === level && pose === 'stand');
    });
    walkImg.classList.toggle('is-on', pose === 'walk' && level >= 5);
    bowImg.classList.toggle('is-on', pose === 'bow' && level >= 5);
    if (level < 5 && pose !== 'stand') {
      stateImgs[level].classList.add('is-on');
    }
    root.setAttribute('data-level', String(level));
    root.setAttribute('data-pose', pose);
    root.classList.toggle('is-walking', pose === 'walk' && level >= 5);
    tag.querySelector('.cayla__lv').textContent =
      level === 0 ? '打底 · 0 / 5' : '试穿 ' + level + ' / 5';
    Array.prototype.forEach.call(tag.querySelectorAll('i'), function (dot, i) {
      dot.classList.toggle('on', i < level);
    });
  }

  function setPose(p) {
    if (p !== 'walk' && p !== 'bow') p = 'stand';
    if (p === pose) return;
    pose = p;
    paint();
  }

  function setLevel(n, silent) {
    n = Math.max(0, Math.min(5, n));
    var changed = n !== level;
    level = n;
    try { sessionStorage.setItem(KEY_LV, String(level)); } catch (e) {}
    paint();
    if (changed && !silent) {
      root.classList.remove('is-dressing');
      void root.offsetWidth;
      root.classList.add('is-dressing');
      setTimeout(function () { root.classList.remove('is-dressing'); }, 820);
      toast(ITEMS[level]);
    }
  }

  function dressTo(n, done) {
    n = Math.max(0, Math.min(5, n));
    if (n === level || reduced) {
      setLevel(n, n === level);
      if (done) setTimeout(done, 40);
      return;
    }
    var step = level < n ? 1 : -1;
    function tick() {
      setLevel(level + step);
      if (level !== n) setTimeout(tick, 320);
      else if (done) setTimeout(done, 300);
    }
    setTimeout(tick, 120);
  }

  /* ---------- 对外接口 ---------- */
  window.Cayla = {
    show: function (text) {
      root.classList.add('is-in');
      if (text !== false) showBubble(text === null || text === undefined ? undefined : text);
    },
    hide: function () { root.classList.remove('is-in'); },
    setLevel: setLevel,
    dressTo: dressTo,
    setPose: setPose,
    getLevel: function () { return level; },
    toast: toast,
    bubble: showBubble,
    hideBubble: hideBubble,
    items: ITEMS,
    el: root
  };

  /* ---------- 启动 ---------- */
  initPos();
  paint();

  var item = parseInt(document.body.getAttribute('data-item') || '0', 10);
  if (document.body.classList.contains('home')) {
    /* 首页等纸盒落地后再出现，由 home.js 调用 Cayla.show() */
    return;
  }
  root.classList.add('is-in');
  if (item > level) {
    setTimeout(function () { dressTo(item); }, 620);
  } else if (MODE !== 'walker') {
    setTimeout(function () { showBubble('可以拖动我 · drag me'); }, 1600);
  }
})();
