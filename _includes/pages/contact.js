const visitors = document.getElementById("visitors");

// Leave an active WebGL context to the browser's normal page lifecycle.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

async function startGlobe() {
  if (signal.aborted || visitors.hasAttribute("data-started")) return;
  visitors.dataset.started = "";
  try {
    await Promise.allSettled([
      loadScript("https://unpkg.com/globe.gl@2.35.1/dist/globe.gl.min.js"),
      loadScript("/geo.min.js"),
    ]);
    // The visitor script provides a 2D fallback if Globe.gl is unavailable.
    await loadScript("/visitor-globe.js?v=earth3d-20261224");
  } catch {
    document.getElementById("totals").textContent = "Visitor totals temporarily unavailable.";
  }
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    startGlobe();
  });
  observer.observe(visitors);
  signal.addEventListener("abort", () => observer.disconnect());
} else {
  startGlobe();
}
