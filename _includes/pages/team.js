(() => {
  function revealHashTarget() {
    const rawHash = window.location.hash;
    if (!rawHash || rawHash.length <= 1) return;
    let id = "";
    try {
      id = decodeURIComponent(rawHash.slice(1));
    } catch {
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    let opened = false;
    let node = target.parentElement;
    while (node) {
      if (node.tagName === "DETAILS" && !node.open) {
        node.open = true;
        opened = true;
      }
      node = node.parentElement;
    }
    if (opened || id === "ugrp-2026-dori") {
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
  }
  window.addEventListener("hashchange", revealHashTarget, { signal });
  window.addEventListener("pageshow", revealHashTarget, { signal });
  revealHashTarget();
})();
