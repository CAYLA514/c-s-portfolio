/* =====================================================================
   首页 · 窗台等待 → 货车配送 → 纸盒落地 → 自动开箱 → 五个板块试穿卡
   ===================================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var road = document.getElementById('road');
  var truck = document.getElementById('truck');
  var dust = document.getElementById('dust');
  var parcel = document.getElementById('parcel');
  var win = document.getElementById('win');
  var winA = document.getElementById('winA');
  var winB = document.getElementById('winB');
  var stage = document.querySelector('.stage') || document.body;
  var hint = document.getElementById('hint');
  var skipBtn = document.getElementById('skipBtn');
  var replayBtn = document.getElementById('replayBtn');
  var topbar = document.querySelector('.topbar');

  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }

  /* 窗台上的两种表情：等待 → 兴奋 */
  function face(which) {
    var a = which === 'hi';
    if (winA) winA.classList.toggle('is-on', !a);
    if (winB) winB.classList.toggle('is-on', a);
  }

  function showCayla() {
    if (!window.Cayla) return;
    /* 先回到打底：不再整套换装，改成进哪个板块就换哪件 */
    if (window.Cayla.setLevel) window.Cayla.setLevel(0, true);
    window.Cayla.show('快递到了 · 挑一个板块试试');
  }

  function showCards() {
    stage.classList.add('is-shop');
    if (hint) hint.classList.add('is-in');
    if (replayBtn) replayBtn.classList.add('is-in');
  }

  /* 跳过：一次性到终态 */
  function finish() {
    clearAll();
    road.classList.add('is-drawn', 'is-delivered');
    if (win) win.classList.add('is-out');
    if (topbar) topbar.classList.add('is-in');
    if (skipBtn) skipBtn.classList.remove('is-in');
    truck.classList.remove('is-driving', 'is-on');
    parcel.classList.add('is-in', 'is-open');
    if (window.OrderScene && window.OrderScene.skip) window.OrderScene.skip();
    if (window.Cayla) {
      if (window.Cayla.setLevel) window.Cayla.setLevel(0, true);
      window.Cayla.show('已到货 · 挑一个板块试试');
    }
    showCards();
  }

  function intro() {
    if (reduced) { finish(); return; }

    later(function () { road.classList.add('is-drawn'); }, 120);
    later(function () { if (win) win.classList.add('is-in'); }, 260);

    /* 货车开动（drive 5.1s），下单动画在遮罩里同步进行 */
    later(function () {
      truck.classList.add('is-on');
      truck.classList.add('is-driving');
    }, 300);
    later(function () { face('hi'); }, 1400);

    later(function () { dust.classList.add('is-puffing'); }, 4600);
    later(function () { if (win) win.classList.add('is-out'); }, 5020);

    /* 快递落地 */
    later(function () {
      parcel.classList.add('is-in');
      road.classList.add('is-delivered');
      if (skipBtn) skipBtn.classList.remove('is-in');
      if (topbar) topbar.classList.add('is-in');
    }, 5150);

    /* 她出现在盒子旁边 */
    later(showCayla, 6000);

    /* 自动开箱（不再需要点 Start）；这里不整套换装，等玩家挑板块 */
    later(function () { parcel.classList.add('is-open'); }, 6320);

    /* 五张商品卡升起 */
    later(showCards, 7600);
    later(function () {
      if (window.Cayla && window.Cayla.show) window.Cayla.show('挑一个板块 · 只换对应那件');
    }, 8600);
  }

  later(function () { if (skipBtn) skipBtn.classList.add('is-in'); }, 3400);

  if (skipBtn) skipBtn.addEventListener('click', finish);

  if (replayBtn) replayBtn.addEventListener('click', function () {
    window.location.reload();
  });

  /* 点一张板块卡 = 试穿这一个板块对应的单品：她先当场换上，再进入页面 */
  document.addEventListener('click', function (e) {
    var card = e.target.closest ? e.target.closest('.pcard') : null;
    if (!card) return;
    e.preventDefault();
    e.stopPropagation();
    if (card.classList.contains('is-bought')) return;

    card.classList.add('is-bought');
    var buy = card.querySelector('.pcard__buy');
    if (buy) buy.textContent = '试穿中…';

    var n = parseInt(card.getAttribute('data-item'), 10) || 0;
    var href = card.getAttribute('href');
    function go() {
      document.body.classList.add('is-leaving');
      setTimeout(function () { window.location.href = href; }, 380);
    }
    if (window.Cayla && window.Cayla.dressTo) {
      setTimeout(function () { window.Cayla.dressTo(n, go); }, 240);
    } else {
      go();
    }
  }, true);

  intro();
})();