import {createCatParticles} from './cats/ui/cat-particles.js';
import {i18n,t,languages,hintPlaces} from './cats/ui/i18n.js';
import {translations} from './cats/ui/translations.js';

const base='/examples/cats/ui/';
const names={stage:'Fase',level1:'Título',menu:'Casa',languages:'Idiomas',mute:'Som',track:'Barra · fundo',fill:'Barra · progresso',paw:'Barra · patinha',count:'Contador',badge:'Contador · fundo',hint:'Dica',bulb:'Lâmpada',left:'Girar à esquerda',right:'Girar à direita',box:'Caixa',slash:'Som desligado',message:'Mensagem',time:'Tempo da dica',footer:'Instruções · fundo',foundLabel:'Gatos encontrados',clickToFind:'Instruções',orbitHint:'Controles'};
const talks=['Diálogo 1','Diálogo 2','Diálogo 3'];
// Upgrade only the original bounds, keeping user edits to art, text and placement.
export function resizeLegacyDialogue(layout){
 const oldBounds=[[237,356,668,163],[-21,98,333,480],[355,356,174,35,18],[317,413,528,65,24],[751,473,54,33],[751,473,54,33,19],[808,463,54,54]];
 const defaults=template().elements.filter(o=>o.scaleWidth);
 const keys=['x','y','w','h','fontSize'];
 defaults.forEach((next,i)=>{
  const item=layout.elements.find(o=>o.id===next.id);
  if(!item)return;
  const old=oldBounds[i%oldBounds.length];
  if(!old.slice(0,4).every((v,j)=>item[keys[j]]===v))return;
  old.forEach((v,j)=>{if(item[keys[j]]===v)item[keys[j]]=next[keys[j]]});
  if(next.maxHeightPct){item.maxHeightPct=next.maxHeightPct;item.anchor=next.anchor}
 });
}
export function upgradeCounter(layout){
 const list=layout.elements;
 const find=id=>list.find(o=>o.id==='garden-'+id);
 const timer=find('time');
 if(timer&&timer.x===503&&!find('timerBadge')){
  const defaults=template().elements;
  const badge=defaults.find(o=>o.id==='garden-timerBadge');
  Object.assign(timer,defaults.find(o=>o.id===timer.id));
  list.splice(list.indexOf(timer),0,badge);
 }
 const paw=find('paw'),fill=find('fill'),count=find('count');
 if(paw?.x===410&&paw.travel===158)Object.assign(paw,{x:377,y:27,w:30,h:30,travel:170,visibleWhen:'progress'});
 if(fill?.x===403&&fill.w===184)Object.assign(fill,{x:392,w:170});
 if(count&&count.text==='0 / 15'&&!find('total')){
  const total=template().elements.find(o=>o.id==='garden-total');
  total.x+=count.x-342;total.y+=count.y-20;
  list.splice(list.indexOf(count)+1,0,total);
  Object.assign(count,{text:'0',x:count.x+6,y:count.y-1,w:30,h:25,fontSize:23});
 }
}

// CSS ease, cubic-bezier(.25,.1,.25,1). Both SVG elements read the same sample.
export function barEase(t){
 if(t<=0||t>=1)return Math.max(0,Math.min(t,1));
 let u=t;
 for(let i=0;i<6;i++)u-=(((u-.75)*u+.75)*u-t)/((3*u-1.5)*u+.75);
 return ((-1.7*u+2.4)*u+.3)*u;
}
export {levelName} from './cats/ui/i18n.js';
export function template(previous,level=1){
 const elements=[];
 let page='*',anchor='center';
 function add(id,type,x,y,w,h,opts){
  elements.push(vectorElement('garden-'+id,type,{...(page==='Idiomas'?{capScale:true}:{}),name:names[id]||(/^(portrait|panel|speaker|sphinx|next|skip)/.test(id)?id.replace(/^portrait/,'Sphinx ').replace(/^panel/,'Balão ').replace(/^speaker/,'Nome ').replace(/^sphinx/,'Fala · ').replace(/^next/,'Avançar ').replace(/^skip/,'Pular '):id),anchor,page,x,y,w,h,...opts}));
 }
 function image(id,sprite,x,y,w,h,opts={}){
  add(id,'image',x,y,w,h,{image:base+'art/sprt_'+sprite+'.png',...opts});
 }
 function label(id,text,x,y,w,h,fontSize,fill='#ffffff',opts={}){
  add(id,'text',x,y,w,h,{text,font:'Playtime',centerText:true,fontSize,fill,...opts});
 }
 const plum='#896585',accent='#ba7baa',cream='#fff4ff';
 function button(id,text,x,y,w,targetPage='@main',opts={}){
  add(id,'button',x,y,w,42,{text,font:'Playtime',fontSize:19,textColor:'#835b80',fill:'#efc2f0',stroke:'#ffffff',strokeWidth:3,radius:20,targetPage,...opts});
 }
 function card(w,h){
  add('veil-'+page,'rect',0,0,960,540,{modal:true,fill:'#b6c7f0',alpha:.57,name:'Fundo desfocado'});
  add('background-'+page,'rect',480-w/2,270-h/2,w,h,{fill:cream,stroke:'#ffffff',strokeWidth:5,radius:32,name:'Cartão · '+page});
 }
 function title(key,y,w=520,size=33){label(key,t(({optionsTitle:'moreOptions',helpTitle:'howToPlay',guideTitle:'guideOn'})[key]||key),480-w/2,y,w,42,size,plum)}
 const pink='#fd48c6',yellow='#fff7a9',tap={clickable:true};
 anchor='top-left';
 image('menu','button_home',14,12,40,40,{targetPage:'Menu'});
 label('stage',t('stage',{n:String(level).padStart(2,'0')}),66,15,140,14,13,yellow,{centerText:false});
 label('level1',t('level'+level),66,29,220,24,19,undefined,{centerText:false});
 anchor='top-right';
 image('languages','button_language',864,9,40,40,{targetPage:'Idiomas'});
 image('mute','button_audio',912,9,40,40,tap);
 label('slash','╱',912,9,40,40,26,pink,{visibleWhen:'muted'});
 anchor='top-center';
 image('track','bar_bg',392,26,213,32);
 image('fill','bar_fill',392,30,170,24,{progressKey:'progress'});
 image('paw','bar_icon',377,27,30,30,{travelKey:'progress',travel:170,visibleWhen:'progress'});
 image('badge','ballon_cat',328,11,96,50);
 label('count','0',348,19,30,25,23);
 label('total','/ 15',377,24,29,19,14);
 label('foundLabel',t('foundLabel'),341,44,70,11,10,yellow);
 image('circle','bg_white_circle',584,16,48,48);
 image('box','cat_secret_box',584,14,48,48,{targetPage:'Figurinha'});
 anchor='bottom-center';
 image('footer','ballon_cat_bottom',410,484,140,51);
 label('clickToFind',t('clickToFind'),415,495,130,18,17);
 label('orbitHint',t('orbitHint'),415,514,130,13,10,yellow);
 for(const side of ['left','right'])image(side,'button_'+side,side==='left'?367:553,491,40,40,{flipX:true,...tap});
 image('hint','ballon_hint',458,450,44,36,tap);
 image('bulb','icon_hint',470,453,20,26,tap);
 add('timerBadge','rect',484,442,19,16,{fill:'#ef85cf',stroke:'#ffffff',strokeWidth:1.3,pill:true,visibleWhen:'cooldown',name:'Selo da dica'});
 label('time','45',484,442,19,16,11,'#ffffff',{visibleWhen:'cooldown'});
 add('notice','rect',220,118,520,56,{anchor:'top-center',capScale:true,visibleWhen:'notice',fill:'#efbdf1',stroke:'#ffffff',strokeWidth:3,radius:24,alpha:.95});
 label('message','',236,120,488,52,20,'#8a5d85',{anchor:'top-center',capScale:true,visibleWhen:'notice'});
 talks.forEach((name,i)=>{
  page=name;
  const advance={advanceText:true,targetPage:talks[i+1]||'@main'};
  const first=elements.length;
  image('panel'+i,'converstation_ballon',206,385,557,136);
  image('portrait'+i,'character_catgirl_'+['sad',[4,6,8,13,14].includes(level)?'wat':'impressed','impressed'][i],-10,150,288,415,{anchor:'bottom-left',maxHeightPct:85});
  label('speaker'+i,'Sphinx',304,385,146,29,16);
  const key=['sphinxAlarm','sphinxLevel'+level,'sphinxFind'][i];
  label(key,t(key),273,433,440,54,21,'#f43dce',{centerText:false,typewriter:true,...advance});
  add('skip'+i,'button',634,483,45,28,{pill:true,fill:'#ff94e5',text:'',targetPage:'@main'});
  label('skipText'+i,t('sphinxSkip'),634,483,45,28,16,undefined,{targetPage:'@main'});
  image('next'+i,'button_next',682,474,45,45,advance);
  for(const item of elements.slice(first))item.scaleWidth=true;
 });
 anchor='center';
 const screens=['Menu','Idiomas','Figurinha','Segredos','Mais opções','Como jogar','Conclusão','Reiniciar','Pistas'];
 for(page of screens){
  anchor='center';
  if(page==='Figurinha'){
   add('veil','rect',0,0,960,540,{modal:true,fill:'#b6c7f0',alpha:.57,name:'Fundo desfocado'});
   add('background-Figurinha','rect',262.5,47,435,446,{fill:'#fff4ff',stroke:'#ffffff',strokeWidth:5,radius:31,name:'Cartão'});
   label('reward',t('stickerLocked'),286,84,388,26,14,'#d76bb3');
   add('lockedArt','image',390,118,180,180,{image:base+'garden-sticker.svg',grayscale:true,alpha:.25,visibleWhen:'locked',name:'Figurinha bloqueada'});
   label('question','?',453,182,54,56,50,'#af8fb3',{visibleWhen:'locked'});
   image('gift','cat_secret_box',418,146,124,124,{visibleWhen:'wrapped',...tap});
   add('sticker','image',390,118,180,180,{image:base+'garden-sticker.svg',visibleWhen:'earned',name:'Figurinha conquistada'});
   label('stickerName',t('stickerName'),288,314,384,45,34,'#8a6686');
   label('description',t('stickerNeed',{n:15}),288,358,384,44,17,'#8a6686');
   add('backPlate','rect',296,416,368,46,{fill:'#efc1ef',stroke:'#ffffff',strokeWidth:3,radius:21,targetPage:'@main',name:'Voltar · fundo'});
   label('langClose',t('langClose'),296,416,368,46,18,'#81577d',{targetPage:'@main'});
   continue;
  }
  if(page==='Menu'){
   card(795,530);
   label('worldsEyebrow',t('worldsEyebrow'),109,22,560,20,15,accent,{centerText:false});
   label('browseWorlds',t('browseWorlds'),109,41,650,43,35,plum,{centerText:false});
   button('close-Menu','×',805,29,44,'@main',{fontSize:30,textColor:'#ffffff',fill:'#f59aeb'});
   label('worldsIntro',t('worldsIntro'),109,88,720,25,18,plum,{centerText:false});
   for(let i=0;i<15;i++){
    const x=109+i%3*250,y=124+Math.floor(i/3)*53;
    button('world'+i,(i?'🔒 ':'')+String(i+1).padStart(2,'0')+' · '+t('level'+(i+1)),x,y,241,'@main',{h:47,radius:18,fontSize:18,fill:i+1!==level?'#ecd9f1':'#eeacd9',textColor:i+1!==level?'#947b9a':'#86557d'});
   }
   button('secrets','✦',109,397,741,'Segredos',{fill:'#f4d4b8',textColor:'#9f7e62'});
   button('howToPlay',t('howToPlay'),109,463,231,'Como jogar');
   button('moreOptions',t('moreOptions'),350,463,238,'Mais opções');
   button('menuBack',t('langClose'),598,463,252);
  }else if(page==='Idiomas'){
   anchor='top-right';
   add('languageCard','rect',606,63,290,463,{fill:'#fff5ff',radius:26,stroke:'#ffffff',strokeWidth:4});
   label('language',t('language'),628,80,242,34,28,plum,{centerText:false});
   label('languageNote',t('languageNote'),627,119,248,42,16,plum);
   languages.forEach(({code,name},i)=>{
    const y=167+i*38;
    add('selected-'+code,'rect',625,y,251,35,{fill:'#efc9ef',radius:13,visibleWhen:'lang-'+code});
    add('flag-'+code,'image',635,y+9,25,17,{image:base+'flags/'+code+'.svg'});
    label('name-'+code,name,670,y+3,177,29,19,plum,{centerText:false});
    label('tick-'+code,'✓',844,y,25,34,18,plum,{visibleWhen:'lang-'+code});
    add('lang-'+code,'rect',625,y,251,36,{fill:'#ffffff',alpha:0,targetPage:'@main',name});
   });
   button('languageBack',t('langClose'),625,473,251);
  }else if(page==='Segredos'){
   card(645,462);
   label('secretEyebrow',t('secretEyebrow'),201,64,558,20,15,accent);
   title('secretTitle',87);
   t('secretIntro').split('<br>').forEach((line,i)=>label('secretIntro'+i,line,190,123+i*36,580,36,16,plum));
   ['lantern','baker','navigator','captain','botanist','tinkerer'].forEach((key,i)=>{
    const x=190+i%3*196,y=197+Math.floor(i/3)*91;
    add('secretCard-'+key,'rect',x,y,187,84,{fill:'#eadbed',stroke:'#ffffff',strokeWidth:3,radius:22});
    label('star-'+key,'?',x,y+7,187,34,28,'#b584ac');
    label(key,t('secretUnknown'),x+7,y+44,173,27,18,plum);
   });
   button('guideOn',t('guideOn'),190,386,580,'Pistas');
   button('secretsBack',t('secretsBack'),190,437,580);
  }else if(page==='Pistas'){
   card(620,398);
   title('guideTitle',100,560,29);
   for(const [i,key] of (level===2?['navigator','captain']:level===3?['botanist','tinkerer']:['lantern','baker']).entries()){
    label('cat_'+key,t('cat_'+key),202,155+i*96,556,30,22,accent);
    label('guide_'+key,t('guide_'+key),202,186+i*96,556,54,18,plum);
   }
   button('guideOff',t('guideOff'),206,380,548,'Segredos');
  }else if(page==='Mais opções'){
   card(460,425);title('optionsTitle',82,412);
   button('restart',t('restart'),282,145,396,'Reiniciar');
   if(level===1)button('roofOpen',t('roofOpen'),282,201,396);
   button('home',t('home'),282,257,396);
   button('in',t('zoomIn'),282,313,193);button('out',t('zoomOut'),485,313,193);
   button('optionsBack',t('browseWorlds'),282,401,396,'Menu');
  }else if(page==='Como jogar'){
   card(590,490);title('helpTitle',48);
   ['find','turn','open'].forEach((step,i)=>{
    const k='coach'+step;
    label(k+'Title',t(k+'Title'),220,107+i*87,520,28,22,accent);
    label(k+'Detail',t(k+'Detail'),220,136+i*87,520,48,17,plum);
   });
   button('sphinxReplay',t('sphinxReplay'),220,390,520,talks[0]);
   button('helpBack',t('browseWorlds'),220,448,520,'Menu');
  }else if(page==='Reiniciar'){
   card(435,306);
   label('resetEyebrow',t('resetEyebrow'),290,147,380,22,15,accent);
   title('resetTitle',179,388);
   button('cancelReset',t('cancelReset'),295,246,370);
   button('confirmLevel',t('restart'),295,310,370,'@main',{fill:'#e9a0dd',textColor:'#ffffff'});
  }else if(page==='Conclusão'){
   card(435,520);
   label('winEyebrow',t('winEyebrow'),290,36,380,21,15,accent);
   label('winFinal',t('winFinal').replace('<br>',' '),285,59,390,70,34,plum);
   label('winCount','15 / 15',290,133,380,24,18,plum);
   image('winGift','cat_secret_box',415,165,130,130,{visibleWhen:'wrapped',...tap});
   add('winArt','image',405,155,150,150,{image:base+'garden-sticker.svg',visibleWhen:'earned'});
   label('stickerEarned',t('stickerEarned'),290,308,380,31,23,accent);
   if(level===15)label('winName',t('stickerName'),290,342,380,25,18,plum);
   if(level<15)button('nextWorld',t('level'+(level+1))+' →',295,337,370,'@main',{fill:'#e9a0dd',textColor:'#ffffff'});
   button('playAgain',t('playAgain'),295,388,370,'@main',{fill:'#e9a0dd',textColor:'#ffffff'});
   button('keepExploring',t('keepExploring'),295,449,370);
  }
 }
 return {...previous,mode:'hud',pages:[...talks,...screens],elements:[...elements,...(previous?.elements||[])]};
}
import {vectorElement} from '../vector-graphics.js';

export function createHud(canvas,art,actions,layout){
 const host=canvas.parentElement,dom=host,asset=path=>art.get(path.split('/').pop())||'./examples/cats/ui/'+path;
 document.body.classList.add('cats-play');
 const abort=new AbortController();
 const paw=new Image();paw.src=asset('art/cursor-paw.png');paw.className='animated-paw-cursor';paw.hidden=true;dom.append(paw);
 function follow(e){
  if(e.pointerType!=='mouse')return;
  const r=host.getBoundingClientRect();
  paw.style.left=(e.clientX-r.left-8)+'px';paw.style.top=(e.clientY-r.top-4)+'px';paw.hidden=false;
 }
 function hide(){paw.hidden=true;paw.classList.remove('pressed')}
 for(const [type,fn] of Object.entries({pointerenter:follow,pointermove:follow,pointerleave:hide,pointercancel:hide,
  pointerdown:e=>{follow(e);paw.classList.add('pressed')},pointerup:()=>paw.classList.remove('pressed')})){
  (host.addEventListener?host:canvas).addEventListener(type,fn,{signal:abort.signal,passive:true});
 }
 const particles=createCatParticles({iconUrl:asset('art/sprt_icon_found.png'),document:{
  createElement:tag=>document.createElement(tag),body:dom,documentElement:host,defaultView:window
 }});
 function burst(x,y){
  const r=host.getBoundingClientRect(),number=host.querySelector('[data-vector-id="garden-count"]');
  if(!number)return;
  const dest=number.getBoundingClientRect();
  particles.play({x:x-r.left,y:y-r.top,target:{x:dest.left-r.left+dest.width/2,y:dest.top-r.top+dest.height/2},
   reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
   onArrival:()=>{
    const digit=number.querySelector('text');
    if(!digit||reduced.matches)return;
    digit.style.transformBox='fill-box';digit.style.transformOrigin='center';
    for(const anim of digit.getAnimations())if(anim.id==='count-jump')anim.cancel();
     digit?.animate?.([
  {transform:'scale(1)'},
  {transform:'translateY(.05em) scale(1.17,.76)',offset:.13},
  {transform:'translateY(-.36em) scale(1.32)',offset:.4},
  {transform:'translateY(.03em) scale(1.13,.86)',offset:.68},
  {transform:'translateY(-.09em) scale(1.06)',offset:.84},
  {transform:'scale(1)'}
 ],{duration:440,easing:'ease-in-out',id:'count-jump'});
   }});
 }

 const {level=1,run}=actions;
 const unlocked=n=>run?.test||n<=(run?.unlocked??level);
 const labels=new Map(),variables=new Map(),values={labels,page:''};
 const put=(key,text)=>labels.set('garden-'+key,String(text));
 let state,ready=0,toastUntil=0,opened=run?.rewards?.has(level)??false,winTimer;
 function translate(){
  for(const {code} of languages)variables.set('lang-'+code,i18n.language===code);
  for(let i=0;i<15;i++)put('world'+i,(!unlocked(i+1)?'🔒 ':'')+String(i+1).padStart(2,'0')+' · '+t('level'+(i+1)));
  t('secretIntro').split('<br>').forEach((line,i)=>put('secretIntro'+i,line));
  put('winFinal',t(level<15?'winNext':'winFinal').replace('<br>',' '));
  if(level<15)put('nextWorld',t('level'+(level+1))+' →');
  for(const item of layout.elements){
   const id=item.id.slice(7);
   const key=id.startsWith('skipText')?'sphinxSkip':({menuBack:'langClose',languageBack:'langClose',optionsTitle:'moreOptions',optionsBack:'browseWorlds',helpTitle:'howToPlay',helpBack:'browseWorlds',confirmLevel:'restart',winName:'stickerName',guideTitle:'guideOn',guideName0:'cat_lantern',guideName1:'cat_baker'})[id]||id;
   if(languages.some(({code})=>translations[code]?.[key]?.replace('{n}','01')===item.text))put(id,t(key,{n:'01'}));
  }
  put('stage',t('stage',{n:String(level).padStart(2,'0')}));
  put('level1',t('level'+level));
 }
 function notice(text){
  put('message',text);toastUntil=Date.now()+3500;
 }
 function show(page){
  values.page=page==='@main'?'':page;


 }
 let from=0,goal=0,elapsed=.4;
 const cooldownKey='miau.cats.hint-ready-at';
 try{ready=Math.min(Date.now()+45000,Number(localStorage.getItem(cooldownKey))||0)}catch{}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function update(s){
  const initial=!state;
  if(state){
   const fresh=s.secrets.find(key=>!state.secrets.includes(key));
   if(fresh)notice(t('secretFound',{name:t('cat_'+fresh)}));
  }
  state=s;
  const {count,total,inside,muted,secrets}=s,won=count===total&&total>0;
  if(won)translate();
  const target=total?count/total:0;
  if(initial){from=goal=target;elapsed=.4}
  if(target!==goal){
   from=variables.get('progress')??0;goal=target;elapsed=0;
  }
  if(reduced.matches||elapsed>=.4)variables.set('progress',goal);
  variables.set('muted',muted);
  const earned=won||run?.rewards?.has(level);
  variables.set('locked',!earned);variables.set('wrapped',earned&&!opened);variables.set('earned',opened&&earned);
  put('count',count);put('total','/ '+total);put('roofOpen',t(inside?'roofClosed':'roofOpen'));
  put('secrets','✦ '+t('secretsCount',{n:secrets.length}));
  put('winCount',t('countAria',{n:count}));
  for(const key of ['lantern','baker','navigator','captain','botanist','tinkerer']){
   put('star-'+key,secrets.includes(key)?'★':'?');
   put(key,secrets.includes(key)?t('cat_'+key):t('secretUnknown'));
  }
  put('description',earned?'':(level===1?t('stickerNeed',{n:total-count}):t('countAria',{n:count})));
  if(level!==1){put('stickerName',t('level'+level));put('winName',t('level'+level))}
  put('reward',t(earned?'stickerEarned':'stickerLocked'));
 }
 function click(id,target){
  const key=id.slice(7);
  if(values.page==='Idiomas'&&key==='languages'){show('@main');return}
  if(values.page&&layout.elements.find(o=>o.id===id)?.page==='*'&&id.startsWith('garden-'))return;
  if(key!=='mute')actions.click();
  if(/^world[0-9]+$/.test(key)){
   const n=Number(key.slice(5))+1;
   if(!unlocked(n))return;
   show('@main');actions.go?.(n);return;
  }
  if(key==='nextWorld'){if(level<15&&unlocked(level+1))actions.go?.(level+1);return}
  if(target)show(target);
  if(key.startsWith('lang-')){i18n.choose(key.slice(5));translate();update(state)}
  if((key==='gift'||key==='winGift')&&state.count===state.total){opened=true;update(state)}
  if(key==='hint'||key==='bulb'){
   if(Date.now()<ready)return;
   const cat=actions.hint();if(!cat){notice(t('noCats'));return}
   const {id,name,locked}=cat;
   notice('☼ '+(locked?t((cat.prefix||'garden')+'Hint_'+locked):i18n.language==='pt'&&cat.clue?cat.clue:t('hintAt',{name,place:t('loc_'+hintPlaces[level].split(' ')[id])})));
   ready=Date.now()+45000;
   try{localStorage.setItem(cooldownKey,String(ready))}catch{}
  }
  const fn={mute:actions.mute,roofOpen:actions.roof,home:actions.home,confirmLevel:actions.restart,playAgain:actions.restart,
   left:()=>actions.rotate(1),right:()=>actions.rotate(-1),in:()=>actions.zoom(.85),out:()=>actions.zoom(1.18)}[key];
  if(typeof fn==='function')fn();
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&values.page){e.preventDefault();e.stopImmediatePropagation();show('@main')}
 },{capture:true,signal:abort.signal});
 translate();if(layout.pages?.includes(talks[0]))show(talks[level===1?0:1]);
 return {values,variables,click,update,burst,saveWarning:()=>notice(i18n.language==='pt'?'Não foi possível salvar neste navegador.':'Unable to save in this browser.'),found:name=>notice('♥ '+t('found',{name})),opened:()=>notice(t('gardenOpened')),frame(dt){
  if(elapsed<.4){
   elapsed=reduced.matches ? .4 :Math.min(.4,elapsed+dt);
   variables.set('progress',elapsed===.4?goal:from+(goal-from)*barEase(elapsed/.4));
  }
  particles.update(dt);

  variables.set('notice',!values.page&&Date.now()<toastUntil);
  const seconds=Math.max(0,Math.ceil((ready-Date.now())/1000));
  variables.set('cooldown',seconds>0);put('time',seconds||'');
 },win(){winTimer=setTimeout(()=>show('Conclusão'),1000)},
 dispose(){clearTimeout(winTimer);document.body.classList.remove('cats-play');abort.abort();particles.clear();paw.remove()}};
}
