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
    function cs_(t) {
      var c = SDS / (R / Ie);
      var cmax = t <= TL ? SD1 / (Math.max(t, 1e-6) * (R / Ie)) : SD1 * TL / (t * t * (R / Ie));
      c = Math.min(c, cmax);
      var cmin = Math.max(0.044 * SDS * Ie, 0.01);
      if (S1 >= 0.6) cmin = Math.max(cmin, 0.5 * S1 / (R / Ie));
      return Math.max(c, cmin);
    }
    var c0 = SDS / (R / Ie);
    var cmax = T <= TL ? SD1 / (T * (R / Ie)) : SD1 * TL / (T * T * (R / Ie));
    var cmin = Math.max(0.044 * SDS * Ie, 0.01), cmin2 = S1 >= 0.6 ? 0.5 * S1 / (R / Ie) : null;
    res.T = T; res.Ta = Ta;
    res.VW = cs_(T);
    res.govern = res.VW === c0 ? 'Eq. 12.8-2' : res.VW === cmax ? (T <= TL ? 'Eq. 12.8-3' : 'Eq. 12.8-4') : 'minimum (12.8-5/6)';
    res.hazard = 'SDS = ' + SDS + ' g, SD1 = ' + SD1 + ' g (2/3 MCER)';
    res.rows = [
      ['SS, S1 (g)', d.ss + ' / ' + S1, 'USGS'],
      ['SMS, SM1 (g)', d.sms + ' / ' + d.sm1, 'USGS, 11.4.4'],
      ['SDS, SD1 (g)', SDS + ' / ' + SD1, 'USGS, 11.4.5'],
      ['TL (s); Seismic Design Category', TL + '; ' + d.sdc, 'USGS, 11.6'],
      ['Approximate period, Ta = Ct hn^x (s)', SCC.util.fmt(Ta, 3), '12.8.2.1'],
      ['Cu', SCC.util.fmt(Cu, 2), 'Table 12.8-1'],
      ['Design period, T (s)', SCC.util.fmt(T, 3), tnote],
      ['R, Ie', R + ', ' + Ie, 'Tables 12.2-1, 1.5-2'],
      ['Cs = SDS/(R/Ie)', SCC.util.fmt(c0), 'Eq. 12.8-2'],
      ['Upper limit on Cs', SCC.util.fmt(cmax), T <= TL ? 'Eq. 12.8-3' : 'Eq. 12.8-4'],
      ['Lower limit on Cs', SCC.util.fmt(cmin) + (cmin2 ? '; S1 ≥ 0.6: ' + SCC.util.fmt(cmin2) : ''), 'Eqs. 12.8-5, 12.8-6'],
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
    if (d.multiPeriodDesignSpectrum && d.multiPeriodDesignSpectrum.periods) {
      var mp = d.multiPeriodDesignSpectrum;
      res.specMulti = mp.periods.map(function (t, i) { return [t, mp.ordinates[i] * Ie]; });
    }
    res.vw = Ts.map(function (t) { return [t, cs_(t)]; });
    if (S1 >= 0.6) res.notes.push('ASCE 7-22: S1 ≥ 0.6 g, so the 0.5 S1/(R/Ie) floor of Eq. 12.8-6 applies.');
    return [res];
  }
};
