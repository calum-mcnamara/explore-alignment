(function () {
  const root = document.querySelector('[data-widget="relu-joints-lab"]');
  if (!root) return;

  // Calum's exact 20-house city-distance dataset (miles, price in $1000s)
  const DATA = [
    { x: 0.2, y: 764 }, { x: 0.5, y: 669 }, { x: 0.8, y: 607 }, { x: 1.1, y: 543 },
    { x: 1.4, y: 491 }, { x: 1.8, y: 434 }, { x: 2.2, y: 380 }, { x: 2.7, y: 338 },
    { x: 3.2, y: 299 }, { x: 3.8, y: 277 }, { x: 4.5, y: 239 }, { x: 5.2, y: 217 },
    { x: 6.0, y: 202 }, { x: 6.9, y: 189 }, { x: 7.8, y: 180 }, { x: 8.8, y: 177 },
    { x: 9.8, y: 176 }, { x: 10.8, y: 172 }, { x: 11.6, y: 175 }, { x: 12.4, y: 171 }
  ];

  // Exact fitted parameters from Calum's notes
  const FIT3 = {
    b: 177.143,
    units: [
      { w: 123.203, j: 1.235 },
      { w: 82.417, j: 2.914 },
      { w: 36.046, j: 6.472 }
    ]
  };
  const FIT5 = {
    b: 174.2,
    units: [
      { w: 106.667, j: 0.931 },
      { w: 71.0, j: 2.066 },
      { w: 37.622, j: 3.066 },
      { w: 32.173, j: 4.988 },
      { w: 14.205, j: 8.08 }
    ]
  };

  let state = {
    mode: "relu3", // line | relu3 | relu5
    j1: FIT3.units[0].j,
    j2: FIT3.units[1].j,
    j3: FIT3.units[2].j
  };

  function predict(x) {
    if (state.mode === "line") return 534.99 - 39.407 * x;
    if (state.mode === "relu5") {
      return FIT5.b + FIT5.units.reduce((acc, u) => acc + u.w * Math.max(0, u.j - x), 0);
    }
    return (
      FIT3.b +
      FIT3.units[0].w * Math.max(0, state.j1 - x) +
      FIT3.units[1].w * Math.max(0, state.j2 - x) +
      FIT3.units[2].w * Math.max(0, state.j3 - x)
    );
  }

  function currentJoints() {
    if (state.mode === "line") return [];
    if (state.mode === "relu5") return FIT5.units.map((u) => u.j);
    return [state.j1, state.j2, state.j3];
  }

  function computeLoss() {
    return DATA.reduce((acc, d) => {
      const diff = predict(d.x) - d.y;
      return acc + diff * diff;
    }, 0);
  }

  function render() {
    const W = 640, H = 300;
    const padL = 58, padR = 20, padT = 18, padB = 42;
    const xMin = 0, xMax = 14, yMin = 0, yMax = 880;
    const sx = (x) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
    const sy = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * (H - padT - padB);

    const xTicks = [0, 2, 4, 6, 8, 10, 12, 14];
    const yTicks = [0, 200, 400, 600, 800];
    const grid = [
      ...xTicks.map((t) => `<line x1="${sx(t)}" y1="${padT}" x2="${sx(t)}" y2="${H - padB}" stroke="var(--border)" stroke-width="1" />
        <text x="${sx(t)}" y="${H - padB + 16}" text-anchor="middle" font-size="11" fill="var(--ink-muted)">${t}</text>`),
      ...yTicks.map((t) => `<line x1="${padL}" y1="${sy(t)}" x2="${W - padR}" y2="${sy(t)}" stroke="var(--border)" stroke-width="1" />
        <text x="${padL - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="11" fill="var(--ink-muted)">${t}</text>`)
    ].join("");

    const joints = currentJoints();
    const jointLines = joints
      .map(
        (j) => `<line x1="${sx(j).toFixed(1)}" y1="${padT}" x2="${sx(j).toFixed(1)}" y2="${H - padB}" stroke="var(--ink-muted)" stroke-dasharray="4 4" stroke-width="1.3" opacity="0.7" />`
      )
      .join("");

    let dPath = "";
    const steps = 280;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y = predict(x);
      dPath += `${i === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(y).toFixed(1)} `;
    }

    const pts = DATA.map(
      (d) => `<circle cx="${sx(d.x).toFixed(1)}" cy="${sy(d.y).toFixed(1)}" r="3.8" fill="var(--accent)" />`
    ).join("");

    const loss = computeLoss();
    const regions = state.mode === "line" ? 1 : joints.length + 1;

    const sliders =
      state.mode === "relu3"
        ? `<div class="lab-controls">
            <div class="lab-slider">
              <div class="lab-slider-head"><label for="rj-1">Joint 1 (mi)</label><span class="lab-mono">${state.j1.toFixed(2)}</span></div>
              <input id="rj-1" type="range" min="0.2" max="4.0" step="0.05" value="${state.j1}" />
            </div>
            <div class="lab-slider">
              <div class="lab-slider-head"><label for="rj-2">Joint 2 (mi)</label><span class="lab-mono">${state.j2.toFixed(2)}</span></div>
              <input id="rj-2" type="range" min="1.0" max="6.5" step="0.05" value="${state.j2}" />
            </div>
            <div class="lab-slider">
              <div class="lab-slider-head"><label for="rj-3">Joint 3 (mi)</label><span class="lab-mono">${state.j3.toFixed(2)}</span></div>
              <input id="rj-3" type="range" min="3.0" max="11.0" step="0.05" value="${state.j3}" />
            </div>
            <button class="lab-btn" id="rj-reset">Reset Fitted Joints</button>
          </div>`
        : "";

    root.innerHTML = `
      <div class="lab-head">
        <span class="lab-title">Interactive Figure 2 · ReLU Hidden Units and Linear Regions</span>
        <div class="lab-tabs">
          <button class="lab-tab ${state.mode === "line" ? "is-active" : ""}" data-mode="line">Linear Fit (0 joints)</button>
          <button class="lab-tab ${state.mode === "relu3" ? "is-active" : ""}" data-mode="relu3">3 Hidden Units</button>
          <button class="lab-tab ${state.mode === "relu5" ? "is-active" : ""}" data-mode="relu5">5 Hidden Units</button>
        </div>
      </div>
      <div class="lab-body">
        <svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Distance from city centre versus house price fitted with ReLU networks">
          <defs><clipPath id="rj-clip"><rect x="${padL}" y="${padT}" width="${W - padL - padR}" height="${H - padT - padB}" /></clipPath></defs>
          ${grid}
          <g clip-path="url(#rj-clip)">
            ${jointLines}
            <path d="${dPath}" fill="none" stroke="#c93b2b" stroke-width="2.4" />
            ${pts}
          </g>
          <text x="${(padL + W - padR) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)">Distance from centre (mi)</text>
          <text x="16" y="${(padT + H - padB) / 2}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)" transform="rotate(-90 16 ${(padT + H - padB) / 2})">Price ($1000s)</text>
        </svg>
        ${sliders}
        <div class="lab-stat-row">
          <span>Linear regions: <span class="lab-mono">${regions}</span></span>
          <span>Loss L[φ]: <span class="lab-mono">${Math.round(loss).toLocaleString()}</span></span>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        render();
      });
    });

    const j1 = root.querySelector("#rj-1");
    const j2 = root.querySelector("#rj-2");
    const j3 = root.querySelector("#rj-3");
    const reset = root.querySelector("#rj-reset");
    if (j1) j1.addEventListener("input", (e) => { state.j1 = parseFloat(e.target.value); render(); });
    if (j2) j2.addEventListener("input", (e) => { state.j2 = parseFloat(e.target.value); render(); });
    if (j3) j3.addEventListener("input", (e) => { state.j3 = parseFloat(e.target.value); render(); });
    if (reset) {
      reset.addEventListener("click", () => {
        state.j1 = FIT3.units[0].j;
        state.j2 = FIT3.units[1].j;
        state.j3 = FIT3.units[2].j;
        render();
      });
    }
  }

  render();
})();
