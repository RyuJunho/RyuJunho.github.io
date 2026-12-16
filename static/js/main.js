/* 연구 소개 전시 페이지 — 상호작용 (외부 라이브러리 없음) */
(function () {
  'use strict';
  var D = window.SITE_DATA;
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EX = 'static/ex/';

  function h(tag, attrs, html) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (html != null) el.innerHTML = html;
    return el;
  }
  function onVisible(el, fn, th) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { fn(); io.disconnect(); } });
    }, { threshold: th || 0.3 });
    io.observe(el);
  }

  /* ── 전후 비교 슬라이더: 왼쪽 = 보정 전, 오른쪽 = 보정 후 ── */
  function Compare(el) {
    el.innerHTML = '';
    this.el = el;
    this.a = h('img', { class: 'cmp-a', alt: '' });
    this.b = h('img', { class: 'cmp-b', alt: '' });
    this.tl = h('span', { class: 'cmp-tag l' });
    this.tr = h('span', { class: 'cmp-tag r' });
    this.range = h('input', { type: 'range', class: 'cmp-range', min: '0', max: '100', step: '0.1', value: '50',
      'aria-label': '비교 막대 위치: 왼쪽은 보정 전, 오른쪽은 보정 후' });
    var line = h('div', { class: 'cmp-line' }, '<span class="cmp-knob" aria-hidden="true">◀▶</span>');
    [this.a, this.b, this.tl, this.tr, this.range, line].forEach(function (n) { el.appendChild(n); });
    var self = this;
    this.listeners = [];
    this.range.addEventListener('input', function () {
      self.setPos(+self.range.value);
      self.listeners.forEach(function (f) { f(); });
    });
    this.range.addEventListener('pointerdown', function () { self.listeners.forEach(function (f) { f(); }); });
  }
  Compare.prototype.setPos = function (p) {
    p = Math.max(0, Math.min(100, p));
    this.el.style.setProperty('--pos', p + '%');
    this.range.value = p;
    this.tl.style.opacity = p < 18 ? 0 : 1;
    this.tr.style.opacity = p > 82 ? 0 : 1;
  };
  Compare.prototype.set = function (o) {
    if (o.ar) this.el.style.setProperty('--ar', o.ar);
    this.a.src = o.left.src; this.a.alt = o.left.alt || o.left.tag;
    this.b.src = o.right.src; this.b.alt = o.right.alt || o.right.tag;
    this.tl.textContent = o.left.tag; this.tr.textContent = o.right.tag;
    this.tr.classList.toggle('gt', !!o.right.gt);
  };
  Compare.prototype.onUser = function (f) { this.listeners.push(f); };

  /* 세 장 비교: 세로 막대 2개로 3등분 */
  function Compare3(el, tags) {
    el.innerHTML = ''; el.classList.add('cmp3');
    this.el = el; this.p = [33.3, 66.7]; this.listeners = [];
    var self = this;
    this.img = [0, 1, 2].map(function (i) { return h('img', { class: 'c3-' + i, alt: '' }); });
    this.tag = tags.map(function (t, i) { return h('span', { class: 'cmp-tag t' + i }, t); });
    this.knob = [0, 1].map(function (i) {
      var line = h('div', { class: 'cmp-line l' + i }, '<span class="cmp-knob">◀▶</span>');
      var k = line.firstChild;
      k.setAttribute('role', 'slider'); k.setAttribute('tabindex', '0');
      k.setAttribute('aria-label', i ? '두 번째 막대: 기존 모델과 정답 편향 반영 사이' : '첫 번째 막대: 원본과 기존 모델 사이');
      k.setAttribute('aria-valuemin', '0'); k.setAttribute('aria-valuemax', '100');
      k.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowLeft' ? -2 : e.key === 'ArrowRight' ? 2 : 0;
        if (!d) return;
        e.preventDefault(); self.emit(); self.move(i, self.p[i] + d);
      });
      return line;
    });
    this.img.concat(this.tag, this.knob).forEach(function (n) { el.appendChild(n); });
    var drag = -1;
    function pct(e) { var r = el.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }
    el.addEventListener('pointerdown', function (e) {
      var x = pct(e);
      drag = Math.abs(x - self.p[0]) <= Math.abs(x - self.p[1]) ? 0 : 1;
      if (self.p[0] === self.p[1]) drag = x < self.p[0] ? 0 : 1;
      el.setPointerCapture(e.pointerId); self.emit(); self.move(drag, x);
    });
    el.addEventListener('pointermove', function (e) { if (drag >= 0) self.move(drag, pct(e)); });
    ['pointerup', 'pointercancel'].forEach(function (t) { el.addEventListener(t, function () { drag = -1; }); });
    this.render();
  }
  Compare3.prototype.emit = function () { this.listeners.forEach(function (f) { f(); }); };
  Compare3.prototype.onUser = function (f) { this.listeners.push(f); };
  Compare3.prototype.move = function (i, v) {
    var gap = 4;
    v = i === 0 ? Math.max(0, Math.min(this.p[1] - gap, v)) : Math.max(this.p[0] + gap, Math.min(100, v));
    this.p[i] = v; this.render();
  };
  Compare3.prototype.setPos = function (a, b) { this.p = [a, b]; this.render(); };
  Compare3.prototype.render = function () {
    var p = this.p, el = this.el;
    el.style.setProperty('--p1', p[0] + '%'); el.style.setProperty('--p2', p[1] + '%');
    this.knob.forEach(function (l, i) { l.firstChild.setAttribute('aria-valuenow', p[i].toFixed(0)); });
    this.tag[0].style.opacity = p[0] < 16 ? 0 : 1;
    this.tag[1].style.opacity = p[1] - p[0] < 16 ? 0 : 1;
    this.tag[2].style.opacity = p[1] > 84 ? 0 : 1;
  };
  Compare3.prototype.set = function (o) {
    if (o.ar) this.el.style.setProperty('--ar', o.ar);
    var self = this;
    o.src.forEach(function (s, i) { self.img[i].src = s; self.img[i].alt = o.alt[i]; });
  };

  /* 저절로 좌우로 움직이는 시연 (사용자가 만지면 멈추고, 한동안 가만두면 다시 시작) */
  function autoSweep(cmp, idleMs) {
    if (REDUCED) { cmp.el.classList.add('hint-anim'); return; }
    var running = true, t0 = null, raf, idle;
    function step(ts) {
      if (!running) return;
      if (t0 == null) t0 = ts;
      var t = (ts - t0) / 1000;
      cmp.setPos(50 + 34 * Math.sin(t * 0.9));
      raf = requestAnimationFrame(step);
    }
    function stop() {
      running = false; cancelAnimationFrame(raf); clearTimeout(idle);
      idle = setTimeout(function () { running = true; t0 = null; raf = requestAnimationFrame(step); }, idleMs || 12000);
    }
    cmp.onUser(stop);
    cmp.el.addEventListener('pointerdown', stop);
    onVisible(cmp.el, function () { raf = requestAnimationFrame(step); }, 0.2);
  }

  /* ── 1. 첫 화면 ── */
  var heroEx = D.cross.filter(function (e) { return e.id === 'c02'; })[0];
  var hero = new Compare(document.getElementById('hero-cmp'));
  hero.set({ ar: heroEx.w / heroEx.h,
    left: { src: EX + 'cross/c02/pre.jpg', tag: '기존 모델', alt: '기존 모델이 보정한 사진. 하늘과 들판이 지나치게 밝다.' },
    right: { src: EX + 'cross/c02/bias.jpg', tag: '정답 편향 반영', alt: '정답 편향을 반영해 보정한 사진. 정답처럼 차분한 밝기다.' } });
  hero.setPos(50);
  autoSweep(hero, 10000);

  /* ── 숫자 올라가기 ── */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var to = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
    if (REDUCED) return;
    el.textContent = (0).toFixed(dec) + suf;
    onVisible(el, function () {
      var t0 = null;
      function f(ts) {
        if (t0 == null) t0 = ts;
        var k = Math.min(1, (ts - t0) / 1200), e = 1 - Math.pow(1 - k, 3);
        el.textContent = (to * e).toFixed(dec) + suf;
        if (k < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    }, 0.6);
  });

  /* ── 2. 전문가 보정본 비교 ── */
  (function () {
    var names = { in: '원본', a: '전문가 A', b: '전문가 B', c: '전문가 C', d: '전문가 D', e: '전문가 E' };
    var keys = ['in', 'a', 'b', 'c', 'd', 'e'];
    var st = { scene: 0, l: 'a', r: 'b' };
    var cmp = new Compare(document.getElementById('exp-cmp'));
    function mk(id, side) {
      var box = document.getElementById(id);
      box.appendChild(h('span', { class: 'lab' }, side === 'l' ? '왼쪽' : '오른쪽'));
      keys.forEach(function (k) {
        var b = h('button', { type: 'button', class: 'chip-btn', 'data-k': k, 'aria-pressed': 'false' },
          k === 'in' ? '원본' : '전문가 ' + k.toUpperCase());
        b.addEventListener('click', function () { st[side] = k; render(); });
        box.appendChild(b);
      });
      return box;
    }
    var L = mk('exp-left', 'l'), R = mk('exp-right', 'r');
    document.querySelectorAll('.scene-pick .chip-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        st.scene = +b.dataset.scene;
        document.querySelectorAll('.scene-pick .chip-btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        render();
      });
    });
    function render() {
      var ex = D.expert[st.scene], base = EX + 'expert/' + ex.id + '/';
      [[L, st.l], [R, st.r]].forEach(function (p) {
        p[0].querySelectorAll('.chip-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === p[1])); });
      });
      cmp.set({ ar: ex.w / ex.h,
        left: { src: base + st.l + '.jpg', tag: names[st.l], alt: names[st.l] + '의 보정본' },
        right: { src: base + st.r + '.jpg', tag: names[st.r], alt: names[st.r] + '의 보정본' } });
    }
    render(); cmp.setPos(50);
  })();

  /* ── 3. 데이터셋별 정답 격자 ── */
  (function () {
    var info = [
      ['MSEC', '과·저노출', '전문가 C가 보정한 사진'], ['LCDP', '과·저노출', '전문가 C가 보정한 사진'],
      ['SICE-v2', '과·저노출', '연속 촬영 중 중간 노출 사진'], ['LOLv1', '저조도', '노출을 길게 해 다시 찍은 사진'],
      ['LOLv2-Real', '저조도', '노출을 길게 해 다시 찍은 사진'], ['LOLv2-Syn', '저조도', '어둡게 만들기 전의 원본'],
      ['LSRW-Huawei', '저조도', 'Huawei 휴대폰으로 찍은 사진'], ['LSRW-Nikon', '저조도', 'Nikon 카메라로 찍은 사진']];
    var g = document.getElementById('ds-grid');
    info.forEach(function (r) {
      var imgs = D.group[r[0]].slice(0, 4).map(function (f) {
        return '<img src="' + EX + 'group/' + f + '" alt="" loading="lazy">';
      }).join('');
      g.appendChild(h('div', { class: 'ds' }, '<div class="imgs">' + imgs + '</div><b>' + r[0] + '</b><span>' + r[1] + ' · 정답: ' + r[2] + '</span>'));
    });
  })();

  /* ── 4. 흐름 그림 ── */
  (function () {
    var grp = document.getElementById('flow-group');
    D.group['LOLv2-Real'].forEach(function (f) { grp.appendChild(h('img', { src: EX + 'group/' + f, alt: '' })); });
    var vec = document.getElementById('flow-vec');
    for (var i = 0; i < 16; i++) {
      var v = 18 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 82;
      vec.appendChild(h('i', { style: '--h:' + v.toFixed(0) + '%' }));
    }
    var flow = document.getElementById('flow');
    flow.querySelectorAll('[data-step]').forEach(function (p) { p.classList.add('on'); });
    /* 세로 연결선을 어댑터 상자 가운데에 맞춤 */
    var down = flow.querySelector('.flow-down'), ad = flow.querySelector('.n-ad .box');
    function align() {
      down.style.setProperty('--dx', '0px');
      var a = ad.getBoundingClientRect(), d = down.getBoundingClientRect();
      down.style.setProperty('--dx', (a.left + a.width / 2 - (d.left + d.width / 2)).toFixed(1) + 'px');
    }
    /* 제안 구조(정답 8장 → ECG 인코더 → 정답 편향 벡터 → 어댑터 → 최종 보정 결과)를 연한 색 6각형 영역으로 표시 */
    var NS = 'http://www.w3.org/2000/svg';
    var svgR = document.createElementNS(NS, 'svg');
    svgR.setAttribute('class', 'flow-svg'); svgR.setAttribute('aria-hidden', 'true');
    flow.insertBefore(svgR, flow.firstChild);
    var rows = flow.querySelectorAll('.flow-row'), row1 = rows[0];
    function box(els, pad) {
      var f = flow.getBoundingClientRect(), ox = f.left + flow.clientLeft, oy = f.top + flow.clientTop;
      var L = 1e9, T = 1e9, Rt = -1e9, B = -1e9;
      els.forEach(function (e) { var r = e.getBoundingClientRect(); L = Math.min(L, r.left); T = Math.min(T, r.top); Rt = Math.max(Rt, r.right); B = Math.max(B, r.bottom); });
      return { l: L - ox - pad, t: T - oy - pad, r: Rt - ox + pad, b: B - oy + pad };
    }
    /* 꼭짓점을 둥글린 다각형 경로 */
    function roundPath(pts, rad) {
      var n = pts.length, d = '';
      for (var i = 0; i < n; i++) {
        var p = pts[i], a = pts[(i + n - 1) % n], c = pts[(i + 1) % n];
        var da = Math.hypot(a[0] - p[0], a[1] - p[1]), dc = Math.hypot(c[0] - p[0], c[1] - p[1]);
        var r = Math.min(rad, da / 2, dc / 2);
        var s0 = [p[0] + (a[0] - p[0]) / da * r, p[1] + (a[1] - p[1]) / da * r];
        var s1 = [p[0] + (c[0] - p[0]) / dc * r, p[1] + (c[1] - p[1]) / dc * r];
        d += (i ? 'L' : 'M') + s0[0].toFixed(1) + ' ' + s0[1].toFixed(1) + 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + s1[0].toFixed(1) + ' ' + s1[1].toFixed(1);
      }
      return d + 'Z';
    }
    function region() {
      var stacked = getComputedStyle(row1).flexDirection === 'column';
      var gt = flow.querySelector('.n-data'), enc = flow.querySelector('.n-enc'), vec = flow.querySelector('.n-vec');
      var adn = flow.querySelector('.n-ad'), out = rows[1].lastElementChild;
      row1.style.transform = '';
      if (!stacked) {
        var dx = adn.getBoundingClientRect().right - vec.getBoundingClientRect().right;
        row1.style.transform = 'translateX(' + dx.toFixed(1) + 'px)';
      }
      var A = box([gt, enc, vec], 14), B = box([adn, out], 14);
      A.t -= 18;
      svgR.setAttribute('width', flow.clientWidth); svgR.setAttribute('height', flow.clientHeight);
      var d;
      if (stacked) {
        d = roundPath([[A.l, A.t], [A.r, A.t], [A.r, A.b], [A.l, A.b]], 16) + roundPath([[B.l, B.t], [B.r, B.t], [B.r, B.b], [B.l, B.b]], 16);
      } else {
        var Rx = Math.max(A.r, B.r), mid = A.b + 4;
        /* 어댑터 바로 앞 화살표 끝(화살촉 포함)과 어댑터 사이 가운데에 경계를 둠 */
        var arIn = adn.previousElementSibling, f = flow.getBoundingClientRect();
        var tip = arIn.getBoundingClientRect().right + 2 - f.left - flow.clientLeft;
        var nodeL = vis(adn).getBoundingClientRect().left - f.left - flow.clientLeft;
        var lab = adn.querySelector('b').getBoundingClientRect().left - f.left - flow.clientLeft;
        B.l = (tip + Math.min(nodeL, lab)) / 2;
        d = roundPath([[A.l, A.t], [Rx, A.t], [Rx, B.b], [B.l, B.b], [B.l, mid], [A.l, mid]], 16);
      }
      var tx = (stacked ? A.r : Math.max(A.r, B.r)) - 14;
      svgR.innerHTML = '<path d="' + d + '"/><text x="' + tx.toFixed(1) + '" y="' + (A.t + 18).toFixed(1) + '" text-anchor="end">제안 구조</text>';
    }
    function vis(node) { return node.querySelector('.ph, .box, .mini-grid, .vec') || node; }
    function arrows(stacked) {
      flow.querySelectorAll('.flow-row > .arrow').forEach(function (ar) {
        ar.style.transform = '';
        if (stacked) return;
        var cy = function (n) { var r = vis(n).getBoundingClientRect(); return r.top + r.height / 2; };
        var mid = (cy(ar.previousElementSibling) + cy(ar.nextElementSibling)) / 2;
        var r = ar.getBoundingClientRect();
        ar.style.transform = 'translateY(' + (mid - (r.top + r.height / 2)).toFixed(1) + 'px)';
      });
    }
    function relayout() {
      arrows(getComputedStyle(row1).flexDirection === 'column');
      align(); region();
    }
    relayout(); window.addEventListener('resize', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    window.addEventListener('load', relayout);
  })();

  /* ── 정답 편향 지도 (t-SNE) ── */
  (function () {
    var T = D.tsne, W = 1000, H = 700, P = 34;
    var col = { 'MSEC': '#2a78d6', 'LCDP': '#eb6834', 'SICE-v2': '#008300', 'LOLv1': '#e34948', 'LOLv2-Real': '#6250d6',
      'LOLv2-Syn': '#1baf7a', 'LSRW-Huawei': '#e87ba4', 'LSRW-Nikon': '#d29200' };
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '데이터셋 8개의 정답 편향 벡터 분포. 같은 데이터셋끼리 모인다.');
    var groups = {}, sums = {};
    T.names.forEach(function (n) {
      var g = document.createElementNS(NS, 'g'); g.dataset.n = n; groups[n] = g; svg.appendChild(g); sums[n] = [];
    });
    T.pts.forEach(function (p) {
      var n = T.names[p[2]], x = P + p[0] * (W - 2 * P), y = P + (1 - p[1]) * (H - 2 * P), m;
      if (p[3]) {
        m = document.createElementNS(NS, 'path');
        m.setAttribute('d', 'M' + x + ' ' + (y - 6) + 'L' + (x + 5.5) + ' ' + (y + 4) + 'L' + (x - 5.5) + ' ' + (y + 4) + 'Z');
        m.setAttribute('fill', col[n]); m.setAttribute('stroke', '#222'); m.setAttribute('stroke-width', '0.8');
      } else {
        m = document.createElementNS(NS, 'circle');
        m.setAttribute('cx', x); m.setAttribute('cy', y); m.setAttribute('r', 4.2);
        m.setAttribute('fill', col[n]); m.setAttribute('fill-opacity', '0.5');
        sums[n].push([x, y]);
      }
      groups[n].appendChild(m);
    });
    var labels = document.createElementNS(NS, 'g');
    function med(a) { a = a.slice().sort(function (p, q) { return p - q; }); return a[a.length >> 1]; }
    function addText(x, y, txt, n, cls, anchor) {
      var t = document.createElementNS(NS, 'text');
      t.setAttribute('x', Math.min(W - 8, Math.max(8, x))); t.setAttribute('y', Math.min(H - 8, Math.max(24, y)));
      t.setAttribute('text-anchor', anchor || 'middle'); t.setAttribute('fill', col[n]); t.dataset.n = n;
      if (cls) t.setAttribute('class', cls);
      t.textContent = txt; labels.appendChild(t);
    }
    /* 이름표: 기본은 무리 위, 겹치는 곳은 아래·옆 */
    var place = { 'LOLv2-Real': 'below', 'LCDP': 'right', 'LSRW-Nikon': 'right', 'LSRW-Huawei': 'right' };
    T.names.forEach(function (n) {
      var xs = sums[n].map(function (q) { return q[0]; }), ys = sums[n].map(function (q) { return q[1]; });
      var mx = med(xs), my = med(ys), pl = place[n];
      if (pl === 'below') addText(mx, Math.max.apply(null, ys) + 30, n, n);
      else if (pl === 'right') addText(Math.max.apply(null, xs) + 12, my + 8, n, n, null, 'start');
      else addText(mx, Math.min.apply(null, ys) - 14, n, n);
    });
    /* 자기 무리에서 떨어진 평가용 정답 표시 */
    ['LOLv1', 'LOLv2-Real', 'LSRW-Nikon'].forEach(function (n) {
      var tp = T.pts.filter(function (p) { return p[3] && T.names[p[2]] === n; });
      var x = med(tp.map(function (p) { return P + p[0] * (W - 2 * P); })), y = Math.max.apply(null, tp.map(function (p) { return P + (1 - p[1]) * (H - 2 * P); }));
      addText(x, y + 26, n + ' 평가용', n, 'sub');
    });
    svg.appendChild(labels);
    var fig = document.getElementById('tsne');
    fig.appendChild(svg);
    fig.appendChild(h('div', { class: 'tsne-key' },
      '<span><i class="dot"></i>훈련용 정답</span><span><i class="tri"></i>평가용 정답</span>'));
    var leg = document.getElementById('tsne-legend'), focus = null;
    T.names.forEach(function (n) {
      var b = h('button', { type: 'button', class: 'chip-btn', 'aria-pressed': 'false' }, '<i style="background:' + col[n] + '"></i>' + n);
      b.addEventListener('click', function () {
        focus = focus === n ? null : n;
        leg.querySelectorAll('.chip-btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b && focus === n)); });
        Object.keys(groups).forEach(function (k) { groups[k].classList.toggle('dim', !!focus && k !== focus); });
        labels.querySelectorAll('text').forEach(function (t) { t.classList.toggle('dim', !!focus && t.dataset.n !== focus); });
      });
      leg.appendChild(b);
    });
  })();

  /* ── 5. 예시 갤러리 ── */
  function Gallery(root, list, dir) {
    var NAMES = ['원본', '기존 모델', '정답 편향 반영'];
    var st = { i: 0 };
    var main = h('div', { class: 'g-main' });
    var box = h('div', { class: 'cmp' }); main.appendChild(box);
    var cmp = new Compare3(box, NAMES);
    var info = h('div', { class: 'g-info' });
    var thumbs = h('div', { class: 'thumbs', role: 'group', 'aria-label': '예시 고르기' });
    list.forEach(function (e, i) {
      var b = h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': e.model + ', ' + e.target + ' 예시' },
        '<img src="' + EX + dir + '/' + e.id + '/thumb.jpg" alt="" loading="lazy"><span>' + e.target + '</span>');
      b.addEventListener('click', function () { st.i = i; stopAuto(); render(); cmp.setPos(33.3, 66.7); });
      thumbs.appendChild(b);
    });
    var bar = h('div', { class: 'g-bar' });
    var auto = h('button', { type: 'button', class: 'btn' }, '▶ 자동으로 넘기기');
    bar.appendChild(auto);
    bar.appendChild(h('span', null, '아래 사진을 눌러 다른 예시를 볼 수 있습니다. (' + list.length + '개)'));
    root.appendChild(info); root.appendChild(main); root.appendChild(thumbs); root.appendChild(bar);

    function render() {
      var e = list[st.i], base = EX + dir + '/' + e.id + '/';
      thumbs.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === st.i)); });
      cmp.set({ ar: e.w / e.h, src: [base + 'in.jpg', base + 'pre.jpg', base + 'bias.jpg'],
        alt: ['원본 사진', '기존 모델의 보정 결과', '정답 편향을 반영한 보정 결과'] });
      var max = 35, rows = [['pre', '기존 모델'], ['bias', '정답 편향 반영']];
      info.innerHTML =
        '<div class="g-gt"><span>정답</span><img src="' + base + 'gt.jpg" alt="정답 사진"></div>' +
        '<div class="story"><div>기존 모델: <b class="from">' + e.model + '</b></div>' +
        '<div>학습 데이터셋: <b class="from">' + (e.train || '공개 가중치') + '</b></div>' +
        '<div>보정할 데이터셋: <b>' + e.target + '</b></div></div>' +
        '<h4>정답과 닮은 점수 <b class="psnr-k">PSNR ↑</b> <span class="up">두 사진이 픽셀 단위로 얼마나 같은지 나타내는 점수입니다(단위 dB).</span></h4><div class="bars">' + rows.map(function (r) {
          var w = Math.min(100, e.psnr[r[0]] / max * 100);
          var pos = w > 62 ? '' : ' style="left:calc(' + w.toFixed(1) + '% + 6px);color:var(--ink)"';
          return '<div class="bar-row"><span class="name">' + r[1] + '</span><div class="bar ' + r[0] + '"><i style="width:' +
            w.toFixed(1) + '%"></i><span' + pos + '>' + e.psnr[r[0]].toFixed(2) + '</span></div></div>';
        }).join('') + '</div>';
    }
    var at = null;
    function stopAuto() { if (at) { clearInterval(at); at = null; auto.textContent = '▶ 자동으로 넘기기'; } }
    cmp.onUser(stopAuto);
    auto.addEventListener('click', function () {
      if (at) { stopAuto(); return; }
      auto.textContent = '⏸ 멈추기';
      at = setInterval(function () { st.i = (st.i + 1) % list.length; render(); sweepOnce(); }, 6000);
      sweepOnce();
    });
    function sweepOnce() {
      if (REDUCED) return;
      var t0 = null;
      function f(ts) {
        if (t0 == null) t0 = ts;
        var k = (ts - t0) / 2600, d = 22 * Math.sin(k * Math.PI * 2) * (1 - k);
        cmp.setPos(33.3 + d, 66.7 + d);
        if (k < 1) requestAnimationFrame(f); else cmp.setPos(33.3, 66.7);
      }
      requestAnimationFrame(f);
    }
    render();
  }
  Gallery(document.getElementById('g-cross'), D.cross, 'cross');
})();
