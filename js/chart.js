// js/chart.js
(function() {
  'use strict';

  const DEFAULT_COLORS = ['#5b7bd5', '#f2a541', '#7b5ea7'];

  function fmtShortLabel(isoDate) {
    const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}-${m[2]}` : isoDate;
  }

  function niceMax(v) {
    if (v <= 0) return 10;
    const exp = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / exp;
    let nice;
    if (f <= 1) nice = 1;
    else if (f <= 2) nice = 2;
    else if (f <= 5) nice = 5;
    else nice = 10;
    return nice * exp;
  }

  function catmullRom(ctx, pts) {
    if (pts.length < 2) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const t = 0.18;
      const c1x = p1.x + (p2.x - p0.x) * t;
      const c1y = p1.y + (p2.y - p0.y) * t;
      const c2x = p2.x - (p3.x - p1.x) * t;
      const c2y = p2.y - (p3.y - p1.y) * t;
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
    }
  }

  function buildPoints(seriesData, labels, plot) {
    const points = [];
    const n = labels.length;
    for (let i = 0; i < n; i++) {
      const v = seriesData[i];
      if (v == null || v === '' || Number.isNaN(Number(v))) continue;
      const x = n === 1
        ? plot.x + plot.w / 2
        : plot.x + (i / (n - 1)) * plot.w;
      const y = plot.y + plot.h - (Number(v) / plot.max) * plot.h;
      points.push({ x, y, value: Number(v), index: i, label: labels[i] });
    }
    return points;
  }

  function drawChart(canvas, payload) {
    const labels = payload.labels || [];
    const datasets = (payload.datasets || []).map((ds, i) => ({
      ...ds,
      color: ds.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]
    }));

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(300, Math.floor(rect.width));
    const H = Math.max(260, Math.floor(rect.height || 320));

    canvas.width = W * dpr;
    canvas.height = H * dpr;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (!labels.length || !datasets.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data in the last 30 days', W / 2, H / 2);
      return;
    }

    const allVals = [];
    datasets.forEach(ds => {
      (ds.data || []).forEach(v => {
        if (v != null && !Number.isNaN(Number(v))) allVals.push(Number(v));
      });
    });
    const maxVal = allVals.length ? Math.max(...allVals) : 10;
    const max = niceMax(maxVal * 1.15);

    const pad = { top: 22, right: 18, bottom: 56, left: 42 };
    const plot = {
      x: pad.left,
      y: pad.top,
      w: W - pad.left - pad.right,
      h: H - pad.top - pad.bottom,
      max
    };

    // Gridlines
    ctx.strokeStyle = 'rgba(148,163,184,.25)';
    ctx.lineWidth = 1;
    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i++) {
      const y = plot.y + (plot.h * i) / gridSteps;
      ctx.beginPath();
      ctx.moveTo(plot.x, y);
      ctx.lineTo(plot.x + plot.w, y);
      ctx.stroke();

      const val = max - (max * i) / gridSteps;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round(val)), plot.x - 8, y);
    }

    // X labels (angled like reference)
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    labels.forEach((lbl, i) => {
      const x = labels.length === 1
        ? plot.x + plot.w / 2
        : plot.x + (i / (labels.length - 1)) * plot.w;
      ctx.save();
      ctx.translate(x, plot.y + plot.h + 12);
      ctx.rotate(-Math.PI / 4);
      ctx.fillText(fmtShortLabel(lbl), 0, 0);
      ctx.restore();
    });

    // Lines
    datasets.forEach((ds) => {
      const points = buildPoints(ds.data || [], labels, plot);
      if (!points.length) return;

      ctx.lineWidth = 2.4;
      ctx.strokeStyle = ds.color;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      catmullRom(ctx, points);
      ctx.stroke();

      // Soft dots
      points.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = ds.color;
        ctx.stroke();
      });
    });

    // Legend (top-right)
    let lx = W - pad.right;
    let ly = 10;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    datasets.forEach((ds) => {
      const label = ds.label;
      const textW = ctx.measureText(label).width;
      const itemW = textW + 26;
      lx -= itemW;

      ctx.strokeStyle = ds.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 14, ly);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'left';
      ctx.fillText(label, lx + 18, ly);
      lx -= 6;
    });

    // Tooltip layer
    let tooltipIndex = -1;

    function showTooltip(evt) {
      const rect = canvas.getBoundingClientRect();
      const mx = evt.clientX - rect.left;
      let nearest = -1;
      let nearestDist = 24;

      datasets.forEach(ds => {
        const pts = buildPoints(ds.data || [], labels, plot);
        pts.forEach(p => {
          const d = Math.abs(p.x - mx);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = p.index;
          }
        });
      });

      if (nearest === -1) {
        if (tooltipIndex !== -1) {
          tooltipIndex = -1;
          drawChart(canvas, payload);
        }
        return;
      }

      if (nearest === tooltipIndex) return;
      tooltipIndex = nearest;

      // Redraw base chart then overlay
      drawChart(canvas, payload);

      const x = labels.length === 1
        ? plot.x + plot.w / 2
        : plot.x + (nearest / (labels.length - 1)) * plot.w;

      // Vertical guide
      ctx.strokeStyle = 'rgba(99,102,241,.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, plot.y);
      ctx.lineTo(x, plot.y + plot.h);
      ctx.stroke();

      // Gather values
      const lines = [`Date: ${formatDate(labels[nearest])}`];
      datasets.forEach(ds => {
        const v = (ds.data || [])[nearest];
        if (v != null && !Number.isNaN(Number(v))) {
          lines.push(`${ds.label}: ${v}`);
        }
      });

      const padTooltip = 8;
      ctx.font = '12px sans-serif';
      const textW = Math.max(...lines.map(l => ctx.measureText(l).width));
      const boxW = textW + padTooltip * 2 + 6;
      const boxH = lines.length * 16 + padTooltip * 2;

      let bx = x + 10;
      if (bx + boxW > plot.x + plot.w) bx = x - boxW - 10;
      let by = plot.y + 10;

      ctx.fillStyle = 'rgba(15,23,42,.92)';
      ctx.strokeStyle = 'rgba(99,102,241,.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      lines.forEach((line, i) => {
        ctx.fillText(line, bx + padTooltip, by + padTooltip + i * 16);
      });
    }

    canvas.addEventListener('mousemove', showTooltip);
    canvas.addEventListener('mouseleave', () => {
      tooltipIndex = -1;
      drawChart(canvas, payload);
    });
  }

  window.BabyChart = {
    draw: drawChart
  };
})();