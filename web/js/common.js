import { renderChrome, fmt, COL, svg, text, scale, hBars, clear, hover } from './kit.js';
import { defaults, evaluateStepwell } from './model.js';

export const REPO = 'https://github.com/sanh2o/stepwell-thermal-physics';
export async function loadData() {
  const d = await (await fetch('data/study.json')).json();
  d.byId = Object.fromEntries(d.stepwells.map((w) => [w.id, w]));
  return d;
}
export function chrome(active) {
  renderChrome({
    brandMain: 'Stepwell Cooling', brandSub: '· Passive Physics', repo: REPO,
    tabs: [['index', 'index.html', 'Stepwells'], ['calc', 'calculator.html', 'Calculator'], ['methods', 'methods.html', 'Methods &amp; sources']],
    active,
    footerHtml: `Independent historical engineering study under <a href="https://sanh2o.github.io/">sanh2o / RetroEngineering</a>. IMD 2015–2024 climate grids. Model in <a href="${REPO}/blob/main/web/js/model.js">model.js</a>.`,
  });
}
export function profileSvg(host, well, res, { W = 540, H = 220 } = {}) {
  const L = 52, R = 22, T = 20, B = 30;
  const temps = res.profile.map((x) => x[1]);
  const xMin = Math.min(22, ...temps) - 2, xMax = Math.max(46, ...temps) + 1;
  const xS = scale(xMin, xMax, L, W - R), yS = scale(0, well.depth_m, T + 10, H - B);
  const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
  svg('polyline', { points: res.profile.map(([z, t]) => `${xS(t)},${yS(z)}`).join(' '), fill: 'none', stroke: COL.teal, 'stroke-width': 2.8 }, el);
  res.profile.forEach(([z, t]) => {
    const c = svg('circle', { cx: xS(t), cy: yS(z), r: 4, fill: COL.ochre }, el);
    hover(c, `<b>Depth ${z} m</b><br>Air temperature: ${fmt.n(t, 1)}°C`);
    text(el, xS(t) + 8, yS(z) + 4, `${t}°C`, { class: 'lbl' });
    text(el, L - 6, yS(z) + 4, `−${z}m`, { 'text-anchor': 'end', class: 'lbl' });
  });
  text(el, L, T, `Vertical cooling profile: ${well.name} (0 m rim → ${well.depth_m} m bottom)`, { class: 'lbl' });
  host.appendChild(el);
}
export { fmt, COL, svg, text, scale, hBars, clear, hover, defaults, evaluateStepwell };
