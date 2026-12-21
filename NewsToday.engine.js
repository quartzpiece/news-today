// NEWS-TODAY-ENGINE v5.1.0
// Category and all-news refresh actions; importance-based ranking retained.
// Large: all five categories. Medium: two categories (parameter selects starting category).
// Small: one category. Optional parameter: 교육 / 과학기술 / AI / 경제 / 기타
const edition = 'hl=ko&gl=KR&ceid=KR:ko';
const home = `https://news.google.com/?${edition}`;
// Importance first: Google feed position + topic significance + independent coverage.
// Recency is a small tie-breaker, not the primary sort key.
const categories = [
  {name:'교육', query:'(교육 OR 대학입시 OR 교육부 OR 학교 OR 대입 OR 수능) when:7d', pattern:/교육|입시|수능|대학|학교|교사|학생|학부모/, priorities:[[/대입|입시|수능|교육과정|교육정책|교육부|고교학점제/,8],[/개편|변경|발표|확정|도입|개정|시행|전형|개혁/,7],[/교육격차|학력|교원|교육개혁|교육예산|학교폭력/,4]]},
  {name:'과학기술', query:'(과학기술 OR 생명공학 OR 우주과학 OR 신약 OR 반도체 OR 연구개발 OR 물리학) when:7d', pattern:/과학|생명공학|우주|신약|반도체|연구|물리학|기술|유전자|양자|핵융합/, priorities:[[/세계 최초|국내 최초|돌파구|발견|규명|성공|개발|입증|연구결과|연구 성과/,10],[/네이처|사이언스|임상|논문|학술지|유전자|양자|핵융합|우주|신약/,5],[/상용화|승인|실증|특허|실험|기술 이전/,4]]},
  {name:'AI', query:'(인공지능 OR 생성형AI OR 챗GPT OR ChatGPT OR AI OR LLM OR 오픈AI OR 제미나이 OR 클로드) when:7d', pattern:/인공지능|생성형|챗GPT|ChatGPT|오픈AI|OpenAI|제미나이|Gemini|클로드|Claude|LLM|\bAI\b/i, priorities:[[/신모델|새 모델|신규 모델|차세대|신기술|신규 기술|새로운 기술|새 AI|새 인공지능|모델 공개|모델 출시|모델 발표|기술 개발|성능|벤치마크|추론 모델|멀티모달|AI 에이전트|오픈소스|기술 돌파|연구 성과|새 기능/i,12],[/활용|적용|도입|상용화|실증|자동화|신약 개발|의료|교육|과학 연구|산업 현장|생산성/i,8],[/규제|저작권|안전|보안|딥페이크|윤리|개인정보|법안|소송|정책|일자리|편향|사고|위험/i,8]]},
  {name:'경제', query:'(경제 OR 금융 OR 증시 OR 금리 OR 환율 OR 물가 OR 산업) when:7d', pattern:/경제|금융|증시|금리|환율|물가|산업|주가|부동산|투자|성장률|고용/, priorities:[[/기준금리|한국은행|연준|FOMC|성장률|GDP|물가|환율|고용|실업률/i,8],[/정책|결정|전망|발표|인상|인하|동결|통계|수출|관세|예산/,5]]},
  {name:'기타', query:null, priorities:[[/정부|국회|법원|헌법|선거|외교|정상회담|국제|재난|공공|보건|안보/,6],[/확정|발표|결정|개정|협정|시행|공식|비상/,5]]}
];
const fm=FileManager.local();
const dir=fm.joinPath(fm.documentsDirectory(),'NewsToday-auto-data');
try { if(!fm.fileExists(dir)) fm.createDirectory(dir,true); } catch(e) {}
const now=Date.now(), hour=3600000;
const qp=args.queryParameters||{};
const param=String(args.widgetParameter||qp.parameter||'').trim();
const family=config.widgetFamily||(['small','medium','large'].includes(qp.family)?qp.family:'large');
const action=String(args.widgetAction?.id||qp.refresh||'');
const start=Math.max(0,categories.findIndex(c=>c.name.toLowerCase()===param.toLowerCase()));
const chosen=family==='small'?[categories[start]]:family==='medium'?[categories[start],categories[(start+1)%5]]:categories;
const C=(l,d)=>Color.dynamic(new Color(l),new Color(d));
const bg=C('#FFFFFF','#1C1C1E'), primary=C('#1C1C1E','#F2F2F7'), secondary=C('#66666D','#AEAEB2'), accent=C('#C91B43','#FF6482'), separator=C('#E8E8EC','#38383A');
function decode(s){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m;}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '})[k.toLowerCase()]||m;}).trim();}
function tag(s,n){const m=s.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${n}>`,'i'));return m?decode(m[1]):'';}
function normalize(t){return t.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');}
function parse(xml){const seen=new Set();return (xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi)||[]).map(s=>{let title=tag(s,'title'),source=tag(s,'source'),url=tag(s,'link');if(source&&title.endsWith(' - '+source))title=title.slice(0,-source.length-3);return {title,source,url,date:Date.parse(tag(s,'pubDate'))};}).filter(x=>{const k=normalize(x.title);if(!k||seen.has(k)||!/^https:\/\//i.test(x.url)||!Number.isFinite(x.date))return false;seen.add(k);return x.date<=now+hour&&x.date>=now-168*hour;}).slice(0,100).map((x,i)=>({...x,rank:i}));}
function urls(cat){return cat.query?{feed:`https://news.google.com/rss/search?q=${encodeURIComponent(cat.query)}&${edition}`,page:`https://news.google.com/search?q=${encodeURIComponent(cat.query)}&${edition}`}:{feed:`https://news.google.com/rss?${edition}`,page:home};}
async function get(cat){const path=fm.joinPath(dir,`${categories.indexOf(cat)}.json`);let cached=null;try{if(fm.fileExists(path))cached=JSON.parse(fm.readString(path));}catch(e){};try{const r=new Request(urls(cat).feed);r.timeoutInterval=10;const items=parse(await r.loadString());if(!items.length)throw Error('No current stories');const data={items,updated:Date.now()};try{fm.writeString(path,JSON.stringify(data));}catch(e){}return {...data,stale:false};}catch(e){return {items:(cached?.items||[]).filter(x=>x.date>=now-168*hour),updated:cached?.updated||null,stale:true};}}
// Title similarity is a proxy for independent coverage, not a verified event cluster.
function grams(t){const n=normalize(t);const g=new Set();for(let i=0;i<n.length-2;i++)g.add(n.slice(i,i+3));return g;}
function similarity(a,b){let hit=0;for(const k of a)if(b.has(k))hit++;return hit/Math.max(1,a.size+b.size-hit);}
function scoreArticles(items,cat){
  const prepared=items.map(x=>({...x,g:grams(x.title)}));
  return prepared.map((x,i)=>{
    const distinct=new Set(prepared.filter((y,j)=>j!==i&&y.source&&y.source!==x.source&&similarity(x.g,y.g)>=0.26).map(y=>y.source));
    const weights=cat.priorities.filter(([re])=>re.test(x.title)).map(([,w])=>w).sort((a,b)=>b-a);
    const topic=(weights[0]||0)+Math.min(5,(weights[1]||0)*0.5+(weights[2]||0)*0.2);
    const google=8/(1+(x.rank??i)/12);
    const recency=3*Math.max(0,1-(now-x.date)/(168*hour));
    let penalty=/오늘의 운세|포토뉴스|화보|연예인|할인|특가|추천주|급등주|수혜주|테마주|관련주|목표주가|종목 추천|광고|협찬|주식 추천/.test(x.title)?18:0;
    if(cat.name==='AI'&&/주가|증시|실적|주식|투자유치|시가총액/.test(x.title)&&!weights.length)penalty+=10;
    return {...x,score:topic+google+Math.min(9,distinct.size*3)+recency-penalty};
  }).sort((a,b)=>b.score-a.score||b.date-a.date);
}
// Save the displayed selection independently for each widget configuration.
const statePath=fm.joinPath(dir,`view-v3-${family}-${start}.json`);
function readJSON(path){try{return fm.fileExists(path)?JSON.parse(fm.readString(path)):null;}catch(e){return null;}}
function saveJSON(path,value){try{fm.writeString(path,JSON.stringify(value));}catch(e){}}
function cachedFeed(cat){const data=readJSON(fm.joinPath(dir,`${categories.indexOf(cat)}.json`));return {items:(data?.items||[]).filter(x=>x.date>=now-168*hour),updated:data?.updated||null,stale:!data?.updated};}
const previous=readJSON(statePath);
const target=chosen.find(c=>action===`refresh-${categories.indexOf(c)}`);
const manual=!!target||action==='refresh-all';
// A manually dismissed article is hidden across all widget configurations until local midnight.
const day=new Date(now);
const dayKey=day.getFullYear()+'-'+(day.getMonth()+1)+'-'+day.getDate();
const dismissPath=fm.joinPath(dir,'dismissed-today.json');
const storedDismissals=readJSON(dismissPath);
const dismissed=new Set(storedDismissals?.day===dayKey&&Array.isArray(storedDismissals.keys)?storedDismissals.keys:[]);
function isDismissed(item){return !!item&&(dismissed.has('t:'+normalize(item.title))||dismissed.has('u:'+item.url));}
if(manual){
  for(const cat of chosen){
    if(action!=='refresh-all'&&cat!==target)continue;
    const old=previous?.rows?.find(r=>r.name===cat.name)?.item;
    if(old){dismissed.add('t:'+normalize(old.title));dismissed.add('u:'+old.url);}
  }
}
saveJSON(dismissPath,{day:dayKey,keys:[...dismissed]});
// Some Scriptable versions run an additional normal render after an action.
// Reuse the action result briefly rather than fetching the other categories.
const replay=!manual&&storedDismissals?.day===dayKey&&previous?.manualAt&&now-previous.manualAt<90000;
const keepCached=(cat)=>{const old=previous?.rows?.find(r=>r.name===cat.name);return !manual&&old?.feed?.updated&&now-old.feed.updated<30*60000&&old.item&&!isDismissed(old.item)&&old.item.date>=now-168*hour;};
const feeds=await Promise.all(chosen.map(async cat=>{
  const old=previous?.rows?.find(r=>r.name===cat.name);
  if((target&&cat!==target)||replay||keepCached(cat))return old?.feed||cachedFeed(cat);
  if(manual)return get(cat);
  const cached=cachedFeed(cat);
  return cached.updated&&now-cached.updated<30*60000&&cached.items.length?cached:get(cat);
}));
const used=new Set();
const fixed=new Map();
for(const cat of chosen){
  if((target&&cat!==target)||replay||keepCached(cat)){
    const old=previous?.rows?.find(r=>r.name===cat.name);
    if(old&&!isDismissed(old.item)){fixed.set(cat.name,old);if(old.item){used.add(normalize(old.item.title));used.add(old.item.url);}}
  }
}
const rows=chosen.map((cat,i)=>{
  const old=fixed.get(cat.name);if(old)return {cat,item:old.item,feed:old.feed,rankedTop:old.rankedTop,exhausted:old.exhausted};
  let items=feeds[i].items;
  if(cat.name==='기타')items=items.filter(x=>!categories.slice(0,4).some(c=>c.pattern.test(x.title)));
  else if(cat.name==='과학기술')items=items.filter(x=>!categories[2].pattern.test(x.title));
  const matching=cat.pattern?items.filter(x=>cat.pattern.test(x.title)):items;
  const pool=matching.length?matching:items;
  const ranked=scoreArticles(pool,cat).filter(x=>!isDismissed(x)&&!used.has(normalize(x.title))&&!used.has(x.url));
  const item=ranked[0];
  const exhausted= !item&&pool.some(isDismissed);
  const rankedTop=ranked[0]?normalize(ranked[0].title):null;
  if(item){used.add(normalize(item.title));used.add(item.url);}
  return {cat,item,feed:feeds[i],rankedTop,exhausted};
});
// Only persist the display data, not regexes or scoring helper sets.
saveJSON(statePath,{manualAt:manual?now:replay?previous.manualAt:0,rows:rows.map(r=>({name:r.cat.name,item:r.item?{title:r.item.title,source:r.item.source,url:r.item.url,date:r.item.date}:null,feed:r.feed,rankedTop:r.rankedTop,exhausted:r.exhausted}))});
const w=new ListWidget();w.backgroundColor=bg;w.setPadding(12,16,11,16);w.refreshAfterDate=new Date(Date.now()+(feeds.some(f=>f.stale)?15:30)*60000);
function txt(parent,s,n,color=primary,weight='regular',lines=1){const t=parent.addText(s);t.font=weight==='bold'?Font.boldSystemFont(n):weight==='semibold'?Font.semiboldSystemFont(n):Font.systemFont(n);t.textColor=color;t.lineLimit=lines;t.minimumScaleFactor=0.88;return t;}
function line(parent){const s=parent.addStack();s.size=new Size(0,1);s.backgroundColor=separator;}
function age(ms){const m=Math.max(0,Math.floor((now-ms)/60000));return m<1?'방금':m<60?`${m}분 전`:m<1440?`${Math.floor(m/60)}시간 전`:`${Math.floor(m/1440)}일 전`;}
function clock(ms){const d=new Date(ms);return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;}
const small=family==='small';
function refreshURL(id){return `scriptable:///run/${encodeURIComponent(Script.name())}?refresh=${encodeURIComponent(id)}&family=${encodeURIComponent(family)}&parameter=${encodeURIComponent(param)}`;}
function refreshControl(parent,id,label){
  const button=parent.addStack();button.centerAlignContent();
  // Prefer the documented native button, not a URL-based tap target.
  if(typeof button.addButton==='function'){
    button.addButton('↻',{id});
  }else{
    button.size=new Size(30,25);button.cornerRadius=12;button.backgroundColor=C('#F2F2F7','#38383A');button.addSpacer();
    const im=button.addImage(SFSymbol.named('arrow.clockwise').image);im.imageSize=new Size(14,14);im.tintColor=accent;button.addSpacer();
    if(typeof button.setAction==='function')button.setAction(label,{id});else button.url=refreshURL(id);
  }
}
function clockSeconds(ms){const d=new Date(ms);return `${clock(ms)}:${String(d.getSeconds()).padStart(2,'0')}`;}
const header=w.addStack();header.centerAlignContent();txt(header,'뉴스',24,accent,'bold');header.addSpacer();
if(!small){const date=new Date(now);const dow=['일','월','화','수','목','금','토'][date.getDay()];txt(header,`${date.getMonth()+1}월 ${date.getDate()}일 ${dow}요일`,11,secondary,'semibold');header.addSpacer(8);refreshControl(header,'refresh-all','전체 뉴스 새로고침');}
w.addSpacer(small?8:5);
for(let i=0;i<rows.length;i++){
  const {cat,item,feed,exhausted}=rows[i];const row=w.addStack();row.centerAlignContent();
  const content=row.addStack();content.layoutVertically();content.url=item?.url||urls(cat).page;
  const meta=content.addStack();meta.centerAlignContent();txt(meta,cat.name,11,accent,'bold');meta.addSpacer(6);
  if(item)txt(meta,[item.source,age(item.date)].filter(Boolean).join(' · '),10,secondary);
  if(!small&&feed.updated){meta.addSpacer(4);txt(meta,`${clockSeconds(feed.updated)}${feed.stale?' 실패':''}`,9,secondary);}
  content.addSpacer(2);txt(content,item?.title||(exhausted?'오늘은 남은 새 기사가 없습니다.':feed.stale?'뉴스를 불러오지 못했습니다.':'표시할 기사가 없습니다.'),small?16:13,primary,'semibold',2);
  if(!small){row.addSpacer();refreshControl(row,`refresh-${categories.indexOf(cat)}`,`${cat.name} 뉴스 새로고침`);}
  if(i<rows.length-1){w.addSpacer(3);line(w);w.addSpacer(3);}
}
w.addSpacer();const footer=w.addStack();footer.centerAlignContent();txt(footer,`중요도순 · 5.1.0${updateStatus==='offline'?' 저장본':updateStatus==='local'?' 미연결':''}`,9,secondary);footer.addSpacer();const times=rows.map(r=>r.feed.updated).filter(Boolean);const failed=rows.some(r=>r.feed.stale);if(times.length)txt(footer,`${clockSeconds(Math.max(...times))} ${failed?'일부 갱신 실패':'업데이트'}`,9,secondary);else txt(footer,'연결 확인',9,secondary);
if(small)w.url=rows[0].item?.url||urls(chosen[0]).page;
return {widget:w,family};