(() => {
  const api = "https://aprl-pageviews.gskim-webbooks-gateway.workers.dev/api/visitors/v2";
  const options = { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" };
  const key = "aprl.browser.v2";
  const read = () => fetch(api, options).then(r => r.ok ? r.json() : null).catch(() => null);

  async function record() {
    if (localStorage.getItem(key + ".counted")) return;
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(key, id);
    }
    const response = await fetch(api, {
      ...options, method: "POST", body: id, keepalive: true, signal: AbortSignal.timeout(10000)
    });
    if (response.status === 204) localStorage.setItem(key + ".counted", "1");
  }

  async function register() {
    if (location.origin !== "https://team-aprl.github.io") return;
    try {
      if (navigator.locks) await navigator.locks.request(key, record);
      else await record();
    } catch {
      // Storage blocked: skip. Network failure: retry the same ID next load.
    }
  }
  const ready = register();
  // Contact can open without a document load. Only read totals when the globe starts.
  window.aprlViews = { get initial() { return ready.then(read); }, read };
})();
