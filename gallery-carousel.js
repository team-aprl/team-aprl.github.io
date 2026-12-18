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
    if (slides.length > 1) advanceCarousels.push(() => show(index + 1));
  });

  // A shared timer keeps every carousel on the same three-second cadence.
  if (advanceCarousels.length > 0) {
    window.setInterval(() => {
      if (document.hidden || document.body.classList.contains("lightbox-open")) return;
      advanceCarousels.forEach((advance) => advance());
    }, 3000);
  }

  // Year selector zone for filtering gallery sections while preserving deep links.
  const yearTabsContainer = document.querySelector(".gallery-year-tabs");
  const toolbarMeta = document.querySelector(".gallery-toolbar-meta");
  const yearGroups = Array.from(document.querySelectorAll(".gallery-year-group")).map((group) => {
    const heading = group.querySelector(".gallery-year-heading");
    const year = (group.dataset.galleryYear || (heading ? heading.textContent : "") || "").trim();
    const count = group.querySelectorAll(".gallery-grid > figure").length;
    return { group, year, count };
  }).filter((entry) => entry.year);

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

      yearGroups.forEach(({ group, year, count }) => {
        const visible = activeYear === "all" || year === activeYear;
        group.hidden = !visible;
        group.classList.toggle("is-first-visible", visible && !firstVisibleAssigned);
        if (visible && !firstVisibleAssigned) {
          firstVisibleAssigned = true;
        }
        if (visible && activeYear !== "all") {
          activeCount = count;
        }
      });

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
    applyYearFilter(initialYear, { updateUrl: false });

    window.addEventListener("hashchange", () => {
      const targetGroup = getHashTargetGroup();
      if (targetGroup && targetGroup.group.hidden) {
        applyYearFilter("all", { updateUrl: true });
      }
    });
  }
})();
