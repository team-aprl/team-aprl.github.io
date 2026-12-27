(() => {
  const filters = Array.from(document.querySelectorAll("[data-news-filter]"));
  const items = Array.from(document.querySelectorAll("[data-news-category]"));
  const count = document.querySelector("#news-filter-count");
  const validFilters = new Set(filters.map((button) => button.dataset.newsFilter));
  const yearHeadings = Array.from(document.querySelectorAll("[data-news-year]"));
  const categoryLabelsKo = {
    funding: "연구비",
    award: "수상",
    publication: "논문",
    people: "구성원",
    service: "학술봉사",
    event: "행사"
  };
  let activeCategory = "all";

  function newsLanguage() {
    return window.aprlNewsLanguage?.current === "ko" ? "ko" : "en";
  }

  function syncNewsYearCollapse(yearHeading) {
    const list = yearHeading.nextElementSibling;
    const toggle = yearHeading.querySelector("[data-news-year-toggle]");
    const collapsed = yearHeading.dataset.collapsed === "true";
    if (list) list.classList.toggle("is-collapsed", collapsed);
    if (toggle) {
      toggle.textContent = collapsed ? "▸" : "▾";
      const year = yearHeading.dataset.yearLabel;
      const label = newsLanguage() === "ko"
        ? `${year}년 ${collapsed ? "펼치기" : "접기"}`
        : `${collapsed ? "Expand" : "Collapse"} ${year}`;
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    }
  }

  filters.forEach((filter) => {
    const category = filter.dataset.newsFilter;
    const countEl = filter.querySelector(".news-tab-count");
    if (!countEl) return;
    const total = category === "all"
      ? items.length
      : items.filter((item) => item.dataset.newsCategory === category).length;
    countEl.textContent = String(total);
  });

  yearHeadings.forEach((yearHeading) => {
    const label = yearHeading.textContent.trim();
    yearHeading.dataset.yearLabel = label;
    yearHeading.textContent = "";
    const yearText = document.createElement("span");
    yearText.textContent = label;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.dataset.newsYearToggle = "";
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", `Collapse ${label}`);
    toggle.textContent = "▾";
    toggle.addEventListener("click", () => {
      yearHeading.dataset.collapsed = yearHeading.dataset.collapsed === "true" ? "false" : "true";
      syncNewsYearCollapse(yearHeading);
    });
    yearHeading.append(yearText, toggle);
    const summary = document.createElement("span");
    summary.className = "news-year-summary";
    filters.forEach((filter) => {
      const category = filter.dataset.newsFilter;
      if (category === "all") return;
      const total = yearHeading.nextElementSibling.querySelectorAll(`[data-news-category="${category}"]`).length;
      if (!total) return;
      const labelEl = filter.querySelector(".news-tab-label") || filter;
      const badge = document.createElement("span");
      badge.className = `news-tag tag-${category}`;
      badge.dataset.newsTextEn = `${labelEl.dataset.newsTextEn} ${total}`;
      badge.dataset.newsTextKo = `${labelEl.dataset.newsTextKo} ${total}`;
      badge.textContent = badge.dataset.newsTextEn;
      summary.append(badge);
    });
    yearHeading.append(summary);
    yearHeading.dataset.collapsed = "false";
  });

  function setAllNewsYearsCollapsed(collapsed) {
    yearHeadings.forEach((yearHeading) => {
      yearHeading.dataset.collapsed = collapsed ? "true" : "false";
      syncNewsYearCollapse(yearHeading);
    });
  }

  function applyNewsFilter(category) {
    activeCategory = category;
    let visible = 0;
    items.forEach((item) => {
      const matches = category === "all" || item.dataset.newsCategory === category;
      item.classList.toggle("is-hidden", !matches);
      if (matches) visible += 1;
    });

    yearHeadings.forEach((yearHeading) => {
      const list = yearHeading.nextElementSibling;
      const hasVisibleItems = list && list.querySelector("[data-news-category]:not(.is-hidden)");
      yearHeading.classList.toggle("is-hidden", !hasVisibleItems);
      if (list) list.classList.toggle("is-hidden", !hasVisibleItems);
      syncNewsYearCollapse(yearHeading);
    });

    filters.forEach((button) => {
      const active = button.dataset.newsFilter === category;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (count) {
      if (newsLanguage() === "ko") {
        count.textContent = category === "all"
          ? "APRL의 공지와 새로운 소식입니다."
          : `${categoryLabelsKo[category] || category} 소식 ${visible}건`;
      } else {
        count.textContent = category === "all"
          ? "APRL announcements and updates."
          : `${visible} ${category} update${visible === 1 ? "" : "s"}.`;
      }
    }
  }

  function updateNewsQuery(category) {
    const params = new URLSearchParams(window.location.search);
    if (category === "all") params.delete("category");
    else params.set("category", category);
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? "?" + query : ""}${window.location.hash}`);
  }

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.newsFilter;
      applyNewsFilter(category);
      updateNewsQuery(category);
    });
  });

  document.querySelector("[data-news-collapse-all]")?.addEventListener("click", () => setAllNewsYearsCollapsed(true));
  document.querySelector("[data-news-expand-all]")?.addEventListener("click", () => setAllNewsYearsCollapsed(false));

  window.addEventListener("aprl:news-language", () => applyNewsFilter(activeCategory), { signal });

  const initialCategory = new URLSearchParams(window.location.search).get("category");
  applyNewsFilter(validFilters.has(initialCategory) ? initialCategory : "all");
})();
