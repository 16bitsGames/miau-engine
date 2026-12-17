import {vectorElement} from '../vector-graphics.js';

export const go=scene=>({action:'changeScene',scene,keepHealth:false,keepScore:false,keepInventory:false});
const rule=(event,action,delay=0)=>({event,chance:100,interval:1,startDelay:delay,actions:[action]});
const fade=(delay=0,duration=.8,alpha=1)=>({type:'fade',autoPlay:true,x:0,y:0,z:0,alpha,delay,duration});
const reveal=delay=>({alpha:0,tween:fade(delay)});
const gold='#ffd57a',cream='#fff5dd',night='#10132f',mint='#90ede0';

export function book(makeId){
  const logo=makeId(),menu=makeId(),intro=makeId(),credits=makeId(),settings=makeId();
  const scenes=[];
  let elements,rules;
  function page(id,name,landscape=false){
    elements=[]; rules=[];
    const objects=[];
    scenes.push({id,name,category:'exploracao',objects,vector:{mode:'hud',elements},sceneRules:rules,
      playerSettings:{enabled:false,health:100,weapon:null,camera:'third'},
      lighting:{sky:'#ffbf99',ambient:1.8,sun:2.4,sunColor:'#ffdfa5',shadows:true,fog:true,visibility:42},
      hud:{health:false,inventory:false,points:false,objectives:false,collectibles:false}});
    if(id!==logo){
      const tune={action:'playSound',sound:'dawn'};
      rules.push(rule('start',tune),{...rule('timer',tune),interval:8});
    }
    if(landscape){
      const add=(key,x,z,extra={})=>{
        const obj={id:makeId(),assetId:key==='empty'?key:'dawn-'+key,x,z,y:0,scale:1,rotation:0,behavior:'decor',...extra};
        objects.push(obj);
        return obj.id;
      };
      add('empty',0,14,{y:5.8,rotationX:-9,components:{camera:{fov:40}}});
      add('mill',4,-2);
      const sails=add('sails',4,.37,{y:4.58});
      rules.push(rule('start',{action:'animateModel',target:sails,clip:'Giro'}));
      add('honey',-2,-4);add('rose',10,-5);add('banner',0,1);
      for(let i=-3;i<=4;i++)add('pine',i*4,-11,{scale:1.6+i%3*.2});
      for(const x of [-1,8]){
        add('bloom',x,2);add('fence',x,4);
        add('lamp',x,5,{components:{light:{height:2,color:gold,intensity:35,range:6}}});
        add('bush',x,6);
      }
      add('walk',3,4);
      for(let i=0;i<7;i++){
        add('bed',i,6+Math.sin(i),{components:{particles:{color:gold,rate:4,spread:2,lifetime:4,size:.06,gravity:0,speed:1,offset:.2}}});
      }
      rect(0,0,402,540,night,{alpha:.94});
      rect(402,0,2,540,gold);
    }else{
      rect(0,0,960,540,night,{gradient:{color:'#362958',direction:'diagonal'}});
      for(let i=0;i<65;i++)star(12+(i*173)%930,12+(i*i*83)%510,i%5===0?5:2,i%2?mint:gold,{alpha:.32});
    }
  }
  // Use the same font as the SVG renderer when laying out centered titles.
  const metrics=globalThis.document?.createElement('canvas').getContext('2d');
  function draw(type,name,x,y,w,h,fill,style={}){
    elements.push(vectorElement(makeId(),type,{name,x,y,w,h,fill,...style}));
  }
  const rect=(...args)=>draw('rect','Painel',...args);
  const label=(text,x,y,fontSize,fill=cream,style={})=>draw('text',text.slice(0,50),x,y,Math.max(1,960-x),fontSize+5,fill,{fontSize,text,...style});
  function widthOf(text,size,fallback){
    if(!metrics)return fallback;
    metrics.font='650 '+size+'px system-ui,sans-serif';
    return Math.ceil(metrics.measureText(text).width);
  }
  function centered(text,approxX,y,size,color,style={}){
    const w=widthOf(text,size,960-2*approxX);
    label(text,(960-w)/2,y,size,color,{...style,w,anchor:'center'});
  }
  const button=(text,x,y,w,action,fill=cream,anchor='top-left')=>draw('button',text,x,y,w,39,fill,{fontSize:16,text,anchor,eventRules:[rule('uiClick',action)]});
  function star(x,y,r,color,style){
    draw('path','Estrela',x-r,y-r,r*2,r*2,color,{closed:true,strokeWidth:0,
      points:[[r,0],[1.24*r,.76*r],[2*r,r],[1.24*r,1.24*r],[r,2*r],[.76*r,1.24*r],[0,r],[.76*r,.76*r]],...style});
  }
  function sun(x,y,r){
    for(let i=0;i<12;i++)star(x+1.46*r*Math.cos(i*Math.PI/6),y+1.46*r*Math.sin(i*Math.PI/6),r*.13,gold);
    draw('ellipse','Sol',x-r,y-r,2*r,2*r,gold,{gradient:{color:'#ff745e',direction:'vertical'}});
    star(x,y,r*.78,cream);
  }
  page(logo,'Abertura');
  sun(480,164,53);
  centered('16Bits Games',348,249,39,cream,reveal(.05));
  centered('A P R E S E N T A',415,313,15,gold,reveal(.5));
  centered('Criado com Miau Engine',380,385,17,mint,reveal(1));
  button('Pular  ›',823,474,106,go(menu),cream,'bottom-right');
  rules.push(rule('start',go(menu),3.8));

  page(menu,'Menu principal',true);
  sun(201,70,29);
  label('LUMINA',65,108,66,gold,reveal(0));
  label('A  Ú L T I M A  A U R O R A',96,194,15,mint);
  button('Novo jogo',62,244,278,go(intro),gold);
  button('Continuar',62,295,278,{action:'loadProgress'},mint);
  button('Configurações',62,346,278,go(settings));
  button('Créditos',62,397,134,go(credits));
  button('Sair',206,397,134,{action:'quitGame'});
  label('O progresso é salvo a cada fase.',86,471,14,cream);

  page(settings,'Configurações',true);
  sun(201,100,35);
  label('Configurações',64,166,37,gold);
  button('Ligar / desligar som',62,252,278,{action:'toggleSound'},mint);
  button('Alternar tela cheia',62,305,278,{action:'toggleFullscreen'});
  button('Voltar ao menu',62,402,278,go(menu),gold);

  page(intro,'Prólogo · A longa noite');
  sun(480,94,37);
  centered('A longa noite',326,163,46,gold,reveal(0));
  const story=[
    'Na última tarde, o moinho parou no meio de uma volta.',
    'Umbriel havia escondido o coração que trazia o amanhecer.',
    'Lua encontrou três sóis de âmbar espalhados pela vila.',
    '“Sol, se fizermos as velas girar, a luz vai nos mostrar o caminho.”'
  ];
  const left=(960-Math.max(...story.map(line=>widthOf(line,19,642))))/2;
  story.forEach((line,i)=>label(line,left,246+i*35,19,cream,{...reveal(.6+i*.85),anchor:'center'}));
  button('Começar a jornada  ›',364,445,232,go('initial'),gold,'center');
  button('Voltar',32,30,98,go(menu));

  page(credits,'Créditos');
  sun(480,80,31);
  centered('LUMINA',369,137,53,gold);
  const lines=[
    ['UMA AVENTURA DE','16Bits Games'],['CRIAÇÃO E DIREÇÃO','Emerson Reis'],
    ['MODELAGEM, ANIMAÇÃO E SOM','Miau Engine'],['A QUEM TROUXE A LUZ DE VOLTA','Obrigado por jogar!']
  ];
  lines.forEach(([role,who],i)=>{
    const style={...reveal(i*3),tween2:fade(i*3+2.35,.6,0)};
    centered(role,480-role.length*4.8,250,15,mint,style);
    centered(who,480-who.length*9,290,32,cream,style);
  });
  button('Voltar ao menu',375,438,210,go(menu),gold,'center');
  rules.push(rule('start',go(menu),12.5));
  return {scenes,logo,credits};
}
