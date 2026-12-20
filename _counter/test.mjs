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
const visit = (id, country, origin="https://team-aprl.github.io",geo={}) => worker.fetch({
  url:"https://example.org/api/visitors/v2", method:id?"POST":"GET", cf:{country,...geo},
  headers:new Headers({origin, "Content-Length":String(id?.length)}), text:async()=>id
},{DB});
const id = crypto.randomUUID();
assert.equal((await visit(id,"US","https://example.org")).status,403);
assert.equal((await visit("x".repeat(36),"US")).status,400);
assert.deepEqual(await (await visit()).json(),{countries:{},markers:[]});
assert.equal((await visit(id,"KR")).status,204);
await Promise.all(Array.from({length:10},()=>visit(id,"US")));
await visit(crypto.randomUUID(),"KR");
await visit(crypto.randomUUID(),"JP");
await visit(crypto.randomUUID(),undefined);
assert.deepEqual(await (await visit()).json(),{countries:{KR:2,JP:1,ZZ:1},markers:[]});
assert.equal(db.prepare("SELECT count(*) AS n FROM seen_browsers").get().n,4);
console.log("Unique browser, concurrent retries, changed country, invalid body and origin tests passed");
const seoul = {city:"Seoul",regionCode:"11",longitude:"126.978",latitude:"37.566"};
const daegu = {city:"Daegu",regionCode:"27",longitude:"128.601",latitude:"35.872"};
const first = crypto.randomUUID();
for (const [key, geo] of [[first,seoul],[first,daegu],[crypto.randomUUID(),seoul],
  [crypto.randomUUID(),daegu],[crypto.randomUUID(),{city:"Busan",longitude:"",latitude:"0"}],
  [crypto.randomUUID(),{...seoul,city:null}]]) {
  assert.equal((await visit(key,"KR",undefined,geo)).status,204);
}
assert.deepEqual(await (await visit()).json(),{
  countries:{KR:7,JP:1,ZZ:1}, markers:[[127,37.5],[128.5,35.75]]
});
assert.equal(db.prepare("SELECT visitors FROM city_totals WHERE city='Seoul'").get().visitors,2);
assert.equal(db.prepare("SELECT visitors FROM city_totals WHERE city='Daegu'").get().visitors,1);
console.log("City aggregation, coarse markers, missing fields, duplicate visits and response privacy passed");
