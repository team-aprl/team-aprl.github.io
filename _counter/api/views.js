import { get, put, BlobPreconditionFailedError } from "@vercel/blob";

const site = "https://team-aprl.github.io";
const key = "countries.json";

async function totals(country) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const current = await get(key, { access: "private", useCache: false });
    const data = current ? await new Response(current.stream).json() : {};
    if (!country) return data;
    data[country] = (data[country] || 0) + 1;
    try {
      await put(key, JSON.stringify(data), {
        access: "private", contentType: "application/json", addRandomSuffix: false,
        ...(current ? { allowOverwrite: true, ifMatch: current.blob.etag } : {})
      });
      return data;
    } catch (error) {
      if (current && !(error instanceof BlobPreconditionFailedError)) throw error;
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 150));
    }
  }
  throw Error("Write conflict");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", site);
  const record = req.method === "POST";
  if (!record && req.method !== "GET") return res.status(405).end();
  if (record && req.headers.origin !== site) return res.status(403).end();
  const code = req.headers["x-vercel-ip-country"];
  const country = /^[A-Z]{2}$/.test(code) ? code : "ZZ";
  try {
    res.json(await totals(record ? country : null));
  } catch {
    res.status(503).end();
  }
}
