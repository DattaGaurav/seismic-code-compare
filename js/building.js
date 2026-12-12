/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* Building elevation sketch, vertical distribution of base shear and a period-based drift estimate. */
SCC.building = {};

/* ---------- vertical distribution: fraction of base shear V at each level (index 0 = level 1) ---------- */
SCC.building.distribute = function (id, T, N, hn, r) {
  var h = [], w = [], i;
  for (i = 1; i <= N; i++) { h.push(hn * i / N); w.push(1); } // equal storeys, equal weights
  function share(p) {
    var s = 0, f = [];
    for (i = 0; i < N; i++) s += w[i] * Math.pow(h[i], p);
    for (i = 0; i < N; i++) f.push(w[i] * Math.pow(h[i], p) / s);
    return f;
  }
  var f, Ft = 0, note;
  switch (id) {
    case 'is': // IS 1893:2016, 7.6.3: Qi = VB Wi hi^2 / sum(Wj hj^2)
      f = share(2); note = 'Qi = VB·Wi·hi² / ΣWj·hj² (7.6.3)'; break;
    case 'nbcc2025': // 4.1.8.11.(7)
      Ft = T > 0.7 ? Math.min(0.07 * T, 0.25) : 0;
      f = share(1).map(function (x) { return x * (1 - Ft); });
      f[N - 1] += Ft;
      note = 'Ft = 0.07TaV ≤ 0.25V (0 if Ta ≤ 0.7 s) at the top; Fx = (V − Ft)·Wx·hx / ΣWi·hi (4.1.8.11.(7))'; break;
    case 'asce': { // 12.8.3
      var k = T <= 0.5 ? 1 : T >= 2.5 ? 2 : 1 + (T - 0.5) / 2;
      f = share(k); note = 'Cvx = wx·hx^k / Σwi·hi^k, k = ' + k.toFixed(2) + ' (12.8.3)'; break;
    }
    case 'nzs': // 6.2.1.3
      Ft = 0.08;
      f = share(1).map(function (x) { return x * 0.92; });
      f[N - 1] += Ft;
      note = 'Ft = 0.08V at the top; Fi = Ft + 0.92V·Wi·hi / ΣWj·hj (6.2.1.3)'; break;
    case 'tr': // TBDY 2018, Eqs. 4.22, 4.23
      Ft = Math.min(0.0075 * N, 1);
      f = share(1).map(function (x) { return x * (1 - Ft); });
      f[N - 1] += Ft;
      note = 'ΔFN = 0.0075·N·Vt at the top; Fi = (Vt − ΔFN)·mi·Hi / Σmj·Hj (Eqs. 4.22, 4.23)'; break;
    case 'jp': { // Notification 1793, Part 3: Qi = Ai·αi·Q1, forces are differences of storey shears
      var Q = [];
      for (i = 1; i <= N; i++) { var al = (N - i + 1) / N; Q.push((1 + (1 / Math.sqrt(al) - al) * 2 * T / (1 + 3 * T)) * al); }
      f = Q.map(function (q, j) { return q - (j + 1 < N ? Q[j + 1] : 0); });
      note = 'Storey shear Qi = Ci·ΣW above, Ci ∝ Ai, Ai = 1 + (1/√αi − αi)·2T/(1 + 3T) (Notification 1793, Part 3)'; break;
    }
    case 'cn': { // GB 50011, Eqs. 5.2.1-2, -3 and Table 5.2.1
      var Tg = r && r.Tg ? r.Tg : 0.4;
      Ft = r && r.steelOrRC === false ? 0 : (T > 1.4 * Tg ? 0.08 * T + (Tg <= 0.35 ? 0.07 : Tg <= 0.55 ? 0.01 : -0.02) : 0);
      Ft = Math.max(0, Ft);
      f = share(1).map(function (x) { return x * (1 - Ft); });
      f[N - 1] += Ft;
      note = 'ΔFn = δn·FEk at the top (Table 5.2.1); Fi = Gi·Hi / ΣGj·Hj · FEk·(1 − δn) (5.2.1)'; break;
    }
    default: // ec8, 4.3.3.2.3
      f = share(1); note = 'Fi = Fb·zi·mi / Σzj·mj (4.3.3.2.3)';
  }
  return { h: h, f: f, Ft: Ft, note: note };
};

/* ---------- drift estimate from period (uniform shear building, linear first mode) ----------
   Elastic roof displacement under the design forces: u = Γ · (V/W) · g · (T/2π)², Γ = 3N/(2N+1).
   With a linear mode every storey drifts equally: θe = u / hn. The code then amplifies θe. */
SCC.building.driftRules = {
  is:       { amp: function () { return 1; }, ampTxt: '1 (drift under design forces)', limit: function () { return 0.004; }, ref: '7.11.1' },
  nbcc2025: { amp: function (c) { return (+c.Rd) * (+c.Ro) / (+c.IE); }, ampTxt: 'RdRo/IE', limit: function (c) { return +c.IE >= 1.5 ? 0.01 : +c.IE >= 1.3 ? 0.02 : 0.025; }, ref: '4.1.8.13.(2), (3)' },
  asce:     { amp: function (c) { return (+c.Cd || 5) / (+c.Ie); }, ampTxt: 'Cd/Ie', limit: function (c) { return c.rc === 'IV' ? 0.010 : c.rc === 'III' ? 0.015 : 0.020; }, ref: '12.8.6, Table 12.12-1' },
  nzs:      { amp: function (c, b) { var kd = [1, 1, 0.97, 0.94, 0.91, 0.88][Math.min(b.N, 6)] || 0.85, h = b.hn, kdm = h < 15 ? 1.2 : h <= 30 ? 1.2 + 0.02 * (h - 15) : 1.5; return kd * (+c.mu) * kdm; }, ampTxt: 'kd·μ·kdm', limit: function () { return 0.025; }, ref: '6.2.3, 7.2.1.1, 7.3.1.1, 7.5.1' },
  ec8:      { amp: function (c) { return (+c.q) * (+c.gI > 1 ? 0.4 : 0.5); }, ampTxt: 'q·ν (ν = 0.5, or 0.4 for classes III, IV)', limit: function () { return 0.0075; }, ref: '4.3.4, 4.4.3.2(1)(b), (2)' },
  tr:       { amp: function (c) { return (+c.R) / (+c.I) * (+c.lam); }, ampTxt: 'λ·R/I', limit: function (c, b) { return 0.008 * (/^steel/.test(b.sys) ? 0.5 : 1); }, ref: 'Eqs. 4.33, 4.34a (κ = 0.5 steel, 1 RC)' },
  jp:       { amp: function (c) { return c.level === 'a' ? 1 : 0.2 / ((+c.Ds) * (+c.Fes)); }, ampTxt: 'scaled to Co = 0.2 forces', limit: function () { return 1 / 200; }, ref: 'EO Art. 82-2' },
  cn:       { amp: function (c) { return c.level === 'k' ? 1 : 1 / 1.3; }, ampTxt: '1/γEh: drift under characteristic forces', limit: function (c, b) { var s = SCC.systemById(b.sys).cn; return s ? s.drift : 1 / 250; }, ref: 'Table 5.5.1' }
};
SCC.building.drift = function (r, b, cs) {
  var rule = this.driftRules[r.id];
  if (!rule) return null;
  var N = b.N, G = 3 * N / (2 * N + 1);
  var u = G * r.VW * 9.81 * Math.pow(r.T / (2 * Math.PI), 2); // m
  var th = u / b.hn, amp = rule.amp(cs, b), d = th * amp, lim = rule.limit(cs, b);
  return { thetaE: th, amp: amp, ampTxt: rule.ampTxt, design: d, limit: lim, ok: d <= lim, ref: rule.ref, roof: u };
};

/* ---------- elevation sketch ---------- */
SCC.building.draw = function (host, b, sysId, forces, colour, label) {
  var W = 400, m = { l: 132, r: 36, t: 42, b: 58 };
  var N = b.N, aspect = b.hn / b.d;
  var pw = W - m.l - m.r, phMax = 440;
  var bw = pw, bh = bw * aspect;
  if (bh > phMax) { bh = phMax; bw = Math.max(70, bh / aspect); }
  if (bh < 120) bh = 120; // keep very squat buildings legible
  var H = m.t + bh + m.b;
  var x0 = m.l + (pw - bw) / 2, y0 = m.t, yB = m.t + bh;
  var nb = Math.max(2, Math.min(6, Math.round(b.d / 8)));
  var bayW = bw / nb, sh = bh / N;
  var mid = Math.floor(nb / 2); // bay that holds braces or walls
  var s = [], i, j;
  s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Elevation of the building">');
  // ground
  s.push('<line x1="' + (x0 - 30) + '" x2="' + (x0 + bw + 30) + '" y1="' + yB + '" y2="' + yB + '" stroke="#1d232b" stroke-width="2"/>');
  for (i = x0 - 28; i < x0 + bw + 30; i += 10) s.push('<line x1="' + i + '" x2="' + (i - 8) + '" y1="' + yB + '" y2="' + (yB + 8) + '" stroke="#7b8794" stroke-width="1"/>');
  var isWall = sysId === 'rc-wall' || sysId === 'dual' || sysId === 'timber-sw';
  var lineC = '#1d232b';
  // walls (drawn first, under the frame)
  if (isWall) {
    var wb = sysId === 'timber-sw' ? [0, nb - 1] : [mid];
    wb.forEach(function (k) {
      s.push('<rect x="' + (x0 + k * bayW) + '" y="' + y0 + '" width="' + bayW + '" height="' + bh + '" fill="' + (sysId === 'timber-sw' ? '#e9d8b8' : '#c9d2dc') + '" stroke="none"/>');
      if (sysId !== 'timber-sw') for (j = 0; j < N; j++) s.push('<line x1="' + (x0 + k * bayW + 4) + '" x2="' + (x0 + (k + 1) * bayW - 4) + '" y1="' + (y0 + j * sh + sh * 0.5) + '" y2="' + (y0 + j * sh + sh * 0.5) + '" stroke="#aab6c3" stroke-width="1" stroke-dasharray="2 3"/>');
    });
  }
  // beams and columns
  for (j = 0; j <= N; j++) {
    var y = y0 + j * sh;
    if (j < N) s.push('<line x1="' + x0 + '" x2="' + (x0 + bw) + '" y1="' + y + '" y2="' + y + '" stroke="' + lineC + '" stroke-width="2.2"/>');
  }
  for (i = 0; i <= nb; i++) s.push('<line x1="' + (x0 + i * bayW) + '" x2="' + (x0 + i * bayW) + '" y1="' + y0 + '" y2="' + yB + '" stroke="' + lineC + '" stroke-width="2.6"/>');
  // lateral system detail
  var bx = x0 + mid * bayW, bc = '#CF5921';
  for (j = 0; j < N; j++) {
    var yt = y0 + j * sh, yb = yt + sh;
    if (sysId === 'steel-cbf' || sysId === 'steel-ocbf') { // chevron (inverted V)
      s.push('<path d="M' + bx + ',' + yb + ' L' + (bx + bayW / 2) + ',' + yt + ' L' + (bx + bayW) + ',' + yb + '" fill="none" stroke="' + bc + '" stroke-width="2.4"/>');
    } else if (sysId === 'steel-ebf') { // V with a link at mid-span
      var e = bayW * 0.16;
      s.push('<path d="M' + bx + ',' + yb + ' L' + (bx + bayW / 2 - e / 2) + ',' + yt + ' M' + (bx + bayW / 2 + e / 2) + ',' + yt + ' L' + (bx + bayW) + ',' + yb + '" fill="none" stroke="' + bc + '" stroke-width="2.4"/>');
      s.push('<line x1="' + (bx + bayW / 2 - e / 2) + '" x2="' + (bx + bayW / 2 + e / 2) + '" y1="' + yt + '" y2="' + yt + '" stroke="#800000" stroke-width="5"/>');
    } else if (sysId === 'steel-brbf') { // single diagonals, alternating, with casing
      var d1 = j % 2 ? 'M' + bx + ',' + yb + ' L' + (bx + bayW) + ',' + yt : 'M' + bx + ',' + yt + ' L' + (bx + bayW) + ',' + yb;
      s.push('<path d="' + d1 + '" fill="none" stroke="#E7B800" stroke-width="7" stroke-linecap="round"/>');
      s.push('<path d="' + d1 + '" fill="none" stroke="#1d232b" stroke-width="1.4"/>');
    }
  }
  // moment connections as dots for frames
  if (sysId === 'rc-mrf' || sysId === 'steel-mrf' || sysId === 'rc-imrf' || sysId === 'dual') {
    for (j = 0; j < N; j++) for (i = 0; i <= nb; i++) s.push('<circle cx="' + (x0 + i * bayW) + '" cy="' + (y0 + j * sh) + '" r="2.8" fill="' + lineC + '"/>');
  }
  // supports
  for (i = 0; i <= nb; i++) s.push('<rect x="' + (x0 + i * bayW - 5) + '" y="' + (yB - 2) + '" width="10" height="4" fill="#1d232b"/>');
  // dimensions
  var dx = x0 + bw + 14;
  s.push('<line x1="' + dx + '" x2="' + dx + '" y1="' + y0 + '" y2="' + yB + '" stroke="#4a5561" stroke-width="1" marker-start="url(#tk)" marker-end="url(#tk)"/>');
  s.push('<text x="' + (dx + 6) + '" y="' + ((y0 + yB) / 2) + '" font-size="14" fill="#1d232b" transform="rotate(90 ' + (dx + 6) + ' ' + ((y0 + yB) / 2) + ')" text-anchor="middle">hn = ' + b.hn + ' m, ' + N + ' storeys</text>');
  var dy = yB + 32;
  s.push('<line x1="' + x0 + '" x2="' + (x0 + bw) + '" y1="' + dy + '" y2="' + dy + '" stroke="#4a5561" stroke-width="1"/>');
  s.push('<line x1="' + x0 + '" x2="' + x0 + '" y1="' + (dy - 5) + '" y2="' + (dy + 5) + '" stroke="#4a5561"/><line x1="' + (x0 + bw) + '" x2="' + (x0 + bw) + '" y1="' + (dy - 5) + '" y2="' + (dy + 5) + '" stroke="#4a5561"/>');
  s.push('<text x="' + (x0 + bw / 2) + '" y="' + (dy + 17) + '" font-size="14" fill="#1d232b" text-anchor="middle">d = ' + b.d + ' m, ' + nb + ' bays drawn</text>');
  // storey forces
  if (forces) {
    var fmax = Math.max.apply(null, forces.f);
    var L = 64;
    forces.f.forEach(function (fr, k) {
      var y = yB - (k + 1) * sh, len = 10 + L * fr / fmax;
      s.push('<line x1="' + (x0 - 6 - len) + '" x2="' + (x0 - 8) + '" y1="' + y + '" y2="' + y + '" stroke="' + colour + '" stroke-width="2.4"/>');
      s.push('<path d="M' + (x0 - 6) + ',' + y + ' l-8,-4.5 l0,9 z" fill="' + colour + '"/>');
      if (sh >= 15 || k === N - 1 || k % Math.ceil(15 / sh) === 0) s.push('<text x="' + (x0 - 12 - len) + '" y="' + (y + 4) + '" font-size="14" text-anchor="end" fill="#1d232b">' + (fr * 100).toFixed(1) + '%</text>');
    });
    s.push('<text x="' + 4 + '" y="' + (m.t - 24) + '" font-size="14" fill="#4a5561">Storey forces, % of V (' + SCC.util.esc(label) + ')</text>');
  }
  s.push('<defs><marker id="tk" markerWidth="10" markerHeight="2" refX="5" refY="1" orient="auto"><rect width="10" height="1.5" fill="#4a5561"/></marker></defs>');
  s.push('</svg>');
  host.innerHTML = s.join('');
};
