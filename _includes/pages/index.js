(() => {
  const list = document.querySelector("#home-news-list");
  if (!list) return;

  async function newsSource() {
    const cached = pages.get("/news.html");
    if (cached) return cached.main;
    const response = await fetch("news.html", { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return new DOMParser().parseFromString(await response.text(), "text/html");
  }
  newsSource()
    .then((doc) => {
      if (signal.aborted) return;
      const items = Array.from(doc.querySelectorAll("[data-home-reveal='true']")).slice(0, 10);
      list.replaceChildren(...items.map((item) => item.cloneNode(true)));
      window.aprlNewsLanguage?.applyCurrent();
    })
    .catch(() => {
      if (signal.aborted) return;
      list.innerHTML = '<li><p><a href="news.html">View all news</a></p></li>';
    });
})();

(() => {
  const grid = document.querySelector("#home-video-grid");
  const btn = document.querySelector(".home-video-toggle");
  if (!grid || !btn) return;
  const slots = grid.querySelectorAll(".video-slot");
  if (slots.length) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || signal.aborted) continue;
        observer.unobserve(target);
        target.replaceWith(target.frame);
      }
    }, { rootMargin: "300px 0px" });
    slots.forEach(slot => observer.observe(slot));
    signal.addEventListener("abort", () => observer.disconnect());
  }
  btn.addEventListener("click", () => {
    const expanded = !grid.classList.toggle("is-collapsed");
    btn.setAttribute("aria-expanded", String(expanded));
    btn.textContent = expanded ? "Show fewer videos" : "Show all 13 videos";
  });
})();
