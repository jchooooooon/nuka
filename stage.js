/* Fixed kitchen plate + transparent, connected character cels. No limb assembly. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.NukaStage=factory();})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const spriteBounds={"cucumber":[24,26,150,149],"carrot":[31,27,130,150],"daikon":[32,36,125,135],"eggplant":[15,28,143,146],"turnip":[30,27,149,142],"okra":[30,19,145,157],"tomato":[18,31,143,130],"zucchini":[27,12,125,155],"egg":[25,18,155,139],"mozzarella":[26,27,144,125],"camembert":[18,12,153,139],"avocado":[21,7,134,155],"natto":[17, 37, 149, 104],"chocolate":[22,8,157,135],"marshmallow":[27,10,145,133],"senbei":[15,3,156,144],"apple":[18,30,155,139],"pear":[19,32,153,133],"pineapple":[22,27,148,147],"kiwi":[28,31,134,137],"banana":[12,6,161,161],"watermelon-rind":[6,27,174,141],"dried-fig":[0,22,172,145],"dried-apricot":[15,27,155,126],"paprika":[14,0,159,160],"celery":[2,0,178,168],"cabbage":[0,0,174,162],"lotus":[5,11,166,143],"broccoli":[18,0,154,162],"pumpkin":[6,0,168,151],"tofu":[11,6,161,144],"quail-egg":[25,8,144,135],"kombu":[10,34,410,338],"chili":[8,4,336,321],"ginger":[80,90,499,464],"shiitake":[50,83,498,491],"bonito":[56,51,550,498],"sansho":[50,62,528,472],"apple-cut":[30,0,108,160],"avocado-cut":[38,0,106,160],"carrot-cut":[40,63,100,97],"chocolate-cut":[30,0,121,155],"daikon-cut":[35,59,103,100],"eggplant-cut":[30,66,110,94],"kiwi-cut":[41,27,104,119],"lotus-cut":[37,16,118,107],"paprika-cut":[25,0,107,144],"pear-cut":[25,0,110,160],"pineapple-cut":[39,28,110,120],"pumpkin-cut":[37,8,114,115],"turnip-cut":[24,67,107,92],"watermelon-rind-cut":[35,0,109,146],"carrot-cut-v2":[47,52,267,250],"daikon-cut-v2":[0,45,304,262],"eggplant-cut-v2":[38,36,273,264],"turnip-cut-v2":[53,80,235,217],"avocado-cut-v2":[38,28,276,261],"chocolate-cut-v2":[0,56,310,221],"apple-cut-v2":[28,34,274,257],"pear-cut-v2":[35,24,255,265],"pineapple-cut-v2":[35,34,273,251],"kiwi-cut-v2":[13,50,283,221],"watermelon-rind-cut-v2":[28,37,276,249],"paprika-cut-v2":[35,31,255,259],"lotus-cut-v2":[33,26,274,247],"pumpkin-cut-v2":[36,12,274,253]};
 let cam=0,camAt=0;
 const bed=[[299,1052],[822,1052],[869,1144],[267,1144]],ease=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));
 function segmentFor(kind,p){const split=kind==='taste-food' ? .28 : .42;if(kind==='taste-food')return p<split?{kind:'takeout',t:p/split}:{kind:'eat',t:(p-split)/(1-split)};if(kind==='prepare-food')return p<split?{kind:'chop',t:p/split}:{kind:'place',t:(p-split)/(1-split)};if(kind==='blend'){const q=Math.min(p,1-Number.EPSILON)*3,cycle=Math.floor(q),u=q-cycle;return u<split?{kind:'pour',t:u/split,cycle}:{kind:'stir',t:(u-split)/(1-split),cycle};}return {kind,t:p};}
 const tasteOffsets=[[0,0],[11,0],[21,-8],[18,-6],[0,0],[7,9],[8,6],[8,10]];
 const tasteTips=[[191,702],[178,509],[191,344],[221,281],[240,280],[201,339],[222,484],[195,505]];
 function tastePose(p){const ends=[.10,.20,.30,.42,.54,.66,.82,1];let frame=ends.findIndex(end=>p<end);if(frame<0)frame=7;const shift=tasteOffsets[frame],tip=tasteTips[frame];return {frame,x:214.4+(tip[0]+shift[0])*1.35,y:85+(tip[1]+shift[1])*1.35,food:p>=.06&&p<.54,bite:frame===4,mouth:{x:551.9,y:463}};}
 function dropPose(i,total,t){const start=.22+i*.032,u=clamp((t-start)/.32),p=spot(i,total);return {u,x:550+(p.x-550)*u,y:802+(p.y-802)*u*u,landed:u>=1,visible:t>=start};}
 function fitBox(sw,sh,w,h){const scale=Math.min(w/sw,h/sh);return {w:sw*scale,h:sh*scale};}
 function spot(i,n){
  if(n<=1)return {x:565,y:1098,w:330,h:82};
  if(n<=4)return {x:565+(i-(n-1)/2)*124,y:1097+(i%2)*4,w:116,h:74};
  const back=Math.floor(n/2),front=i>=back,k=front?i-back:i,count=front?n-back:back;
  return {x:(front?572:552)+(k-(count-1)/2)*(front?124:116),y:front?1112:1082,w:112,h:front?54:50};
 }
 function inside(x,y){return y>=1052&&y<=1144&&x>=299-(y-1052)*32/92&&x<=822+(y-1052)*47/92;}
 function fillFor(s,view,kind,t){if(view==='food'||view==='pantry')return 1;if(['batch','ready'].includes(s.phase))return kind==='bran'?ease(clamp((t-.18)/.66)):0;return 1;}
 function create(canvas,read){
 const c=canvas.getContext('2d'),cache=new Map(),tiles=new Map();let action=null,previewMode=null,last=0,paint=0,raf=0,moisture=1;
 /* 그림이 도착하거나 화면이 바뀔 때만 다시 그린다. 움직임이 없으면 쉬고 있다 */
 const wake=()=>{if(!raf){last=0;raf=requestAnimationFrame(tick);}};let dirty=true,pose=null,view1={top:0,zoom:1};const repaint=()=>{dirty=true;wake();};
 const image=(id,retry=false)=>{if(!cache.has(id)||retry&&cache.get(id).failed){const im=new Image();im.ready=new Promise(resolve=>{im.onload=()=>{resolve(true);repaint();if(id.startsWith('actor-'))setTimeout(()=>tile(id.slice(6),0),30);};im.onerror=()=>{im.failed=true;resolve(false);};});im.src='assets/'+(id==='natto'?'natto-v27':id==='actor-taste'?'actor-taste-v29':id)+'.webp';cache.set(id,im);}return cache.get(id);};
 function requiredImages(kind){const {s,M}=read(),/* 끝난 뒤에 설 자세까지 함께 기다린다 */actors={bran:['add','salt'],starter:['add','pick'],salt:['salt'],stir:['salt','stir','pour','pick'],blend:['pour','stir','add'],aroma:['add','stir'],place:['add','taste'],'prepare-food':['chop','add','taste'],'taste-food':['taste']};return ['fixed-kitchen','bran-dry','bran-surface',...(actors[kind]||['pick']).map(id=>'actor-'+id),...(kind==='prepare-food'?['prep-worktop']:[]),...(['stir','blend'].includes(kind)?['arm-cel-salt','arm-cel-stir']:[]),...(s.food?[s.food.id,...(M.cuts[s.food.id]?[s.food.id+'-cut-v2']:[])]:[]),...s.aromas];}
 function readyFor(kind){return new Promise(resolve=>{const timer=setTimeout(()=>resolve(false),12000);Promise.all(requiredImages(kind).map(id=>image(id,true).ready)).then(results=>{clearTimeout(timer);resolve(results.every(Boolean));});});}
 /* 첫 장면 그림을 먼저 받고, 다 받은 뒤에 나머지를 받는다 */
 Promise.all(['fixed-kitchen','actor-pick'].map(id=>image(id).ready)).then(()=>['bran-surface','bran-dry','prep-worktop','arm-cel-salt','arm-cel-stir',...['add','salt','stir','pour','chop','taste'].map(x=>'actor-'+x)].forEach(image));
 function sprite(id,x,y,w,h,angle=0){const im=image(id);if(!im.complete||!im.naturalWidth)return;c.save();c.translate(x,y);c.rotate(angle);const b=spriteBounds[id]||[0,0,im.naturalWidth,im.naturalHeight];const fit=fitBox(b[2],b[3],w,h);c.drawImage(im,...b,-fit.w/2,-fit.h/2,fit.w,fit.h);c.restore();}
 function clipBed(){c.beginPath();bed.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();}
 function surface(fill=1){if(fill<=0)return;c.save();clipBed();const dry=image('bran-dry'),wet=image('bran-surface'),u=clamp(fill),alpha=c.globalAlpha;c.translate(565,1098);c.scale(.2+.8*u,.25+.75*u);c.globalAlpha=alpha*clamp(u*3);if(moisture<1&&dry.complete&&dry.naturalWidth)c.drawImage(dry,-300,-50,610,100);c.globalAlpha*=moisture;if(wet.complete&&wet.naturalWidth)c.drawImage(wet,-300,-50,610,100);c.restore();}
 /* 그림판 전체에서 이어진 덩어리를 찾아 칸마다 주인만 남긴다. 옆 칸에서 넘어온 손끝·머리카락은 빠지고, 칸 밖으로 나간 제 손끝은 되살아난다 */
 const PAD=48;
 function splitAtlas(im,cols){
  const W=im.naturalWidth,H=im.naturalHeight,sw=W/cols,sh=H/2,o=document.createElement('canvas');o.width=W;o.height=H;
  const g=o.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const px=g.getImageData(0,0,W,H).data,label=new Int32Array(W*H),parent=[0];
  const find=a=>{while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a];}return a;};
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   if(px[i*4+3]<=128)continue;let own=0;
   for(const j of [x?i-1:-1,y&&x?i-W-1:-1,y?i-W:-1,y&&x<W-1?i-W+1:-1]){if(j<0||!label[j])continue;const r=find(label[j]);if(!own)own=r;else if(r!==own)parent[r]=own;}
   if(!own){own=parent.length;parent.push(own);}label[i]=own;
  }
  const counts=Array.from({length:cols*2},()=>new Map());
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)if(label[i]){const r=label[i]=find(label[i]),m=counts[Math.floor(y/sh)*cols+Math.floor(x/sw)];m.set(r,(m.get(r)||0)+1);}
  const owner=counts.map(m=>[...m].reduce((a,b)=>b[1]>a[1]?b:a,[0,0])[0]);
  /* 흐린 가장자리와 유리는 가장 가까운 덩어리에 붙인다 */
  let edge=[];for(let i=0;i<label.length;i++)if(label[i])edge.push(i);
  while(edge.length){const next=[];for(const i of edge){const x=i%W;for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<label.length&&!label[j]&&px[j*4+3]){label[j]=label[i];next.push(j);}}edge=next;}
  return owner.map((own,n)=>{
   const cx=Math.round(n%cols*sw),cy=Math.round(Math.floor(n/cols)*sh),cw=Math.round(sw),ch=Math.round(sh),shared=owner.filter(x=>x===own).length>1;
   const part=document.createElement('canvas');part.width=cw+PAD*2;part.height=ch+PAD*2;const pg=part.getContext('2d'),out=pg.createImageData(part.width,part.height);
   for(let y=0;y<part.height;y++)for(let x=0;x<part.width;x++){
    const ax=x+cx-PAD,ay=y+cy-PAD;if(ax<0||ay<0||ax>=W||ay>=H)continue;const i=ay*W+ax,l=label[i];if(!l)continue;
    const inCell=x>=PAD&&y>=PAD&&x<PAD+cw&&y<PAD+ch;
    if(l===own?shared&&!inCell:!inCell||owner.includes(l))continue;
    const a=i*4,b=(y*part.width+x)*4;out.data[b]=px[a];out.data[b+1]=px[a+1];out.data[b+2]=px[a+2];out.data[b+3]=px[a+3];
   }
   pg.putImageData(out,0,0);return {im:part,cw,ch};
  });
 }
 function tile(id,n){
  const key=id+':'+n;if(tiles.has(key))return tiles.get(key);const im=image('actor-'+id);if(!im.complete||!im.naturalWidth)return null;
  splitAtlas(im,id==='pick'?3:id==='taste'?4:2).forEach((part,k)=>{
   const width=id==='taste'?512:part.cw,height=id==='taste'?768:part.ch,sx=width/part.cw,sy=height/part.ch,o=document.createElement('canvas');
   o.width=Math.round(part.im.width*sx);o.height=Math.round(part.im.height*sy);o.getContext('2d').drawImage(part.im,0,0,o.width,o.height);tiles.set(id+':'+k,{im:o,width,height,padX:PAD*sx,padY:PAD*sy});
  });
  return tiles.get(key);
 }
 // The face, torso, fixed hand and vessel use the same base cel throughout stirring.
 // Only a connected shoulder-to-fingertip + rigid-tool region switches to its hand-drawn cel.
 const composed=new Map();
 function armRegion(g,id){g.beginPath();const points=id==='salt'?[[4,320],[76,260],[157,270],[174,334],[239,340],[244,441],[224,460],[238,650],[173,650],[176,459],[132,444],[16,451],[0,409]]:[[0,320],[44,271],[148,280],[159,397],[190,480],[234,532],[263,625],[350,752],[124,752],[70,631],[109,536],[4,480],[0,411]];points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(id==='salt')g.rect(175,305,70,100);g.clip();}
 const tubArea=[[203,1150],[204,1136],[264,992],[272,983],[282,979],[868,977],[878,980],[885,988],[932,1134],[932,1150]];
 /* 통 위에 얹은 손: 자세마다 손목 자리(wrist)를 기준으로 같은 모양의 틀을 쓴다 */
 const wrist=[[824,1022],[826,1022],[832,1012],[828,1015],[824,1015],[822,1030],[820,1027],[819,1031]];
 const restHand=n=>[[-58,-70],[-2,-2],[-2,25],[3,48],[26,96],[32,135],[112,135],[112,-70]].map(([x,y])=>[x+wrist[n][0],y+wrist[n][1]]);
 /* 그림판 아랫줄(4~7번)은 손끝이 판 끝에서 잘려 있다. 같은 손을 그린 0번 자세의 손끝을 이어 그린다: [가로, 세로 옮김, 잘린 높이] */
 const tipFrom={4:[0,-11,1121],5:[-2,4,1133],6:[-4,2,1129],7:[-8,7,1135]};
 const reachHand=[[374,966],[371,982],[369,1018],[373,1026],[386,1040],[397,1050],[412,1050],[428,1047],[440,1045],[452,1043],[462,1047],[470,1050],[477,1047],[480,1040],[483,1033],[480,1015],[478,995],[472,966]];
 const reachGap=[[434,984],[449,991],[454,1008],[457,1018],[444,1005],[435,994]];
 function trace(points){points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
 function actor(id,n){
  const locked=id==='stir'||id==='salt'&&n>=2,base=locked?(id==='stir'?1:2):n,im=tile(id,base);if(!im)return;
  let drawn=im.im;
  if(locked&&((id==='stir'&&n===1)||(id==='salt'&&n===3))){
   const alternate=image('arm-cel-'+id);if(alternate.complete&&alternate.naturalWidth){
    if(!composed.has(id)){const o=document.createElement('canvas');o.width=im.im.width;o.height=im.im.height;const g=o.getContext('2d');g.drawImage(im.im,0,0);g.translate(im.padX,im.padY);g.save();armRegion(g,id);g.clearRect(0,0,im.width,im.height);g.drawImage(alternate,0,0,im.width,im.height);g.restore();composed.set(id,o);}drawn=composed.get(id);
   }
  }
  const scale={stir:1.55,add:1.38,salt:1.46,pour:1.38,chop:1.48,pick:1.65,taste:1.35}[id],ox=560-im.width*scale/2-(id==='chop'?120:0),oy=id==='taste'?85:id==='pick'?55:id==='chop'?80:0;
  const paintActor=()=>{c.translate(ox,oy);c.scale(scale,scale);if(id==='taste')c.translate(...tasteOffsets[n]);c.drawImage(drawn,-im.padX,-im.padY);};
  const paintHand=(shapes,paint)=>{c.save();c.beginPath();shapes.forEach(trace);c.clip('evenodd');paint();c.restore();};
  c.save();
  /* 맛보기 자세는 통 뒤에 선다: 통 자리는 비우고, 통 안으로 들어온 손만 앞에 그린다 */
  if(id==='taste'){c.beginPath();c.rect(0,0,1024,1536);trace(tubArea);c.clip('evenodd');}
  paintActor();c.restore();
  if(id==='taste'){
   paintHand([restHand(n)],paintActor);if(n===0)paintHand([reachHand,reachGap],paintActor);
   const tip=tipFrom[n],whole=tip&&tile('taste',0);
   if(whole)paintHand([[[840,tip[2]-5],[935,tip[2]-5],[935,1165],[840,1165]]],()=>{c.translate(ox+tip[0],oy+tip[1]);c.scale(scale,scale);c.drawImage(whole.im,-whole.padX,-whole.padY);});
  }
 }
 /* 투명한 여백을 뺀 실제 그림 크기를 재서 자리에 꼭 맞춘다 */
 const measured=new Map();
 function measure(id,angle){
  const key=id+':'+angle;if(measured.has(key))return measured.get(key);const im=image(id);if(!im.complete||!im.naturalWidth)return null;
  const b=spriteBounds[id]||[0,0,im.naturalWidth,im.naturalHeight],k=120/Math.max(b[2],b[3]),o=document.createElement('canvas');o.width=o.height=200;
  const g=o.getContext('2d',{willReadFrequently:true});g.translate(100,100);g.rotate(angle);g.drawImage(im,...b,-b[2]*k/2,-b[3]*k/2,b[2]*k,b[3]*k);
  const d=g.getImageData(0,0,200,200).data;let x0=200,y0=200,x1=0,y1=0;for(let i=3,p=0;i<d.length;i+=4,p++)if(d[i]>40){const x=p%200,y=p/200|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  const m={b,k,w:x1-x0+1,h:y1-y0+1,dx:(x0+x1+1)/2-100,dy:(y0+y1+1)/2-100};measured.set(key,m);return m;
 }
 const restAngle=(id,i)=>id==='cucumber'?.65:(i%3-1)*.1;
 function piece(id,i,x,y,box,grow=1,turn=0){
  const angle=restAngle(id,i),m=measure(id,angle);if(!m)return;const fit=Math.min(box.w/m.w,box.h/m.h)*grow,b=m.b;
  c.save();c.translate(x,y);c.rotate(turn);c.translate(-m.dx*fit,-m.dy*fit);c.rotate(angle);c.drawImage(image(id),...b,-b[2]*m.k*fit/2,-b[3]*m.k*fit/2,b[2]*m.k*fit,b[3]*m.k*fit);c.restore();
 }
 function buried(id,i,total){const p=spot(i,total);c.save();clipBed();piece(id,i,p.x,p.y,p);c.restore();}
 /* 재료를 모두 놓은 뒤 통 아랫부분에만 누카를 한 번 덮는다 */
 let veil=null;
 function coverBed(alpha=1){
  const wet=image('bran-surface');if(alpha<=0||!wet.complete||!wet.naturalWidth)return;
  if(!veil){veil=document.createElement('canvas');veil.width=1220;veil.height=200;const g=veil.getContext('2d');g.drawImage(wet,0,0,1220,200);g.globalCompositeOperation='destination-in';const fade=g.createLinearGradient(0,0,0,200);fade.addColorStop(.6,'rgba(0,0,0,0)');fade.addColorStop(.92,'rgba(0,0,0,.9)');g.fillStyle=fade;g.fillRect(0,0,1220,200);}
  c.save();clipBed();c.globalAlpha=alpha;c.drawImage(veil,265,1048,610,100);c.restore();
 }
 function stream(x,y,endX,endY,color,t){if(t<.2||t>.82)return;c.save();
  if(color!=='#bcd7df'){c.fillStyle=color;for(let i=0;i<22;i++){const u=(t*2.4+i*.071)%1,spread=Math.sin(i*2.4)*(2+u*10),px=x+(endX-x)*u+spread,py=y+(endY-y)*u*u;c.globalAlpha=.45+.5*u;c.beginPath();c.ellipse(px,py,color==='#fffcf3'?1.6:2.8,color==='#fffcf3'?2.1:2,0,0,Math.PI*2);c.fill();}}
  else{c.strokeStyle=color;c.lineCap='round';c.lineWidth=7;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+8,y+65,endX,endY);c.stroke();c.globalAlpha=.35;c.lineWidth=3;c.strokeStyle='#fff';c.stroke();}
  c.restore();}

 /* 재료를 다 담고 기다릴 때만 통 쪽으로 다가간다 */
 function cameraTarget(){const {s,view}=read();return view==='food'&&s.food?.stage==='taste'&&!action&&!previewMode?1:0;}
 function render(){
 const {s,view,M,D}=read(),f=D.foods.find(x=>x.id===s.food?.id),fv=view==='food'&&f,work=view==='kitchen',job=previewMode||action,progress=job?clamp(job.elapsed/job.duration):0;
 const segment=segmentFor(job?.kind,progress);let a=job?{...job,kind:segment.kind}:null,t=segment.t;
 const served=fv&&s.food.stage==='served',camTarget=cameraTarget();const preparing=fv&&s.food.stage==='prep'&&a?.kind!=='place';const handPlace=a?.kind==='place'&&fv&&!M.cuts[f.id]; /* 통째 재료는 손으로 들고 와 내려놓는다 */
 const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.fillStyle='#e9c6b1';c.fillRect(0,0,w,h);
 /* 낮은 화면에서는 폭을 가득 채우고 위아래를 조금 덜 보여 준다 */
 let zoom=Math.min(w/1024,h/(view==='home'?760:1080)),lift=served?85:30;
 /* 첫 화면은 제목 글자 위로 통 앞쪽 테두리(1163)가 보일 만큼만 물러난다. 이미 보이면 그대로 */
 const words=view==='home'&&canvas.parentNode.querySelector('.landing-title>span');if(words){const room=(words.getBoundingClientRect().top-r.top-10)*dpr;if(room>0){lift=Math.max(30,Math.min(100,1163-room/zoom));zoom=Math.min(zoom,room/(1163-lift));}}
 const seen=Math.min(1536,h/zoom),top=Math.min(lift,1536-seen);
 const camNow=performance.now(),camStep=Math.min(60,camNow-(camAt||camNow))/650;cam=camTarget>cam?Math.min(camTarget,cam+camStep):Math.max(camTarget,cam-camStep);camAt=camNow;
 /* 확대 화면의 중심은 통. 배경 그림 아래로 벗어나지 않게 한다 */
 const ce=ease(cam),grow=1+.8*ce,cz=zoom*grow,mid=view==='home'&&zoom*1024<w-1?512+Math.min(90,(w/zoom-1024)/2)-(w/zoom-1024)/2:512,cx=mid+(566-mid)*ce,cy=(top+seen/2)*(1-ce)+Math.min(1120,1536-seen/2/1.8)*ce;view1={top:cy*cz/dpr-h/2/dpr,zoom:cz/dpr};
 if(view!=='home'&&zoom*1024<w-1&&image('fixed-kitchen').naturalWidth){const k=w/1024;c.drawImage(image('fixed-kitchen'),0,-300*k,1024*k,1536*k);}
 c.setTransform(cz,0,0,cz,w/2-cx*cz,h/2-cy*cz);
 const front=Math.round(1163*view1.zoom-view1.top)+'px';if(canvas.parentNode.style.getPropertyValue('--tub-front')!==front)canvas.parentNode.style.setProperty('--tub-front',front);
 const bg=image('fixed-kitchen');if(bg.complete&&bg.naturalWidth){if(view==='home'&&zoom*1024<w-1){/* 물러나서 생긴 양옆은 부엌 그림을 뒤집어 이어 붙인다. 오른쪽은 90까지만(더 넓으면 통이 하나 더 비친다) */for(const x of [1,2047]){c.save();c.translate(x,0);c.scale(-1,1);c.drawImage(bg,0,0,1024,1536);c.restore();}}c.drawImage(bg,0,0,1024,1536);}if(preparing){const prep=image('prep-worktop');if(prep.complete&&prep.naturalWidth)c.drawImage(prep,0,970,1024,566,0,970,1024,566);}
 moisture=job?.kind==='blend'?(segment.cycle+(segment.kind==='pour'?clamp(segment.t):1))/3:view==='food'||view==='pantry'?1:['batch','ready','salt','dissolve'].includes(s.phase)?0:s.phase==='pour'?(s.round+(a?clamp((t-.18)/.66):0))/3:s.phase==='mix'?(s.round+1)/3:1;const fill=fillFor(s,view,a?.kind,t);if(!(preparing))surface(fill);let id='pick',n=5,pulse=0;
 if(work&&['ready','starter'].includes(s.phase)){id='add';n=a&&t>.18&&t<.84?1:3;}
 if(work&&s.phase==='salt'){id='salt';n=a&&t>.18?1:0;}
 if(work&&s.phase==='dissolve'){id='salt';n=2;if(a)n=2+Math.floor(a.elapsed/230)%2;}
 if(work&&(job?.kind==='blend'?a.kind==='pour':s.phase==='pour')){id='pour';n=a&&t>.16&&t<.84?1:3;}
 if(work&&(job?.kind==='blend'?a.kind==='stir':['mix','fold'].includes(s.phase))){id='stir';n=a?Math.floor(a.elapsed/240)%2:0;}
 if(preparing){id='chop';n=a?(t<.3?1:t<.64?2:3):0;}
 if(a?.kind==='aroma'||a?.kind==='place'){id='add';n=t>.18&&t<.9?1:3;}if(handPlace){id='taste';n=t<.42?1:0;}
 if(fv&&s.food.stage==='taste'&&!job){id='taste';n=0;}
 if(job?.kind==='taste-food'){id='taste';n=tastePose(progress).frame;}
 if(fv&&s.food.stage==='served'){id='taste';n=7;}
 if(fv&&!preparing){const total=M.cuts[f.id]||1,foodId=f.id+(M.cuts[f.id]?'-cut-v2':'');
  for(let i=0;i<s.food.placed;i++){if(i===0&&(served||job?.kind==='taste-food'&&progress>=.06))continue;buried(foodId,i,total);}
  let cover=s.food.placed?1:0;
  if(a?.kind==='place')for(let i=s.food.placed;i<total;i++){const d=handPlace?{landed:t>=.62}:dropPose(i,total,t);if(d.landed){buried(foodId,i,total);cover=clamp((t-(handPlace?.62:.5))*3);}}
  coverBed(cover);
 }
 if(work&&(['fold','ferment','done'].includes(s.phase)||a?.kind==='aroma')&&s.aromas.length){c.save();clipBed();s.aromas.forEach((id,j)=>{for(let i=0;i<5;i++){if(a?.kind==='aroma'&&(t-.22-i*.045-j*.025)/.36<1)continue;sprite(id,325+(j*51+i*107)%490,1065+(i*23+j*31)%65,25,17,i*.5);}});c.restore();}
 // Paint food before one complete character cel. No partial redraw across the apron.
 if(preparing){
  const total=M.cuts[f.id]||1,count=a?.kind==='chop'&&t>.34?total:s.food.cut?Math.min(total,s.food.cut+1):1;
  for(let i=0;i<count;i++)sprite(count>1?f.id+'-cut-v2':f.id,400+(i%4)*82,(count>1?1115:1140)+Math.floor(i/4)*65,count>1?100:260,count>1?82:190);
 }
 /* 새 자세 그림이 아직 없으면 직전 자세를 그대로 둔다 */
 if(tile(id,n))pose=[id,n];actor(...(pose||[id,n]));
 if(a?.kind==='bran'||a?.kind==='starter')stream(550,796,590,1090,'#e3c592',t);
 if(a?.kind==='pour')stream(572,828,620,1090,'#bcd7df',t);
 if(a?.kind==='salt')stream(485,705,437,758,'#fffcf3',t);
 if(handPlace&&t<.62){const p=spot(0,1),k=t<.42?1:0,tip=tasteTips[k],off=tasteOffsets[k],hx=214.4+(tip[0]+off[0])*1.35+12,hy=85+(tip[1]+off[1])*1.35+(k===0?18:-5),u=k===0?ease(clamp((t-.42)/.2)):0,sc=.5+.5*u;piece(f.id,0,hx+(p.x-hx)*u,hy+(p.y-hy)*u,p,sc);}if(a?.kind==='place'&&fv&&!handPlace){const total=M.cuts[f.id]||1,foodId=f.id+(M.cuts[f.id]?'-cut-v2':'');for(let i=s.food.placed;i<total;i++){const d=dropPose(i,total,t);if(d.visible&&!d.landed){const p=spot(i,total);piece(foodId,i,d.x,d.y,p,1,(1-d.u)*.2);}}}
 // A single morsel stays registered to the same finger contact in every complete cel.
 // The other pieces stay in the bed; there is no floating transfer of the entire batch.
 if(job?.kind==='taste-food'&&fv){const pose=tastePose(progress);if(pose.food){const foodId=f.id+(M.cuts[f.id]?'-cut-v2':'');let x=pose.x+12,y=pose.y-5;
  if(pose.frame===0)y+=18;
  if(pose.frame===3){x=pose.mouth.x-18;y=pose.mouth.y;}
  if(pose.bite){x=pose.mouth.x-18+46*clamp((progress-.42)/.12);y=pose.mouth.y;}
  c.save();if(pose.bite){c.beginPath();c.rect(0,0,pose.mouth.x,1536);c.clip();}
  sprite(foodId,x,y,48,42,['carrot','cucumber','paprika'].includes(f.id)?.65:0);c.restore();
 }}
 if(a?.kind==='aroma'){s.aromas.forEach((id,j)=>{for(let i=0;i<5;i++){const q=clamp((t-.22-i*.045-j*.025)/.36);if(q>0&&q<1)sprite(id,550+(325+(j*51+i*107)%490-550)*q,802+(1065+(i*23+j*31)%65-802)*q*q,27,20,i*.5);}});}
 canvas.dataset.action=job?.kind||'idle';canvas.dataset.motion=a?.kind||'idle';canvas.dataset.frame=id+':'+n;canvas.dataset.progress=String(Math.round(progress*100));canvas.dataset.branFill=fill.toFixed(3);canvas.dataset.background='fixed-kitchen';
 const progressBar=document.getElementById('progress-fill');if(progressBar&&a)progressBar.style.width=Math.round(progress*100)+'%';
 }
 function tick(ts){
  raf=0;const dt=last?Math.min(60,ts-last):16;last=ts;const playing=action&&!action.loading;
  if(playing)action.elapsed+=dt;
  if(dirty||ts-paint>50){dirty=false;render();paint=ts;}
  if(action&&action.elapsed>=action.duration){const done=action.resolve;action=null;dirty=true;done(true);}
  if(dirty||action&&!action.loading||cam!==cameraTarget())raf=requestAnimationFrame(tick);else camAt=0;
 }
 wake();
 return{play(kind,duration=1600){previewMode=null;if(action)return Promise.resolve(false);return new Promise(resolve=>{const job={kind,duration,elapsed:0,resolve,loading:true};action=job;repaint();readyFor(kind).then(ok=>{if(action!==job)return;if(!ok){action=null;repaint();resolve(false);return;}job.loading=false;wake();});});},gesture(){},sceneY(clientY){return (clientY-canvas.getBoundingClientRect().top+view1.top)/view1.zoom;},cancel(){if(action){const done=action.resolve;action=null;repaint();done(false);}},preview(kind,p){previewMode={kind,duration:1000,elapsed:clamp(p)*1000,resolve(){}};render();},draw:repaint,destroy(){cancelAnimationFrame(raf);this.cancel();}};
 }
 return{create,bed,spot,inside,fillFor,fitBox,spriteBounds,segmentFor,tastePose,dropPose};
});
