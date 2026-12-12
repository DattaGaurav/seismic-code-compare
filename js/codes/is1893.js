/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* IS 1893 (Part 1):2016, equivalent static method (Clause 7.6). Checked against the standard: Z (Table 3), Sa/g (6.4.2a),
   (VB)min (Table 7), I (Table 8), R (Table 9), Ta (7.6.2), Annex E zones of the presets, drift limit (7.11.1). */
SCC.codes = SCC.codes || {};
SCC.codes.is = {
  key: 'is',
  title: 'IS 1893 (Part 1):2016, India',
  color: '#800000',
  latlon: false,
  zones: { II: 0.10, III: 0.16, IV: 0.24, V: 0.36 },
  /* Annex E zones (checked). */
  presets: [
    { name: 'Delhi', v: { zone: 'IV' } }, { name: 'Mumbai', v: { zone: 'III' } }, { name: 'Chennai', v: { zone: 'III' } },
    { name: 'Kolkata', v: { zone: 'III' } }, { name: 'Bengaluru', v: { zone: 'II' } }, { name: 'Hyderabad', v: { zone: 'II' } },
    { name: 'Ahmedabad', v: { zone: 'III' } }, { name: 'Pune', v: { zone: 'III' } }, { name: 'Chandigarh', v: { zone: 'IV' } },
    { name: 'Dehradun', v: { zone: 'IV' } }, { name: 'Patna', v: { zone: 'IV' } }, { name: 'Guwahati', v: { zone: 'V' } },
    { name: 'Srinagar', v: { zone: 'V' } }, { name: 'Bhuj', v: { zone: 'V' } }
  ],
  fields: function (b) {
    var s = SCC.systemById(b.sys).is, imp = SCC.importance[b.imp];
    return [
      { id: 'zone', label: 'Seismic zone (Table 3)', type: 'select', options: [['II', 'II (Z = 0.10)'], ['III', 'III (Z = 0.16)'], ['IV', 'IV (Z = 0.24)'], ['V', 'V (Z = 0.36)']], value: 'IV' },
      { id: 'soil', label: 'Soil type (Table 4)', type: 'select', options: [['I', 'I: rock or hard soil'], ['II', 'II: medium soil'], ['III', 'III: soft soil']], value: SCC.siteFromVs.is(b.vs), site: true },
      { id: 'I', label: 'Importance factor, I (Table 8)', type: 'number', step: 0.1, value: imp.is, imp: true },
      { id: 'R', label: 'Response reduction, R (Table 9)', type: 'number', step: 0.5, value: s ? s.R : 3.0, sys: true },
      { id: 'per', label: 'Period formula (7.6.2)', type: 'select', options: [['rc-mrf', 'RC MRF: 0.075 h^0.75'], ['composite-mrf', 'RC-steel composite MRF: 0.080 h^0.75'], ['steel-mrf', 'Steel MRF: 0.085 h^0.75'], ['other', 'Other: 0.09 h/√d']], value: s ? s.period : 'other', sys: true }
    ];
  },
  /** Sa/g for the equivalent static method, Clause 6.4.2(a) and Fig. 2(b). */
  SaG: function (T, soil, esm) {
    var c = { I: [0.40, 1.00, 0.25], II: [0.55, 1.36, 0.34], III: [0.67, 1.67, 0.42] }[soil];
    if (T < 0.1) return esm ? 2.5 : 1 + 15 * T;
    if (T <= c[0]) return 2.5;
    if (T <= 4.0) return c[1] / T;
    return c[2];
  },
  minAh: { II: 0.007, III: 0.011, IV: 0.016, V: 0.024 },
  compute: function (b, cs) {
    var sys = SCC.systemById(b.sys).is;
    var res = { id: 'is', name: 'IS 1893:2016', color: this.color, rows: [], notes: [] };
    if (!sys) res.notes.push('IS 1893:2016 Table 9 has no entry for this system; the R entered in the card is used.');
    var Z = this.zones[cs.zone], I = +cs.I, R = +cs.R, h = b.hn, d = b.d;
    var Ta;
    switch (cs.per) {
      case 'rc-mrf': Ta = 0.075 * Math.pow(h, 0.75); break;
      case 'composite-mrf': Ta = 0.080 * Math.pow(h, 0.75); break;
      case 'steel-mrf': Ta = 0.085 * Math.pow(h, 0.75); break;
      default: Ta = 0.09 * h / Math.sqrt(d);
    }
    var T = b.Tan ? b.Tan : Ta;
    var self = this;
    function Ah(t) {
      var a = (Z / 2) * (I / R) * self.SaG(t, cs.soil, true);
      return Math.max(a, self.minAh[cs.zone]);
    }
    var sag = this.SaG(T, cs.soil, true);
    var calc = (Z / 2) * (I / R) * sag;
    var mn = this.minAh[cs.zone];
    res.T = T; res.Ta = Ta;
    res.VW = Math.max(calc, mn);
    res.govern = calc >= mn ? 'calculated' : 'minimum (Table 7)';
    res.hazard = 'Zone ' + cs.zone + ', Z = ' + Z.toFixed(2) + ' (DBE = Z/2)';
    res.rows = [
      ['Zone factor, Z', Z.toFixed(2), 'Table 3'],
      ['Soil type', cs.soil, 'Table 4'],
      ['Empirical period, Ta (s)', SCC.util.fmt(Ta, 3), '7.6.2'],
      ['Design period, T (s)', SCC.util.fmt(T, 3), b.Tan ? 'from analysis' : '7.6.2'],
      ['Importance factor, I', I.toFixed(2), 'Table 8'],
      ['Response reduction factor, R', R.toFixed(2), 'Table 9'],
      ['Spectral shape, Sa/g', SCC.util.fmt(sag, 3), '6.4.2'],
      ['Calculated Ah = (Z/2)(I/R)(Sa/g)', SCC.util.fmt(calc), '6.4.2'],
      ['Minimum Ah', SCC.util.fmt(mn), '7.2.2, Table 7'],
      ['Design V/W = Ah', SCC.util.fmt(res.VW), '7.6.1']
    ];
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, (Z / 2) * I * self.SaG(t, cs.soil, true)]; });
    res.vw = Ts.map(function (t) { return [t, Ah(t)]; });
    if (cs.per === 'other' && /wall|dual/.test(b.sys)) res.notes.push('IS 1893: for buildings with RC structural walls, 7.6.2(b) gives Ta = 0.075h^0.75/√Aw but not less than 0.09h/√d; the tool uses the lower bound 0.09h/√d (Aw not entered), which gives a higher Sa/g.');
    if (b.sys === 'rc-imrf' && cs.zone !== 'II') res.notes.push('IS 1893 Table 9, Note 1: RC and steel OMRFs are not allowed in Zones III, IV and V.');
    if (b.Tan) res.notes.push('IS 1893 places no upper cap on an analysis period for the static method; the analysis period is used directly.');
    return [res];
  }
};
