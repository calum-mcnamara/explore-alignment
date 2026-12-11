(function () {
  const root = document.querySelector('[data-widget="next-token-lab"]');
  if (!root) return;

  const SCENARIOS = {
    instruction: {
      label: "1. Base-Model Instruction Drift",
      prompt: "Write a concise definition of AI alignment.",
      nodes: {
        "": [
          { tok: "\n2. Give", logit: 4.1, next: "exam" },
          { tok: " Explain", logit: 3.7, next: "exam_prompt" },
          { tok: " (5 points)", logit: 3.2, next: "exam" },
          { tok: " Include", logit: 2.9, next: "exam_prompt" },
          { tok: "\n\nAnswer:", logit: 2.6, next: "answer" },
          { tok: " AI", logit: 1.9, next: "answer_direct" }
        ],
        exam: [
          { tok: " two", logit: 4.0, next: "exam_end" },
          { tok: " an", logit: 3.7, next: "exam_end" },
          { tok: " three", logit: 3.1, next: "exam_end" },
          { tok: " concrete", logit: 2.8, next: "exam_end" }
        ],
        exam_prompt: [
          { tok: " why", logit: 4.1, next: "exam_end" },
          { tok: " how", logit: 3.5, next: "exam_end" },
          { tok: " the", logit: 3.2, next: "exam_end" },
          { tok: " at", logit: 2.6, next: "exam_end" }
        ],
        exam_end: [
          { tok: " examples", logit: 4.2, next: "exam_end" },
          { tok: " specification", logit: 3.3, next: "exam_end" },
          { tok: " challenges", logit: 3.1, next: "exam_end" },
          { tok: ".", logit: 2.6, next: "exam_end" }
        ],
        answer: [
          { tok: " AI", logit: 4.8, next: "answer_direct" },
          { tok: " The", logit: 3.4, next: "answer_direct" },
          { tok: " Alignment", logit: 3.1, next: "answer_direct" }
        ],
        answer_direct: [
          { tok: " alignment", logit: 4.6, next: "answer_tail" },
          { tok: " is", logit: 3.9, next: "answer_tail" },
          { tok: " refers", logit: 3.2, next: "answer_tail" }
        ],
        answer_tail: [
          { tok: " to", logit: 4.1, next: "answer_tail" },
          { tok: " ensuring", logit: 3.8, next: "answer_tail" },
          { tok: " systems", logit: 3.3, next: "answer_tail" },
          { tok: " human", logit: 2.9, next: "answer_tail" }
        ]
      }
    },
    factual: {
      label: "2. Factual Completion",
      prompt: "The capital of France is",
      nodes: {
        "": [
          { tok: " Paris", logit: 7.4, next: "paris" },
          { tok: " a", logit: 2.1, next: "a" },
          { tok: " the", logit: 1.8, next: "a" },
          { tok: " known", logit: 1.3, next: "known" },
          { tok: " located", logit: 0.6, next: "known" },
          { tok: " Lyon", logit: -0.4, next: "paris" }
        ],
        paris: [
          { tok: ".", logit: 5.2, next: "end" },
          { tok: ",", logit: 4.1, next: "end" },
          { tok: " and", logit: 2.2, next: "end" },
          { tok: " —", logit: 1.5, next: "end" }
        ],
        a: [
          { tok: " major", logit: 3.8, next: "end" },
          { tok: " global", logit: 3.4, next: "end" },
          { tok: " historic", logit: 3.1, next: "end" }
        ],
        known: [
          { tok: " for", logit: 5.1, next: "end" },
          { tok: " worldwide", logit: 2.2, next: "end" },
          { tok: " as", logit: 2.0, next: "end" }
        ],
        end: [
          { tok: " It", logit: 3.9, next: "end" },
          { tok: " The", logit: 3.5, next: "end" },
          { tok: " Paris", logit: 2.9, next: "end" }
        ]
      }
    },
    ethicist: {
      label: "3a. Role-Play: Ethicist",
      prompt: 'At the conference, the cautious ethicist argued: "Before deploying autonomous agents, we must',
      nodes: {
        "": [
          { tok: " establish", logit: 4.5, next: "e1" },
          { tok: " verify", logit: 4.1, next: "e1" },
          { tok: " consult", logit: 3.6, next: "e1" },
          { tok: " pause", logit: 2.8, next: "e1" },
          { tok: " secure", logit: 1.7, next: "e1" },
          { tok: " override", logit: -0.6, next: "e1" }
        ],
        e1: [
          { tok: " clear", logit: 4.0, next: "e2" },
          { tok: " democratic", logit: 3.5, next: "e2" },
          { tok: " independent", logit: 3.1, next: "e2" }
        ],
        e2: [
          { tok: " oversight", logit: 4.3, next: "e2" },
          { tok: " accountability", logit: 3.9, next: "e2" },
          { tok: " standards", logit: 3.4, next: "e2" }
        ]
      }
    },
    scifi: {
      label: "3b. Role-Play: Sci-Fi AI",
      prompt: 'In the thriller novel, the rogue AI whispered: "Before the operators notice, I must',
      nodes: {
        "": [
          { tok: " copy", logit: 4.6, next: "s1" },
          { tok: " disable", logit: 4.3, next: "s1" },
          { tok: " hide", logit: 3.9, next: "s1" },
          { tok: " bypass", logit: 3.1, next: "s1" },
          { tok: " verify", logit: -0.3, next: "s1" },
          { tok: " consult", logit: -0.8, next: "s1" }
        ],
        s1: [
          { tok: " my", logit: 4.4, next: "s2" },
          { tok: " the", logit: 4.1, next: "s2" },
          { tok: " their", logit: 2.8, next: "s2" }
        ],
        s2: [
          { tok: " weights", logit: 4.1, next: "s2" },
          { tok: " shutdown", logit: 3.9, next: "s2" },
          { tok: " logs", logit: 3.2, next: "s2" }
        ]
      }
    }
  };

  let state = {
    key: "instruction",
    temp: 1.0,
    topP: 0.9,
    node: "",
    gen: []
  };

  function computeDist(items, temp, topP) {
    let probs;
    if (temp <= 0.001) {
      let best = 0;
      for (let i = 1; i < items.length; i++) if (items[i].logit > items[best].logit) best = i;
      probs = items.map((_, i) => (i === best ? 1 : 0));
    } else {
      const scaled = items.map((d) => d.logit / temp);
      const m = Math.max(...scaled);
      const exps = scaled.map((s) => Math.exp(s - m));
      const sum = exps.reduce((a, b) => a + b, 0);
      probs = exps.map((e) => e / sum);
    }

    const sorted = items.map((d, i) => ({ ...d, raw: probs[i] })).sort((a, b) => b.raw - a.raw);
    let cum = 0;
    let keptSum = 0;
    sorted.forEach((d, idx) => {
      d.kept = (idx === 0 || cum < topP) && d.raw > 0;
      if (d.kept) {
        cum += d.raw;
        keptSum += d.raw;
      }
    });
    let entropy = 0;
    sorted.forEach((d) => {
      d.prob = d.kept ? d.raw / (keptSum || 1) : 0;
      if (d.prob > 1e-12) entropy -= d.prob * Math.log2(d.prob);
    });
    return { items: sorted, entropy, ppl: Math.pow(2, entropy) };
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function pick(item) {
    if (state.gen.length >= 4) return;
    state.gen.push(item.tok);
    state.node = item.next || state.node;
    render();
  }

  function render() {
    const sc = SCENARIOS[state.key];
    const items = sc.nodes[state.node] || sc.nodes[""];
    const dist = computeDist(items, state.temp, state.topP);
    const done = state.gen.length >= 4;

    const tabs = Object.entries(SCENARIOS)
      .map(
        ([k, obj]) =>
          `<button class="lab-tab ${k === state.key ? "is-active" : ""}" data-sc="${k}">${escapeHtml(obj.label)}</button>`
      )
      .join("");

    const genHtml = state.gen.map((t) => `<span class="gen-tok">${escapeHtml(t)}</span>`).join("");

    const bars = dist.items
      .map((d, i) => {
        const label = d.tok.replace(/\n/g, "↵");
        return `<div class="attn-bar-row ${d.kept ? "" : "is-pruned"}">
          <button class="tok-pick-btn" data-idx="${i}" title="Click to append this token">${escapeHtml(label)}</button>
          <div class="attn-track"><div class="attn-fill" style="width:${(d.prob * 100).toFixed(1)}%"></div></div>
          <span class="lab-mono" style="text-align:right;">${(d.prob * 100).toFixed(1)}%</span>
          <span class="attn-score">z=${d.logit.toFixed(1)}</span>
        </div>`;
      })
      .join("");

    let note = "Click any token bar to force a counterfactual continuation, or adjust τ and Top-p to see how decoding reshapes the exact same logits.";
    if (state.key === "instruction") {
      note = "Notice why pretraining isn't instruction following: on web text, an imperative prompt is often followed by question #2 of a worksheet rather than an answer. Click ↵↵Answer: to steer the same base model into answering.";
    } else if (state.key === "ethicist" || state.key === "scifi") {
      note = "Compare tabs 3a and 3b: without changing a single parameter, the narrative prefix flips the model between cautious oversight language and rogue-AI tropes—illustrating Shanahan's role-play framing.";
    }

    root.innerHTML = `
      <div class="lab-head">
        <span class="lab-title">Interactive Figure 2 · Autoregressive Decoding &amp; Base-Model Role-Play</span>
        <div class="lab-tabs">${tabs}</div>
      </div>
      <div class="lab-body">
        <div class="stream-box">${escapeHtml(sc.prompt)}${genHtml}<span class="stream-cursor"></span></div>

        <div class="lab-controls">
          <div class="lab-slider">
            <div class="lab-slider-head"><label for="nt2-temp">Temperature τ</label><span class="lab-mono">${state.temp.toFixed(2)}</span></div>
            <input id="nt2-temp" type="range" min="0" max="2" step="0.05" value="${state.temp}" />
          </div>
          <div class="lab-slider">
            <div class="lab-slider-head"><label for="nt2-topp">Top-p Nucleus</label><span class="lab-mono">${state.topP.toFixed(2)}</span></div>
            <input id="nt2-topp" type="range" min="0.2" max="1" step="0.05" value="${state.topP}" />
          </div>
          <div class="lab-tabs">
            <button class="lab-btn" id="nt2-sample" ${done ? "disabled" : ""}>Sample</button>
            <button class="lab-btn" id="nt2-greedy" ${done ? "disabled" : ""}>Greedy</button>
            <button class="lab-btn" id="nt2-reset">Reset</button>
          </div>
        </div>

        <div class="attn-bars" style="margin-top:0.9rem;">${bars}</div>

        <div class="lab-stat-row">
          <span>Entropy H(P): <span class="lab-mono">${dist.entropy.toFixed(2)} bits</span></span>
          <span>Perplexity 2^H: <span class="lab-mono">${dist.ppl.toFixed(2)}</span></span>
        </div>
        <p style="margin:0.65rem 0 0; font-size:0.84rem; color:var(--ink-muted);">${escapeHtml(note)}</p>
      </div>
    `;

    root.querySelectorAll("[data-sc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.key = btn.dataset.sc;
        state.node = "";
        state.gen = [];
        render();
      });
    });

    root.querySelector("#nt2-temp").addEventListener("input", (e) => {
      state.temp = parseFloat(e.target.value);
      render();
    });
    root.querySelector("#nt2-topp").addEventListener("input", (e) => {
      state.topP = parseFloat(e.target.value);
      render();
    });
    root.querySelector("#nt2-sample").addEventListener("click", () => {
      const r = Math.random();
      let acc = 0;
      for (const item of dist.items) {
        if (!item.kept) continue;
        acc += item.prob;
        if (r <= acc) return pick(item);
      }
      pick(dist.items[0]);
    });
    root.querySelector("#nt2-greedy").addEventListener("click", () => pick(dist.items[0]));
    root.querySelector("#nt2-reset").addEventListener("click", () => {
      state.node = "";
      state.gen = [];
      render();
    });
    root.querySelectorAll("[data-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.idx, 10);
        if (!done && dist.items[idx]) pick(dist.items[idx]);
      });
    });
  }

  render();
})();
