export default {
  async fetch(request, env) {
    const site = "https://team-aprl.github.io";
    const headers = { "Access-Control-Allow-Origin": site, "Cache-Control": "no-store" };
    const empty = status => new Response(null, { status, headers });
    const path = new URL(request.url).pathname;
    const write = request.method === "POST";
    if (!write && request.method !== "GET") return empty(405);
    if (write && request.headers.get("Origin") !== site) return empty(403);
    try {
      // Cached clients can still display the old, frozen page-view totals.
      if (path === "/api/count") return empty(204);
      if (path === "/api/views") {
        const old = await env.DB.prepare("SELECT country, views FROM totals").all();
        return Response.json(Object.fromEntries(old.results.map(r => [r.country, r.views])), {headers});
      }
      if (path !== "/api/visitors") return empty(404);
      if (write) {
        if (request.headers.get("Content-Length") !== "36") return empty(400);
        const id = await request.text();
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) return empty(400);
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
        const code = request.cf?.country;
        const country = /^[A-Z]{2}$/.test(code) ? code : "ZZ";
        // One D1 transaction. The digest table never includes country or time.
        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO visitor_totals(country, visitors) SELECT ?, 1 " +
            "WHERE NOT EXISTS (SELECT 1 FROM seen_browsers WHERE digest = ?) " +
            "ON CONFLICT(country) DO UPDATE SET visitors = visitors + 1"
          ).bind(country, digest),
          env.DB.prepare("INSERT OR IGNORE INTO seen_browsers(digest) VALUES (?)").bind(digest)
        ]);
        return empty(204);
      }
      const data = await env.DB.prepare("SELECT country, visitors FROM visitor_totals").all();
      return Response.json(Object.fromEntries(data.results.map(r => [r.country, r.visitors])), {headers});
    } catch {
      return empty(503);
    }
  }
};
