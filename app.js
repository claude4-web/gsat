/* 學測數學歷屆試題。題目資料在 data.js，圖片在 img 資料夾。 */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var YEARS = DATA.years, SUBJ = { A: '數學 A', B: '數學 B' };
  var KIND = { s: '單選', m: '多選', f: '選填', g: '題組' };

  // 每題：年份、科別、題號、主單元、副單元、占分
  var Q = DATA.questions;
  function pick(s, u, y) {
    return Q.filter(function (q) { return q.s === s && q.u === u && (!y || q.y === y); });
  }
  function points(list) { return list.reduce(function (a, q) { return a + q.p; }, 0); }
  function count(list) { return list.reduce(function (a, q) { return a + (q.g ? 3 : 1); }, 0); }
  function no(q) { return q.g ? '18–20' : String(q.n); }
  function key(q) { return q.y + '-' + q.n; }
  function average(s, u) { return Math.round(points(pick(s, u)) / YEARS.length * 10) / 10; }
  function parts(q) { return q.g ? ['stem', '18', '19', '20'] : [String(q.n)]; }
  function image(q, part, lazy) {
    var f = q.y + q.s + '-' + part, d = DATA.size[f];
    var what = part === 'stem' ? '第 18–20 題共同題幹' : '第 ' + part + ' 題';
    return '<img src="img/' + f + '.png" width="' + d[0] + '" height="' + d[1] + '"' +
      (lazy ? ' loading="lazy"' : '') + ' alt="' + q.y + ' 學測數' + q.s + ' ' + what + '" draggable="false">';
  }
  function seg(s, tail) {
    return '<div class="seg">' + ['A', 'B'].map(function (k) {
      return '<a href="#' + k + (tail || '') + '"' + (k === s ? ' class="on" aria-current="true"' : '') + '>' + SUBJ[k] + '</a>';
    }).join('') + '</div>';
  }
  function dot(v, href, label) {
    var small = window.innerWidth <= 760, d = Math.round((small ? 8.6 : 12.8) * Math.sqrt(v));
    var st = 'style="width:' + d + 'px;height:' + d + 'px;line-height:' + d + 'px;font-size:' + Math.max(small ? 13 : 16, Math.round(d * 0.44)) + 'px"';
    return href ? '<a class="d" ' + st + ' href="' + href + '" aria-label="' + label + '">' + v + '</a>' : '<span class="d" ' + st + '>' + v + '</span>';
  }

  function home(s) {
    var rows = DATA.units[s].map(function (name, i) {
      var u = i + 1;
      return '<tr><th scope="row"><a href="#' + s + '-' + u + '"><i>' + u + '</i>' + name + '</a></th>' +
        YEARS.map(function (y) {
          var v = points(pick(s, u, y));
          return '<td>' + (v ? dot(v, '#' + s + '-' + u + '-' + y, name + '，' + y + ' 年占 ' + v + ' 分') : '') + '</td>';
        }).join('') + '<td class="avg">' + average(s, u) + '<s style="text-decoration:none"> 分</s></td></tr>';
    }).join('');
    app.innerHTML = '<div class="home"><div class="top"><div><h1>學測數學歷屆試題</h1>' +
      '<p>點單元名稱看五年的題目，點圈圈只看那一年</p></div>' + seg(s) + '</div>' +
      '<table class="m"><thead><tr><th scope="col">單元</th>' +
      YEARS.map(function (y) { return '<td>' + y + '</td>'; }).join('') +
      '<td class="avg">五年<wbr>平均</td></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="foot"><div class="lg">' + dot(5) + dot(10) + dot(20) +
      '圈裡的數字是當年占分，圈越大占分越高</div>' + source() + '</div></div>';
    document.title = '學測數學歷屆試題｜' + SUBJ[s];
  }
  function source() {
    return '<p class="src">試題來源：財團法人大學入學考試中心基金會，111–115 學年度學科能力測驗</p>';
  }

  function unit(s, u, y) {
    var names = DATA.units[s], list = pick(s, u, y), all = pick(s, u), base = '#' + s + '-' + u;
    var side = names.map(function (n, i) {
      return '<a class="u' + (i + 1 === u ? ' on' : '') + '" href="#' + s + '-' + (i + 1) + '"><i>' + (i + 1) + '</i>' + n + '</a>';
    }).join('');
    var sel = '<select class="pick" aria-label="切換單元">' + names.map(function (n, i) {
      return '<option value="' + (i + 1) + '"' + (i + 1 === u ? ' selected' : '') + '>' + (i + 1) + '　' + n + '</option>';
    }).join('') + '</select>';
    var yr = '<a href="' + base + '"' + (y ? '' : ' class="on"') + '>全部年份</a>' + YEARS.map(function (k) {
      return pick(s, u, k).length ? '<a href="' + base + '-' + k + '"' + (k === y ? ' class="on"' : '') + '>' + k + '</a>' : '<span title="這一年沒有考這個單元">' + k + '</span>';
    }).join('');
    var root = base + '-' + (y || 'all') + '-';
    var body = list.map(function (q) {
      var link = root + key(q);
      return '<section><header><span class="no">' + no(q) + '</span><span class="t"><b>' + q.y + ' 學測數' + q.s + '</b>' + KIND[q.k] +
        (q.v.length ? '<em>副單元：' + q.v.map(function (v) { return names[v - 1]; }).join('、') + '</em>' : '') +
        '</span><a class="p" href="' + link + '">' + (window.innerWidth <= 760 ? '放大' : '投影這題') + '</a></header><a class="q" href="' + link + '" tabindex="-1">' +
        parts(q).map(function (p) { return image(q, p, true); }).join('') + '</a></section>';
    }).join('');
    if (!list.length) body = '<p class="none">' + (y ? y + ' 年沒有考這個單元。<a href="' + base + '">看其他年份</a>' : '這五年沒有以這個單元為主的題目。') + '</p>';
    app.innerHTML = '<div class="unit"><nav><div class="in"><a class="back" href="#' + s + '">回單元表</a>' + seg(s, '-' + u) + side + sel + '</div></nav>' +
      '<main><h1>' + names[u - 1] + '</h1><p class="sum">五年共 ' + count(all) + ' 題，平均每年 <b>' + average(s, u) + ' 分</b></p>' +
      '<div class="bar"><div class="yr">' + yr + '</div>' + (list.length ? '<a class="go" href="' + root + key(list[0]) + '">從第一題開始投影</a>' : '') + '</div>' +
      body + source() + '</main></div>';
    app.querySelector('.pick').onchange = function () { location.hash = '#' + s + '-' + this.value; };
    document.title = names[u - 1] + '｜學測' + SUBJ[s];
  }

  // 投影：題目圖的寬度以畫面寬度的百分比計。沒調過大小時，自動縮到一個畫面放得下
  var STEPS = [50, 60, 70, 80, 93, 110, 130, 160, 200], size = null, part = '18', wasProj = false, inside = false;
  function width() {
    if (size) return size;
    var w = window.innerWidth, st = app.querySelector('.stage'), im = app.querySelectorAll('.stage img'), i = 4, k, h, cap = app.querySelector('.cap').offsetHeight;
    if (cap) cap += 10;
    if (w <= 760) return w < window.innerHeight ? 160 : 93;
    for (; i > 0; i--) {
      for (h = 64 + cap, k = 0; k < im.length; k++) h += w * STEPS[i] / 100 * im[k].getAttribute('height') / im[k].getAttribute('width') + 14;
      if (h <= st.clientHeight) break;
    }
    return STEPS[i];
  }
  function fit() {
    var im = app.querySelectorAll('.stage img'), w = width(), i;
    for (i = 0; i < im.length; i++) im[i].style.width = w + 'vw';
    paint();
  }
  function resize(d) {
    var w = width(), i = 0;
    while (i < STEPS.length - 1 && STEPS[i] < w) i++;
    size = STEPS[Math.max(0, Math.min(STEPS.length - 1, i + d))];
    fit();
  }
  function project(s, u, y, k) {
    var list = pick(s, u, y), at = -1;
    list.forEach(function (q, i) { if (key(q) === k) at = i; });
    if (at < 0) { location.replace('#' + s + '-' + u); return; }
    var q = list[at], root = '#' + s + '-' + u + '-' + (y || 'all') + '-', back = '#' + s + '-' + u + (y ? '-' + y : '');
    var show = q.g ? ['stem', part] : parts(q), name = q.y + ' 學測數' + q.s + '　第 ' + no(q) + ' 題';
    // 題組依 18、19、20 的順序走完，才換下一則
    function step(d, text) {
      var n = q.g ? +part + d : 0, more = q.g && n >= 18 && n <= 20, to = more ? q : list[at + d];
      return to ? '<a href="' + root + key(to) + '" data-go="' + (d > 0 ? 'next' : 'prev') + '" data-to="' + (more ? n : d < 0 ? 20 : 18) + '">' + text + '</a>' : '<a class="off" aria-disabled="true">' + text + '</a>';
    }
    var old = app.querySelector('.proj');
    var html = '<div class="stage"><div class="pad"><p class="cap">' + name + '</p>' + show.map(function (p) { return image(q, p); }).join('') + '<canvas></canvas></div></div><div class="ring"></div>' +
      (q.g ? '<div class="sub">' + ['18', '19', '20'].map(function (p) { return '<button data-part="' + p + '"' + (p === part ? ' class="on"' : '') + '>第 ' + p + ' 題</button>'; }).join('') + '</div>' : '') +
      penBar() + '<div class="ctl"><a href="' + back + '" data-exit="1">離開</a><button data-size="-1">字小</button><button data-size="1">字大</button><button class="fs" data-full="1">全螢幕</button><button class="wr' + (pen ? ' on' : '') + '" data-pen="toggle" aria-pressed="' + pen + '">手寫</button>' +
      '<div class="mid">' + name + '<small>' + DATA.units[s][u - 1] + '　' + (at + 1) + '／' + list.length + '</small></div>' +
      '<div class="r">' + step(-1, '上一題') + step(1, '下一題') + '</div></div>';
    if (old) old.innerHTML = html; else app.innerHTML = '<div class="proj">' + html + '</div>';
    var id = q.y + q.s + q.n;
    keys = q.g ? [id + '-stem', id + '-' + part] : [id];
    app.querySelector('.proj').className = 'proj' + (pen ? ' pen' : '');
    listen(app.querySelector('.stage canvas'));
    fit();
    document.title = q.y + ' 第 ' + no(q) + ' 題｜' + DATA.units[s][u - 1];
    [list[at + 1], list[at - 1]].forEach(function (n) { if (n) parts(n).forEach(function (p) { new Image().src = 'img/' + n.y + n.s + '-' + p + '.png'; }); });
  }
  // 手寫：筆跡的座標以題目圖的左上角和寬度為準，字放大縮小時筆跡會跟著題目走。只留在這個分頁，重新整理就清掉
  var pen = false, tool = 'k', thick = false, rub = 1, ink = {}, undo = [], keys = [];
  var COLOR = { k: '#111C2E', b: '#1A66D6', r: '#D93025' };
  // 板擦：小、中、大。大小跟著螢幕，題目縮小時板擦不會變小
  var RUB = [['小', 0.024], ['中', 0.065], ['大', 0.14]];
  function rubSize() { return Math.max(28, RUB[rub][1] * Math.min(window.innerWidth, window.innerHeight * 1.8)); }
  function penBar() {
    if (!pen) return '';
    function t(k, text) { return '<button data-pen="' + k + '" class="t-' + k + (k === tool || (k === 'w' && thick) ? ' on' : '') + '">' + text + '</button>'; }
    return '<div class="bar2">' + t('k', '黑') + t('b', '藍') + t('r', '紅') + t('w', '粗') + '<i></i><span class="rub"><b data-pen="e">板擦</b>' + RUB.map(function (r, n) { return '<button data-pen="e' + n + '" aria-label="' + r[0] + '板擦"' + (tool === 'e' && n === rub ? ' class="on"' : '') + '>' + r[0] + '</button>'; }).join('') + '</span>' + t('undo', '復原') + t('clear', '清空') + '<i></i>' + t('up', '往上') + t('down', '往下') + '</div>';
  }
  function base() {
    var a = app.querySelector('.stage img').getBoundingClientRect(), b = app.querySelector('.pad').getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }
  function line(g, s, o, from) {
    var p = s.p, i, k = from || 0;
    g.globalCompositeOperation = s.c === 'e' ? 'destination-out' : 'source-over';
    g.strokeStyle = g.fillStyle = COLOR[s.c] || '#000';
    g.lineWidth = s.w * o.w; g.lineCap = g.lineJoin = 'round';
    function X(n) { return o.x + p[n][0] * o.w; } function Y(n) { return o.y + p[n][1] * o.w; }
    if (p.length === 1) { g.beginPath(); g.arc(X(0), Y(0), g.lineWidth / 2, 0, 7); g.fill(); return; }
    g.beginPath(); 
    if (k < 1) { g.moveTo(X(0), Y(0)); k = 1; } else g.moveTo((X(k - 1) + X(k)) / 2, (Y(k - 1) + Y(k)) / 2);
    for (i = k; i < p.length - 1; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    if (from === undefined) g.lineTo(X(p.length - 1), Y(p.length - 1));
    g.stroke();
  }
  function paint() {
    var c = app.querySelector('.stage canvas'), pad = app.querySelector('.pad'); if (!c) return;
    c.style.width = c.style.height = '0';
    var w = pad.offsetWidth, h = pad.offsetHeight, d = Math.min(window.devicePixelRatio || 1, 2), g = c.getContext('2d'), o;
    while (w * h * d * d > 16e6 && d > 0.5) d /= 1.25;
    c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px';
    g.setTransform(d, 0, 0, d, 0, 0);
    o = base();
    // 題組的題幹和小題各畫一層，板擦只擦掉自己那一層，換小題時不會擦到別題的字
    keys.forEach(function (k, i) {
      var list = ink[k] || [], t = c, q = g;
      if (i && list.some(function (s) { return s.c === 'e'; })) {
        t = document.createElement('canvas'); t.width = c.width; t.height = c.height; q = t.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0);
      }
      list.forEach(function (s) { line(q, s, o); });
      g.globalCompositeOperation = 'source-over';
      if (t !== c) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); }
    });
  }
  function listen(c) {
    var live = {};
    function at(e, o) { var b = c.getBoundingClientRect(); return [(e.clientX - b.left - o.x) / o.w, (e.clientY - b.top - o.y) / o.w]; }
    function down(e, id) {
      if (!pen || e.button > 0) return;
      e.preventDefault();
      var o = base(), pt = at(e, o), to = tool === 'e' ? keys : [keys.length > 1 && pt[1] * o.w > o.h ? keys[1] : keys[0]];
      var s = { c: tool, w: tool === 'e' ? rubSize() / o.w : (thick ? 9 : 4.5) / 1786, p: [pt] };
      to.forEach(function (k) { (ink[k] = ink[k] || []).push(s); });
      undo.push({ k: to[to.length - 1], s: s, to: to }); live[id] = { s: s, o: o, k: 0 };
      if (tool === 'e') { line(c.getContext('2d'), s, o); ring(e); }
      if (c.setPointerCapture && e.pointerId !== undefined) try { c.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function move(e, id) {
      var l = live[id];
      if (tool === 'e' && (l || (e.pointerType && e.pointerType !== 'touch'))) ring(e);
      if (!l) return;
      e.preventDefault();
      var ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [], p = l.s.p;
      (ev.length ? ev : [e]).forEach(function (m) {
        var q = at(m, l.o), z = p[p.length - 1];
        if (Math.abs(q[0] - z[0]) + Math.abs(q[1] - z[1]) > 0.0006) p.push(q);
      });
      if (p.length > 2 && p.length - 1 > l.k) { line(c.getContext('2d'), l.s, l.o, l.k); l.k = p.length - 1; }
    }
    function up(id, touch) { if (touch) ring(); if (live[id]) { delete live[id]; paint(); } }
    // 圓圈：讓老師看到板擦會擦到多大的範圍
    function ring(e) {
      var r = app.querySelector('.ring'), w = rubSize(); if (!r) return;
      r.style.display = e && pen && tool === 'e' ? 'block' : 'none';
      if (e) { r.style.width = r.style.height = w + 'px'; r.style.left = e.clientX - w / 2 + 'px'; r.style.top = e.clientY - w / 2 + 'px'; }
    }
    if (window.PointerEvent) {
      c.addEventListener('pointerdown', function (e) { down(e, e.pointerId); });
      c.addEventListener('pointermove', function (e) { move(e, e.pointerId); });
      ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function (e) { up(e.pointerId, e.pointerType !== 'mouse'); }); });
      c.addEventListener('pointerleave', function () { ring(); });
    } else {
      c.addEventListener('mousedown', function (e) { down(e, 'm'); });
      c.addEventListener('mousemove', function (e) { move(e, 'm'); });
      window.addEventListener('mouseup', function () { up('m', true); });
      var each = function (f) { return function (e) { if (pen) e.preventDefault(); [].forEach.call(e.changedTouches, function (t) { f({ clientX: t.clientX, clientY: t.clientY, preventDefault: function () {} }, t.identifier); }); }; };
      c.addEventListener('touchstart', each(down)); c.addEventListener('touchmove', each(move)); c.addEventListener('touchend', each(function (e, id) { up(id, true); }));
    }
  }
  function penAct(k) {
    var st = app.querySelector('.stage'), i, u, old;
    if (k === 'up' || k === 'down') { st.scrollTop += (k === 'down' ? 0.45 : -0.45) * st.clientHeight; return; }
    if (k === 'undo') {
      for (i = undo.length - 1; i >= 0; i--) if (keys.indexOf(undo[i].k) >= 0) break;
      if (i < 0) return;
      u = undo.splice(i, 1)[0];
      if (u.old) keys.forEach(function (n, m) { ink[n] = u.old[m]; });
      else u.to.forEach(function (n) { ink[n] = ink[n].filter(function (s) { return s !== u.s; }); });
      paint(); return;
    }
    if (k === 'clear') {
      old = keys.map(function (n) { return ink[n] || []; });
      if (old.some(function (a) { return a.length; })) { keys.forEach(function (n) { ink[n] = []; }); undo.push({ k: keys[keys.length - 1], old: old }); paint(); }
      return;
    }
    if (k === 'toggle') pen = !pen; else if (k === 'w') thick = !thick; else if (k.charAt(0) === 'e') { tool = 'e'; if (k.length > 1) rub = +k.charAt(1); } else tool = k;
    i = st.scrollTop; route(); app.querySelector('.stage').scrollTop = i;
  }
  function isFull() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function full() {
    var d = document, e = d.documentElement, f = isFull() ? d.exitFullscreen || d.webkitExitFullscreen : e.requestFullscreen || e.webkitRequestFullscreen;
    var r = f && f.call(isFull() ? d : e);
    if (r && r.catch) r.catch(function () {});
  }

  // 網址：#A、#A-9、#A-9-112、#A-9-all-112-2（科別-單元-年份-題目）
  var pos = {}, last = null;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function route() {
    var h = location.hash.replace(/^#/, ''), a = h.split('-'), s = a[0] === 'B' ? 'B' : 'A', u = parseInt(a[1], 10);
    if (last !== null && !wasProj) pos[last] = window.pageYOffset;
    var y = a[2] && a[2] !== 'all' ? parseInt(a[2], 10) : 0, isUnit = u >= 1 && u <= DATA.units[s].length;
    if (YEARS.indexOf(y) < 0) y = 0;
    if (isUnit && a[3]) {
      if (!wasProj) { part = '18'; size = null; inside = last !== null; }
      wasProj = true;
      project(s, u, y, a[3] + '-' + a[4]);
      return;
    }
    if (isUnit) unit(s, u, y); else home(s);
    window.scrollTo(0, wasProj || !isUnit ? pos[h] || 0 : 0);
    wasProj = false; last = h;
  }
  function act(b) {
    if (b.getAttribute('data-size')) resize(+b.getAttribute('data-size'));
    else if (b.getAttribute('data-pen')) penAct(b.getAttribute('data-pen'));
    else if (b.getAttribute('data-full')) full();
    else if (b.getAttribute('data-part')) { part = b.getAttribute('data-part'); route(); }
    else if (b.getAttribute('data-go')) {
      part = b.getAttribute('data-to');
      if (b.getAttribute('href') === location.hash) route(); else location.replace(b.getAttribute('href'));
    } else if (b.getAttribute('data-exit')) {
      if (isFull()) full();
      if (inside) history.back(); else location.replace(b.getAttribute('href'));
    } else return false;
    return true;
  }
  app.addEventListener('click', function (e) {
    var b = e.target;
    while (b && b !== app) { if (act(b)) { e.preventDefault(); return; } b = b.parentNode; }
  });
  app.addEventListener('contextmenu', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    if (!wasProj || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, b, st = app.querySelector('.stage');
    if (k === 'ArrowDown' || k === 'ArrowUp') st.scrollTop += k === 'ArrowDown' ? 120 : -120;
    else if (k === '+' || k === '=') resize(1);
    else if (k === '-') resize(-1);
    else {
      b = k === 'ArrowRight' || k === 'PageDown' ? '[data-go="next"]' : k === 'ArrowLeft' || k === 'PageUp' ? '[data-go="prev"]' : k === 'Escape' ? '[data-exit]' : '';
      if (!b) return;
      b = app.querySelector(b); if (b) act(b);
    }
    e.preventDefault();
  });
  window.addEventListener('hashchange', route);
  var t; window.addEventListener('resize', function () {
    clearTimeout(t); t = setTimeout(function () { if (app.querySelector('.proj')) fit(); else if (app.querySelector('.home')) route(); }, 150);
  });
  route();
})();
