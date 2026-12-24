(async () => {
  const stage = document.querySelector("#visitor-globe");
  const fallbackCanvas = document.querySelector("#visitors canvas.earth-fallback");
  const spin = document.querySelector("#spin");
  const resetBtn = document.querySelector("#reset-globe");
  const list = document.querySelector("#countries");
  const totals = document.querySelector("#totals");

  if (!stage || !list || !totals) return;

  const EARTH_TEXTURE = "https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg";
  const EARTH_BUMP = "https://unpkg.com/three-globe/example/img/earth-topology.png";
  const INITIAL_POV = { lat: 23, lng: 115, altitude: 1.92 };
  const geo = window.APRLGeo;

  let world = null;
  let points = {};
  let rows = [];
  let markers = [];
  let active = null;
  let visible = true;
  let spinning = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let globe = null;
  let fallback = null;

  const names = new Intl.DisplayNames(["en"], { type: "region" });

  function countryAltitude(row) {
    if (!row.country || !geo) return 0.55;
    let extent = 0;
    function measure(coords) {
      if (typeof coords[0] === "number") {
        extent = Math.max(extent, geo.geoDistance(row.point, coords));
      } else {
        coords.forEach(measure);
      }
    }
    measure(row.country.geometry.coordinates);
    if (!extent) return 0.55;
    // Map angular radius (radians) to a comfortable globe.gl camera altitude.
    return Math.max(0.32, Math.min(1.55, Math.sin(Math.min(extent, Math.PI / 2)) * 2.6 + 0.18));
  }

  function syncRotation() {
    if (spin) spin.textContent = spinning ? "Pause rotation" : "Resume rotation";
    if (globe) {
      const controls = globe.controls();
      if (controls) {
        controls.autoRotate = Boolean(spinning && visible);
        controls.autoRotateSpeed = 0.5;
      }
    } else if (fallback) {
      fallback.setSpinning(spinning && visible);
    }
  }

  function setSpinning(on) {
    spinning = Boolean(on);
    syncRotation();
  }

  function markerObjects() {
    return markers
      .filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1])))
      .map(([lng, lat]) => ({ lng: Number(lng), lat: Number(lat) }));
  }

  function updateGlobeLayers() {
    if (globe) {
      globe.htmlElementsData(markerObjects());
      const activeRow = active ? rows.find((r) => r.id === active) : null;
      globe.polygonsData(activeRow?.country ? [activeRow.country] : []);
    } else if (fallback) {
      fallback.render();
    }
  }

  function select(id, { fly = false } = {}) {
    active = id;
    for (const button of list.children) {
      button.setAttribute("aria-pressed", String(button.dataset.id === id));
    }
    if (fly && id) {
      const row = rows.find((r) => r.id === id);
      if (row && row.point) {
        if (globe) {
          globe.pointOfView(
            { lat: row.point[1], lng: row.point[0], altitude: countryAltitude(row) },
            750
          );
        } else if (fallback) {
          fallback.focusCountry(row);
        }
      }
    }
    updateGlobeLayers();
  }

  function resetView() {
    select(null);
    if (globe) {
      globe.pointOfView(INITIAL_POV, 750);
    } else if (fallback) {
      fallback.reset();
    }
    setSpinning(true);
  }

  function init3DGlobe() {
    if (typeof window.Globe !== "function") return null;
    try {
      const isDark = document.body.classList.contains("theme-dark");
      const rect = stage.getBoundingClientRect();
      const initW = Math.round(rect.width) || 460;
      const initH = Math.round(rect.height) || 450;

      const g = window.Globe()(stage)
        .width(initW)
        .height(initH)
        .globeImageUrl(EARTH_TEXTURE)
        .bumpImageUrl(EARTH_BUMP)
        .backgroundColor("rgba(0,0,0,0)")
        .showAtmosphere(true)
        .atmosphereColor(isDark ? "#38bdf8" : "#0ea5e9")
        .atmosphereAltitude(0.18)
        .polygonCapColor(() => "rgba(73, 230, 199, 0.16)")
        .polygonSideColor(() => "rgba(73, 230, 199, 0.08)")
        .polygonStrokeColor(() => "#67f5dc")
        .polygonAltitude(0.004)
        .polygonsTransitionDuration(250)
        .htmlLat("lat")
        .htmlLng("lng")
        .htmlAltitude(0.008)
        .htmlElement(() => {
          const dot = document.createElement("span");
          dot.className = "globe-marker";
          dot.setAttribute("aria-hidden", "true");
          return dot;
        });

      const controls = g.controls();
      if (controls) {
        controls.enableZoom = true;
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.minDistance = 114;
        controls.maxDistance = 420;
        controls.zoomSpeed = 0.75;
        controls.autoRotate = Boolean(spinning && visible);
        controls.autoRotateSpeed = 0.5;
      }

      const resize = () => {
        const r = stage.getBoundingClientRect();
        const w = Math.round(r.width);
        const h = Math.round(r.height);
        if (w > 0 && h > 0) g.width(w).height(h);
      };
      resize();
      requestAnimationFrame(resize);
      setTimeout(resize, 150);
      g.pointOfView(INITIAL_POV, 0);

      if (typeof ResizeObserver !== "undefined") {
        new ResizeObserver(resize).observe(stage);
      } else {
        window.addEventListener("resize", resize);
      }

      // Pause auto-rotation when the user drags or zooms the globe.
      let pointerDown = null;
      stage.addEventListener("pointerdown", (e) => {
        pointerDown = [e.clientX, e.clientY];
      });
      stage.addEventListener("pointermove", (e) => {
        if (!pointerDown) return;
        const dx = e.clientX - pointerDown[0];
        const dy = e.clientY - pointerDown[1];
        if (dx * dx + dy * dy > 16) {
          pointerDown = null;
          setSpinning(false);
          if (active) select(null);
        }
      });
      const clearPointer = () => { pointerDown = null; };
      stage.addEventListener("pointerup", clearPointer);
      stage.addEventListener("pointercancel", clearPointer);
      stage.addEventListener("wheel", () => {
        setSpinning(false);
      }, { passive: true });

      return g;
    } catch {
      return null;
    }
  }

  function init2DFallback() {
    if (!fallbackCanvas || !geo || !world) return null;
    stage.hidden = true;
    fallbackCanvas.hidden = false;
    const ctx = fallbackCanvas.getContext("2d");
    const projection = geo.geoOrthographic().translate([450, 450]).scale(400);
    const path = geo.geoPath(projection, ctx);
    const grid = geo.geoGraticule10();
    function ocean(scale) {
      const sea = ctx.createRadialGradient(450 - 130 * scale, 450 - 210 * scale, 10 * scale, 450, 450, 405 * scale);
      sea.addColorStop(0, "#265587");
      sea.addColorStop(0.88, "#112c51");
      sea.addColorStop(1, "#295785");
      return sea;
    }
    const sea = ocean(1);
    let zoom = 1;
    let lon = INITIAL_POV.lng;
    let lat = INITIAL_POV.lat;
    let timer = null;

    function shape(data, fill, stroke) {
      ctx.beginPath();
      path(data);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }

    function draw() {
      projection.scale(400 * zoom).rotate([-lon, -lat]);
      ctx.clearRect(0, 0, 900, 900);
      ctx.shadowBlur = 34;
      ctx.shadowColor = "#53b5ff88";
      shape({ type: "Sphere" }, zoom === 1 ? sea : ocean(zoom), "#8fc9ff");
      ctx.shadowBlur = 0;
      shape(grid, null, "#a2d4ff32");
      shape(world, "#49759a", "#234769");
      for (const row of rows) {
        if (row.country) shape(row.country, row.id === active ? "#83dbdd" : "#6198bc", "#24496e");
      }
      for (const point of markers) {
        if (geo.geoDistance(point, [lon, lat]) > Math.PI / 2) continue;
        const [x, y] = projection(point);
        for (const [radius, color] of [[14, "#45ffdb55"], [9, "#07566d"], [6.5, "#49e6c7"], [3.5, "white"]]) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }
    }

    function pointer(e) {
      const rect = fallbackCanvas.getBoundingClientRect();
      return [(e.clientX - rect.left) * 900 / rect.width, (e.clientY - rect.top) * 900 / rect.height];
    }
    const onGlobe = ([x, y]) => Math.hypot(x - 450, y - 450) <= 400 * zoom;
    function follow([longitude, latitude], [px, py]) {
      const rad = Math.PI / 180;
      const phi = latitude * rad;
      const x = (px - 450) / (400 * zoom);
      const y = (450 - py) / (400 * zoom);
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const delta = Math.asin(Math.max(-1, Math.min(1, x / Math.cos(phi))));
      lon = longitude - delta / rad;
      const tilt = Math.atan2(Math.sin(phi), Math.cos(phi) * Math.cos(delta)) - Math.atan2(y, z);
      lat = Math.max(-90, Math.min(90, tilt / rad));
    }
    const pointers = new Map();
    const clampZoom = (value) => Math.max(1, Math.min(64, value));
    let gesture;
    function contacts() {
      const [a, b] = pointers.values();
      if (!b) return { center: a };
      return {
        center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        distance: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])),
      };
    }
    function beginGesture() {
      const { center, distance } = contacts();
      gesture = { anchor: projection.invert(center), distance, zoom };
    }
    fallbackCanvas.addEventListener("wheel", (e) => {
      const pos = pointer(e);
      if (!onGlobe(pos) || !e.deltaY || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? fallbackCanvas.clientHeight : 1);
      const next = clampZoom(zoom * Math.exp(-pixels * 0.0025));
      if (next === zoom) return;
      setSpinning(false);
      const anchor = projection.invert(pos);
      zoom = next;
      follow(anchor, pos);
      draw();
      if (pointers.size) beginGesture();
    }, { passive: false });
    fallbackCanvas.onpointerdown = (e) => {
      const pos = pointer(e);
      if (e.button !== 0 || pointers.size >= 2 || (!pointers.size && !onGlobe(pos))) return;
      fallbackCanvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, pos);
      beginGesture();
      setSpinning(false);
      select(null);
    };
    fallbackCanvas.onpointermove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, pointer(e));
      const { center, distance } = contacts();
      if (distance) zoom = clampZoom((gesture.zoom * distance) / gesture.distance);
      follow(gesture.anchor, center);
      draw();
    };
    fallbackCanvas.onpointerup = fallbackCanvas.onpointercancel = fallbackCanvas.onlostpointercapture = (e) => {
      if (pointers.delete(e.pointerId) && pointers.size) beginGesture();
    };

    return {
      render: draw,
      focusCountry(row) {
        [lon, lat] = row.point;
        let extent = 0;
        function measure(coords) {
          if (typeof coords[0] === "number") extent = Math.max(extent, geo.geoDistance(row.point, coords));
          else coords.forEach(measure);
        }
        if (row.country) measure(row.country.geometry.coordinates);
        zoom = extent ? Math.min(20, 1 / Math.sin(Math.min(extent, Math.PI / 2))) : 6;
        draw();
      },
      reset() {
        zoom = 1;
        lon = INITIAL_POV.lng;
        lat = INITIAL_POV.lat;
        draw();
      },
      setSpinning(on) {
        clearInterval(timer);
        if (on) timer = setInterval(() => { lon -= 0.2; draw(); }, 50);
      },
    };
  }

  async function refresh(result) {
    const payload = await result;
    const data = payload?.countries ?? payload;
    markers = payload?.markers ?? [];
    if (!data) throw Error("No visitor data");

    rows = Object.entries(data)
      .map(([id, count]) => {
        const [numeric, x, y] = points[id] || [];
        const country = numeric && world ? world.features.find((f) => f.id === numeric) : null;
        const point = country && geo ? geo.geoCentroid(country) : x == null ? null : [x, y];
        return { id, count: Number(count) || 0, country, point };
      })
      .sort((a, b) => b.count - a.count);

    const total = rows.reduce((sum, r) => sum + r.count, 0);
    const n = rows.filter((row) => row.point).length;
    totals.textContent =
      total.toLocaleString("en-US") +
      (total === 1 ? " visitor" : " visitors") +
      (n ? " across " + n + (n === 1 ? " country" : " countries") : "");

    list.replaceChildren();
    for (const row of rows) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.id = row.id;
      button.append(row.point ? names.of(row.id) : "Unknown");
      button.disabled = !row.point;
      const bar = document.createElement("i");
      bar.style.width = `${(100 * row.count) / (rows[0]?.count || 1)}%`;
      const value = document.createElement("b");
      value.textContent = row.count.toLocaleString("en-US");
      button.append(bar, value);
      button.onclick = () => {
        setSpinning(false);
        select(row.id, { fly: true });
      };
      list.append(button);
    }
    select(active);
  }

  try {
    const [atlas, pts] = await Promise.all([
      fetch("/countries-110m.json").then((r) => r.json()),
      fetch("/globe-points.json").then((r) => r.json()),
    ]);
    world = geo ? geo.feature(atlas, atlas.objects.countries) : null;
    points = pts;
    globe = init3DGlobe();
    if (!globe) {
      fallback = init2DFallback();
    }
    await refresh(window.aprlViews?.initial);
  } catch {
    totals.textContent = "Visitor totals temporarily unavailable.";
    if (!globe && !fallback) {
      if (spin) spin.hidden = true;
      if (resetBtn) resetBtn.hidden = true;
      return;
    }
  }

  window.addEventListener("focus", () => {
    if (window.aprlViews?.read) refresh(window.aprlViews.read()).catch(() => {});
  });

  if (spin) {
    spin.onclick = () => {
      if (!spinning) {
        select(null);
        if (globe) globe.pointOfView(INITIAL_POV, 650);
        else if (fallback) fallback.reset();
      }
      setSpinning(!spinning);
    };
  }
  if (resetBtn) {
    resetBtn.onclick = resetView;
  }

  const target = globe ? stage : fallbackCanvas;
  if (target && typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncRotation();
    }).observe(target);
  } else {
    syncRotation();
  }
})();
