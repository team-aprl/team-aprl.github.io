(() => {
  const STORAGE_KEY = "aprl-brand-preview";
  const HEX_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

  function normalizeHex(raw) {
    if (typeof raw !== "string") return null;
    const match = raw.trim().match(HEX_RE);
    return match ? `#${match[1].toLowerCase()}` : null;
  }

  function applyColor(hex) {
    if (hex) {
      document.documentElement.style.setProperty("--aprl-brand", hex);
    } else {
      document.documentElement.style.removeProperty("--aprl-brand");
    }
  }

  function safeRead() {
    try {
      return window.sessionStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function safeWrite(val) {
    try {
      if (val) {
        window.sessionStorage.setItem(STORAGE_KEY, val);
      } else {
        window.sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage access restrictions.
    }
  }

  const params = new URLSearchParams(window.location.search);
  const paramRaw = params.get("brand");
  if (paramRaw !== null) {
    if (paramRaw.trim().toLowerCase() === "reset") {
      safeWrite(null);
      applyColor(null);
    } else {
      const hex = normalizeHex(paramRaw);
      if (hex) {
        safeWrite(hex);
        applyColor(hex);
      }
    }
  } else {
    const saved = normalizeHex(safeRead() || "");
    if (saved) applyColor(saved);
  }

  window.aprlBrand = {
    set(raw) {
      const hex = normalizeHex(String(raw || ""));
      if (!hex) return false;
      safeWrite(hex);
      applyColor(hex);
      return true;
    },
    reset() {
      safeWrite(null);
      applyColor(null);
    },
    get() {
      return getComputedStyle(document.documentElement).getPropertyValue("--aprl-brand").trim();
    },
  };
})();
