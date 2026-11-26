/* Dompet Rumah — canvas charts. Plain 2D canvas, no libraries, no network. */

function drawTrendChart(canvas, months) {
  // months: [{label, income, expense}] oldest first, up to 6 entries.
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const padL = 52, padR = 14, padT = 34, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  ctx.clearRect(0, 0, W, H);
  ctx.font = '12px -apple-system, "Segoe UI", Roboto, sans-serif';

  const maxV = Math.max(1, ...months.flatMap(m => [m.income, m.expense]));
  const niceMax = Math.ceil(maxV / 2000) * 2000;
  const n = months.length;
  const groupW = plotW / n;
  const barW = Math.min(26, (groupW - 18) / 2);

  // Gridlines + y labels.
  ctx.strokeStyle = '#e8e0cd'; ctx.fillStyle = '#6b7268'; ctx.lineWidth = 1;
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let g = 0; g <= 4; g++) {
    const v = niceMax * g / 4;
    const y = padT + plotH - (v / niceMax) * plotH;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    ctx.fillText('$' + (v >= 1000 ? (v / 1000) + 'k' : v), padL - 8, y);
  }

  // Bars: income teal, expense coral.
  months.forEach((m, i) => {
    const cx = padL + groupW * i + groupW / 2;
    const yI = padT + plotH - (m.income / niceMax) * plotH;
    const yE = padT + plotH - (m.expense / niceMax) * plotH;
    ctx.fillStyle = '#2e7d6b';
    ctx.fillRect(cx - barW - 2, yI, barW, padT + plotH - yI);
    ctx.fillStyle = '#c65b4e';
    ctx.fillRect(cx + 2, yE, barW, padT + plotH - yE);
    ctx.fillStyle = '#22302a'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(m.label, cx, H - padB + 10);
  });

  // Legend, drawn above the plot area so it never collides with the top gridline.
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2e7d6b'; ctx.fillRect(padL, 8, 12, 12);
  ctx.fillStyle = '#22302a'; ctx.fillText('Income', padL + 18, 14);
  ctx.fillStyle = '#c65b4e'; ctx.fillRect(padL + 76, 8, 12, 12);
  ctx.fillStyle = '#22302a'; ctx.fillText('Spending', padL + 94, 14);
}
