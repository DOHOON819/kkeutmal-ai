import { catalog, chooseQuestion, filterCandidates, interpretQuestion, pickSecret } from "./guess-engine.mjs";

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
  for (const button of document.querySelectorAll("[data-answer]")) button.disabled = state.over;
}

function complete(message, won) {
  state.over = true;
  $("guess-status").textContent = won ? "정답을 찾았어! 🎉" : "이번 판은 여기까지!";
  $("guess-description").textContent = mode === "ai" && !won ? message + " 정답: " + sealedAnswer : message;
  render();
}

function nextAiQuestion() {
  if (state.over) return;
  if (!remaining()) return complete("질문 횟수를 모두 썼어. 네가 이겼어!", false);
  if (!state.candidates.length) return complete("목록에서 맞는 단어를 찾지 못했어. 네가 이겼어!", false);
  const question = chooseQuestion(state.candidates, state.asked, perGameLevel[game]);
  if (state.candidates.length <= 2 || !question || remaining() === 1) {
    state.pending = { kind: "guess", item: state.candidates[0] };
    addLog("AI", `정답은 '${state.pending.item.name}'이야?`);
  } else {
    state.pending = { kind: "question", question };
    state.asked.add(question.id);
    addLog("AI", question.text);
  }
  $("ai-feedback").textContent = "네가 생각한 단어를 기준으로 답해 줘.";
  render();
}

function startGuess() {
  const limit = game === "fifteen" ? 15 : 20;
  state = { limit, turns: 0, over: false, secret: pickSecret(perGameLevel[game]), candidates: [...catalog], asked: new Set(), pending: null };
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
    addLog("AI", "단어 하나를 정했어. 뭐든 물어봐!");
  } else {
    $("guess-status").textContent = "네가 정한 단어를 맞혀 볼게!";
    $("guess-description").textContent = "비밀 단어를 적고 시작하기를 눌러. AI는 네 대답만 보고 추리해.";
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
  const result = interpretQuestion(text, state.secret);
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
    addLog("나", answer === "yes" ? "응, 맞아" : answer === "no" ? "아니야" : "모르겠어");
    if (state.pending.kind === "guess") {
      if (answer === "yes") return complete(`내가 '${state.pending.item.name}'을 맞혔어!`, true);
      if (answer === "no") state.candidates = state.candidates.filter((item) => item.name !== state.pending.item.name);
    } else {
      state.candidates = filterCandidates(state.candidates, state.pending.question, answer);
    }
    state.pending = null;
    nextAiQuestion();
  });
}

const suggestions = ["동물이야?", "먹을 수 있어?", "식물이야?", "물건이야?", "전기를 사용해?"];
for (const suggestion of suggestions) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = suggestion;
  button.addEventListener("click", () => { $("question-input").value = suggestion; $("question-input").focus(); });
  $("question-suggestions").append(button);
}
$("catalog-list").textContent = catalog.map((item) => item.name).join(" · ");
setGame("chain");
