(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history && !location.hash) { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); }
  var clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var $ = function (s) { return document.querySelector(s); };
  function prog(el) { var r = el.getBoundingClientRect(), d = r.height - innerHeight; return d > 0 ? clamp(-r.top / d) : 0; }

  // smooth scrolling (falls back to native if the library is unavailable)
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.09, anchors: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  function scrollToY(y) { if (lenis) lenis.scrollTo(y); else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); }
  if (!lenis) {
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = document.querySelector(a.getAttribute('href')); if (!t) return;
        e.preventDefault(); scrollToY(t.getBoundingClientRect().top + scrollY);
      });
    });
  }

  // split headings into words
  document.querySelectorAll('.split').forEach(function (el) {
    var wi = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            var o = document.createElement('span'); o.className = 'w';
            var inner = document.createElement('span'); inner.textContent = w;
            inner.style.transitionDelay = (wi++ * 0.07) + 's';
            o.appendChild(inner); frag.appendChild(o);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') { walk(ch); }
      });
    })(el);
  });

  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    var to = +el.dataset.count, from = +(el.dataset.from || 0), t0 = null, dur = 1600;
    if (reduce) { el.textContent = to; return; }
    (function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(performance.now());
  }

  // generic reveals (outside scripted scenes)
  var pending = Array.prototype.filter.call(document.querySelectorAll('.reveal, .split'), function (el) {
    return !el.closest('.hero') && !el.closest('.about-layer');
  });
  function revealCheck() {
    var lim = innerHeight * 0.88;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < lim && r.bottom > 0) { el.classList.add('in'); return false; }
      return true;
    });
  }

  /* ---------- Scene A: panel -> arch -> flip -> about ---------- */
  var sceneA = $('#sceneA'), aBg = $('#aBg'), morph = $('#morph'), bigCopy = $('#bigCopy'), archCopy = $('#archCopy'), aboutLayer = $('#aboutLayer');
  var stats = document.querySelectorAll('.stat');
  function sceneAUpdate() {
    var p = prog(sceneA), vw = innerWidth, vh = innerHeight;
    var W = Math.min(340, vw * (vw < 860 ? 0.62 : 0.7)), H = W * 1.36;
    var s = ease(seg(p, 0.06, 0.26));
    morph.style.width = lerp(vw, W, s) + 'px';
    morph.style.height = lerp(vh, H, s) + 'px';
    morph.style.setProperty('--rt', lerp(28, W / 2, s) + 'px');
    morph.style.setProperty('--rb', lerp(28, 22, s) + 'px');
    bigCopy.style.opacity = 1 - seg(s, 0, 0.35);
    archCopy.style.opacity = seg(s, 0.75, 1);
    aBg.style.opacity = seg(p, 0, 0.04);
    var so = seg(p, 0.26, 0.34) * (1 - seg(p, 0.5, 0.56));
    var ln = seg(p, 0.29, 0.42);
    stats.forEach(function (st, i) {
      st.style.opacity = so;
      st.style.transform = 'translateY(' + (1 - seg(p, 0.26, 0.36)) * 24 + 'px)';
      st.style.setProperty('--l', ln);
    });
    if (p > 0.3) stats.forEach(function (st) { var n = st.querySelector('[data-count]'); if (n) countUp(n); });
    var rot = ease(seg(p, 0.56, 0.7)) * 180;
    morph.style.transform = 'translate(-50%,-50%) rotateY(' + rot + 'deg)';
    var e = ease(seg(p, 0.71, 0.86));
    var showAbout = p > 0.705;
    aboutLayer.style.visibility = showAbout ? 'visible' : 'hidden';
    morph.style.visibility = p > 0.72 ? 'hidden' : 'visible';
    var x0 = (vw - W) / 2 * (1 - e), y0 = (vh - H) / 2 * (1 - e), r1 = lerp(W / 2, 0, e), r2 = lerp(22, 0, e);
    aboutLayer.style.clipPath = 'inset(' + y0 + 'px ' + x0 + 'px ' + y0 + 'px ' + x0 + 'px round ' + r1 + 'px ' + r1 + 'px ' + r2 + 'px ' + r2 + 'px)';
    aboutLayer.classList.toggle('in', e > 0.8);
    return p;
  }

  /* ---------- Scene W: selected work carousel ---------- */
  var sceneW = $('#work'), introCard = $('#introCard'), carousel = $('#carousel'), wBottom = $('#wBottom');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.wcard'));
  var wActive = -1;
  var W0 = 0.22, W1 = 0.92;
  function sceneWUpdate() {
    var p = prog(sceneW), n = cards.length, vh = innerHeight;
    var t = ease(seg(p, 0, 0.13));
    introCard.style.transform = 'translate(-50%,-50%) translateY(' + (1 - t) * vh * 0.55 + 'px) scale(' + lerp(0.75, 1, t) + ')';
    introCard.style.opacity = 1 - seg(p, 0.15, 0.21);
    var co = seg(p, 0.16, 0.23);
    carousel.style.opacity = co;
    wBottom.style.opacity = co;
    var pos = seg(p, W0, W1) * (n - 1);
    cards.forEach(function (c, i) {
      var o = i - pos, a = Math.abs(o);
      c.style.transform = 'translate(-50%,-50%) translateX(' + (o * 62) + '%) translateZ(' + (-a * 260) + 'px) rotateY(' + (clamp(-o, -1, 1) * 38) + 'deg)';
      c.style.opacity = a > 1.7 ? 0 : 1 - a * 0.3;
      c.style.zIndex = 100 - Math.round(a * 10);
      c.style.filter = 'brightness(' + (1 - Math.min(a, 1) * 0.45) + ')';
    });
    var act = Math.round(pos);
    if (act !== wActive) {
      wActive = act;
      wBottom.classList.add('swap');
      setTimeout(function () {
        var c = cards[wActive];
        $('#wTag').textContent = c.dataset.tag; $('#wTitle').textContent = c.dataset.title; $('#wDesc').textContent = c.dataset.desc;
        $('#wnum').textContent = ('0' + (wActive + 1)).slice(-2);
        $('#wTotal').textContent = ('0' + cards.length).slice(-2);
        $('#wLink').href = c.dataset.url;
        wBottom.classList.remove('swap');
      }, 220);
    }
  }
  function goWork(i) {
    var n = cards.length; i = clamp(i, 0, n - 1);
    var r = sceneW.getBoundingClientRect(), top = r.top + scrollY, len = r.height - innerHeight;
    scrollToY(top + (W0 + (i / (n - 1)) * (W1 - W0)) * len + 2);
  }
  $('#wPrev').addEventListener('click', function () { goWork(wActive - 1); });
  $('#wNext').addEventListener('click', function () { goWork(wActive + 1); });
  cards.forEach(function (c, i) { c.addEventListener('click', function () { goWork(i); }); });
  document.addEventListener('keydown', function (e) {
    var r = sceneW.getBoundingClientRect();
    if (r.top <= 0 && r.bottom >= innerHeight) { if (e.key === 'ArrowLeft') goWork(wActive - 1); if (e.key === 'ArrowRight') goWork(wActive + 1); }
  });

  /* ---------- Scene P: core projects ---------- */
  var sceneP = $('#projects'), projs = document.querySelectorAll('.proj'), tabs = document.querySelectorAll('#pTabs button');
  var pActive = -1;
  function scenePUpdate() {
    var p = prog(sceneP), n = projs.length;
    var i = Math.min(n - 1, Math.floor(p * n));
    if (i !== pActive) {
      pActive = i;
      projs.forEach(function (el, k) { el.classList.toggle('active', k === i); });
      tabs.forEach(function (el, k) { el.classList.toggle('on', k === i); });
    }
  }
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      var r = sceneP.getBoundingClientRect(), top = r.top + scrollY, len = r.height - innerHeight;
      scrollToY(top + ((i + 0.5) / projs.length) * len);
    });
  });

  /* ---------- Scene J: journey dial ---------- */
  var steps = [
    { y: '2025', when: '2025', what: 'Started BTech, Information Technology', where: 'LBS College of Engineering, Kasaragod', desc: 'The start of my degree and my first steps in programming.' },
    { y: '2026', when: 'DBMS subject', what: 'Built HostelCare', where: 'DBMS project', desc: 'A hostel complaint management system with student, warden and admin portals.' },
    { y: 'Now', when: 'Now', what: 'Preparing for internships', where: 'Through NxtWave', desc: 'Learning and practising toward my first internship.' },
    { y: '2029', when: '2029', what: 'Graduation (expected)', where: 'BTech, Information Technology', desc: '' },
    { y: 'Next', when: 'Next', what: 'AI Engineer', where: 'The goal I\'m working toward', desc: '' }
  ];
  var sceneJ = $('#journey'), jWipe = $('#jWipe'), jDark = $('#jDark'), jProg = $('#jProg'), jDot = $('#jDot'), jYear = $('#jYear'), jItem = $('#jItem');
  var L = jProg.getTotalLength();
  jProg.style.strokeDasharray = L; jProg.style.strokeDashoffset = L;
  var ns = 'http://www.w3.org/2000/svg', ticksG = $('#jTicks'), tickEls = [];
  function ang(t) { return (135 + 270 * t) * Math.PI / 180; }
  steps.forEach(function (s, k) {
    var a = ang(k / (steps.length - 1));
    var tx = document.createElementNS(ns, 'text');
    tx.setAttribute('class', 'tick'); tx.setAttribute('x', 200 + 186 * Math.cos(a)); tx.setAttribute('y', 200 + 186 * Math.sin(a));
    tx.textContent = s.y.toUpperCase(); ticksG.appendChild(tx); tickEls.push(tx);
    var i = document.createElement('i'); $('#jSteps').appendChild(i);
  });
  var stepBars = document.querySelectorAll('#jSteps i');
  var jActive = -1;
  function setJ(i) {
    jActive = i;
    jYear.classList.add('swap'); jItem.classList.add('swap');
    tickEls.forEach(function (t, k) { t.classList.toggle('on', k === i); });
    stepBars.forEach(function (b, k) { b.classList.toggle('on', k <= i); });
    setTimeout(function () {
      var s = steps[jActive];
      jYear.textContent = s.y;
      jItem.querySelector('.when').textContent = s.when; jItem.querySelector('.what').textContent = s.what;
      jItem.querySelector('.where').textContent = s.where; jItem.querySelector('.desc').textContent = s.desc;
      jYear.classList.remove('swap'); jItem.classList.remove('swap');
    }, 200);
  }
  function sceneJUpdate() {
    var p = prog(sceneJ), n = steps.length;
    jWipe.style.clipPath = 'circle(' + ease(seg(p, 0, 0.14)) * 150 + '% at 50% 100%)';
    var t = seg(p, 0.16, 0.86);
    jProg.style.strokeDashoffset = L * (1 - t);
    var a = ang(t);
    jDot.setAttribute('cx', 200 + 150 * Math.cos(a)); jDot.setAttribute('cy', 200 + 150 * Math.sin(a));
    var i = Math.min(n - 1, Math.round(t * (n - 1)));
    if (i !== jActive) setJ(i);
    jDark.style.clipPath = 'circle(' + ease(seg(p, 0.9, 1)) * 150 + '% at 50% 100%)';
  }

  /* ---------- Skill bubbles: fall with gravity, drag to throw ---------- */
  var box = $('#bubbles');
  var bs = Array.prototype.map.call(box.children, function (el) { return { el: el, base: +el.dataset.s }; });
  var BW = 0, BH = 0, mouse = { x: -999, y: -999 }, running = false, started = false, drag = null;
  function sizeBubbles() {
    BW = box.clientWidth; BH = box.clientHeight;
    var k = BW < 600 ? 0.62 : BW < 1000 ? 0.85 : 1;
    bs.forEach(function (b) { var s = b.base * k; b.el.style.setProperty('--s', s + 'px'); b.r = s / 2; });
  }
  function drawB(b) { b.el.style.transform = 'translate(' + (b.x - b.r) + 'px,' + (b.y - b.r) + 'px)'; }
  function dropBubbles() {
    bs.forEach(function (b, i) {
      b.x = b.r + Math.random() * (BW - 2 * b.r);
      b.y = -b.r - i * 70 - Math.random() * 60;
      b.vx = (Math.random() - 0.5) * 2; b.vy = 0;
    });
  }
  function staticLayout() {
    var x = 0, y = BH;
    bs.forEach(function (b) {
      if (x + 2 * b.r > BW) { x = 0; y -= 2 * b.r; }
      b.x = x + b.r; b.y = y - b.r; x += 2 * b.r + 6; drawB(b);
    });
  }
  function stepB() {
    if (!running) return;
    for (var it = 0; it < 2; it++) {
      bs.forEach(function (b) {
        if (b === drag) return;
        var dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < b.r + 60 && d > 0) { var f = (b.r + 60 - d) / 60 * 0.6; b.vx += dx / d * f; b.vy += dy / d * f; }
        b.vy += 0.22; b.vx *= 0.992; b.vy *= 0.992;
        b.x += b.vx / 2; b.y += b.vy / 2;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
        if (b.x > BW - b.r) { b.x = BW - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
        if (b.y > BH - b.r) { b.y = BH - b.r; b.vy = -Math.abs(b.vy) * 0.3; b.vx *= 0.96; }
      });
      for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) {
        var A = bs[i], C = bs[j], dx = C.x - A.x, dy = C.y - A.y, d = Math.hypot(dx, dy) || 0.01, ov = A.r + C.r - d;
        if (ov > 0) {
          var nx = dx / d, ny = dy / d, wa = A === drag ? 0 : 0.5, wc = C === drag ? 0 : 0.5;
          if (wa + wc === 0) continue;
          var tot = wa + wc; A.x -= nx * ov * wa / tot; A.y -= ny * ov * wa / tot; C.x += nx * ov * wc / tot; C.y += ny * ov * wc / tot;
          var rv = (C.vx - A.vx) * nx + (C.vy - A.vy) * ny;
          if (rv < 0) { var imp = rv * 0.6; if (A !== drag) { A.vx += imp * nx; A.vy += imp * ny; } if (C !== drag) { C.vx -= imp * nx; C.vy -= imp * ny; } }
        }
      }
    }
    bs.forEach(drawB);
    requestAnimationFrame(stepB);
  }
  function rel(e) { var r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  box.addEventListener('pointermove', function (e) {
    var p = rel(e); mouse.x = p.x; mouse.y = p.y;
    if (drag) { drag.vx = (p.x - drag.x); drag.vy = (p.y - drag.y); drag.x = p.x; drag.y = p.y; }
  });
  box.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
  bs.forEach(function (b) {
    if (b.el.classList.contains('deco')) return;
    b.el.addEventListener('pointerdown', function (e) { drag = b; b.el.style.cursor = 'grabbing'; b.el.setPointerCapture && b.el.setPointerCapture(e.pointerId); e.preventDefault(); });
  });
  window.addEventListener('pointerup', function () { if (drag) drag.el.style.cursor = ''; drag = null; });
  sizeBubbles();
  if (reduce) staticLayout(); else bs.forEach(function (b) { b.x = -999; b.y = -999; });
  function bubblesCheck() {
    if (reduce) return;
    var r = box.getBoundingClientRect(), vis = r.top < innerHeight * 0.8 && r.bottom > 0;
    if (vis && !started) { started = true; dropBubbles(); }
    if (vis && !running && started) { running = true; requestAnimationFrame(stepB); }
    if (!vis && running && (r.bottom < -200 || r.top > innerHeight + 200)) running = false;
  }

  /* ---------- global scroll loop ---------- */
  var nav = $('#nav'), bar = $('#progress'), lastY = 0, ticking = false;
  var links = document.querySelectorAll('nav ul a');
  var targets = Array.prototype.map.call(links, function (a) { return document.querySelector(a.getAttribute('href')); });
  function onScroll() {
    ticking = false;
    var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    nav.classList.toggle('hide', y > lastY + 2 && y > 300);
    if (y < lastY - 2) nav.classList.remove('hide');
    lastY = y;
    var pA = sceneAUpdate(); sceneWUpdate(); scenePUpdate(); sceneJUpdate();
    // dark text on light sections
    var sk = $('#skills').getBoundingClientRect(), jr = sceneJ.getBoundingClientRect();
    var onLight = (pA > 0.78 && $('#sceneA').getBoundingClientRect().bottom > 60) || (sk.top < 60 && sk.bottom > 60) || (jr.top < 60 && jr.bottom > 60 && prog(sceneJ) < 0.94);
    nav.classList.toggle('on-light', onLight);
    var cur = -1;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top < innerHeight * 0.45) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('active', i === cur); });
    revealCheck(); bubblesCheck();
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  if (lenis) lenis.on('scroll', req);
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { sizeBubbles(); if (reduce) staticLayout(); onScroll(); });

  // duplicate the hero strip for a seamless loop
  var track = $('#stripTrack'); track.innerHTML += track.innerHTML;

  onScroll();
  setTimeout(function () {
    document.body.classList.add('loaded');
    document.querySelectorAll('.hero .split').forEach(function (el) { el.classList.add('in'); });
  }, 120);
})();
