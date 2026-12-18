(function () {
  const header = document.querySelector(".site-header");
  const institution = document.querySelector(".institution-bar");
  const lab = document.querySelector(".lab-header");
  if (!header || !lab) return;

  function setHeaderMetrics() {
    const utilHeight = institution ? institution.offsetHeight : 0;
    const barHeight = lab.offsetHeight || 60;
    document.documentElement.style.setProperty("--sticky-utility-height", "0px");
    document.documentElement.style.setProperty("--sticky-nav-height", `${barHeight}px`);
    document.body.classList.toggle("header-scrolled", window.scrollY > utilHeight);
  }

  window.addEventListener("scroll", setHeaderMetrics, { passive: true });
  window.addEventListener("resize", setHeaderMetrics);
  setHeaderMetrics();
})();
