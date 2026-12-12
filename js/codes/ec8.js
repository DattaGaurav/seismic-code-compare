/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* EN 1998-1:2004 (Eurocode 8), lateral force method (4.3.3.2). Recommended values; national annexes may differ.
   Checked against the standard: Tables 3.1-3.3, Eqs. 3.13-3.16, β, γI (4.2.5), Eqs. 4.5-4.6 and λ, q (Tables 5.1, 6.2, 8.1, αu/α1 of 5.2.2.2), drift (4.4.3.2). */
SCC.codes = SCC.codes || {};
SCC.codes.ec8 = {
  key: 'ec8',
  title: 'EN 1998-1:2004 (Eurocode 8)',
  color: '#1d232b',
  latlon: false,
  presets: [],
  /* Table 3.2 (Type 1) and Table 3.3 (Type 2): S, TB, TC, TD */
  shape: {
    1: { A: [1.0, 0.15, 0.4, 2.0], B: [1.2, 0.15, 0.5, 2.0], C: [1.15, 0.20, 0.6, 2.0], D: [1.35, 0.20, 0.8, 2.0], E: [1.4, 0.15, 0.5, 2.0] },
    2: { A: [1.0, 0.05, 0.25, 1.2], B: [1.35, 0.05, 0.25, 1.2], C: [1.5, 0.10, 0.25, 1.2], D: [1.8, 0.10, 0.30, 1.2], E: [1.6, 0.05, 0.25, 1.2] }
  },
  fields: function (b) {
    var s = SCC.systemById(b.sys).ec8, imp = SCC.importance[b.imp];
    return [
      { id: 'agR', label: 'Reference PGA on rock, agR (g), national map', type: 'number', step: 0.01, value: 0.25 },
      { id: 'type', label: 'Spectrum type (3.2.2.2)', type: 'select', options: [['1', 'Type 1 (Ms > 5.5)'], ['2', 'Type 2 (Ms ≤ 5.5)']], value: '1' },
      { id: 'site', label: 'Ground type (Table 3.1)', type: 'select', options: [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E']], value: SCC.siteFromVs.ec8(b.vs), site: true },
      { id: 'gI', label: 'Importance factor, γI (4.2.5)', type: 'number', step: 0.1, value: imp.ec8, imp: true },
      { id: 'q', label: 'Behaviour factor, q (Ch. 5, 6)', type: 'number', step: 0.05, value: s ? s.q : 1.5, sys: true },
      { id: 'Ct', label: 'Ct for T1 = Ct H^0.75 (4.6)', type: 'number', step: 0.005, value: s ? s.Ct : 0.05, sys: true }
    ];
  },
  compute: function (b, cs) {
    var sysd = SCC.systemById(b.sys).ec8;
    var res = { id: 'ec8', name: 'Eurocode 8', color: this.color, rows: [], notes: [] };
    if (!sysd) res.notes.push('EN 1998-1:2004 gives no behaviour factor for this system; the q entered in the card is used.');
    var p = this.shape[cs.type][cs.site], S = p[0], TB = p[1], TC = p[2], TD = p[3];
    var ag = (+cs.agR) * (+cs.gI), q = +cs.q, beta = 0.2, eta = 1.0;
    var Ta = (+cs.Ct) * Math.pow(b.hn, 0.75);
    var T = b.Tan ? b.Tan : Ta;
    function Se(t) {
      if (t <= TB) return ag * S * (1 + t / TB * (eta * 2.5 - 1));
      if (t <= TC) return ag * S * eta * 2.5;
      if (t <= TD) return ag * S * eta * 2.5 * TC / t;
      return ag * S * eta * 2.5 * TC * TD / (t * t);
    }
    function Sd(t) {
      var v;
      if (t <= TB) return ag * S * (2 / 3 + t / TB * (2.5 / q - 2 / 3));
      if (t <= TC) return ag * S * 2.5 / q;
      if (t <= TD) v = ag * S * 2.5 / q * TC / t;
      else v = ag * S * 2.5 / q * TC * TD / (t * t);
      return Math.max(v, beta * ag);
    }
    var lam = (T <= 2 * TC && b.N > 2) ? 0.85 : 1.0;
    function fb(t) { return Sd(t) * ((t <= 2 * TC && b.N > 2) ? 0.85 : 1.0); }
    res.T = T; res.Ta = Ta;
    res.VW = fb(T);
    var raw = (T <= TD ? ag * S * 2.5 / q * Math.min(1, TC / T) : ag * S * 2.5 / q * TC * TD / (T * T));
    res.govern = (T > TC && raw < beta * ag) ? 'lower bound β·ag' : 'calculated';
    res.hazard = 'agR = ' + (+cs.agR).toFixed(2) + ' g, Type ' + cs.type + ', ground ' + cs.site + ' (475-yr)';
    res.rows = [
      ['agR (g); ag = γI agR (g)', (+cs.agR).toFixed(3) + '; ' + ag.toFixed(3), '3.2.1'],
      ['S, TB, TC, TD', [S, TB, TC, TD].join(', '), cs.type === '1' ? 'Table 3.2' : 'Table 3.3'],
      ['Period estimate, T1 = Ct H^0.75 (s)', SCC.util.fmt(Ta, 3), 'Eq. 4.6'],
      ['Design period, T1 (s)', SCC.util.fmt(T, 3), b.Tan ? 'from analysis' : 'Eq. 4.6'],
      ['Behaviour factor, q', q.toFixed(2), 'Ch. 5, 6'],
      ['Design spectrum, Sd(T1) (g)', SCC.util.fmt(Sd(T)), 'Eqs. 3.13–3.16'],
      ['Correction factor, λ', lam.toFixed(2), '4.3.3.2.2'],
      ['Lower bound β·ag (g)', SCC.util.fmt(beta * ag), 'β = 0.2 (recommended)'],
      ['Design V/W = Sd(T1) λ', SCC.util.fmt(res.VW), 'Eq. 4.5']
    ];
    if (T > Math.min(4 * TC, 2.0)) res.notes.push('Eurocode 8 permits the lateral force method only when T1 ≤ min(4TC, 2.0 s) (4.3.3.2.1); here T1 = ' + T.toFixed(2) + ' s.');
    if (!b.Tan && b.hn > 40) res.notes.push('Eurocode 8: Eq. 4.6 for T1 applies to buildings up to 40 m high (4.3.3.2.2(3)); this building is ' + b.hn + ' m, so enter an analysis period.');
    if (/wall|dual/.test(b.sys)) res.notes.push('Eurocode 8: for wall and wall-equivalent dual systems q = q0·kw (5.2.2.2); the tool takes kw = 1, which needs a wall aspect ratio hw/lw of 2 or more.');
    res.notes.push('Eurocode 8: agR comes from the national annex hazard map; S, TB, TC, TD, β and γI are the EN 1998-1 recommended values.');
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, Se(t)]; });
    res.vw = Ts.map(function (t) { return [t, fb(t)]; });
    return [res];
  }
};
