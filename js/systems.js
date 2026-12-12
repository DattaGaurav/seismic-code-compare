/* © 2026 Gaurav Datta, PhD. All rights reserved. This tool is provided for educational use; the source code may not be copied, modified or redistributed without written permission. */
/* Generic structural systems and how each code classifies them.
   Every value here is a default shown in the code card, where the user can override it.
   Values marked verify:true should be checked against the code before relying on them. */
SCC.systems = [
  {
    id: 'rc-mrf', name: 'Reinforced concrete moment frame (special / ductile)',
    is:   { label: 'RC SMRF (Table 9)', R: 5.0, period: 'rc-mrf' },
    nbcc: { label: 'Concrete ductile MRF', Rd: 4.0, Ro: 1.7, period: 'conc-mrf' },
    asce: { label: 'Special RC moment frame', R: 8, Cd: 5.5, Om: 3, Ct: 0.0466, x: 0.9 },
    ec8:  { label: 'RC frame, multi-storey multi-bay, DCH (q = 4.5 x 1.3)', q: 5.85, Ct: 0.075 },
    nzs:  { label: 'Ductile RC moment frame (NZS 3101 Table 2.5 maximum)', mu: 6.0, Ct: 0.075 }
  },
  {
    id: 'steel-mrf', name: 'Steel moment frame (special / ductile)',
    is:   { label: 'Steel SMRF (Table 9)', R: 5.0, period: 'steel-mrf' },
    nbcc: { label: 'Steel ductile MRF', Rd: 5.0, Ro: 1.5, period: 'steel-mrf' },
    asce: { label: 'Special steel moment frame', R: 8, Cd: 5.5, Om: 3, Ct: 0.0724, x: 0.8 },
    ec8:  { label: 'Steel MRF, DCH (q = 5 x 1.3)', q: 6.5, Ct: 0.085 },
    nzs:  { label: 'Category 1 steel MRF (NZS 3404 Appendix B, 1.1)', mu: 6.0, Ct: 0.085 }
  },
  {
    id: 'steel-cbf', name: 'Steel concentrically braced frame (special / moderately ductile)',
    is:   { label: 'Steel special CBF (Table 9)', R: 4.5, period: 'other' },
    nbcc: { label: 'Steel moderately ductile CBF', Rd: 3.0, Ro: 1.3, period: 'braced' },
    asce: { label: 'Special steel CBF', R: 6, Cd: 5, Om: 2, Ct: 0.0488, x: 0.75 },
    ec8:  { label: 'Steel CBF, diagonal bracing, DCH', q: 4.0, Ct: 0.05 },
    nzs:  { label: 'Category 1 steel CBF, tension and compression braces (NZS 3404 Appendix B, 3.1(a)); Cs from Table 12.12.3(1)', mu: 6.0, Ct: 0.05 }
  },
  {
    id: 'steel-ebf', name: 'Steel eccentrically braced frame',
    is:   { label: 'Steel EBF (Table 9)', R: 5.0, period: 'other' },
    nbcc: { label: 'Steel ductile EBF', Rd: 4.0, Ro: 1.5, period: 'braced' },
    asce: { label: 'Steel EBF', R: 8, Cd: 4, Om: 2, Ct: 0.0731, x: 0.75 },
    ec8:  { label: 'Steel EBF, DCH (q = 5 x 1.2)', q: 6.0, Ct: 0.075 },
    nzs:  { label: 'Category 1 steel EBF (NZS 3404 Appendix B, 2.1)', mu: 6.0, Ct: 0.075 }
  },
  {
    id: 'steel-brbf', name: 'Steel buckling-restrained braced frame',
    is:   null,
    nbcc: { label: 'Steel buckling-restrained braced frame', Rd: 4.0, Ro: 1.2, period: 'braced' },
    asce: { label: 'Buckling-restrained braced frame', R: 8, Cd: 5, Om: 2.5, Ct: 0.0731, x: 0.75 },
    ec8:  null,
    nzs:  { label: 'BRBF: not covered by NZS 3404:1997; designer-selected μ, not checked', mu: 4.0, Ct: 0.075 }
  },
  {
    id: 'rc-wall', name: 'Reinforced concrete shear walls (special / ductile)',
    is:   { label: 'Ductile RC structural walls (Table 9)', R: 4.0, period: 'other' },
    nbcc: { label: 'Concrete ductile shear walls', Rd: 3.5, Ro: 1.6, period: 'wall' },
    asce: { label: 'Special RC shear walls, building frame', R: 6, Cd: 5, Om: 2.5, Ct: 0.0488, x: 0.75 },
    ec8:  { label: 'RC uncoupled walls, DCH (q = 4.0 x 1.1, kw = 1)', q: 4.4, Ct: 0.05 },
    nzs:  { label: 'Ductile RC walls, two or more cantilever walls (NZS 3101 Table 2.5 maximum)', mu: 5.0, Ct: 0.05 }
  },
  {
    id: 'dual', name: 'Dual system: RC shear walls with special / ductile moment frames',
    is:   { label: 'Dual: ductile RC walls with SMRF (Table 9)', R: 5.0, period: 'other' },
    nbcc: { label: 'Concrete ductile shear walls; Mv row: wall-frame systems', Rd: 3.5, Ro: 1.6, period: 'wall', mv: 'wall' },
    asce: { label: 'Dual: special RC shear walls with special moment frames (D3)', R: 7, Cd: 5.5, Om: 2.5, Ct: 0.0488, x: 0.75 },
    ec8:  { label: 'RC dual, wall-equivalent, DCH (q = 4.5 x 1.2, kw = 1)', q: 5.4, Ct: 0.05 },
    nzs:  { label: 'Ductile dual system (NZS 3101 Table 2.5 has no dual row; cantilever walls value used)', mu: 5.0, Ct: 0.05 }
  },
  {
    id: 'rc-imrf', name: 'Reinforced concrete moment frame (intermediate / moderately ductile)',
    is:   { label: 'RC OMRF (Table 9)', R: 3.0, period: 'rc-mrf' },
    nbcc: { label: 'Concrete moderately ductile MRF', Rd: 2.5, Ro: 1.4, period: 'conc-mrf' },
    asce: { label: 'Intermediate RC moment frame (C6)', R: 5, Cd: 4.5, Om: 3, Ct: 0.0466, x: 0.9 },
    ec8:  { label: 'RC frame, multi-storey multi-bay, DCM (q = 3.0 x 1.3)', q: 3.9, Ct: 0.075 },
    nzs:  { label: 'Limited ductile RC moment frame (NZS 3101 Table 2.5 maximum)', mu: 3.0, Ct: 0.075 }
  },
  {
    id: 'steel-ocbf', name: 'Steel concentrically braced frame (ordinary / limited ductility)',
    is:   { label: 'Steel ordinary CBF (Table 9)', R: 4.0, period: 'other' },
    nbcc: { label: 'Steel limited-ductility CBF', Rd: 2.0, Ro: 1.3, period: 'braced' },
    asce: { label: 'Ordinary steel CBF (B3)', R: 3.25, Cd: 3.25, Om: 2, Ct: 0.0488, x: 0.75 },
    ec8:  { label: 'Steel CBF, diagonal bracing, DCM', q: 4.0, Ct: 0.05 },
    nzs:  { label: 'Category 2 steel CBF, tension and compression braces (NZS 3404 Appendix B, 3.1(b)); Cs from Table 12.12.3(2)', mu: 3.0, Ct: 0.05 }
  },
  {
    id: 'timber-sw', name: 'Light wood-frame shear walls',
    is:   null,
    nbcc: { label: 'Wood nailed shear walls with wood-based panels', Rd: 3.0, Ro: 1.7, period: 'wall' },
    asce: { label: 'Light-frame wood walls with wood structural panels, bearing wall (A16)', R: 6.5, Cd: 4, Om: 3, Ct: 0.0488, x: 0.75 },
    ec8:  { label: 'Timber nailed wall panels with nailed diaphragms, DCH (Table 8.1)', q: 5.0, Ct: 0.05 },
    nzs:  { label: 'Light timber framing: μ not checked (NZS 3604 is prescriptive and gives no μ; NZS AS 1720.1:2022 ZZ9 or NZS 3603 needed)', mu: 3.0, Ct: 0.05 }
  }
];

SCC.systemById = function (id) {
  for (var i = 0; i < SCC.systems.length; i++) if (SCC.systems[i].id === id) return SCC.systems[i];
  return SCC.systems[0];
};

/* Importance mapping: generic class -> each code's factor. */
SCC.importance = {
  low:       { is: 1.0, nbcc: 0.8, asceRC: 'I',   asceIe: 1.0,  ec8: 0.8, nzsIL: 1, nzsRu: 0.5 },
  normal:    { is: 1.0, nbcc: 1.0, asceRC: 'II',  asceIe: 1.0,  ec8: 1.0, nzsIL: 2, nzsRu: 1.0 },
  high:      { is: 1.5, nbcc: 1.3, asceRC: 'III', asceIe: 1.25, ec8: 1.2, nzsIL: 3, nzsRu: 1.3 },
  essential: { is: 1.5, nbcc: 1.5, asceRC: 'IV',  asceIe: 1.5,  ec8: 1.4, nzsIL: 4, nzsRu: 1.8 }
};

/* Site class from Vs30 (m/s), per code. Where a code classifies by other data (SPT N, depth), this is an approximation. */
SCC.siteFromVs = {
  nbcc: function (v) { return v > 1500 ? 'A' : v > 760 ? 'B' : v > 360 ? 'C' : v > 140 ? 'D' : 'E'; }, // Table 4.1.8.4.-B (2025)
  asce: function (v) { return v > 1524 ? 'A' : v > 914 ? 'B' : v > 640 ? 'BC' : v > 442 ? 'C' : v > 305 ? 'CD' : v > 213 ? 'D' : v > 152 ? 'DE' : 'E'; },
  ec8:  function (v) { return v > 800 ? 'A' : v >= 360 ? 'B' : v >= 180 ? 'C' : 'D'; },
  is:   function (v) { return v >= 360 ? 'I' : v >= 180 ? 'II' : 'III'; },
  nzs:  function (v) { return v >= 1500 ? 'A' : v >= 360 ? 'B' : v >= 200 ? 'C' : v >= 150 ? 'D' : 'E'; }
};
