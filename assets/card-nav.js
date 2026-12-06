// CardNav —— 原生 JS 版（由 React Bits / CardNav 改写）
// 无 React、无 @hugeicons 依赖；箭头用内联 SVG。普通脚本，file:// 可直接加载。
(function () {
  'use strict';

  var ROOT = 'card-nav';
  var NARROW = 560;
  var EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  var ARROW_SVG =
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3.2 10.8 10.8 3.2M5.2 3.2h5.6v5.6"/></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function createCardNav(root, options) {
    if (!root) return null;
    var opt = options || {};
    var items = opt.items || [];
    var cta = opt.cta || null;
    var s = {
      cardEffect: opt.cardEffect || 'rise',
      stagger: clamp(opt.stagger == null ? 0.12 : opt.stagger, 0, 0.3),
      bounce: clamp(opt.bounce == null ? 0.2 : opt.bounce, 0, 1),
      speed: clamp(opt.speed == null ? 1 : opt.speed, 0.2, 3),
      openOn: opt.openOn || 'click',
      intro: opt.intro !== false,
      defaultOpen: !!opt.defaultOpen,
      closeOnScroll: opt.closeOnScroll !== false,
      onOpenChange: opt.onOpenChange || null,
      onLinkClick: opt.onLinkClick || null
    };

    root.className = [ROOT, opt.className || ''].filter(Boolean).join(' ');
    root.style.setProperty('--cn-max', (opt.maxWidth || 820) + 'px');
    root.style.setProperty('--cn-bar', (opt.barHeight || 56) + 'px');
    root.style.setProperty('--cn-inset', '6px');
    root.style.setProperty('--cn-gap', '6px');
    root.style.setProperty('--cn-radius', '4px');
    root.style.setProperty('--cn-logo', '24px');
    root.style.setProperty('--cn-card', (opt.cardHeight || 168) + 'px');

    var linkHTML = function (link) {
      var external = /^https?:\/\//i.test(link.href || '');
      var attrs = external ? ' target="_blank" rel="noopener"' : '';
      var navAttr = link.nav ? ' data-nav="' + esc(link.nav) + '"' : '';
      var tag = link.href ? 'a' : 'button';
      var href = link.href ? ' href="' + esc(link.href) + '"' : '';
      return '<' + tag + ' class="card-nav__link"' + href + attrs + navAttr +
        (tag === 'button' ? ' type="button"' : '') + '>' +
        '<span class="card-nav__arrow" aria-hidden="true">' +
        '<span class="card-nav__arrow-icon card-nav__arrow-icon--out">' + ARROW_SVG + '</span>' +
        '<span class="card-nav__arrow-icon card-nav__arrow-icon--in">' + ARROW_SVG + '</span>' +
        '</span><span>' + esc(link.label) + '</span></' + tag + '>';
    };

    var cardsHTML = items.map(function (item, i) {
      var links = (item.links || []).map(function (l) { return '<li>' + linkHTML(l) + '</li>'; }).join('');
      var tint = item.bgColor ? ' data-tinted style="background:' + esc(item.bgColor) +
        (item.textColor ? ';color:' + esc(item.textColor) : '') + '"' : '';
      return '<div class="card-nav__card"' + tint + '>' +
        '<div class="card-nav__card-head">' +
        '<span class="card-nav__label"><i class="card-nav__num">' + String(i + 1).padStart(2, '0') + '</i>' + esc(item.label) + '</span>' +
        (item.description ? '<p class="card-nav__description">' + esc(item.description) + '</p>' : '') +
        '</div><ul class="card-nav__links">' + links + '</ul></div>';
    }).join('');

    var ctaHTML = function (wide) {
      if (!cta) return '';
      var external = /^https?:\/\//i.test(cta.href || '');
      var attrs = external ? ' target="_blank" rel="noopener"' : '';
      var tag = cta.href ? 'a' : 'button';
      var href = cta.href ? ' href="' + esc(cta.href) + '"' : '';
      return '<' + tag + ' class="card-nav__cta' + (wide ? ' card-nav__cta--wide' : '') + '"' + href + attrs +
        (tag === 'button' ? ' type="button"' : '') + (wide ? ' tabindex="-1"' : '') + '>' + esc(cta.label) + '</' + tag + '>';
    };

    root.innerHTML =
      '<nav class="card-nav__panel" aria-label="' + esc(opt.ariaLabel || '主导航') + '">' +
        '<div class="card-nav__bar">' +
          '<button type="button" class="card-nav__menu" aria-expanded="false" aria-controls="cardNavContent" aria-label="打开菜单">' +
            '<span class="card-nav__burger" aria-hidden="true"><span class="card-nav__line card-nav__line--top"></span><span class="card-nav__line card-nav__line--bottom"></span></span>' +
            '<span class="card-nav__menu-label"><span class="card-nav__word card-nav__word--open">菜单</span><span class="card-nav__word card-nav__word--close">关闭</span></span>' +
          '</button>' +
          '<a class="card-nav__logo" href="' + esc(opt.logoHref || '#top') + '" aria-label="' + esc(opt.logoAlt || '返回顶部') + '">' +
            (opt.logo || '<span class="card-nav__logo-mark">GJ</span><span class="card-nav__logo-text">加号7</span>') +
          '</a>' +
          (cta ? ctaHTML(false) : '<span class="card-nav__spacer"></span>') +
        '</div>' +
        '<div class="card-nav__content" id="cardNavContent" aria-hidden="true">' +
          '<div class="card-nav__cards">' + cardsHTML + '</div>' +
          (cta ? '<div class="card-nav__cta-wrap">' + ctaHTML(true) + '</div>' : '') +
        '</div>' +
        '<span class="card-nav__rim" aria-hidden="true"></span>' +
      '</nav>';

    var panel = root.querySelector('.card-nav__panel');
    var bar = root.querySelector('.card-nav__bar');
    var content = root.querySelector('.card-nav__content');
    var menu = root.querySelector('.card-nav__menu');
    var contentId = 'cardNavContent';

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var state = { p: s.defaultOpen ? 1 : 0, v: 0, height: 0, bar: opt.barHeight || 56 };
    var open = !!s.defaultOpen;
    var shown = !!s.defaultOpen;
    var narrow = false;
    var raf = 0;
    var last = 0;
    var leaveTimer = 0;
    var alive = true;

    function cards() {
      var list = [].slice.call(root.querySelectorAll('.card-nav__card'));
      var wrap = root.querySelector('.card-nav__cta-wrap');
      if (wrap && narrow) list.push(wrap);
      return list;
    }

    function render() {
      state.bar = parseFloat(window.getComputedStyle(panel).getPropertyValue('--cn-bar')) || 56;
      state.height = content.offsetHeight;
      panel.style.height = (state.bar + Math.max(0, state.p) * state.height) + 'px';
      var list = cards();
      var count = list.length;
      var lag = count > 1 ? Math.min(s.stagger, 0.7 / (count - 1)) : 0;
      var span = Math.max(1 - lag * (count - 1), 0.05);
      list.forEach(function (card, index) {
        var local = clamp((state.p - index * lag) / span, 0, 1);
        var e = easeOut(local);
        if (s.cardEffect === 'unfold') {
          card.style.transform = 'translateY(' + ((1 - e) * -10) + 'px) rotateX(' + ((1 - e) * -72) + 'deg)';
          card.style.opacity = String(clamp(local * 1.8, 0, 1));
          card.style.filter = '';
        } else if (s.cardEffect === 'fade') {
          card.style.transform = 'translateY(' + ((1 - e) * 6) + 'px)';
          card.style.opacity = String(e);
          card.style.filter = e < 0.999 ? 'blur(' + ((1 - e) * 6) + 'px)' : '';
        } else {
          card.style.transform = 'translateY(' + ((1 - e) * 26) + 'px) scale(' + (0.97 + 0.03 * e) + ')';
          card.style.opacity = String(e);
          card.style.filter = '';
        }
      });
    }

    function tick(now) {
      raf = 0;
      if (!alive) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var target = open ? 1 : 0;
      if (reduce) {
        state.p = target;
        state.v = 0;
      } else {
        var k = 160 * s.speed * s.speed;
        var zeta = open ? 1 - 0.68 * s.bounce : 1;
        var steps = Math.max(1, Math.ceil(dt / (1 / 240)));
        var h = dt / steps;
        for (var i = 0; i < steps; i++) {
          state.v += (-k * (state.p - target) - 2 * zeta * Math.sqrt(k) * state.v) * h;
          state.p += state.v * h;
        }
      }
      var done = Math.abs(state.p - target) < 0.0005 && Math.abs(state.v) < 0.002;
      if (done) { state.p = target; state.v = 0; }
      render();
      if (done && target === 0) setShown(false);
      if (!done) raf = window.requestAnimationFrame(tick);
    }

    function wake() {
      if (!alive) return;
      if (reduce) { tick(0); return; }
      if (!raf) { last = 0; raf = window.requestAnimationFrame(tick); }
    }

    function setShown(next) {
      if (shown === next) return;
      shown = next;
      if (next) root.setAttribute('data-shown', '');
      else root.removeAttribute('data-shown');
      content.setAttribute('aria-hidden', String(!next));
    }

    function setOpen(next, silent) {
      next = !!next;
      if (next === open) return;
      open = next;
      if (open) { setShown(true); root.setAttribute('data-open', ''); }
      else root.removeAttribute('data-open');
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      [].slice.call(root.querySelectorAll('.card-nav__link, .card-nav__cta')).forEach(function (el) {
        if (open) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1');
      });
      if (!silent && s.onOpenChange) s.onOpenChange(open);
      render();
      wake();
    }

    function setNarrow(next) {
      if (narrow === next) return;
      narrow = next;
      if (next) root.setAttribute('data-narrow', '');
      else root.removeAttribute('data-narrow');
      render();
      wake();
    }

    function setCurrent(id) {
      [].slice.call(root.querySelectorAll('.card-nav__link[data-nav]')).forEach(function (a) {
        a.classList.toggle('is-current', a.getAttribute('data-nav') === id);
      });
    }

    /* ---------- 事件 ---------- */
    var onMenuClick = function (e) { e.stopPropagation(); setOpen(!open); };
    var onOutside = function (e) {
      if (!open) return;
      if (e.target instanceof Node && root.contains(e.target)) return;
      setOpen(false);
    };
    var onKeyDown = function (e) {
      if (e.key !== 'Escape' || !open) return;
      setOpen(false);
      menu.focus();
    };
    var onLinkClick = function (e) {
      var a = e.target.closest && e.target.closest('.card-nav__link');
      if (a && s.onLinkClick) s.onLinkClick(a);
      setOpen(false);
    };
    var onScroll = function () { if (open && s.closeOnScroll) setOpen(false); };
    var onEnter = function (e) {
      if (s.openOn !== 'hover' || e.pointerType === 'touch') return;
      window.clearTimeout(leaveTimer);
      setOpen(true);
    };
    var onLeave = function (e) {
      if (s.openOn !== 'hover' || e.pointerType === 'touch') return;
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(function () { setOpen(false); }, 160);
    };

    menu.addEventListener('click', onMenuClick);
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    content.addEventListener('click', onLinkClick);
    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

    var contentObserver = null;
    var rootObserver = null;
    if (window.ResizeObserver) {
      contentObserver = new ResizeObserver(function () { render(); });
      contentObserver.observe(content);
      rootObserver = new ResizeObserver(function () { setNarrow(root.offsetWidth < NARROW); });
      rootObserver.observe(root);
    } else {
      window.addEventListener('resize', function () { setNarrow(root.offsetWidth < NARROW); render(); });
    }

    /* 初始状态 */
    if (open) { root.setAttribute('data-open', ''); menu.setAttribute('aria-expanded', 'true'); }
    shown = false; // 强制走一次 setShown，确保默认展开时内容层可见
    setShown(!!s.defaultOpen);
    setNarrow(root.offsetWidth < NARROW);
    render();
    wake();

    /* 入场：条从中间展开（reduced-motion 跳过） */
    if (s.intro && !reduce && panel.animate) {
      var w = panel.offsetWidth, h = panel.offsetHeight;
      try {
        panel.animate([
          { clipPath: 'inset(0px ' + Math.max(0, (w - h) / 2) + 'px round ' + (h / 2) + 'px)', opacity: 0 },
          { clipPath: 'inset(0px 0px round 4px)', opacity: 1 }
        ], { duration: 760, easing: EASE_OUT, fill: 'backwards' });
        [].slice.call(bar.children).forEach(function (child, index) {
          child.animate([
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 520, delay: 200 + index * 70, easing: EASE_OUT, fill: 'backwards' });
        });
      } catch (err) { /* 旧浏览器忽略 */ }
    }

    return {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      toggle: function () { setOpen(!open); },
      isOpen: function () { return open; },
      setCurrent: setCurrent,
      refresh: render,
      destroy: function () {
        alive = false;
        window.cancelAnimationFrame(raf);
        window.clearTimeout(leaveTimer);
        if (contentObserver) contentObserver.disconnect();
        if (rootObserver) rootObserver.disconnect();
        menu.removeEventListener('click', onMenuClick);
        document.removeEventListener('pointerdown', onOutside);
        document.removeEventListener('keydown', onKeyDown);
        content.removeEventListener('click', onLinkClick);
        root.removeEventListener('pointerenter', onEnter);
        root.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('scroll', onScroll);
      }
    };
  }

  window.createCardNav = createCardNav;
})();
