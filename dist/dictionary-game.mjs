export function entries(rows, familiar) {
  const known = new Map(familiar.map(x => [x.name,x]));
  return rows.map(([name, level, topic, meaning]) => ({
    ...known.get(name), name, level, topic, meaning, tags:known.get(name)?.tags || new Set()
  })).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

export function dictionaryQuestion(list, asked, level) {
  if(list.length < 2) return null;
  const candidates = [];
  const offer = (id,text,test) => {
    if(asked.has(id)) return;
    const n = list.reduce((s,x)=>s+Number(test(x)),0);
    if(n && n < list.length) candidates.push({id,text,test,split:Math.min(n,list.length-n)});
  };
  for(const n of [1,2,3,4]) offer("len"+n,`단어가 ${n}글자야?`,x=>x.name.length===n);
  const topics = new Map();
  for(const x of list) if(x.topic) topics.set(x.topic,(topics.get(x.topic)||0)+1);
  for(const [topic] of [...topics].sort((a,b)=>b[1]-a[1]).slice(0,4))
    offer("topic"+topic,`사전에서 ‘${topic.split(" > ").at(-1)}’에 속하는 단어야?`,x=>x.topic===topic);
  const pivot = list[Math.floor(list.length/2)].name;
  const middle = {id:"before"+pivot,text:`가나다순으로 ‘${pivot}’보다 앞에 나와? (같으면 아니야)`,test:x=>x.name<pivot};
  candidates.sort((a,b)=>b.split-a.split);
  return candidates.find(q=>q.split >= list.length*(level>=10 ? .43 : .23)) ||
    (!asked.has(middle.id) ? middle : candidates[0] || null);
}
