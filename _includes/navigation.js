// Keep the shell only when the destination is already available from this build.
// Regular links still own direct visits, cache misses, deep links and modified clicks.
const nav = document.getElementById("primary-navigation");
const links = Array.from(nav.querySelectorAll("a[href]"));
const pages = new Map();
const pending = new Set();
const build = document.documentElement.dataset.build;
const expires = Date.now() + 10 * 60 * 1000;
let current = location.pathname;
let lifetime;

function controllerNames(style) {
  return style.dataset.scripts.split(" ").filter(Boolean);
}

function mount(style) {
  lifetime = new AbortController();
  for (const name of controllerNames(style)) controllers[name](lifetime.signal);
}

function snapshot(root) {
  const main = root.querySelector("main");
  const style = root.querySelector("#page-style");
  if (!main || main.querySelector("script") || style?.dataset.build !== build) return;
  if (!controllerNames(style).every(name => Object.prototype.hasOwnProperty.call(controllers, name))) return;
  return {
    main, style,
    activeLink: root.querySelector('#primary-navigation [aria-current="page"]')?.getAttribute("href"),
    title: root.querySelector("title").textContent,
    description: root.querySelector('meta[name="description"]').content
  };
}

// A template keeps unvisited pages inert, including their images, maps and videos.
async function warm(link) {
  const path = link.pathname;
  if (link.origin !== location.origin || pending.has(path) || pages.has(path)) return;
  pending.add(path);
  try {
    const response = await fetch(link.href, { priority: "low", mode: "same-origin" });
    if (!response.ok || response.redirected) return;
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    const page = snapshot(template.content);
    if (page) pages.set(path, page);
  } catch {
    // The link continues to work as a standard navigation.
  } finally {
    pending.delete(path);
  }
}

function show(page, path, fromHistory, keyboard = false) {
  lifetime.abort();
  current = path;
  // Scroll the old view before swapping. Reading scroll position after the swap
  // would force a full layout before filters can hide off-screen content.
  if (!fromHistory && window.scrollY) window.scrollTo({ top: 0, behavior: "instant" });
  const main = document.importNode(page.main, true);
  // Native lazy iframes still create browsing contexts when attached.
  // Reserve their original grid slots until the videos are near the viewport.
  if ("IntersectionObserver" in window) {
    main.querySelectorAll(".home-video-grid iframe").forEach(frame => {
      const slot = document.createElement("span");
      slot.className = "video-slot";
      frame.replaceWith(slot);
      slot.frame = frame;
    });
  }
  const style = page.style.cloneNode(true);
  document.getElementById("page-style").replaceWith(style);
  document.querySelector("main").replaceWith(main);
  document.documentElement.lang = style.dataset.lang;
  document.title = page.title;
  document.querySelector('meta[name="description"]').content = page.description;
  document.body.className = style.dataset.body;
  document.querySelector(".nav-toggle").setAttribute("aria-expanded", "false");
  document.querySelector(".site-search").reset();
  document.querySelector(".site-search-results").hidden = true;
  for (const link of links) {
    if (link.getAttribute("href") === page.activeLink) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  mount(style);
  if (keyboard) {
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }
}

function available(path) {
  if (Date.now() >= expires || document.querySelector("#visitors[data-started]") ||
      document.body.classList.contains("lightbox-open")) return;
  return pages.get(path);
}

const first = snapshot(document);
if (first) {
  const template = document.createElement("template");
  pages.set(current, {
    ...first, main: template.content.ownerDocument.importNode(first.main, true),
    style: first.style.cloneNode(true)
  });
}
mount(document.getElementById("page-style"));

nav.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin ||
      link.search || link.hash || link.pathname === current || event.defaultPrevented ||
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const page = available(link.pathname);
  if (!page) return;
  event.preventDefault();
  try {
    history.pushState(null, "", link.href);
    show(page, link.pathname, false, event.detail === 0);
  } catch {
    location.replace(link.href);
  }
});

window.addEventListener("popstate", () => {
  if (location.pathname === current) return;
  const page = available(location.pathname);
  if (!page) return location.reload();
  try {
    show(page, location.pathname, true);
  } catch {
    location.reload();
  }
});

const connection = navigator.connection;
if (!connection?.saveData && !["slow-2g", "2g"].includes(connection?.effectiveType)) {
  for (const link of links) {
    link.addEventListener("pointerenter", () => warm(link));
    link.addEventListener("focus", () => warm(link));
  }
  // After first paint, warm small HTML documents with limited concurrency.
  const queue = links.slice();
  async function drain() {
    while (queue.length && !document.hidden && Date.now() < expires) {
      await warm(queue.shift());
    }
  }
  requestAnimationFrame(() => setTimeout(() => {
    for (let i = 0; i < 3; i++) drain();
  }, 0));
}
