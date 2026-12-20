import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import worker from "./index.mjs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql","utf8"));
const DB = {
  prepare(sql) {
    const stmt = db.prepare(sql);
    return {
      bind: (...args) => () => stmt.run(...args.map(a => a instanceof ArrayBuffer ? new Uint8Array(a) : a)),
      all: () => ({ results: stmt.all() })
    };
  },
  batch(statements) {
    db.exec("BEGIN");
    try { statements.forEach(run => run()); db.exec("COMMIT"); }
    catch (error) { db.exec("ROLLBACK"); throw error; }
  }
};
const visit = (id, country, origin="https://team-aprl.github.io") => worker.fetch({
  url:"https://example.org/api/visitors", method:id?"POST":"GET", cf:{country},
  headers:new Headers({origin, "Content-Length":String(id?.length)}), text:async()=>id
},{DB});
const id = crypto.randomUUID();
assert.equal((await visit(id,"US","https://example.org")).status,403);
assert.equal((await visit("x".repeat(36),"US")).status,400);
assert.deepEqual(await (await visit()).json(),{});
assert.equal((await visit(id,"KR")).status,204);
await Promise.all(Array.from({length:10},()=>visit(id,"US")));
await visit(crypto.randomUUID(),"KR");
await visit(crypto.randomUUID(),"JP");
await visit(crypto.randomUUID(),undefined);
assert.deepEqual(await (await visit()).json(),{KR:2,JP:1,ZZ:1});
assert.equal(db.prepare("SELECT count(*) AS n FROM seen_browsers").get().n,4);
console.log("Unique browser, concurrent retries, changed country, invalid body and origin tests passed");
