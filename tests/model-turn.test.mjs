import test from "node:test";
import assert from "node:assert/strict";
import {messages,parseTurn} from "../dist/model-turn.mjs";
const history=[["손으로 들고 다닐 수 있어?","응"]];
const has=w=>w==="우산";
test("model receives public answers and remaining turns",()=>{
  assert.match(messages(history,1,7)[1].content,/손으로 들고 다닐 수 있어\? → 응/);
  assert.match(messages(history,1,7)[1].content,/마지막/);
});
test("generated turns allow novel questions, reject repeats, and require a valid final guess",()=>{
  assert.equal(parseTurn("비가 올 때 주로 써?",history,4,has).kind,"generated");
  assert.equal(parseTurn(history[0][0],history,4,has),null);
  assert.equal(parseTurn("가나다순으로 앞이야?",history,4,has),null);
  assert.equal(parseTurn("비가 올 때 주로 써?",history,1,has),null);
  assert.equal(parseTurn("정답: 없는단어",history,1,has),null);
  assert.equal(parseTurn("정답: 우산",history,1,has).item.name,"우산");
});
