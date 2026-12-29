// Graphiques SVG. Une seule échelle verticale, info-bulle au toucher.
const W = 340, H = 190, L = 38, R = 44, T = 14, B = 26;
const num = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const short = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

function ticks(lo, hi) {
  const raw = Math.max(hi - lo, 1) / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.floor(lo / step) * step; ; v += step) { out.push(Math.round(v * 100) / 100); if (v >= hi) break; }
  if (out.length < 2) out.push(out[0] + step);
  return out;
}

// points : [{ date, line, dot? }]. `dot` = valeur brute affichée en gris derrière la courbe.
export function lineChart(points, label, unit, target = null) {
  const values = points.flatMap((p) => (p.dot === undefined ? [p.line] : [p.line, p.dot])).concat(target ?? []);
  const ys = ticks(Math.min(...values), Math.max(...values));
  const t0 = +new Date(points[0].date), t1 = +new Date(points.at(-1).date);
  const x = (d) => (t1 === t0 ? (L + W - R) / 2 : L + ((+new Date(d) - t0) / (t1 - t0)) * (W - L - R));
  const y = (v) => H - B - ((v - ys[0]) / (ys.at(-1) - ys[0])) * (H - T - B);
  const last = points.at(-1);
  const xy = points.map((p) => `${x(p.date).toFixed(1)},${y(p.line).toFixed(1)}`);
  const data = points.map((p) => ({ x: x(p.date), y: y(p.line), date: short(p.date), line: `${num(p.line)} ${unit}`, dot: p.dot === undefined ? '' : `pesée ${num(p.dot)} ${unit}` }));
  return `<div class="chart" data-points="${JSON.stringify(data).replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} : de ${num(points[0].line)} à ${num(last.line)} ${unit}">
      ${ys.map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`).join('')}
      <text x="${t1 === t0 ? x(t0) : L}" y="${H - 6}" text-anchor="${t1 === t0 ? 'middle' : 'start'}">${short(t0)}</text>
      ${t1 === t0 ? '' : `<text x="${W - R}" y="${H - 6}" text-anchor="end">${short(t1)}</text>`}
      ${target === null ? '' : `<line class="target" x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}"/><text x="${L + 4}" y="${y(target) + (y(target) < T + 12 ? 14 : -5)}">Cible ${num(target)}</text>`}
      ${points.map((p) => (p.dot === undefined ? '' : `<circle class="raw" cx="${x(p.date)}" cy="${y(p.dot)}" r="3"/>`)).join('')}
      <polyline class="line" points="${xy.join(' ')}"/>
      <circle class="end" cx="${x(last.date)}" cy="${y(last.line)}" r="5"/>
      <text class="value" x="${x(last.date) + 9}" y="${y(last.line) + 4}">${num(last.line)}</text>
      <g class="cursor" visibility="hidden"><line y1="${T}" y2="${H - B}"/><circle r="5"/></g>
    </svg><div class="tip" hidden><strong></strong><span></span></div></div>`;
}

export function barChart(bars, label) {
  const max = Math.max(...bars.map((b) => b.n), 1);
  const h = 120, base = h - 22, band = (W - 8) / bars.length, w = 22;
  return `<svg class="bars" viewBox="0 0 ${W} ${h}" role="img" aria-label="${label} : ${bars.map((b) => `${short(b.week)}, ${b.n}`).join(' ; ')}">
    <line class="grid" x1="0" x2="${W}" y1="${base}" y2="${base}"/>
    ${bars.map((b, i) => {
      const cx = 4 + band * (i + 0.5), top = base - (b.n / max) * (base - 20);
      const bar = b.n ? `<path d="M${cx - w / 2} ${base}V${top + 4}q0-4 4-4h${w - 8}q4 0 4 4V${base}z"/>` : '';
      return `${bar}<text class="value" x="${cx}" y="${top - 6}" text-anchor="middle">${b.n}</text>
        ${(bars.length - 1 - i) % 2 ? '' : `<text x="${cx}" y="${h - 5}" text-anchor="middle">${short(b.week)}</text>`}`;
    }).join('')}</svg>`;
}

export function bindCharts(root) {
  for (const el of root.querySelectorAll('.chart')) {
    const pts = JSON.parse(el.dataset.points);
    const svg = el.querySelector('svg'), cur = el.querySelector('.cursor'), tip = el.querySelector('.tip');
    const show = (ev) => {
      const box = svg.getBoundingClientRect();
      const px = ((ev.clientX - box.left) / box.width) * W;
      const p = pts.reduce((a, b) => (Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a));
      cur.setAttribute('visibility', 'visible');
      const line = cur.querySelector('line'), dot = cur.querySelector('circle');
      line.setAttribute('x1', p.x); line.setAttribute('x2', p.x);
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      tip.hidden = false;
      tip.querySelector('strong').textContent = p.line;
      tip.querySelector('span').textContent = [p.date, p.dot].filter(Boolean).join(', ');
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.max(half, Math.min(box.width - half, (p.x / W) * box.width))}px`;
    };
    const hide = () => { cur.setAttribute('visibility', 'hidden'); tip.hidden = true; };
    svg.addEventListener('pointerdown', show);
    svg.addEventListener('pointermove', show);
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('pointercancel', hide);
  }
}
