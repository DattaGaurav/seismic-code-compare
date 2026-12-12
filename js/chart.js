/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* SVG line chart with an HTML legend (click to hide a series), open axes,
   a shape-coded marker at each code's design period, and a hover cursor with a period label. No dependencies. */
SCC.chart = function (host, opt) {
  var W = 600, H = 400, m = { l: 58, r: 14, t: 34, b: 50 };
  var pw = W - m.l - m.r, ph = H - m.t - m.b;
  var hidden = SCC.chart.hidden[host.id] || (SCC.chart.hidden[host.id] = {});
  var all = opt.series.filter(function (s) { return s.points && s.points.length; });
  // main series (with a legend entry) get a marker shape in order
  var k = 0;
  all.forEach(function (se) { if (!se.nolegend && !se.sub) se.shape = k++; });
  all.forEach(function (se) { if (se.shape === undefined) { var p = all.filter(function (o) { return o.color === se.color && o.shape !== undefined; })[0]; se.shape = p ? p.shape : 0; } });
  var series = all.filter(function (s) { return !hidden[s.name]; });
  var logx = opt.logx;
  var xmin = logx ? 0.01 : 0, xmax = opt.xmax || 10;

  // design-period markers: given (V/W chart) or read off the matching curve (spectrum chart)
  var marks = (opt.markers || []).slice();
  (opt.vlines || []).forEach(function (v) {
    var se = all.filter(function (o) { return o.color === v.color && !o.sub; })[0];
    if (se) marks.push({ x: v.x, y: SCC.util.interp(se.points.filter(function (p) { return isFinite(p[1]); }), v.x), color: v.color, vline: true });
  });
  marks.forEach(function (mk) { var se = all.filter(function (o) { return o.color === mk.color && !o.sub; })[0]; mk.shape = se ? se.shape : 0; mk.name = se ? se.name : ''; });
  marks = marks.filter(function (mk) { return !hidden[mk.name]; });

  var ymax = 0;
  series.forEach(function (s) { s.points.forEach(function (p) { if (p[0] <= xmax && isFinite(p[1]) && p[1] > ymax) ymax = p[1]; }); });
  marks.forEach(function (mk) { if (mk.y > ymax) ymax = mk.y; });
  ymax = niceMax(ymax || 1);

  function X(x) {
    if (logx) { x = Math.max(x, xmin); return m.l + pw * (Math.log10(x) - Math.log10(xmin)) / (Math.log10(xmax) - Math.log10(xmin)); }
    return m.l + pw * (x - xmin) / (xmax - xmin);
  }
  function Y(y) { return m.t + ph * (1 - y / ymax); }
  function shape(n, x, y, r, fill, stroke) {
    var a = ' fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6" stroke-linejoin="round"';
    x = +x.toFixed(1); y = +y.toFixed(1);
    function poly(k, rot, rr) { var p = []; for (var j = 0; j < k; j++) { var ang = rot + j * 2 * Math.PI / k, q = rr ? (j % 2 ? r * .5 : r * 1.25) : r * 1.15; p.push((x + q * Math.cos(ang)).toFixed(1) + ',' + (y + q * Math.sin(ang)).toFixed(1)); } return '<path d="M' + p.join('L') + 'Z"' + a + '/>'; }
    switch (n % 8) {
      case 5: return poly(10, -Math.PI / 2, true);           // star
      case 6: return poly(6, 0, false);                      // hexagon
      case 7: return poly(5, -Math.PI / 2, false);           // pentagon
      case 1: return '<rect x="' + (x - r * .85) + '" y="' + (y - r * .85) + '" width="' + (r * 1.7) + '" height="' + (r * 1.7) + '"' + a + '/>';
      case 2: return '<path d="M' + x + ',' + (y - r * 1.2) + 'L' + (x + r * 1.2) + ',' + y + 'L' + x + ',' + (y + r * 1.2) + 'L' + (x - r * 1.2) + ',' + y + 'Z"' + a + '/>';
      case 3: return '<path d="M' + x + ',' + (y - r * 1.15) + 'L' + (x + r * 1.1) + ',' + (y + r * .8) + 'L' + (x - r * 1.1) + ',' + (y + r * .8) + 'Z"' + a + '/>';
      case 4: return '<path d="M' + x + ',' + (y + r * 1.15) + 'L' + (x + r * 1.1) + ',' + (y - r * .8) + 'L' + (x - r * 1.1) + ',' + (y - r * .8) + 'Z"' + a + '/>';
      default: return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + a + '/>';
    }
  }

  var AX = '#8a96a3', TX = '#5b6774', GR = '#e9edf2';
  var s = [];
  s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + SCC.util.esc(opt.ylabel) + ' against period">');
  // horizontal grid and y ticks
  var ny = 5;
  for (var i = 0; i <= ny; i++) {
    var yv = ymax * i / ny, yy = Y(yv);
    if (i > 0) s.push('<line x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + GR + '" stroke-dasharray="4 4"/>');
    s.push('<text x="' + (m.l - 10) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="12.5" fill="' + TX + '">' + tickFmt(yv, ymax) + '</text>');
  }
  // x ticks
  var xt = logx ? [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  xt.forEach(function (xv) {
    var xx = X(xv);
    s.push('<line x1="' + xx + '" x2="' + xx + '" y1="' + (m.t + ph) + '" y2="' + (m.t + ph + 5) + '" stroke="' + AX + '"/>');
    s.push('<text x="' + xx + '" y="' + (m.t + ph + 20) + '" text-anchor="middle" font-size="12.5" fill="' + TX + '">' + xv + '</text>');
  });
  // open axes: left and bottom only
  s.push('<path d="M' + m.l + ',' + m.t + 'V' + (m.t + ph) + 'H' + (m.l + pw) + '" fill="none" stroke="' + AX + '" stroke-width="1.2"/>');
  s.push('<text x="' + (m.l + pw / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="13.5" fill="' + TX + '">Period, <tspan font-style="italic">T</tspan> (s)</text>');
  s.push('<text transform="translate(16,' + (m.t + ph / 2) + ') rotate(-90)" text-anchor="middle" font-size="13.5" fill="' + TX + '">' + SCC.util.esc(opt.ylabel) + '</text>');
  // design-period guide lines
  marks.forEach(function (mk) {
    if (!mk.vline || mk.x > xmax || (logx && mk.x < xmin)) return;
    s.push('<line x1="' + X(mk.x) + '" x2="' + X(mk.x) + '" y1="' + Y(mk.y) + '" y2="' + (m.t + ph) + '" stroke="' + mk.color + '" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>');
  });
  // series
  s.push('<clipPath id="clip' + host.id + '"><rect x="' + m.l + '" y="' + (m.t - 6) + '" width="' + pw + '" height="' + (ph + 6) + '"/></clipPath>');
  s.push('<g clip-path="url(#clip' + host.id + ')">');
  series.forEach(function (se) {
    var d = '';
    se.points.forEach(function (p) {
      if (logx && p[0] < xmin) return;
      if (p[0] > xmax || !isFinite(p[1])) return;
      d += (d ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1);
    });
    s.push('<path d="' + d + '" fill="none" stroke="' + se.color + '" stroke-width="' + (se.width || 2.4) + '"' + (se.dash ? ' stroke-dasharray="' + se.dash + '"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>');
  });
  s.push('</g>');
  marks.forEach(function (mk) {
    if (mk.x > xmax || (logx && mk.x < xmin) || !isFinite(mk.y)) return;
    s.push(shape(mk.shape, X(mk.x), Y(mk.y), 5.5, mk.color, '#fff'));
  });
  // hover cursor: line, period pill and a dot on each curve
  s.push('<g class="hov" opacity="0" pointer-events="none"><line y1="' + m.t + '" y2="' + (m.t + ph) + '" stroke="#12243d" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<rect y="' + (m.t - 28) + '" height="22" rx="11" fill="#12243d"/><text y="' + (m.t - 13) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff"></text>' +
    series.filter(function (se) { return !se.nolegend; }).map(function (se) { return '<circle r="4" fill="#fff" stroke="' + se.color + '" stroke-width="2"/>'; }).join('') + '</g>');
  s.push('</svg>');

  // legend above the plot (HTML, wraps, click to toggle)
  var lg = ['<div class="legend">'];
  all.forEach(function (se) {
    if (se.nolegend) return;
    var sw = '<svg width="34" height="14" viewBox="0 0 34 14" aria-hidden="true"><line x1="1" x2="33" y1="7" y2="7" stroke="' + se.color + '" stroke-width="' + Math.min(se.width || 2.4, 2.6) + '"' + (se.dash ? ' stroke-dasharray="' + se.dash + '"' : '') + ' stroke-linecap="round"/>' +
      (se.sub ? '' : shape(se.shape, 17, 7, 4.2, se.color, '#fff')) + '</svg>';
    lg.push('<button type="button" class="lg' + (hidden[se.name] ? ' off' : '') + '" data-n="' + SCC.util.esc(se.name) + '" aria-pressed="' + (!hidden[se.name]) + '">' + sw + SCC.util.esc(se.name) + '</button>');
  });
  lg.push('</div>');
  host.innerHTML = lg.join('') + '<div class="plot">' + s.join('') + '<div class="tip"></div></div>';
  host.querySelectorAll('.legend .lg').forEach(function (b) {
    b.addEventListener('click', function () { var n = b.getAttribute('data-n'); hidden[n] = !hidden[n]; SCC.chart(host, opt); });
  });

  // hover read-out
  var plot = host.querySelector('.plot'), svg = plot.querySelector('svg'), tip = plot.querySelector('.tip'), hov = svg.querySelector('.hov');
  var pill = hov.querySelector('rect'), pillT = hov.querySelector('text'), cur = hov.querySelector('line'), dots = hov.querySelectorAll('circle');
  var shown = series.filter(function (se) { return !se.nolegend; });
  svg.addEventListener('mousemove', function (ev) {
    var r = svg.getBoundingClientRect();
    var sx = (ev.clientX - r.left) * W / r.width;
    if (sx < m.l || sx > m.l + pw) { tip.style.display = 'none'; hov.setAttribute('opacity', 0); return; }
    var xv = logx ? Math.pow(10, Math.log10(xmin) + (sx - m.l) / pw * (Math.log10(xmax) - Math.log10(xmin))) : xmin + (sx - m.l) / pw * (xmax - xmin);
    var lab = 'T = ' + xv.toFixed(2) + ' s', pwid = 14 + lab.length * 6.6, px0 = Math.min(Math.max(sx, m.l + pwid / 2), m.l + pw - pwid / 2);
    cur.setAttribute('x1', sx); cur.setAttribute('x2', sx);
    pill.setAttribute('x', px0 - pwid / 2); pill.setAttribute('width', pwid); pillT.setAttribute('x', px0); pillT.textContent = lab;
    var rows = ['<b>' + lab + '</b>'];
    shown.forEach(function (se, j) {
      var y = SCC.util.interp(se.points.filter(function (p) { return isFinite(p[1]); }), xv);
      dots[j].setAttribute('cx', sx); dots[j].setAttribute('cy', Math.max(m.t, Y(y)));
      rows.push('<i style="background:' + se.color + '"></i>' + SCC.util.esc(se.name) + ': <b>' + y.toFixed(4) + '</b>');
    });
    hov.setAttribute('opacity', 1);
    tip.innerHTML = rows.join('<br>');
    tip.style.display = 'block';
    var px = (ev.clientX - r.left), py = (ev.clientY - r.top);
    tip.style.left = (px + 16 + tip.offsetWidth > r.width ? px - tip.offsetWidth - 16 : px + 16) + 'px';
    tip.style.top = Math.max(0, Math.min(py - 20, r.height - tip.offsetHeight)) + 'px';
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
SCC.chart.hidden = {};
