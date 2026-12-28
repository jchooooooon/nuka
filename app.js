(()=>{'use strict';
const D=window.NUKA_DATA,M=window.NukaModel,$=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q));
const URL=location.origin+location.pathname; // 어디에 배포해도 지금 주소를 공유
let s=M.initial();
let view='home',group='veg',page=0,modal='',foodPreview=null,busy=false,activeAction="",pointer=null,holdRAF=0,toastTimer=0,audio=null,progressSave=0;
const stageEl=$('#scene'),art=$('#scene-art'),canvas=$('#effects'),ctx=canvas.getContext('2d'),piece=$('#food-piece'),sheet=$('#sheet'),images=new Map();
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const grams=n=>{const v=M.amount(n,s.kg);return (v>=10?Math.round(v):v).toLocaleString('ko-KR',{maximumFractionDigits:1})+' g';}; // 10 g 이상은 집 저울로 잴 수 있게 정수로
const objectName=name=>name+((name.charCodeAt(name.length-1)-44032)%28?'을':'를');
const findFood=id=>D.foods.find(f=>f.id===id),food=()=>findFood(s.food?.id),aroma=id=>D.aromas.find(a=>a.id===id);
const foodsPerPage=()=>innerHeight>=760?12:innerHeight>=600?9:6; // 화면 높이에 맞춰 4·3·2줄 (인스타 안 브라우저는 더 낮다)
/* 32가지 모두 냉장고에서 절인다. 상하기 쉬운 재료는 실온 시간도 알린다 */
const coldText=f=>'냉장고에서 절여요'+(f.cold2h?' · 실온에 2시간 넘게 두지 않아요':'');
const time=f=>f.time;
const allergyText=f=>/요\.$/.test(f.allergy)?f.allergy:f.allergy===f.name?`${f.name}에 알레르기가 있으면 피해요.`:`${f.allergy}`;
// 진행 상황은 이 기기 브라우저에만 저장해 새로고침해도 이어서 한다
const SAVE_KEY='nuka-kitchen-v1';
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({s}));}catch{}}
try{const v=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(v&&v.s)s=M.restore(v.s,D);}catch{}
/* 누카 만들기와 재료 체험은 저마다 이어 할 자리를 가진다 */
const nukaResume=()=>M.making(s)?`누카 이어서 만들기 (${M.stepOf(s)}/${M.steps.length})`:'';
const foodResume=()=>M.tasting(s)?`재료 이어서 하기 (${food().name})`:'';
let used=false;
function toast(text){clearTimeout(toastTimer);$('#scene-toast').textContent=text;$('#scene-toast').hidden=false;toastTimer=setTimeout(()=>$('#scene-toast').hidden=true,2300);}
function frame(n,extra=false){art.classList.toggle('extra',extra===true);art.classList.toggle('preparation',extra==='prep');art.style.backgroundPosition=(n%2?'100%':'0%')+' '+(n>1?'100%':'0%');}
function motion(){}
function sound(kind='tap'){if(!s.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(kind==='chop'?230:520,t);o.frequency.exponentialRampToValueAtTime(kind==='chop'?85:680,t+.07);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.13);}catch{}}
const sheetPages=NukaSheets.create(sheet);
function open(title,html,type){if(busy)return;stopGesture();modal=type;sheet.dataset.kind=type;if(!sheet.open)sheet.showModal();sheetPages.open(title,html,type);}
function close(){sheet.close();modal='';}
function primary(text,action,extra=''){return `<button class="primary" data-action="${action}" ${extra}>${text}</button>`;}
function setText(line,sub='',guide=''){ $('#line').textContent=line;$('#subline').textContent=sub;$('#gesture-guide').textContent=guide;$('#gesture-guide').hidden=!guide;}
const configs={
 ready:()=>['깨끗한 도구와 쌀겨를 준비해요.',`볶은 쌀겨 ${grams(439)}`,'쌀겨 담기','add'],
 salt:()=>['식힌 물에 소금을 넣어요.',`물 ${grams(439)} + 소금 ${grams(52.9)}`,'소금 넣기','add'],
 dissolve:()=>['바닥의 소금까지 충분히 녹여요.','바닥에 남은 소금까지 고르게 녹여요.','저어 녹이기','stir'],
 pour:()=>['소금물을 넣고 고르게 섞어요.','세 번 나누어 붓고 매번 골고루 섞어요.','소금물 넣고 섞기','mix-batch'],
 mix:()=>['바닥부터 부드럽게 섞어요.','마른 쌀겨가 없도록 고르게','이어서 섞기','mix-batch'],
 starter:()=>['숙성 누카를 더해줄게요.',`숙성 누카 ${grams(66.1)} · 없으면 없이 만들어도 돼요.`,'숙성 누카 넣기','add'],
 aroma:()=>['어떤 풍미로 만들어볼까요?','다시마·건고추도 선택 재료예요.','풍미 고르기','aromas'],
 fold:()=>['취향을 담아 마지막으로 섞어요.',s.aromas.length?s.aromas.map(id=>aroma(id).name).join(' · '):'풍미를 더하지 않은 기본 누카','고르게 섞기','stir'],
 ferment:()=>['이제 누카를 길들일 시간이에요.','약 10일–3주 동안 매일 섞으며 냄새와 겉면을 살펴요.','발효 방법 보기','ferment'],
 done:()=>['누카 완성!',`내 누카 ${s.kg} kg이 준비됐어요. 이제 좋아하는 재료를 담가 볼까요?`,'담글 재료 고르기','quick-foods']
};
function render(){
 const isHome=view==='home',hasFood=view==='food'&&food();
 stageEl.dataset.view=view;$('#app').classList.toggle('is-home',isHome);$('#landing-title').hidden=!isHome;$('#quantity').textContent=isHome?'':'';
 $('#detail').hidden=isHome;$('#progress-track').hidden=true;piece.hidden=true;
 const served=hasFood&&s.food.stage==='served';$('#app').classList.toggle('is-result',!!served);$('#taste-note').hidden=!served;$('#taste-note').textContent=served?food().experience.cue:'';$('#detail').textContent=served?'직접 담그는 법':'? 요령';$('#detail').setAttribute('aria-label',served?'직접 담그는 법':'현재 단계 자세히 보기');
 $('#controls').innerHTML='';$('#controls').classList.remove('pair');
 if(isHome){frame(0);$('#chapter').textContent='작은 발효 공방';setText('오늘, 나만의 누카를 만들어볼까요?','누카는 쌀겨에 소금물을 섞어 발효시킨 절임 바닥이에요. 채소를 묻어 두면 누카 절임이 돼요.');
  const nuka=nukaResume(),tasting=foodResume(),link=(text,action)=>`<button class="resume-button" data-action="${action}">${text}</button>`,links=[];
  let main='';if(nuka){main=primary(nuka,'resume-nuka');if(tasting)main+=`<button class="secondary" data-action="resume-food">${tasting}</button>`;}else if(tasting)main=primary(tasting,'resume-food');else if(s.phase==='done')main=primary('재료 담그기','quick-foods');else main=primary('새로 만들어 보기','new-game');
  if(nuka||tasting||s.phase==='done')links.push(link(nuka?'처음부터 새로':'누카 새로 만들기','new-game'));if(nuka||tasting||s.phase!=='done')links.push(link(nuka||tasting?'다른 재료 고르기 →':'재료부터 체험하기 →','quick-foods'));
  $('#controls').innerHTML=main+`<div class="home-links">${links.join('')}</div>`;}
 else if(hasFood){renderFood();}
 else if(view==='pantry'){frame(0);$('#chapter').textContent='취향을 담그는 시간';setText('어떤 재료를 담가볼까요?',`채소·과일·별미·실험, ${D.foods.length}가지 재료.`);$('#controls').innerHTML=primary('재료 고르기','foods');}
 else if(s.phase==='batch'){frame(0);showStep();$('#chapter').textContent='첫 번째 · 나의 한 통';setText('얼마나 만들어볼까요?','양에 맞춰 모든 재료를 계량해드릴게요.');$('#controls').innerHTML=`<div class="control-row"><select id="kg" aria-label="만들 누카 양"><option value="1">1 kg</option><option value="5">5 kg</option><option value="10">10 kg</option></select>${primary('재료 준비하기','begin')}</div>`;$('#kg').value=s.kg;$('#kg').onchange=e=>{s.kg=Number(e.target.value);save();showStep();};}
 else{const p=s.phase,c=configs[p]();showStep();$('#chapter').textContent=p==='done'?'누카 완성':p==='ferment'?'발효를 기다리며':p==='aroma'?'내 취향 더하기':'오늘의 누카 만들기';setText(c[0],c[1]);$('#controls').classList.toggle('pair',p==='starter');$('#controls').innerHTML=primary(c[2],c[3])+(p==='starter'?'<button class="secondary" data-action="no-starter">숙성 누카 없이 만들기</button>':'');
   if(p==='pour')frame(1);else if(['mix','fold'].includes(p))frame(2);else if(['ferment','done'].includes(p))frame(3,true);else if(p==='dissolve')frame(2,'prep');else if(p==='salt')frame(1,'prep');else if(p==='ready')frame(0,'prep');else if(p==='starter')frame(3,'prep');else frame(0);
   if(['dissolve','pour','mix','fold'].includes(p)){$('#progress-track').hidden=false;$('#progress-fill').style.width=(s.progress*100)+'%';}
 }
 if(busy&&activeAction==='taste-food')setText('꺼내서 한입 맛봐요.','');
 $$('#controls button').forEach(b=>{b.disabled=busy;if(busy&&b.classList.contains('primary'))b.textContent=activeAction==='taste-food'?'맛보는 중…':'만드는 중…';});['#home','#menu','#detail'].forEach(id=>$(id).disabled=busy);stageEl.setAttribute('aria-busy',String(busy));draw();
 /* 단추가 새로 그려져 키보드 선택이 사라졌으면 다음 단추로 옮긴다 */
 if(used&&!busy&&!sheet.open&&(!document.activeElement||document.activeElement===document.body))$('#controls .primary')?.focus({preventScroll:true});
}
function showStep(){$('#quantity').textContent=`${M.stepOf(s)}/${M.steps.length}단계 · ${s.kg} kg`;}
function renderFood(){const f=food(),p=s.food,n=M.cuts[f.id]||1;$('#chapter').textContent=f.name;$('#quantity').textContent=f.unknown?'절임 시간 정보 없음':`절임 ${time(f)}`;
 if(p.stage==='prep'){frame(1,true);setText(`${f.name}, 먹기 좋게 손질해요.`,f.id==='pumpkin'?'5mm 얇은 조각':'손질한 조각을 한 번에 담아요.','');$('#controls').innerHTML=primary('썰어서 담기','chop');}
 else if(p.stage==='place'){frame(2,true);setText(`${objectName(f.name)} 누카에 담아요.`,n>1?'조각을 모아 한 번에 담아요.':'','');$('#controls').innerHTML=primary('집어서 담기','place');}
 else if(p.stage==='taste'){frame(2,true);setText(f.unknown?'알맞은 절임 시간이 알려지지 않았어요.':`절임 시간 · ${time(f)}`,`${coldText(f)}.${f.unknown?'':' 크기와 누카 상태에 따라 시간이 달라요.'}`);$('#controls').innerHTML=primary('꺼내서 맛 알아보기','serve-food');}
 else{frame(2,true);setText(f.experience.title,f.experience.feel);$('#controls').innerHTML=primary('다른 재료 체험하기','next-food');}
}
function complete(){M.advance(s);save();render();}
async function perform(kind,duration,commit){
 if(busy)return false;busy=true;activeAction=kind;render();sound(kind==='prepare-food'?'chop':'tap');
 let ok=false;try{ok=await performer.play(kind,duration);if(ok&&commit)commit();else toast('그림을 불러오지 못했어요. 한 번 더 눌러주세요.');}catch{toast('그림을 불러오지 못했어요. 한 번 더 눌러주세요.');}finally{busy=false;activeAction="";save();render();}return ok;
}
function addIngredient(){const p=s.phase;return perform(p==='ready'?'bran':p==='salt'?'salt':'starter',1550,()=>M.advance(s));}
function placeFood(){
 if(busy||s.food?.stage!=='place')return;
 return perform('place',M.cuts[s.food.id]?1100:1700,()=>M.finishFood(s));
}
function chopFood(){
 if(busy||s.food?.stage!=='prep')return;
 return perform('prepare-food',2100,()=>M.finishFood(s));
}
function mixBatch(){
 if(busy||!['pour','mix'].includes(s.phase))return;
 return perform('blend',4200,()=>M.finishMix(s));
}
function stopGesture(){pointer=null;performer.gesture(null);save();}
function fermentationHTML(){return `<div class="notice"><strong>누카가 익는 데 약 10일–3주</strong><br>온도와 관리에 따라 달라져요. 여기서 섞기를 끝냈다고 바로 먹을 수 있는 것은 아니에요.</div><ol><li><strong>길들이기:</strong> 씻어 물기를 뺀 양배추 겉잎이나 무 껍질을 넣어 두어요.</li><li><strong>매일:</strong> 하루 두 번쯤 바닥부터 섞고, 겉면을 평평하게 다듬어요.</li><li><strong>2–3일마다:</strong> 넣어 둔 채소를 새것으로 갈아요. 꺼낸 채소는 먹지 않고 버려요.</li></ol><h3>다 익었는지 볼 점</h3><ul><li>생쌀겨 냄새가 줄고, 고소하면서 새콤한 냄새가 나요.</li><li>된장처럼 촉촉하고 부드럽게 뭉쳐져요.</li><li>넣어 둔 채소의 숨이 죽고 누카 향이 배어요.</li><li>날짜나 냄새 하나만 보고 정하지 말고 함께 살펴요.</li></ul><h3>흰 막과 곰팡이 구분하기</h3><ul><li><strong>흰 막:</strong> 얇고 평평하게 퍼져 있으면 대개 효모예요. 두꺼우면 걷어 내고, 얇으면 잘 섞어요.</li><li><strong>곰팡이:</strong> 솜털처럼 보송하거나 파랑·초록·검정·빨강 점이 보여요. 맛보지 말고 버려요.</li><li>썩은 냄새가 나거나 구분하기 어려우면 버려요.</li></ul><h3>두는 곳에 따라</h3><ul><li><strong>실온:</strong> 냉장고보다 빨리 익어요. 적힌 절임 시간보다 일찍 꺼내 확인하고, 더운 날은 더 자주 살펴요.</li><li><strong>냉장고:</strong> 천천히 익어서 누카를 길들이는 데 더 오래 걸려요.</li></ul><p class="muted">팔려고 만든다면 산도·염도·미생물 검사와 보관 기한 확인이 따로 필요해요.</p>`;}
/* 숙성 누카를 넣는지(starter)에 따라 표, 합계, 순서가 함께 바뀐다 */
function batchHTML(starter=s.starter){const base=439+439+52.9+(starter?66.1:0),total=base+s.aromas.reduce((n,id)=>n+(aroma(id).amount||0),0),few=s.aromas.some(id=>!aroma(id).amount);return `<p class="muted">${s.kg} kg 기준 참고 배합${starter?'':' · 숙성 누카 없이'}</p><dl class="recipe-grid"><dt>볶은 쌀겨</dt><dd>${grams(439)}</dd><dt>물</dt><dd>${grams(439)}</dd><dt>소금</dt><dd>${grams(52.9)}</dd>${starter?`<dt>숙성 누카</dt><dd>${grams(66.1)}</dd>`:''}${s.aromas.map(id=>{const a=aroma(id);return `<dt>${esc(a.name)}</dt><dd>${a.amount?grams(a.amount):'소량'}</dd>`}).join('')}</dl><p class="muted">모두 더하면 ${grams(total)}${few?'과 소량의 풍미 재료':''}이에요. ${s.kg} kg에 가깝게 맞춘 양이라 조금 달라요.</p><ol><li>식품용 재료인지 확인하고 통과 도구를 씻어 소독해요.</li><li>끓여 식힌 물에 소금을 완전히 녹여요.</li><li>쌀겨에 소금물을 세 번 나누어 넣고 매번 골고루 섞어요.</li>${starter?`<li>숙성 누카${s.aromas.length?'와 고른 풍미':''}를 더해 바닥부터 고르게 섞어요.</li>`:s.aromas.length?'<li>고른 풍미를 더해 바닥부터 고르게 섞어요.</li>':''}<li>겉면과 가장자리를 다듬고, 익는 동안 매일 살펴요.</li></ol>${starter?'':'<p>숙성 누카 없이 만들면 익는 데 더 오래 걸려요.</p>'}${s.aromas.length?`<h3>내가 더한 풍미</h3>${s.aromas.map(id=>{const a=aroma(id);return `<p><strong>${a.name} · ${a.flavor}</strong><br>${a.method}${a.allergy?` 알레르기: ${a.allergy}`:''}</p>`}).join('')}`:''}`;}
function showAromas(){open('내 취향의 풍미',`<p class="muted">넣기 전에 풍미를 골라요. 하나도 고르지 않아도 괜찮아요.</p><div class="flavors">${D.aromas.map(a=>`<button class="flavor" data-aroma="${a.id}" aria-pressed="${s.aromas.includes(a.id)}"><strong>${a.name}</strong><small>${a.flavor}${a.allergy?' · 생선':''}</small><small>${a.amount?'약 '+grams(a.amount):'소량'}</small></button>`).join('')}</div>${primary(s.aromas.length?'선택한 풍미 더하기':'기본 누카로 만들기','apply-aromas')}<details><summary>재료별 넣는 방법</summary>${D.aromas.map(a=>`<p><strong>${a.name}</strong><br>${a.method}${a.allergy?` 알레르기: ${a.allergy}`:''}</p>`).join('')}</details>`,'aromas');}
function showFoods(){const list=D.foods.filter(f=>f.group===group),pages=Math.ceil(list.length/foodsPerPage());page=Math.min(page,pages-1);open('오늘 담글 재료',`<div class="filter-bar">${[['veg','채소'],['fruit','과일'],['special','별미'],['lab','실험']].map(([id,name])=>`<button data-group="${id}" class="${id===group?'selected':''}" aria-pressed="${id===group}">${name}</button>`).join('')}</div>${group==='lab'?'<div class="notice">좋고 싫음이 갈리거나 실패한 적이 있는 재료예요. 맛있다고 장담할 수 없어요. 누카를 따로 덜어 담그고, 쓴 누카는 원래 통에 다시 넣지 않아요.</div>':''}<div class="food-grid">${list.slice(page*foodsPerPage(),page*foodsPerPage()+foodsPerPage()).map(f=>`<button class="food-card" data-food="${f.id}">${foodImage(f,true)}<span>${f.name}</span>${f.tag?`<em class="lab-tag">${f.tag}</em>`:''}<small class="food-time">${time(f).split(' / ')[0]}</small></button>`).join('')}</div>${pages>1?`<div class="pager"><button class="quiet" data-action="page-food-prev" ${page===0?'disabled':''}>← 이전</button><span>${page+1} / ${pages}</span><button class="quiet" data-action="page-food-next" ${page===pages-1?'disabled':''}>다음 →</button></div>`:''}`,'foods');}
function foodImage(f,decorative=false){const b=NukaStage.spriteBounds[f.id];return `<svg class="food-icon" viewBox="${b.join(' ')}" ${decorative?'aria-hidden="true"':`role="img" aria-label="${esc(f.name)}"`}><defs><clipPath id="food-crop-${f.id}"><rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/></clipPath></defs><image href="assets/${f.id==='natto'?'natto-v27':f.id}.webp" width="180" height="180" preserveAspectRatio="xMinYMin meet" clip-path="url(#food-crop-${f.id})"/></svg>`;}
function foodDetails(f){const special=f.group!=='veg',cut=!!M.cuts[f.id];return `<div class="food-hero">${foodImage(f)}<div><strong>${f.name}</strong><div class="time-tag">${f.unknown?'절임 시간 정보 없음':`절임 시간 ${time(f)}`}</div><span class="cold-line">${coldText(f)}</span></div></div><div class="taste-row"><div><small>담그기 전</small>${f.before}</div><div><small>담근 뒤</small>${f.after}</div></div><p>${f.prep}</p><p class="allergy"><strong>알레르기</strong> ${allergyText(f)}</p>${special?'<div class="notice">누카를 따로 조금 덜어서 담가요. 쓴 누카는 원래 통에 다시 넣지 않아요.</div>':''}<p class="muted">${cut?'작게 자를수록 빨리 절여져요. ':''}누카 상태와 온도에 따라 시간과 맛이 달라져요.</p>`;}

function previewFood(id){foodPreview=id;const f=findFood(id);open(f.name,`<button class="back-link" data-action="foods">← 다른 재료</button>${foodDetails(f)}${primary('이 재료로 해보기','choose-food')}`,'food-detail');}
function showDetail(){if(view==='food'&&food()){showPractical(food());return;}const p=s.phase;const info={batch:'1 kg 기준으로 볶은 쌀겨 439 g, 물 439 g, 소금 53 g이 들어가요. 숙성 누카가 있으면 66 g을 더해요. 양을 바꾸면 모두 다시 계산해 드려요.',ready:'식품용 볶은 쌀겨를 사용하고, 깨끗한 식품용 용기와 도구를 준비해요.',salt:`끓여 식힌 물 ${grams(439)}에 소금 ${grams(52.9)}을 넣어요. 뜨거운 물을 누카에 바로 붓지 않아요.`,dissolve:'바닥에 소금이 남지 않도록 충분히 저어 완전히 녹여요.',pour:'한 번에 모두 붓지 않고 세 번 나눠 넣어요. 부을 때마다 골고루 섞어요.',mix:'마른 쌀겨가 남지 않게 바닥과 가장자리부터 고르게 섞어요.',starter:`숙성 누카 ${grams(66.1)}을 넣고 고르게 섞어요. 숙성 누카는 이미 잘 익은 누카예요. 누카 절임을 하는 가게나 온라인에서 '발효 누카(누카도코)'로 사거나, 누카를 키우는 사람에게 조금 나눠 받아요. 없으면 '숙성 누카 없이 만들기'를 눌러요. 그러면 배합표에서도 빠지고, 익는 데 더 오래 걸려요.`,fold:'고른 풍미를 골고루 섞고 겉면과 가장자리를 다듬어요. 다시마와 건고추는 넣지 않아도 돼요.'};open('오늘 단계의 작은 요령',['ferment','done'].includes(p)?fermentationHTML():`<p>${info[p]||'원하는 재료와 풍미를 골라요. 배합과 방법은 여기서 다시 볼 수 있어요.'}</p><details><summary>배합 전체 보기</summary>${batchHTML()}</details>`,'info');}
function menu(){open('부엌 메뉴',`<div class="menu-list">${nukaResume()?`<button data-action="resume-nuka">${nukaResume()}</button>`:''}${foodResume()?`<button data-action="resume-food">${foodResume()}</button>`:''}<button data-action="quick-foods">다른 재료 체험하기</button><button data-action="practical">직접 만드는 법</button><button data-action="new-game">누카 만들기 처음부터</button><button data-action="share">앱 공유하기</button><button data-action="sound">효과음 ${s.sound?'끄기':'켜기'}</button></div>`,'menu');}
function showPractical(f){
 if(!f){open('누카 직접 만들기',batchHTML()+`<details><summary>발효와 매일 돌보기</summary>${fermentationHTML()}</details>`,'practical');return;}
 open(`${f.name} 직접 담그는 법`,`<div class="food-hero">${foodImage(f)}<div><strong>${f.name}</strong><div class="time-tag">${f.unknown?'절임 시간 정보 없음':'절임 시간 '+time(f)}</div><span class="cold-line">${coldText(f)}</span></div></div><div class="taste-row"><div><small>담그기 전</small>${f.before}</div><div><small>담근 뒤</small>${f.after}</div></div>${f.unknown?'<p class="notice">알맞은 절임 시간이 알려지지 않아서, 그대로 따라 하기보다 참고로만 봐 주세요.</p>':''}<ol class="practical-steps"><li><strong>준비</strong><br>${f.prep}</li><li><strong>담그기</strong><br>잘 익은 누카로 재료를 감싸요.${f.group!=='veg'?' 누카를 따로 조금 덜어서 쓰고, 쓴 누카는 원래 통에 다시 넣지 않아요.':''}</li><li><strong>절이고 꺼내기</strong><br>${coldText(f)}. ${f.unknown?'':`${time(f)}이 기준이고, 크기와 누카 상태에 따라 달라요. `}${f.group==='veg'?'실온에 둔 누카라면 더 일찍 꺼내 확인해요. 꺼낸 뒤 누카를 털고 가볍게 씻어 물기를 닦아요.':'꺼낸 뒤 묻은 누카를 꼼꼼히 닦아 내요.'}</li></ol><p class="allergy"><strong>알레르기</strong> ${allergyText(f)}</p><p class="muted">${M.cuts[f.id]?'그림 속 조각 크기는 실제와 달라요. 손질은 위 내용을 따라 해요. ':''}맛은 누카와 재료에 따라 달라요.</p><details><summary>누카가 없다면 · 누카 만들기와 발효</summary>${batchHTML(false)}<p>숙성 누카를 구했다면 ${grams(66.1)}을 더해도 좋아요.</p>${fermentationHTML()}</details>`,'practical');
}
async function share(){const info={title:'누카의 부엌',text:'작은 발효 공방에서 나만의 누카를 만들어봐요.',url:URL};if(navigator.share){try{await navigator.share(info);return;}catch(e){if(e.name==='AbortError')return;}}try{await navigator.clipboard.writeText(URL);close();toast('공유 링크를 복사했어요.');}catch{open('앱 공유하기',`<p>아래 링크를 복사해 보내주세요.</p><label class="form-field">공유 링크<input readonly value="${URL}" aria-label="공유 링크"></label>`,'share');}}
function dispatch(action){if(busy)return;
 if(action==='new-game'){if(M.making(s)){open('처음부터 다시 만들까요?',`<p>만들던 누카(${M.stepOf(s)}/${M.steps.length}단계)가 지워져요. 고른 양 ${s.kg} kg은 그대로 두어요.</p><button class="primary" data-action="new-game-yes">처음부터 다시 만들기</button><button class="secondary" data-action="cancel">취소하고 그대로 두기</button>`,'confirm');return;}action='new-game-yes';}
 if(action==='new-game-yes'){s=M.restart(s);view='kitchen';close();save();render();}
 if(action==='resume-nuka'){view='kitchen';close();render();}
 if(action==='resume-food'&&s.food){view='food';close();render();}
 if(action==='quick-foods'){view='pantry';close();render();showFoods();}
 if(action==='practical')showPractical(null);
 if(action==='begin'){s.kg=Number($('#kg').value);complete();}
 if(action==='add'){if(s.phase==='starter')s.starter=true;addIngredient();}
 if(action==='no-starter'&&s.phase==='starter'){s.starter=false;complete();}
 if(action==='stir')perform('stir',1800,()=>M.advance(s));
 if(action==='mix-batch')mixBatch();
 
 if(action==='aromas')showAromas();
 if(action==='apply-aromas'){close();if(s.aromas.length)perform('aroma',1600,()=>M.advance(s));else complete();}
 if(action==='ferment')open('누카를 길들이는 시간',`${fermentationHTML()}<button class="primary" data-action="finish">누카 완성 보기</button>`,'ferment');
 if(action==='ferment-info')open('발효·사용 안내',fermentationHTML(),'info');
 if(action==='finish'){if(s.phase!=='ferment')return;close();view='kitchen';complete();}
 if(action==='foods')showFoods();
 if(action==='page-food-prev'){page=Math.max(0,page-1);showFoods();}if(action==='page-food-next'){page++;showFoods();}
 if(action==='choose-food'){M.selectFood(s,foodPreview,D);view='food';close();save();render();if(s.food.stage==='place')placeFood();}
 if(action==='chop')chopFood();
 if(action==='place')placeFood();
 if(action==='serve-food'){if(s.food?.stage==='taste')perform('taste-food',3200,()=>M.serveFood(s));}
 if(action==='next-food'){view='pantry';render();showFoods();}
 if(action==='share')share();
 if(action==='sound'){s.sound=!s.sound;save();menu();sound();}
 if(action==='cancel')close();
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;used=true;if(b.dataset.action){dispatch(b.dataset.action);}if(b.dataset.aroma){const id=b.dataset.aroma;s.aromas=s.aromas.includes(id)?s.aromas.filter(x=>x!==id):[...s.aromas,id];save();showAromas();}if(b.dataset.group){group=b.dataset.group;page=0;showFoods();}if(b.dataset.food)previewFood(b.dataset.food);});
$('#home').onclick=()=>{if(busy)return;stopGesture();view='home';render();};$('#menu').onclick=()=>{if(!busy)menu();};$('#detail').onclick=()=>{if(!busy)showDetail();};$('#sheet-close').onclick=close;
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientY<r.top)close();}});
sheet.addEventListener('close',()=>{modal='';});
// Hidden pages pause the stage clock; returning resumes the same action.
stageEl.addEventListener('click',e=>{
 if(busy||view==='home'||sheet.open)return;if(performer.sceneY(e.clientY)<800)return;
 if(view==='food'){if(s.food?.stage==='prep')dispatch('chop');else if(s.food?.stage==='place')dispatch('place');return;}
 if(view!=='kitchen')return;
 if(['ready','salt','starter'].includes(s.phase))dispatch('add');
 if(['pour','mix'].includes(s.phase))dispatch('mix-batch');
 if(['dissolve','fold'].includes(s.phase))dispatch('stir');
});
const performer=NukaStage.create(canvas,()=>({s,view,M,D}));
function draw(){performer.draw();}
new ResizeObserver(draw).observe(stageEl);render();
})();
