(() => {
  if (window.__aprlContactCopyInit) return;
  window.__aprlContactCopyInit = true;

  const addresses = document.querySelectorAll(".contact-copy-address");
  if (!addresses.length) return;

  let toastEl = null;
  let hideTimer = null;

  function ensureToast() {
    if (toastEl) return toastEl;
    toastEl = document.createElement("div");
    toastEl.className = "contact-copy-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    toastEl.textContent = "copied!";
    document.body.appendChild(toastEl);
    return toastEl;
  }

  function showToast(x, y) {
    const toast = ensureToast();
    const clampedX = Math.max(40, Math.min(window.innerWidth - 40, x));
    const clampedY = Math.max(36, Math.min(window.innerHeight - 16, y));
    toast.style.left = `${clampedX}px`;
    toast.style.top = `${clampedY}px`;
    toast.classList.add("is-visible");

    if (hideTimer) {
      window.clearTimeout(hideTimer);
    }
    hideTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
      hideTimer = null;
    }, 1000);
  }

  function fallbackCopy(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return fallbackCopy(text);
      }
    }
    return fallbackCopy(text);
  }

  async function handleCopy(el, event) {
    if (event.type === "click") {
      const selected = window.getSelection ? window.getSelection().toString().trim() : "";
      if (selected) return;
    }

    const text = (el.dataset.copyAddress || el.textContent || "").trim();
    if (!text) return;

    await copyText(text);

    if (event.type === "click" && (event.clientX || event.clientY)) {
      showToast(event.clientX, event.clientY - 14);
    } else {
      const rect = el.getBoundingClientRect();
      showToast(rect.left + rect.width / 2, rect.top - 8);
    }
  }

  addresses.forEach((el) => {
    el.addEventListener("click", (event) => {
      const selected = window.getSelection ? window.getSelection().toString().trim() : "";
      if (selected) return;
      if (el.tagName === "A" && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) {
        event.preventDefault();
      }
      handleCopy(el, event);
    });
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleCopy(el, event);
      }
    });
  });
})();
