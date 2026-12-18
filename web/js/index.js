import { chrome, loadData, fmt, COL, hBars, profileSvg, defaults, evaluateStepwell } from './common.js';
chrome('index');
const data = await loadData();
const base = defaults();
const rows = data.stepwells.map((w) => ({ w, r: evaluateStepwell(w, { ...base, water_present: w.default_water }) }));

hBars(document.getElementById('drop-chart'), rows.map(({ w, r }) => [
  w.name, r.totalCoolingDropC, w.default_water ? COL.teal : COL.ochre,
  `<b>${w.name}</b> (${w.depth_m} m deep)<br>44°C → ${fmt.n(r.bottomTempC, 1)}°C (−${fmt.n(r.totalCoolingDropC, 1)}°C)<br>Shade: −${fmt.n(r.shadeDropC, 1)} · Earth: −${fmt.n(r.earthDropC, 1)} · Evap: −${fmt.n(r.evapDropC, 1)}`,
]), { W: 540, left: 175, unit: (v) => `−${fmt.n(v, 1)}°C` });

profileSvg(document.getElementById('prof-chart'), data.stepwells[0], rows[0].r);

document.getElementById('well-rows').innerHTML = rows.map(({ w, r }) => `<tr>
  <td><a href="calculator.html?w=${w.id}"><strong>${w.name}</strong></a><div class="small">${w.place} · ${w.storeys} storeys</div></td>
  <td class="n">${w.depth_m} m</td>
  <td class="n">${w.imd_annual_tmean_c}°C</td>
  <td class="n">${w.default_water ? '<span class="chip good">water</span>' : '<span class="chip bad">dry</span>'}</td>
  <td class="n"><strong>${fmt.n(r.bottomTempC, 1)}°C</strong></td>
  <td class="n">−${fmt.n(r.totalCoolingDropC, 1)}°C</td>
  <td class="n">−${fmt.n(r.shadeDropC, 1)} / −${fmt.n(r.earthDropC, 1)} / −${fmt.n(r.evapDropC, 1)}</td>
</tr>`).join('');

document.getElementById('findings').innerHTML = [
  ['1. Three stacked physics mechanisms drop 44°C by 8–15°C', 'No single trick produces stepwell comfort: sky-view shading removes radiative sol-air spikes, 18–27 m earth walls pull air toward annual mean ground temp (~25–26°C), and dry-air evaporation adds another 3–4°C.'],
  ['2. When groundwater disappears, stepwells lose ~3°C instantly', 'Agrasen ki Baoli’s dry shaft proves why aquifer restoration matters—losing the bottom pool erases wet-bulb evaporative coupling precisely during Delhi’s driest May heatwaves.'],
  ['3. Covered pavilions rival sheer depth', 'Adalaj’s 18 m narrow covered shaft (65% roof shade) delivers stronger radiative cooling per vertical metre than wider open stone pyramids.'],
].map(([t, b]) => `<div class="card"><h3>${t}</h3><p class="small" style="color:var(--ink2)">${b}</p></div>`).join('');
