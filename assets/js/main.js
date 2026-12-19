(function () {
  'use strict';
  var root = document.documentElement;

  // ---------- Theme toggle ----------
  var toggle = document.getElementById('themeToggle');
  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // ---------- Mobile menu ----------
  var menuBtn = document.getElementById('menuToggle');
  var links = document.getElementById('navLinks');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { links.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  // ---------- Nav border on scroll + current section ----------
  var nav = document.querySelector('.nav');
  var onScroll = function () { if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var navAnchors = Array.prototype.slice.call(document.querySelectorAll('.nav__links a'));
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navAnchors.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navAnchors.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) secObs.observe(s);
    });
  }

  // ---------- Reveal on scroll ----------
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revObs.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { revObs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  // ---------- Project filters ----------
  var chips = document.querySelectorAll('.chip[data-filter]');
  var projects = document.querySelectorAll('.project[data-cat]');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      var track = document.querySelector('.projects');
      if (track) track.scrollLeft = 0;   // after filtering, show the first matching card
      projects.forEach(function (p) {
        var cats = p.getAttribute('data-cat').split(' ');
        var show = f === 'all' || cats.indexOf(f) !== -1;
        p.classList.toggle('is-hidden', !show);
        if (show) p.classList.add('is-in');
      });
    });
  });

  // ---------- R² bar chart (data from the published paper, Table 2) ----------
  var data = [
    { coin: 'DOGE', name: 'Dogecoin', r2: 0.98, mape: '4.69%' },
    { coin: 'XRP',  name: 'Ripple',   r2: 0.96, mape: '4.96%' },
    { coin: 'BNB',  name: 'Binance Coin', r2: 0.82, mape: '3.48%' }
  ];
  var chart = document.getElementById('r2Chart');
  var tip = document.getElementById('chartTip');
  if (chart) {
    var html = data.map(function (d) {
      return '<div class="bar-row" tabindex="0" data-coin="' + d.coin + '">' +
        '<span class="bar-row__label">' + d.coin + '</span>' +
        '<span class="bar-row__track"><span class="bar-row__fill" data-w="' + (d.r2 * 100) + '"></span></span>' +
        '<span class="bar-row__value">' + d.r2.toFixed(2) + '</span>' +
        '</div>';
    }).join('');
    html += '<div class="bar-axis" aria-hidden="true"><span></span><span class="bar-axis__ticks">' +
      [0, 0.2, 0.4, 0.6, 0.8, 1].map(function (t) {
        return '<span style="left:' + (t * 100) + '%">' + (t === 0 ? '0' : t.toFixed(1)) + '</span>';
      }).join('') + '</span><span></span></div>';
    chart.innerHTML = html;

    var fills = chart.querySelectorAll('.bar-row__fill');
    var grow = function () { fills.forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; }); };
    if ('IntersectionObserver' in window) {
      var cObs = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { grow(); cObs.disconnect(); } }, { threshold: 0.3 });
      cObs.observe(chart);
    } else { grow(); }

    var card = chart.closest('.chart-card');
    var show = function (row) {
      var d = data.filter(function (x) { return x.coin === row.getAttribute('data-coin'); })[0];
      var fill = row.querySelector('.bar-row__fill');
      var cr = card.getBoundingClientRect(), fr = fill.getBoundingClientRect();
      tip.innerHTML = '<strong>' + d.name + ' (' + d.coin + ')</strong><br>R² ' + d.r2.toFixed(2) + ' · MAPE ' + d.mape;
      tip.style.left = Math.min(Math.max(fr.right - cr.left, 90), cr.width - 90) + 'px';
      tip.style.top = (fr.top - cr.top) + 'px';
      tip.classList.add('is-visible');
    };
    var hide = function () { tip.classList.remove('is-visible'); };
    chart.querySelectorAll('.bar-row').forEach(function (row) {
      row.addEventListener('mouseenter', function () { show(row); });
      row.addEventListener('focus', function () { show(row); });
      row.addEventListener('mouseleave', hide);
      row.addEventListener('blur', hide);
    });
  }

  // ---------- Actual vs predicted (real Bi-LSTM test-set output) ----------
  var CD = window.CRYPTO_DATA;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pathFrom(vals, x, y) {
    return vals.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join('');
  }
  function niceTicks(min, max, n) {
    var step = Math.pow(10, Math.floor(Math.log10((max - min) / n)));
    var err = (max - min) / n / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var t = [], s = Math.ceil(min / step) * step;
    for (var v = s; v <= max + 1e-9; v += step) t.push(+v.toFixed(10));
    return t;
  }
  var fmtPrice = function (coin, v) { return '$' + (coin === 'BNB' ? v.toFixed(2) : v.toFixed(4)); };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var fmtDate = function (s) { var p = s.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; };

  // Sparkline on the featured project card
  var spark = document.getElementById('spark');
  if (spark && CD) {
    var sd = CD.DOGE, all = sd.actual.concat(sd.pred);
    var smin = Math.min.apply(null, all), smax = Math.max.apply(null, all);
    var sx = function (i) { return i / (sd.actual.length - 1) * 300; };
    var sy = function (v) { return 86 - (v - smin) / (smax - smin) * 82; };
    el('path', { d: pathFrom(sd.actual, sx, sy), 'class': 'spark-actual' }, spark);
    el('path', { d: pathFrom(sd.pred, sx, sy), 'class': 'spark-pred' }, spark);
  }

  var tsPlot = document.getElementById('tsPlot');
  var tsTip = document.getElementById('tsTip');
  function drawTS(coin) {
    if (!tsPlot || !CD) return;
    var d = CD[coin];
    tsPlot.innerHTML = '';
    var W = tsPlot.clientWidth, H = tsPlot.clientHeight;
    var m = { t: 10, r: W < 500 ? 12 : 92, b: 26, l: W < 500 ? 52 : 62 };
    var all = d.actual.concat(d.pred);
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.06;
    lo -= pad; hi += pad;
    var n = d.actual.length;
    var x = function (i) { return m.l + i / (n - 1) * (W - m.l - m.r); };
    var y = function (v) { return m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b); };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H });
    var g = el('g', { 'class': 'grid' }, svg), ax = el('g', { 'class': 'axis' }, svg);
    niceTicks(lo, hi, 5).forEach(function (t) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t) }, g);
      var tx = el('text', { x: m.l - 8, y: y(t) + 3.5, 'text-anchor': 'end' }, ax);
      tx.textContent = '$' + (t >= 100 ? t.toFixed(0) : t >= 1 ? t.toFixed(2) : t.toFixed(2));
    });
    // month ticks
    var lastM = '';
    d.dates.forEach(function (s, i) {
      var mm = s.slice(0, 7);
      if (mm !== lastM && +s.slice(8) <= 7) {
        lastM = mm;
        var mo = +s.slice(5, 7);
        if (W < 500 && mo % 3 !== 1) return;
        var tx = el('text', { x: x(i), y: H - 6, 'text-anchor': 'middle' }, ax);
        tx.textContent = MONTHS[mo - 1] + (mo === 1 ? ' ' + s.slice(2, 4) : '');
      }
    });
    el('path', { d: pathFrom(d.actual, x, y), 'class': 'l-actual' }, svg);
    el('path', { d: pathFrom(d.pred, x, y), 'class': 'l-pred' }, svg);
    if (W >= 500) {
      var la = el('text', { x: x(n - 1) + 8, y: y(d.actual[n - 1]) + (d.actual[n - 1] < d.pred[n - 1] ? 12 : -4), 'class': 'end-label' }, svg); la.textContent = 'Actual';
      var lp = el('text', { x: x(n - 1) + 8, y: y(d.pred[n - 1]) + (d.actual[n - 1] < d.pred[n - 1] ? -4 : 12), 'class': 'end-label' }, svg); lp.textContent = 'Predicted';
    }
    var cross = el('line', { y1: m.t, y2: H - m.b, 'class': 'cross', visibility: 'hidden' }, svg);
    var da = el('circle', { r: 4.5, 'class': 'dot-a', visibility: 'hidden' }, svg);
    var dp = el('circle', { r: 4.5, 'class': 'dot-p', visibility: 'hidden' }, svg);
    var hit = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
    function show(clientX) {
      var r = svg.getBoundingClientRect();
      var i = Math.round((clientX - r.left - m.l) / (W - m.l - m.r) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i));
      var cx = x(i);
      [cross, da, dp].forEach(function (e) { e.setAttribute('visibility', 'visible'); });
      cross.setAttribute('x1', cx); cross.setAttribute('x2', cx);
      da.setAttribute('cx', cx); da.setAttribute('cy', y(d.actual[i]));
      dp.setAttribute('cx', cx); dp.setAttribute('cy', y(d.pred[i]));
      var err = (d.pred[i] - d.actual[i]) / d.actual[i] * 100;
      tsTip.innerHTML = '<strong>' + fmtDate(d.dates[i]) + '</strong><br>Actual ' + fmtPrice(coin, d.actual[i]) +
        '<br>Predicted ' + fmtPrice(coin, d.pred[i]) + ' (' + (err >= 0 ? '+' : '') + err.toFixed(1) + '%)';
      var card = tsPlot.closest('.chart-card').getBoundingClientRect();
      tsTip.style.left = Math.min(Math.max(r.left - card.left + cx, 90), card.width - 90) + 'px';
      tsTip.style.top = (r.top - card.top + Math.min(y(d.actual[i]), y(d.pred[i])) - 6) + 'px';
      tsTip.classList.add('is-visible');
    }
    function hide() {
      [cross, da, dp].forEach(function (e) { e.setAttribute('visibility', 'hidden'); });
      tsTip.classList.remove('is-visible');
    }
    hit.addEventListener('mousemove', function (e) { show(e.clientX); });
    hit.addEventListener('touchmove', function (e) { show(e.touches[0].clientX); }, { passive: true });
    hit.addEventListener('mouseleave', hide);
    hit.addEventListener('touchend', hide);
    tsPlot.appendChild(svg);
  }
  var currentCoin = 'DOGE';
  document.querySelectorAll('#tsCard .chip[data-coin]').forEach(function (b, _, list) {
    b.addEventListener('click', function () {
      currentCoin = b.getAttribute('data-coin');
      list.forEach(function (o) { o.classList.toggle('is-active', o === b); o.setAttribute('aria-pressed', String(o === b)); });
      drawTS(currentCoin);
    });
  });
  drawTS(currentCoin);
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { drawTS(currentCoin); }, 150); });

  document.querySelectorAll('.shot-card img').forEach(function (im) {
    im.addEventListener('click', function () { window.open(im.src, '_blank', 'noopener'); });
  });

  // ---------- Screenshot galleries ----------
  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var main = g.querySelector('[data-main]');
    var thumbs = g.querySelectorAll('.thumb');
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () {
        main.src = t.getAttribute('data-src');
        main.alt = t.getAttribute('data-alt');
        thumbs.forEach(function (x) { x.classList.toggle('is-active', x === t); });
      });
    });
    // Click the large image to open it full size
    main.style.cursor = 'zoom-in';
    main.addEventListener('click', function () { window.open(main.src, '_blank', 'noopener'); });
  });

  // ---------- Long lists: "Show all" toggle (only visible on phones via CSS) ----------
  document.querySelectorAll('.checklist--compact, .timeline > li > ul, .about__body').forEach(function (list) {
    var isAbout = list.classList.contains('about__body');
    var limit = isAbout ? 1 : list.closest('.timeline') ? 2 : 3;
    var extra = list.children.length - limit;
    if (extra <= 0) return;
    list.classList.add('collapsible');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'more-btn';
    btn.setAttribute('aria-expanded', 'false');
    var closedLabel = isAbout ? 'Read more ↓' : 'Show ' + extra + ' more ↓';
    btn.textContent = closedLabel;
    btn.addEventListener('click', function () {
      var open = list.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Show less ↑' : closedLabel;
    });
    list.parentNode.insertBefore(btn, list.nextSibling);
  });

  // ---------- Footer year ----------
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
