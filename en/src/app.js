/* 12 Grapes Countdown（英文版）：画面、动画、声音与中文版 v1.3 相同，只换文字
 * 画面完全由“现在距离 0 点多少秒”算出来，不累计计时。
 * 所以中途打开、切后台再回来，都会直接落在正确的画面上。 */
(function () {
  'use strict';

  var GLYPH = window.GRAPE_GLYPHS;
  var CX = 195;                 // 设计稿宽 390，水平中线
  var BOX_TOP = 60, BOX_H = 745; // 设计稿里内容所占的纵向范围
  var BELL_GAP = 3, BELLS = 12, RITUAL = BELL_GAP * BELLS;
  var BLUE_R = 226, DOME_R = 430;
  var LIFT = 40;                // 画面整体上移的像素
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- 小工具函数 ---------- */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  // 弹簧：0 → 1，会冲过头再弹回来
  function spring(t) {
    if (t <= 0) { return 0; }
    if (t > 3) { return 1; }
    return calm ? 1 - Math.exp(-12 * t) : 1 - Math.exp(-5.5 * t) * Math.cos(7.5 * t);
  }
  // 受力后的抖动：从 0 开始，很快停住
  function wobble(t) { return t <= 0 || t > 2 || calm ? 0 : Math.exp(-6 * t) * Math.sin(16 * t); }
  function sway(sec, speed) { return calm ? 0 : Math.sin(sec * speed); }

  /* ---------- 画面元素 ---------- */
  var view = { s: 1, ox: 0, oy: 0, base: 0, top: 0 };
  var sprites = [];

  function Sprite(el) {
    var b = el.getAttribute('viewBox').split(' ').map(Number);
    this.el = el; this.box = b; this.k = 1; this.on = null; this.last = ''; this.alpha = 1;
    sprites.push(this);
  }
  Sprite.prototype.size = function (k) {
    if (k) { this.k = k; }
    var u = this.k * view.s, b = this.box, st = this.el.style;
    st.width = b[2] * u + 'px'; st.height = b[3] * u + 'px';
    st.marginLeft = b[0] * u + 'px'; st.marginTop = b[1] * u + 'px';
    st.transformOrigin = (-b[0] * u) + 'px ' + (-b[1] * u) + 'px';
  };
  Sprite.prototype.put = function (x, y, sx, sy, rot) {
    if (sx === undefined) { sx = 1; }
    if (sy === undefined) { sy = sx; }
    if (sx < 0.01) { this.hide(); return; }
    var t = 'translate3d(' + (view.ox + x * view.s).toFixed(2) + 'px,' + (view.oy + y * view.s).toFixed(2) + 'px,0) rotate(' +
      (rot || 0).toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    if (t !== this.last) { this.el.style.transform = t; this.last = t; }
    if (this.on !== true) { this.el.style.display = 'block'; this.on = true; }
  };
  Sprite.prototype.fade = function (a) { if (a !== this.alpha) { this.el.style.opacity = a; this.alpha = a; } };
  Sprite.prototype.hide = function () { if (this.on !== false) { this.el.style.display = 'none'; this.on = false; } };

  function pick(id) { return new Sprite($(id)); }
  function pickAll(cls) { return [].map.call(document.querySelectorAll('.' + cls), function (el) { return new Sprite(el); }); }

  /* 手写字：每个字是一个独立元素，可以各自蹦跳 */
  var NS = 'http://www.w3.org/2000/svg';
  var LEAN = [-2.6, 2.2, -1.8, 3.1, -2.2, 2.8];
  function Word(count, size, color, gap, fat) {
    this.fs = size; this.gap = gap; this.fat = fat; this.text = null; this.pos = []; this.chars = [];
    for (var i = 0; i < count; i++) {
      var svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      svg.setAttribute('viewBox', '-75 -75 150 150'); svg.setAttribute('class', 's'); svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('fill', color); svg.setAttribute('stroke', color); svg.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(p); $('text').appendChild(svg);
      var sp = new Sprite(svg); sp.path = p; sp.k = size / 100; this.chars.push(sp);
    }
  }
  Word.prototype.set = function (text, cx, cy) {
    if (text === this.text) { return this; }
    var i, g, w = [], total = this.gap * 100 * (text.length - 1), digit, k = this.fs / 100;
    for (i = 0; i < text.length; i++) { g = GLYPH[text[i]]; w[i] = g ? g[2] - g[1] : 24; total += w[i]; }
    if (this.max && total * k > this.max) { k = this.max / total; }
    var x = -total / 2;
    this.pos = [];
    for (i = 0; i < text.length; i++) {
      g = GLYPH[text[i]]; digit = /\d/.test(text[i]);
      this.pos.push([cx + (x + w[i] / 2) * k, cy, LEAN[i % 6] * (digit ? 0.8 : 1)]);
      x += w[i] + this.gap * 100;
      if (this.chars[i].k !== k) { this.chars[i].size(k); }
      this.chars[i].path.setAttribute('d', g ? g[0] : '');
      if (g) { this.chars[i].path.setAttribute('transform', 'translate(' + (-(g[1] + g[2]) / 2) + ' ' + (digit ? -(g[3] + g[4]) / 2 : text[i] === '…' ? 35 - g[4] : 35) + ')'); }
      this.chars[i].path.setAttribute('stroke-width', this.fat);
    }
    for (; i < this.chars.length; i++) { this.chars[i].hide(); }
    this.text = text;
    return this;
  };
  Word.prototype.limit = function (max) { this.max = max; return this; };
  Word.prototype.put = function (i, dx, dy, rot, k) {
    var p = this.pos[i];
    if (p) { this.chars[i].put(p[0] + dx, p[1] + dy, k === undefined ? 1 : k, undefined, p[2] + rot); }
  };
  Word.prototype.hide = function () { this.chars.forEach(function (c) { c.hide(); }); };
  // 从屏幕底部一个个蹦上来；out > 0 时再歪歪扭扭掉下去
  Word.prototype.jump = function (age, out, delay, from) {
    for (var i = 0; i < this.pos.length; i++) {
      var a = age - delay - i * 0.03, q = Math.max(0, out - i * 0.012), side = i % 2 ? 1 : -1, r = 1 - spring(a);
      if (a <= 0 || q > 0.75) { this.chars[i].hide(); continue; }
      this.put(i, side * 26 * q, r * from + 1500 * q * q, side * (r * 55 + 110 * q));
    }
  };

  var disc = pick('disc'), clock = pick('clock'), dome = pick('dome');
  var mini = pick('mini'), hero = pick('hero'), wow = pick('wow'), bunch = pick('bunch'), finale = pick('finale');
  var wishes = pickAll('wish'), bursts = pickAll('burst'), units = pickAll('unit'), colons = pickAll('colon');
  var confA = pickAll('conf-a'), confB = pickAll('conf-b'), confC = pickAll('conf-c');
  var hints = { play: pick('hint-play'), sound: pick('hint-sound'), skip: pick('hint-skip') };
  var hourHand = $('hour'), minuteHand = $('minute'), pupils = $('pupils');
  var finalGrapes = [].slice.call(finale.el.querySelectorAll('[data-g]'));
  var finalLeaves = finale.el.querySelector('[data-leaves]');
  var backButton = $('back'), timer = $('timer');

  var nums = [60, 150, 240, 330].map(function () { return new Word(3, 51, '#fff', 0.07, 4); });
  var big60 = new Word(2, 250, '#000', 0.1, 5), big15 = new Word(2, 184, '#000', 0.1, 5), big5 = new Word(1, 420, '#000', 0.1, 5);
  var takeUp = new Word(9, 66, '#fff', 0.09, 7).set('Grab your', CX, 700), takeUp2 = new Word(6, 66, '#fff', 0.09, 7).set('grapes', CX, 764);
  var ready = new Word(9, 78, '#fff', 0.09, 7).limit(346).set('Get ready', CX, 752);
  var month = new Word(9, 86, '#000', 0.09, 7).limit(340), wishText = new Word(11, 52, '#000', 0.09, 6).set('I wish for…', CX, 752);
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var year = new Word(4, 142, '#fff', 0.07, 6), happy = new Word(5, 64, '#000', 0.09, 7).set('Happy', CX, 716), happy2 = new Word(8, 64, '#000', 0.09, 7).set('New Year', CX, 776);

  /* ---------- 适配屏幕 ---------- */
  var hostTop = 0;
  function layout() {
    var w = window.innerWidth, h = window.innerHeight, cs = getComputedStyle($('safe'));
    var top = Math.max(parseFloat(cs.paddingTop) || 0, hostTop), bottom = parseFloat(cs.paddingBottom) || 0;
    var room = Math.max(200, (h - top - bottom) * 0.95);
    view.s = Math.min(w / 390, room / BOX_H);
    view.ox = (w - 390 * view.s) / 2;
    view.top = top; view.base = top + (h - top - bottom - BOX_H * view.s) / 2 - BOX_TOP * view.s;
    backButton.style.top = top + 8 + 'px';
    sprites.forEach(function (sp) { sp.size(); });
  }

  // 每个画面最高处的图形在设计稿里的位置。屏幕太矮时少移一点，不让葡萄顶出屏幕或被顶部按钮挡住
  var PEAKS = [[-Infinity, 146], [-15, 74], [-5, 50], [0, 108], [RITUAL, 58]];
  function lift(x) {
    var now = 0, i;
    function room(peak) { return clamp(view.base + peak * view.s - view.top - 4, 0, LIFT * Math.max(1, view.s)); }
    for (i = 0; i < PEAKS.length && PEAKS[i][0] <= x; i++) { now = i ? mix(now, room(PEAKS[i][1]), ease((x - PEAKS[i][0]) / 0.4)) : room(PEAKS[i][1]); }
    view.oy = view.base - now;
  }

  /* ---------- 小红书客户端能力，没有时静默跳过 ---------- */
  function host(name, arg) {
    var api = window.xhs && window.xhs.miniTool;
    if (!api || typeof api[name] !== 'function') { return Promise.resolve(null); }
    try { return Promise.resolve(api[name](arg)).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
  }
  function avoidHostButtons() {
    host('getWindowInfo').then(function (info) {
      if (!info) { return; }
      var m = info.menuButtons || {}, low = (info.safeArea && info.safeArea.top) || 0;
      var full = m.capsule && m.capsule.width > 0 && m.capsule.height > 0;
      (full ? [m.capsule] : [m.back, m.me, m.share]).forEach(function (r) { if (r && r.height > 0) { low = Math.max(low, r.bottom); } });
      if (low < window.innerHeight * 0.3) { hostTop = low; layout(); }
    });
  }
  var awake = false;
  function keepAwake(on) { if (on !== awake) { awake = on; host('setKeepScreenOn', { keepScreenOn: on }); } }

  /* ---------- 声音：全部现场合成，不带音频文件 ---------- */
  var ctx = null, bus = null, played = {};
  function tone(at, freq, vol, attack, decay, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    o.connect(g); g.connect(bus); o.start(at); o.stop(at + attack + decay + 0.05);
  }
  var SOUND = {
    bell: function (at) { // 钟的泛音：低沉的嗡音加清亮的敲击
      [[0.5, 0.26, 2.4], [1, 0.34, 2.1], [1.19, 0.17, 1.6], [1.5, 0.12, 1.3], [2, 0.2, 1.1], [2.67, 0.09, 0.7], [3.01, 0.07, 0.5], [4.1, 0.05, 0.3]]
        .forEach(function (p) { tone(at, 392 * p[0], p[1], 0.006, p[2]); });
    },
    minute: function (at) { [784, 784, 1175].forEach(function (f, i) { tone(at + i * 0.17, f, 0.2, 0.008, i > 1 ? 0.7 : 0.16, 'triangle'); }); },
    ready: function (at) { [659, 880].forEach(function (f, i) { tone(at + i * 0.14, f, 0.16, 0.01, 0.3, 'triangle'); }); },
    on: function (at) { [523, 784].forEach(function (f, i) { tone(at + i * 0.09, f, 0.16, 0.01, 0.22, 'triangle'); }); },
    happy: function (at) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(at + i * 0.1, f, 0.17, 0.01, i > 2 ? 1.2 : 0.5, 'triangle'); }); }
  };
  var CUES = [[-60, 'minute'], [-15, 'ready'], [RITUAL, 'happy']];
  for (var b = 0; b < BELLS; b++) { CUES.push([b * BELL_GAP, 'bell']); }

  function newBus() { // 换一条总线，旧总线上还没播完的声音立刻停掉
    if (bus) { bus.disconnect(); }
    bus = ctx.createGain(); bus.gain.value = 0.8; bus.connect(ctx.destination);
  }
  function unlock() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    try {
      if (!ctx) { ctx = new AC(); newBus(); }
      if (ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) { p.catch(function () {}); } }
    } catch (e) { ctx = null; }
  }
  function audible() { return !!ctx && ctx.state === 'running'; }
  function cueSounds(target, now) {
    if (!audible()) { return; }
    CUES.forEach(function (c) {
      var wait = target + c[0] * 1000 - now, key = target + ':' + c[0];
      if (wait < 250 && wait > -300 && !played[key]) { played[key] = 1; SOUND[c[1]](ctx.currentTime + Math.max(0, wait / 1000)); }
    });
  }

  /* ---------- 时间 ---------- */
  function realTarget(now) {
    var d = new Date(now), y = d.getFullYear();
    return new Date(d.getMonth() === 0 && d.getDate() === 1 ? y : y + 1, 0, 1).getTime();
  }

  /* ---------- 三个阶段 ---------- */
  function ballAt(cy, r, squash) {
    var k = r / BLUE_R;
    disc.put(CX, cy + r * squash, k * (1 + squash), k * (1 - squash));
  }
  function confetti(list, count, age, sec, kick) {
    list.forEach(function (c, i) {
      if (i >= count) { c.hide(); return; }
      var a = typeof age === 'function' ? age(i) : age - i * 0.04;
      c.put(c.x, c.y + 3 * sway(sec + i, 1.3), spring(a), undefined, c.r + 9 * sway(sec + i * 2, 1.1) + 30 * kick);
    });
  }
  function hideAll(list) { list.forEach(function (x) { x.hide(); }); }

  function drawCountdown(x, now, born) { // 第一阶段：表盘 + 天时分秒
    var left = -x, rem = Math.ceil(left), sinceTick = rem - left, sec = now / 1000, inK = spring(born);
    var parts = split(rem), before = split(rem + 1), angle = 360 - (left % 60) * 6, rad = angle * Math.PI / 180;
    var hop = calm ? 0 : Math.abs(Math.sin(Math.PI * left)) * 4;
    ballAt(322, 140 * inK, 0.012 * sway(sec, 2));
    clock.fade(1); clock.put(CX, 322, inK);
    mini.put(CX + (153 + hop) * Math.sin(rad), 322 - (153 + hop) * Math.cos(rad), spring(born - 0.25), undefined, -10 + 16 * sway(left, Math.PI));
    face(now, rad);
    nums.forEach(function (w, i) {
      w.set(parts[i], 60 + 90 * i, 648);
      for (var j = 0; j < parts[i].length; j++) {
        var hit = parts[i][j] !== before[i][j] ? 1 - spring(sinceTick * 1.6) : 0;
        w.put(j, 0, -12 * hit, 10 * hit, clamp(spring(born - 0.1 * i) * (parts[i].length > 2 ? 0.8 : 1) * (1 + 0.16 * hit), 0, 1.3));
      }
    });
    units.forEach(function (u, i) { u.put(60 + 90 * i, 706, spring(born - 0.1 * i)); });
    colons.forEach(function (c, i) { c.put(105 + 90 * i, 648.5, spring(born - 0.1 * i)); });
    confetti(confA, confA.length, born, sec, 0);
    timer.textContent = (+parts[0]) + ' days ' + (+parts[1]) + ' hours ' + (+parts[2]) + ' minutes until the new year';
  }
  function split(rem) { return [pad(Math.floor(rem / 86400)), pad(Math.floor(rem / 3600) % 24), pad(Math.floor(rem / 60) % 60), pad(rem % 60)]; }

  var faceKey = '';
  function face(now, rad) { // 指针走真实时间，眼睛跟着葡萄转
    var d = new Date(now), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) * 30 + m / 2;
    var key = [Math.round(m * 60), Math.round(rad * 14)].join();
    if (key === faceKey) { return; }
    faceKey = key;
    hourHand.setAttribute('transform', 'rotate(' + h.toFixed(2) + ')');
    minuteHand.setAttribute('transform', 'rotate(' + (m * 6).toFixed(2) + ')');
    pupils.setAttribute('transform', 'translate(' + (4 * Math.sin(rad)).toFixed(2) + ' ' + (-3.4 * Math.cos(rad)).toFixed(2) + ')');
  }

  function drawLastMinute(x) { // 第二阶段：60 → 1，15 秒拿起葡萄，5 秒准备
    var n = Math.ceil(-x), tick = n + x, e = x + 60, c = x + 15, d = x + 5, i;
    var beat = wobble(tick), pop = 0.86 + 0.14 * spring(tick * 1.4), end = ease((x + 0.4) / 0.4);
    // 蓝色圆盘：三种大小之间弹着变
    var cy, r;
    if (d >= 0) { cy = mix(520, 462, spring(d)); r = mix(132, 226, spring(d)); cy = mix(cy, 700, end); r = mix(r, 350, end); }
    else if (c >= 0) { cy = mix(500, 520, spring(c)); r = mix(182, 132, spring(c)); }
    else { cy = mix(322, 500, spring(e)); r = mix(140, 182, spring(e)); }
    var squash = 0.14 * wobble(c - 0.4) + 0.08 * wobble(d - 0.35) + 0.012 * beat;
    ballAt(cy, r, squash);

    // 刚进入最后一分钟：表情淡出，天时分秒掉下去
    if (e < 0.7) {
      clock.fade(clamp(1 - e / 0.25, 0, 1)); clock.put(CX, cy, r / 140);
      nums.forEach(function (w, k) { w.set('00', 60 + 90 * k, 648); w.put(0, 0, 1500 * e * e, -120 * e); w.put(1, 0, 1700 * e * e, 140 * e); });
      units.forEach(function (u, k) { u.put(60 + 90 * k, 706 + 1600 * e * e, 1, 1, (k % 2 ? 90 : -90) * e); });
    } else { clock.hide(); nums.forEach(function (w) { w.hide(); }); hideAll(units); }
    hideAll(colons);

    // 坐在圆盘上的葡萄
    var top = cy - r;
    if (x < -14.4) {
      var fly = Math.max(0, c), k0 = mix(37 / 166, 1, spring(e));
      hero.put(CX, top - 66 * Math.min(k0, 1.1) + 6 * beat - 1700 * fly * fly - 200 * fly, k0 * (1 + 0.04 * beat), k0 * (1 - 0.05 * beat), 7 * sway(x, Math.PI) + 200 * fly);
    } else { hero.hide(); }
    if (c >= 0 && x < -4.5) {
      var fall = clamp(c / 0.4, 0, 1), up = Math.max(0, d), sq = 0.1 * wobble(c - 0.4) + 0.02 * beat;
      bunch.put(CX, mix(-260, 228, fall * fall) + 140 * sq - 2600 * up * up - 200 * up, 1 + sq, 1 - sq, 2.5 * sway(x, Math.PI));
    } else { bunch.hide(); }
    if (d >= 0) {
      var land = clamp(d / 0.35, 0, 1), hopUp = 26 * Math.exp(-5 * tick) * Math.sin(Math.PI * clamp(tick * 3, 0, 1)), s2 = 0.09 * wobble(d - 0.35) + 0.05 * beat;
      wow.put(CX, mix(-160, 166, land * land) - (calm ? 0 : hopUp) - 60 * end, 1 + s2, 1 - s2, 5 * sway(x, Math.PI) - 8 * end);
    } else { wow.hide(); }

    // 大数字
    [[big60, x < -15, 500, e], [big15, x >= -15 && x < -5, 520, c], [big5, x >= -5, 462, d]].forEach(function (o) {
      if (!o[1]) { o[0].hide(); return; }
      o[0].set(String(n), CX, o[2]);
      var k = Math.min(pop, spring(o[3])) * (o[0] === big5 ? 1 - ease((x + 0.25) / 0.25) : 1);
      for (i = 0; i < o[0].pos.length; i++) { o[0].put(i, 0, cy - o[2], 5 * beat * (i ? -1 : 1), k * (o[0] === big15 && n < 10 ? 1.15 : 1)); }
    });
    if (c >= 0 && d < 0.8) { takeUp.jump(c, d, 0.35, 260); takeUp2.jump(c, d, 0.6, 200); } else { takeUp.hide(); takeUp2.hide(); }
    if (d >= 0) { ready.jump(d, x + 0.4, 0.2, 220); } else { ready.hide(); }
    confetti(confB, 5, e, x, 0.4 * beat);
  }

  function drawWishes(x) { // 第三阶段：十二声钟，十二个愿望
    var n = Math.min(BELLS - 1, Math.floor(x / BELL_GAP)), u = x - n * BELL_GAP, out = Math.max(0, u - 2.55);
    var top = 560 - 210 * (1 - spring(x)) + 14 * wobble(u);
    dome.put(CX, top + DOME_R);
    // 起跳的那颗飞出画面
    if (x < 0.4) { wow.put(CX, 106 - 900 * x - 900 * x * x, 0.95, 1.05, -13 - 60 * x); } else { wow.hide(); }
    wishes.forEach(function (w, i) {
      if (i !== n || out > 0.44) { w.hide(); return; }
      var k = spring(u), side = i % 2 ? 1 : -1, sq = u > 0.45 ? 0.05 * wobble(u - 0.45) : 0;
      w.put(CX + side * 14 * (1 - k), 436 + 470 * (1 - k) + 2600 * out * out - 26 * Math.sin(Math.PI * clamp(out * 6, 0, 1)),
        1 + sq, 1 - sq, w.r + side * (26 * (1 - k) + 26 * out) + 2.5 * sway(u, 3.4) * ease(u - 0.6));
    });
    bursts.forEach(function (q, i) {
      var k = spring(u * 1.3) * (1 - ease((u - 1) / 0.25)), s = i < 2 ? -1 : 1;
      q.put(q.x - s * 16 * (1 - k), q.y + 16 * (1 - k), k, undefined, q.r);
    });
    month.set(MONTHS[n], CX, 654).jump(u, u - 2.5, 0.12, 300);
    wishText.jump(u, u - 2.55, 0.26, 240);
    var many = 5 + Math.round(9 * n / (BELLS - 1));
    confetti(confB, many, function (i) { return i < 5 + Math.round(9 * Math.max(0, n - 1) / (BELLS - 1)) ? 9 : u - 0.1 * (i % 3); }, x, wobble(u));
  }

  var finaleDone = false;
  function drawHappy(x, y) { // 十二颗葡萄蹦回来，新年快乐
    var e = x - RITUAL, i;
    dome.put(CX, mix(560, 664, spring(e)) + DOME_R);
    finale.put(CX, 258, 1, 1, 1.6 * sway(e, 1.6) * ease(e - 2.5));
    if (e < 4 || !finaleDone) {
      finalGrapes.forEach(function (g) {
        var j = +g.getAttribute('data-g'), k = spring(e - 0.1 - (11 - j) * 0.08);
        g.setAttribute('transform', 'translate(' + g.getAttribute('data-x') + ' ' + (+g.getAttribute('data-y') - 760 * (1 - k)).toFixed(1) + ')');
      });
      var lk = Math.max(0.001, spring(e - 1.25));
      finalLeaves.setAttribute('transform', 'translate(24 -146) scale(' + lk.toFixed(3) + ') translate(-24 146)');
      finaleDone = e >= 4;
    }
    year.set(String(y), CX, 566);
    for (i = 0; i < 4; i++) { year.put(i, 0, 5 * sway(e * 2 - i * 0.7, 1), 0, spring(e - 1.5 - i * 0.09)); }
    happy.jump(e, 0, 1.9, 280); happy2.jump(e, 0, 2.05, 220);
    confetti(confC, confC.length, function (j) { return e - 0.3 - j * 0.12; }, x, wobble(e - 1.5));
    timer.textContent = 'Happy New Year ' + y;
  }

  /* ---------- 主循环 ---------- */
  var preview = 0, born = Date.now(), stage = '', hintUntil = 0, lastBell = -1;
  function enter(name) { // 换阶段时收起上一阶段的东西
    if (name === stage) { return; }
    stage = name; faceKey = ''; finaleDone = false;
    if (name !== 'A') { mini.hide(); hideAll(confA); }
    if (name !== 'A' && name !== 'B') { disc.hide(); clock.hide(); nums.forEach(function (w) { w.hide(); }); hideAll(units); hideAll(colons); }
    if (name !== 'B') { hero.hide(); bunch.hide(); [big60, big15, big5, takeUp, takeUp2, ready].forEach(function (w) { w.hide(); }); }
    if (name !== 'B' && name !== 'C') { wow.hide(); hideAll(confB); }
    if (name !== 'C') { hideAll(wishes); hideAll(bursts); month.hide(); wishText.hide(); }
    if (name !== 'C' && name !== 'D') { dome.hide(); }
    if (name !== 'D') { finale.hide(); year.hide(); happy.hide(); happy2.hide(); hideAll(confC); }
  }
  function endPreview() { preview = 0; born = Date.now(); played = {}; hintUntil = 0; if (ctx) { newBus(); } }

  function frame() {
    var now = Date.now(), real = realTarget(now);
    if (preview && real - now <= 60000 && real > now) { endPreview(); } // 真正的跨年优先
    var target = preview || real, x = (now - target) / 1000;
    lift(x);
    if (x < -60) { enter('A'); drawCountdown(x, now, (now - born) / 1000); }
    else if (x < 0) { enter('B'); drawLastMinute(x); }
    else if (x < RITUAL) { enter('C'); drawWishes(x); }
    else { enter('D'); drawHappy(x, new Date(real).getFullYear()); }

    var bell = x >= 0 && x < RITUAL ? Math.floor(x / BELL_GAP) : -1;
    if (bell !== lastBell) {
      if (bell >= 0) {
        if (x - bell * BELL_GAP < 0.3) { host('vibrateShort', { type: 'medium' }); }
        timer.textContent = MONTHS[bell] + ', I wish for…';
      }
      lastBell = bell;
    }
    cueSounds(target, now);
    keepAwake(!!preview || (x > -600 && x < RITUAL + 10));
    drawHint(x, now);
    backButton.style.display = preview ? 'block' : 'none';
    window.requestAnimationFrame(frame);
  }
  function drawHint(x, now) {
    var show = '';
    if (stage === 'B' && x < -16.5 && x > -59) { show = preview ? 'skip' : audible() ? '' : 'sound'; }
    if (now < hintUntil && !preview && (stage === 'A' || stage === 'D')) { show = 'play'; }
    Object.keys(hints).forEach(function (k) {
      if (k !== show) { hints[k].hide(); return; }
      hints[k].el.style.color = stage === 'D' ? '#000' : '#fff';
      hints[k].put(CX, stage === 'D' ? 832 : 772, 1 + 0.03 * sway(now / 1000, 5));
    });
  }

  /* ---------- 点按 ---------- */
  function tap() {
    var now = Date.now(), first = !ctx, x = (now - (preview || realTarget(now))) / 1000;
    unlock();
    if (first && ctx) { SOUND.on(ctx.currentTime + 0.05); }
    if (preview) {
      if (x < -16.5) { preview = now + 16000; } // 快进到“拿起葡萄”之前
      return;
    }
    if (stage !== 'A' && stage !== 'D') { return; }
    if (now < hintUntil && x < -62 || now < hintUntil && stage === 'D') { hintUntil = 0; preview = now + 60000; played = {}; }
    else { hintUntil = now + 6000; }
  }
  var lastTap = 0;
  function onTap(ev) {
    unlock();
    if (backButton.contains(ev.target)) { return; }
    var t = Date.now();
    if (t - lastTap > 400) { lastTap = t; tap(); }
  }
  ['touchend', 'pointerup', 'click'].forEach(function (type) { document.addEventListener(type, onTap); });
  var leave = function (ev) { ev.stopPropagation(); if (preview) { lastTap = Date.now(); endPreview(); } };
  backButton.addEventListener('pointerup', leave);
  backButton.addEventListener('click', leave);

  document.addEventListener('visibilitychange', function () { if (!document.hidden && ctx) { unlock(); } });
  window.addEventListener('pagehide', function () { keepAwake(false); });
  window.addEventListener('resize', layout);

  [confA, confB, confC, bursts, wishes].forEach(function (list) {
    list.forEach(function (sp) {
      var p = (sp.el.getAttribute('data-p') || '0 0 0').split(' ').map(Number);
      sp.x = p[0]; sp.y = p[1]; sp.r = p[2];
    });
  });
  document.body.removeChild($('loading'));
  layout();
  avoidHostButtons();
  frame();
})();
