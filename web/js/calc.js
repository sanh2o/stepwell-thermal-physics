import { chrome, loadData, fmt, COL, clear, hBars, profileSvg, defaults, evaluateStepwell } from './common.js';
import { PARAMS } from './model.js';
chrome('calc');
const data = await loadData();
const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const state = { wId: data.byId[q.get('w')] ? q.get('w') : 'rani_ki_vav', p: defaults() };
state.p.water_present = data.byId[state.wId].default_water;

$('well').innerHTML = data.stepwells.map((x) => `<option value="${x.id}">${x.name} (${x.depth_m} m)</option>`).join('');
const host = $('params');
for (const [k, [, lo, hi, step, unit, label, kind, note]] of Object.entries(PARAMS)) {
  const d = document.createElement('div'); d.className = 'ctl';
  d.innerHTML = `<label for="p-${k}">${label} <span class="v" id="pv-${k}"></span></label><input type="range" id="p-${k}" min="${lo}" max="${hi}" step="${step}"><div class="src"><span class="kind ${kind}">${kind}</span> ${note}</div>`;
  host.appendChild(d);
  $('p-' + k).oninput = () => { state.p[k] = +$('p-' + k).value; render(); };
}
$('well').onchange = () => { state.wId = $('well').value; state.p.water_present = data.byId[state.wId].default_water; render(); };
$('reset').onclick = () => { state.p = defaults(); state.p.water_present = data.byId[state.wId].default_water; render(); };

function render() {
  $('well').value = state.wId;
  for (const [k, [, , , , unit]] of Object.entries(PARAMS)) {
    $('p-' + k).value = state.p[k];
    $('pv-' + k).textContent = unit === 'mode' ? (Math.round(state.p[k]) === 1 ? 'Intact pool' : 'Dry shaft') : `${fmt.n(state.p[k], state.p[k] % 1 ? 1 : 0)} ${unit}`;
  }
  history.replaceState(null, '', `?w=${state.wId}&t=${state.p.surface_temp_c}&rh=${state.p.relative_humidity_pct}`);

  const well = data.byId[state.wId], r = evaluateStepwell(well, state.p);
  $('title').textContent = `${well.name} · ${well.place}`;
  $('lede').textContent = well.note;
  const kpis = [
    [`${fmt.n(r.bottomTempC, 1)}°C`, 'bottom gallery air temp', 'good'],
    [`−${fmt.n(r.totalCoolingDropC, 1)}°C`, `total drop vs ${state.p.surface_temp_c}°C rim`, ''],
    [`−${fmt.n(r.shadeDropC, 1)}°C`, 'sky-view shading reduction', ''],
    [`−${fmt.n(r.earthDropC, 1)}°C`, `deep-earth damping (T_g ${well.imd_annual_tmean_c}°C)`, ''],
    [`−${fmt.n(r.evapDropC, 1)}°C`, `evaporative pool (T_wb ${fmt.n(r.wetBulbC, 1)}°C)`, ''],
    [`+${fmt.n(r.waterLossPenaltyC, 1)}°C`, 'warming penalty if drained dry', r.waterLossPenaltyC > 0 ? 'bad' : ''],
  ];
  $('kpis').innerHTML = kpis.map(([b, s, c]) => `<div class="kpi ${c}"><b>${b}</b><span>${s}</span></div>`).join('');

  profileSvg(clear($('prof-svg')), well, r);
  hBars(clear($('mech-chart')), [
    ['Sky-View Shading', r.shadeDropC, COL.ochre, `Aspect ratio ${well.aspect_ratio}, cover ${Math.round(well.cover_frac * 100)}%`],
    ['Deep-Earth Wall Mass', r.earthDropC, COL.indigo, `Exponential damping to ${well.imd_annual_tmean_c}°C`],
    ['Evaporative Pool', r.evapDropC, COL.teal, 'Stull wet-bulb cooling at water table'],
  ], { W: 540, left: 160, unit: (v) => `−${fmt.n(v, 1)}°C` });
}
render();
