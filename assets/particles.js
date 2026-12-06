/*!
 * Particles —— 全页粒子背景（React Bits <Particles /> 的原生 JS 复刻）
 * 纯 Canvas 2D，无依赖，经典脚本，file:// 与 http(s) 均可直接加载。
 *
 * 用法：
 *   window.particles = window.createParticles(mount, {
 *     particleColors: ['#ffffff'],
 *     particleCount: 200,
 *     particleSpread: 10,
 *     speed: 0.1,
 *     particleBaseSize: 100,
 *     glow: 0.5,
 *     twinkle: 0.3,
 *     moveParticlesOnHover: true,
 *     hoverEffect: 'parallax'
 *   });
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    particleColors: ['#ffffff'],
    particleCount: 200,
    particleSpread: 10,
    speed: 0.1,
    particleBaseSize: 100,
    sizeRandomness: 1,
    glow: 0.5,
    twinkle: 0.3,
    moveParticlesOnHover: true,
    hoverEffect: 'parallax',
    alphaParticles: false,
    disableRotation: false
  };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function rgba(hex, a) {
    var h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0xffffff;
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* 深紫色在深底上容易糊掉：星点核心向白色提一点，外圈仍保持给定的颜色 */
  function lighten(hex, amt) {
    var h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0xffffff;
    var r = Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * amt);
    var g = Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * amt);
    var b = Math.round((n & 255) + (255 - (n & 255)) * amt);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* 预渲染柔光点：中心实、外圈渐隐，比 shadowBlur 快，也更干净 */
  function makeSprite(color) {
    var S = 64, c = document.createElement('canvas');
    c.width = c.height = S;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grd.addColorStop(0, rgba(lighten(color, 0.55), 1));
    grd.addColorStop(0.14, rgba(lighten(color, 0.22), 0.92));
    grd.addColorStop(0.30, rgba(color, 0.34));
    grd.addColorStop(0.58, rgba(color, 0.08));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    return c;
  }

  function createParticles(mount, options) {
    var cfg = {}, k;
    for (k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) cfg[k] = DEFAULTS[k];
    if (options) for (k in options) if (Object.prototype.hasOwnProperty.call(options, k)) cfg[k] = options[k];

    if (!mount) {
      mount = document.createElement('div');
      mount.className = 'particles-layer';
      document.body.insertBefore(mount, document.body.firstChild);
    }
    mount.setAttribute('aria-hidden', 'true');

    var canvas = document.createElement('canvas');
    canvas.className = 'particles-canvas';
    mount.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) return { destroy: function () { canvas.remove(); }, canvas: canvas, count: 0 };

    var colors = (cfg.particleColors && cfg.particleColors.length) ? cfg.particleColors : ['#ffffff'];
    var sprites = colors.map(makeSprite);
    var colorsRgba = colors.map(function (c) { return rgba(lighten(c, 0.5), 1); });

    var W = 0, H = 0, dpr = 1;
    var list = [], spritesByIndex = [];
    var half = cfg.particleSpread / 2;
    var i;

    for (i = 0; i < cfg.particleCount; i++) {
      var ci = i % colors.length;
      list.push({
        x: (Math.random() - 0.5) * cfg.particleSpread,
        y: (Math.random() - 0.5) * cfg.particleSpread,
        z: (Math.random() - 0.5) * cfg.particleSpread,
        phase: Math.random() * Math.PI * 2,
        size: 0.55 + Math.random() * cfg.sizeRandomness,
        bright: 0.45 + Math.random() * 0.75,
        drift: 0.6 + Math.random() * 0.8,
        twSpeed: 1.1 + Math.random() * 1.6,
        color: ci
      });
      spritesByIndex.push(sprites[ci]);
    }

    var reduce = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var hover = cfg.moveParticlesOnHover && cfg.hoverEffect === 'parallax';
    var mx = 0, my = 0, tx = 0, ty = 0, hasPointer = false;
    var raf = 0, last = 0, t = 0, angle = 0, paused = false, dead = false;

    function resize() {
      var rect = mount.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width || global.innerWidth));
      H = Math.max(1, Math.round(rect.height || global.innerHeight));
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw(0);
    }

    function draw(dt) {
      if (dead) return;
      t += dt;
      if (!cfg.disableRotation && !reduce) angle += dt * cfg.speed * 0.22;
      var cos = Math.cos(angle), sin = Math.sin(angle);

      /* 视差目标跟随指针，移出页面时缓慢归位 */
      if (hover && !reduce) {
        mx += (tx - mx) * Math.min(1, dt * 3.2);
        my += (ty - my) * Math.min(1, dt * 3.2);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      /* spread=10 的点云铺满视口：±5 → ±0.425 屏宽/高 */
      var sx = W / cfg.particleSpread * 0.85;
      var sy = H / cfg.particleSpread * 0.85;
      var narrow = W < 520 ? 0.86 : 1;
      var base = cfg.particleBaseSize / 100;
      /* Hero 最有氛围；往下滚进长文区时自动收暗，避免白点和正文抢眼 */
      var scrollDim = 1 - Math.min((global.scrollY || global.pageYOffset || 0) / 2600, 1) * 0.38;

      for (var j = 0; j < list.length; j++) {
        var p = list[j];
        var rx = p.x * cos - p.z * sin;
        var rz = p.x * sin + p.z * cos;
        var ry = p.y + (reduce ? 0 : Math.sin(t * 0.18 * p.drift + p.phase) * 0.16);

        var depth = (rz + half) / cfg.particleSpread;      // 0 远 → 1 近
        var scale = 0.55 + depth * 1.05;
        var par = hover ? (0.35 + depth * 0.95) : 0;
        var px = W / 2 + rx * sx - mx * 30 * par;
        var py = H / 2 + ry * sy - my * 22 * par;

        if (px < -30 || px > W + 30 || py < -30 || py > H + 30) continue;

        var tw = 1 - cfg.twinkle + cfg.twinkle * (0.5 + 0.5 * Math.sin(t * p.twSpeed + p.phase));
        var boost = 0;
        if (hover && hasPointer) {
          var dx = px - pointerX, dy = py - pointerY;
          var d = Math.sqrt(dx * dx + dy * dy);
          boost = Math.max(0, 1 - d / 230) * cfg.glow;
        }

        var a = clamp((0.055 + depth * 0.22) * p.bright * tw * scrollDim + boost * 0.50, 0, 0.8);
        var size = base * (2.6 + p.size * 3.0) * scale * narrow * (1 + boost * 0.85);

        /* 亮度由 globalAlpha 承载：近亮远暗 + twinkle + 指针附近 glow */
        ctx.globalAlpha = clamp(a * 3.3, 0, 1);
        var sp = spritesByIndex[j];
        ctx.drawImage(sp, px - size, py - size, size * 2, size * 2);
        /* 近层粒子补一个硬核，保留「星点」而不是一团糊光 */
        if (depth > 0.78 && a > 0.22) {
          ctx.globalAlpha = clamp(a * 1.5, 0, 0.6);
          ctx.fillStyle = colorsRgba[p.color];
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.35, 0.45 * scale * narrow), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    var pointerX = -9999, pointerY = -9999;

    function frame(now) {
      raf = 0;
      if (dead || paused) return;
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      draw(dt);
      raf = global.requestAnimationFrame(frame);
    }

    function start() {
      if (reduce || dead || raf) return;
      last = 0;
      raf = global.requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) { global.cancelAnimationFrame(raf); raf = 0; }
    }

    function onMove(e) {
      if (e.pointerType === 'touch') return;
      hasPointer = true;
      pointerX = e.clientX; pointerY = e.clientY;
      tx = (e.clientX / W - 0.5) * 2;
      ty = (e.clientY / H - 0.5) * 2;
    }
    function onLeave() {
      hasPointer = false;
      tx = 0; ty = 0;
      pointerX = pointerY = -9999;
    }
    function onVisibility() {
      if (document.hidden) { paused = true; stop(); }
      else { paused = false; start(); }
    }

    if (hover && !reduce) {
      global.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) onLeave(); });
      global.addEventListener('blur', onLeave);
    }
    global.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    resize();
    if (reduce) draw(0); else start();

    return {
      canvas: canvas,
      count: list.length,
      config: cfg,
      state: function () {
        return { pointer: hasPointer, pointerX: pointerX, pointerY: pointerY,
                 mx: mx, my: my, reduced: reduce, paused: paused };
      },
      pause: function () { paused = true; stop(); },
      resume: function () { paused = false; start(); },
      destroy: function () {
        dead = true; stop();
        global.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.remove();
      }
    };
  }

  global.createParticles = createParticles;
})(window);
