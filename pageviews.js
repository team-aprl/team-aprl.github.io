(() => {
  const live = location.origin === "https://team-aprl.github.io";
  const api = "https://aprl-pageviews.gskim-webbooks-gateway.workers.dev/api/";
  const request = (path, method) => fetch(api + path, {
    method, credentials: "omit", referrerPolicy: "no-referrer",
    keepalive: true, cache: "no-store"
  }).then(response => response.status === 200 ? response.json() : null).catch(() => null);

  if (location.pathname === "/contact.html") {
    window.aprlViews = {
      initial: request("views", live ? "POST" : "GET"),
      read: () => request("views", "GET")
    };
  } else if (live) {
    request("count", "POST");
  }
})();
