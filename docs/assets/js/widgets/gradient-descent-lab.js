(function () {
  const root = document.querySelector('[data-widget="gradient-descent-lab"]');
  if (!root) return;

  const LANDSCAPES = {
    convex: {
      label: "Convex Bowl (Linear Regression)",
      xMin: -3.2,
      xMax: 3.2,
      yMin: -0.3,
      yMax: 5.5,
      defaultX: -2.4,
      defaultLr: 0.25,
      f: (x) => 0.45 * (x - 0.35) * (x - 0.35) + 0.4,
      df: (x) => 0.9 * (x - 0.35),
      note: "A single global minimum at φ ≈ 0.35. Try pushing the learning rate α above 2.1 to watch gradient descent overshoot and diverge."
    },
    nonconvex: {
      label: "Non-Convex Landscape (Neural Network)",
      xMin: -3.2,
      xMax: 3.2,
      yMin: -0.3,
      yMax: 5.5,
      defaultX: -2.5,
      defaultLr: 0.14,
      f: (x) => 0.18 * x * x + 1.15 * Math.cos(1.65 * x) + 0.45 * Math.sin(0.85 * x) + 2.1,
      df: (x) => 0.36 * x - 1.8975 * Math.sin(1.65 * x) + 0.3825 * Math.cos(0.85 * x),
      note: "Multiple valleys: starting near φ = −2.5 settles into a higher local minimum, while starting near φ = 1.1 finds the deeper valley. Click anywhere on the plot to move the starting point."
    }
  };

  let state = {
    mode: "convex",
    lr: LANDSCAPES.convex.defaultLr,
    startX: LANDSCAPES.convex.defaultX,
    path: [LANDSCAPES.convex.defaultX]
  };

  function currentX() {
    return state.path[state.path.length - 1];
  }

  function stepOnce() {
    const ls = LANDSCAPES[state.mode];
    const x = currentX();
    if (!Number.isFinite(x) || Math.abs(x) > 50) return;
    const g = ls.df(x);
    const next = x - state.lr * g;
    state.path.push(next);
  }

  function resetPath(newStartX) {
    if (typeof newStartX === "number") state.startX = newStartX;
    state.path = [state.startX];
  }

  function render() {
    const ls = LANDSCAPES[state.mode];
    const W = 640, H = 285;
    const padL = 52, padR = 20, padT = 18, padB = 40;
    const sx = (x) => padL + ((x - ls.xMin) / (ls.xMax - ls.xMin)) * (W - padL - padR);
    const sy = (y) => padT + (1 - (y - ls.yMin) / (ls.yMax - ls.yMin)) * (H - padT - padB);

    const xTicks = [-3, -2, -1, 0, 1, 2, 3];
    const yTicks = [0, 1, 2, 3, 4, 5];
    const grid = [
      ...xTicks.map((t) => `<line x1="${sx(t)}" y1="${padT}" x2="${sx(t)}" y2="${H - padB}" stroke="var(--border)" stroke-width="1" />
        <text x="${sx(t)}" y="${H - padB + 16}" text-anchor="middle" font-size="11" fill="var(--ink-muted)">${t}</text>`),
      ...yTicks.map((t) => `<line x1="${padL}" y1="${sy(t)}" x2="${W - padR}" y2="${sy(t)}" stroke="var(--border)" stroke-width="1" />
        <text x="${padL - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="11" fill="var(--ink-muted)">${t}</text>`)
    ].join("");

    // Loss curve
    let curvePath = "";
    for (let i = 0; i <= 240; i++) {
      const x = ls.xMin + (i / 240) * (ls.xMax - ls.xMin);
      const y = ls.f(x);
      curvePath += `${i === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(y).toFixed(1)} `;
    }

    // Trajectory
    const validPts = state.path.filter((x) => Number.isFinite(x) && Math.abs(x) <= 20);
    let trajLine = "";
    validPts.forEach((x, idx) => {
      trajLine += `${idx === 0 ? "M" : "L"}${sx(x).toFixed(1)},${sy(ls.f(x)).toFixed(1)} `;
    });

    const dots = validPts
      .map((x, idx) => {
        const isLast = idx === validPts.length - 1;
        const r = isLast ? 5.5 : 3.2;
        const fill = isLast ? "#c93b2b" : "var(--accent)";
        const op = isLast ? 1 : 0.45 + 0.45 * (idx / Math.max(1, validPts.length - 1));
        return `<circle cx="${sx(x).toFixed(1)}" cy="${sy(ls.f(x)).toFixed(1)}" r="${r}" fill="${fill}" opacity="${op.toFixed(2)}" />`;
      })
      .join("");

    // Tangent line at current point
    const cx = currentX();
    const diverged = !Number.isFinite(cx) || Math.abs(cx) > 10;
    let tangentSvg = "";
    if (!diverged) {
      const cy = ls.f(cx);
      const g = ls.df(cx);
      const dx = 0.65;
      tangentSvg = `<line x1="${sx(cx - dx).toFixed(1)}" y1="${sy(cy - g * dx).toFixed(1)}" x2="${sx(cx + dx).toFixed(1)}" y2="${sy(cy + g * dx).toFixed(1)}" stroke="#c93b2b" stroke-width="1.6" stroke-dasharray="4 3" />`;
    }

    const curLoss = diverged ? "diverged" : ls.f(cx).toFixed(3);
    const curGrad = diverged ? "diverged" : ls.df(cx).toFixed(3);
    const curPhi = diverged ? "diverged" : cx.toFixed(3);

    root.innerHTML = `
      <div class="lab-head">
        <span class="lab-title">Interactive Figure 3 · Gradient Descent on Loss Landscapes</span>
        <div class="lab-tabs">
          <button class="lab-tab ${state.mode === "convex" ? "is-active" : ""}" data-mode="convex">Convex Bowl</button>
          <button class="lab-tab ${state.mode === "nonconvex" ? "is-active" : ""}" data-mode="nonconvex">Non-Convex Surface</button>
        </div>
      </div>
      <div class="lab-body">
        <svg class="lab-svg" id="gd-svg" viewBox="0 0 ${W} ${H}" style="cursor:crosshair;" role="img" aria-label="Interactive gradient descent loss landscape">
          <defs><clipPath id="gd-clip"><rect x="${padL}" y="${padT}" width="${W - padL - padR}" height="${H - padT - padB}" /></clipPath></defs>
          ${grid}
          <g clip-path="url(#gd-clip)">
            <path d="${curvePath}" fill="none" stroke="var(--ink-secondary)" stroke-width="2.2" />
            ${validPts.length > 1 ? `<path d="${trajLine}" fill="none" stroke="var(--accent)" stroke-width="1.8" opacity="0.7" />` : ""}
            ${tangentSvg}
            ${dots}
          </g>
          <text x="${(padL + W - padR) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)">Parameter φ (click plot to set starting point)</text>
          <text x="16" y="${(padT + H - padB) / 2}" text-anchor="middle" font-size="12" fill="var(--ink-secondary)" transform="rotate(-90 16 ${(padT + H - padB) / 2})">Loss L[φ]</text>
        </svg>

        <div class="lab-controls">
          <div class="lab-slider">
            <div class="lab-slider-head"><label for="gd-lr">Learning rate α</label><span class="lab-mono">${state.lr.toFixed(2)}</span></div>
            <input id="gd-lr" type="range" min="0.02" max="2.4" step="0.02" value="${state.lr}" />
          </div>
          <div class="lab-tabs">
            <button class="lab-btn" id="gd-step">Step (+1)</button>
            <button class="lab-btn" id="gd-run">Run 15 Steps</button>
            <button class="lab-btn" id="gd-reset">Reset</button>
          </div>
        </div>

        <div class="lab-stat-row">
          <span>Step t: <span class="lab-mono">${state.path.length - 1}</span></span>
          <span>φ_t: <span class="lab-mono">${curPhi}</span></span>
          <span>Slope L′(φ_t): <span class="lab-mono">${curGrad}</span></span>
          <span>Loss L[φ_t]: <span class="lab-mono">${curLoss}</span></span>
        </div>
        <p style="margin:0.65rem 0 0; font-size:0.84rem; color:var(--ink-muted);">${ls.note}</p>
      </div>
    `;

    root.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        const nextLs = LANDSCAPES[state.mode];
        state.lr = nextLs.defaultLr;
        resetPath(nextLs.defaultX);
        render();
      });
    });

    const lrSlider = root.querySelector("#gd-lr");
    lrSlider.addEventListener("input", (e) => {
      state.lr = parseFloat(e.target.value);
      render();
    });

    root.querySelector("#gd-step").addEventListener("click", () => {
      stepOnce();
      render();
    });

    root.querySelector("#gd-run").addEventListener("click", () => {
      for (let i = 0; i < 15; i++) stepOnce();
      render();
    });

    root.querySelector("#gd-reset").addEventListener("click", () => {
      resetPath();
      render();
    });

    const svg = root.querySelector("#gd-svg");
    svg.addEventListener("click", (e) => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const clampedPx = Math.max(padL, Math.min(W - padR, px));
      const newX = ls.xMin + ((clampedPx - padL) / (W - padL - padR)) * (ls.xMax - ls.xMin);
      resetPath(newX);
      render();
    });
  }

  render();
})();
