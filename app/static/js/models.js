const createSVG = (container, width = 520, height = 240) => {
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

const renderLossCurve = (container, values) => {
  const { svg, width, height } = createSVG(container);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const xScale = scaleLinear(0, values.length - 1, 24, width - 24);
  const yScale = scaleLinear(minVal, maxVal, height - 24, 16);

  const path = values
    .map((val, idx) => `${idx === 0 ? "M" : "L"} ${xScale(idx)} ${yScale(val)}`)
    .join(" ");

  const area = document.createElementNS(svg.namespaceURI, "path");
  area.setAttribute("d", `${path} L ${xScale(values.length - 1)} ${height - 24} L 24 ${height - 24} Z`);
  area.setAttribute("fill", "rgba(168,85,247,0.25)");
  svg.appendChild(area);

  const line = document.createElementNS(svg.namespaceURI, "path");
  line.setAttribute("d", path);
  line.setAttribute("stroke", "#a855f7");
  line.setAttribute("fill", "none");
  line.setAttribute("stroke-width", "2.5");
  svg.appendChild(line);
};

fetch("/api/model-metrics")
  .then((response) => response.json())
  .then((data) => {
    const scores = data.scores || {};
    const targets = data.target_accuracy || {};
    const rows = Object.keys(scores).map((model) => ({
      model,
      r2: scores[model].r2,
      mae: scores[model].mae,
      accuracy: scores[model].accuracy ?? 0,
      target: targets[model] ?? null,
    }));

    const best = data.best_model;
    const bestScore = rows.find((row) => row.model === best) || rows[0];

    document.getElementById("best-model").textContent = best || "--";
    document.getElementById("best-r2").textContent = bestScore ? bestScore.r2.toFixed(3) : "--";
    document.getElementById("best-mae").textContent = bestScore ? bestScore.mae.toFixed(3) : "--";
    document.getElementById("best-accuracy").textContent = bestScore
      ? `${bestScore.accuracy.toFixed(1)}%`
      : "--";
    document.getElementById("best-accuracy-target").textContent = bestScore?.target
      ? `${bestScore.target.toFixed(1)}%`
      : "--";

    const tbody = document.getElementById("model-table");
    tbody.innerHTML = rows
      .map(
        (row) => `
        <tr>
          <td>${row.model}</td>
          <td>${row.r2.toFixed(3)}</td>
          <td>${row.mae.toFixed(3)}</td>
          <td>${row.accuracy.toFixed(1)}%</td>
          <td>${row.target ? `${row.target.toFixed(1)}%` : "--"}</td>
        </tr>
      `
      )
      .join("");

    renderLossCurve(document.getElementById("chart-loss"), data.loss_curve || []);
  })
  .catch(() => {
    document.getElementById("chart-loss").textContent = "Unable to load model metrics.";
  });
