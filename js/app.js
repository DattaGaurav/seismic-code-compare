/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* Page logic: state, code cards, map, hazard fetches, results, sharing. */
(function () {
  var U = SCC.util;
  var ORDER = ['is', 'nbcc', 'asce', 'nzs', 'ec8'];
  var RESULT_ORDER = ['is', 'nbcc2025', 'asce', 'nzs', 'ec8'];
  var DASH = { is: '', nbcc2025: '', asce: '', nzs: '4 3', ec8: '10 3 2 3' };
  var TILE_NAME = { is: 'IS 1893:2016', nbcc2025: 'NBCC 2025', asce: 'ASCE 7-22', nzs: 'NZS 1170.5', ec8: 'Eurocode 8' };

  var state = { b: {}, c: {}, on: {}, hz: {}, err: {}, loading: {} };
  var map = null, markers = {}, pickTarget = null, lastResults = [];

  /* ---------- building inputs ---------- */
  var sysSel = document.getElementById('sys');
  SCC.systems.forEach(function (s) { sysSel.appendChild(U.el('option', { value: s.id }, U.esc(s.name))); });
  sysSel.value = 'steel-cbf';

  function readBuilding() {
    var tan = parseFloat(document.getElementById('tan').value);
    state.b = {
      sys: sysSel.value,
      imp: document.getElementById('imp').value,
      hn: Math.max(1, parseFloat(document.getElementById('hn').value) || 30),
      N: Math.max(1, parseInt(document.getElementById('nst').value, 10) || 10),
      d: Math.max(1, parseFloat(document.getElementById('dplan').value) || 40),
      vs: Math.max(100, parseFloat(document.getElementById('vs30').value) || 450),
      Tan: tan > 0 ? tan : null,
      xaxis: document.getElementById('xaxis').value,
      Wkn: parseFloat(document.getElementById('wkn').value) > 0 ? parseFloat(document.getElementById('wkn').value) : null
    };
  }

  /* ---------- code cards ---------- */
  function defaults(key) {
    var o = {};
    SCC.codes[key].fields(state.b).forEach(function (f) { o[f.id] = f.value; });
    return o;
  }
  function resetFlagged(flag) {
    ORDER.forEach(function (k) {
      SCC.codes[k].fields(state.b).forEach(function (f) { if (f[flag]) state.c[k][f.id] = f.value; });
    });
  }

  function renderCards() {
    var host = document.getElementById('cards');
    host.innerHTML = '';
    ORDER.forEach(function (key) {
      var m = SCC.codes[key], cs = state.c[key];
      var card = U.el('div', { class: 'card' + (state.on[key] ? '' : ' off'), style: '--c:' + m.color, 'data-key': key });
      var sw = '<span class="sw"></span>' + (m.color2 ? '<span class="sw" style="background:' + m.color2 + '"></span>' : '');
      card.appendChild(U.el('header', null,
        '<input type="checkbox" ' + (state.on[key] ? 'checked' : '') + ' aria-label="Include ' + U.esc(m.title) + '">' + sw + '<h3>' + U.esc(m.title) + '</h3>'));
      card.querySelector('header input').addEventListener('change', function (e) { state.on[key] = e.target.checked; card.classList.toggle('off', !e.target.checked); if (e.target.checked && m.latlon) fetchHazard(key); update(); });

      var sysd = SCC.systemById(state.b.sys)[key === 'is' ? 'is' : key];
      if (!sysd) card.appendChild(U.el('div', { class: 'nocover' }, 'This code has no category for "' + U.esc(SCC.systemById(state.b.sys).name) + '". Enter a factor below to compare anyway.'));

      if (m.presets && m.presets.length) {
        var btns = U.el('div', { class: 'btns' });
        var ps = U.el('select', { 'aria-label': 'City preset' });
        ps.appendChild(U.el('option', { value: '' }, m.latlon ? 'City…' : 'City preset…'));
        m.presets.forEach(function (p, i) { ps.appendChild(U.el('option', { value: i }, U.esc(p.name))); });
        ps.addEventListener('change', function () {
          if (ps.value === '') return;
          var p = m.presets[+ps.value];
          if (m.latlon) { cs.lat = p.lat; cs.lon = p.lon; fetchHazard(key); }
          else for (var k in p.v) cs[k] = p.v[k];
          renderCards(); update();
        });
        btns.appendChild(ps);
        if (m.latlon) {
          var pick = U.el('button', { type: 'button', class: pickTarget === key ? 'on' : '' }, pickTarget === key ? 'Click the map…' : 'Pick on map');
          pick.addEventListener('click', function () { setPick(pickTarget === key ? null : key); });
          btns.appendChild(pick);
        }
        card.appendChild(btns);
      }

      var grid = U.el('div', { class: 'row' });
      m.fields(state.b).forEach(function (f) {
        var lab = U.el('label', null, U.esc(f.label));
        var inp;
        if (f.type === 'select') {
          inp = U.el('select');
          f.options.forEach(function (o) { inp.appendChild(U.el('option', { value: o[0] }, U.esc(o[1]))); });
        } else {
          inp = U.el('input', { type: 'number', step: f.step || 'any' });
        }
        inp.value = cs[f.id];
        inp.addEventListener('change', function () {
          cs[f.id] = f.type === 'select' ? inp.value : parseFloat(inp.value);
          if (f.loc || f.refetch) fetchHazard(key);
          update();
        });
        lab.appendChild(inp);
        grid.appendChild(lab);
      });
      card.appendChild(grid);
      if (sysd) card.appendChild(U.el('div', { class: 'factors' }, 'System in this code: ' + U.esc(sysd.label)));
      var st = U.el('div', { class: 'status', id: 'st-' + key });
      card.appendChild(st);
      host.appendChild(card);
      showStatus(key);
    });
  }

  function showStatus(key) {
    var st = document.getElementById('st-' + key);
    if (!st) return;
    var m = SCC.codes[key];
    st.className = 'status';
    if (!m.latlon) { st.textContent = 'Hazard entered by you.'; return; }
    if (state.loading[key]) { st.textContent = 'Fetching hazard…'; return; }
    if (state.err[key]) { st.className = 'status err'; st.textContent = state.err[key]; return; }
    var hz = state.hz[key];
    if (hz) {
      st.className = 'status ' + (hz.warn ? 'err' : 'ok');
      st.textContent = hz.text || ('Hazard loaded live from USGS for ' + (+state.c[key].lat).toFixed(3) + ', ' + (+state.c[key].lon).toFixed(3) + '.');
      if (hz.warn) st.textContent += ' The nearest tabulated city is far away: treat these values with care.';
      return;
    }
    st.textContent = '';
  }

  /* ---------- hazard fetch ---------- */
  var seq = {};
  function fetchHazard(key) {
    if (!state.on[key]) return;
    var m = SCC.codes[key], cs = state.c[key];
    seq[key] = (seq[key] || 0) + 1;
    var my = seq[key];
    state.loading[key] = true; state.err[key] = null; showStatus(key);
    placeMarker(key);
    m.fetch(cs, state.b).then(function (hz) {
      if (my !== seq[key]) return;
      state.hz[key] = hz; state.loading[key] = false; showStatus(key); update();
    }).catch(function (e) {
      if (my !== seq[key]) return;
      state.hz[key] = null; state.loading[key] = false;
      state.err[key] = (e && e.message) ? e.message : 'Could not reach the hazard service.';
      if (/Failed to fetch|NetworkError/i.test(state.err[key])) state.err[key] = 'Could not reach the hazard service (network or service down).';
      showStatus(key); update();
    });
  }

  /* ---------- map ---------- */
  function initMap() {
    if (!window.L) { document.getElementById('map').style.display = 'none'; document.getElementById('maphint').textContent = 'Map unavailable (Leaflet did not load). Type latitude and longitude instead.'; return; }
    map = L.map('map', { worldCopyJump: true }).setView([40, -100], 3);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    map.on('click', function (e) {
      if (!pickTarget) return;
      var k = pickTarget, ll = e.latlng.wrap();
      state.c[k].lat = +ll.lat.toFixed(4); state.c[k].lon = +ll.lng.toFixed(4);
      setPick(null);
      renderCards(); fetchHazard(k); update();
    });
  }
  function placeMarker(key) {
    if (!map) return;
    var cs = state.c[key], m = SCC.codes[key];
    var icon = L.divIcon({ className: '', html: '<div style="width:16px;height:16px;border-radius:50%;background:' + m.color + ';border:2px solid #fff;box-shadow:0 0 0 1px #333"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });
    if (markers[key]) markers[key].setLatLng([cs.lat, cs.lon]);
    else markers[key] = L.marker([cs.lat, cs.lon], { icon: icon, title: m.title }).addTo(map).bindTooltip(m.title);
  }
  function setPick(k) {
    pickTarget = k;
    var h = document.getElementById('maphint');
    h.className = 'maphint' + (k ? ' active' : '');
    h.innerHTML = k ? 'Click the map to place the <b>' + U.esc(SCC.codes[k].title) + '</b> site.' : 'Map: click <b>Pick on map</b> on a card to place that code\'s site.';
    if (map) map.getContainer().style.cursor = k ? 'crosshair' : '';
    renderCards();
  }

  /* ---------- results ---------- */
  function computeAll() {
    var out = [];
    ORDER.forEach(function (key) {
      if (!state.on[key]) return;
      var m = SCC.codes[key];
      var r;
      try { r = m.compute(state.b, state.c[key], state.hz[key]); }
      catch (e) { r = [{ id: key, name: m.title, color: m.color, missing: 'Calculation error: ' + e.message, rows: [], notes: [] }]; }
      r.forEach(function (x) {
        if (m.latlon && !state.hz[key]) x.missing = state.err[key] || (state.loading[key] ? 'Fetching hazard…' : 'Hazard not loaded.');
        out.push(x);
      });
    });
    out.sort(function (a, b) { return RESULT_ORDER.indexOf(a.id) - RESULT_ORDER.indexOf(b.id); });
    return out;
  }

  function update() {
    var R = computeAll();
    lastResults = R;
    renderSummary(R);
    renderCharts(R);
    renderDetails(R);
    renderBuilding(R);
    writeUrl();
  }

  function csFor(id) { return state.c[/^nbcc/.test(id) ? 'nbcc' : id]; }

  function renderBuilding(R) {
    var ok = R.filter(function (r) { return !r.missing; });
    var sel = document.getElementById('elevCode');
    var keep = state.elevCode || sel.value;
    sel.innerHTML = '';
    ok.forEach(function (r) { sel.appendChild(U.el('option', { value: r.id }, U.esc(TILE_NAME[r.id]))); });
    if (ok.some(function (r) { return r.id === keep; })) sel.value = keep;
    var r = ok.filter(function (x) { return x.id === sel.value; })[0];
    var b = state.b;
    SCC.building.draw(document.getElementById('elevation'), b, b.sys,
      r ? SCC.building.distribute(r.id, r.T, b.N, b.hn) : null, r ? r.color : '#333', r ? TILE_NAME[r.id] : '');

    // storey force table
    var host = document.getElementById('storeys');
    if (!ok.length) { host.innerHTML = ''; document.getElementById('drifts').innerHTML = ''; return; }
    var D = ok.map(function (x) { return SCC.building.distribute(x.id, x.T, b.N, b.hn); });
    var unit = b.Wkn ? 'kN' : '% of W';
    function val(x, k, f) { var v = f * x.VW; return b.Wkn ? (v * b.Wkn).toFixed(1) : (v * 100).toFixed(2); }
    var h = ['<table class="dt"><thead><tr><th>Level</th><th>Height (m)</th>'];
    ok.forEach(function (x) { h.push('<th>' + U.esc(TILE_NAME[x.id]) + '<br><small>Fx, ' + unit + '</small></th>'); });
    h.push('</tr></thead><tbody>');
    for (var k = b.N - 1; k >= 0; k--) {
      h.push('<tr><td>' + (k + 1) + (k === b.N - 1 ? ' (roof)' : '') + '</td><td>' + D[0].h[k].toFixed(2) + '</td>');
      ok.forEach(function (x, i) { h.push('<td>' + val(x, k, D[i].f[k]) + '</td>'); });
      h.push('</tr>');
    }
    h.push('<tr class="key"><td>Base shear V</td><td></td>');
    ok.forEach(function (x) { h.push('<td>' + (b.Wkn ? (x.VW * b.Wkn).toFixed(1) : (x.VW * 100).toFixed(2)) + '</td>'); });
    h.push('</tr></tbody></table><ul class="notes">');
    ok.forEach(function (x, i) { h.push('<li><b>' + U.esc(TILE_NAME[x.id]) + ':</b> ' + U.esc(D[i].note) + '</li>'); });
    h.push('<li>Equal storey heights and equal storey weights are assumed.</li></ul>');
    host.innerHTML = h.join('');

    // drift table
    var g = ['<table class="dt"><thead><tr><th>Code</th><th>Roof displacement, elastic (mm)</th><th>Elastic drift ratio θe</th><th>Amplification</th><th>Design drift ratio</th><th>Limit</th><th>Check</th><th style="text-align:left">Clause</th></tr></thead><tbody>'];
    ok.forEach(function (x) {
      var d = SCC.building.drift(x, b, csFor(x.id));
      if (!d) return;
      g.push('<tr><td>' + U.esc(TILE_NAME[x.id]) + '</td><td>' + (d.roof * 1000).toFixed(1) + '</td><td>' + (d.thetaE * 100).toFixed(3) + '%</td><td>' + d.amp.toFixed(2) + ' <small>(' + U.esc(d.ampTxt) + ')</small></td><td>' + (d.design * 100).toFixed(3) + '%</td><td>' + (d.limit * 100).toFixed(2) + '%</td><td class="' + (d.ok ? 'good' : 'bad') + '">' + (d.ok ? 'within limit' : 'exceeds') + '</td><td class="ref">' + U.esc(d.ref) + '</td></tr>');
    });
    g.push('</tbody></table><ul class="notes"><li>IS 1893 limits the drift under the design (reduced) forces to 0.4%, without amplification. NZS 1170.5 uses the drift modification factor kdm, taken here as 1.5. Eurocode 8 uses the limit for ductile non-structural elements (ν·dr ≤ 0.0075h); 0.005h applies to brittle elements.</li></ul>');
    document.getElementById('drifts').innerHTML = g.join('');
  }

  function renderSummary(R) {
    var host = document.getElementById('summary');
    host.innerHTML = '';
    R.forEach(function (r) {
      var t = U.el('div', { class: 'tile' + (r.missing ? ' na' : ''), style: '--c:' + r.color });
      if (r.missing) t.innerHTML = '<div class="k">' + U.esc(TILE_NAME[r.id] || r.name) + '</div><div class="v">' + U.esc(r.missing) + '</div>';
      else t.innerHTML = '<div class="k">' + U.esc(TILE_NAME[r.id] || r.name) + '</div><div class="v">' + U.fmt(r.VW, 4) + '</div>' +
        '<div class="s">V/W at T = ' + r.T.toFixed(2) + ' s · ' + U.esc(r.govern) + '</div>';
      host.appendChild(t);
    });
    if (!R.length) host.innerHTML = '<p class="hint">Tick at least one code above.</p>';
  }

  function renderCharts(R) {
    var ok = R.filter(function (r) { return !r.missing; });
    var logx = state.b.xaxis === 'log';
    var specSeries = [];
    ok.forEach(function (r) {
      specSeries.push({ name: TILE_NAME[r.id], color: r.color, dash: DASH[r.id], points: r.spec });
      if (r.specMulti) specSeries.push({ name: 'ASCE 7-22 multi-period', color: r.color, dash: '2 3', width: 1.5, sub: true, points: r.specMulti });
    });
    SCC.chart(document.getElementById('chartSpec'), {
      series: specSeries, logx: logx, ylabel: 'Design-level elastic Sa (g)',
      vlines: ok.map(function (r) { return { x: r.T, color: r.color }; })
    });
    SCC.chart(document.getElementById('chartVW'), {
      series: ok.map(function (r) { return { name: TILE_NAME[r.id], color: r.color, dash: DASH[r.id], points: r.vw }; }),
      logx: logx, ylabel: 'Base shear coefficient, V/W',
      markers: ok.map(function (r) { return { x: r.T, y: r.VW, color: r.color }; })
    });
  }

  function renderDetails(R) {
    var host = document.getElementById('details');
    var ok = R.filter(function (r) { return !r.missing; });
    if (!ok.length) { host.innerHTML = ''; return; }
    var h = ['<table class="dt"><thead><tr><th>Quantity</th>'];
    ok.forEach(function (r) { h.push('<th style="color:' + (r.color === '#E7B800' || r.color === '#9EB8DB' ? '#1d232b' : r.color) + '">' + U.esc(TILE_NAME[r.id]) + '</th>'); });
    h.push('</tr></thead><tbody>');
    function row(label, fn, cls) {
      h.push('<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + '</td>');
      ok.forEach(function (r) { h.push('<td class="txt">' + fn(r) + '</td>'); });
      h.push('</tr>');
    }
    row('Design hazard', function (r) { return U.esc(r.hazard); });
    row('Design period, T (s)', function (r) { return U.fmt(r.T, 3); });
    row('Design V/W', function (r) { return U.fmt(r.VW, 4); }, 'key');
    var base = ok[0];
    row('Ratio to ' + U.esc(TILE_NAME[base.id]), function (r) { return (r.VW / base.VW).toFixed(2); });
    row('What governs', function (r) { return U.esc(r.govern); });
    h.push('</tbody></table>');
    ok.forEach(function (r) {
      h.push('<h3 style="margin:18px 0 4px;font-size:15px">' + U.esc(TILE_NAME[r.id]) + '</h3>');
      h.push('<table class="dt"><thead><tr><th>Quantity</th><th>Value</th><th style="text-align:left">Clause</th></tr></thead><tbody>');
      r.rows.forEach(function (x, i) {
        h.push('<tr' + (i === r.rows.length - 1 ? ' class="key"' : '') + '><td>' + U.esc(x[0]) + '</td><td>' + U.esc(x[1]) + '</td><td class="ref">' + U.esc(x[2]) + '</td></tr>');
      });
      h.push('</tbody></table>');
      if (r.notes.length) h.push('<ul class="notes">' + r.notes.map(function (n) { return '<li>' + U.esc(n) + '</li>'; }).join('') + '</ul>');
    });
    host.innerHTML = h.join('');
  }

  /* ---------- sharing and export ---------- */
  function writeUrl() {
    var p = new URLSearchParams();
    var b = state.b;
    p.set('sys', b.sys); p.set('imp', b.imp); p.set('hn', b.hn); p.set('n', b.N); p.set('d', b.d); p.set('vs', b.vs);
    if (b.Tan) p.set('t', b.Tan);
    if (b.xaxis === 'log') p.set('x', 'log');
    if (b.Wkn) p.set('w', b.Wkn);
    var ec = document.getElementById('elevCode').value;
    if (ec) p.set('ev', ec);
    ORDER.forEach(function (k) {
      p.set(k, state.on[k] ? '1' : '0');
      var cs = state.c[k];
      for (var f in cs) p.set(k + '.' + f, cs[f]);
    });
    history.replaceState(null, '', location.pathname + '?' + p.toString() + location.hash);
  }
  function readUrl() {
    var p = new URLSearchParams(location.search);
    if (!p.has('sys')) return false;
    function setv(id, v) { if (v !== null) document.getElementById(id).value = v; }
    setv('sys', p.get('sys')); setv('imp', p.get('imp')); setv('hn', p.get('hn')); setv('nst', p.get('n'));
    setv('dplan', p.get('d')); setv('vs30', p.get('vs')); setv('tan', p.get('t')); setv('xaxis', p.get('x') || 'lin'); setv('wkn', p.get('w'));
    if (p.get('ev')) state.elevCode = p.get('ev');
    readBuilding();
    ORDER.forEach(function (k) {
      state.c[k] = defaults(k);
      if (p.has(k)) state.on[k] = p.get(k) === '1';
      SCC.codes[k].fields(state.b).forEach(function (f) {
        var v = p.get(k + '.' + f.id);
        if (v !== null) state.c[k][f.id] = f.type === 'select' ? v : parseFloat(v);
      });
    });
    return true;
  }

  document.getElementById('btnCopyLink').addEventListener('click', function (e) {
    var btn = e.target;
    navigator.clipboard.writeText(location.href).then(function () { btn.textContent = 'Link copied'; setTimeout(function () { btn.textContent = 'Copy link to this case'; }, 1600); });
  });
  document.getElementById('btnCsvSummary').addEventListener('click', function () {
    var rows = [['Code', 'Design hazard', 'T (s)', 'V/W', 'Governs', 'Quantity', 'Value', 'Clause']];
    lastResults.forEach(function (r) {
      if (r.missing) { rows.push([TILE_NAME[r.id], r.missing]); return; }
      r.rows.forEach(function (x, i) { rows.push(i === 0 ? [TILE_NAME[r.id], r.hazard, r.T.toFixed(4), r.VW.toFixed(5), r.govern, x[0], x[1], x[2]] : ['', '', '', '', '', x[0], x[1], x[2]]); });
    });
    U.downloadCsv('seismic-code-compare-summary.csv', rows);
  });
  document.getElementById('btnCsvCurves').addEventListener('click', function () {
    var ok = lastResults.filter(function (r) { return !r.missing; });
    var head = ['T (s)'];
    ok.forEach(function (r) { head.push(TILE_NAME[r.id] + ' Sa elastic (g)'); });
    ok.forEach(function (r) { head.push(TILE_NAME[r.id] + ' V/W'); });
    var rows = [head];
    U.periods().forEach(function (t, i) {
      var row = [t];
      ok.forEach(function (r) { row.push(r.spec[i][1].toFixed(5)); });
      ok.forEach(function (r) { row.push(r.vw[i][1].toFixed(5)); });
      rows.push(row);
    });
    U.downloadCsv('seismic-code-compare-curves.csv', rows);
  });

  /* ---------- wiring ---------- */
  var onBuilding = function (resetFlag) {
    return function () {
      readBuilding();
      if (resetFlag) resetFlagged(resetFlag);
      renderCards();
      if (resetFlag === 'site' || resetFlag === 'imp') ORDER.forEach(function (k) { if (SCC.codes[k].latlon) fetchHazard(k); });
      update();
    };
  };
  document.getElementById('sys').addEventListener('change', onBuilding('sys'));
  document.getElementById('imp').addEventListener('change', onBuilding('imp'));
  document.getElementById('vs30').addEventListener('change', onBuilding('site'));
  document.getElementById('elevCode').addEventListener('change', function (e) { state.elevCode = e.target.value; renderBuilding(lastResults); writeUrl(); });
  ['hn', 'nst', 'dplan', 'tan', 'xaxis', 'wkn'].forEach(function (id) {
    document.getElementById(id).addEventListener('change', onBuilding(null));
  });

  document.getElementById('methodText').innerHTML = SCC.methodHtml;

  /* ---------- start ---------- */
  readBuilding();
  if (!readUrl()) {
    ORDER.forEach(function (k) { state.c[k] = defaults(k); state.on[k] = true; });
    state.c.is.zone = 'IV';
  }
  ORDER.forEach(function (k) { if (state.on[k] === undefined) state.on[k] = true; });
  initMap();
  renderCards();
  ORDER.forEach(function (k) { if (SCC.codes[k].latlon) { placeMarker(k); fetchHazard(k); } });
  update();
  /* fit the map to the sites once its tab is visible (a hidden map has no size) */
  var fitted = false;
  function fitMap() {
    if (!map || fitted || !map.getContainer().offsetWidth) return;
    fitted = true;
    map.invalidateSize();
    var pts = Object.keys(markers).map(function (k) { return markers[k].getLatLng(); });
    if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.6), { maxZoom: 5 });
  }
  window.addEventListener('resize', function () { if (map) setTimeout(function () { map.invalidateSize(); fitMap(); }, 30); });
  setTimeout(fitMap, 250);
})();
