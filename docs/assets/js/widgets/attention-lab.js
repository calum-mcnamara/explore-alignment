(function () {
  const root = document.querySelector('[data-widget="attention-lab"]');
  if (!root) return;

  // Two concrete sentences illustrating how Q·K dot products route context dynamically.
  const CASES = {
    tired: {
      label: "Winograd: “…too tired”",
      tokens: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "tired"],
      defaultIdx: 10, // "tired" looking back (or user can click "it" or any token)
      // Pre-defined semantic Q·K similarity scores for key query positions (others get clean default local scores)
      semantic: {
        7: { 1: 4.1, 5: 3.4, 3: 1.6, 0: 0.4, 2: 0.5, 4: 0.3, 6: 1.1, 7: 1.2 }, // "it" (before seeing tired, animal slightly edges street)
        10: { 1: 4.9, 7: 4.2, 5: 0.8, 3: 1.4, 8: 0.9, 9: 2.1, 10: 1.3 } // "tired" strongly links to "animal" & "it"
      },
      valueSummary: {
        7: "At 'it' (under causal masking), the head splits attention mostly between 'animal' and 'street' because it cannot peek ahead to 'tired' yet.",
        10: "At 'tired', the query matches animate/subject keys—pulling strong value signal from 'animal' and 'it' rather than 'street'."
      }
    },
    wide: {
      label: "Winograd: “…too wide”",
      tokens: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "wide"],
      defaultIdx: 10,
      semantic: {
        7: { 1: 4.1, 5: 3.4, 3: 1.6, 0: 0.4, 2: 0.5, 4: 0.3, 6: 1.1, 7: 1.2 },
        10: { 5: 5.0, 7: 4.1, 1: 0.7, 3: 1.5, 8: 0.8, 9: 2.0, 10: 1.3 }
      },
      valueSummary: {
        7: "At 'it', causal masking makes the representation identical to the 'tired' sentence—until later tokens arrive.",
        10: "Changing a single word ('tired' → 'wide') flips the query vector: now 'wide' attends sharply to 'street' and 'it' instead of 'animal'."
      }
    },
    bank_river: {
      label: "Context: “…river bank”",
      tokens: ["The", "heron", "stood", "quietly", "on", "the", "muddy", "river", "bank"],
      defaultIdx: 8,
      semantic: {
        8: { 7: 5.1, 6: 3.9, 1: 2.8, 2: 1.1, 4: 0.9, 5: 0.5, 8: 1.6 }
      },
      valueSummary: {
        8: "The word 'bank' sends a disambiguating query backward; high dot products with 'river', 'muddy', and 'heron' shift its vector toward the geographical meaning."
      }
    },
    bank_finance: {
      label: "Context: “…local bank”",
      tokens: ["She", "wired", "the", "loan", "deposit", "to", "her", "local", "bank"],
      defaultIdx: 8,
      semantic: {
        8: { 4: 5.0, 3: 4.4, 1: 3.1, 7: 1.8, 0: 0.6, 6: 0.8, 8: 1.5 }
      },
      valueSummary: {
        8: "Same token 'bank', completely different context: high dot products with 'deposit', 'loan', and 'wired' push the residual-stream vector into the financial subspace."
      }
    }
  };

  let state = {
    caseKey: "tired",
    selectedIdx: CASES.tired.defaultIdx,
    head: "semantic", // semantic | syntax
    causal: true,
    scale: 1.0 // multiplier on Q·K / sqrt(d_k)
  };

  function getRawScore(c, qIdx, kIdx) {
    if (state.head === "syntax") {
      // Previous-token / local syntax head: strongly prefers kIdx = qIdx - 1
      const dist = qIdx - kIdx;
      if (dist === 1) return 4.8;
      if (dist === 0) return 2.1;
      if (dist === 2) return 1.8;
      if (dist === -1) return 1.4;
      return Math.max(-1.0, 1.0 - 0.35 * Math.abs(dist));
    }
    const table = c.semantic[qIdx];
    if (table && typeof table[kIdx] === "number") return table[kIdx];
    // Generic fallback when user clicks other tokens
    if (kIdx === qIdx) return 3.2;
    if (kIdx === qIdx - 1) return 2.4;
    if (kIdx === 1 || kIdx === 5) return 1.5;
    return Math.max(-0.5, 1.1 - 0.22 * Math.abs(qIdx - kIdx));
  }

  function computeAttention(c) {
    const qIdx = state.selectedIdx;
    const n = c.tokens.length;
    const raw = [];
    let maxVal = -Infinity;

    for (let j = 0; j < n; j++) {
      const masked = state.causal && j > qIdx;
      const score = masked ? -Infinity : getRawScore(c, qIdx, j) * state.scale;
      raw.push({ j, tok: c.tokens[j], masked, score });
      if (!masked && score > maxVal) maxVal = score;
    }

    let sumExp = 0;
    raw.forEach((r) => {
      r.exp = r.masked ? 0 : Math.exp(r.score - maxVal);
      sumExp += r.exp;
    });
    raw.forEach((r) => {
      r.weight = r.masked ? 0 : r.exp / (sumExp || 1);
    });
    return raw;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function render() {
    const c = CASES[state.caseKey];
    const attn = computeAttention(c);
    const qTok = c.tokens[state.selectedIdx];

    const caseTabs = Object.entries(CASES)
      .map(
        ([k, obj]) =>
          `<button class="lab-tab ${k === state.caseKey ? "is-active" : ""}" data-case="${k}">${escapeHtml(obj.label)}</button>`
      )
      .join("");

    const tokenChips = attn
      .map((r) => {
        const isSel = r.j === state.selectedIdx;
        const bgAlpha = r.masked ? 0 : Math.min(0.45, r.weight * 0.75);
        const style = isSel
          ? ""
          : r.masked
          ? "opacity:0.4; text-decoration:line-through;"
          : `background: rgba(11, 94, 215, ${bgAlpha.toFixed(2)});`;
        return `<button class="tok-chip ${isSel ? "is-selected" : ""}" data-tok="${r.j}" style="${style}" title="Click to inspect attention from '${escapeHtml(r.tok)}'">
          <span class="tok-chip-word">${escapeHtml(r.tok)}</span>
          <span class="tok-chip-wt">${r.masked ? "masked" : (r.weight * 100).toFixed(0) + "%"}</span>
        </button>`;
      })
      .join("");

    // Top-5 attended sources for compact bar readout
    const topSources = [...attn]
      .filter((r) => !r.masked)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 5);

    const bars = topSources
      .map(
        (r) => `<div class="attn-bar-row">
          <span class="attn-bar-tok">[${r.j}] ${escapeHtml(r.tok)}</span>
          <div class="attn-track"><div class="attn-fill" style="width:${(r.weight * 100).toFixed(1)}%"></div></div>
          <span class="lab-mono" style="text-align:right;">${(r.weight * 100).toFixed(1)}%</span>
          <span class="attn-score">q·k=${r.score.toFixed(1)}</span>
        </div>`
      )
      .join("");

    let noteText;
    if (state.head === "syntax") {
      noteText = `Local syntax head: token "${qTok}" attends mostly to its immediate predecessor regardless of semantics. Real transformers run many heads in parallel so syntax and semantic routing happen simultaneously.`;
    } else if (c.valueSummary[state.selectedIdx]) {
      noteText = c.valueSummary[state.selectedIdx];
    } else {
      noteText = `Inspecting query token "${qTok}" (position ${state.selectedIdx}). Click "it", "tired"/"wide", or "bank" to see long-range semantic disambiguation—or toggle Causal Masking to see why decoder LLMs cannot peek right.`;
    }

    root.innerHTML = `
      <div class="lab-head">
        <span class="lab-title">Interactive Figure 1 · Self-Attention: Dynamic Routing via Query–Key Dot Products</span>
        <div class="lab-tabs">${caseTabs}</div>
      </div>
      <div class="lab-body">
        <div class="lab-controls" style="margin-top:0; margin-bottom:0.85rem;">
          <div class="lab-tabs">
            <button class="lab-tab ${state.head === "semantic" ? "is-active" : ""}" data-head="semantic">Head 1: Semantic / Coreference</button>
            <button class="lab-tab ${state.head === "syntax" ? "is-active" : ""}" data-head="syntax">Head 2: Previous-Token Syntax</button>
          </div>
          <label class="lab-check">
            <input type="checkbox" id="attn-causal" ${state.causal ? "checked" : ""} />
            <span>Causal mask (j ≤ i)</span>
          </label>
          <div class="lab-slider" style="max-width:210px;">
            <div class="lab-slider-head"><label for="attn-scale">Sharpness (1/√d_k scale)</label><span class="lab-mono">${state.scale.toFixed(2)}×</span></div>
            <input id="attn-scale" type="range" min="0.2" max="2.0" step="0.1" value="${state.scale}" />
          </div>
        </div>

        <div class="tok-strip-label">Click any token to make it the active <strong>Query (q<sub>i</sub>)</strong> — shading shows attention weight α<sub>ij</sub>:</div>
        <div class="tok-strip">${tokenChips}</div>

        <div class="attn-bars">${bars}</div>

        <p style="margin:0.75rem 0 0; font-size:0.84rem; color:var(--ink-muted);">${escapeHtml(noteText)}</p>
      </div>
    `;

    root.querySelectorAll("[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.caseKey = btn.dataset.case;
        state.selectedIdx = CASES[state.caseKey].defaultIdx;
        render();
      });
    });

    root.querySelectorAll("[data-head]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.head = btn.dataset.head;
        render();
      });
    });

    root.querySelector("#attn-causal").addEventListener("change", (e) => {
      state.causal = e.target.checked;
      render();
    });

    root.querySelector("#attn-scale").addEventListener("input", (e) => {
      state.scale = parseFloat(e.target.value);
      render();
    });

    root.querySelectorAll("[data-tok]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedIdx = parseInt(btn.dataset.tok, 10);
        render();
      });
    });
  }

  render();
})();
