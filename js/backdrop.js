/*
 * Backdrop: a quiet generative background that changes on every visit.
 *
 * Each page load alternates between two looks, so repeat visits feel fresh:
 *   tree     organic branches grow in from the edges, then stop
 *   dots     a dot grid that ripples in slow waves, driven by a noise field
 *
 * The tree finishes in a few seconds and stops drawing. The dot field
 * keeps moving but pauses whenever the tab is hidden. Under reduced motion
 * every look is drawn once as a still image.
 */
(function () {
  'use strict';

  var canvas = document.querySelector('[data-backdrop]');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var dark = window.matchMedia('(prefers-color-scheme: dark)');

  var MODES = ['tree', 'dots'];
  var mode = pickMode();
  canvas.setAttribute('data-mode', mode);

  var width = 0, height = 0, rgb = '27, 27, 29', raf = 0, stopCurrent = null;

  function pickMode() {
    var forced = new URLSearchParams(location.search).get('bg');
    if (MODES.indexOf(forced) !== -1) return forced;
    var next;
    try {
      var last = MODES.indexOf(localStorage.getItem('backdrop'));
      next = MODES[(last + 1) % MODES.length];
      localStorage.setItem('backdrop', next);
    } catch (e) {
      next = MODES[Math.floor(Math.random() * MODES.length)];
    }
    return next;
  }

  function setup() {
    rgb = getComputedStyle(document.documentElement).getPropertyValue('--trace').trim() || rgb;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
  }

  function ink(alpha) { return 'rgba(' + rgb + ', ' + alpha + ')'; }

  /* Tree ------------------------------------------------------------------ */

  function tree(animate) {
    var STEP = 6;
    var MAX = 3000;
    var branches = [];
    var drawn = 0;

    function seedAt(x, y, angle) { branches.push({ x: x, y: y, a: angle, n: 0 }); }
    var spread = Math.PI / 6;
    seedAt(Math.random() * width, 0, Math.PI / 2 + (Math.random() - 0.5) * spread);
    seedAt(Math.random() * width, height, -Math.PI / 2 + (Math.random() - 0.5) * spread);
    seedAt(0, Math.random() * height, (Math.random() - 0.5) * spread);
    seedAt(width, Math.random() * height, Math.PI + (Math.random() - 0.5) * spread);

    function inside(x, y) { return x > -40 && x < width + 40 && y > -40 && y < height + 40; }

    function grow() {
      var next = [];
      ctx.beginPath();
      for (var i = 0; i < branches.length && drawn < MAX; i++) {
        var b = branches[i];
        var nx = b.x + Math.cos(b.a) * STEP;
        var ny = b.y + Math.sin(b.a) * STEP;
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(nx, ny);
        drawn++;
        if (!inside(nx, ny)) continue;
        // Early on every branch survives; later each side forks by chance,
        // which thins the growth out the further it gets from the edge.
        var bend = 0.26;
        if (b.n < 3 || Math.random() < 0.5) next.push({ x: nx, y: ny, a: b.a + Math.random() * bend, n: b.n + 1 });
        if (b.n < 3 || Math.random() < 0.5) next.push({ x: nx, y: ny, a: b.a - Math.random() * bend, n: b.n + 1 });
      }
      ctx.stroke();
      branches = drawn < MAX ? next : [];
    }

    ctx.lineWidth = 1;
    ctx.strokeStyle = ink(dark.matches ? 0.34 : 0.26);

    if (!animate) { while (branches.length) grow(); return null; }
    var frame = 0;
    (function loop() {
      if (!branches.length) return;
      raf = requestAnimationFrame(loop);
      if (frame++ % 3 === 0) grow();
    })();
    return function () { cancelAnimationFrame(raf); };
  }

  /* Dots ------------------------------------------------------------------ */

  // Smooth 3D value noise in [0, 1]: random values on a lattice, blended with
  // a quintic curve so the field has no visible seams.
  function createNoise() {
    var perm = new Uint8Array(512), vals = new Float32Array(256), i, j, tmp;
    for (i = 0; i < 256; i++) { perm[i] = i; vals[i] = Math.random(); }
    for (i = 255; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp; }
    for (i = 0; i < 256; i++) perm[i + 256] = perm[i];
    function v(x, y, z) { return vals[perm[perm[perm[x] + y] + z]]; }
    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    return function (x, y, z) {
      var xf = Math.floor(x), yf = Math.floor(y), zf = Math.floor(z);
      var X = xf & 255, Y = yf & 255, Z = zf & 255;
      var u = fade(x - xf), w = fade(y - yf), q = fade(z - zf);
      var X1 = (X + 1) & 255, Y1 = (Y + 1) & 255, Z1 = (Z + 1) & 255;
      return lerp(
        lerp(lerp(v(X, Y, Z), v(X1, Y, Z), u), lerp(v(X, Y1, Z), v(X1, Y1, Z), u), w),
        lerp(lerp(v(X, Y, Z1), v(X1, Y, Z1), u), lerp(v(X, Y1, Z1), v(X1, Y1, Z1), u), w),
        q);
    };
  }

  function dots(animate) {
    var GAP = 15, SCALE = 180, REACH = 7, LEVELS = 10;
    var noise = createNoise();
    var pts = [];
    for (var x = GAP / 2; x < width + GAP; x += GAP) {
      for (var y = GAP / 2; y < height + GAP; y += GAP) pts.push(x, y, 0.5 + Math.random() * 0.5);
    }
    var peak = dark.matches ? 0.75 : 0.7;
    var running = false;

    // Each dot is pushed away from its grid point in a direction taken from the
    // noise field, and fades with that direction. As the field slides through
    // time the grid ripples in slow waves.
    function draw(t) {
      var paths = [], i;
      for (i = 0; i < LEVELS; i++) paths.push(new Path2D());
      for (i = 0; i < pts.length; i += 3) {
        var px = pts[i], py = pts[i + 1];
        var angle = noise(px / SCALE, py / SCALE, t) * Math.PI * 4;
        var len = noise(px / SCALE + 40, py / SCALE + 40, t * 2) * REACH;
        var alpha = (Math.abs(Math.cos(angle)) * 0.8 + 0.2) * pts[i + 2];
        var level = Math.min(LEVELS - 1, Math.floor(alpha * LEVELS));
        paths[level].rect(px + Math.cos(angle) * len - 0.8, py + Math.sin(angle) * len - 0.8, 1.6, 1.6);
      }
      ctx.clearRect(0, 0, width, height);
      for (i = 0; i < LEVELS; i++) {
        ctx.fillStyle = ink(((i + 0.5) / LEVELS) * peak);
        ctx.fill(paths[i]);
      }
    }

    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      draw(now / 9000);
    }
    function start() { if (!running && !document.hidden) { running = true; raf = requestAnimationFrame(loop); } }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function onVisibility() { if (document.hidden) stop(); else start(); }

    draw(performance.now() / 9000);
    if (!animate) return null;
    document.addEventListener('visibilitychange', onVisibility);
    start();
    return function () { stop(); document.removeEventListener('visibilitychange', onVisibility); };
  }

  var LOOKS = { tree: tree, dots: dots };

  function run(animate) {
    if (stopCurrent) stopCurrent();
    cancelAnimationFrame(raf);
    setup();
    stopCurrent = LOOKS[mode](animate);
  }

  // Redraw on real layout changes. Height-only changes are ignored so a mobile
  // address bar showing or hiding doesn't restart the drawing.
  var lastWidth = window.innerWidth, timer = 0;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth && Math.abs(window.innerHeight - height) < 160) return;
    lastWidth = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(function () { run(mode === 'dots' && !reduce.matches); }, 200);
  });
  dark.addEventListener('change', function () { run(mode === 'dots' && !reduce.matches); });
  reduce.addEventListener('change', function () { run(false); });

  run(!reduce.matches);
})();
