/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* NZS 1170.5:2004 incl. Amendment 1 (2016), equivalent static method (Clause 6.2), ultimate limit state.
   Checked against the standard: Ch (Table 3.1), Z (Table 3.3), Ru (Table 3.5), kμ and Cd (5.2.1.1), Sp (4.4.2), Ft (6.2.1.3), kd (Table 6.1), kdm (Table 7.1), drift limit (7.5.1). */
SCC.codes = SCC.codes || {};
SCC.codes.nzs = {
  key: 'nzs',
  title: 'NZS 1170.5:2004, New Zealand',
  color: '#E7B800',
  latlon: false,
  /* Hazard factor Z, Table 3.3 (checked). Christchurch: Figure 3.4, not less than 0.30 (3.1.4, Amd 1). */
  presets: [
    { name: 'Auckland', v: { Z: 0.13 } }, { name: 'Hamilton', v: { Z: 0.16 } }, { name: 'Tauranga', v: { Z: 0.20 } },
    { name: 'Rotorua', v: { Z: 0.24 } }, { name: 'Gisborne', v: { Z: 0.36 } }, { name: 'Napier', v: { Z: 0.38 } },
    { name: 'Palmerston North', v: { Z: 0.38 } }, { name: 'Wellington', v: { Z: 0.40 } }, { name: 'Nelson', v: { Z: 0.27 } },
    { name: 'Christchurch', v: { Z: 0.30 } }, { name: 'Queenstown', v: { Z: 0.32 } }, { name: 'Dunedin', v: { Z: 0.13 } }
  ],
  fields: function (b) {
    var s = SCC.systemById(b.sys).nzs, imp = SCC.importance[b.imp];
    return [
      { id: 'Z', label: 'Hazard factor, Z (Table 3.3)', type: 'number', step: 0.01, value: 0.40 },
      { id: 'site', label: 'Site subsoil class (3.1.3)', type: 'select', options: [['A', 'A: strong rock'], ['B', 'B: rock'], ['C', 'C: shallow soil'], ['D', 'D: deep or soft soil'], ['E', 'E: very soft soil']], value: SCC.siteFromVs.nzs(b.vs), site: true },
      { id: 'Ru', label: 'Return period factor, Ru (Table 3.5), IL' + imp.nzsIL, type: 'number', step: 0.1, value: imp.nzsRu, imp: true },
      { id: 'N', label: 'Near-fault factor, N(T,D) (3.1.6)', type: 'number', step: 0.05, value: 1.0 },
      { id: 'mu', label: 'Structural ductility factor, μ', type: 'number', step: 0.25, value: s.mu, sys: true },
      { id: 'Ct', label: 'Period estimate T = Ct hn^0.75, Ct', type: 'number', step: 0.005, value: s.Ct, sys: true },
      { id: 'lam', label: 'CBFs only: brace slenderness (keL/r)√(fy/250) (NZS 3404 12.12.3)', type: 'number', step: 5, value: 80 }
    ];
  },
  /** Spectral shape factor Ch(T), Table 3.1, values outside the brackets (equivalent static method):
      constant below 0.4 s for classes A, B and C (1.89, 2.36); the bracketed values are for modal and time history analysis. */
  Ch: function (T, c) {
    if (c === 'A' || c === 'B') {
      if (T < 1.5) return 1.60 * Math.pow(0.5 / Math.max(T, 0.4), 0.75);
      if (T < 3.0) return 1.05 / T; return 3.15 / (T * T);
    }
    if (c === 'C') {
      if (T < 1.5) return 2.0 * Math.pow(0.5 / Math.max(T, 0.4), 0.75);
      if (T < 3.0) return 1.32 / T; return 3.96 / (T * T);
    }
    if (c === 'D') {
      if (T < 0.56) return 3.0;
      if (T < 1.5) return 2.4 * Math.pow(0.75 / T, 0.75);
      if (T < 3.0) return 2.14 / T; return 6.42 / (T * T);
    }
    // E
    if (T < 1.0) return 3.0;
    if (T < 1.5) return 3.0 / Math.pow(T, 0.75);
    if (T < 3.0) return 3.32 / T; return 9.96 / (T * T);
  },
  kmu: function (T, mu, c) {
    var t = Math.max(T, 0.4); // 5.2.1.1: T1 not less than 0.4 s when finding kμ for the ESM
    if (c === 'E') return (t >= 1.0 || mu < 1.5) ? mu : (mu - 1.5) * t + 1.5;
    return t >= 0.7 ? mu : (mu - 1) * t / 0.7 + 1;
  },
  /* NZS 3404:Part 1:1997 Tables 12.12.3(1)-(4): Cs for CBFs with braces effective in tension and compression.
     Rows: [max storeys, Cs for slenderness <= 30, <= 80, <= 120]. Category from mu (Table 12.2.4). */
  CS: {
    1: [[1, 1.0, 1.3, 1.6], [3, 1.1, 1.45, 1.75], [5, 1.2, 1.55, 1.9], [8, 1.3, 1.7, 2.1]],
    2: [[1, 1.0, 1.2, 1.45], [4, 1.1, 1.3, 1.55], [8, 1.15, 1.4, 1.7], [12, 1.25, 1.5, 1.8]],
    3: [[1, 1.0, 1.05, 1.1], [8, 1.0, 1.1, 1.15], [16, 1.05, 1.1, 1.15], [24, 1.1, 1.15, 1.2]],
    4: [[16, 1.0, 1.0, 1.0], [32, 1.0, 1.05, 1.1]]
  },
  cbfCs: function (mu, N, lam) {
    var cat = mu > 3 ? 1 : mu > 1.25 ? 2 : mu > 1 ? 3 : 4, rows = this.CS[cat];
    var col = lam <= 30 ? 1 : lam <= 80 ? 2 : 3, row = null;
    for (var i = 0; i < rows.length; i++) if (N <= rows[i][0]) { row = rows[i]; break; }
    var beyond = !row; if (beyond) row = rows[rows.length - 1];
    return { cat: cat, Cs: row[col], beyond: beyond, maxN: rows[rows.length - 1][0], slender: lam > 120 };
  },
  Sp: function (mu) { return mu >= 2 ? 0.7 : 1.3 - 0.3 * mu; },
  compute: function (b, cs) {
    var res = { id: 'nzs', name: 'NZS 1170.5', color: this.color, rows: [], notes: [] };
    var self = this, Z = +cs.Z, Ru = +cs.Ru, N = +cs.N, mu = +cs.mu, c = cs.site;
    var ZR = Math.min(Z * Ru, 0.7), Zl = ZR / Ru; // 3.1.1: Z·Ru not more than 0.7
    var Ta = (+cs.Ct) * Math.pow(b.hn, 0.75);
    var T = b.Tan ? b.Tan : Ta;
    var Sp = this.Sp(mu);
    var cmin = Math.max((Zl / 20 + 0.02) * Ru, 0.03 * Ru); // Eq. 5.2(2), Z limited per 3.1.1
    function C(t) { return self.Ch(t, c) * ZR * N; }
    var isCbf = /cbf/.test(b.sys), cbf = isCbf ? this.cbfCs(mu, b.N, +cs.lam) : null, Cs = cbf ? cbf.Cs : 1;
    function Cd(t) { return Math.max(C(t) * Sp / self.kmu(t, mu, c), cmin) * Cs; }
    var calc = C(T) * Sp / this.kmu(T, mu, c);
    res.T = T; res.Ta = Ta;
    res.VW = Math.max(calc, cmin) * Cs;
    res.govern = (calc >= cmin ? 'calculated' : 'minimum (Eq. 5.2(2))') + (Cs > 1 ? ' × Cs' : '');
    res.hazard = 'Z = ' + Z.toFixed(2) + ', Ru = ' + Ru + ' (500-yr basis)';
    res.rows = [
      ['Hazard factor Z; Z·Ru (≤ 0.7)', Z.toFixed(2) + '; ' + ZR.toFixed(3), 'Table 3.3, 3.1.1, 3.1.4'],
      ['Site subsoil class', c, '3.1.3'],
      ['Period estimate, Ct hn^0.75 (s)', SCC.util.fmt(Ta, 3), 'not a code formula'],
      ['Design period, T1 (s)', SCC.util.fmt(T, 3), b.Tan ? 'from analysis' : 'estimate'],
      ['Spectral shape, Ch(T1)', SCC.util.fmt(this.Ch(T, c), 3), 'Table 3.1'],
      ['Elastic C(T1) = Ch Z Ru N', SCC.util.fmt(C(T)), 'Eq. 3.1(1)'],
      ['μ; kμ (T1 ≥ 0.4 s); Sp', mu + '; ' + SCC.util.fmt(this.kmu(T, mu, c), 3) + '; ' + SCC.util.fmt(Sp, 2), '5.2.1.1, 4.4.2'],
      ['Calculated Cd = C Sp/kμ', SCC.util.fmt(calc), 'Eq. 5.2(1)'],
      ['Minimum Cd', SCC.util.fmt(cmin), 'Eq. 5.2(2)'],
      ['Design V/W = Cd(T1)' + (isCbf ? ' × Cs' : ''), SCC.util.fmt(res.VW), isCbf ? '6.2.1; NZS 3404 12.12.3.1' : '6.2.1']
    ];
    if (isCbf) res.rows.splice(res.rows.length - 1, 0, ['CBF category; brace slenderness; Cs', cbf.cat + '; ' + (+cs.lam) + '; ' + Cs.toFixed(2), 'NZS 3404 Tables 12.2.4, 12.12.3(' + cbf.cat + ')']);
    if (isCbf && cbf.beyond) res.notes.push('NZS 3404: ' + b.N + ' storeys is beyond Table 12.12.3(' + cbf.cat + ') (up to ' + cbf.maxN + '); the largest Cs is used. Check the height limits of Tables 12.12.4 for stand-alone CBFs.');
    if (isCbf && cbf.slender) res.notes.push('NZS 3404: brace slenderness above 120 is outside Tables 12.12.3; the ≤ 120 column is used. Tension-only CBFs (12.12.6) are not modelled.');
    if (Z < 0.13) res.notes.push('NZS 1170.5: Z is below 0.13, the minimum outside Northland (0.10 in Northland), Clause 3.1.4.');
    if (Z * Ru > 0.7) res.notes.push('NZS 1170.5: Z·Ru = ' + (Z * Ru).toFixed(2) + ' is limited to 0.7 (3.1.1).');
    res.notes.push(/^rc-|^dual$/.test(b.sys) ? 'NZS 1170.5: μ is the maximum of NZS 3101 Table 2.5 for this system; NZS 3101 2.6.2.3.2(b) can lower it through the material strain limits of the plastic regions.' : 'NZS 1170.5: μ comes from the material Standard (4.3.1.1); for this system the tool\'s default μ has not been checked against it.');
    if (!b.Tan) res.notes.push('NZS 1170.5 takes T1 from analysis (Rayleigh method, 4.1.2.1). The estimate Ct·hn^0.75 is only a placeholder: enter an analysis period for a real comparison.');
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, C(t)]; });
    res.vw = Ts.map(function (t) { return [t, Cd(t)]; });
    return [res];
  }
};
