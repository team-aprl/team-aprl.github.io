(() => {
  const carousels = document.querySelectorAll(".gallery-carousel");

  const advanceCarousels = [];

  carousels.forEach((carousel) => {
    const slides = Array.from(carousel.querySelectorAll(".gallery-carousel-slide"));
    const counter = carousel.querySelector(".gallery-carousel-count");
    const previous = carousel.querySelector(".gallery-carousel-prev");
    const next = carousel.querySelector(".gallery-carousel-next");
    if (slides.length === 0) return;

    let index = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));

    const show = (nextIndex) => {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle("is-active", slideIndex === index);
      });
      if (counter) counter.textContent = `${index + 1} / ${slides.length}`;
    };

    if (previous) previous.addEventListener("click", () => show(index - 1));
    if (next) next.addEventListener("click", () => show(index + 1));
    show(index);
    if (slides.length > 1) advanceCarousels.push({ carousel, advance: () => show(index + 1) });
  });

  // A shared timer keeps every carousel on the same three-second cadence.
  if (advanceCarousels.length > 0) {
    const timer = window.setInterval(() => {
      if (document.hidden || document.body.classList.contains("lightbox-open")) return;
      advanceCarousels.forEach(({ carousel, advance }) => {
        const yearGroup = carousel.closest(".gallery-year-group");
        if (yearGroup && (yearGroup.hidden || yearGroup.classList.contains("is-collapsed"))) return;
        advance();
      });
    }, 3000);
    signal.addEventListener("abort", () => clearInterval(timer));
  }

  // Year selector zone for filtering gallery sections while preserving deep links.
  const yearTabsContainer = document.querySelector(".gallery-year-tabs");
  const toolbarMeta = document.querySelector(".gallery-toolbar-meta");
  const collapseActions = document.querySelector(".gallery-collapse-actions");
  const collapseAllBtn = document.querySelector("[data-gallery-collapse-all]");
  const expandAllBtn = document.querySelector("[data-gallery-expand-all]");
  const yearGroups = Array.from(document.querySelectorAll(".gallery-year-group")).map((group) => {
    const heading = group.querySelector(".gallery-year-heading");
    const year = (group.dataset.galleryYear || (heading ? heading.textContent : "") || "").trim();
    const grid = group.querySelector(".gallery-grid");
    const count = grid.querySelectorAll(":scope > figure").length;
    if (count === 0) {
      const note = document.createElement("p");
      note.className = "gallery-empty";
      note.textContent = `No photos from ${year} yet.`;
      grid.appendChild(note);
    }
    return { group, heading, year, count };
  }).filter((entry) => entry.year);

  const setYearCollapsed = (entry, collapsed) => {
    entry.group.classList.toggle("is-collapsed", collapsed);
    if (entry.toggle) {
      entry.toggle.setAttribute("aria-expanded", String(!collapsed));
      entry.toggle.setAttribute("aria-label", `${collapsed ? "Expand" : "Collapse"} ${entry.year}`);
    }
    if (entry.chevron) {
      entry.chevron.textContent = collapsed ? "▸" : "▾";
    }
  };

  if (yearGroups.length > 0) {
    yearGroups.forEach((entry) => {
      if (!entry.heading) return;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "gallery-year-toggle";
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", `Collapse ${entry.year}`);

      const labelSpan = document.createElement("span");
      labelSpan.className = "gallery-year-label";
      labelSpan.textContent = entry.year;

      const chevron = document.createElement("span");
      chevron.className = "gallery-year-chevron";
      chevron.setAttribute("aria-hidden", "true");
      chevron.textContent = "▾";

      const countSpan = document.createElement("span");
      countSpan.className = "gallery-year-count";
      countSpan.textContent = `${entry.count} ${entry.count === 1 ? "moment" : "moments"}`;

      toggle.append(labelSpan, chevron, countSpan);
      entry.heading.textContent = "";
      entry.heading.appendChild(toggle);
      entry.toggle = toggle;
      entry.chevron = chevron;

      toggle.addEventListener("click", () => {
        setYearCollapsed(entry, !entry.group.classList.contains("is-collapsed"));
      });
    });

    if (collapseAllBtn) {
      collapseAllBtn.addEventListener("click", () => {
        yearGroups.forEach((entry) => setYearCollapsed(entry, true));
      });
    }
    if (expandAllBtn) {
      expandAllBtn.addEventListener("click", () => {
        yearGroups.forEach((entry) => setYearCollapsed(entry, false));
      });
    }
  }

  if (yearTabsContainer && yearGroups.length > 0) {
    const totalCount = yearGroups.reduce((sum, entry) => sum + entry.count, 0);
    const validYears = new Set(yearGroups.map((entry) => entry.year));
    const numericYears = yearGroups
      .map((entry) => entry.year)
      .filter((y) => /^\d+$/.test(y))
      .sort();
    const yearSpan = numericYears.length >= 2
      ? `${numericYears[0]}–${numericYears[numericYears.length - 1]}`
      : (numericYears[0] || "");

    const buildTab = (yearValue, label, count) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.dataset.galleryYearTab = yearValue;
      btn.setAttribute("aria-selected", "false");
      const labelSpan = document.createElement("span");
      labelSpan.textContent = label;
      const countSpan = document.createElement("span");
      countSpan.className = "gallery-tab-count";
      countSpan.textContent = String(count);
      btn.append(labelSpan, countSpan);
      return btn;
    };

    yearTabsContainer.innerHTML = "";
    yearTabsContainer.appendChild(buildTab("all", "All", totalCount));
    yearGroups.forEach(({ year, count }) => {
      yearTabsContainer.appendChild(buildTab(year, year, count));
    });

    const buttons = Array.from(yearTabsContainer.querySelectorAll("button[data-gallery-year-tab]"));

    const applyYearFilter = (selectedYear, { updateUrl = true } = {}) => {
      const activeYear = selectedYear !== "all" && validYears.has(selectedYear) ? selectedYear : "all";
      let firstVisibleAssigned = false;
      let activeCount = totalCount;

      yearGroups.forEach((entry) => {
        const { group, year, count } = entry;
        const visible = activeYear === "all" || year === activeYear;
        group.hidden = !visible;
        group.classList.toggle("is-first-visible", visible && !firstVisibleAssigned);
        if (visible && !firstVisibleAssigned) {
          firstVisibleAssigned = true;
        }
        if (visible && activeYear !== "all") {
          activeCount = count;
          setYearCollapsed(entry, false);
        }
      });

      if (collapseActions) {
        collapseActions.hidden = activeYear !== "all";
      }

      buttons.forEach((btn) => {
        const isActive = btn.dataset.galleryYearTab === activeYear;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      });

      if (toolbarMeta) {
        const noun = activeCount === 1 ? "moment" : "moments";
        if (activeYear === "all") {
          toolbarMeta.textContent = yearSpan ? `${totalCount} ${noun} · ${yearSpan}` : `${totalCount} ${noun}`;
        } else {
          toolbarMeta.textContent = `${activeCount} ${noun} in ${activeYear}`;
        }
      }

      if (updateUrl && window.history && window.history.replaceState) {
        const url = new URL(window.location.href);
        if (activeYear === "all") {
          url.searchParams.delete("year");
        } else {
          url.searchParams.set("year", activeYear);
        }
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    };

    yearTabsContainer.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-gallery-year-tab]");
      if (!btn) return;
      applyYearFilter(btn.dataset.galleryYearTab || "all", { updateUrl: true });
    });

    const getHashTargetGroup = () => {
      const rawHash = window.location.hash ? window.location.hash.slice(1) : "";
      if (!rawHash) return null;
      const target = document.getElementById(decodeURIComponent(rawHash));
      return target ? yearGroups.find(({ group }) => group === target || group.contains(target)) : null;
    };

    const hashGroup = getHashTargetGroup();
    const urlYear = new URLSearchParams(window.location.search).get("year") || "all";
    const initialYear = hashGroup ? "all" : (validYears.has(urlYear) ? urlYear : "all");
    const latestWithPhotos = yearGroups.find((entry) => entry.count > 0) || yearGroups[0];
    yearGroups.forEach((entry) => {
      const shouldExpand = entry === latestWithPhotos || entry === hashGroup;
      setYearCollapsed(entry, !shouldExpand);
    });
    applyYearFilter(initialYear, { updateUrl: false });

    window.addEventListener("hashchange", () => {
      const targetGroup = getHashTargetGroup();
      if (!targetGroup) return;
      if (targetGroup.group.hidden) {
        applyYearFilter("all", { updateUrl: true });
      }
      if (targetGroup.group.classList.contains("is-collapsed")) {
        setYearCollapsed(targetGroup, false);
      }
    }, { signal });
  }
})();
