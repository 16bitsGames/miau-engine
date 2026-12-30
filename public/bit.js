import {translateRoot} from './i18n.js';
// Read the exact manual instructions even on a local editor without a model key.
export async function manualShortcut(question){
  const q=question.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(!/\b(como|onde|quero|posso|consigo|sumiu|desapareceu)\b/.test(q))return;
  const image=/\b(imagem|imagens|png|jpg|webp|gif|logotipo|logo|arte)\b/.test(q);
  let guide;
  if(/progresso|continuar.*fase|recuperar.*partida/.test(q)&&/cats3d|gatos|jardim/.test(q)&&!/barra/.test(q))guide='catsProgress';
  else if(/(cats3d|gatos).*(cenas|qualquer fase|15 fases)|15 cenas.*cats3d|cursor.*dialogo/.test(q))guide='catsScenes';
  else if(/menu de mundos|conclusao.*jardim|idiomas.*(jardim|cats3d)|segredos.*jardim/.test(q))guide='gardenMenus';
  else if(/cor do texto do botao|limitar a escala original/.test(q))guide='uiButtonColor';
  else if(/find|comemorac|dica.*(gato|jardim)|lampada.*gato/.test(q)&&!/contador|selo/.test(q))guide='gardenFind';
  else if(/figurinha|janela modal/.test(q))guide='uiModal';
  else if(/contador da dica|selo da dica|foco dos botoes/.test(q))guide='uiHint';
  else if(/altura.*(retrato|dialogo|sphinx)|limitar.*altura/.test(q))guide='uiHeight';
  else if(/3d.*(sumiu|desapareceu)|fundo roxo/.test(q)&&/jardim|cats3d|gatos/.test(q))guide='garden3D';
  else if(/jardim|cats3d|gatos|sphinx/.test(q)&&/interface|editor 2d|barra de progresso|balao|mover|editar a ui|a ui /.test(q))guide='gardenUI';
  else if(/escrita gradual|avancar.*dialogo|texto.*letra por letra/.test(q))guide='uiWriter';
  else if(/telas? de interface|nova tela|telas?.*editor 2d|abrir.*tela.*botao/.test(q))guide='uiPages';
  else if(/barra de progresso|recorte pela variavel/.test(q))guide='uiProgress';
  else if(image && /substitu|trocar.*(botao|icone|arte)|restaurar.*arte/.test(q))guide='imageReplace';
  else if(image && /remover|excluir|apagar|salv[ao]|armazenad/.test(q))guide='imageStorage';
  else if(image && /hud|posicionar|tela do jogo|centralizar/.test(q))guide='imageHud';
  else if(image && /importar|biblioteca|carregar.*imagem/.test(q))guide='images';
  else if(/cats3d|jardim dos miaus/.test(q)&&/abrir|testar|jogar|editar/.test(q))guide='garden';
  if(!guide)return;
  const response=await fetch('/manual.html',{cache:'no-cache'});
  if(!response.ok)return;
  const manual=new DOMParser().parseFromString(await response.text(),'text/html');
  const paragraph=manual.querySelector('p[data-bit="'+guide+'"]');
  const section=paragraph?.closest('section');
  if(!section)return;
  return {answer:paragraph.textContent,source:section.id,title:section.querySelector('h2').textContent};
}
export function setupBit(context){
  const host=document.createElement('div');
  host.id='bit-assistant';
  host.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:30';
  document.body.append(host);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<link rel="stylesheet" href="/bit.css">
    <div id="mascot">
      <button id="cat" title="Clique para conversar ou arraste para mover" aria-label="Conversar com Miau" aria-expanded="false"><canvas width="320" height="320"></canvas><span id="mood"></span></button>
      <button id="hide" aria-label="Ocultar Miau" title="Ocultar Miau · reabra pelo menu">×</button>
    </div>
    <section hidden aria-label="Ajuda do Miau">
      <header><i></i><div><strong>Miau</strong><small>Assistente da Miau Engine</small></div>
        <button id="clear" title="Nova conversa" aria-label="Nova conversa">↺</button>
        <button id="close" aria-label="Minimizar conversa" title="Minimizar">−</button></header>
      <div id="messages" role="log" aria-live="polite"></div>
      <form><textarea rows="2" maxlength="1200" aria-label="Pergunta para o Miau" placeholder="Como posso ajudar?"></textarea><button id="send" aria-label="Enviar pergunta" disabled>➤</button></form>
      <footer>Não envie dados privados. <a href="/manual.html" target="_blank" rel="noopener">Manual ↗</a></footer>
    </section>`;
  translateRoot(root);
  const q=s=>root.querySelector(s),cat=q('#cat'),mascot=q('#mascot'),panel=q('section'),input=q('textarea'),messages=q('#messages');
  const menu=document.getElementById('main-menu'),restore=document.createElement('button');
  restore.textContent='Miau · Ajuda';
  menu.querySelector('nav').prepend(restore);
  const key='miau-engine.bit.v1';
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(key))??{}}catch{}
  function save(){try{localStorage.setItem(key,JSON.stringify(saved))}catch{}}
  let x,y,drag,ignoreClick=false,activity=Date.now(),happyUntil=0,busy=false,history=[];
  const clamp=(n,max)=>Math.max(6,Math.min(n,max-6));
  function locate(left,top){
    const w=mascot.offsetWidth||116,h=mascot.offsetHeight||112;
    x=clamp(left??(saved.x==null?innerWidth-w-16:saved.x*(innerWidth-w)),innerWidth-w);
    y=clamp(top??(saved.y==null?innerHeight-h-38:saved.y*(innerHeight-h)),innerHeight-h);
    mascot.style.left=x+'px';mascot.style.top=y+'px';
    if(panel.hidden)return;
    const pw=panel.offsetWidth,ph=panel.offsetHeight;
    const px=x>=pw+18?x-pw-10:x+w+pw+18<innerWidth?x+w+10:x+w/2-pw/2;
    panel.style.left=clamp(px,innerWidth-pw)+'px';
    panel.style.top=clamp(px<x&&px+pw<=x||px>=x+w?y+h-ph:y>ph?y-ph-8:y+h+8,innerHeight-ph)+'px';
  }
  function visibility(){
    host.hidden=saved.hidden||document.body.classList.contains('playing');
    if(!host.hidden)locate();
  }
  new MutationObserver(visibility).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',()=>locate());
  q('link').onload=()=>locate();
  visibility();
  function openChat(open){
    panel.hidden=!open;cat.setAttribute('aria-expanded',String(open));
    if(open){locate(x,y);input.focus();messages.scrollTop=messages.scrollHeight}
    else input.blur();
  }
  restore.onclick=()=>{menu.close();saved.hidden=false;save();visibility();openChat(true)};
  q('#hide').onclick=()=>{openChat(false);saved.hidden=true;save();visibility()};
  q('#close').onclick=()=>openChat(false);
  cat.onclick=e=>{if(!ignoreClick||!e.detail){activity=Date.now();openChat(panel.hidden)}ignoreClick=false};
  cat.onpointerdown=e=>{
    if(e.button!==0)return;
    ignoreClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:x,top:y};cat.setPointerCapture(e.pointerId);
  };
  cat.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>4)ignoreClick=true;
    if(ignoreClick)locate(drag.left+dx,drag.top+dy);
  };
  cat.onlostpointercapture=()=>{
    if(drag&&ignoreClick){saved.x=x/Math.max(1,innerWidth-mascot.offsetWidth);saved.y=y/Math.max(1,innerHeight-mascot.offsetHeight);save()}
    drag=null;
  };
  host.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')openChat(false)});
  host.addEventListener('keyup',e=>e.stopPropagation());
  function message(text,kind='bit'){
    const div=document.createElement('div');div.className=kind;if(kind==='user')div.translate=false;
    for(const part of text.split(/(\x60\x60\x60[\s\S]*?\x60\x60\x60|\*\*[^*]+\*\*|\x60[^\x60]+\x60)/g)){
      if(part.startsWith('```')){
        const code=document.createElement('pre');code.textContent=part.slice(3,-3).replace(/^\w*\n/,'');div.append(code);
      }else if(part.startsWith('**')||part.startsWith('`')){
        const bold=part.startsWith('**'),el=document.createElement(bold?'strong':'code');el.textContent=part.slice(bold?2:1,bold?-2:-1);div.append(el);
      }else div.append(part);
    }
    messages.append(div);messages.scrollTop=messages.scrollHeight;return div;
  }
  function reset(){
    history=[];messages.replaceChildren();
    message('Oi! Sou o Miau. O que você quer criar hoje?');
    const list=document.createElement('div');list.className='chips';
    for(const text of ['Como crio um evento?','Como adiciono um script ao jogador?']){
      const b=document.createElement('button');b.textContent=text;b.onclick=()=>{input.value=b.textContent;ask()};list.append(b);
    }
    messages.append(list);
  }
  reset();q('#clear').onclick=reset;
  input.oninput=()=>q('#send').disabled=busy||!input.value.trim();
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask()}};
  q('form').onsubmit=e=>{e.preventDefault();ask()};
  async function ask(){
    const question=input.value.trim();
    if(busy||!question)return;
    busy=true;q('#clear').disabled=true;
    q('.chips')?.remove();message(question,'user');input.value='';input.oninput();
    const pending=message('Miau está pensando…','thinking');
    try{
      let data=await manualShortcut(question).catch(()=>null);
      if(!data){
        const res=await fetch('/api/bit',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question,history,language:document.documentElement.lang,context:context().slice(0,320)}),signal:AbortSignal.timeout(30000)});
        data=await res.json();
        if(!res.ok){pending.remove();message(data.error||'Não consegui responder agora.','error');return}
      }
      pending.remove();
      const div=message(data.answer);
      if(data.source){
        const link=document.createElement('a');link.href='/manual.html#'+data.source;link.target='_blank';link.rel='noopener';
        link.textContent='Manual · '+data.title+' ↗';div.append(link);
      }
      history=[...history,{role:'user',content:question},{role:'assistant',content:data.answer.slice(0,1200)}].slice(-4);
      happyUntil=Date.now()+2400;
      messages.scrollTop=div.offsetTop-messages.offsetTop-8;
    }catch{pending.remove();message('Não consegui falar com o servidor. Tente de novo.','error')}
    finally{busy=false;q('#clear').disabled=false;input.oninput()}
  }
  let mx=0,my=0;
  window.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY},{passive:true});
  window.addEventListener('mundo:project-changed',()=>activity=Date.now());
  const image=new Image(),canvas=q('canvas'),c=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tail=new Path2D('M0 160 H205 L224 309 L188 393 L224 530 L116 562 H0Z');
  let previous;
  function draw(){
    if(host.hidden||document.hidden)return;
    const t=Date.now(),pose=t-activity>45000?3:busy?1:t<happyUntil?2:0;
    if(previous!==pose){
      previous=pose;q('#mood').textContent=['','…','✦','zZ'][pose];
      mascot.dataset.pose=pose;
    }else if(pose||reduced.matches)return;
    c.setTransform(320/627,0,0,320/627,0,0);c.clearRect(0,0,627,627);
    const sprite=()=>c.drawImage(image,pose%2*627,Math.floor(pose/2)*627,627,627,0,0,627,627);
    if(pose||reduced.matches){sprite();return}
    c.save();c.translate(174,467);c.rotate(.074*Math.sin(t/580));c.translate(-174,-467);c.clip(tail);sprite();c.restore();
    c.save();const rest=new Path2D(tail);rest.rect(0,0,627,627);c.clip(rest,'evenodd');sprite();c.restore();
    const blink=Math.abs((t%4700)-2350)<90;
    for(const [cx,cy,r] of [[323,238,36],[441,219,34]]){
      c.save();c.translate(cx,cy);c.rotate(-.18);c.beginPath();c.ellipse(0,0,r+5,r+2,0,0,Math.PI*2);c.clip();
      if(blink){
        c.fillStyle='#29213e';c.fillRect(-50,-50,100,100);c.strokeStyle='#100e1d';c.lineWidth=6;c.beginPath();c.arc(0,-36,44,.7,2.4);c.stroke();
      }else{
        c.rotate(.18);c.translate(-cx+(mx-x-64)/innerWidth*10,-cy+(my-y-43)/innerHeight*9);sprite();
      }
      c.restore();
    }
  }
  image.onload=()=>{draw();setInterval(draw,60)};image.src='/bit.png';
}
