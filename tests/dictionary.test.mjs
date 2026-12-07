import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dictionaryQuestion,entries} from "../dist/dictionary-game.mjs";
const words=entries(JSON.parse(readFileSync(new URL("../dist/krdict.json",import.meta.url))),[]);
test("dictionary entries include playable nouns outside the original catalog",()=>{
  assert.ok(words.length>27000);
  for(const name of ["횡단보도","소화기","손목시계"]) {
    const target=words.find(x=>x.name===name);
    assert.ok(target.meaning);
    let pool=words, asked=new Set();
    while(pool.length>2) {
      const q=dictionaryQuestion(pool,asked,15);
      asked.add(q.id);
      const next=pool.filter(x=>q.test(x)===q.test(target));
      assert.ok(next.includes(target) && next.length<pool.length);
      pool=next;
    }
  }
});
