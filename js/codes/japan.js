/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* Japan, Building Standard Law: Enforcement Order Art. 88 and MOC Notification No. 1793 (1980, amended 1987, 2007).
   Checked against the official Japanese text of Notification 1793 (Z regions, Rt, T, Tc, Ai, soil types) and the MLIT
   English guide "Earthquake Resistant Design Method for Buildings" (2024) for Co, Qun = Ds·Fes·Qud, Fs, Fe and the 1/200 drift limit.
   Not checked: the Ds tables of Notification 1792 (not in the documents); default Ds values are typical and must be confirmed. */
SCC.codes = SCC.codes || {};
SCC.codes.jp = {
  key: 'jp',
  title: 'Japan BSL (Notification 1793)',
  color: '#7B4FA3',
  latlon: false,
  presets: [
    { name: 'Tokyo', v: { Z: '1.0' } }, { name: 'Osaka', v: { Z: '1.0' } }, { name: 'Nagoya', v: { Z: '1.0' } },
    { name: 'Sendai', v: { Z: '1.0' } }, { name: 'Sapporo', v: { Z: '0.9' } }, { name: 'Hiroshima', v: { Z: '0.9' } },
    { name: 'Fukuoka', v: { Z: '0.8' } }, { name: 'Naha', v: { Z: '0.7' } }
  ],
  TC: { 1: 0.4, 2: 0.6, 3: 0.8 },
  Rt: function (T, Tc) { return T < Tc ? 1 : T < 2 * Tc ? 1 - 0.2 * Math.pow(T / Tc - 1, 2) : 1.6 * Tc / T; },
  fields: function (b) {
    var s = SCC.systemById(b.sys).jp;
    return [
      { id: 'Z', label: 'Seismic zone factor, Z (Notification 1793, Part 1)', type: 'select', options: [['1.0', '1.0 (most of Japan)'], ['0.9', '0.9'], ['0.8', '0.8'], ['0.7', '0.7 (Okinawa)']], value: '1.0' },
      { id: 'soil', label: 'Ground type (Tc table)', type: 'select', options: [['1', 'Type 1, hard (Tc 0.4 s)'], ['2', 'Type 2 (Tc 0.6 s)'], ['3', 'Type 3, soft (Tc 0.8 s)']], value: SCC.siteFromVs.jp(b.vs), site: true },
      { id: 'level', label: 'Design level shown', type: 'select', options: [['u', 'Ultimate: Ds·Fes·Z·Rt, Co = 1.0'], ['a', 'Allowable stress: Z·Rt, Co = 0.2']], value: 'u' },
      { id: 'Ds', label: 'Structural characteristic factor, Ds', type: 'number', step: 0.05, value: s ? s.Ds : 0.4, sys: true },
      { id: 'Fes', label: 'Shape factor, Fes = Fs·Fe (1.0 if regular)', type: 'number', step: 0.05, value: 1.0 },
      { id: 'alpha', label: 'Share of height in steel or timber storeys, α', type: 'number', step: 0.1, value: s ? s.alpha : 0, sys: true }
    ];
  },
  compute: function (b, cs) {
    var s = SCC.systemById(b.sys).jp, self = this;
    var res = { id: 'jp', name: 'Japan BSL', color: this.color, rows: [], notes: [] };
    var Z = +cs.Z, Tc = this.TC[cs.soil], Ds = +cs.Ds, Fes = +cs.Fes, al = Math.min(Math.max(+cs.alpha, 0), 1);
    var Ta = b.hn * (0.02 + 0.01 * al);
    var T = b.Tan ? b.Tan : Ta;
    var RtF = this.Rt(Ta, Tc), Rt = this.Rt(T, Tc);
    var rtNote = '';
    if (b.Tan) { var lo = 0.75 * RtF; if (Rt < lo) { Rt = lo; rtNote = 'Rt from the analysis period is held at 3/4 of the formula value'; } }
    var ult = cs.level !== 'a';
    function coef(t) { var r = self.Rt(t, Tc); return ult ? Ds * Fes * Z * r : 0.2 * Z * r; }
    res.T = T; res.Ta = Ta;
    res.VW = ult ? Ds * Fes * Z * Rt : 0.2 * Z * Rt;
    res.govern = ult ? 'ultimate, Ds·Fes·Z·Rt' : 'allowable stress, Co = 0.2';
    res.hazard = 'Z = ' + Z.toFixed(1) + ', ground type ' + cs.soil + ' (Tc = ' + Tc + ' s)';
    res.rows = [
      ['Z; ground type; Tc (s)', Z.toFixed(1) + '; ' + cs.soil + '; ' + Tc, 'Notification 1793, Parts 1, 2'],
      ['Period T = h(0.02 + 0.01α) (s)', SCC.util.fmt(Ta, 3) + ' (α = ' + al.toFixed(2) + ')', 'Notification 1793, Part 2'],
      ['Design period (s)', SCC.util.fmt(T, 3), b.Tan ? 'from analysis' : 'Part 2'],
      ['Vibration characteristic, Rt', SCC.util.fmt(Rt, 3) + (rtNote ? ' (≥ 0.75 × ' + RtF.toFixed(3) + ')' : ''), 'Part 2'],
      ['Base shear coefficient, Co = 0.2: C1 = Z·Rt·0.2', SCC.util.fmt(0.2 * Z * Rt), 'EO Art. 88(1), (2); A1 = 1'],
      ['Elastic level, Co = 1.0: Z·Rt', SCC.util.fmt(Z * Rt), 'EO Art. 88(3)'],
      ['Ds; Fes', Ds.toFixed(2) + '; ' + Fes.toFixed(2), 'EO Art. 82-3; Notification 1792'],
      ['Required ultimate strength, Qun/W = Ds·Fes·Z·Rt', SCC.util.fmt(Ds * Fes * Z * Rt), 'EO Art. 82-3(ii)'],
      ['Design V/W shown (' + (ult ? 'ultimate' : 'allowable stress') + ')', SCC.util.fmt(res.VW), ult ? 'Art. 82-3' : 'Art. 82, 88']
    ];
    if (rtNote) res.notes.push('Japan: ' + rtNote + ' (Notification 1793, Part 2 proviso).');
    res.notes.push('Japan: the BSL has two levels. Co = 0.2 checks allowable stresses and drift under moderate earthquakes; Co = 1.0 times Ds·Fes gives the required ultimate lateral strength for severe earthquakes. The ultimate level is closest to other codes\' ductility-reduced strength level, so it is shown by default; the ultimate strength is checked with material strengths and no strength reduction factors.');
    res.notes.push('Japan: Ds ' + (s ? '(' + s.label + ') ' : '') + 'is a typical value from the Notification 1792 ranges (steel and timber 0.25–0.50, RC 0.30–0.55); the Ds tables were not available to check, so confirm Ds from the member ranks and the brace or wall ratio.');
    res.notes.push('Japan: the BSL has no importance factor; the importance setting does not change this result.');
    res.notes.push('Japan: ground types are defined by geology, not by Vs30; the type set from Vs30 here (≥ 500 m/s type 1, < 200 m/s type 3) is an assumption, so choose the type in the card.');
    if (b.hn > 31) res.notes.push('Japan: buildings over 31 m follow Route 3, which requires the ultimate lateral strength check (MLIT guide 6.2.1). Buildings over 60 m need time-history analysis and ministerial approval (BSL Art. 20; not covered by the documents checked).');
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, Z * self.Rt(t, Tc)]; });
    res.vw = Ts.map(function (t) { return [t, coef(t)]; });
    res.drift = { co02: 0.2 * Z * Rt };
    return [res];
  }
};
