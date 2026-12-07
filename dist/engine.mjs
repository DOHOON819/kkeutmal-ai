const HANGUL_START = 0xac00;
const VOWELS_TO_IEUNG = new Set([2, 6, 7, 12, 17, 20]);

export function initialForms(syllable) {
  if (!syllable || syllable.codePointAt(0) < HANGUL_START || syllable.codePointAt(0) > 0xd7a3) return [syllable];
  const code = syllable.codePointAt(0) - HANGUL_START;
  const initial = Math.floor(code / 588);
  const vowel = Math.floor((code % 588) / 28);
  let replacement = null;
  if (initial === 5) replacement = VOWELS_TO_IEUNG.has(vowel) ? 11 : 2;
  else if (initial === 2 && VOWELS_TO_IEUNG.has(vowel)) replacement = 11;
  return replacement === null ? [syllable] : [syllable, String.fromCodePoint(HANGUL_START + replacement * 588 + (code % 588))];
}

export function createLexicon(all, common) {
  const dictionary = new Set(all.filter((word) => /^[가-힣]{2,12}$/.test(word)));
  const commonWords = common.filter((word) => dictionary.has(word));
  const index = (words) => {
    const map = new Map();
    for (const word of words) {
      const key = word[0];
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(word);
    }
    return map;
  };
  return { dictionary, commonWords, allByStart: index(dictionary), commonByStart: index(commonWords) };
}

export function validateWord(raw, previous, used, lexicon) {
  const word = raw.normalize("NFC").trim();
  if (!/^[가-힣]{2,12}$/.test(word)) return { ok: false, error: "한글로 두 글자 이상 입력해 줘." };
  if (previous && !initialForms(previous.at(-1)).includes(word[0])) {
    return { ok: false, error: `'${initialForms(previous.at(-1)).join("' 또는 '")}'으로 시작해야 해!` };
  }
  if (used.has(word)) return { ok: false, error: "이미 나온 단어야. 다른 단어를 골라 줘!" };
  if (!lexicon.dictionary.has(word)) return { ok: false, error: "단어 목록에서 찾지 못했어. 다른 낱말로 해 볼까?" };
  return { ok: true, word };
}

function available(index, last, used) {
  return initialForms(last).flatMap((initial) => index.get(initial) || []).filter((word) => !used.has(word));
}

// Words with the same first and last syllables have identical tactical effects.
function tacticalMove(previous, used, book, random, level) {
  const options = available(book.allByStart, previous.at(-1), used);
  const counts = new Map(), forms = new Map(), replyGroups = new Map();
  const starts = end => {
    if (!forms.has(end)) forms.set(end, initialForms(end));
    return forms.get(end);
  };
  const mobility = end => {
    if (!counts.has(end)) {
      let n = starts(end).reduce((sum, s) => sum + (book.allByStart.get(s)?.length || 0), 0);
      for (const w of used) if (book.dictionary.has(w) && starts(end).includes(w[0])) n--;
      counts.set(end, n);
    }
    return counts.get(end);
  };
  const groups = new Map();
  for (const w of options) {
    const key = w[0] + w.at(-1);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  const ranked = [];
  for (const words of groups.values()) {
    const w = words[0], end = w.at(-1);
    if (!replyGroups.has(end)) {
      const edges = new Map();
      for (const r of available(book.allByStart, end, used)) {
        const k = r[0] + r.at(-1);
        edges.set(k, (edges.get(k) || 0) + 1);
      }
      replyGroups.set(end, edges);
    }
    let worst = Infinity;
    for (const [edge, n] of replyGroups.get(end)) {
      if (edge === w[0] + end && n === 1) continue; // our word is spent
      const allowed = starts(edge[1]);
      const left = mobility(edge[1]) - Number(allowed.includes(w[0])) - Number(allowed.includes(edge[0]));
      worst = Math.min(worst, left);
      if (!worst) break;
    }
    const replies = mobility(end) - Number(starts(end).includes(w[0]));
    const score = worst === Infinity ? 1e6 : (worst ? Math.log2(1 + worst) : -1000) - Math.log2(1 + replies) * 0.8;
    ranked.push({words, score: score + random() * 0.001});
  }
  ranked.sort((a,b) => b.score - a.score);
  if (!ranked.length) return null;
  const pool = ranked[Math.floor(random() * Math.min(ranked.length, 16 - level))].words;
  return pool[Math.floor(random() * pool.length)];
}

export function chooseWord(previous, used, lexicon, random = Math.random, level = 1) {
  if (!previous) {
    const opening = ["사과", "기차", "바다", "학교", "나비", "토끼"].filter((word) => lexicon.dictionary.has(word) && !used.has(word));
    return opening.length ? opening[Math.floor(random() * opening.length)] : null;
  }
  if (level >= 10) return tacticalMove(previous, used, lexicon, random, Math.min(15, Math.floor(level)));
  const familiar = available(lexicon.commonByStart, previous.at(-1), used);
  const candidates = familiar.length ? familiar : available(lexicon.allByStart, previous.at(-1), used);
  if (!candidates.length) return null;

  // Consider a sample of legal moves, then favor moves that limit the next reply.
  const shuffled = candidates.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const strength = Math.max(1, Math.min(15, Number(level) || 1));
  const sample = shuffled.slice(0, 15 + strength * 5);
  const scored = sample.map((word) => {
    const nextUsed = new Set(used);
    nextUsed.add(word);
    const replies = available(lexicon.commonByStart, word.at(-1), nextUsed);
    // A move with no common response can be too obscure; check the full list too.
    const fullCount = replies.length ? replies.length : available(lexicon.allByStart, word.at(-1), nextUsed).length;
    return { word, score: Math.log2(fullCount + 1) + random() * 0.3 };
  });
  scored.sort((a, b) => a.score - b.score);
  // Level 1 leaves many familiar continuations; level 15 aims for the fewest.
  const rank = Math.round((15 - strength) / 14 * (scored.length - 1));
  return scored[rank].word;
}
