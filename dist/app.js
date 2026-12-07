import { chooseWord, createLexicon, initialForms, validateWord } from "./engine.mjs";

const $ = (id) => document.getElementById(id);
const ui = {
  form: $("word-form"), input: $("word-input"), send: $("send"), restart: $("restart"), giveUp: $("give-up"),
  feedback: $("feedback"), syllable: $("syllable"), prompt: $("prompt"), hint: $("hint"), lastWord: $("last-word"),
  history: $("history-list"), empty: $("empty-history"), count: $("word-count"), round: $("round-label"), turn: $("turn-label"), status: $("ai-status"),
};
let lexicon;
let state;
let gameVersion = 0;

function reset() {
  gameVersion++;
  state = { words: [], used: new Set(), turn: "user", over: false };
  ui.input.value = "";
  setMessage("");
  render();
  if (lexicon) ui.input.focus();
}

function setMessage(message, isError = false) {
  ui.feedback.textContent = message;
  ui.feedback.classList.toggle("is-error", isError);
}

function render() {
  const last = state.words.at(-1);
  const thinking = state.turn === "ai" && !state.over;
  const ready = Boolean(lexicon) && !state.over && !thinking;
  ui.input.disabled = !ready;
  ui.send.disabled = !ready;
  ui.giveUp.disabled = !ready || state.words.length === 0;
  ui.status.textContent = thinking ? "생각 중" : state.over ? "게임 종료" : "대결 중";
  ui.round.textContent = state.over ? "게임 종료" : state.words.length ? `${state.words.length}번째 단어` : "준비 완료";
  ui.turn.textContent = state.over ? "수고했어!" : thinking ? "AI 차례" : "네 차례";
  ui.syllable.textContent = last ? last.word.at(-1) : "?";
  ui.lastWord.hidden = !last;
  ui.lastWord.textContent = last ? `이전 단어  ${last.word}` : "";
  if (!state.over) {
    ui.prompt.textContent = thinking ? "AI가 단어를 고르는 중" : last ? `'${initialForms(last.word.at(-1)).join("' 또는 '")}'으로 시작!` : "첫 단어를 말해 줘!";
    ui.hint.textContent = thinking ? "잠깐만, 생각 좀 해 볼게." : last ? "끝 글자를 이어서 단어를 말해 줘." : "두 글자 이상의 낱말로 시작해 봐.";
  }
  ui.history.replaceChildren(...state.words.map(({ word, player }) => {
    const item = document.createElement("li");
    item.className = player === "user" ? "history-item mine" : "history-item bot";
    const label = document.createElement("span");
    label.className = "history-player";
    label.textContent = player === "user" ? "나" : "AI";
    const text = document.createElement("strong");
    text.textContent = word;
    item.append(label, text);
    return item;
  }));
  ui.empty.hidden = state.words.length > 0;
  ui.count.textContent = `${state.words.length}개`;
  ui.history.scrollLeft = ui.history.scrollWidth;
}

function addWord(word, player) {
  state.used.add(word);
  state.words.push({ word, player });
}

function finish(winner) {
  state.over = true;
  render();
  ui.prompt.textContent = winner === "user" ? "네가 이겼어! 🎉" : "이번 판은 AI 승리!";
  ui.hint.textContent = winner === "user" ? "AI가 이을 단어를 못 찾았어. 대단한데?" : "다시 도전해서 설욕해 볼까?";
  setMessage("");
}

async function playAi(version) {
  await new Promise((resolve) => setTimeout(resolve, 350));
  if (version !== gameVersion || state.over) return;
  const previous = state.words.at(-1)?.word;
  const word = chooseWord(previous, state.used, lexicon, Math.random, Number($("level-select").value));
  if (!word) return finish("user");
  addWord(word, "ai");
  state.turn = "user";
  render();
  ui.input.focus();
}

ui.form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!lexicon || state.over || state.turn !== "user") return;
  const previous = state.words.at(-1)?.word;
  const result = validateWord(ui.input.value, previous, state.used, lexicon);
  if (!result.ok) {
    setMessage(result.error, true);
    ui.input.focus();
    return;
  }
  setMessage("");
  ui.input.value = "";
  addWord(result.word, "user");
  state.turn = "ai";
  render();
  playAi(gameVersion);
});

ui.restart.addEventListener("click", reset);
window.addEventListener("game-level-change", (event) => {
  if (event.detail.game === "chain") reset();
});
ui.giveUp.addEventListener("click", () => {
  if (lexicon && !state.over && state.words.length && state.turn === "user") finish("ai");
});

reset();
try {
  const response = await fetch("./words.json");
  if (!response.ok) throw new Error("dictionary");
  const data = await response.json();
  if (!Array.isArray(data.all) || !Array.isArray(data.common) || !data.all.length) throw new Error("dictionary");
  lexicon = createLexicon(data.all, data.common);
  setMessage("두음법칙 적용 · 같은 단어는 한 번만!");
  render();
} catch {
  setMessage("단어 목록을 불러오지 못했어. 새로고침해서 다시 시도해 줘.", true);
}
