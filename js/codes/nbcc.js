/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* NBCC 2025, Equivalent Static Force Procedure (Article 4.1.8.11), checked against NBC 2025 Volume 1, Division B.
   Hazard: NRCan CanadaSHM6 GraphQL service, 2% in 50 years. */
SCC.codes = SCC.codes || {};
SCC.codes.nbcc = {
  key: 'nbcc',
  title: 'NBCC 2025, Canada',
  color: '#385F96',
  latlon: true,
  api: 'https://www.earthquakescanada.nrcan.gc.ca/api/canshm/graphql',
  presets: (SCC.nbccTable || []).map(function (r) { return { name: r.name + ', ' + r.prov, lat: r.lat, lon: r.lon }; }),
  /* Table 4.1.8.11. Rows: S(0.2)/S(5.0) = 5, 20, 40, 70. Columns: Ta <= 0.5, 1.0, 2.0, >= 5.0.
     null = no 5.0 s value; Note (5): beyond 2.0 s the 2.0 s value is used. */
  MVJ: {
    mrf:     { name: 'Moment-resisting frames', wall: false,
      Mv: [[1, 1, 1, null], [1, 1, 1, null], [1, 1, 1, null], [1, 1, 1, null]],
      J:  [[1, 1, 0.95, null], [1, 0.97, 0.88, null], [1, 0.90, 0.79, null], [0.98, 0.88, 0.70, null]] },
    coupled: { name: 'Coupled walls', wall: true,
      Mv: [[1, 1, 1, 1], [1, 1, 1, 1.09], [1, 1, 1, 1.33], [1, 1, 1, 1.90]],
      J:  [[1, 1, 0.95, 0.80], [1, 0.97, 0.88, 0.66], [1, 0.90, 0.79, 0.52], [0.98, 0.88, 0.70, 0.40]] },
    braced:  { name: 'Braced frames', wall: false,
      Mv: [[1, 1, 1, null], [1, 1, 1, null], [1, 1, 1, null], [1, 1, 1.19, null]],
      J:  [[1, 0.98, 0.93, null], [1, 0.91, 0.80, null], [0.91, 0.82, 0.72, null], [0.91, 0.77, 0.61, null]] },
    wall:    { name: 'Walls, wall-frame systems', wall: true,
      Mv: [[1, 1, 1, 1.30], [1, 1, 1.18, 2.50], [1, 1.25, 1.85, 4.10], [1, 1.25, 2.30, 6.40]],
      J:  [[1, 1, 0.85, 0.59], [1, 0.80, 0.60, 0.35], [0.80, 0.59, 0.42, 0.23], [0.80, 0.56, 0.30, 0.18]] },
    other:   { name: 'Other systems', wall: false,
      Mv: [[1, 1, 1, null], [1, 1, 1.18, null], [1, 1.25, 1.85, null], [1, 1.37, 2.30, null]],
      J:  [[1, 1, 0.85, null], [1, 0.80, 0.60, null], [0.80, 0.59, 0.44, null], [0.80, 0.56, 0.30, null]] }
  },
  RATIOS: [5, 20, 40, 70],
  TCOL: [0.5, 1.0, 2.0, 5.0],
  /** Table value at period column c for spectral ratio r, Note (1): linear in r, 1 at r = 0, constant above 70. */
  atRatio: function (tab, c, r) {
    var pts = [[0, 1]].concat(this.RATIOS.map(function (x, i) { return [x, tab[i][c]]; }));
    if (pts[1][1] === null) return null;
    return SCC.util.interp(pts, Math.min(Math.max(r, 0), 70));
  },
  mvCat: function (per) { return /mrf/.test(per) ? 'mrf' : per === 'braced' ? 'braced' : 'wall'; },
  fields: function (b) {
    var s = SCC.systemById(b.sys).nbcc, imp = SCC.importance[b.imp];
    return [
      { id: 'lat', label: 'Latitude', type: 'number', step: 0.001, value: 49.28, loc: true },
      { id: 'lon', label: 'Longitude', type: 'number', step: 0.001, value: -123.12, loc: true },
      { id: 'site', label: 'Site designation (4.1.8.4)', type: 'select', options: [['A', 'XA'], ['B', 'XB'], ['C', 'XC'], ['D', 'XD'], ['E', 'XE'], ['V', 'XV: use the Vs30 above']], value: SCC.siteFromVs.nbcc(b.vs), site: true, refetch: true },
      { id: 'IE', label: 'Importance factor, IE (Table 4.1.8.5.-A)', type: 'number', step: 0.1, value: imp.nbcc, imp: true },
      { id: 'Rd', label: 'Ductility modifier, Rd (Table 4.1.8.9)', type: 'number', step: 0.5, value: s.Rd, sys: true },
      { id: 'Ro', label: 'Overstrength, Ro (Table 4.1.8.9)', type: 'number', step: 0.1, value: s.Ro, sys: true },
      { id: 'per', label: 'Period formula (4.1.8.11.(3))', type: 'select', options: [['steel-mrf', 'Steel MRF: 0.085 hn^0.75'], ['conc-mrf', 'Concrete MRF: 0.075 hn^0.75'], ['other-mrf', 'Other MRF: 0.1 N'], ['braced', 'Braced frame: 0.025 hn'], ['wall', 'Shear walls: 0.05 hn^0.75'], ['other', 'Other structures: 0.05 hn^0.75']], value: s.period, sys: true },
      { id: 'mv', label: 'Mv and J row (Table 4.1.8.11)', type: 'select', options: [['mrf', 'Moment-resisting frames'], ['coupled', 'Coupled walls'], ['braced', 'Braced frames'], ['wall', 'Walls, wall-frame systems'], ['other', 'Other systems']], value: s.mv || this.mvCat(s.period), sys: true }
    ];
  },
  query: function (cs, vs) {
    var sel = cs.site === 'V'
      ? 'siteDesignationsXv(vs30: ' + Math.round(vs) + ', poe50: [2.0])'
      : 'siteDesignationsXs(siteClass: ' + cs.site + ', poe50: [2.0])';
    var at = '(latitude: ' + (+cs.lat).toFixed(4) + ', longitude: ' + (+cs.lon).toFixed(4) + ')';
    return 'query{ y2025: NBC2025' + at + '{ s: ' + sel + '{ sa0p2 sa0p5 sa1p0 sa2p0 sa5p0 sa10p0 pga pgv } } }';
  },
  /* Live NRCan call first. Browsers currently refuse its responses (two Access-Control-Allow-Origin headers),
     so on any failure the nearest location of the bundled table (data/nbcc_locations.js) is used. */
  liveWorks: null,
  fetch: function (cs, b) {
    var self = this;
    function fromTable() {
      var t = self.nearest(+cs.lat, +cs.lon);
      if (!t) throw new Error('No NBCC table loaded.');
      var site = cs.site === 'V' ? 'C' : cs.site;
      return {
        y2025: t.rec['2025'][site], src: 'table',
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
        if (!j.data || !j.data.y2025) throw new Error('No NBCC hazard at this point: the NRCan service covers Canada only.');
        return { y2025: j.data.y2025.s[0], src: 'live', text: 'Hazard loaded live from NRCan for ' + (+cs.lat).toFixed(3) + ', ' + (+cs.lon).toFixed(3) + '.' };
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
  /** Design spectrum S(T), Table 4.1.8.4.-C, linear interpolation (Sentence 4.1.8.4.(6) permits linear or log-log). */
  S: function (h, T) {
    var s02 = Math.max(h.sa0p2, h.sa0p5);
    var pts = [[0, s02], [0.2, s02], [0.5, h.sa0p5], [1.0, h.sa1p0], [2.0, h.sa2p0], [5.0, h.sa5p0], [10.0, h.sa10p0]];
    return SCC.util.interp(pts, T);
  },
  compute: function (b, cs, hz) {
    var self = this;
    var res = { id: 'nbcc2025', name: 'NBCC 2025', color: this.color, rows: [], notes: [] };
    if (!hz) { res.missing = 'Hazard not loaded yet.'; return [res]; }
    var h = hz.y2025;
    var hn = b.hn, IE = +cs.IE, Rd = +cs.Rd, Ro = +cs.Ro;
    var Ta, cap;
    switch (cs.per) {
      case 'steel-mrf': Ta = 0.085 * Math.pow(hn, 0.75); cap = 1.5; break;
      case 'conc-mrf': Ta = 0.075 * Math.pow(hn, 0.75); cap = 1.5; break;
      case 'other-mrf': Ta = 0.1 * b.N; cap = 1.5; break;
      case 'braced': Ta = 0.025 * hn; cap = 2.0; break;
      case 'other': Ta = 0.05 * Math.pow(hn, 0.75); cap = 1.0; break;
      default: Ta = 0.05 * Math.pow(hn, 0.75); cap = 2.0;
    }
    var T = Ta, tnote = '4.1.8.11.(3)(a)–(c)';
    if (b.Tan) { T = Math.min(b.Tan, cap * Ta); tnote = b.Tan > cap * Ta ? '4.1.8.11.(3)(d): analysis, capped at ' + cap + ' × empirical' : '4.1.8.11.(3)(d): from analysis'; }

    // Table 4.1.8.11 with Notes (1), (2), (5), (7), (8). S(T) is linear here, so S(T)Mv is interpolated linearly.
    var cat = this.MVJ[cs.mv] || this.MVJ.wall, ratio = this.S(h, 0.2) / h.sa5p0;
    var mvC = [0, 1, 2, 3].map(function (c) { return self.atRatio(cat.Mv, c, ratio); });
    var jC = [0, 1, 2, 3].map(function (c) { return self.atRatio(cat.J, c, ratio); });
    var TC = this.TCOL;
    function nodeVal(arr, f) { // values at 0.5, 1, 2 (and 5) s
      return TC.map(function (t, i) { return arr[i] === null ? null : f(t, arr[i]); });
    }
    function interpNodes(nodes, t, below) {
      if (t <= 0.5) return below(t);
      var top = nodes[3] === null ? 2 : 3;
      for (var i = 0; i < top; i++) {
        if (t <= TC[i + 1]) return nodes[i] + (nodes[i + 1] - nodes[i]) * (t - TC[i]) / (TC[i + 1] - TC[i]);
      }
      return null;
    }
    var smvN = nodeVal(mvC, function (t, mv) { return self.S(h, t) * mv; });
    function SMv(t) {
      if (cat.wall) {
        var te = Math.min(t, 4.0); // Note (7)
        return interpNodes(smvN, te, function (x) { return self.S(h, x) * mvC[0]; });
      }
      if (t > 2.0) return self.S(h, t) * mvC[2]; // Note (5)
      return interpNodes(smvN, t, function (x) { return self.S(h, x) * mvC[0]; });
    }
    function J(t) {
      if (cat.wall) return interpNodes(jC, Math.min(t, 4.0), function () { return jC[0]; });
      if (t > 2.0) return jC[2];
      return interpNodes(jC, t, function () { return jC[0]; });
    }
    var tMin = cat.wall ? 4.0 : 2.0;
    var k = IE / (Rd * Ro);
    var Smax = Math.max(2 / 3 * this.S(h, 0.2), h.sa0p5);
    function vw(t) {
      var v = Math.max(SMv(t), SMv(tMin)) * k;
      if (Rd >= 1.5) v = Math.min(v, Smax * k);
      return v;
    }
    var calc = SMv(T) * k, vmin = SMv(tMin) * k, vmax = Rd >= 1.5 ? Smax * k : Infinity;
    var Mv = SMv(T) / this.S(h, T);
    res.T = T; res.Ta = Ta;
    res.VW = vw(T);
    res.govern = calc < vmin ? 'minimum, 4.1.8.11.(2)(' + (cat.wall ? 'a' : 'b') + ')' : calc > vmax ? 'maximum, 4.1.8.11.(2)(c)' : 'calculated, 4.1.8.11.(2)';
    res.hazard = 'Sa(0.2) = ' + h.sa0p2 + ' g, Sa(1.0) = ' + h.sa1p0 + ' g (2% in 50 yr)';
    var f3 = function (x) { return SCC.util.fmt(x, 3); };
    res.rows = [
      ['Sa(0.2), Sa(0.5), Sa(1.0) (g)', [h.sa0p2, h.sa0p5, h.sa1p0].join(' / '), 'NRCan'],
      ['Sa(2.0), Sa(5.0), Sa(10.0) (g)', [h.sa2p0, h.sa5p0, h.sa10p0].join(' / '), 'NRCan'],
      ['PGA (g)', h.pga, 'NRCan'],
      ['Empirical period (s)', f3(Ta), '4.1.8.11.(3)'],
      ['Design period, Ta (s)', f3(T), tnote],
      ['S(Ta) (g)', f3(this.S(h, T)), 'Table 4.1.8.4.-C'],
      ['S(0.2)/S(5.0)', SCC.util.fmt(ratio, 2), 'Table 4.1.8.11'],
      ['Mv at 0.5 / 1.0 / 2.0 / 5.0 s (' + cat.name + ')', mvC.map(function (x) { return x === null ? '–' : f3(x); }).join(' / '), 'Table 4.1.8.11, Note (1)'],
      ['Mv at Ta (effective, S(Ta)Mv / S(Ta))', f3(Mv), 'Table 4.1.8.11, Notes (2), (5), (7)'],
      ['J at Ta (base overturning)', f3(J(T)), 'Table 4.1.8.11, Notes (3), (5), (8)'],
      ['IE, Rd, Ro', IE + ', ' + Rd + ', ' + Ro, 'Tables 4.1.8.5.-A, 4.1.8.9'],
      ['Calculated V/W = S(Ta)MvIE/(RdRo)', SCC.util.fmt(calc), '4.1.8.11.(2)'],
      ['Minimum V/W, S(' + tMin.toFixed(1) + ')Mv', SCC.util.fmt(vmin), '4.1.8.11.(2)(' + (cat.wall ? 'a' : 'b') + ')'],
      ['Maximum V/W, max(2/3 S(0.2), S(0.5))', Rd >= 1.5 ? SCC.util.fmt(vmax) : 'n/a (Rd < 1.5)', '4.1.8.11.(2)(c)'],
      ['Design V/W', SCC.util.fmt(res.VW), '4.1.8.11.(2)']
    ];
    res.J = J(T);
    if (cat.wall && T > 4.0) res.notes.push('NBCC 2025: Ta > 4.0 s, so the 4.0 s values of S(Ta)Mv and J are used (Table 4.1.8.11, Notes (7) and (8)).');
    res.notes.push('NBCC 2025: S(T) is interpolated linearly, so S(Ta)Mv is interpolated linearly between the Table 4.1.8.11 periods (Note (2)).');
    var Ts = SCC.util.periods();
    res.spec = Ts.map(function (t) { return [t, self.S(h, t) * IE]; });
    res.vw = Ts.map(function (t) { return [t, vw(t)]; });
    return [res];
  }
};
