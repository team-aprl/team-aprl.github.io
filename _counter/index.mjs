export default {
  async fetch(request, env) {
    const site = "https://team-aprl.github.io";
    const headers = {
      "Access-Control-Allow-Origin": site,
      "Cache-Control": "no-store"
    };
    const reject = status => new Response(null, { status, headers });
    const path = new URL(request.url).pathname;
    if (path !== "/api/views" && path !== "/api/count") return reject(404);
    const write = request.method === "POST";
    if (!write && request.method !== "GET") return reject(405);
    if (write && request.headers.get("Origin") !== site) return reject(403);
    try {
      const read = env.DB.prepare("SELECT country, views FROM totals");
      let result;
      if (write) {
        const code = request.cf?.country;
        const country = /^[A-Z]{2}$/.test(code) ? code : "ZZ";
        const increment = env.DB.prepare(
          "INSERT INTO totals(country,views) VALUES (?,1) ON CONFLICT(country) DO UPDATE SET views=views+1"
        ).bind(country);
        if (path === "/api/count") {
          await increment.run();
          return new Response(null, {status: 204, headers});
        }
        [, result] = await env.DB.batch([increment, read]);
      } else {
        result = await read.all();
      }
      return Response.json(Object.fromEntries(result.results.map(r => [r.country, r.views])), {headers});
    } catch {
      return reject(503);
    }
  }
};
