(function () {
  const root = document.querySelector('[data-widget="linear-fit-lab"]');
  if (!root) return;

  // Calum's exact 10-house dataset (sqft, price in $1000s)
  const DATA = [
    { x: 850, y: 168 },
    { x: 1120, y: 225 },
    { x: 1300, y: 239 },
    { x: 1475, y: 289 },
    { x: 1600, y: 274 },
    { x: 1810, y: 335 },
    { x: 1950, y: 330 },
    { x: 2200, y: 392 },
    { x: 2480, y: 405 },
    { x: 2750, y: 471 }
  ];

  // Exact OLS values
  const OPT_PHI0 = 47.55;
  const OPT_PHI1 = 0.15127;

  // Degree-9 interpolating polynomial in t = (x - 1800) / 1000 from Calum's notes
  function poly9(x) {
    const t = (x - 1800) / 1000;
    return (((((((((81455.795 * t + 24891.293) * t - 126720.58) * t - 37477.83) * t
      + 55669.334) * t + 15222.249) * t - 7057.224) * t - 1523.5966) * t
      + 297.42886) * t + 332.18497);
  }

  let state = {
    mode: "manual", // manual | under | good | over
    phi0: 175,
    phi1: 0.08
  };

  function predict(x) {
    if (state.mode === "under") return 312.8;
    if (state.mode === "good") return OPT_PHI0 + OPT_PHI1 * x;
    if (state.mode === "over") return poly9(x);
    return state.phi0 + state.phi1 * x;
  }

  function computeLoss() {
    if (state.mode === "over") return 0;
    return DATA.reduce((acc, d) => {
      const diff = predict(d.x) - d.y;
      return acc + diff * diff;
    }, 0);
  }

  function render() {
    const W = 640, H = 290;
    const padL = 58, padR = 20, padT = 18, padB = 42;
    const xMin = 600, xMax = 3000, yMin = 100, yMax = 500;
    const sx = (x) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
    const sy = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * (H - padT - padB);

    // Gridlines
    const xTicks = [1000, 1500, 2000, 2500, 3000];
    const yTicks = [100, 200, 300, 400, 500];
    const grid = [
      ...xTicks.map((t) => `<line x1="${sx(t)}" y1="${padT}" x2="${sx(t)}" y2="${H - padB}" stroke="var(--border)" stroke-width="1" />
        <text x="${sx(t)}" y="${H - padB + 16}" text-anchor="middle" font-size="11" fill="var(--ink-muted)">${t.toLocaleString()}</text>`),
      ...yTicks.map((t) => `<line x1="${padL}" y1="${sy(t)}" x2="${W - padR}" y2="${sy(t)}" stroke="var(--border)" stroke-width="1" />
        <text x="${padL - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="11" fill="var(--ink-muted)">${t}</text>`)
    ].join("");

    // Curve path
    const steps = state.mode === "over" ? 300 : 2;
    let dPath = "";
    let penDown = false;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y = predict(x);
      if (y < yMin - 60 || y > yMax + 60) {
        penDown = false;
        continue;
      }
      const clampedY = Math.max(yMin - 30, Math.min(yMax + 30, y));
      dPath += `${penDown ? "L" : "M"}${sx(x).toFixed(1)},${sy(clampedY).toFixed(1)} `;
      penDown = true;
    }

    // Residuals
    const residuals = DATA.map((d) => {
      const py = predict(d.x);
      return `<line x1="${sx(d.x).toFixed(1)}" y1="${sy(d.y).toFixed(1)}" x2="${sx(d.x).toFixed(1)}" y2="${sy(py).toFixed(1)}" stroke="var(--ink-muted)" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.7" />`;
    }).join("");

    // Points
    const pts = DATA.map(
      (d) => `<circle cx="${sx(d.x).toFixed(1)}" cy="${sy(d.y).toFixed(1)}" r="4.2" fill="var(--accent)" />`
    ).join("");

    const loss = computeLoss();
    const formulaText =
      state.mode === "under"
        ? "f(x) = 312.8  (constant mean)"
        : state.mode === "good"
        ? `f(x) = ${OPT_PHI0.toFixed(1)} + ${OPT_PHI1.toFixed(3)}x`
        : state.mode === "over"
        ? "Degree-9 interpolating polynomial (10 parameters)"
        : `f(x) = ${state.phi0.toFixed(1)} + ${state.phi1.toFixed(3)}x`;

    const sliders =
      state.mode === "manual"
        ? `<div class="lab-controls">
            <div class="lab-slider">
              <div class="lab-slider-head"><label for="lf-phi0">Intercept φ₀</label><span class="lab-mono">${state.phi0.toFixed(1)}</span></div>
              <input id="lf-phi0" type="range" min="-50" max="260" step="0.5" value="${state.phi0}" />
            </div>
            <div class="lab-slider">
              <div class="lab-slider-head"><label for="lf-phi1">Slope φ₁</label><span class="lab-mono">${state.phi1.toFixed(3)}</span></div>
              <input id="lf-phi1" type="range" min="0" max="0.28" step="0.002" value="${state.phi1}" />
            </div>
            <button class="lab-btn" id="lf-snap">Snap to Best Fit</button>
          </div>`
        : "";

    root.innerHTML = `
      <div class="lab-head">
        <span class="lab-title">Interactive Figure 1 · Fitting Lines, Residuals, and Overfitting</span>
        <div class="lab-tabs">
          <button class="lab-tab ${state.mode === "manual" ? "is-active" : ""}" data-mode="manual">Try Your Own Line</button>
          <button class="lab-tab ${state.mode === "under" ? "is-active" : ""}" data-mode="under">Underfit (deg 0)</button>
          <button class="lab-tab ${state.mode === "good" ? "is-active" : ""}" data-mode="good">Best Line (deg 1)</button>
          <button class="lab-tab ${state.mode === "over" ? "is-active" : ""}" data-mode="over">Overfit (deg 9)</button>
        </div>
      </div>
      <div class="lab-body">
        <svg class="lab-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="House size versus sale price interactive regression plot">
          <defs><clipPath id="lf-clip"><rect x="${padL}" y="${padT}" width="${W - padL - padR}" height="${H - padT - padB}" /></clipPath></defs>
          ${grid}
          <g clip-path="url(#lf-clip)">
            ${residuals}
            <path d="${dPath}" fill="none" stroke="#c93b2b" stroke-width="2.4" />
            ${pts}
          </g>
          <text x="${(padL + W - padR) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)">Size (ft²)</text>
          <text x="16" y="${(padT + H - padB) / 2}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)" transform="rotate(-90 16 ${(padT + H - padB) / 2})">Price ($1000s)</text>
        </svg>
        ${sliders}
        <div class="lab-stat-row">
          <span>Model: <span class="lab-mono">${formulaText}</span></span>
          <span>Training Loss L[φ]: <span class="lab-mono">${Math.round(loss).toLocaleString()}</span></span>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        render();
      });
    });

    const s0 = root.querySelector("#lf-phi0");
    const s1 = root.querySelector("#lf-phi1");
    const snap = root.querySelector("#lf-snap");
    if (s0) s0.addEventListener("input", (e) => { state.phi0 = parseFloat(e.target.value); render(); });
    if (s1) s1.addEventListener("input", (e) => { state.phi1 = parseFloat(e.target.value); render(); });
    if (snap) snap.addEventListener("click", () => { state.phi0 = OPT_PHI0; state.phi1 = OPT_PHI1; render(); });
  }

  render();
})();
