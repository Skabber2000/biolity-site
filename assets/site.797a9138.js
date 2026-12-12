(function () {
  'use strict';
  var B = window.__biolity || (window.__biolity = { version: 1 });
  var root = document.documentElement;
  var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function sync() {
    root.dataset.motion = mq && mq.matches ? 'reduced' : 'ok';
  }
  sync();
  if (mq) {
    if (mq.addEventListener) mq.addEventListener('change', sync);
    else if (mq.addListener) mq.addListener(sync);
  }
  var c = navigator.connection;
  if (c && c.saveData) root.dataset.save = '1';
  B.version = 1;
})();;
(function () {
  'use strict';
  var B = window.__biolity || (window.__biolity = { version: 1 });
  function toMin(t) {
    if (typeof t === 'number') return t;
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t));
    return m ? +m[1] * 60 + +m[2] : NaN;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(min) {
    if (min !== min) return '';
    var r = Math.round(min);
    return pad(Math.floor(r / 60) % 24) + ':' + pad(r % 60);
  }
  function sunMinutes(f, times) {
    var a = [].map.call(times, toMin);
    var n = a.length;
    if (!n) return NaN;
    if (n === 1) return a[0];
    var x = Math.min(1, Math.max(0, +f || 0)) * (n - 1);
    var i = Math.min(Math.floor(x), n - 2);
    return a[i] + (a[i + 1] - a[i]) * (x - i);
  }
  function sunFraction(tops, y) {
    var n = tops.length;
    if (n < 2 || y <= tops[0]) return 0;
    var i = n - 1;
    while (i > 0 && tops[i] > y) i--;
    if (i >= n - 1) return 1;
    return (i + (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i])) / (n - 1);
  }
  B.sunTime = function (f, times) { return fmt(sunMinutes(f, times)); };
  B.sunMinutes = sunMinutes;
  B.sunFraction = sunFraction;
  var chapters = [].slice.call(document.querySelectorAll('.ch[data-time]'));
  var clock = document.querySelector('.clock');
  if (!chapters.length || !clock) return;
  var times = chapters.map(function (c) { return c.dataset.time; });
  var first = toMin(times[0]);
  var span = Math.max(1, toMin(times[times.length - 1]) - first);
  var hdr = document.querySelector('.hdr');
  var sun = document.querySelector('.sun');
  var dot = document.querySelector('.sun-dot');
  var path = document.querySelector('.arc-path') || document.querySelector('.arc path');
  var plateAt = document.getElementById('how-it-works') || document.getElementById('cta');
  var len = path && path.getTotalLength ? path.getTotalLength() : 0;
  var rest = 0;
  var shown = '';
  var sky = '';
  var queued = false;
  function place(p) {
    if (sun) sun.style.setProperty('--sun-p', p.toFixed(4));
    if (dot && len) {
      var pt = path.getPointAtLength(len * p);
      dot.setAttribute('cx', pt.x.toFixed(2));
      dot.setAttribute('cy', pt.y.toFixed(2));
    }
  }
  function update() {
    queued = false;
    var tops = chapters.map(function (c) { return c.getBoundingClientRect().top; });
    var f = sunFraction(tops, 0);
    var min = sunMinutes(f, times);
    var text = fmt(min);
    if (text !== shown) {
      shown = text;
      clock.textContent = text;
    }
    place(Math.min(1, Math.max(0, (min - first) / span)));
    var cur = 0;
    while (cur < tops.length - 1 && tops[cur + 1] <= innerHeight / 2) cur++;
    var now = chapters[cur].dataset.sky;
    if (hdr && now && now !== sky) {
      sky = now;
      hdr.dataset.sky = now;
    }
    if (plateAt) {
      var bar = hdr ? hdr.getBoundingClientRect().height : 0;
      var plate = plateAt.getBoundingClientRect().top <= Math.max(bar + 16, rest + 4);
      document.body.classList.toggle('mode-plate', plate);
      document.body.classList.toggle('mode-story', !plate);
    }
  }
  function measure() {
    if (!plateAt || !window.getComputedStyle) return;
    var px = function (v) { return parseFloat(v) || 0; };
    rest = px(getComputedStyle(plateAt).scrollMarginTop) + px(getComputedStyle(document.documentElement).scrollPaddingTop);
  }
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { measure(); queue(); });
  window.addEventListener('load', function () { measure(); queue(); });
  measure();
  update();
})();;
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() {
    return root.dataset.motion === 'reduced' || !!(mq && mq.matches);
  }
  if (!('IntersectionObserver' in window) || reduced()) return;
  if (window.CSS && CSS.supports && CSS.supports('animation-timeline: view()')) return;
  var chapters = [].slice.call(document.querySelectorAll('.ch'));
  if (!chapters.length) return;
  var live = [];
  var last = {};
  var queued = false;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var i = live.indexOf(e.target);
      if (e.isIntersecting && i < 0) live.push(e.target);
      else if (!e.isIntersecting && i >= 0) live.splice(i, 1);
    });
    queue();
  });
  function paint() {
    queued = false;
    var vh = innerHeight;
    live.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))).toFixed(3);
      var id = chapters.indexOf(el);
      if (last[id] !== p) {
        last[id] = p;
        el.style.setProperty('--p', p);
      }
    });
  }
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  }
  function stop() {
    io.disconnect();
    window.removeEventListener('scroll', queue);
    window.removeEventListener('resize', queue);
    chapters.forEach(function (el) { el.style.removeProperty('--p'); });
    live = [];
  }
  chapters.forEach(function (el) { io.observe(el); });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  if (mq) {
    var onChange = function () { if (reduced()) stop(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
})();;
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  var links = [].slice.call(document.querySelectorAll('.chapters-nav a[href^="#"]'));
  var map = [];
  links.forEach(function (a) {
    var t = document.getElementById(a.getAttribute('href').slice(1));
    if (t) map.push({ link: a, target: t });
  });
  if (!map.length) return;
  var inside = [];
  function show(link) {
    links.forEach(function (a) {
      if (a === link) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var i = inside.indexOf(e.target);
      if (e.isIntersecting && i < 0) inside.push(e.target);
      else if (!e.isIntersecting && i >= 0) inside.splice(i, 1);
    });
    for (var k = map.length - 1; k >= 0; k--) {
      if (inside.indexOf(map[k].target) >= 0) {
        show(map[k].link);
        return;
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  map.forEach(function (m) { io.observe(m.target); });
})();;
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  var bands = [].slice.call(document.querySelectorAll('.stack a[href^="#"]'));
  var pairs = [];
  bands.forEach(function (a) {
    var t = document.getElementById(a.getAttribute('href').slice(1));
    if (t) pairs.push({ band: a, block: t });
  });
  if (!pairs.length) return;
  var grid = document.querySelector('.tech-grid') || pairs[0].block.parentNode;
  var wide = window.matchMedia ? window.matchMedia('(min-width: 64em) and (min-height: 40em)') : null;
  var lineIO = null;
  var gridIO = null;
  var inside = [];
  function show(band) {
    bands.forEach(function (a) {
      if (a === band) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function onLine(entries) {
    entries.forEach(function (e) {
      var i = inside.indexOf(e.target);
      if (e.isIntersecting && i < 0) inside.push(e.target);
      else if (!e.isIntersecting && i >= 0) inside.splice(i, 1);
    });
    for (var k = pairs.length - 1; k >= 0; k--) {
      if (inside.indexOf(pairs[k].block) >= 0) {
        show(pairs[k].band);
        return;
      }
    }
  }
  function onGrid(entries) {
    var e = entries[entries.length - 1];
    if (e && !e.isIntersecting) show(null);
  }
  function start() {
    if (lineIO) return;
    lineIO = new IntersectionObserver(onLine, { rootMargin: '-35% 0px -60% 0px', threshold: 0 });
    gridIO = new IntersectionObserver(onGrid, { threshold: 0 });
    pairs.forEach(function (p) { lineIO.observe(p.block); });
    gridIO.observe(grid);
  }
  function stop() {
    if (!lineIO) return;
    lineIO.disconnect();
    gridIO.disconnect();
    lineIO = gridIO = null;
    inside = [];
    show(null);
  }
  function sync() {
    if (!wide || wide.matches) start();
    else stop();
  }
  sync();
  if (wide) {
    if (wide.addEventListener) wide.addEventListener('change', sync);
    else if (wide.addListener) wide.addListener(sync);
  }
})();;
(function () {
  'use strict';
  var saved = null;
  function all() { return [].slice.call(document.querySelectorAll('details')); }
  function beforePrint() {
    if (saved) return;
    saved = all().map(function (d) { return [d, d.open]; });
    saved.forEach(function (s) { s[0].open = true; });
  }
  function afterPrint() {
    if (!saved) return;
    saved.forEach(function (s) { s[0].open = s[1]; });
    saved = null;
  }
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', afterPrint);
  if (window.matchMedia) {
    var pm = window.matchMedia('print');
    var onPrint = function (e) { if (e.matches) beforePrint(); else afterPrint(); };
    if (pm.addEventListener) pm.addEventListener('change', onPrint);
    else if (pm.addListener) pm.addListener(onPrint);
  }
  var btn = document.querySelector('[data-open-all]');
  if (!btn) return;
  var labels = { open: btn.getAttribute('data-open') || btn.textContent, close: btn.getAttribute('data-close') || btn.textContent };
  function sync() {
    var list = all();
    var on = list.length > 0 && list.every(function (d) { return d.open; });
    btn.textContent = on ? labels.close : labels.open;
  }
  btn.addEventListener('click', function () {
    var list = all();
    var open = !list.every(function (d) { return d.open; });
    list.forEach(function (d) { d.open = open; });
    sync();
  });
  document.addEventListener('toggle', sync, true);
  sync();
  btn.hidden = false;
})();;
(function () {
  'use strict';
  var root = document.documentElement;
  var boxes = [].slice.call(document.querySelectorAll('[data-clip]'));
  if (!boxes.length) return;
  var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function calm() {
    return root.dataset.motion === 'reduced' || !!(mq && mq.matches) || root.dataset.save === '1';
  }
  function paint(it) {
    var playing = !it.video.paused;
    it.box.dataset.state = playing ? 'playing' : 'paused';
    it.btn.setAttribute('aria-label', it.btn.getAttribute(playing ? 'data-pause' : 'data-play') || '');
  }
  function start(it) {
    if (!it.video.paused) return;
    var p = it.video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () { it.wanted = false; paint(it); });
    }
  }
  function stop(it) {
    if (!it.video.paused) it.video.pause();
  }
  function apply(it) {
    if (it.inView && it.wanted) start(it); else stop(it);
  }
  var items = [];
  boxes.forEach(function (box) {
    var video = box.querySelector('video');
    var btn = box.querySelector('button');
    if (!video || !btn || typeof video.play !== 'function') return;
    var it = { box: box, video: video, btn: btn, inView: false, wanted: !calm() };
    video.addEventListener('play', function () { paint(it); });
    video.addEventListener('pause', function () { paint(it); });
    btn.addEventListener('click', function () {
      it.wanted = video.paused;
      if (it.wanted) start(it); else stop(it);
    });
    paint(it);
    btn.hidden = false;
    items.push(it);
  });
  if (!items.length) return;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        items.forEach(function (it) {
          if (it.box !== e.target) return;
          it.inView = e.isIntersecting;
          if (!it.inView && calm()) it.wanted = false;
          apply(it);
        });
      });
    }, { threshold: 0.5 });
    items.forEach(function (it) { io.observe(it.box); });
  } else {
    items.forEach(function (it) { it.wanted = false; });
  }
  if (mq) {
    var onChange = function () {
      items.forEach(function (it) { it.wanted = !calm(); apply(it); });
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
})();
