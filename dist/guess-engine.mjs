// Each row is ordered from the most familiar to less familiar examples.
const groups = [
  ["animal", [
    ["강아지", "mammal pet four fur"], ["고양이", "mammal pet four fur"], ["사자", "mammal wild four fur"], ["호랑이", "mammal wild four fur"], ["토끼", "mammal pet four fur"],
    ["코끼리", "mammal wild four"], ["원숭이", "mammal wild fur"], ["돼지", "mammal farm four"], ["기린", "mammal wild four"], ["곰", "mammal wild four fur"],
    ["말", "mammal farm four fur"], ["고래", "mammal wild water"], ["돌고래", "mammal wild water"], ["캥거루", "mammal wild fur"], ["박쥐", "mammal wild fly fur"]
  ]],
  ["animal", [
    ["참새", "bird wild fly"], ["닭", "bird farm"], ["오리", "bird farm water fly"], ["펭귄", "bird wild water"], ["독수리", "bird wild fly"],
    ["비둘기", "bird wild fly"], ["까치", "bird wild fly"], ["부엉이", "bird wild fly"], ["앵무새", "bird pet fly"], ["타조", "bird wild"],
    ["거북이", "reptile pet water four"], ["개구리", "amphibian wild water four"], ["상어", "fish wild water"], ["문어", "wild water"], ["나비", "insect wild fly"]
  ]],
  ["food", [
    ["사과", "fruit sweet red"], ["바나나", "fruit sweet yellow"], ["딸기", "fruit sweet red"], ["수박", "fruit sweet green"], ["포도", "fruit sweet purple"],
    ["귤", "fruit sweet orange"], ["복숭아", "fruit sweet pink"], ["오렌지", "fruit sweet orange"], ["레몬", "fruit yellow"], ["배", "fruit sweet yellow"],
    ["참외", "fruit sweet yellow"], ["파인애플", "fruit sweet yellow"], ["망고", "fruit sweet yellow"], ["자두", "fruit sweet red"], ["키위", "fruit sweet green"]
  ]],
  ["food", [
    ["김밥", "korean grain"], ["피자", "grain"], ["라면", "hot grain"], ["치킨", "meat hot"], ["아이스크림", "sweet cold"],
    ["초콜릿", "sweet"], ["빵", "grain"], ["우유", "drink cold"], ["물", "drink liquid"], ["떡볶이", "korean hot grain spicy"],
    ["김치", "korean spicy vegetable"], ["된장찌개", "korean hot"], ["햄버거", "meat grain"], ["만두", "grain hot"], ["커피", "drink liquid"]
  ]],
  ["thing", [
    ["연필", "school small"], ["책", "school small"], ["지우개", "school small"], ["가방", "school"], ["우산", "portable"],
    ["핸드폰", "electronic small portable"], ["컴퓨터", "electronic"], ["텔레비전", "electronic"], ["시계", "small portable"], ["의자", "furniture"],
    ["책상", "furniture"], ["냉장고", "electronic"], ["안경", "small wearable"], ["모자", "wearable"], ["신발", "wearable"]
  ]],
  ["vehicle", [
    ["자동차", "road"], ["버스", "road public"], ["기차", "public"], ["자전거", "road"], ["비행기", "fly public"],
    ["선박", "water public"], ["택시", "road public"], ["지하철", "public"], ["오토바이", "road"], ["헬리콥터", "fly"],
    ["트럭", "road"], ["소방차", "road"], ["잠수함", "water"], ["로켓", "fly"], ["요트", "water"]
  ]],
  ["place", [
    ["학교", "building"], ["병원", "building"], ["공원", "outside"], ["도서관", "building"], ["동물원", "outside"],
    ["놀이터", "outside"], ["바다", "water outside"], ["산", "outside"], ["영화관", "building"], ["마트", "building"],
    ["식당", "building"], ["수영장", "water"], ["박물관", "building"], ["공항", "building"], ["우체국", "building"]
  ]],
  ["plant", [
    ["장미", "flower"], ["해바라기", "flower"], ["튤립", "flower"], ["민들레", "flower"], ["소나무", "tree"],
    ["단풍나무", "tree"], ["벚나무", "tree"], ["선인장", "cactus"], ["대나무", "tree"], ["은행나무", "tree"],
    ["무궁화", "flower"], ["국화", "flower"], ["연꽃", "flower water"], ["난초", "flower"], ["라벤더", "flower"]
  ]]
];

export const catalog = groups.flatMap(([category, entries]) => entries.map(([name, raw], index) => ({
  name,
  category,
  level: index + 1,
  tags: new Set([category, ...raw.split(" "), ...(["animal", "plant"].includes(category) ? ["alive"] : [])]),
})));

const tagged = (tag) => (item) => item.tags.has(tag);
export const questions = [
  { id: "mammal", text: "포유류야?", pattern: /포유류|포유동물/, test: tagged("mammal") },
  { id: "bird", text: "새야?", pattern: /새(?:야|인가|니|입니까|예요|종류)|조류/, test: tagged("bird") },
  { id: "fish", text: "물고기야?", pattern: /물고기|어류/, test: tagged("fish") },
  { id: "insect", text: "곤충이야?", pattern: /곤충|벌레/, test: tagged("insect") },
  { id: "animal", text: "동물이야?", pattern: /동물|짐승/, test: tagged("animal") },
  { id: "fruit", text: "과일이야?", pattern: /과일|과실/, test: tagged("fruit") },
  { id: "vegetable", text: "채소야?", pattern: /채소|야채/, test: tagged("vegetable") },
  { id: "drink", text: "마시는 거야?", pattern: /마시|음료|마실/, test: tagged("drink") },
  { id: "food", text: "먹을 수 있어?", pattern: /먹을|먹는|음식|식품|먹어|먹니/, test: tagged("food") },
  { id: "flower", text: "꽃이야?", pattern: /꽃|화초/, test: tagged("flower") },
  { id: "tree", text: "나무야?", pattern: /나무|수목/, test: tagged("tree") },
  { id: "plant", text: "식물이야?", pattern: /식물|풀(?:이야|인가)/, test: tagged("plant") },
  { id: "vehicle", text: "탈것이야?", pattern: /탈것|탈수있|교통수단|타는것|타는거|타고/, test: tagged("vehicle") },
  { id: "place", text: "장소야?", pattern: /장소|공간|곳이야|곳인가/, test: tagged("place") },
  { id: "thing", text: "물건이야?", pattern: /물건|사물|물체/, test: tagged("thing") },
  { id: "alive", text: "살아 있어?", pattern: /살아|생물|생명체|생명이있/, test: tagged("alive") },
  { id: "fly", text: "하늘을 날 수 있어?", pattern: /날수있|날아|하늘을날|비행할/, test: tagged("fly") },
  { id: "water", text: "물과 관련이 있어?", pattern: /물속|물에서|물에살|바다에서|물과관련|수중/, test: tagged("water") },
  { id: "pet", text: "집에서 기르는 동물이야?", pattern: /반려|애완|집에서기르|키울수있|집에서키우/, test: tagged("pet") },
  { id: "four", text: "다리가 네 개야?", pattern: /다리(?:가|는)?(?:네|4|넷)|네발|네다리|4발/, test: tagged("four") },
  { id: "fur", text: "털이 있어?", pattern: /털이|털은|털로/, test: tagged("fur") },
  { id: "sweet", text: "달콤한 맛이 나?", pattern: /달콤|단맛|달아|달달|달아요|단거|달니/, test: tagged("sweet") },
  { id: "hot", text: "보통 뜨겁게 먹어?", pattern: /뜨거|따뜻|따끈/, test: tagged("hot") },
  { id: "cold", text: "보통 차갑게 먹어?", pattern: /차갑|시원하|얼음|차가워/, test: tagged("cold") },
  { id: "red", text: "보통 빨간색이야?", pattern: /빨간|빨강|빨개|붉은|붉어|적색/, test: tagged("red") },
  { id: "yellow", text: "보통 노란색이야?", pattern: /노란|노랑|황색/, test: tagged("yellow") },
  { id: "green", text: "보통 초록색이야?", pattern: /초록|녹색|푸른색/, test: tagged("green") },
  { id: "electronic", text: "전기를 사용해?", pattern: /전기|전자|충전|배터리/, test: tagged("electronic") },
  { id: "wearable", text: "몸에 착용하는 거야?", pattern: /입는|신는|쓰는옷|착용|몸에걸/, test: tagged("wearable") },
  { id: "school", text: "학교에서 자주 써?", pattern: /학교에서(?:자주)?쓰|학용품|필기/, test: tagged("school") },
  { id: "building", text: "건물이야?", pattern: /건물|건축물|실내장소/, test: tagged("building") },
];

export function pickSecret(level, random = Math.random) {
  const difficulty = Math.max(1, Math.min(15, Number(level) || 1));
  const pool = catalog.filter((item) => item.level <= difficulty);
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

function compact(text) { return text.normalize("NFC").replace(/[\s?!.,:!~ㅋㅎ]+/gu, ""); }

export function interpretQuestion(input, secret) {
  const text = compact(input);
  if (!text) return { understood: false };
  const guessText = text.replace(/^정답(?:은|이|은요)?/, "").replace(/(?:이야|인가요|인가|맞아|맞지|니|야|임|입니다|예요)$/, "");
  const guessed = catalog.find((item) => item.name === guessText);
  if (guessed) return { understood: true, kind: "guess", correct: guessed.name === secret.name, answer: guessed.name === secret.name };
  const question = questions.find((item) => item.pattern.test(text));
  if (!question) return { understood: false };
  const negative = /아니|아닌|없어|없니|못해|못하|못날/.test(text);
  const result = question.test(secret);
  return { understood: true, kind: "question", answer: negative ? !result : result, questionId: question.id };
}

export function chooseQuestion(candidates, asked, level = 1) {
  const available = questions.filter((q) => !asked.has(q.id)).map((q) => {
    const yesCount = candidates.filter(q.test).length;
    return { ...q, yesCount, balance: Math.abs(candidates.length - yesCount * 2) };
  }).filter((q) => q.yesCount > 0 && q.yesCount < candidates.length).sort((a, b) => a.balance - b.balance);
  if (!available.length) return null;
  const difficulty = Math.max(1, Math.min(15, Number(level) || 1));
  // Higher levels favor questions that eliminate more candidates.
  const rank = Math.round((15 - difficulty) / 14 * Math.min(available.length - 1, 8));
  return available[rank];
}

export function filterCandidates(candidates, question, answer) {
  if (answer === "unknown") return candidates;
  return candidates.filter((item) => question.test(item) === (answer === "yes"));
}
