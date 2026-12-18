// Indian Stepwell Passive Cooling Physics (Shade, Deep-Earth Mass & Evaporative Pool)

export const DEFAULTS = {
  surface_temp_c: 44.0,
  relative_humidity_pct: 22,
  water_present: 1,         // 1 = intact water pool at bottom, 0 = dry depleted aquifer
  wind_speed_ms: 2.5,
  water_table_drop_m: 0,    // meters of additional water-table retreat
};

export const PARAMS = {
  surface_temp_c: [44.0, 30.0, 50.0, 0.5, '°C', 'Peak surface temp', 'input', 'Afternoon ambient air temperature at street rim'],
  relative_humidity_pct: [22, 8, 85, 2, '%', 'Relative humidity', 'input', 'Controls wet-bulb depression driving evaporative pool cooling'],
  water_present: [1, 0, 1, 1, 'mode', 'Water pool at bottom', 'input', '1 = groundwater pool intact, 0 = dry drained stepwell'],
  wind_speed_ms: [2.5, 0.5, 8.0, 0.5, 'm/s', 'Surface wind speed', 'physics', 'Stronger winds mix warm surface air into the deep cavity'],
  water_table_drop_m: [0, 0, 10, 0.5, 'm', 'Water-table decline', 'input', 'Receding aquifer weakens evaporative coupling at gallery level'],
};

export function defaults() {
  return { ...DEFAULTS };
}

// Stull (2011) empirical wet-bulb temperature approximation (°C)
export function wetBulbStull(T, rh) {
  return (
    T * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(T + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035
  );
}

export function evaluateStepwell(well, params = {}) {
  const p = { ...DEFAULTS, ...params };
  const tSurf = p.surface_temp_c;
  const tGround = well.imd_annual_tmean_c;
  const tWb = wetBulbStull(tSurf, p.relative_humidity_pct);
  const wbd = Math.max(0, tSurf - tWb);

  // Mixing attenuation: stronger surface wind dilutes deep stratification
  const calmFactor = Math.max(0.45, 1.0 - (p.wind_speed_ms - 1.0) * 0.065);

  // 1. Sky-view shading reduction (depth/width aspect ratio + pavilion roof cover)
  const svf = 1 / Math.sqrt(1 + Math.pow(2 * well.aspect_ratio, 2));
  const shadeFraction = Math.min(0.95, (1 - svf) * 0.65 + well.cover_frac * 0.45);
  const maxShadeDrop = 3.8; // sol-air / radiative peak reduction inside deep shaded shaft
  const shadeDropC = maxShadeDrop * shadeFraction * calmFactor;

  // 2. Deep-earth thermal mass damping toward annual mean ground temp T_ground
  const zDamp = 10.5;
  const earthWeight = (1 - Math.exp(-well.depth_m / zDamp)) * 0.62 * calmFactor;
  const afterShade = tSurf - shadeDropC;
  const earthDropC = Math.max(0, (afterShade - tGround) * earthWeight);
  const dryStepwellTempC = afterShade - earthDropC;

  // 3. Evaporative pool cooling at bottom when groundwater is present
  const waterActive = Math.round(p.water_present) === 1;
  const tableFactor = waterActive ? Math.max(0, 1 - p.water_table_drop_m / 9.0) : 0;
  const evapEff = 0.24 * tableFactor * calmFactor * (0.7 + 0.3 * (1 - svf));
  const evapDropC = Math.max(0, Math.min(dryStepwellTempC - (tWb + 1.5), wbd * evapEff));

  const bottomTempC = dryStepwellTempC - evapDropC;
  const totalCoolingDropC = tSurf - bottomTempC;

  // Loss when water disappears compared with full water pool
  const fullEvapDrop = Math.max(0, Math.min(dryStepwellTempC - (tWb + 1.5), wbd * (0.24 * calmFactor * (0.7 + 0.3 * (1 - svf)))));
  const waterLossPenaltyC = fullEvapDrop - evapDropC;

  // 6-step vertical temperature profile from surface (0 m) to bottom (depth_m)
  const profile = [];
  for (let i = 0; i <= 5; i++) {
    const frac = i / 5;
    const z = +(well.depth_m * frac).toFixed(1);
    const localSvf = 1 / Math.sqrt(1 + Math.pow((2 * z) / well.width_m, 2));
    const localShade = maxShadeDrop * Math.min(0.95, (1 - localSvf) * 0.65 + well.cover_frac * 0.45 * frac) * calmFactor;
    const localEarthW = (1 - Math.exp(-z / zDamp)) * 0.62 * calmFactor;
    const localDry = (tSurf - localShade) - Math.max(0, (tSurf - localShade - tGround) * localEarthW);
    const localEvap = evapDropC * Math.pow(frac, 1.4);
    profile.push([z, +(localDry - localEvap).toFixed(1)]);
  }

  return {
    id: well.id,
    name: well.name,
    place: well.place,
    bottomTempC,
    dryStepwellTempC,
    totalCoolingDropC,
    shadeDropC,
    earthDropC,
    evapDropC,
    wetBulbC: tWb,
    waterLossPenaltyC,
    svf,
    profile,
  };
}
