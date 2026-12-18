import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { defaults, evaluateStepwell } from '../web/js/model.js';

const root = new URL('..', import.meta.url);
const data = JSON.parse(readFileSync(new URL('web/data/study.json', root)));
const base = defaults();

const rows = data.stepwells.map((w) => {
  const r = evaluateStepwell(w, { ...base, water_present: w.default_water });
  return {
    id: w.id,
    name: w.name,
    depth_m: w.depth_m,
    tground_c: w.imd_annual_tmean_c,
    water: w.default_water ? 'YES' : 'DRY',
    bottom_c: r.bottomTempC.toFixed(1),
    drop_c: r.totalCoolingDropC.toFixed(1),
    shade_c: r.shadeDropC.toFixed(1),
    earth_c: r.earthDropC.toFixed(1),
    evap_c: r.evapDropC.toFixed(1),
  };
});

mkdirSync(new URL('results/', root), { recursive: true });
const keys = Object.keys(rows[0]);
writeFileSync(new URL('results/results.csv', root), [keys.join(','), ...rows.map((r) => keys.map((k) => `"${r[k]}"`).join(','))].join('\n') + '\n');
let md = `# Reference Results — Stepwell Passive Cooling Physics · India\n\n_Evaluated at 44°C surface air, 22% RH, 2.5 m/s wind._\n\n| Stepwell | Depth | T_ground | Water | Bottom °C | Total Drop | Shade | Earth | Evap |\n|---|---:|---:|---|---:|---:|---:|---:|---:|\n`;
for (const r of rows) {
  md += `| ${r.name} | ${r.depth_m} m | ${r.tground_c}°C | ${r.water} | ${r.bottom_c}°C | −${r.drop_c}°C | −${r.shade_c}°C | −${r.earth_c}°C | −${r.evap_c}°C |\n`;
}
writeFileSync(new URL('results/RESULTS.md', root), md);
console.log(`wrote ${rows.length} rows`);
