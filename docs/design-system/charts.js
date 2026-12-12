/* WattPrint chart helpers. Draw into <svg class="chart" viewBox="0 0 W H">; colours come from tokens.css.
   Shared by the design-system sheet and the v2 screens. Spec: DESIGN.md → Charts. */

const vn = (v) => String(v).replace('.', ',');

// inverted value pill centred on x, bottom edge at y
function callout(x, y, text, w) {
  const tw = text.length * 7.3 + 18, cx = Math.min(Math.max(x, tw / 2), w - tw / 2);
  return `<g class="co"><rect x="${cx - tw / 2}" y="${y - 22}" width="${tw}" height="22" rx="11"/><text x="${cx}" y="${y - 7}" text-anchor="middle">${text}</text></g>`;
}

/* Pill bars. The selected bar is the only solid one and carries a callout.
   target: dashed line (bars over it turn orange). grid: values drawn as dotted lines with labels on the right. */
function barChart(svg, { values, labels, max, sel = values.length - 1, target, grid = [], unit = '', fmt = vn }) {
  const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height;
  const top = 34, base = H - 22, right = grid.length ? 30 : 0, plot = W - right, step = plot / values.length;
  const bw = Math.min(step * 0.46, 20), y = (v) => base - (v / max) * (base - top);
  let out = grid.map((g) => `<line class="gl" x1="0" y1="${y(g)}" x2="${plot}" y2="${y(g)}"/><text class="ax" x="${W}" y="${y(g) + 4}" text-anchor="end">${fmt(g)}</text>`).join('');
  out += `<line class="gl" x1="0" y1="${base}" x2="${plot}" y2="${base}"/>`;
  values.forEach((v, i) => {
    const cx = i * step + step / 2, h = Math.max(base - y(v), bw);
    const fill = i === sel ? 'rgb(var(--primary))' : target && v > target ? 'rgb(var(--warning) / 0.45)' : 'rgb(var(--foreground) / 0.1)';
    out += `<rect x="${cx - bw / 2}" y="${base - h}" width="${bw}" height="${h}" rx="${bw / 2}" fill="${fill}"/>`;
    out += `<text class="ax${i === sel ? ' on' : ''}" x="${cx}" y="${H - 4}" text-anchor="middle">${labels[i]}</text>`;
  });
  if (target != null) {
    out += `<line x1="0" y1="${y(target)}" x2="${plot}" y2="${y(target)}" stroke="rgb(var(--foreground) / 0.45)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    out += `<text class="ax" x="0" y="${y(target) - 6}">${fmt(target)}</text>`; // left end: the callout sits over the last bar
  }
  const sx = sel * step + step / 2, sh = Math.max(base - y(values[sel]), bw);
  out += callout(sx, base - sh - 8, fmt(values[sel]) + unit, W);
  svg.innerHTML = out;
}
