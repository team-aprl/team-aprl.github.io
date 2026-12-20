import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import worker from "./index.mjs";
const db=new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql","utf8"));
const DB={
 prepare(sql){
  const stmt=db.prepare(sql);
  return {bind:code=>({run:()=>stmt.run(code)}),all:()=>({results:stmt.all()})};
 },
 batch([increment,read]){return [increment.run(),read.all()]}
};
const visit=(method,country,origin="https://team-aprl.github.io",path="views")=>worker.fetch({
 url:"https://example.org/api/"+path,method,cf:{country},headers:new Headers({origin})
},{DB});
assert.equal((await visit("POST","US","https://example.org")).status,403);
assert.deepEqual(await (await visit("GET")).json(),{});
await Promise.all(["KR","KR","GB","JP",undefined,"192.0.2.4"].map(c=>visit("POST",c)));
assert.deepEqual(await (await visit("GET")).json(),{KR:2,GB:1,JP:1,ZZ:2});
assert.equal((await visit("POST","KR",undefined,"count")).status,204);
assert.equal((await (await visit("GET")).json()).KR,3);
console.log("Worker SQL, country-only storage, GET, POST and origin tests passed");
