/* Junk Zapper: an offline mini-game that opens while Storage Cleaner is scanning or cleaning.
   Swipe or tap the junk (spam, ads, duplicates). Leave the treasures (family photos, important mail).
   Watches for the app's progress card (.pbar) and shows the real progress at the top. */
(function () {
  'use strict';
  if (window.__jz) return; window.__jz = 1;

  var JUNK = [
    ['\u{1F4E7}', 'Spam', 6], ['\u{1F4E2}', 'Ad', 4], ['\u{1F6CD}️', 'Old offer', 5], ['\u{1F5D1}️', 'Trash', 8],
    ['\u{1F4F0}', 'Newsletter', 3], ['\u{1F39E}️', 'Big video', 40], ['\u{1F4F8}', 'Duplicate', 12], ['\u{1F4E6}', 'Old file', 20],
    ['\u{1F9FE}', 'Receipt spam', 2], ['\u{1F4C9}', 'Promo', 3]
  ];
  var GOOD = [['❤️', 'Family photo'], ['⭐', 'Important mail'], ['\u{1F382}', 'Memories'], ['\u{1F48C}', 'Love letter']];
  var GOLD = ['\u{1F48E}', 'Mega clean'];
  var CHEERS = ['Whoosh! Lighter already', 'Your phone says thank you', 'Inbox is breathing again', 'So fresh, so clean',
    'Look at that space!', 'Smooth like butter', 'Zap zap zap!', 'Junk doesn\'t stand a chance', 'Faster with every swipe'];
  var LEVELS = ['Warming up', 'Getting lighter', 'Feels faster', 'Super smooth', 'Lightning phone', 'Legend cleaner'];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#jz{position:fixed;inset:0;z-index:2147483000;display:none;font:16px/1.4 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;',
    'background:radial-gradient(120% 80% at 50% 0%,#2b3fae 0%,#151b4d 55%,#0a0d26 100%);touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:contain}',
    '#jz.on{display:block;animation:jzIn .35s ease-out}',
    '@keyframes jzIn{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:none}}',
    '#jz canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#jz .hud{position:absolute;left:0;right:0;top:0;padding:max(10px,env(safe-area-inset-top)) 14px 0;pointer-events:none}',
    '#jz .task{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:8px 12px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
    '#jz .task b{flex:1;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#jz .task i{font-style:normal;font-weight:800;font-size:15px;font-variant-numeric:tabular-nums}',
    '#jz .tbar{height:5px;border-radius:5px;background:rgba(255,255,255,.15);margin-top:6px;overflow:hidden}',
    '#jz .tbar span{display:block;height:100%;width:0;background:linear-gradient(90deg,#7dd3fc,#a78bfa,#f0abfc);border-radius:5px;transition:width .4s}',
    '#jz .row{display:flex;justify-content:space-between;align-items:flex-end;margin-top:10px;gap:10px}',
    '#jz .score{font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}',
    '#jz .score small{display:block;font-size:12px;font-weight:600;opacity:.7;letter-spacing:0;margin-top:3px}',
    '#jz .meter{width:44%;max-width:220px;text-align:right}',
    '#jz .meter small{font-size:12px;font-weight:600;opacity:.8}',
    '#jz .mbar{height:12px;border-radius:12px;background:rgba(255,255,255,.14);overflow:hidden;margin-top:4px;border:1px solid rgba(255,255,255,.2)}',
    '#jz .mbar span{display:block;height:100%;width:96%;border-radius:12px;transition:width .3s,background .3s;background:#ef4444}',
    '#jz .lvl{margin-top:4px;font-size:12px;font-weight:700;color:#a5f3fc}',
    '#jz .btns{position:absolute;right:12px;bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:8px}',
    '#jz .ib{pointer-events:auto;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:9px 14px;font:600 14px/1 Inter,system-ui,sans-serif;cursor:pointer}',
    '#jz .card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,380px);text-align:center;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);border-radius:24px;padding:26px 22px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 20px 60px rgba(0,0,0,.35)}',
    '#jz .card h3{margin:6px 0 6px;font-size:26px;font-weight:800;letter-spacing:-.02em;color:#fff}',
    '#jz .card p{margin:0 0 14px;opacity:.85;font-size:15px}',
    '#jz .card .big{font-size:54px;line-height:1;animation:jzBob 1.6s ease-in-out infinite}',
    '@keyframes jzBob{50%{transform:translateY(-6px) rotate(-4deg)}}',
    '#jz .demo{display:flex;justify-content:center;gap:18px;margin:4px 0 16px;font-size:14px}',
    '#jz .demo div{display:flex;flex-direction:column;align-items:center;gap:2px}',
    '#jz .demo span{font-size:28px}',
    '#jz .go{display:block;width:100%;border:0;border-radius:16px;padding:16px;font:800 18px/1 Inter,system-ui,sans-serif;color:#1a1a4a;cursor:pointer;background:linear-gradient(90deg,#a5f3fc,#c4b5fd,#f9a8d4);box-shadow:0 8px 24px rgba(167,139,250,.45)}',
    '#jz .go:active{transform:scale(.98)}',
    '#jz .alt{display:block;margin:12px auto 0;background:none;border:0;color:#fff;opacity:.8;font:600 14px/1 Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer;padding:6px}',
    '#jz .done{position:absolute;left:12px;right:12px;bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px));display:none;align-items:center;gap:12px;background:linear-gradient(90deg,#059669,#10b981);border-radius:18px;padding:12px 12px 12px 16px;box-shadow:0 10px 30px rgba(16,185,129,.45);animation:jzUp .45s cubic-bezier(.2,1.4,.4,1)}',
    '#jz .done.show{display:flex}',
    '#jz .done b{flex:1;font-size:16px}',
    '#jz .done button{border:0;background:#fff;color:#065f46;border-radius:12px;padding:12px 14px;font:800 15px/1 Inter,system-ui,sans-serif;cursor:pointer}',
    '@keyframes jzUp{from{transform:translateY(40px);opacity:0}}',
    '#jzPill{position:fixed;right:14px;bottom:max(84px,calc(env(safe-area-inset-bottom) + 84px));z-index:2147482999;display:none;border:0;border-radius:999px;padding:12px 16px;font:700 15px/1 Inter,system-ui,sans-serif;color:#1a1a4a;cursor:pointer;background:linear-gradient(90deg,#a5f3fc,#c4b5fd,#f9a8d4);box-shadow:0 8px 24px rgba(80,70,200,.35);animation:jzUp .4s ease-out}',
    '#jzPill.show{display:block}'
  ].join('');
  document.head.appendChild(css);

  /* ---------- DOM ---------- */
  var el = document.createElement('div'); el.id = 'jz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Junk Zapper game while you wait');
  el.innerHTML =
    '<canvas></canvas>' +
    '<div class="hud"><div class="task"><b class="tt">Getting things ready…</b><i class="tp">0%</i></div><div class="tbar"><span class="tb"></span></div>' +
    '<div class="row"><div class="score"><span class="sc">0</span> MB<small class="best"></small></div>' +
    '<div class="meter"><small>Phone storage <span class="mp">96%</span></small><div class="mbar"><span class="mb"></span></div><div class="lvl">' + LEVELS[0] + '</div></div></div></div>' +
    '<div class="card intro"><div class="big">⚡</div><h3>Junk Zapper</h3><p>Your clean-up is running. Help it along! Swipe the junk away and keep the treasures safe.</p>' +
    '<div class="demo"><div><span>\u{1F4E7}\u{1F4E2}\u{1F4F8}</span>Swipe these</div><div><span>❤️⭐</span>Leave these</div><div><span>\u{1F48E}</span>Mega clean</div></div>' +
    '<button class="go">Tap to play</button><button class="alt x1">No thanks, just show progress</button></div>' +
    '<div class="done"><b>✨ All done! Your results are ready.</b><button class="see">See results</button></div>' +
    '<div class="btns"><button class="ib snd" aria-label="Sound">\u{1F50A}</button><button class="ib x2">Hide game</button></div>';
  var pill = document.createElement('button'); pill.id = 'jzPill'; pill.textContent = '\u{1F3AE} Play while you wait';
  function mount() { document.body.appendChild(el); document.body.appendChild(pill); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  var $ = function (s) { return el.querySelector(s); };
  var cv = $('canvas'), cx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  addEventListener('resize', function () { if (open) resize(); });

  /* ---------- sound (synthesised, works offline) ---------- */
  var ac = null, muted = false;
  try { muted = localStorage.getItem('jzMute') === '1'; } catch (e) {}
  function snd() { $('.snd').textContent = muted ? '\u{1F507}' : '\u{1F50A}'; }
  function tone(f, d, type, vol) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + d);
      g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) {}
  }
  function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

  /* ---------- game state ---------- */
  var open = false, playing = false, items = [], parts = [], texts = [], trail = [], stars = [];
  var score = 0, zaps = 0, combo = 0, comboT = 0, level = 0, storage = 96, shake = 0, spawnT = 0, last = 0, flash = 0, raf = 0;
  var best = 0; try { best = +localStorage.getItem('jzBest') || 0; } catch (e) {}
  for (var s = 0; s < 70; s++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .3, p: Math.random() * 6 });

  function reset() { items = []; parts = []; texts = []; score = 0; zaps = 0; combo = 0; level = 0; storage = 96; spawnT = 0; hud(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function spawn() {
    var r = Math.random(), it;
    var sz = Math.max(46, Math.min(64, W / 7.5));
    if (r < .05 + level * .005) it = { k: 'gold', e: GOLD[0], n: GOLD[1], mb: 0 };
    else if (r < .25) { var g = pick(GOOD); it = { k: 'good', e: g[0], n: g[1], mb: 0 }; }
    else { var j = pick(JUNK); it = { k: 'junk', e: j[0], n: j[1], mb: j[2] }; }
    it.r = sz / 2; it.x = rnd(it.r + 10, W - it.r - 10); it.y = H + it.r;
    var peak = rnd(H * .28, H * .55), g2 = 900 + level * 60;
    it.vy = -Math.sqrt(2 * g2 * (H + it.r - peak)); it.g = g2; it.vx = rnd(-60, 60) + (it.x < W / 2 ? 30 : -30);
    it.rot = rnd(-.4, .4); it.vr = rnd(-2, 2); it.t = 0;
    items.push(it);
  }

  function burst(x, y, col, n) {
    n = reduce ? Math.ceil(n / 3) : n;
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = rnd(80, 420); parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.4, .9), m: 0, c: pick(col), s: rnd(2, 5) }); }
  }
  function say(x, y, t, c, big) { texts.push({ x: x, y: y, t: t, c: c || '#fff', l: 1.1, m: 0, big: !!big }); }

  function zap(it) {
    it.dead = true;
    if (it.k === 'good') {
      combo = 0; shake = reduce ? 0 : 12; buzz([30, 40, 30]); tone(180, .25, 'sawtooth', .06);
      burst(it.x, it.y, ['#fca5a5', '#fecaca'], 10); say(it.x, it.y - 30, 'Keep your ' + it.n.toLowerCase() + '!', '#fecaca');
      storage = Math.min(99, storage + 2); hud(); return;
    }
    if (it.k === 'gold') {
      flash = 1; buzz([20, 30, 60]); tone(520, .5, 'triangle', .1); tone(780, .6, 'sine', .07);
      say(W / 2, H * .45, 'MEGA CLEAN!', '#fde68a', true);
      items.forEach(function (o) { if (!o.dead && o.k === 'junk') { o.dead = true; add(o, true); } });
      return;
    }
    add(it, false);
  }
  function add(it, quiet) {
    combo++; comboT = 1.2; zaps++;
    var mult = 1 + Math.min(4, Math.floor(combo / 4)), mb = it.mb * mult;
    score += mb; storage = Math.max(18, storage - mb * .06);
    burst(it.x, it.y, ['#a5f3fc', '#c4b5fd', '#f9a8d4', '#fde68a', '#ffffff'], 16);
    say(it.x, it.y - 24, '+' + mb + ' MB' + (mult > 1 ? '  x' + mult : ''), mult > 1 ? '#fde68a' : '#a5f3fc');
    if (!quiet) { tone(440 + Math.min(combo, 14) * 45, .12, 'triangle', .07); buzz(8); }
    if (combo > 0 && combo % 6 === 0) say(W / 2, H * .36, pick(CHEERS), '#ffffff', true);
    var nl = Math.min(LEVELS.length - 1, Math.floor(zaps / 15));
    if (nl > level) { level = nl; say(W / 2, H * .5, 'Level ' + (level + 1) + ': ' + LEVELS[level], '#a7f3d0', true); tone(660, .3, 'sine', .08); tone(990, .4, 'sine', .06); }
    if (score > best) { best = score; try { localStorage.setItem('jzBest', best); } catch (e) {} }
    hud();
  }

  function hud() {
    $('.sc').textContent = score.toLocaleString();
    $('.best').textContent = best ? 'zapped · best ' + best.toLocaleString() + ' MB' : 'zapped';
    $('.mp').textContent = Math.round(storage) + '%';
    var mb = $('.mb'); mb.style.width = storage + '%';
    mb.style.background = storage > 75 ? '#ef4444' : storage > 50 ? '#f59e0b' : storage > 30 ? '#84cc16' : '#22c55e';
    $('.lvl').textContent = storage <= 30 ? 'Smooth as butter ✨' : LEVELS[level];
  }

  /* ---------- input: swipe or tap ---------- */
  var down = false;
  function pt(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() }; }
  function hitSeg(a, b) {
    items.forEach(function (it) {
      if (it.dead) return;
      var dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((it.x - a.x) * dx + (it.y - a.y) * dy) / L));
      var px = a.x + u * dx - it.x, py = a.y + u * dy - it.y;
      if (px * px + py * py < (it.r + 8) * (it.r + 8)) zap(it);
    });
  }
  cv.addEventListener('pointerdown', function (e) { if (!playing) return; down = true; var p = pt(e); trail = [p]; hitSeg(p, p); try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (!playing || !down) return; var p = pt(e), q = trail[trail.length - 1] || p; trail.push(p); if (trail.length > 14) trail.shift(); hitSeg(q, p); e.preventDefault(); });
  function up() { down = false; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  /* ---------- loop ---------- */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(.033, (now - (last || now)) / 1000); last = now;
    if (document.hidden) return;
    if (playing) {
      spawnT -= dt;
      if (spawnT <= 0) { var n = (Math.random() < .25 + level * .05 ? 2 : 1) + (W > 700 ? 1 : 0) + (W > 1100 ? 1 : 0); while (n--) spawn(); spawnT = Math.max(.35, 1.05 - level * .12) * rnd(.7, 1.2); }
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
    }
    items.forEach(function (it) { it.t += dt; it.vy += it.g * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt; });
    items = items.filter(function (it) { return !it.dead && it.y < H + it.r * 2 + 10; });
    parts.forEach(function (p) { p.m += dt; p.vy += 500 * dt; p.vx *= .98; p.x += p.vx * dt; p.y += p.vy * dt; });
    parts = parts.filter(function (p) { return p.m < p.l; });
    texts.forEach(function (t) { t.m += dt; t.y -= 40 * dt; });
    texts = texts.filter(function (t) { return t.m < t.l; });
    trail = trail.filter(function (p) { return now - p.t < 140; });
    draw(now / 1000);
    if (shake > 0) shake = Math.max(0, shake - 60 * dt);
    if (flash > 0) flash = Math.max(0, flash - 2 * dt);
  }
  function draw(t) {
    cx.save(); cx.clearRect(0, 0, W, H);
    if (shake) cx.translate(rnd(-shake, shake), rnd(-shake, shake));
    stars.forEach(function (s) { cx.globalAlpha = .35 + .35 * Math.sin(t * 1.5 + s.p); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r, 0, 6.283); cx.fill(); });
    cx.globalAlpha = 1;
    // glow floor that gets greener as storage frees up
    var gg = cx.createLinearGradient(0, H * .7, 0, H); var c = storage > 60 ? '239,68,68' : storage > 35 ? '245,158,11' : '34,197,94';
    gg.addColorStop(0, 'rgba(' + c + ',0)'); gg.addColorStop(1, 'rgba(' + c + ',.22)'); cx.fillStyle = gg; cx.fillRect(0, H * .7, W, H * .3);
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    items.forEach(function (it) {
      cx.save(); cx.translate(it.x, it.y); cx.rotate(it.rot);
      cx.shadowColor = it.k === 'good' ? 'rgba(252,165,165,.9)' : it.k === 'gold' ? 'rgba(253,230,138,1)' : 'rgba(165,243,252,.7)';
      cx.shadowBlur = it.k === 'gold' ? 30 + 10 * Math.sin(t * 8) : 18;
      cx.font = (it.r * 1.7) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      cx.fillText(it.e, 0, 2); cx.restore();
      if (W > 360) { cx.font = '600 11px Inter,system-ui,sans-serif'; cx.globalAlpha = .75; cx.fillStyle = it.k === 'good' ? '#fecaca' : '#e0f2fe'; cx.fillText(it.n, it.x, it.y + it.r + 10); cx.globalAlpha = 1; }
    });
    if (trail.length > 1) {
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      for (var i = 1; i < trail.length; i++) {
        var a = trail[i - 1], b = trail[i], f = i / trail.length;
        cx.strokeStyle = 'rgba(255,255,255,' + (f * .9) + ')'; cx.shadowColor = '#a5f3fc'; cx.shadowBlur = 16; cx.lineWidth = 2 + f * 8;
        cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
      }
      cx.shadowBlur = 0;
    }
    parts.forEach(function (p) { cx.globalAlpha = 1 - p.m / p.l; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 6.283); cx.fill(); });
    cx.globalAlpha = 1;
    texts.forEach(function (x) {
      var k = x.m / x.l; cx.globalAlpha = 1 - k * k; cx.fillStyle = x.c;
      cx.font = (x.big ? '800 ' + Math.min(30, W / 13) : '800 18') + 'px Inter,system-ui,sans-serif';
      cx.shadowColor = 'rgba(0,0,0,.5)'; cx.shadowBlur = 8; cx.fillText(x.t, x.x, x.y); cx.shadowBlur = 0;
    });
    cx.globalAlpha = 1;
    if (combo >= 3 && playing) { cx.font = '800 16px Inter,system-ui,sans-serif'; cx.fillStyle = '#fde68a'; cx.fillText('\u{1F525} Combo x' + combo, W / 2, H - 90); }
    if (flash) { cx.fillStyle = 'rgba(255,255,255,' + flash * .5 + ')'; cx.fillRect(0, 0, W, H); }
    cx.restore();
  }

  /* ---------- open / close ---------- */
  var dismissed = false, finished = false;
  function show() {
    if (open) return; open = true; finished = false; el.classList.add('on'); pill.classList.remove('show');
    resize(); hud(); snd(); $('.done').classList.remove('show');
    $('.intro').style.display = playing ? 'none' : '';
    document.documentElement.style.overflow = 'hidden';
    last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function hide() {
    open = false; el.classList.remove('on'); cancelAnimationFrame(raf);
    document.documentElement.style.overflow = '';
  }
  function start() { $('.intro').style.display = 'none'; reset(); playing = true; tone(523, .15, 'triangle', .08); setTimeout(function () { tone(784, .2, 'triangle', .08); }, 120); spawnT = .2; }

  $('.go').onclick = start;
  $('.x1').onclick = function () { dismissed = true; hide(); if (busy) pill.classList.add('show'); };
  $('.x2').onclick = function () { dismissed = true; hide(); if (busy) pill.classList.add('show'); };
  $('.see').onclick = function () { playing = false; hide(); var t = document.getElementById('sca'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('.snd').onclick = function () { muted = !muted; try { localStorage.setItem('jzMute', muted ? '1' : '0'); } catch (e) {} snd(); };
  pill.onclick = function () { dismissed = false; show(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) $('.x2').click(); });

  /* ---------- watch the app's progress card ---------- */
  var busy = false, busySince = 0, openTimer = 0, doneTimer = 0;
  function bar() { var b = document.querySelector('#sca .pbar'); return b && b.offsetParent !== null ? b : null; }
  function sync() {
    var b = bar();
    if (b) {
      var txt = (document.querySelector('#sca .ptxt') || {}).textContent || 'Working…';
      var pc = parseInt(b.style.width, 10) || 0;
      $('.tt').textContent = txt; $('.tp').textContent = pc + '%'; $('.tb').style.width = pc + '%';
      clearTimeout(doneTimer); doneTimer = 0;
      if (!busy) {
        busy = true; busySince = Date.now(); dismissed = false; finished = false;
        clearTimeout(openTimer);
        openTimer = setTimeout(function () { if (busy && !dismissed) show(); else if (busy) pill.classList.add('show'); }, 1200);
      }
    } else if (busy && !doneTimer) {
      doneTimer = setTimeout(function () {
        doneTimer = 0; if (bar()) return;
        busy = false; clearTimeout(openTimer); pill.classList.remove('show');
        $('.tt').textContent = 'All done!'; $('.tp').textContent = '100%'; $('.tb').style.width = '100%';
        if (open && !finished) {
          finished = true; $('.done').classList.add('show'); buzz([15, 40, 15]);
          tone(523, .18, 'triangle', .08); setTimeout(function () { tone(659, .18, 'triangle', .08); }, 140); setTimeout(function () { tone(784, .3, 'triangle', .09); }, 280);
          burst(W / 2, H * .5, ['#a7f3d0', '#fde68a', '#a5f3fc', '#f9a8d4'], 40);
          if (!playing) hide();
        }
      }, 500);
    }
  }
  var pending = false;
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var t = ms[i].target; if (t.nodeType !== 1) t = t.parentNode;
      if (t && !el.contains(t) && t !== pill) { if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; sync(); }); } return; }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'hidden'], characterData: true });

  window.JunkZapper = { open: function () { dismissed = false; show(); }, close: hide };
})();
