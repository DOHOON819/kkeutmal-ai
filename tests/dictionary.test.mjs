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
      if(!q) break; // No distinguishing clue; the UI proceeds to direct guesses.
      assert.doesNotMatch(q.text,/가나다순|보다 앞|보다 뒤/);
      asked.add(q.id);
      const next=pool.filter(x=>q.test(x)===q.test(target));
      assert.ok(next.includes(target) && next.length<pool.length);
      pool=next;
    }
    assert.ok(pool.includes(target) && pool.length < words.length);
  }
});

test("indistinguishable clues lead to a guess, never a dictionary-order question",()=>{
  const pool=["소금","설탕","후추"].map(name=>({name,topic:"음식"}));
  for(let level=1;level<=15;level++) assert.equal(dictionaryQuestion(pool,new Set(),level),null);
});
