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
      // Retire writes from cached pre-reset scripts.
      if (path === "/api/count" || (write && path === "/api/visitors")) return empty(204);
      const legacy = path === "/api/visitors" || path === "/api/views";
      if (path !== "/api/visitors/v2" && !legacy) return empty(404);
      if (legacy && write) return empty(405);
      if (write) {
        if (request.headers.get("Content-Length") !== "36") return empty(400);
        const id = await request.text();
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) return empty(400);
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
        const code = request.cf?.country;
        const country = /^[A-Z]{2}$/.test(code) ? code : "ZZ";
        // One D1 transaction. The digest table never includes country or time.
        const statements = [
          env.DB.prepare(
            "INSERT INTO visitor_totals(country, visitors) SELECT ?, 1 " +
            "WHERE NOT EXISTS (SELECT 1 FROM seen_browsers WHERE digest = ?) " +
            "ON CONFLICT(country) DO UPDATE SET visitors = visitors + 1"
          ).bind(country, digest)
        ];
        const city = request.cf?.city?.trim();
        if (country !== "ZZ" && city) {
          const region = request.cf.regionCode || request.cf.region || "";
          const {longitude, latitude} = request.cf;
          const valid = value => typeof value === "string" && value.trim() !== "";
          const located = valid(longitude) && valid(latitude) &&
            Math.abs(Number(longitude)) <= 180 && Math.abs(Number(latitude)) <= 90;
          // Keep one coarse marker per city, never per browser.
          const grid = value => located ? Math.round(Number(value) * 4) / 4 : null;
          statements.push(env.DB.prepare(
            "INSERT INTO city_totals(country,region,city,lon,lat,visitors) SELECT ?,?,?,?,?,1 " +
            "WHERE NOT EXISTS (SELECT 1 FROM seen_browsers WHERE digest = ?) " +
            "ON CONFLICT(country,region,city) DO UPDATE SET visitors = visitors + 1, " +
            "lon = COALESCE(lon, excluded.lon), lat = COALESCE(lat, excluded.lat)"
          ).bind(country, region, city, grid(longitude), grid(latitude), digest));
        }
        statements.push(env.DB.prepare("INSERT OR IGNORE INTO seen_browsers(digest) VALUES (?)").bind(digest));
        await env.DB.batch(statements);
        return empty(204);
      }
      const data = await env.DB.prepare("SELECT country, visitors FROM visitor_totals").all();
      const countries = Object.fromEntries(data.results.map(r => [r.country, r.visitors]));
      if (legacy) return Response.json(countries, {headers});
      const dots = await env.DB.prepare(
        "SELECT DISTINCT lon, lat FROM city_totals WHERE lon IS NOT NULL AND lat IS NOT NULL ORDER BY lon, lat"
      ).all();
      return Response.json({countries, markers: dots.results.map(r => [r.lon, r.lat])}, {headers});
    } catch {
      return empty(503);
    }
  }
};
