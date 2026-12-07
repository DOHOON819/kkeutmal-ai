import test from "node:test";
import assert from "node:assert/strict";
import { chooseWord, createLexicon, initialForms, validateWord } from "../dist/engine.mjs";

const lexicon = createLexicon(["사과", "과일", "일기", "기차", "차례", "역사", "능력", "노래", "라면", "면도", "도마"], ["사과", "과일", "일기", "기차", "차례", "역사", "능력", "노래", "라면", "면도", "도마"]);

test("accepts Korean initial-sound transformations", () => {
  assert.deepEqual(initialForms("력"), ["력", "역"]);
  assert.deepEqual(initialForms("라"), ["라", "나"]);
  assert.deepEqual(initialForms("녀"), ["녀", "여"]);
  assert.deepEqual(initialForms("과"), ["과"]);
  assert.equal(validateWord("역사", "능력", new Set(["능력"]), lexicon).ok, true);
});

test("rejects invalid, repeated, unknown or incorrectly linked words", () => {
  assert.equal(validateWord("a", "사과", new Set(), lexicon).ok, false);
  assert.equal(validateWord("기차", "사과", new Set(), lexicon).ok, false);
  assert.equal(validateWord("과일", "사과", new Set(["과일"]), lexicon).ok, false);
  assert.equal(validateWord("과가가", "사과", new Set(), lexicon).ok, false);
  assert.equal(validateWord("과일", "사과", new Set(), lexicon).ok, true);
});

test("AI picks an unused valid continuation, or admits defeat", () => {
  const used = new Set(["사과"]);
  const chosen = chooseWord("사과", used, lexicon, () => 0.5);
  assert.equal(chosen, "과일");
  assert.equal(validateWord(chosen, "사과", used, lexicon).ok, true);
  used.add("과일");
  assert.equal(chooseWord("사과", used, lexicon, () => 0.5), null);
});

test("higher word-chain difficulty chooses a less forgiving continuation", () => {
  const words = ["사과", "과자", "과일", "자라", "자동", "자전", "자취", "일기"];
  const book = createLexicon(words, words);
  const used = new Set(["사과"]);
  assert.equal(chooseWord("사과", used, book, () => 0.5, 1), "과자");
  assert.equal(chooseWord("사과", used, book, () => 0.5, 15), "과일");
});

test("expert avoids a forced loss even when the trap allows fewer replies", () => {
  const words = ["사과", "과일", "과자", "일몰", "자두", "자라", "두부", "라면"];
  const book = createLexicon(words, ["과일"]);
  assert.equal(chooseWord("사과", new Set(["사과"]), book, () => 0.5, 15), "과자");
});

test("expert spots a winning move outside the common list", () => {
  const book = createLexicon(["사과", "과일", "일몰", "과녁"], ["과일"]);
  assert.equal(chooseWord("사과", new Set(["사과"]), book, () => 0.2, 15), "과녁");
});
