'use strict';
const E=window.Engine,D=window.OPENINGS,$=id=>document.getElementById(id), names={go:'囲碁',shogi:'将棋',othello:'オセロ',gomoku:'五目並べ',chess:'チェス'};
let home=true,game='othello',entry=null,history=[],moves=[],at=0,free=false,selected=-1,drop='',timer=null,numbered=true,error='';
let training=false,mistakes=0,wrongCell=-1,hinted=false,completionSaved=false,pendingPromotion=null;
let reviewQueue=null,reviewIndex=0,sessionWeak=new Set(),lastDraw=null;
let resumeState=null;try{resumeState=JSON.parse(localStorage.getItem('opening-atlas-resume')||'null')}catch{}
let learned={};try{const saved=JSON.parse(localStorage.getItem('opening-atlas-learn-v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))learned=saved}catch{}
const signature=e=>'tap-v1:'+e.moves.join(' ');
const isMastered=e=>learned[e.id]?.signature===signature(e)&&learned[e.id]?.mastered===true;
let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('opening-atlas-favs')||'[]'))}catch{}
const make=(tag,text,cls)=>{let x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
function stop(){if(timer){clearInterval(timer);timer=null}$('auto').textContent='自動再生'}
function setCatalog(open){$('catalog').classList.toggle('open',open);$('catalog-toggle').setAttribute('aria-expanded',String(open));$('catalog-arrow').textContent=open?'⌃':'⌄'}
$('catalog-toggle').onclick=()=>{setCatalog(!$('catalog').classList.contains('open'));queueFit()};
function setPage(isHome){home=isHome;$('daily').hidden=!home;$('viewer').hidden=home;document.body.classList.toggle('home-page',home);$('mastery-map').hidden=true;$('map-toggle').setAttribute('aria-expanded','false');if(home){document.body.classList.toggle('playback-visible',false)}}
function showHome(){stop();setSeek(false);setCatalog(false);training=false;free=false;entry=null;setPage(true);historyUrl(location.pathname+location.search);renderTabs();renderList();renderDaily();window.scrollTo({top:0,behavior:'instant'})}
$('home-link').onclick=e=>{e.preventDefault();showHome()};
function select(e,step=0){stop();setPage(false);setSeek(false);setCatalog(false);reviewQueue=null;reviewIndex=0;sessionWeak.clear();lastDraw=null;training=false;mistakes=0;wrongCell=-1;hinted=false;pendingPromotion=null;completionSaved=false;entry=e;game=e.game;history=[E.initial(game)];moves=e.moves.slice();for(let m of moves)history.push(E.apply(history.at(-1),m));at=Math.max(0,Math.min(moves.length,step));free=false;selected=-1;drop='';error='';renderTabs();renderList();render();updateHash();window.scrollTo({top:0,behavior:'instant'});fitBoard()}
function updateHash(){if(!entry||free||home)return;historyUrl('#'+entry.id+'/'+at);resumeState={id:entry.id,at,signature:signature(entry)};try{localStorage.setItem('opening-atlas-resume',JSON.stringify(resumeState))}catch{}renderDaily()}function historyUrl(hash){try{window.history.replaceState(null,'',hash)}catch{}}
const rankNames={S:'暗記必須',A:'優先学習',B:'追加学習',C:'研究・対策'};
const order={S:0,A:1,B:2,C:3};
let popularity=null;
function pop(e){if(e.game!=='othello'||!popularity||popularity.total<200)return null;const r=popularity.entries[e.id];return r&&r.prefix===e.moves.slice(0,e.openingLength||e.moves.length).join(' ')?r:null}
function stars(e){const r=pop(e);return r? r.rate>=.10?'★★★':r.rate>=.03?'★★':r.rate>=.01?'★':'':''}
const ranked=(items)=>items.filter(e=>!e.excludedReason).slice().sort((a,b)=>(order[a.priority]??9)-(order[b.priority]??9));
function matchesRank(e){let r=$('priority').value;return r==='popular'?!!stars(e):r==='draw'?!!e.draw:r==='draw-full'?e.drawStatus==='terminal-example':r==='all'||(r==='recommended'?['S','A'].includes(e.priority):e.priority===r)}
function visibleItems(){let q=$('search').value.trim().toLowerCase().split(/\s+/);const items=ranked(D.filter(e=>e.game===game&&matchesRank(e)&&(!$('onlyfav').checked||favorites.has(e.id))&&q.every(t=>[e.name,e.aliases,e.category,e.moves.join(' '),rankNames[e.priority]].join(' ').toLowerCase().includes(t))));return $('priority').value==='popular'?items.sort((a,b)=>pop(b).rate-pop(a).rate):items}
function renderTabs(){$('tabs').replaceChildren();for(let [g,name] of Object.entries(names)){let b=make('button',name,g===game?'active':'');b.setAttribute('aria-pressed',String(g===game));b.onclick=()=>{$('search').value='';$('onlyfav').checked=false;$('priority').value='recommended';if(home){game=g;renderTabs();renderList();renderDaily()}else select(ranked(D.filter(e=>e.game===g))[0])};$('tabs').append(b)}}
function renderList(){$('popular-option').hidden=game!=='othello';$('popularity-note').hidden=game!=='othello';$('popularity-note').textContent=popularity&&popularity.total>=200?'頻出 ★：黒白R2000以上・'+popularity.total.toLocaleString('ja-JP')+'局中の到達率（★1%以上／★★3%以上／★★★10%以上）':popularity?'上位者棋譜 '+popularity.total+'局：200局未満のため星は未表示':'上位者の採用率：未集計';let items=visibleItems();$('count').textContent=items.length+' / '+ranked(D.filter(e=>e.game===game)).length+' 件';$('list').replaceChildren();for(let e of items){let b=make('button','',`entry ${entry?.id===e.id?'active':''}`),row=make('span','','entry-title');row.append(make('span',e.priority,'rank rank-'+e.priority),make('span',(isMastered(e)?'✓ ':favorites.has(e.id)?'★ ':'')+e.name));if(stars(e))row.append(make('span','頻出 '+stars(e),'popularity-stars'));b.append(row,make('small',rankNames[e.priority]+' · '+e.moves.length+'手'+(e.drawStatus==='terminal-example'?' · 終局32対32':e.draw?' · 序盤候補':'')));b.onclick=()=>{select(e);if(window.matchMedia('(max-width:760px)').matches)window.scrollTo({top:0,behavior:'instant'})};$('list').append(b)}if(!items.length)$('list').append(make('p','該当なし。優先度を「すべて」にすると検索範囲を広げられます。'))}
const svgNS='http://www.w3.org/2000/svg';function svgNode(tag,attrs,parent,text){let e=document.createElementNS(svgNS,tag);for(let [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e}
const chessGlyph={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟︎'},shogiGlyph={K:'玉',R:'飛',B:'角',G:'金',S:'銀',N:'桂',L:'香',P:'歩','+R':'龍','+B':'馬','+S':'全','+N':'圭','+L':'杏','+P':'と'};
function draw(s){let n=s.n,stone=game==='go'||game==='gomoku',othello=game==='othello',size=600,pad=stone?25:othello?20:0,step=stone?(size-2*pad)/(n-1):(size-2*pad)/n;
const board=$('board');const animate=game==='othello'&&lastDraw?.id===entry.id&&Math.abs(lastDraw.at-at)===1?lastDraw.b:null;lastDraw={id:entry.id,at,b:s.b.slice()};board.replaceChildren();let v=svgNode('svg',{viewBox:`0 0 ${size} ${size}`,role:'img','aria-label':names[game]+'の盤面'},board);const defs=svgNode('defs',{},v);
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
if(i===selected)svgNode('rect',{x:cx-step/2,y:cy-step/2,width:step,height:step,fill:'#ead28d',opacity:.48},v);
if(p){if(stone||game==='othello'){let r=step*(stone?.44:.41);svgNode('circle',{cx:cx+1,cy:cy+2,r,fill:'#16130f',opacity:.27},v);svgNode('circle',{cx,cy,r,fill:p==='b'?'url(#black-stone)':'url(#white-stone)',stroke:p==='b'?'#10140f':'#b3aa97','stroke-width':1.2,...(animate&&animate[i]&&animate[i]!==p?{class:'flip-stone'}:{})},v);if(numbered&&!training&&stone&&s.nums[i])svgNode('text',{x:cx,y:cy,'text-anchor':'middle','dominant-baseline':'central','font-size':step*.43,fill:p==='b'?'white':'#282d29','font-weight':700},v,s.nums[i]);}else if(game==='chess'){svgNode('text',{x:cx,y:cy+step*.03,'text-anchor':'middle','dominant-baseline':'central','font-size':step*.82,'font-family':'DejaVu Sans,Segoe UI Symbol,Arial Unicode MS,serif',fill:E.color(game,p)==='w'?'#fffdf4':'#202020',stroke:E.color(game,p)==='w'?'#252525':'#f5efde','stroke-width':1,'paint-order':'stroke'},v,chessGlyph[p])}else{let g=svgNode('g',{transform:`translate(${cx} ${cy}) rotate(${E.color(game,p)==='w'?180:0})`},v);let r=step*.41;svgNode('path',{d:`M${-r} ${r}L${-r*.8} ${-r*.52}L0 ${-r}L${r*.8} ${-r*.52}L${r} ${r}Z`,fill:'#efdbad',stroke:'#8c6637','stroke-width':1.5},g);svgNode('text',{x:0,y:2,'dominant-baseline':'central','text-anchor':'middle','font-size':step*.44,fill:p.startsWith('+')?'#a62b25':'#292018','font-weight':700},g,shogiGlyph[p.toUpperCase()])}}
if(free&&game==='othello'&&!p&&E.flips(s,i).length)svgNode('circle',{cx,cy,r:step*.09,fill:'#d7edb9'},v);
if(i===s.last)markRing(v,cx,cy,step,'#a84d37',false);if(training&&hinted&&at<moves.length){let hint=moveSquares(moves[at]);if(i===wrongCell)markRing(v,cx,cy,step,'#a84d37',true);if(i===hint.to)markRing(v,cx,cy,step,'#e7bb60',false);if(i===hint.from)markRing(v,cx,cy,step,'#e7bb60',true)}
if(free||(training&&at<moves.length)){let h=svgNode('rect',{x:Math.max(0,cx-step/2),y:Math.max(0,cy-step/2),width:step,height:step,fill:'transparent','data-cell':i},v);h.addEventListener('click',()=>training?trainingClick(i):click(i))}}
}
function markRing(v,cx,cy,step,color,dashed){const r=step*.445;const attrs={cx,cy,r,fill:'none','pointer-events':'none'};svgNode('circle',{...attrs,stroke:'#fff1d6','stroke-width':Math.max(1.5,step*.09),opacity:.95},v);svgNode('circle',{...attrs,stroke:color,'stroke-width':Math.max(1.2,step*.055),...(dashed?{'stroke-dasharray':(step*.12)+' '+(step*.08)}:{})},v)}
function moveSquares(m){if(m==='pass')return{from:-1,to:-1};if(['shogi','chess'].includes(game))return{from:m[1]==='*'?-1:E.coord(game,m.slice(0,2)),to:E.coord(game,m.slice(2,4))};return{from:-1,to:E.coord(game,m)}}
function focusBoard(){const board=$('board');if(typeof board.scrollIntoView==='function'){const go=()=>{if(typeof board.getBoundingClientRect==='function'&&typeof window.scrollBy==='function'){const r=board.getBoundingClientRect(),bar=$('playback');const fixed=window.matchMedia('(max-width:760px)').matches&&!bar.hidden;const bottom=window.innerHeight-(fixed?bar.getBoundingClientRect().height:0)-8;if(r.top>=8&&r.bottom<=bottom)return;window.scrollBy({top:r.height>bottom-8?r.top-8:r.top<8?r.top-8:r.bottom-bottom,behavior:'instant'})}else board.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})};if(typeof requestAnimationFrame==='function')requestAnimationFrame(go);else go()}}
function click(i){if(!free)return;let s=history[at],m;error='';if(['chess','shogi'].includes(game)){if(drop){m=drop+'*'+E.label(game,i);drop=''}else if(s.b[i]&&E.color(game,s.b[i])===s.turn){selected=i===selected?-1:i;render();return}else if(selected>=0){m=E.label(game,selected)+E.label(game,i);let p=s.b[selected];if(game==='chess'&&p.toLowerCase()==='p'&&(i<8||i>=56)){let a=prompt('昇格先 q / r / b / n','q');if(!a||!['q','r','b','n'].includes(a))return;m+=a}if(game==='shogi'&&!p.startsWith('+')&&'PLNSBR'.includes(p.toUpperCase())&&(s.turn==='b'?(selected<27||i<27):(selected>=54||i>=54))&&confirm('成りますか？'))m+='+';selected=-1}else return}else m=E.label(game,i);try{let next=E.apply(s,m);history=history.slice(0,at+1).concat(next);moves=moves.slice(0,at).concat(m);at++}catch(e){error=e.message}render()}
function moveTo(i){at=Math.max(0,Math.min(moves.length,i));selected=-1;drop='';error='';render();if(!free)updateHash()}
function setSeek(open){$('seek-panel').hidden=!open;$('seek-toggle').setAttribute('aria-expanded',String(open))}
$('seek-toggle').onclick=()=>setSeek($('seek-panel').hidden);
function fitBoard(){if(home)return;const board=$('board');if(!board.style||typeof board.getBoundingClientRect!=='function')return;if(!window.matchMedia('(max-width:760px)').matches){board.style.removeProperty('--fit-board');return}const r=board.getBoundingClientRect(),top=r.top+window.scrollY,viewport=Math.min(window.innerHeight,window.visualViewport?.height||window.innerHeight);const bar=$('playback');const reserve=bar.hidden?0:Math.ceil(bar.getBoundingClientRect().height-($('seek-panel').hidden?0:$('seek-panel').getBoundingClientRect().height+6));const available=Math.floor(viewport-top-reserve-12);board.style.setProperty('--fit-board',Math.max(180,available)+'px')}
function queueFit(){if(typeof requestAnimationFrame==='function')requestAnimationFrame(fitBoard);else fitBoard()}
window.addEventListener('resize',queueFit);if(window.visualViewport)window.visualViewport.addEventListener('resize',queueFit);
function related(){let prefix=moves.slice(0,at),r=ranked(D.filter(e=>e.game===game&&e.id!==entry.id&&e.moves.length>at&&prefix.every((m,i)=>m===e.moves[i]))).slice(0,6);$('related').replaceChildren(make('span',at?'同じ手順からの別候補':'ほかの定石'));for(let e of r){let b=make('button',e.name);b.onclick=()=>{if(!matchesRank(e))$('priority').value='all';select(e,at)};$('related').append(b)}$('related').hidden=!r.length||training||free;}
function render(){let s=history[at];$('name').textContent=entry.name;$('category').textContent=entry.category;$('description').textContent=entry.description;const p=pop(entry);$('popularity-detail').hidden=entry.game!=='othello';$('popularity-detail').textContent=p?'上位者の到達率 '+(p.rate*100).toFixed(1)+'%（'+p.count+'/'+popularity.total+'局、'+p.prefix.split(' ').length+'手まで） · 集計 '+popularity.generatedAt.slice(0,10):'上位者の採用率：未集計または標本不足';$('rankdetail').replaceChildren(make('span',entry.priority+' '+rankNames[entry.priority],'rank rank-'+entry.priority),make('span',entry.priorityReason));$('source').href=entry.source;$('continuation-source').hidden=!entry.continuationSource;$('continuation-source').href=entry.continuationSource||entry.source;$('fav').textContent=favorites.has(entry.id)?'★':'☆';$('fav').setAttribute('aria-pressed',String(favorites.has(entry.id)));$('status').textContent=game==='othello'&&!s.b.some((_,i)=>E.flips(s,i,'b').length||E.flips(s,i,'w').length)?'終局 · 黒 '+s.b.filter(x=>x==='b').length+' / 白 '+s.b.filter(x=>x==='w').length:(game==='shogi'?(s.turn==='b'?'先手':'後手'):(s.turn==='b'?'黒':'白'))+'の手番'+(free?' · 自由並べ':'');if(game==='othello'&&$('status').textContent.startsWith('終局')===false)$('status').textContent+=' · 黒 '+s.b.filter(x=>x==='b').length+' / 白 '+s.b.filter(x=>x==='w').length;$('numbers').textContent='手数表示 '+(numbered?'ON':'OFF');$('numbers').hidden=training||!['go','gomoku'].includes(game);draw(s);$('hands').replaceChildren();if(game==='shogi'){for(let t of ['w','b']){let v=make('div',t==='b'?'先手持駒：':'後手持駒：');for(let [p,n] of Object.entries(s.hands[t]))if(n>0){let b=make('button',shogiGlyph[p]+n);b.disabled=(!free&&!training)||s.turn!==t||(training&&(hinted||at===moves.length));b.onclick=()=>{drop=p;selected=-1;error='打つ場所を選択';render()};v.append(b)}$('hands').append(v)}}$('range').max=moves.length;$('range').value=at;$('progress').textContent=at+' / '+moves.length+' 手';$('first').disabled=$('back').disabled=at===0;$('next').disabled=$('last').disabled=at===moves.length;$('auto').disabled=free;$('free').textContent=free?'定石手順に戻る':'自由並べを開始';$('notice').textContent=error||(free?(['shogi','chess'].includes(game)?'図面編集用：駒の動き・王手の完全合法判定なし':game==='gomoku'?'自由打ち：禁じ手・勝敗判定なし':game==='go'?'簡易ルール：取り・自殺手・単純コウ対応':'石を返せる場所に着手'):'');$('moves').replaceChildren();moves.forEach((m,i)=>{let b=make('button',`${i+1}. ${m}`,i+1===at?'current':'');b.onclick=()=>{stop();moveTo(i+1);focusBoard()};$('moves').append(b)});related();renderLearning()}
$('search').oninput=renderList;$('priority').onchange=renderList;$('onlyfav').onchange=renderList;$('fav').onclick=()=>{if(favorites.has(entry.id))favorites.delete(entry.id);else favorites.add(entry.id);try{localStorage.setItem('opening-atlas-favs',JSON.stringify([...favorites]))}catch{}renderList();render()};$('first').onclick=()=>{stop();moveTo(0);setSeek(false);focusBoard()};$('back').onclick=()=>{stop();moveTo(at-1);setSeek(false);focusBoard()};$('next').onclick=()=>{stop();moveTo(at+1);setSeek(false);focusBoard()};$('last').onclick=()=>{stop();moveTo(moves.length);setSeek(false);focusBoard()};$('range').oninput=e=>{stop();moveTo(Number(e.target.value))};$('range').onchange=()=>{setSeek(false);focusBoard()};$('auto').onclick=()=>{setSeek(false);if(timer){stop();return}if(at===moves.length)moveTo(0);$('auto').textContent='停止';timer=setInterval(()=>{moveTo(at+1);if(at===moves.length)stop()},850)};$('numbers').onclick=()=>{numbered=!numbered;render()};$('free').onclick=()=>{stop();if(training){trainingEnd()}if(free){select(entry,Math.min(at,entry.moves.length));return}free=true;history=history.slice(0,at+1);moves=moves.slice(0,at);render()};$('copy').onclick=async()=>{let url=location.href.split('#')[0]+'#'+entry.id+'/'+Math.min(at,entry.moves.length);try{await navigator.clipboard.writeText(url);$('copy').textContent='コピー済み';setTimeout(()=>$('copy').textContent='リンクをコピー',1200)}catch{prompt('共有リンク',url)}};document.addEventListener('keydown',e=>{if(home||training||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();moveTo(at+1)}if(e.key==='ArrowLeft'){e.preventDefault();stop();moveTo(at-1)}});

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
function trainingStart(queue=null){
 stop();if(free)select(entry,0);
 training=true;mistakes=0;wrongCell=-1;hinted=false;pendingPromotion=null;completionSaved=false;sessionWeak.clear();reviewQueue=Array.isArray(queue)&&queue.length?[...new Set(queue)].filter(i=>Number.isInteger(i)&&i>=0&&i<moves.length).sort((a,b)=>a-b):null; if(reviewQueue&&!reviewQueue.length)reviewQueue=null;reviewIndex=0;
 at=reviewQueue?reviewQueue[0]:0;selected=-1;drop='';error='';render();updateHash();focusBoard();
}
function trainingEnd(){
 training=false;reviewQueue=null;reviewIndex=0;wrongCell=-1;hinted=false;pendingPromotion=null;selected=-1;drop='';error='';render();
}
function wrongAnswer(i){
 mistakes++;sessionWeak.add(at);wrongCell=i;hinted=true;pendingPromotion=null;selected=-1;drop='';render();
}
function answerMove(m,i){
 if(m===moves[at])advanceQuiz();else wrongAnswer(i);
}
function trainingClick(i){
 if(!training||hinted||pendingPromotion||at===moves.length)return;
 const s=history[at],target=moves[at];
 if(target==='pass')return;
 if(!['shogi','chess'].includes(game)){
  if(s.b[i])return;
  answerMove(E.label(game,i),i);return;
 }
 if(drop){answerMove(drop+'*'+E.label(game,i),i);return}
 if(s.b[i]&&E.color(game,s.b[i])===s.turn){selected=i===selected?-1:i;render();return}
 if(selected<0)return;
 const p=s.b[selected],m=E.label(game,selected)+E.label(game,i);
 try{E.apply(s,m)}catch(e){wrongAnswer(i);return}
 let choices=null;
 if(game==='chess'&&p.toLowerCase()==='p'&&(i<8||i>=56))choices=[['q','クイーン'],['r','ルーク'],['b','ビショップ'],['n','ナイト']];
 if(game==='shogi'&&!p.startsWith('+')&&'PLNSBR'.includes(p.toUpperCase())&&(s.turn==='b'?(selected<27||i<27):(selected>=54||i>=54)))choices=[['+','成る'],['','成らない']];
 if(choices){pendingPromotion={m,i,choices};render();return}
 answerMove(m,i);
}
function advanceQuiz(){
 if(reviewQueue){reviewIndex++;at=reviewIndex<reviewQueue.length?reviewQueue[reviewIndex]:moves.length}else at++;wrongCell=-1;hinted=false;pendingPromotion=null;selected=-1;drop='';error='';render();updateHash();
}
const DAY=86400000,intervals=[1,3,7,14,30];
function record(e){const r=learned[e.id];return r?.signature===signature(e)?r:null}
function due(e){const r=record(e);return !!r&&(r.dueAt||0)<=Date.now()}
function weak(e){const r=record(e);return Array.isArray(r?.weak)?r.weak.filter(i=>Number.isInteger(i)&&i>=0&&i<e.moves.length):[]}
function saveLearning(mastered){
 const old=record(entry),previous=weak(entry),tested=reviewQueue||moves.map((_,i)=>i);
 const remaining=[...new Set([...previous.filter(i=>!tested.includes(i)),...sessionWeak])].sort((a,b)=>a-b);
 const stage=mastered&&!remaining.length?Math.min((old?.stage??-1)+1,intervals.length-1):0;
 const fullMastered=(!reviewQueue&&mastered)||old?.mastered===true;
 learned[entry.id]={signature:signature(entry),mastered:fullMastered,attempts:(Number(old?.attempts)||0)+1,lastMistakes:mistakes,weak:remaining,stage,dueAt:Date.now()+DAY*intervals[stage],lastAt:Date.now()};
 try{localStorage.setItem('opening-atlas-learn-v1',JSON.stringify(learned))}catch{}
 renderList();
}
function studyPool(){return ranked(D.filter(e=>e.game===game))}
function dailyPick(){
 const pool=studyPool(),reviews=pool.filter(due).sort((a,b)=>(record(a)?.dueAt||0)-(record(b)?.dueAt||0));
 if(reviews.length)return{e:reviews[0],review:true,count:reviews.length};
 const next=pool.find(e=>!isMastered(e));return next?{e:next,review:false,count:0}:null;
}
function family(e){return e.category.includes(' / ')?e.category.split(' / ').at(-1):e.category}
function renderDaily(){
 const pool=studyPool(),pick=dailyPick(),done=pool.filter(isMastered).length;
 $('daily-name').textContent=pick?pick.e.name:'今日は復習完了';
 $('daily-status').textContent=pick?(pick.review?'復習待ち '+pick.count+' 件':'おすすめ順で学ぶ · '+done+'/'+pool.length+' 習得'):'次の復習日まで自由に研究できます';
 $('daily-start').disabled=!pick;$('daily-start').textContent=pick?.review?'復習する':'始める';
 $('daily-start').onclick=()=>{if(!pick)return;const q=pick.review?weak(pick.e):[];select(pick.e);if(pick.review)trainingStart(q);else focusBoard()};
 const prev=resumeState&&D.find(e=>e.id===resumeState.id&&e.game===game&&signature(e)===resumeState.signature);
 $('resume').hidden=!prev;$('resume').textContent='前回の続き';
 const step=resumeState?.at||0;$('resume').onclick=()=>{if(prev){select(prev,step);focusBoard()}};
 if(home&&!$('mastery-map').hidden)renderMap();
}
function renderMap(){
 const pool=studyPool(),groups=new Map();for(const e of pool){const k=family(e);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e)}
 $('map-count').textContent=pool.filter(isMastered).length+'/'+pool.length+' 習得 · 復習 '+pool.filter(due).length+' 件';
 $('map-groups').replaceChildren();
 for(const [name,items] of groups){const section=make('section','','map-group');section.append(make('h3',name+'　'+items.filter(isMastered).length+'/'+items.length));const grid=make('div','','map-grid');
 for(const e of items){const done=isMastered(e),ready=due(e),b=make('button','','map-tile'+(done?' mastered':'')+(ready?' due':'')+(e.id===entry?.id?' current':''));b.append(make('span',e.name),make('small',ready?'復習時期':done?'習得 印':record(e)?'練習中':e.priority+' · 未習得'));b.onclick=()=>{select(e);$('mastery-map').hidden=true;$('map-toggle').setAttribute('aria-expanded','false');focusBoard()};grid.append(b)}
 section.append(grid);$('map-groups').append(section)}
}
$('map-toggle').onclick=()=>{const el=$('mastery-map');el.hidden=!el.hidden;$('map-toggle').setAttribute('aria-expanded',String(!el.hidden));if(!el.hidden)renderMap()};
let gesture=null,ignoreTapUntil=0;
$('board').addEventListener('pointerdown',e=>{if(!home&&!training&&!free&&e.pointerType!=='mouse')gesture={x:e.clientX,y:e.clientY,id:e.pointerId}});
$('board').addEventListener('pointercancel',()=>{gesture=null});
$('board').addEventListener('pointerup',e=>{const g=gesture;gesture=null;if(!g||g.id!==e.pointerId||training||free)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){stop();moveTo(at+(dx<0?1:-1));ignoreTapUntil=Date.now()+250}});
window.addEventListener('hashchange',()=>{const [id,step]=location.hash.slice(1).split('/');const e=D.find(x=>x.id===id&&!x.excludedReason);if(e){select(e,Number(step)||0);focusBoard()}else showHome()});
function renderLearning(){
 $('benefit').textContent=benefit(entry);$('board-note').textContent=training?'':(free?'自由並べ：評価や最善性は未検証です。':entry.description);
 
 $('mode-view').hidden=!training;$('mode-train').hidden=training||free||at===moves.length;
 const ended=at===moves.length;
 $('playback').hidden=training;document.body.classList.toggle('playback-visible',!training);$('secondary-actions').hidden=training&&!ended;$('move-panel').hidden=training;const terminal=game==='othello'&&!history[at].b.some((_,i)=>E.flips(history[at],i,'b').length||E.flips(history[at],i,'w').length);$('free').hidden=!free&&terminal;$('copy').hidden=free;
 $('quiz').hidden=!training||ended;$('finish').hidden=!ended||free;
 if(training&&!ended){
  const target=moves[at],pieceGame=['shogi','chess'].includes(game);
  $('quiz-title').textContent=target==='pass'?'パスする局面':pieceGame?'駒を選び、移動先をタップ':'次の一手を盤面でタップ';
  $('quiz-progress').textContent=reviewQueue?'苦手復習 '+(reviewIndex+1)+' / '+reviewQueue.length:(at+1)+' / '+moves.length+' 手';
  $('quiz-options').replaceChildren();$('quiz-options').hidden=true;
  if(pendingPromotion&&!hinted){
   $('quiz-options').hidden=false;
   const pending=pendingPromotion;
   for(const [suffix,label] of pending.choices){const b=make('button',label);b.onclick=()=>answerMove(pending.m+suffix,pending.i);$('quiz-options').append(b)}
   const cancel=make('button','選び直す');cancel.onclick=()=>{pendingPromotion=null;selected=-1;render()};$('quiz-options').append(cancel);
  }else if(target==='pass'&&!hinted){
   $('quiz-options').hidden=false;const b=make('button','パス');b.onclick=()=>advanceQuiz();$('quiz-options').append(b);
  }
  $('quiz-feedback').textContent=hinted?'この定石の次の手は金色のリング。確認して進もう。':pendingPromotion?'成り・昇格を選択':drop?'持駒を打つ場所をタップ':pieceGame?'定石どおりに駒を動かそう。':'候補表示なし。覚えている場所をタップしよう。';
  $('quiz-continue').hidden=!hinted;
 }
 if(ended&&!free){
  if(training&&!completionSaved){completionSaved=true;saveLearning(mistakes===0)}
  const next=recommendation();
  $('finish-title').textContent=training?(reviewQueue?'苦手復習 完了':mistakes===0?'習得の印を獲得！':'練習完了！'):'手順確認完了！';
  $('finish-text').textContent=training?(mistakes===0?(reviewQueue?'復習記録を更新':'全問正解'):'ミス '+mistakes+' 手'):'';
  const weakHands=weak(entry);
  $('retry').textContent=training?(weakHands.length?'苦手な手を復習':'もう一度練習'):'暗記練習へ';
  $('retry').onclick=()=>trainingStart(training&&weakHands.length?weakHands:null);
  $('recommend').disabled=!next;$('recommend').textContent=next?'次へ：'+next.name:'すべて習得済み';
  $('recommend').onclick=()=>{if(!next)return;if(!matchesRank(next))$('priority').value='all';const train=training;select(next);if(train)trainingStart();else focusBoard()};
 }
 queueFit();
}
$('mode-view').onclick=()=>{if(training){trainingEnd();focusBoard()}};
$('mode-train').onclick=()=>{if(!training)trainingStart()};
$('quiz-continue').onclick=()=>{if(training&&hinted)advanceQuiz()};
let [id,step]=location.hash.slice(1).split('/');const linked=ranked(D).find(e=>e.id===id);if(linked&&!['S','A'].includes(linked.priority))$('priority').value='all';const stored=resumeState&&D.find(e=>e.id===resumeState.id&&signature(e)===resumeState.signature);if(linked)select(linked,Number(step)||0);else{if(stored)game=stored.game;showHome()}

// The site consumes only a small public aggregate. No raw games or player IDs enter the browser.
async function loadPopularity(){
 const urls=['popularity.json','https://raw.githubusercontent.com/shinp-dev/opening-atlas/main/popularity.json'];
 for(const url of urls){try{const res=await fetch(url,{cache:'no-cache',credentials:'omit'});if(!res.ok)continue;const p=await res.json();if(p.version!==1||p.minRating!==2000||!Number.isInteger(p.total)||p.total<0||typeof p.generatedAt!=='string'||!p.entries||!p.generatedAt)continue;if(!popularity||p.generatedAt>popularity.generatedAt)popularity=p}catch{}}
 renderList();if(entry&&!home)render();
}
if(typeof fetch==='function')loadPopularity();
