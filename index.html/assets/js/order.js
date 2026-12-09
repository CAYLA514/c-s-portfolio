/* =====================================================================
   首页 · 手机下单（放大版）
   全屏遮罩里一台手机：淘系商品页 → 点“立即购买” → 支付成功
   下单完成即收起，交给 home.js 的快递 / 开箱 / 换装
   ===================================================================== */
(function () {
  'use strict';

  var el = document.getElementById('order');
  if (!el) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }

  function hide() {
    el.classList.add('is-gone');
    later(function () { el.style.display = 'none'; }, 700);
  }

  function play() {
    if (reduced) {
      el.classList.add('is-in', 'is-phone', 'is-ordered');
      hide();
      return;
    }
    later(function () { el.classList.add('is-in'); }, 620);
    later(function () { el.classList.add('is-phone'); }, 880);
    later(function () { el.classList.add('is-tap'); }, 1900);
    later(function () {
      el.classList.remove('is-tap');
      el.classList.add('is-ordered');
    }, 2290);
    later(hide, 3200);
  }

  window.OrderScene = {
    skip: function () {
      clearAll();
      el.classList.add('is-in', 'is-phone', 'is-ordered', 'is-gone');
      el.style.display = 'none';
    }
  };

  play();
})();