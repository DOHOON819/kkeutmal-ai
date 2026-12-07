import test from "node:test";
import assert from "node:assert/strict";
import { catalog, chooseQuestion, filterCandidates, interpretQuestion, pickSecret, questions } from "../dist/guess-engine.mjs";

test("all 15 difficulty levels provide a valid hidden word", () => {
  for (let level = 1; level <= 15; level++) {
    const item = pickSecret(level, () => 0.99);
    assert.ok(item && item.level <= level);
  }
  assert.ok(catalog.some((item) => item.level === 15));
});

test("user questions, direct guesses and unrecognized text are distinguished", () => {
  const apple = catalog.find((item) => item.name === "사과");
  assert.equal(interpretQuestion("과일이야?", apple).answer, true);
  assert.equal(interpretQuestion("동물이야?", apple).answer, false);
  assert.equal(interpretQuestion("동물이 아니야?", apple).answer, true);
  assert.equal(interpretQuestion("정답 사과", apple).correct, true);
  assert.equal(interpretQuestion("정답 바나나", apple).correct, false);
  assert.equal(interpretQuestion("영화 제목은 뭐야?", apple).understood, false);
});

test("AI uses yes/no answers to narrow candidates without seeing the secret", () => {
  const secret = catalog.find((item) => item.name === "사자");
  let candidates = [...catalog];
  const asked = new Set();
  let solved = false;
  for (let turn = 0; turn < 15; turn++) {
    const q = chooseQuestion(candidates, asked, 15);
    if (!q || candidates.length <= 2 || turn === 14) {
      if (candidates[0] === secret) { solved = true; break; }
      candidates = candidates.slice(1);
      continue;
    }
    assert.ok(questions.some((item) => item.id === q.id));
    asked.add(q.id);
    const before = candidates.length;
    candidates = filterCandidates(candidates, q, q.test(secret) ? "yes" : "no");
    assert.ok(candidates.includes(secret));
    assert.ok(candidates.length < before);
  }
  assert.equal(solved, true);
});

test("highest-level AI can infer each catalog answer within 15 turns", () => {
  for (const secret of catalog) {
    let candidates = [...catalog];
    const asked = new Set();
    let solved = false;
    for (let turn = 0; turn < 15; turn++) {
      const q = chooseQuestion(candidates, asked, 15);
      if (!q || candidates.length <= 2 || turn === 14) {
        if (candidates[0]?.name === secret.name) { solved = true; break; }
        candidates = candidates.slice(1);
      } else {
        asked.add(q.id);
        candidates = filterCandidates(candidates, q, q.test(secret) ? "yes" : "no");
      }
    }
    assert.equal(solved, true, `Could not guess ${secret.name}`);
  }
});
