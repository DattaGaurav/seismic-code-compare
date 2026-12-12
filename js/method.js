/* Text of the Method section. Kept apart from the logic so it is easy to edit. */
SCC.methodHtml = [
'<p>Each code is applied in its own terms: its own hazard level, site factors, importance factor, period formula, ductility reduction and limits. The comparison is therefore of the <b>design base shear coefficient</b> each code would require for the same building, not of the ground motion alone. Hazard levels differ: NBCC uses 2% in 50 years (2475-year return); ASCE 7-22 uses 2/3 of the risk-targeted MCE<sub>R</sub>; IS 1893 uses the design basis earthquake (Z/2); NZS 1170.5 and Eurocode 8 use a 500-year and a 475-year return period for normal buildings.</p>',

'<h3>Hazard sources</h3>',
'<table class="dt"><thead><tr><th>Code</th><th style="text-align:left">Hazard input</th><th style="text-align:left">Source</th></tr></thead><tbody>',
'<tr><td>NBCC 2025</td><td class="ref">Sa(0.2) to Sa(10.0), PGA, 2% in 50 years, for site designation XA to XE</td><td class="ref">Natural Resources Canada CanadaSHM6 GraphQL service, queried for 198 Canadian locations (approximate city-centre coordinates) by tools/fetch_nbcc.py and bundled as data/nbcc_locations.js; the nearest city to the chosen point is used. Browsers cannot call the service directly because its responses carry two Access-Control-Allow-Origin headers; the page tries it first and falls back to the table. For another site, take values from the NRCan tool.</td></tr>',
'<tr><td>ASCE 7-22</td><td class="ref">SS, S1, SDS, SD1, TL, multi-period spectra for the site class and risk category</td><td class="ref">USGS Seismic Design Web Services, ASCE 7-22 endpoint, read live</td></tr>',
'<tr><td>IS 1893 (Part 1):2016</td><td class="ref">Zone II to V, Z from Table 3</td><td class="ref">Entered by the user; presets from Annex E</td></tr>',
'<tr><td>NZS 1170.5:2004</td><td class="ref">Hazard factor Z</td><td class="ref">Entered by the user; presets from Table 3.3</td></tr>',
'<tr><td>EN 1998-1:2004</td><td class="ref">Reference PGA agR on ground type A</td><td class="ref">Entered by the user from the national annex map</td></tr>',
'</tbody></table>',

'<h3>Base shear coefficient by code</h3>',
'<table class="dt"><thead><tr><th>Code</th><th style="text-align:left">Design V/W</th><th style="text-align:left">Lower and upper limits</th><th style="text-align:left">Empirical period</th></tr></thead><tbody>',
'<tr><td>IS 1893:2016</td><td class="ref">Ah = (Z/2)(I/R)(Sa/g), Sa/g from 6.4.2 for the static method (2.5 up to the corner period)</td><td class="ref">Minimum Ah from Table 7 (7.2.2)</td><td class="ref">0.075, 0.080 or 0.085 h<sup>0.75</sup> for MRFs; 0.09 h/√d otherwise (7.6.2)</td></tr>',
'<tr><td>NBCC 2025</td><td class="ref">S(Ta) Mv IE/(Rd Ro), S(T) linearly interpolated (Table 4.1.8.4.-C), Mv and J from Table 4.1.8.11</td><td class="ref">Lower: S(2.0)Mv for frames and other systems, S(4.0)Mv for walls and wall-frame systems; upper for Rd ≥ 1.5: max(2/3 S(0.2), S(0.5)) (4.1.8.11.(2))</td><td class="ref">0.085 or 0.075 hn<sup>0.75</sup>, 0.1N, 0.025 hn, 0.05 hn<sup>0.75</sup>; analysis period capped at 1.5, 2.0 or 1.0 times the empirical value (4.1.8.11.(3)(d))</td></tr>',
'<tr><td>ASCE 7-22</td><td class="ref">Method 1: Cs = Sa(T)/(R/Ie), Eq. 12.8-2; Method 2: Cs = SDS/(R/Ie), Eq. 12.8-3</td><td class="ref">Method 2 upper: Eqs. 12.8-4, 12.8-5; lower (both): Eqs. 12.8-6, 12.8-7</td><td class="ref">Ct hn<sup>x</sup> (Table 12.8-2, metric Ct); analysis period capped at Cu Ta</td></tr>',
'<tr><td>NZS 1170.5</td><td class="ref">Cd = C(T1) Sp/kμ, C(T) = Ch(T) Z Ru N (Eqs. 3.1(1), 5.2(1)), Ch from the equivalent static values of Table 3.1</td><td class="ref">Lower: (Z/20 + 0.02)Ru, not less than 0.03Ru (Eq. 5.2(2)); Z·Ru ≤ 0.7</td><td class="ref">None in the standard; enter an analysis period</td></tr>',
'<tr><td>Eurocode 8</td><td class="ref">Fb/W = Sd(T1) λ (Eq. 4.5)</td><td class="ref">Lower bound β·ag with β = 0.2</td><td class="ref">Ct H<sup>0.75</sup> (Eq. 4.6)</td></tr>',
'</tbody></table>',

'<h3>Values to check against your copy of each code</h3>',
'<p class="verify">The following were entered from the published equations and tables and have not yet been checked line by line against the standards. Confirm them before relying on any result.</p>',
'<ul>',
'<li>IS 1893:2016: minimum Ah of Table 7 (0.7%, 1.1%, 1.6%, 2.4% by zone); R values of Table 9; the zone of each preset town (Annex E).</li>',
'<li><b>NBCC 2025, checked against NBC 2025 Volume 1, Division B:</b> V = S(Ta)MvIEW/(RdRo) with its lower and upper limits (4.1.8.11.(2)); empirical periods and caps (4.1.8.11.(3)); Mv and J (Table 4.1.8.11 with Notes (1) to (8), S(Ta)Mv interpolated linearly because S(T) is); S(T) (Table 4.1.8.4.-C); Rd and Ro of every system in the tool (Table 4.1.8.9); IE (Table 4.1.8.5.-A); Ft (4.1.8.11.(7)); drift amplification and limits (4.1.8.13); Vs30 site classes (Table 4.1.8.4.-B). Not checked by the tool: height limits and the Article 4.1.8.10 restrictions.</li>',
'<li><b>ASCE 7-22, checked against the standard:</b> Cs by Method 1 (Eq. 12.8-2, multi-period Sa(T), peak Sa below the peak period) or Method 2 (Eqs. 12.8-3 to 12.8-5); lower bounds Eqs. 12.8-6 and 12.8-7; Ct and x (Table 12.8-2); Cu (Table 12.8-1, interpolated); k for the vertical distribution (12.8.3); R, Ω0 and Cd of every system in the tool (Table 12.2-1); drift limits (Table 12.12-1, all other structures); Vs30 site class limits (Table 20.2-1); linear interpolation of the multi-period spectrum (11.4.5.1).</li>',
'<li>Systems added later (dual RC walls with moment frames, intermediate or moderately ductile RC frames, ordinary or limited-ductility steel CBFs, light wood-frame shear walls): the ASCE 7-22 and NBCC 2025 factors are checked; the IS 1893 and Eurocode 8 factors and the NZS μ values are still to be checked.</li>',
'<li>Storey forces: each code\'s vertical distribution formula with equal storey heights and weights. The drift estimate is not a code procedure; it assumes a uniform shear building with a straight-line mode shape.</li>',
'<li><b>NZS 1170.5:2004 incl. Amendment 1, checked against the standard:</b> Ch(T) for the equivalent static method (Table 3.1, values outside the brackets); Z of every preset town (Table 3.3) and Zmin (3.1.4); Ru (Table 3.5); Z·Ru ≤ 0.7 (3.1.1), also in the minimum of Eq. 5.2(2); kμ with T1 ≥ 0.4 s (5.2.1.1); Sp (4.4.2); Ft = 0.08V (6.2.1.3); drift as elastic deflection × kd (Table 6.1) × μ (7.2.1.1) × kdm (Table 7.1), limit 2.5% (7.5.1). Not checked: μ per system, which comes from the material Standards; near-fault factor N(T,D) is entered by the user; the Amendment 1 Class D site-period option of Eq. 3.1(2) is not implemented. TS 1170.5:2025, which will replace this Standard, is not implemented.</li>',
'<li>Eurocode 8: recommended values of EN 1998-1:2004 are used; national annexes may change S, TB, TC, TD, β, γI and q. The q values per system are typical DCH values including αu/α1.</li>',
'</ul>',

'<h3>Site class mapping from Vs30</h3>',
'<p>One Vs30 sets a default class in every code: NBCC XA &gt; 1500, XB &gt; 760, XC &gt; 360, XD &gt; 140 m/s (Table 4.1.8.4.-B); ASCE 7-22 Table 20.2-1 (A to E with BC, CD, DE); Eurocode 8 A &gt; 800, B ≥ 360, C ≥ 180 m/s; IS 1893 soil type I ≥ 360, II ≥ 180 m/s (IS 1893 classifies by SPT N, so this is approximate); NZS 1170.5 classes by Vs30 are approximate because the standard also uses soil depth and period. Change the class in any card to override.</p>',

'<h3>Limits</h3>',
'<p>The tool covers the equivalent static (lateral force) procedure only: no irregularity checks, no torsion, no P-delta, a period-based drift estimate only, no applicability limits beyond the notes shown. It is meant for teaching and for comparing codes, not for design.</p>'
].join('');
