(function () {
  const shell = document.querySelector(".book-shell");
  const toggleBtn = document.getElementById("sidebar-toggle");
  const backdrop = document.getElementById("sidebar-backdrop");
  const themeBtn = document.getElementById("theme-toggle");
  const searchInput = document.getElementById("sidebar-search");

  function isMobile() {
    return window.matchMedia("(max-width: 860px)").matches;
  }

  if (toggleBtn && shell) {
    toggleBtn.addEventListener("click", () => {
      if (isMobile()) {
        const open = shell.classList.toggle("sidebar-open");
        if (backdrop) backdrop.hidden = !open;
      } else {
        shell.classList.toggle("sidebar-collapsed");
      }
    });
  }

  if (backdrop && shell) {
    backdrop.addEventListener("click", () => {
      shell.classList.remove("sidebar-open");
      backdrop.hidden = true;
    });
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("ea-theme", next);
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      document.querySelectorAll(".nav-part").forEach((part) => {
        let anyVisible = false;
        part.querySelectorAll(".nav-item").forEach((item) => {
          const match = !q || (item.dataset.search || "").includes(q);
          item.hidden = !match;
          if (match) anyVisible = true;
        });
        part.hidden = !anyVisible;
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== searchInput && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }
})();
