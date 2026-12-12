/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* Shared helpers. Everything hangs off the global SCC namespace so the site runs without a build step. */
var SCC = window.SCC || {};
window.SCC = SCC;

SCC.util = {
  /** Linear interpolation in a table of [x, y] pairs sorted by x; clamps outside the range. */
  interp: function (pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        var a = pts[i - 1], b = pts[i];
        return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      }
    }
    return pts[pts.length - 1][1];
  },
  /** Log-log interpolation; falls back to linear when either end is zero. */
  interpLog: function (pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        var a = pts[i - 1], b = pts[i];
        if (a[0] <= 0 || a[1] <= 0 || b[1] <= 0) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
        return Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * (Math.log(x) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])));
      }
    }
    return pts[pts.length - 1][1];
  },
  /** Period grid used for the curves: dense at short periods. */
  periods: function () {
    var t = [], x;
    for (x = 0; x < 0.1; x += 0.01) t.push(+x.toFixed(3));
    for (x = 0.1; x < 1; x += 0.02) t.push(+x.toFixed(3));
    for (x = 1; x < 4; x += 0.05) t.push(+x.toFixed(3));
    for (x = 4; x <= 10.0001; x += 0.1) t.push(+x.toFixed(2));
    return t;
  },
  fmt: function (v, d) {
    if (v === null || v === undefined || isNaN(v)) return '–';
    if (d === undefined) d = 4;
    return Number(v).toFixed(d);
  },
  pct: function (v) {
    if (v === null || v === undefined || isNaN(v)) return '–';
    return (v * 100).toFixed(2) + '%';
  },
  el: function (tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'style') e.setAttribute('style', attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (html !== undefined) e.innerHTML = html;
    return e;
  },
  esc: function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  },
  downloadCsv: function (name, rows) {
    var csv = rows.map(function (r) {
      return r.map(function (c) {
        var s = (c === null || c === undefined) ? '' : String(c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  },
  debounce: function (fn, ms) {
    var t;
    return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
  }
};
