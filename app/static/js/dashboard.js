const palette = ["#38bdf8", "#a855f7", "#22c55e", "#f97316", "#eab308", "#ef4444"];

const createSVG = (container, width = 320, height = 200) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.classList.add("chart-svg");
  container.innerHTML = "";
  container.appendChild(svg);
  return { svg, width, height };
};

const scaleLinear = (domainMin, domainMax, rangeMin, rangeMax) => {
  const span = domainMax - domainMin || 1;
  return (value) => rangeMin + ((value - domainMin) / span) * (rangeMax - rangeMin);
};

const renderBarChart = (container, labels, values) => {
  const { svg, width, height } = createSVG(container);
  const maxVal = Math.max(...values, 1);
  const xStep = width / values.length;
  const yScale = scaleLinear(0, maxVal, height - 24, 20);

  values.forEach((val, idx) => {
    const barHeight = height - 24 - yScale(val);
    const rect = document.createElementNS(svg.namespaceURI, "rect");
    rect.setAttribute("x", idx * xStep + 12);
    rect.setAttribute("y", yScale(val));
    rect.setAttribute("width", xStep - 24);
    rect.setAttribute("height", barHeight);
    rect.setAttribute("fill", palette[idx % palette.length]);
    rect.setAttribute("rx", 6);
    svg.appendChild(rect);
  });
};

const renderLineChart = (container, labels, values, color = "#38bdf8") => {
  const { svg, width, height } = createSVG(container);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const xScale = scaleLinear(0, values.length - 1, 16, width - 16);
  const yScale = scaleLinear(minVal, maxVal, height - 24, 16);

  const path = document.createElementNS(svg.namespaceURI, "path");
  const d = values
    .map((val, idx) => `${idx === 0 ? "M" : "L"} ${xScale(idx)} ${yScale(val)}`)
    .join(" ");
  path.setAttribute("d", d);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", color);
  path.setAttribute("stroke-width", "3");
  svg.appendChild(path);
};

const renderScatter = (container, points, xKey, yKey) => {
  const { svg, width, height } = createSVG(container);
  const xs = points.map((p) => p[xKey]);
  const ys = points.map((p) => p[yKey]);
  const xScale = scaleLinear(Math.min(...xs), Math.max(...xs), 16, width - 16);
  const yScale = scaleLinear(Math.min(...ys), Math.max(...ys), height - 24, 16);

  points.forEach((p, idx) => {
    const circle = document.createElementNS(svg.namespaceURI, "circle");
    circle.setAttribute("cx", xScale(p[xKey]));
    circle.setAttribute("cy", yScale(p[yKey]));
    circle.setAttribute("r", 4);
    circle.setAttribute("fill", palette[idx % palette.length]);
    circle.setAttribute("opacity", "0.85");
    svg.appendChild(circle);
  });
};

const renderHistogram = (container, bins, counts) => {
  const { svg, width, height } = createSVG(container);
  const maxVal = Math.max(...counts, 1);
  const xStep = width / counts.length;
  const yScale = scaleLinear(0, maxVal, height - 24, 20);

  counts.forEach((count, idx) => {
    const rect = document.createElementNS(svg.namespaceURI, "rect");
    rect.setAttribute("x", idx * xStep + 8);
    rect.setAttribute("y", yScale(count));
    rect.setAttribute("width", xStep - 16);
    rect.setAttribute("height", height - 24 - yScale(count));
    rect.setAttribute("fill", "#a855f7");
    rect.setAttribute("rx", 4);
    svg.appendChild(rect);
  });
};

const polarToCartesian = (cx, cy, r, angle) => {
  const rad = (angle - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const describeArc = (cx, cy, r, startAngle, endAngle) => {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const large = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y} L ${cx} ${cy} Z`;
};

const renderDonut = (container, values) => {
  const { svg, width, height } = createSVG(container, 240, 200);
  const total = values.reduce((sum, v) => sum + v, 0) || 1;
  let startAngle = 0;
  values.forEach((val, idx) => {
    const slice = (val / total) * 360;
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", describeArc(width / 2, height / 2, 80, startAngle, startAngle + slice));
    path.setAttribute("fill", palette[idx % palette.length]);
    svg.appendChild(path);
    startAngle += slice;
  });

  const hole = document.createElementNS(svg.namespaceURI, "circle");
  hole.setAttribute("cx", width / 2);
  hole.setAttribute("cy", height / 2);
  hole.setAttribute("r", 45);
  hole.setAttribute("fill", "#0f172a");
  svg.appendChild(hole);
};

const renderHeatmap = (container, labels, matrix) => {
  const size = Math.min(260, 36 * labels.length);
  const { svg } = createSVG(container, size, size);
  const cell = size / labels.length;

  matrix.forEach((row, i) => {
    row.forEach((val, j) => {
      const rect = document.createElementNS(svg.namespaceURI, "rect");
      rect.setAttribute("x", j * cell);
      rect.setAttribute("y", i * cell);
      rect.setAttribute("width", cell - 2);
      rect.setAttribute("height", cell - 2);
      const intensity = Math.round(120 + val * 80);
      rect.setAttribute("fill", `rgba(56, 189, 248, ${Math.abs(val)})`);
      rect.setAttribute("stroke", "rgba(148,163,184,0.2)");
      svg.appendChild(rect);
    });
  });
};

const quartiles = (arr) => {
  const sorted = [...arr].sort((a, b) => a - b);
  const median = (values) => {
    const mid = Math.floor(values.length / 2);
    return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  };
  const q2 = median(sorted);
  const lower = sorted.slice(0, Math.floor(sorted.length / 2));
  const upper = sorted.slice(Math.ceil(sorted.length / 2));
  return [sorted[0], median(lower), q2, median(upper), sorted[sorted.length - 1]];
};

const renderBoxPlot = (container, data) => {
  const labels = Object.keys(data);
  const { svg, width, height } = createSVG(container, 320, 220);
  const allValues = labels.flatMap((label) => data[label]);
  const yScale = scaleLinear(Math.min(...allValues), Math.max(...allValues), height - 24, 16);
  const xStep = width / labels.length;

  labels.forEach((label, idx) => {
    const [min, q1, q2, q3, max] = quartiles(data[label]);
    const x = idx * xStep + xStep / 2;

    const line = document.createElementNS(svg.namespaceURI, "line");
    line.setAttribute("x1", x);
    line.setAttribute("x2", x);
    line.setAttribute("y1", yScale(min));
    line.setAttribute("y2", yScale(max));
    line.setAttribute("stroke", "#94a3b8");
    svg.appendChild(line);

    const box = document.createElementNS(svg.namespaceURI, "rect");
    box.setAttribute("x", x - 18);
    box.setAttribute("y", yScale(q3));
    box.setAttribute("width", 36);
    box.setAttribute("height", yScale(q1) - yScale(q3));
    box.setAttribute("fill", palette[idx % palette.length]);
    box.setAttribute("opacity", "0.75");
    svg.appendChild(box);

    const medianLine = document.createElementNS(svg.namespaceURI, "line");
    medianLine.setAttribute("x1", x - 18);
    medianLine.setAttribute("x2", x + 18);
    medianLine.setAttribute("y1", yScale(q2));
    medianLine.setAttribute("y2", yScale(q2));
    medianLine.setAttribute("stroke", "#0f172a");
    medianLine.setAttribute("stroke-width", "2");
    svg.appendChild(medianLine);
  });
};

const renderBubble = (container, points) => {
  const { svg, width, height } = createSVG(container);
  const xs = points.map((p) => p.moisture);
  const ys = points.map((p) => p.yield);
  const temps = points.map((p) => p.temperature);
  const xScale = scaleLinear(Math.min(...xs), Math.max(...xs), 16, width - 16);
  const yScale = scaleLinear(Math.min(...ys), Math.max(...ys), height - 24, 16);
  const rScale = scaleLinear(Math.min(...temps), Math.max(...temps), 4, 12);

  points.forEach((p, idx) => {
    const circle = document.createElementNS(svg.namespaceURI, "circle");
    circle.setAttribute("cx", xScale(p.moisture));
    circle.setAttribute("cy", yScale(p.yield));
    circle.setAttribute("r", rScale(p.temperature));
    circle.setAttribute("fill", palette[idx % palette.length]);
    circle.setAttribute("opacity", "0.7");
    svg.appendChild(circle);
  });
};

const renderArea = (container, labels, values) => {
  const { svg, width, height } = createSVG(container);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const xScale = scaleLinear(0, values.length - 1, 16, width - 16);
  const yScale = scaleLinear(minVal, maxVal, height - 24, 16);

  const path = values
    .map((val, idx) => `${idx === 0 ? "M" : "L"} ${xScale(idx)} ${yScale(val)}`)
    .join(" ");
  const areaPath = `${path} L ${xScale(values.length - 1)} ${height - 24} L 16 ${height - 24} Z`;

  const area = document.createElementNS(svg.namespaceURI, "path");
  area.setAttribute("d", areaPath);
  area.setAttribute("fill", "rgba(56,189,248,0.25)");
  svg.appendChild(area);

  const line = document.createElementNS(svg.namespaceURI, "path");
  line.setAttribute("d", path);
  line.setAttribute("stroke", "#38bdf8");
  line.setAttribute("fill", "none");
  line.setAttribute("stroke-width", "2.5");
  svg.appendChild(line);
};

const renderRadar = (container, labels, values) => {
  const { svg, width, height } = createSVG(container, 240, 220);
  const cx = width / 2;
  const cy = height / 2;
  const r = 80;
  const maxVal = Math.max(...values, 1);

  const points = values.map((val, idx) => {
    const angle = (2 * Math.PI * idx) / values.length - Math.PI / 2;
    const radius = (val / maxVal) * r;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });

  const polygon = document.createElementNS(svg.namespaceURI, "polygon");
  polygon.setAttribute("points", points.map((p) => p.join(",")).join(" "));
  polygon.setAttribute("fill", "rgba(168,85,247,0.35)");
  polygon.setAttribute("stroke", "#a855f7");
  polygon.setAttribute("stroke-width", "2");
  svg.appendChild(polygon);
};

const modelSelect = document.getElementById("model-select");

const renderDashboard = (data, modelKey) => {
  const dataset = data.datasets?.[modelKey] || data.datasets?.actual || {};

  renderBarChart(
    document.getElementById("chart-yield-crop"),
    Object.keys(dataset.yield_by_crop || {}),
    Object.values(dataset.yield_by_crop || {})
  );

  renderLineChart(
    document.getElementById("chart-yield-year"),
    Object.keys(dataset.yield_by_year || {}),
    Object.values(dataset.yield_by_year || {})
  );

  renderScatter(
    document.getElementById("chart-rainfall-scatter"),
    dataset.rainfall_scatter || [],
    "rainfall",
    "yield"
  );

  renderHistogram(
    document.getElementById("chart-ph-hist"),
    data.ph_hist?.bins || [],
    data.ph_hist?.counts || []
  );

  renderDonut(
    document.getElementById("chart-cluster-donut"),
    Object.values(data.cluster_share || {})
  );

  renderHeatmap(
    document.getElementById("chart-heatmap"),
    data.heatmap?.labels || [],
    data.heatmap?.matrix || []
  );

  renderBoxPlot(document.getElementById("chart-boxplot"), dataset.boxplot || {});

  renderBubble(document.getElementById("chart-bubble"), dataset.moisture_scatter || []);

  renderArea(
    document.getElementById("chart-rainfall-area"),
    Object.keys(data.rainfall_by_year || {}),
    Object.values(data.rainfall_by_year || {})
  );

  renderRadar(document.getElementById("chart-radar"), data.radar?.labels || [], data.radar?.values || []);
};

fetch("/api/analytics")
  .then((response) => response.json())
  .then((data) => {
    const defaultModel = modelSelect?.value || "actual";
    renderDashboard(data, defaultModel);

    if (modelSelect) {
      modelSelect.addEventListener("change", (event) => {
        renderDashboard(data, event.target.value);
      });
    }
  })
  .catch(() => {
    document.querySelectorAll(".chart").forEach((chart) => {
      chart.textContent = "Unable to load analytics data.";
    });
  });
