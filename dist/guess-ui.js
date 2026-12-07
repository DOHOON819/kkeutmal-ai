import { catalog, interpretQuestion } from "./guess-engine.mjs";
import { entries } from "./dictionary-game.mjs";
import { modelTurn } from "./model-turn.mjs";
let dictionary, byName, loading;

const $ = (id) => document.getElementById(id);
const tabs = [...document.querySelectorAll("[data-game]")];
const select = $("level-select");
const perGameLevel = { chain: 1, twenty: 1, fifteen: 1 };
let game = "chain";
let mode = "player";
let state;
let sealedAnswer = "";

for (let level = 1; level <= 15; level++) {
  const option = document.createElement("option");
  option.value = String(level);
  option.textContent = `${level}단계${level === 1 ? " · 쉬움" : level === 15 ? " · 최고" : ""}`;
  select.append(option);
}

function addLog(speaker, text) {
  const row = document.createElement("div");
  row.className = `guess-message ${speaker === "나" ? "mine" : "bot"}`;
  const label = document.createElement("span");
  label.textContent = speaker;
  const bubble = document.createElement("p");
  bubble.textContent = text;
  row.append(label, bubble);
  $("guess-log").append(row);
  $("guess-log").scrollTop = $("guess-log").scrollHeight;
}

function remaining() { return Math.max(0, state.limit - state.turns); }

function render() {
  $("remaining-count").textContent = String(remaining());
  $("question-input").disabled = state.over;
  $("question-send").disabled = state.over;
  $("show-answer").disabled = state.over;
  for (const button of document.querySelectorAll("[data-answer]")) button.disabled = state.over || !state.pending;
}

function complete(message, won) {
  state.over = true;
  $("guess-status").textContent = won ? "정답을 찾았어! 🎉" : "이번 판은 여기까지!";
  $("guess-description").textContent = mode === "ai" && !won ? message + " 정답: " + sealedAnswer : message;
  render();
}

async function nextAiQuestion() {
  if (state.over || state.busy || state.pending) return;
  $("model-retry").hidden = true;
  if (!remaining()) return complete("질문 횟수를 모두 썼어. 네가 이겼어!", false);
  const round=state, active=()=>round===state && game!=="chain" && mode==="ai";
  round.busy=true;
  render();
  $("ai-feedback").textContent="AI가 다음 질문을 생각 중이야…";
  try {
    const turn=await modelTurn(round.history,remaining(),perGameLevel[game],w=>byName.has(w),
      msg=>{if(active()) $("ai-feedback").textContent=msg});
    if(!active()) return;
    state.pending=turn;
    addLog("AI",turn.text);
    $("ai-feedback").textContent="네 비밀 단어를 기준으로 답해 줘.";
  } catch(e) {
    if(active()) {
      $("ai-feedback").textContent="AI 준비 또는 생성 실패: "+e.message;
      $("model-retry").hidden=false;
    }
  } finally {round.busy=false;if(active()) render();}
}
$("model-retry").addEventListener("click",nextAiQuestion);

async function startGuess() {
  $("model-retry").hidden = true;
  if (!dictionary) {
    $("guess-status").textContent = "국어사전 명사를 불러오는 중…";
    for (const id of ["player-controls","ai-controls","secret-form","guess-log"]) $(id).hidden = true;
    try {
      loading ||= fetch("./krdict.json").then(r=>{if(!r.ok) throw Error(); return r.json()}).then(rows=>{
        dictionary = entries(rows,catalog);
        byName = new Map(dictionary.map(x=>[x.name,x]));
      });
      await loading;
    } catch {
      loading = null;
      $("guess-status").textContent = "사전을 불러오지 못했어. 다시 하기를 눌러 줘.";
      return;
    }
    if(game === "chain") return;
  }
  const limit = game === "fifteen" ? 15 : 20;
  const pool = dictionary.filter(x=>x.level<=perGameLevel[game]);
  state = { limit, turns: 0, over: false, secret: pool[Math.floor(Math.random()*pool.length)], history:[], pending: null };
  $("guess-log").replaceChildren();
  sealedAnswer = "";
  $("secret-input").value = "";
  $("secret-form").hidden = mode !== "ai";
  $("guess-log").hidden = mode === "ai";
  $("question-input").value = "";
  $("question-feedback").textContent = "예·아니요로 답할 수 있는 질문을 해 줘.";
  $("guess-title").replaceChildren(document.createTextNode(game === "fifteen" ? "15고개 " : "스무고개 "), Object.assign(document.createElement("span"), { textContent: "한 판" }));
  $("player-controls").hidden = mode !== "player";
  $("ai-controls").hidden = true;
  $("mode-player").classList.toggle("active", mode === "player");
  $("mode-ai").classList.toggle("active", mode === "ai");
  $("mode-player").setAttribute("aria-pressed", String(mode === "player"));
  $("mode-ai").setAttribute("aria-pressed", String(mode === "ai"));
  if (mode === "player") {
    $("guess-status").textContent = "질문해서 정답을 찾아봐!";
    $("guess-description").textContent = `AI가 비밀 단어를 골랐어. ${limit}번 안에 맞혀 봐.`;
    addLog("AI", "사전에서 명사를 골랐어. ‘뜻풀이 힌트’도 물어볼 수 있어!");
  } else {
    $("guess-status").textContent = "네가 정한 단어를 맞혀 볼게!";
    $("guess-description").textContent = "시작하면 처음 한 번 약 1GB의 무료 AI 모델을 받아. Wi-Fi와 WebGPU 지원 브라우저가 필요해. 정답은 모델에 전달하지 않아.";
  }
  render();
}

$("secret-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (game === "chain" || mode !== "ai" || sealedAnswer) return;
  const word = $("secret-input").value.trim().normalize("NFC");
  if (!word) {
    $("guess-description").textContent = "먼저 비밀 단어를 한 글자 이상 적어 줘.";
    $("secret-input").focus();
    return;
  }
  if (!byName.has(word)) {
    $("guess-description").textContent = "이 사전의 한글 명사에서 찾지 못했어. 다른 단어를 적어 줘.";
    return;
  }
  sealedAnswer = word;
  $("secret-input").value = "";
  $("secret-form").hidden = true;
  $("guess-description").textContent = "비밀 단어를 정했어. 이제 질문에 답해 줘!";
  $("guess-log").hidden = false;
  $("ai-controls").hidden = false;
  nextAiQuestion();
});

function setGame(next) {
  game = next;
  for (const tab of tabs) {
    const active = tab.dataset.game === game;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
  }
  $("chain-game").hidden = game !== "chain";
  $("guess-game").hidden = game === "chain";
  select.value = String(perGameLevel[game]);
  if (game !== "chain") startGuess();
}

for (const tab of tabs) tab.addEventListener("click", () => setGame(tab.dataset.game));
select.addEventListener("change", () => {
  perGameLevel[game] = Number(select.value);
  window.dispatchEvent(new CustomEvent("game-level-change", { detail: { game, level: perGameLevel[game] } }));
  if (game !== "chain") startGuess();
});
$("guess-restart").addEventListener("click", startGuess);
$("mode-player").addEventListener("click", () => { if (mode !== "player") { mode = "player"; startGuess(); } });
$("mode-ai").addEventListener("click", () => { if (mode !== "ai") { mode = "ai"; startGuess(); } });

$("question-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state || state.over || mode !== "player") return;
  const text = $("question-input").value.trim();
  if (!text) return;
  if (!text.startsWith("정답") && /뜻풀이|뜻이 뭐|힌트|몇\s*글자|첫\s*글자/.test(text)) {
    addLog("AI", /몇\s*글자/.test(text) ? `${state.secret.name.length}글자야.` :
      /첫\s*글자/.test(text) ? `‘${state.secret.name[0]}’로 시작해.` :
      state.secret.meaning.replaceAll(state.secret.name,"○○"));
    $("question-input").value = "";
    return;
  }
  const guess = text.replace(/^정답\s*[:：]?\s*/, "").trim().normalize("NFC");
  const result = byName.has(guess) || /^정답/.test(text)
    ? { understood:true, kind:"guess", correct:guess===state.secret.name, answer:guess===state.secret.name }
    : interpretQuestion(text,state.secret);
  if (result.kind==="question" && !state.secret.tags.size) {
    $("question-feedback").textContent = "이 단어는 그 속성을 확인하기 어려워. 뜻풀이 힌트를 써 봐!";
    return;
  }
  if (!result.understood) {
    $("question-feedback").textContent = "그 질문은 아직 잘 모르겠어. 아래 예시처럼 물어봐 줘!";
    return;
  }
  state.turns++;
  $("question-input").value = "";
  $("question-feedback").textContent = "예·아니요로 답할 수 있는 질문을 해 줘.";
  addLog("나", text);
  addLog("AI", result.kind === "guess" && result.correct ? "정답이야! 딱 맞혔네!" : result.answer ? "응, 맞아!" : "아니야!");
  if (result.kind === "guess" && result.correct) complete(`정답은 '${state.secret.name}'!`, true);
  else if (!remaining()) complete(`정답은 '${state.secret.name}'이었어.`, false);
  render();
});

$("show-answer").addEventListener("click", () => {
  if (!state || state.over || mode !== "player") return;
  addLog("AI", `정답은 '${state.secret.name}'이었어!`);
  complete(`정답은 '${state.secret.name}'이었어.`, false);
});

for (const button of document.querySelectorAll("[data-answer]")) {
  button.addEventListener("click", () => {
    if (!state || state.over || mode !== "ai" || !state.pending) return;
    const answer = button.dataset.answer;
    if (state.pending.kind === "guess" && answer !== "unknown" &&
        (answer === "yes") !== (state.pending.item.name === sealedAnswer)) {
      $("ai-feedback").textContent = "적어 둔 정답과 비교해서 다시 답해 줘.";
      return;
    }
    state.turns++;
    state.history.push([state.pending.text, {yes:"응",no:"아니",unknown:"모르겠어"}[answer]]);
    addLog("나", answer === "yes" ? "응, 맞아" : answer === "no" ? "아니야" : "모르겠어");
    if (state.pending.kind === "guess") {
      if (answer === "yes") return complete(`내가 '${state.pending.item.name}'을 맞혔어!`, true);
    }
    state.pending = null;
    nextAiQuestion();
  });
}

const suggestions = ["뜻풀이 힌트", "몇 글자야?", "첫 글자 힌트", "동물이야?"];
for (const suggestion of suggestions) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = suggestion;
  button.addEventListener("click", () => { $("question-input").value = suggestion; $("question-input").focus(); });
  $("question-suggestions").append(button);
}
$("catalog-list").textContent = "국립국어원 한국어기초사전에 실린 한글 명사를 사용해. 예: 강아지, 연필, 횡단보도.";
setGame("chain");
