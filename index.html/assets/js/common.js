/* =====================================================================
   共享脚本 · 手型光标 / 滚动显现 / 页面转场
   ===================================================================== */
(function () {
  'use strict';
  document.body.classList.add('is-ready');

  /* ---------- 女生手型光标 ---------- */
  var hand = document.getElementById('hand');
  if (hand && window.matchMedia('(pointer: fine)').matches && hand.firstElementChild) {
    var x = -120, y = -120, tx = -120, ty = -120, raf = null, shown = false;

    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
      if (!shown) {
        shown = true;
        /* 先让手真的画出来，再关掉系统光标，避免“两个都没有” */
        document.body.classList.add('has-hand');
        hand.classList.add('is-on');
      }
    }, { passive: true });

    function loop() {
      x += (tx - x) * 0.28;
      y += (ty - y) * 0.28;
      hand.style.transform = 'translate3d(' + (x - 8) + 'px,' + (y - 6) + 'px,0)';
      if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(loop);
      else raf = null;
    }

    function interactive(el) {
      return el && el.closest ? el.closest('a,button,[role="button"],input,textarea,label') : null;
    }
    document.addEventListener('mouseover', function (e) {
      if (interactive(e.target)) hand.classList.add('is-active');
    });
    document.addEventListener('mouseout', function (e) {
      if (interactive(e.target)) hand.classList.remove('is-active');
    });
    document.addEventListener('mouseleave', function () { hand.classList.remove('is-on'); });
    document.addEventListener('mouseenter', function () { if (shown) hand.classList.add('is-on'); });
  }

  /* ---------- 滚动显现 ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
      Array.prototype.forEach.call(reveals, function (el) { io.observe(el); });
    } else {
      Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
    }
  }

  /* ---------- 站内转场 ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || a.target === '_blank' || a.hasAttribute('download')) return;
    if (href.charAt(0) === '#' || /^(https?:|mailto:|tel:)/i.test(href)) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(function () { window.location.href = href; }, 430);
  });
})();
