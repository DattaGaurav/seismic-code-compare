/* Minimal SVG line chart with hover read-out. No dependencies. */
SCC.chart = function (host, opt) {
  var W = 760, H = 520, m = { l: 74, r: 16, t: 14, b: 112 };
  var pw = W - m.l - m.r, ph = H - m.t - m.b;
  var series = opt.series.filter(function (s) { return s.points && s.points.length; });
  var logx = opt.logx;
  var xmin = logx ? 0.01 : 0, xmax = opt.xmax || 10;
  var ymax = 0;
  series.forEach(function (s) { s.points.forEach(function (p) { if (p[0] <= xmax && isFinite(p[1]) && p[1] > ymax) ymax = p[1]; }); });
  (opt.markers || []).forEach(function (mk) { if (mk.y > ymax) ymax = mk.y; });
  ymax = niceMax(ymax || 1);

  function X(x) {
    if (logx) { x = Math.max(x, xmin); return m.l + pw * (Math.log10(x) - Math.log10(xmin)) / (Math.log10(xmax) - Math.log10(xmin)); }
    return m.l + pw * (x - xmin) / (xmax - xmin);
  }
  function Y(y) { return m.t + ph * (1 - y / ymax); }

  var s = [];
  s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + SCC.util.esc(opt.ylabel) + ' against period">');
  s.push('<rect x="' + m.l + '" y="' + m.t + '" width="' + pw + '" height="' + ph + '" fill="#fff" stroke="#c9d2dc" stroke-width="1"/>');
  // y grid and ticks
  var ny = 5;
  for (var i = 0; i <= ny; i++) {
    var yv = ymax * i / ny, yy = Y(yv);
    if (i > 0 && i < ny) s.push('<line x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + yy + '" y2="' + yy + '" stroke="#edf0f4"/>');
    s.push('<text x="' + (m.l - 8) + '" y="' + (yy + 4.5) + '" text-anchor="end" font-size="12.5" fill="#5b6774">' + tickFmt(yv, ymax) + '</text>');
  }
  // x grid and ticks
  var xt = logx ? [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  xt.forEach(function (xv) {
    var xx = X(xv);
    if (xv > xmin && xv < xmax) s.push('<line x1="' + xx + '" x2="' + xx + '" y1="' + m.t + '" y2="' + (m.t + ph) + '" stroke="#edf0f4"/>');
    s.push('<text x="' + xx + '" y="' + (m.t + ph + 18) + '" text-anchor="middle" font-size="12.5" fill="#5b6774">' + xv + '</text>');
  });
  s.push('<text x="' + (m.l + pw / 2) + '" y="' + (m.t + ph + 40) + '" text-anchor="middle" font-size="14" font-weight="600" fill="#1d232b">Period, T (s)</text>');
  s.push('<text transform="translate(18,' + (m.t + ph / 2) + ') rotate(-90)" text-anchor="middle" font-size="14" font-weight="600" fill="#1d232b">' + SCC.util.esc(opt.ylabel) + '</text>');
  // vertical markers (design periods)
  (opt.vlines || []).forEach(function (v) {
    if (v.x > xmax || (logx && v.x < xmin)) return;
    s.push('<line x1="' + X(v.x) + '" x2="' + X(v.x) + '" y1="' + m.t + '" y2="' + (m.t + ph) + '" stroke="' + v.color + '" stroke-width="1" stroke-dasharray="3 3" opacity=".8"/>');
  });
  // series
  s.push('<g clip-path="url(#clip' + host.id + ')">');
  s.push('<clipPath id="clip' + host.id + '"><rect x="' + m.l + '" y="' + m.t + '" width="' + pw + '" height="' + ph + '"/></clipPath>');
  series.forEach(function (se) {
    var d = '';
    se.points.forEach(function (p, k) {
      if (logx && p[0] < xmin) return;
      if (p[0] > xmax || !isFinite(p[1])) return;
      d += (d ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1);
    });
    s.push('<path d="' + d + '" fill="none" stroke="' + se.color + '" stroke-width="' + (se.width || 2) + '"' + (se.dash ? ' stroke-dasharray="' + se.dash + '"' : '') + ' stroke-linejoin="round"/>');
  });
  (opt.markers || []).forEach(function (mk) {
    if (mk.x > xmax || (logx && mk.x < xmin)) return;
    s.push('<circle cx="' + X(mk.x) + '" cy="' + Y(mk.y) + '" r="5.5" fill="' + mk.color + '" stroke="#fff" stroke-width="1.5"/>');
  });
  s.push('</g>');
  // legend below plot, in series order
  var lx = m.l, ly = m.t + ph + 62, col = 0, colW = pw / 3;
  series.forEach(function (se, k) {
    if (se.nolegend) return;
    var x0 = m.l + (col % 3) * colW, y0 = ly + Math.floor(col / 3) * 20;
    s.push('<line x1="' + x0 + '" x2="' + (x0 + 26) + '" y1="' + (y0 - 4) + '" y2="' + (y0 - 4) + '" stroke="' + se.color + '" stroke-width="' + (se.width || 2) + '"' + (se.dash ? ' stroke-dasharray="' + se.dash + '"' : '') + '/>');
    s.push('<text x="' + (x0 + 32) + '" y="' + y0 + '" font-size="13" fill="#1d232b">' + SCC.util.esc(se.name) + '</text>');
    col++;
  });
  s.push('<line class="hov" x1="0" x2="0" y1="' + m.t + '" y2="' + (m.t + ph) + '" stroke="#1d232b" stroke-width="1" opacity="0"/>');
  s.push('</svg>');
  host.innerHTML = s.join('') + '<div class="tip"></div>';

  // hover read-out
  var svg = host.querySelector('svg'), tip = host.querySelector('.tip'), hov = host.querySelector('.hov');
  svg.addEventListener('mousemove', function (ev) {
    var r = svg.getBoundingClientRect();
    var sx = (ev.clientX - r.left) * W / r.width;
    if (sx < m.l || sx > m.l + pw) { tip.style.display = 'none'; hov.setAttribute('opacity', 0); return; }
    var xv = logx ? Math.pow(10, Math.log10(xmin) + (sx - m.l) / pw * (Math.log10(xmax) - Math.log10(xmin))) : xmin + (sx - m.l) / pw * (xmax - xmin);
    var rows = ['<b>T = ' + xv.toFixed(2) + ' s</b>'];
    series.forEach(function (se) {
      if (se.nolegend) return;
      var y = SCC.util.interp(se.points.filter(function (p) { return isFinite(p[1]); }), xv);
      rows.push('<i style="background:' + se.color + '"></i>' + SCC.util.esc(se.name) + ': ' + y.toFixed(4));
    });
    tip.innerHTML = rows.join('<br>');
    tip.style.display = 'block';
    var px = (ev.clientX - r.left), py = (ev.clientY - r.top);
    tip.style.left = (px + 14 + tip.offsetWidth > r.width ? px - tip.offsetWidth - 14 : px + 14) + 'px';
    tip.style.top = Math.max(0, py - 20) + 'px';
    hov.setAttribute('x1', sx); hov.setAttribute('x2', sx); hov.setAttribute('opacity', 0.35);
  });
  svg.addEventListener('mouseleave', function () { tip.style.display = 'none'; hov.setAttribute('opacity', 0); });

  function niceMax(v) {
    var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    var steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) if (n <= steps[i] * 1.0001) return steps[i] * p;
    return 10 * p;
  }
  function tickFmt(v, max) {
    var d = max < 0.05 ? 3 : max < 0.5 ? 2 : max < 5 ? 1 : 0;
    if (max <= 0.06) d = 3;
    return v.toFixed(d + (max / 5 < Math.pow(10, -d) ? 1 : 0));
  }
};
