(() => {
  const live = location.origin === "https://team-aprl.github.io";
  const endpoint = "https://aprl-pageviews.vercel.app/api/views";
  const request = (method) => fetch(endpoint, {
    method, credentials: "omit", referrerPolicy: "no-referrer",
    keepalive: true, cache: "no-store"
  }).then(response => response.ok ? response.json() : null).catch(() => null);
  window.aprlViews = {
    initial: request(live ? "POST" : "GET"),
    read: () => request("GET")
  };
})();
