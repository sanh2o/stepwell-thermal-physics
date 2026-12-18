import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaults, wetBulbStull, evaluateStepwell } from '../web/js/model.js';

const data = JSON.parse(readFileSync(new URL('../web/data/study.json', import.meta.url)));

test('1. Dataset loads all 5 heritage stepwells with real IMD 10-yr climate metrics', () => {
  assert.equal(data.stepwells.length, 5);
  for (const w of data.stepwells) {
    assert.ok(w.imd_annual_tmean_c > 20 && w.imd_annual_tmean_c < 32, w.id);
    assert.ok(w.imd_summer_p95_tmax_c > 36, w.id);
  }
});

test('2. Stull wet-bulb temperature stays strictly below dry-bulb when RH < 100%', () => {
  const twb = wetBulbStull(44, 22);
  assert.ok(twb > 20 && twb < 30, `got ${twb}`);
});

test('3. Bottom air temperature is strictly cooler than 44°C surface for every stepwell', () => {
  for (const w of data.stepwells) {
    const r = evaluateStepwell(w, defaults());
    assert.ok(r.bottomTempC < 44 && r.totalCoolingDropC > 2.5, `${w.id}: drop=${r.totalCoolingDropC}`);
  }
});

test('4. Turning water_present from 1 to 0 removes evaporative cooling cleanly', () => {
  const rkv = data.stepwells.find((w) => w.id === 'rani_ki_vav');
  const wet = evaluateStepwell(rkv, { ...defaults(), water_present: 1 });
  const dry = evaluateStepwell(rkv, { ...defaults(), water_present: 0 });
  assert.ok(dry.evapDropC === 0);
  assert.ok(wet.evapDropC > 2.0);
  assert.ok(dry.bottomTempC > wet.bottomTempC);
});

test('5. Higher relative humidity suppresses evaporative cooling via smaller wet-bulb depression', () => {
  const cb = data.stepwells.find((w) => w.id === 'chand_baori');
  const arid = evaluateStepwell(cb, { ...defaults(), relative_humidity_pct: 15 });
  const humid = evaluateStepwell(cb, { ...defaults(), relative_humidity_pct: 75 });
  assert.ok(arid.evapDropC > humid.evapDropC);
});

test('6. Deep covered stepwells (Rani ki Vav, Adalaj) cool more than shallow open Hampi tank', () => {
  const rkv = evaluateStepwell(data.stepwells.find((w) => w.id === 'rani_ki_vav'), defaults());
  const adl = evaluateStepwell(data.stepwells.find((w) => w.id === 'adalaj_vav'), defaults());
  const hmp = evaluateStepwell(data.stepwells.find((w) => w.id === 'hampi_pushkarani'), defaults());
  assert.ok(rkv.totalCoolingDropC > hmp.totalCoolingDropC);
  assert.ok(adl.totalCoolingDropC > hmp.totalCoolingDropC);
});

test('7. Adalaj covered pavilions produce higher shadeDropC than open Chand Baori', () => {
  const adl = evaluateStepwell(data.stepwells.find((w) => w.id === 'adalaj_vav'), defaults());
  const cb = evaluateStepwell(data.stepwells.find((w) => w.id === 'chand_baori'), defaults());
  assert.ok(adl.shadeDropC > cb.shadeDropC);
});

test('8. Higher surface wind speed dilutes cooling drop monotonically', () => {
  const rkv = data.stepwells.find((w) => w.id === 'rani_ki_vav');
  const calm = evaluateStepwell(rkv, { ...defaults(), wind_speed_ms: 0.5 });
  const windy = evaluateStepwell(rkv, { ...defaults(), wind_speed_ms: 6.5 });
  assert.ok(calm.totalCoolingDropC > windy.totalCoolingDropC);
});

test('9. Vertical temperature profile decreases monotonically from rim to bottom', () => {
  const rkv = data.stepwells.find((w) => w.id === 'rani_ki_vav');
  const r = evaluateStepwell(rkv, defaults());
  assert.equal(r.profile.length, 6);
  for (let i = 0; i < r.profile.length - 1; i++) {
    assert.ok(r.profile[i][1] >= r.profile[i + 1][1]);
  }
});

test('10. Receding water table monotonically increases bottom temperature', () => {
  const rkv = data.stepwells.find((w) => w.id === 'rani_ki_vav');
  const d0 = evaluateStepwell(rkv, { ...defaults(), water_table_drop_m: 0 });
  const d5 = evaluateStepwell(rkv, { ...defaults(), water_table_drop_m: 5 });
  const d9 = evaluateStepwell(rkv, { ...defaults(), water_table_drop_m: 9 });
  assert.ok(d0.bottomTempC < d5.bottomTempC && d5.bottomTempC <= d9.bottomTempC);
});

test('11. Bottom temperature never drops below wet-bulb temperature', () => {
  for (const w of data.stepwells) {
    const r = evaluateStepwell(w, { ...defaults(), surface_temp_c: 48, relative_humidity_pct: 12, wind_speed_ms: 0.5 });
    assert.ok(r.bottomTempC >= r.wetBulbC);
  }
});

test('12. Agrasen ki Baoli (dry default) shows positive water-loss penalty vs wet restoration', () => {
  const ag = data.stepwells.find((w) => w.id === 'agrasen_baoli');
  const r = evaluateStepwell(ag, { ...defaults(), water_present: ag.default_water });
  assert.ok(r.waterLossPenaltyC > 1.5);
});
