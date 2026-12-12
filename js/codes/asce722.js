/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* ASCE/SEI 7-22, Equivalent Lateral Force procedure (Section 12.8).
   Hazard: USGS Seismic Design Web Services, ASCE 7-22 endpoint. */
SCC.codes = SCC.codes || {};
SCC.codes.asce = {
  key: 'asce',
  title: 'ASCE 7-22, United States',
  color: '#9EB8DB',
  latlon: true,
  api: 'https://earthquake.usgs.gov/ws/building-codes/asce7-22/calculate',
  presets: [
    { name: 'Los Angeles', lat: 34.05, lon: -118.25 }, { name: 'San Francisco', lat: 37.77, lon: -122.42 },
    { name: 'Seattle', lat: 47.61, lon: -122.33 }, { name: 'Portland', lat: 45.52, lon: -122.68 },
    { name: 'Salt Lake City', lat: 40.76, lon: -111.89 }, { name: 'Anchorage', lat: 61.22, lon: -149.90 },
    { name: 'Memphis', lat: 35.15, lon: -90.05 }, { name: 'Charleston SC', lat: 32.78, lon: -79.93 },
    { name: 'New York', lat: 40.71, lon: -74.01 }
  ],
  fields: function (b) {
    var s = SCC.systemById(b.sys).asce, imp = SCC.importance[b.imp];
    return [
      { id: 'lat', label: 'Latitude', type: 'number', step: 0.001, value: 34.05, loc: true },
      { id: 'lon', label: 'Longitude', type: 'number', step: 0.001, value: -118.25, loc: true },
      { id: 'site', label: 'Site class (Table 20.2-1)', type: 'select', options: [['A', 'A'], ['B', 'B'], ['BC', 'BC'], ['C', 'C'], ['CD', 'CD'], ['D', 'D'], ['DE', 'DE'], ['E', 'E'], ['Default', 'Default']], value: SCC.siteFromVs.asce(b.vs), site: true, refetch: true },
      { id: 'rc', label: 'Risk category (Table 1.5-1)', type: 'select', options: [['I', 'I'], ['II', 'II'], ['III', 'III'], ['IV', 'IV']], value: imp.asceRC, imp: true, refetch: true },
      { id: 'Ie', label: 'Importance factor, Ie (Table 1.5-2)', type: 'number', step: 0.05, value: imp.asceIe, imp: true },
      { id: 'R', label: 'Response modification, R (Table 12.2-1)', type: 'number', step: 0.25, value: s.R, sys: true },
      { id: 'Cd', label: 'Deflection amplification, Cd (Table 12.2-1)', type: 'number', step: 0.25, value: s.Cd, sys: true },
      { id: 'meth', label: 'Cs method (12.8.1.1)', type: 'select', options: [['1', 'Method 1: multi-period Sa(T)'], ['2', 'Method 2: SDS and SD1']], value: '1' },
      { id: 'Ct', label: 'Ct, metric (Table 12.8-2)', type: 'number', step: 0.0001, value: s.Ct, sys: true },
      { id: 'x', label: 'x (Table 12.8-2)', type: 'number', step: 0.05, value: s.x, sys: true }
    ];
  },
  fetch: function (cs) {
    var u = this.api + '?latitude=' + (+cs.lat).toFixed(4) + '&longitude=' + (+cs.lon).toFixed(4) +
      '&riskCategory=' + cs.rc + '&siteClass=' + cs.site + '&title=SeismicCodeCompare';
    return fetch(u).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        var d = x.j && x.j.response && x.j.response.data;
        if (!x.ok || !d || d.sds === null || d.sds === undefined) {
          var why = (x.j && (x.j.message || (x.j.response && x.j.response.message))) || 'outside the USGS coverage area';
          throw new Error('No ASCE 7-22 hazard here: ' + why + '.');
        }
        return d;
      });
  },
  Cu: function (sd1) {
    return SCC.util.interp([[0.1, 1.7], [0.15, 1.6], [0.2, 1.5], [0.3, 1.4], [0.4, 1.4]], sd1);
  },
  compute: function (b, cs, d) {
    var res = { id: 'asce', name: 'ASCE 7-22', color: this.color, rows: [], notes: [] };
    if (!d) { res.missing = 'Hazard not loaded yet.'; return [res]; }
    var R = +cs.R, Ie = +cs.Ie, Ct = +cs.Ct, x = +cs.x;
    var SDS = d.sds, SD1 = d.sd1, S1 = d.s1, TL = d.tl;
    var Ta = Ct * Math.pow(b.hn, x), Cu = this.Cu(SD1);
    var T = Ta, tnote = '12.8.2.1';
    if (b.Tan) { T = Math.min(b.Tan, Cu * Ta); tnote = b.Tan > Cu * Ta ? 'analysis, capped at CuTa' : 'from analysis'; }
    // Method 1 (Eq. 12.8-2): Sa(T) from the multi-period design spectrum (11.4.5.1); where T is below the
    // period of peak Sa, the peak is used. Method 2 (Eqs. 12.8-3 to 12.8-5): SDS with the SD1 caps.
    var mp = d.multiPeriodDesignSpectrum && d.multiPeriodDesignSpectrum.periods ? d.multiPeriodDesignSpectrum : null;
    var meth = cs.meth === '2' || !mp ? '2' : '1';
    var mpPts = mp ? mp.periods.map(function (t, i) { return [t, mp.ordinates[i]]; }) : null;
    var tPeak = 0, saPeak = 0;
    if (mpPts) mpPts.forEach(function (p) { if (p[1] > saPeak) { saPeak = p[1]; tPeak = p[0]; } });
    function SaM(t) { return t <= tPeak ? saPeak : SCC.util.interp(mpPts, t); }
    var cmin = Math.max(0.044 * SDS * Ie, 0.01), cmin2 = S1 >= 0.6 ? 0.5 * S1 / (R / Ie) : null;
    var floor = Math.max(cmin, cmin2 || 0);
    function m2(t) {
      var c = SDS / (R / Ie);
      var cap = t <= TL ? SD1 / (Math.max(t, 1e-6) * (R / Ie)) : SD1 * TL / (t * t * (R / Ie));
      return Math.min(c, cap);
    }
    function m1(t) { return SaM(t) / (R / Ie); }
    function cs_(t) { return Math.max(meth === '1' ? m1(t) : m2(t), floor); }
    var c0 = SDS / (R / Ie);
    var cmax = T <= TL ? SD1 / (T * (R / Ie)) : SD1 * TL / (T * T * (R / Ie));
    var c1 = mpPts ? m1(T) : null;
    res.T = T; res.Ta = Ta;
    res.VW = cs_(T);
    var raw = meth === '1' ? c1 : m2(T);
    res.govern = raw < floor ? 'lower bound (Eq. 12.8-' + (cmin2 && cmin2 >= cmin ? '7' : '6') + ')' :
      meth === '1' ? 'Method 1, Eq. 12.8-2' : (c0 <= cmax ? 'Method 2, Eq. 12.8-3' : (T <= TL ? 'Method 2, Eq. 12.8-4' : 'Method 2, Eq. 12.8-5'));
    res.hazard = 'SDS = ' + SDS + ' g, SD1 = ' + SD1 + ' g (2/3 MCER)';
    res.rows = [
      ['SS, S1 (g)', d.ss + ' / ' + S1, 'USGS'],
      ['SMS, SM1 (g)', d.sms + ' / ' + d.sm1, 'USGS, 11.4.4'],
      ['SDS, SD1 (g)', SDS + ' / ' + SD1, 'USGS, 11.4.5'],
      ['TL (s); Seismic Design Category', TL + '; ' + d.sdc, 'USGS, 11.6'],
      ['Approximate period, Ta = Ct hn^x (s)', SCC.util.fmt(Ta, 3), '12.8.2.1'],
      ['Cu (interpolated in SD1)', SCC.util.fmt(Cu, 2), 'Table 12.8-1'],
      ['Design period, T (s)', SCC.util.fmt(T, 3), tnote],
      ['R, Ie', R + ', ' + Ie, 'Table 12.2-1, Section 11.5.1'],
      ['Method 1: Sa(T) (g); Cs = Sa/(R/Ie)', mpPts ? SCC.util.fmt(SaM(T), 3) + '; ' + SCC.util.fmt(c1) : 'no multi-period spectrum', 'Eq. 12.8-2, 11.4.5.1'],
      ['Method 2: Cs = SDS/(R/Ie)', SCC.util.fmt(c0), 'Eq. 12.8-3'],
      ['Method 2: upper limit on Cs', SCC.util.fmt(cmax), T <= TL ? 'Eq. 12.8-4' : 'Eq. 12.8-5'],
      ['Lower bound on Cs (both methods)', SCC.util.fmt(cmin) + (cmin2 ? '; S1 ≥ 0.6: ' + SCC.util.fmt(cmin2) : ''), 'Eqs. 12.8-6, 12.8-7'],
      ['Method used', meth === '1' ? 'Method 1' : 'Method 2', '12.8.1.1'],
      ['Design V/W = Cs', SCC.util.fmt(res.VW), '12.8.1']
    ];
    var Ts = SCC.util.periods(), T0 = 0.2 * SD1 / SDS, TS = SD1 / SDS;
    function twoPeriod(t) {
      if (t < T0) return SDS * (0.4 + 0.6 * t / T0);
      if (t <= TS) return SDS;
      if (t <= TL) return SD1 / t;
      return SD1 * TL / (t * t);
    }
    res.spec = Ts.map(function (t) { return [t, twoPeriod(t) * Ie]; });
    if (mpPts) res.specMulti = mpPts.map(function (p) { return [p[0], p[1] * Ie]; });
    res.vw = Ts.map(function (t) { return [t, cs_(t)]; });
    if (S1 >= 0.6) res.notes.push('ASCE 7-22: S1 ≥ 0.6 g, so the 0.5 S1/(R/Ie) lower bound of Eq. 12.8-7 applies.');
    if (meth === '1') res.notes.push('ASCE 7-22 Method 1 may not be used where Exception 2 of Section 11.4.5 applies (12.8.1.1); switch to Method 2 in the card if it does.');
    if (cs.meth === '1' && !mp) res.notes.push('The USGS response had no multi-period spectrum, so Method 2 was used.');
    return [res];
  }
};
