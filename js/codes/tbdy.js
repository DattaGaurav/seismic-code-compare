/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* TBDY 2018, Turkish Building Earthquake Code (Official Gazette 18.03.2018), equivalent lateral force method (4.7).
   Checked against the code: Tables 2.1, 2.2 (FS, F1, interpolated per 2.3.3.1), Eqs. 2.1-2.3, Table 3.1 (I), Table 16.1 (site),
   Eq. 4.1 (Ra), Table 4.1 (R, D), Eqs. 4.19, 4.22, 4.23, 4.27, 4.33, 4.34 (drift), 4.7.3.2 (1.4 TpA cap), Table 4.4 (ELF use). */
SCC.codes = SCC.codes || {};
SCC.codes.tr = {
  key: 'tr',
  title: 'TBDY 2018 (Turkey)',
  color: '#E2725B',
  latlon: false,
  presets: [],
  SS: [0.25, 0.50, 0.75, 1.00, 1.25, 1.50],
  S1: [0.10, 0.20, 0.30, 0.40, 0.50, 0.60],
  FS: { ZA: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8], ZB: [0.9, 0.9, 0.9, 0.9, 0.9, 0.9], ZC: [1.3, 1.3, 1.2, 1.2, 1.2, 1.2], ZD: [1.6, 1.4, 1.2, 1.1, 1.0, 1.0], ZE: [2.4, 1.7, 1.3, 1.1, 0.9, 0.8] },
  F1: { ZA: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8], ZB: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8], ZC: [1.5, 1.5, 1.5, 1.5, 1.5, 1.4], ZD: [2.4, 2.2, 2.0, 1.9, 1.8, 1.7], ZE: [4.2, 3.3, 2.8, 2.4, 2.2, 2.0] },
  interp: function (xs, ys, x) {
    if (x <= xs[0]) return ys[0];
    for (var i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
    return ys[ys.length - 1];
  },
  fields: function (b) {
    var s = SCC.systemById(b.sys).tr;
    return [
      { id: 'SS', label: 'Map SS, DD-2 (475-yr), AFAD hazard map', type: 'number', step: 0.01, value: 1.0 },
      { id: 'S1', label: 'Map S1, DD-2 (475-yr)', type: 'number', step: 0.01, value: 0.3 },
      { id: 'site', label: 'Site class (Table 16.1)', type: 'select', options: [['ZA', 'ZA'], ['ZB', 'ZB'], ['ZC', 'ZC'], ['ZD', 'ZD'], ['ZE', 'ZE']], value: SCC.siteFromVs.tr(b.vs), site: true },
      { id: 'I', label: 'Importance factor, I (Table 3.1)', type: 'number', step: 0.1, value: SCC.importance[b.imp].tr, imp: true },
      { id: 'R', label: 'Response modification, R (Table 4.1)', type: 'number', step: 0.5, value: s ? s.R : 4, sys: true },
      { id: 'D', label: 'Overstrength, D (Table 4.1)', type: 'number', step: 0.5, value: s ? s.D : 2, sys: true },
      { id: 'Ct', label: 'Ct for TpA = Ct·HN^0.75 (Eq. 4.27)', type: 'number', step: 0.01, value: s ? s.Ct : 0.07, sys: true },
      { id: 'lam', label: 'Drift λ = Sae(DD-3)/Sae(DD-2) (4.9.1.4)', type: 'number', step: 0.05, value: 0.5 }
    ];
  },
  compute: function (b, cs) {
    var s = SCC.systemById(b.sys).tr;
    var res = { id: 'tr', name: 'TBDY 2018', color: this.color, rows: [], notes: [] };
    if (!s) res.notes.push('TBDY 2018: no Table 4.1 row matches this system; the R and D entered in the card are used.');
    var SS = +cs.SS, S1 = +cs.S1, Fs = this.interp(this.SS, this.FS[cs.site], SS), F1 = this.interp(this.S1, this.F1[cs.site], S1);
    var SDS = SS * Fs, SD1 = S1 * F1, TA = 0.2 * SD1 / SDS, TB = SD1 / SDS, TL = 6;
    var I = +cs.I, R = +cs.R, D = +cs.D;
    var TpA = (+cs.Ct) * Math.pow(b.hn, 0.75);
    var T = b.Tan ? Math.min(b.Tan, 1.4 * TpA) : TpA;
    function Sae(t) { return t <= TA ? (0.4 + 0.6 * t / TA) * SDS : t <= TB ? SDS : t <= TL ? SD1 / t : SD1 * TL / (t * t); }
    function Ra(t) { return t > TB ? R / I : D + (R / I - D) * t / TB; }
    var vmin = 0.04 * I * SDS;
    function vw(t) { return Math.max(Sae(t) / Ra(t), vmin); }
    res.T = T; res.Ta = TpA;
    res.VW = vw(T);
    res.govern = Sae(T) / Ra(T) >= vmin ? 'calculated' : 'minimum 0.04·I·SDS';
    res.hazard = 'SS = ' + SS.toFixed(2) + ', S1 = ' + S1.toFixed(2) + ', site ' + cs.site + ' (DD-2, 475-yr)';
    res.rows = [
      ['SS, S1 (DD-2)', SS.toFixed(3) + ', ' + S1.toFixed(3), '2.3.2'],
      ['FS, F1', Fs.toFixed(3) + ', ' + F1.toFixed(3), 'Tables 2.1, 2.2'],
      ['SDS = SS·FS, SD1 = S1·F1', SDS.toFixed(3) + ', ' + SD1.toFixed(3), 'Eq. 2.1'],
      ['TA, TB, TL (s)', TA.toFixed(3) + ', ' + TB.toFixed(3) + ', 6', 'Eq. 2.3'],
      ['Period estimate, TpA = Ct·HN^0.75 (s)', SCC.util.fmt(TpA, 3), 'Eq. 4.27'],
      ['Design period, Tp (s)', SCC.util.fmt(T, 3), b.Tan ? 'analysis, ≤ 1.4 TpA (4.7.3.2)' : 'Eq. 4.27'],
      ['Elastic spectrum, Sae(Tp) (g)', SCC.util.fmt(Sae(T)), 'Eq. 2.2'],
      ['R, D, I', R + ', ' + D + ', ' + I, 'Tables 4.1, 3.1'],
      ['Reduction factor, Ra(Tp)', SCC.util.fmt(Ra(T), 3), 'Eq. 4.1'],
      ['Minimum, 0.04·I·SDS', SCC.util.fmt(vmin), 'Eq. 4.19'],
      ['Design V/W = SaR(Tp)', SCC.util.fmt(res.VW), 'Eq. 4.19']
    ];
    if (b.Tan && b.Tan > 1.4 * TpA) res.notes.push('TBDY 2018: the analysis period is capped at 1.4·TpA = ' + (1.4 * TpA).toFixed(2) + ' s (4.7.3.2).');
    var dts = SDS < 0.33 ? 4 : SDS < 0.5 ? 3 : SDS < 0.75 ? 2 : 1, hb = dts <= 2 ? [70, 56, 42, 28, 17.5, 10.5, 7] : dts === 3 ? [91, 70, 56, 42, 28, 17.5, 10.5] : [105, 91, 56, 42, 28, 17.5, 10.5];
    var bys = 8; for (var k = 0; k < hb.length; k++) if (b.hn > hb[k]) { bys = k + 1; break; }
    var elfMin = dts <= 2 ? 4 : 5;
    res.rows.splice(4, 0, ['Design class DTS; height class BYS', dts + (I >= 1.5 ? 'a' : '') + '; ' + bys, 'Tables 3.2, 3.3']);
    if (bys === 1) res.notes.push('TBDY 2018: BYS 1 is a tall building, designed under Chapter 13, not by the equivalent lateral force method.');
    else if (bys < elfMin) res.notes.push('TBDY 2018: the equivalent lateral force method needs BYS ≥ ' + elfMin + ' for DTS ' + dts + ' even for a regular building (Table 4.4); this building is BYS ' + bys + ', so use modal analysis.');
    res.notes.push('TBDY 2018: SS and S1 come from the AFAD hazard map (tdth.afad.gov.tr) for the site. There is no importance class below I = 1.0, so the low class uses 1.0; schools are use class 1 (I = 1.5).');
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, Sae(t)]; });
    res.vw = Ts.map(function (t) { return [t, vw(t)]; });
    return [res];
  }
};
