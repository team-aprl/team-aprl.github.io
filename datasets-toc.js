(() => {
  const links = Array.from(document.querySelectorAll('.datasets-rail-list a[href^="#"]'));
  if (!links.length) return;

  const items = links
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const target = id ? document.getElementById(id) : null;
      return target ? { id, link, target } : null;
    })
    .filter(Boolean);

  if (!items.length) return;

  let activeId = "";
  let rafPending = false;

  const setActive = (id) => {
    if (!id || id === activeId) return;
    activeId = id;
    items.forEach((item) => {
      const match = item.id === id;
      item.link.classList.toggle("is-active", match);
      if (match) {
        item.link.setAttribute("aria-current", "location");
      } else {
        item.link.removeAttribute("aria-current");
      }
    });
  };

  const updateFromScroll = () => {
    rafPending = false;
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
    if (atBottom) {
      setActive(items[items.length - 1].id);
      return;
    }

    const offset = 150;
    let current = items[0].id;
    for (const item of items) {
      if (item.target.getBoundingClientRect().top <= offset) {
        current = item.id;
      } else {
        break;
      }
    }
    setActive(current);
  };

  const onScroll = () => {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(updateFromScroll);
  };

  links.forEach((link) => {
    link.addEventListener("click", () => {
      setActive(link.getAttribute("href").slice(1));
    });
  });

  window.addEventListener("scroll", onScroll, { passive: true, signal });
  window.addEventListener("resize", onScroll, { passive: true, signal });
  updateFromScroll();
})();
