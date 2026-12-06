'use strict';
const E=window.Engine,D=window.OPENINGS,$=id=>document.getElementById(id), names={go:'囲碁',shogi:'将棋',othello:'オセロ',gomoku:'五目並べ',chess:'チェス'};
let game='othello',entry=null,history=[],moves=[],at=0,free=false,selected=-1,drop='',timer=null,numbered=true,error='';
let training=false,mistakes=0,answers=[],wrongChoices=new Set(),hinted=false,completionSaved=false;
let learned={};try{const saved=JSON.parse(localStorage.getItem('opening-atlas-learn-v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))learned=saved}catch{}
const signature=e=>e.moves.join(' ');
const isMastered=e=>learned[e.id]?.signature===signature(e)&&learned[e.id]?.mastered===true;
let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('opening-atlas-favs')||'[]'))}catch{}
const make=(tag,text,cls)=>{let x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
function stop(){if(timer){clearInterval(timer);timer=null}$('auto').textContent='自動再生'}
function setCatalog(open){$('catalog').classList.toggle('open',open);$('catalog-toggle').setAttribute('aria-expanded',String(open));$('catalog-arrow').textContent=open?'⌃':'⌄'}
$('catalog-toggle').onclick=()=>setCatalog(!$('catalog').classList.contains('open'));
function select(e,step=0){stop();setCatalog(false);training=false;mistakes=0;answers=[];wrongChoices.clear();hinted=false;completionSaved=false;entry=e;game=e.game;history=[E.initial(game)];moves=e.moves.slice();for(let m of moves)history.push(E.apply(history.at(-1),m));at=Math.max(0,Math.min(moves.length,step));free=false;selected=-1;drop='';error='';renderTabs();renderList();render();updateHash()}
function updateHash(){if(!entry)return;historyUrl('#'+entry.id+'/'+at)}function historyUrl(hash){try{window.history.replaceState(null,'',hash)}catch{}}
const rankNames={S:'暗記必須',A:'優先学習',B:'追加学習',C:'研究・対策'};
const ranked=(items)=>items.filter(e=>!e.excludedReason).slice().sort((a,b)=>a.priority.localeCompare(b.priority));
function matchesRank(e){let r=$('priority').value;return r==='draw'?!!e.draw:r==='draw-full'?e.drawStatus==='terminal-example':r==='all'||(r==='recommended'?['S','A'].includes(e.priority):e.priority===r)}
function visibleItems(){let q=$('search').value.trim().toLowerCase().split(/\s+/);return ranked(D.filter(e=>e.game===game&&matchesRank(e)&&(!$('onlyfav').checked||favorites.has(e.id))&&q.every(t=>[e.name,e.aliases,e.category,e.moves.join(' '),rankNames[e.priority]].join(' ').toLowerCase().includes(t))))}
function renderTabs(){$('tabs').replaceChildren();for(let [g,name] of Object.entries(names)){let b=make('button',name,g===game?'active':'');b.setAttribute('aria-pressed',String(g===game));b.onclick=()=>{$('search').value='';$('onlyfav').checked=false;$('priority').value='recommended';select(ranked(D.filter(e=>e.game===g))[0])};$('tabs').append(b)}}
function renderList(){let items=visibleItems();$('count').textContent=items.length+' / '+ranked(D.filter(e=>e.game===game)).length+' 件';$('list').replaceChildren();for(let e of items){let b=make('button','',`entry ${entry?.id===e.id?'active':''}`),row=make('span','','entry-title');row.append(make('span',e.priority,'rank rank-'+e.priority),make('span',(isMastered(e)?'✓ ':favorites.has(e.id)?'★ ':'')+e.name));b.append(row,make('small',rankNames[e.priority]+' · '+e.moves.length+'手'+(e.drawStatus==='terminal-example'?' · 終局32対32':e.draw?' · 序盤候補':'')));b.onclick=()=>{select(e);if(window.matchMedia('(max-width:760px)').matches)window.scrollTo({top:0,behavior:'instant'})};$('list').append(b)}if(!items.length)$('list').append(make('p','該当なし。優先度を「すべて」にすると検索範囲を広げられます。'))}
const svgNS='http://www.w3.org/2000/svg';function svgNode(tag,attrs,parent,text){let e=document.createElementNS(svgNS,tag);for(let [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e}
const chessGlyph={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟︎'},shogiGlyph={K:'玉',R:'飛',B:'角',G:'金',S:'銀',N:'桂',L:'香',P:'歩','+R':'龍','+B':'馬','+S':'全','+N':'圭','+L':'杏','+P':'と'};
function draw(s){let n=s.n,stone=game==='go'||game==='gomoku',othello=game==='othello',size=600,pad=stone?25:othello?20:0,step=stone?(size-2*pad)/(n-1):(size-2*pad)/n;
const board=$('board');board.replaceChildren();let v=svgNode('svg',{viewBox:`0 0 ${size} ${size}`,role:'img','aria-label':names[game]+'の盤面'},board);const defs=svgNode('defs',{},v);
const felt=svgNode('pattern',{id:'felt',width:6,height:6,patternUnits:'userSpaceOnUse'},defs);
svgNode('rect',{width:6,height:6,fill:'#1f4936'},felt);
svgNode('path',{d:'M0 1L2 0 M3 5L6 3 M1 4L2 3',stroke:'#a8c0a6','stroke-opacity':'.075','stroke-width':'.8'},felt);
const wood=svgNode('pattern',{id:'wood',width:95,height:24,patternUnits:'userSpaceOnUse'},defs);
svgNode('rect',{width:95,height:24,fill:'#d9b27a'},wood);
svgNode('path',{d:'M0 5Q22 2 50 5T95 5 M0 15Q32 18 60 15T95 15 M0 22H95',fill:'none',stroke:'#8a6b48','stroke-opacity':'.13','stroke-width':'.7'},wood);
for(const [id,stops] of [['black-stone',['#55564c','#292b25','#171915']],['white-stone',['#fffdf7','#f4f0e5','#d8d0bd']]]){
const gradient=svgNode('radialGradient',{id,cx:'32%',cy:'25%',r:'80%'},defs);
stops.forEach((color,k)=>svgNode('stop',{offset:[0,48,100][k]+'%','stop-color':color},gradient))}
svgNode('rect',{width:size,height:size,fill:game==='othello'?'url(#felt)':game==='chess'?'#e9d2ac':'url(#wood)'},v);
if(othello){svgNode('rect',{x:pad,y:pad,width:size-2*pad,height:size-2*pad,fill:'url(#felt)'},v);for(let i=0;i<n;i++){svgNode('text',{x:pad+(i+.5)*step,y:14,'text-anchor':'middle','font-size':14,fill:'#f3f7e9'},v,String.fromCharCode(97+i));svgNode('text',{x:10,y:pad+(i+.5)*step,'text-anchor':'middle','dominant-baseline':'central','font-size':14,fill:'#f3f7e9'},v,String(i+1))}}
if(stone){for(let i=0;i<n;i++){let a=pad+i*step;svgNode('path',{d:`M${pad} ${a}H${size-pad} M${a} ${pad}V${size-pad}`,stroke:'#77552e','stroke-width':1},v)}let stars=game==='go'?[3,9,15]:[3,7,11];for(let x of stars)for(let y of stars)if(game==='go'||(x===7&&y===7)||(x!==7&&y!==7))svgNode('circle',{cx:pad+x*step,cy:pad+y*step,r:3,fill:'#77552e'},v)}
for(let i=0;i<n*n;i++){let x=i%n,y=Math.floor(i/n),cx=stone?pad+x*step:pad+(x+.5)*step,cy=stone?pad+y*step:pad+(y+.5)*step,p=s.b[i];if(!stone){svgNode('rect',{x:pad+x*step,y:pad+y*step,width:step,height:step,fill:game==='chess'?((x+y)%2?'#986f4d':'#e9d2ac'):game==='othello'?'url(#felt)':'url(#wood)',stroke:game==='chess'?'none':game==='othello'?'#a2b39b':'#8a6b48','stroke-opacity':game==='othello'?'.55':'1','stroke-width':game==='othello'?1.1:.7},v);if(game==='chess'&&y===n-1)svgNode('text',{x:x*step+4,y:(y+1)*step-4,'font-size':11,fill:'#352a20'},v,String.fromCharCode(97+x));if(game==='chess'&&x===0)svgNode('text',{x:4,y:y*step+12,'font-size':11,fill:'#352a20'},v,String(n-y))}
if(i===selected||i===s.last&&!stone)svgNode('rect',{x:cx-step/2,y:cy-step/2,width:step,height:step,fill:i===selected?'#ead28d':'#cbb477',opacity:.48},v);
if(p){if(stone||game==='othello'){let r=step*(stone?.44:.41);svgNode('circle',{cx:cx+1,cy:cy+2,r,fill:'#16130f',opacity:.27},v);svgNode('circle',{cx,cy,r,fill:p==='b'?'url(#black-stone)':'url(#white-stone)',stroke:p==='b'?'#10140f':'#b3aa97','stroke-width':1.2},v);if(numbered&&stone&&s.nums[i])svgNode('text',{x:cx,y:cy,'text-anchor':'middle','dominant-baseline':'central','font-size':step*.43,fill:p==='b'?'white':'#282d29','font-weight':700},v,s.nums[i]);else if(i===s.last)svgNode('circle',{cx,cy,r:r*.19,fill:p==='b'?'#fff':'#282d29'},v)}else if(game==='chess'){svgNode('text',{x:cx,y:cy+step*.03,'text-anchor':'middle','dominant-baseline':'central','font-size':step*.82,'font-family':'DejaVu Sans,Segoe UI Symbol,Arial Unicode MS,serif',fill:E.color(game,p)==='w'?'#fffdf4':'#202020',stroke:E.color(game,p)==='w'?'#252525':'#f5efde','stroke-width':1,'paint-order':'stroke'},v,chessGlyph[p])}else{let g=svgNode('g',{transform:`translate(${cx} ${cy}) rotate(${E.color(game,p)==='w'?180:0})`},v);let r=step*.41;svgNode('path',{d:`M${-r} ${r}L${-r*.8} ${-r*.52}L0 ${-r}L${r*.8} ${-r*.52}L${r} ${r}Z`,fill:'#efdbad',stroke:'#8c6637','stroke-width':1.5},g);svgNode('text',{x:0,y:2,'dominant-baseline':'central','text-anchor':'middle','font-size':step*.44,fill:p.startsWith('+')?'#a62b25':'#292018','font-weight':700},g,shogiGlyph[p.toUpperCase()])}}
if(free&&game==='othello'&&!p&&E.flips(s,i).length)svgNode('circle',{cx,cy,r:step*.09,fill:'#d7edb9'},v);
if(free){let h=svgNode('rect',{x:Math.max(0,cx-step/2),y:Math.max(0,cy-step/2),width:step,height:step,fill:'transparent','data-cell':i},v);h.addEventListener('click',()=>click(i))}}
}
function click(i){if(!free)return;let s=history[at],m;error='';if(['chess','shogi'].includes(game)){if(drop){m=drop+'*'+E.label(game,i);drop=''}else if(s.b[i]&&E.color(game,s.b[i])===s.turn){selected=i===selected?-1:i;render();return}else if(selected>=0){m=E.label(game,selected)+E.label(game,i);let p=s.b[selected];if(game==='chess'&&p.toLowerCase()==='p'&&(i<8||i>=56)){let a=prompt('昇格先 q / r / b / n','q');if(!a||!['q','r','b','n'].includes(a))return;m+=a}if(game==='shogi'&&!p.startsWith('+')&&'PLNSBR'.includes(p.toUpperCase())&&(s.turn==='b'?(selected<27||i<27):(selected>=54||i>=54))&&confirm('成りますか？'))m+='+';selected=-1}else return}else m=E.label(game,i);try{let next=E.apply(s,m);history=history.slice(0,at+1).concat(next);moves=moves.slice(0,at).concat(m);at++}catch(e){error=e.message}render()}
function moveTo(i){at=Math.max(0,Math.min(moves.length,i));selected=-1;drop='';error='';render();if(!free)updateHash()}
function related(){let prefix=moves.slice(0,at),r=ranked(D.filter(e=>e.game===game&&e.id!==entry.id&&e.moves.length>at&&prefix.every((m,i)=>m===e.moves[i]))).slice(0,6);$('related').replaceChildren(make('span',at?'同じ手順からの別候補':'ほかの定石'));for(let e of r){let b=make('button',e.name);b.onclick=()=>{if(!matchesRank(e))$('priority').value='all';select(e,at)};$('related').append(b)}if(!r.length)$('related').append(make('span','なし'))}
function render(){let s=history[at];$('catalog-current').textContent=entry.name;$('name').textContent=entry.name;$('category').textContent=entry.category;$('description').textContent=entry.description;$('rankdetail').replaceChildren(make('span',entry.priority+' '+rankNames[entry.priority],'rank rank-'+entry.priority),make('span',entry.priorityReason));$('source').href=entry.source;$('continuation-source').hidden=!entry.continuationSource;$('continuation-source').href=entry.continuationSource||entry.source;$('fav').textContent=favorites.has(entry.id)?'★ 保存済み':'☆ 保存';$('status').textContent=game==='othello'&&!s.b.some((_,i)=>E.flips(s,i,'b').length||E.flips(s,i,'w').length)?'終局 · 黒 '+s.b.filter(x=>x==='b').length+' / 白 '+s.b.filter(x=>x==='w').length:(game==='shogi'?(s.turn==='b'?'先手':'後手'):(s.turn==='b'?'黒':'白'))+'の手番'+(free?' · 自由並べ':'');if(game==='othello'&&$('status').textContent.startsWith('終局')===false)$('status').textContent+=' · 黒 '+s.b.filter(x=>x==='b').length+' / 白 '+s.b.filter(x=>x==='w').length;$('numbers').textContent='手数表示 '+(numbered?'ON':'OFF');$('numbers').hidden=!['go','gomoku'].includes(game);draw(s);$('hands').replaceChildren();if(game==='shogi'){for(let t of ['w','b']){let v=make('div',t==='b'?'先手持駒：':'後手持駒：');for(let [p,n] of Object.entries(s.hands[t]))if(n>0){let b=make('button',shogiGlyph[p]+n);b.disabled=!free||s.turn!==t;b.onclick=()=>{drop=p;selected=-1;error='打つ場所を選択';render()};v.append(b)}$('hands').append(v)}}$('range').max=moves.length;$('range').value=at;$('progress').textContent=at+' / '+moves.length+' 手';$('current-move').textContent=at?'着手 '+moves[at-1]:'初期局面';$('next-move').textContent=at<moves.length?'次 '+moves[at]:'';$('first').disabled=$('back').disabled=at===0;$('next').disabled=$('last').disabled=at===moves.length;$('auto').disabled=free;$('free').textContent=free?'定石手順に戻る':'自由並べを開始';$('notice').textContent=error||(free?(['shogi','chess'].includes(game)?'図面編集用：駒の動き・王手の完全合法判定なし':game==='gomoku'?'自由打ち：禁じ手・勝敗判定なし':game==='go'?'簡易ルール：取り・自殺手・単純コウ対応':'石を返せる場所に着手'):'');$('moves').replaceChildren();moves.forEach((m,i)=>{let b=make('button',`${i+1}. ${m}`,i+1===at?'current':'');b.onclick=()=>{stop();moveTo(i+1)};$('moves').append(b)});related();renderLearning()}
$('search').oninput=renderList;$('priority').onchange=renderList;$('onlyfav').onchange=renderList;$('fav').onclick=()=>{if(favorites.has(entry.id))favorites.delete(entry.id);else favorites.add(entry.id);try{localStorage.setItem('opening-atlas-favs',JSON.stringify([...favorites]))}catch{}renderList();render()};$('first').onclick=()=>{stop();moveTo(0)};$('back').onclick=()=>{stop();moveTo(at-1)};$('next').onclick=()=>{stop();moveTo(at+1)};$('last').onclick=()=>{stop();moveTo(moves.length)};$('range').oninput=e=>{stop();moveTo(Number(e.target.value))};$('auto').onclick=()=>{if(timer){stop();return}if(at===moves.length)moveTo(0);$('auto').textContent='停止';timer=setInterval(()=>{moveTo(at+1);if(at===moves.length)stop()},850)};$('numbers').onclick=()=>{numbered=!numbered;render()};$('free').onclick=()=>{stop();if(free){select(entry,Math.min(at,entry.moves.length));return}free=true;history=history.slice(0,at+1);moves=moves.slice(0,at);render()};$('copy').onclick=async()=>{let url=location.href.split('#')[0]+'#'+entry.id+'/'+Math.min(at,entry.moves.length);try{await navigator.clipboard.writeText(url);$('copy').textContent='コピー済み';setTimeout(()=>$('copy').textContent='リンクをコピー',1200)}catch{prompt('共有リンク',url)}};document.addEventListener('keydown',e=>{if(training||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();moveTo(at+1)}if(e.key==='ArrowLeft'){e.preventDefault();stop();moveTo(at-1)}});

function benefit(e){
 if(e.drawStatus==='terminal-example')return '終局まで並べて、32対32になる進行を覚えよう。';
 if(e.draw)return '互角とされる序盤の分岐を覚え、実戦で迷う手を減らそう。';
 if(e.game==='gomoku')return '最初の3手の形と珠型名を結びつけよう。';
 if(e.game==='go')return '隅の形と次の着手を覚え、布石の選択肢を増やそう。';
 if(e.game==='shogi')return '戦型の入口を覚え、序盤の駒組みをスムーズにしよう。';
 if(e.game==='chess')return '名前と出だしの手順を結びつけ、序盤の形を覚えよう。';
 return '代表的な序盤手順を覚え、定石から外れる局面を見分けよう。';
}
function recommendation(){
 const pool=ranked(D.filter(e=>e.game===game&&e.id!==entry.id&&!isMastered(e)));
 const group=entry.category.split(' / ').at(-1);
 return pool.find(e=>e.category.split(' / ').at(-1)===group&&e.draw===entry.draw)||pool[0]||null;
}
function trainingStart(){
 stop();if(free)select(entry,0);
 training=true;mistakes=0;answers=[];wrongChoices.clear();hinted=false;completionSaved=false;
 at=0;selected=-1;drop='';error='';render();updateHash();
}
function trainingEnd(){
 training=false;answers=[];wrongChoices.clear();hinted=false;render();
}
function possible(s,target){
 // Candidate distractors are playable by this diagram engine, not rated alternatives.
 let out=new Set();
 function add(m){if(m===target||out.has(m))return;try{E.apply(s,m);out.add(m)}catch{}}
 if(['go','gomoku','othello'].includes(game)){
  for(let i=0;i<s.b.length;i++)if(!s.b[i])add(E.label(game,i));
 }else{
  for(let i=0;i<s.b.length;i++)if(s.b[i]&&E.color(game,s.b[i])===s.turn){
   for(let k=0;k<s.b.length;k++){
    if(i===k)continue;
    const m=E.label(game,i)+E.label(game,k);
    if(game==='chess'&&s.b[i].toLowerCase()==='p'&&(k<8||k>=56)){for(const p of ['q','r','b','n'])add(m+p)}
    else add(m);
   }
  }
  if(game==='shogi')for(const [p,n] of Object.entries(s.hands[s.turn]))if(n>0)for(let k=0;k<s.b.length;k++)if(!s.b[k])add(p+'*'+E.label(game,k));
 }
 const items=[...out];for(let i=items.length-1;i>0;i--){let k=Math.floor(Math.random()*(i+1));[items[i],items[k]]=[items[k],items[i]]}
 const options=[target,...items.slice(0,2)];for(let i=options.length-1;i>0;i--){let k=Math.floor(Math.random()*(i+1));[options[i],options[k]]=[options[k],options[i]]}return options;
}
function advanceQuiz(){
 at++;answers=[];wrongChoices.clear();hinted=false;render();updateHash();
}
function saveLearning(mastered){
 const old=learned[entry.id];const same=old?.signature===signature(entry);
 learned[entry.id]={signature:signature(entry),mastered:mastered||(same&&old.mastered===true),attempts:(same?Number(old.attempts)||0:0)+1,lastMistakes:mistakes};
 try{localStorage.setItem('opening-atlas-learn-v1',JSON.stringify(learned))}catch{}
 renderList();
}
function renderLearning(){
 const pool=ranked(D.filter(e=>e.game===game)),done=pool.filter(isMastered).length;
 $('benefit').textContent=benefit(entry);
 $('mastery').textContent='習得 '+done+'/'+pool.length;
 $('mode-view').setAttribute('aria-pressed',String(!training));$('mode-train').setAttribute('aria-pressed',String(training));
 $('mode-train').disabled=free;
 const ended=at===moves.length;
 $('playback').hidden=training;$('secondary-actions').hidden=training;$('move-panel').hidden=training;$('related').hidden=training;
 $('quiz').hidden=!training||ended;$('finish').hidden=!ended||free;
 if(training&&!ended){
  if(!answers.length)answers=possible(history[at],moves[at]);
  $('quiz-title').textContent='次の定石手は？';$('quiz-progress').textContent=(at+1)+' / '+moves.length+' 手';
  $('quiz-options').replaceChildren();
  for(const m of answers){
   const b=make('button',m,hinted?(m===moves[at]?'correct':wrongChoices.has(m)?'incorrect':''):'');
   b.disabled=hinted;b.onclick=()=>{
    if(m===moves[at]){advanceQuiz();return}
    mistakes++;wrongChoices.add(m);hinted=true;render();
   };$('quiz-options').append(b);
  }
  $('quiz-feedback').textContent=hinted?'この定石の手は '+moves[at]+'。確認して次へ進もう。':(answers.length===1?'候補が1つです。確認して進めよう。':'この手順で打つ手を選ぼう。');
  $('quiz-continue').hidden=!hinted;
 }
 if(ended&&!free){
  if(training&&!completionSaved){completionSaved=true;saveLearning(mistakes===0);$('mastery').textContent='習得 '+pool.filter(isMastered).length+'/'+pool.length}
  const next=recommendation();
  $('finish-title').textContent=training?(mistakes===0?'暗記練習クリア！':'練習完了！'):'手順確認完了！';
  $('finish-text').textContent=(training?(mistakes===0?'全問正解。習得済みに登録しました。':'間違えた手：'+mistakes+'。もう一度、全問正解を目指そう。'):'次は手を隠して、覚えているか試そう。')+(next?'\n次のおすすめ：'+next.name:'\nこの競技のほかの定石も習得済みです。');
  $('retry').textContent=training?'もう一度練習':'暗記練習へ';$('recommend').disabled=!next;$('recommend').textContent=next?'次へ：'+next.name:'すべて習得済み';
  $('recommend').onclick=()=>{if(!next)return;if(!matchesRank(next))$('priority').value='all';const train=training;select(next);if(train)trainingStart()};
 }
}
$('mode-view').onclick=()=>{if(training)trainingEnd()};
$('mode-train').onclick=()=>{if(!training)trainingStart()};
$('quiz-continue').onclick=()=>{if(training&&hinted)advanceQuiz()};
$('retry').onclick=trainingStart;
let [id,step]=location.hash.slice(1).split('/');const linked=ranked(D).find(e=>e.id===id);if(linked&&!['S','A'].includes(linked.priority))$('priority').value='all';select(linked||ranked(D.filter(e=>e.game===game))[0],Number(step)||0);
