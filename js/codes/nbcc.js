/* NBCC 2020 and NBCC 2025, Equivalent Static Force Procedure (Article 4.1.8.11).
   Hazard: NRCan CanadaSHM6 GraphQL service, 2% in 50 years. */
SCC.codes = SCC.codes || {};
SCC.codes.nbcc = {
  key: 'nbcc',
  title: 'NBCC 2020 and 2025, Canada',
  color: '#385F96',
  color2: '#CF5921',
  latlon: true,
  api: 'https://www.earthquakescanada.nrcan.gc.ca/api/canshm/graphql',
  presets: (SCC.nbccTable || []).map(function (r) { return { name: r.name + ', ' + r.prov, lat: r.lat, lon: r.lon }; }),
  fields: function (b) {
    var s = SCC.systemById(b.sys).nbcc, imp = SCC.importance[b.imp];
    return [
      { id: 'lat', label: 'Latitude', type: 'number', step: 0.001, value: 49.28, loc: true },
      { id: 'lon', label: 'Longitude', type: 'number', step: 0.001, value: -123.12, loc: true },
      { id: 'site', label: 'Site designation (4.1.8.4)', type: 'select', options: [['A', 'XA'], ['B', 'XB'], ['C', 'XC'], ['D', 'XD'], ['E', 'XE'], ['V', 'XV: use the Vs30 above']], value: SCC.siteFromVs.nbcc(b.vs), site: true, refetch: true },
      { id: 'IE', label: 'Importance factor, IE (Table 4.1.8.5.-A)', type: 'number', step: 0.1, value: imp.nbcc, imp: true },
      { id: 'Rd', label: 'Ductility modifier, Rd (Table 4.1.8.9)', type: 'number', step: 0.5, value: s.Rd, sys: true },
      { id: 'Ro', label: 'Overstrength, Ro (Table 4.1.8.9)', type: 'number', step: 0.1, value: s.Ro, sys: true },
      { id: 'per', label: 'Period formula (4.1.8.11.(3))', type: 'select', options: [['steel-mrf', 'Steel MRF: 0.085 hn^0.75'], ['conc-mrf', 'Concrete MRF: 0.075 hn^0.75'], ['other-mrf', 'Other MRF: 0.1 N'], ['braced', 'Braced frame: 0.025 hn'], ['wall', 'Walls and other: 0.05 hn^0.75']], value: s.period, sys: true },
      { id: 'Mv', label: 'Higher-mode factor, Mv (Table 4.1.8.11)', type: 'number', step: 0.01, value: 1.0 },
      { id: 'minS', label: 'Lower limit uses (4.1.8.11.(2)(b))', type: 'select', options: [['2', 'S(2.0): frames'], ['4', 'S(4.0): walls, coupled walls']], value: String(s.minS), sys: true }
    ];
  },
  query: function (cs, vs) {
    var sel = cs.site === 'V'
      ? 'siteDesignationsXv(vs30: ' + Math.round(vs) + ', poe50: [2.0])'
      : 'siteDesignationsXs(siteClass: ' + cs.site + ', poe50: [2.0])';
    var f = '{ sa0p2 sa0p5 sa1p0 sa2p0 sa5p0 sa10p0 pga pgv }';
    var at = '(latitude: ' + (+cs.lat).toFixed(4) + ', longitude: ' + (+cs.lon).toFixed(4) + ')';
    return 'query{ y2020: NBC2020' + at + '{ s: ' + sel + f + ' } y2025: NBC2025' + at + '{ s: ' + sel + f + ' } }';
  },
  /* Live NRCan call first. Browsers currently refuse its responses (two Access-Control-Allow-Origin headers),
     so on any failure the nearest city of the bundled table (data/nbcc_locations.js) is used. */
  liveWorks: null,
  fetch: function (cs, b) {
    var self = this;
    function fromTable() {
      var t = self.nearest(+cs.lat, +cs.lon);
      if (!t) throw new Error('No NBCC table loaded.');
      var site = cs.site === 'V' ? 'C' : cs.site;
      return {
        y2020: t.rec['2020'][site], y2025: t.rec['2025'][site], src: 'table',
        text: 'NRCan values for ' + t.rec.name + ', ' + t.rec.prov + ' (' + t.km.toFixed(0) + ' km from the point), site X' + site +
          (cs.site === 'V' ? ' (XV needs the live service; XC used)' : '') + '. Fetched ' + SCC.nbccTableDate + '.',
        warn: t.km > 50
      };
    }
    if (this.liveWorks === false) return Promise.resolve().then(fromTable);
    var q = this.query(cs, b.vs);
    return fetch(this.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) })
      .then(function (r) { if (!r.ok) throw new Error('NRCan service returned HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        self.liveWorks = true;
        if (!j.data || !j.data.y2020 || !j.data.y2025) throw new Error('No NBCC hazard at this point: the NRCan service covers Canada only.');
        return { y2020: j.data.y2020.s[0], y2025: j.data.y2025.s[0], src: 'live', text: 'Hazard loaded live from NRCan for ' + (+cs.lat).toFixed(3) + ', ' + (+cs.lon).toFixed(3) + '.' };
      }, function () { self.liveWorks = false; return fromTable(); });
  },
  nearest: function (lat, lon) {
    var T = SCC.nbccTable, best = null, bd = Infinity, R = 6371, rad = Math.PI / 180;
    if (!T) return null;
    T.forEach(function (r) {
      var dl = (r.lat - lat) * rad, dn = (r.lon - lon) * rad;
      var a = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(lat * rad) * Math.cos(r.lat * rad) * Math.sin(dn / 2) * Math.sin(dn / 2);
      var d = 2 * R * Math.asin(Math.sqrt(a));
      if (d < bd) { bd = d; best = r; }
    });
    return { rec: best, km: bd };
  },
  /** Design spectrum S(T), Sentence 4.1.8.4.(6), linear interpolation. */
  S: function (h, T) {
    var pts = [[0, Math.max(h.sa0p2, h.sa0p5)], [0.2, Math.max(h.sa0p2, h.sa0p5)], [0.5, h.sa0p5], [1.0, h.sa1p0], [2.0, h.sa2p0], [5.0, h.sa5p0], [10.0, h.sa10p0]];
    return SCC.util.interp(pts, T);
  },
  compute: function (b, cs, hz) {
    var self = this, out = [];
    [['y2020', 'NBCC 2020', this.color], ['y2025', 'NBCC 2025', this.color2]].forEach(function (ed) {
      var res = { id: 'nbcc' + ed[0].slice(1), name: ed[1], color: ed[2], rows: [], notes: [] };
      if (!hz) { res.missing = 'Hazard not loaded yet.'; out.push(res); return; }
      var h = hz[ed[0]];
      var hn = b.hn, IE = +cs.IE, Rd = +cs.Rd, Ro = +cs.Ro, Mv = +cs.Mv;
      var Ta, cap;
      switch (cs.per) {
        case 'steel-mrf': Ta = 0.085 * Math.pow(hn, 0.75); cap = 1.5; break;
        case 'conc-mrf': Ta = 0.075 * Math.pow(hn, 0.75); cap = 1.5; break;
        case 'other-mrf': Ta = 0.1 * b.N; cap = 1.5; break;
        case 'braced': Ta = 0.025 * hn; cap = 2.0; break;
        default: Ta = 0.05 * Math.pow(hn, 0.75); cap = 2.0;
      }
      var T = Ta, tnote = '4.1.8.11.(3)(a)–(c)';
      if (b.Tan) { T = Math.min(b.Tan, cap * Ta); tnote = b.Tan > cap * Ta ? 'analysis, capped at ' + cap + 'Ta' : 'from analysis'; }
      var Smin = +cs.minS === 4 ? self.S(h, 4.0) : h.sa2p0;
      var Smax = Math.max(2 / 3 * h.sa0p2, h.sa0p5);
      var k = IE / (Rd * Ro);
      function vw(t) {
        var v = self.S(h, t) * Mv * k;
        v = Math.max(v, Smin * Mv * k);
        if (Rd >= 1.5) v = Math.min(v, Smax * k);
        return v;
      }
      var calc = self.S(h, T) * Mv * k, vmin = Smin * Mv * k, vmax = Rd >= 1.5 ? Smax * k : Infinity;
      res.T = T; res.Ta = Ta;
      res.VW = vw(T);
      res.govern = calc < vmin ? 'minimum' : calc > vmax ? 'maximum (Rd ≥ 1.5)' : 'calculated';
      res.hazard = 'Sa(0.2) = ' + h.sa0p2 + ' g, Sa(1.0) = ' + h.sa1p0 + ' g (2% in 50 yr)';
      var ratio = h.sa0p2 / h.sa5p0;
      res.rows = [
        ['Sa(0.2), Sa(0.5), Sa(1.0) (g)', [h.sa0p2, h.sa0p5, h.sa1p0].join(' / '), 'NRCan'],
        ['Sa(2.0), Sa(5.0), Sa(10.0) (g)', [h.sa2p0, h.sa5p0, h.sa10p0].join(' / '), 'NRCan'],
        ['PGA (g)', h.pga, 'NRCan'],
        ['Empirical period, Ta (s)', SCC.util.fmt(Ta, 3), '4.1.8.11.(3)'],
        ['Design period, T (s)', SCC.util.fmt(T, 3), tnote],
        ['S(T) (g)', SCC.util.fmt(self.S(h, T)), '4.1.8.4.(6)'],
        ['S(0.2)/S(5.0)', SCC.util.fmt(ratio, 2), 'Table 4.1.8.11'],
        ['Mv (entered)', Mv.toFixed(3), 'Table 4.1.8.11'],
        ['IE, Rd, Ro', IE + ', ' + Rd + ', ' + Ro, 'Tables 4.1.8.5, 4.1.8.9'],
        ['Calculated V/W = S(T)MvIE/(RdRo)', SCC.util.fmt(calc), '4.1.8.11.(2)'],
        ['Minimum V/W, with S(' + (+cs.minS === 4 ? '4.0' : '2.0') + ')', SCC.util.fmt(vmin), '4.1.8.11.(2)(a),(b)'],
        ['Maximum V/W, max(2/3 S(0.2), S(0.5))', Rd >= 1.5 ? SCC.util.fmt(vmax) : 'n/a (Rd < 1.5)', '4.1.8.11.(2)(c)'],
        ['Design V/W', SCC.util.fmt(res.VW), '4.1.8.11.(2)']
      ];
      if (T > 1.0 || ratio > 8) res.notes.push(ed[1] + ': Mv is taken as entered (' + Mv + '). For T = ' + T.toFixed(2) + ' s and S(0.2)/S(5.0) = ' + ratio.toFixed(1) + ', read Mv and J from Table 4.1.8.11.');
      var Ts = SCC.util.periods();
      res.spec = Ts.map(function (t) { return [t, self.S(h, t) * IE]; });
      res.vw = Ts.map(function (t) { return [t, vw(t)]; });
      out.push(res);
    });
    return out;
  }
};
