let ready, queue = Promise.resolve();
async function load(report) {
  if (!globalThis.navigator?.gpu || !await navigator.gpu.requestAdapter())
    throw Error("이 브라우저는 WebGPU를 사용할 수 없어. GPU 가속이 켜진 Chrome이나 Edge에서 열어 줘.");
  const { CreateMLCEngine } = await import("https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.80/lib/index.js");
  return CreateMLCEngine("Qwen2.5-1.5B-Instruct-q4f32_1-MLC", {
    initProgressCallback: p => report(p.text)
  });
}
export function messages(history, left, level) {
  return [
    {role:"system",content:"한국어 스무고개를 한다. 상대가 숨긴 국어사전 명사를 추리한다. 이전 답을 반영해 새로운 예/아니요 질문 하나만 써라. 단어 순서나 철자 대신 대상의 성질, 쓰임, 장소를 물어라. 반복 금지. 답이 유력하거나 마지막 차례면 '정답: 명사' 형식으로 추측하라."},
    {role:"user",content:history.map(([q,a])=>q+" → "+a).join("\n")+
      "\n난이도 "+level+"/15. 남은 기회 "+left+". "+(left===1?"마지막이다. 정답: 명사 형식으로만 답해.":"다음 질문 또는 추측 하나만 한국어로 써.")}
  ];
}
export function parseTurn(raw, history, left, hasWord) {
  const s=raw.trim().normalize("NFC");
  const guess=s.match(/^정답\s*[:：]\s*['‘"]?([가-힣]+)['’"]?[.!]?$/);
  const text=guess ? "정답은 '"+guess[1]+"'이야?" : s;
  if(history.some(([q])=>q.replace(/[\s?？]/g,"")===text.replace(/[\s?？]/g,""))) return null;
  if(guess) return hasWord(guess[1]) ? {kind:"guess",item:{name:guess[1]},text} : null;
  if(left===1 || !/^[^\n?？]{2,100}[?？]$/.test(s) || !/[가-힣]/.test(s) || /가나다|사전순|알파벳|정렬|사전에서.*[앞뒤]/.test(s)) return null;
  return {kind:"generated",text};
}
export function modelTurn(history,left,level,hasWord,report) {
  const run=async()=>{
    ready ||= load(report).catch(e=>{ready=null;throw e});
    const engine=await ready;
    const prompt=messages(history,left,level);
    for(let i=0;i<3;i++){
      const out=await engine.chat.completions.create({messages:prompt,max_tokens:96,temperature:0.7});
      const raw=out.choices[0]?.message?.content || "";
      const turn=parseTurn(raw,history,left,hasWord);
      if(turn) return turn;
      prompt.push({role:"assistant",content:raw},{role:"user",content:"다시. 반복하지 말고 한국어 질문 하나만 물음표로 끝내. 추측은 '정답: 명사' 형식. 마지막 기회에는 반드시 추측해."});
    }
    throw Error("질문을 완성하지 못했어. 다시 시도해 줘.");
  };
  const task=queue.then(run);
  queue=task.catch(()=>{});
  return task;
}
