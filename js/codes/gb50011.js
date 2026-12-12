/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* GB 50011-2010 (2016 edition), Code for Seismic Design of Buildings (China), base shear method (5.2.1).
   Checked against the standard: Table 3.2.2, Tables 5.1.4-1 and 5.1.4-2, Table 4.1.6, Eqs. 5.1.5-1 to -3 and Fig. 5.1.5,
   Eqs. 5.2.1-1 to -3 with Table 5.2.1 (δn), Table 5.2.5 (λ), Table 5.4.1 (γEh), Table 5.5.1 (drift), 8.2.2 (steel damping).
   The 2016 revision changed none of these clauses. GB 50011 has no empirical building period: the estimate here is practice, not code. */
SCC.codes = SCC.codes || {};
SCC.codes.cn = {
  key: 'cn',
  title: 'GB 50011-2010 (2016 ed.), China',
  color: '#C0392B',
  latlon: false,
  /* Appendix A (2016 edition), central urban districts: A.0.1, A.0.2, A.0.9, A.0.22, A.0.23, A.0.25, A.0.27 */
  presets: [
    { name: 'Beijing (A.0.1)', v: { I: '8', grp: '2' } }, { name: 'Tianjin, central districts (A.0.2)', v: { I: '8', grp: '2' } },
    { name: 'Shanghai (A.0.9)', v: { I: '7', grp: '2' } }, { name: 'Chongqing, central districts (A.0.22)', v: { I: '6', grp: '1' } },
    { name: 'Chengdu, central districts (A.0.23)', v: { I: '7', grp: '3' } }, { name: 'Kunming, central districts (A.0.25)', v: { I: '8', grp: '3' } },
    { name: 'Xi\'an (A.0.27)', v: { I: '8', grp: '2' } }
  ],
  /* Table 5.1.4-1 (frequent earthquake) and Table 5.2.5 (λ: T1 < 3.5 s; T1 > 5 s) */
  INT: {
    '6':   { A: 0.05, amax: 0.04, lam: [0.008, 0.006] },
    '7':   { A: 0.10, amax: 0.08, lam: [0.016, 0.012] },
    '7.5': { A: 0.15, amax: 0.12, lam: [0.024, 0.018] },
    '8':   { A: 0.20, amax: 0.16, lam: [0.032, 0.024] },
    '8.5': { A: 0.30, amax: 0.24, lam: [0.048, 0.036] },
    '9':   { A: 0.40, amax: 0.32, lam: [0.064, 0.048] }
  },
  /* Table 5.1.4-2: Tg by design earthquake group and site class */
  TG: { 1: { I0: 0.20, I1: 0.25, II: 0.35, III: 0.45, IV: 0.65 },
        2: { I0: 0.25, I1: 0.30, II: 0.40, III: 0.55, IV: 0.75 },
        3: { I0: 0.30, I1: 0.35, II: 0.45, III: 0.65, IV: 0.90 } },
  /* Fig. 5.1.5 seismic influence coefficient; zeta = damping ratio */
  alpha: function (T, amax, Tg, z) {
    var g = 0.9 + (0.05 - z) / (0.3 + 6 * z), e1 = Math.max(0, 0.02 + (0.05 - z) / (4 + 32 * z)), e2 = Math.max(0.55, 1 + (0.05 - z) / (0.08 + 1.6 * z));
    if (T < 0.1) return (0.45 + (e2 - 0.45) * T / 0.1) * amax;
    if (T <= Tg) return e2 * amax;
    if (T <= 5 * Tg) return Math.pow(Tg / T, g) * e2 * amax;
    return Math.max(0, e2 * Math.pow(0.2, g) - e1 * (T - 5 * Tg)) * amax;
  },
  lambda: function (T, row) { return T < 3.5 ? row.lam[0] : T > 5 ? row.lam[1] : row.lam[0] + (row.lam[1] - row.lam[0]) * (T - 3.5) / 1.5; },
  damping: function (steel, h) { return !steel ? 0.05 : h <= 50 ? 0.04 : h < 200 ? 0.03 : 0.02; },
  fields: function (b) {
    var s = SCC.systemById(b.sys).cn;
    return [
      { id: 'I', label: 'Fortification intensity (Table 3.2.2, Appendix A)', type: 'select', options: [['6', '6 (0.05g)'], ['7', '7 (0.10g)'], ['7.5', '7 (0.15g)'], ['8', '8 (0.20g)'], ['8.5', '8 (0.30g)'], ['9', '9 (0.40g)']], value: '8' },
      { id: 'grp', label: 'Design earthquake group (Appendix A)', type: 'select', options: [['1', 'Group 1'], ['2', 'Group 2'], ['3', 'Group 3']], value: '2' },
      { id: 'site', label: 'Site class (Table 4.1.6)', type: 'select', options: [['I0', 'I0'], ['I1', 'I1'], ['II', 'II'], ['III', 'III'], ['IV', 'IV']], value: SCC.siteFromVs.cn(b.vs), site: true },
      { id: 'level', label: 'Design level shown', type: 'select', options: [['f', 'Factored: γEh·FEk/G, γEh = 1.3'], ['k', 'Characteristic: FEk/G']], value: 'f' },
      { id: 'kT', label: 'Period estimate T1 = k·N (practice, not code)', type: 'number', step: 0.01, value: s ? s.kT : 0.08, sys: true },
      { id: 'zeta', label: 'Damping ratio ζ (5.1.5; 8.2.2 for steel)', type: 'number', step: 0.005, value: this.damping(s && s.steel, b.hn), sys: true }
    ];
  },
  compute: function (b, cs) {
    var s = SCC.systemById(b.sys).cn, self = this;
    var res = { id: 'cn', name: 'GB 50011', color: this.color, rows: [], notes: [] };
    if (!s) res.notes.push('GB 50011: this system has no direct equivalent in the code; the force level does not depend on the system, so only the drift limit and damping are affected.');
    var row = this.INT[cs.I], Tg = this.TG[cs.grp][cs.site], z = +cs.zeta, amax = row.amax;
    var fac = cs.level === 'k' ? 1 : 1.3;
    var Ta = (+cs.kT) * b.N;
    var T = b.Tan ? b.Tan : Ta;
    function vk(t) { return Math.max(0.85 * self.alpha(t, amax, Tg, z), self.lambda(t, row)); }
    var a1 = this.alpha(T, amax, Tg, z), lam = this.lambda(T, row), vkT = vk(T);
    res.T = T; res.Ta = Ta;
    res.VW = fac * vkT;
    res.Tg = Tg; res.steelOrRC = !!s;
    res.govern = 0.85 * a1 >= lam ? 'calculated' : 'minimum shear λ';
    res.hazard = 'Intensity ' + cs.I.replace('.5', ' (high)') + ' (A = ' + row.A.toFixed(2) + 'g), group ' + cs.grp + ', site ' + cs.site + ' (frequent earthquake)';
    res.rows = [
      ['Design basic acceleration; αmax, frequent', row.A.toFixed(2) + 'g; ' + amax.toFixed(2), 'Tables 3.2.2, 5.1.4-1'],
      ['Characteristic period, Tg (s)', Tg.toFixed(2), 'Table 5.1.4-2'],
      ['Damping ζ; γ, η1, η2', z.toFixed(3) + '; ' + (0.9 + (0.05 - z) / (0.3 + 6 * z)).toFixed(3) + ', ' + Math.max(0, 0.02 + (0.05 - z) / (4 + 32 * z)).toFixed(4) + ', ' + Math.max(0.55, 1 + (0.05 - z) / (0.08 + 1.6 * z)).toFixed(3), 'Eqs. 5.1.5-1 to -3'],
      ['Period estimate T1 = k·N (s)', SCC.util.fmt(Ta, 3), 'practice; no code formula'],
      ['Design period, T1 (s)', SCC.util.fmt(T, 3), b.Tan ? 'from analysis' : 'estimate'],
      ['Seismic influence coefficient, α1', SCC.util.fmt(a1), 'Fig. 5.1.5'],
      ['FEk/G = 0.85·α1 (Geq = 0.85 GE)', SCC.util.fmt(0.85 * a1), 'Eq. 5.2.1-1'],
      ['Minimum shear coefficient, λ', SCC.util.fmt(lam), 'Table 5.2.5'],
      ['Characteristic V/W', SCC.util.fmt(vkT), '5.2.1, 5.2.5'],
      ['Horizontal action factor, γEh', fac === 1 ? '1.0 (not applied)' : '1.3', 'Table 5.4.1'],
      ['Design V/W shown', SCC.util.fmt(res.VW), fac === 1 ? 'characteristic' : 'γEh × characteristic']
    ];
    res.notes.push('GB 50011: strength design uses the frequent (多遇) earthquake, about one third of the design-basis level, with no R factor; ductility comes from the seismic grade (抗震等级), which sets capacity-design factors and detailing. Members are then checked as S ≤ R/γRE with γRE = 0.75–0.85 (Table 5.4.2), which this V/W does not include.');
    res.notes.push('GB 50011: W here is the gravity representative load GE (dead load plus a share of live load, 5.1.3); the base shear method uses Geq = 0.85·GE.');
    res.notes.push('GB 50011: the code gives no empirical period for buildings. T1 = k·N is a practice estimate; enter an analysis period where possible.');
    res.notes.push('GB 50011: there is no importance factor on α. Category B (乙) raises the seismic measures by one intensity, not the force; category A (甲) needs a site-specific study. The importance setting does not change this result.');
    res.notes.push('GB 50011: the site class is set from Vs30 assuming a deep soil profile; the code classifies by the average Vs of the top 20 m and the overburden thickness (4.1.6).');
    if (b.hn > 40) res.notes.push('GB 50011: the base shear method applies to buildings up to 40 m that deform mainly in shear with uniform mass and stiffness (5.1.2); this building is ' + b.hn + ' m, so use response spectrum analysis.');
    if (T > 6) res.notes.push('GB 50011: the spectrum is defined to 6 s; beyond that it needs special study (5.1.4 note). The curve is extended here and held at the λ minimum.');
    if (cs.I === '6') res.notes.push('GB 50011: at intensity 6 most buildings need no seismic action calculation, only detailing (3.1.2, 5.1.6).');
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, self.alpha(t, amax, Tg, z)]; });
    res.vw = Ts.map(function (t) { return [t, fac * vk(t)]; });
    return [res];
  }
};
