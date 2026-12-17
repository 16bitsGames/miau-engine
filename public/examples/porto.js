import {vectorElement} from '../vector-graphics.js';

const watch=`export default class Vigia extends Component {
  static properties = { alcance: 15, dano: 8, preparo: 1.1, patrulha: 1.4 };
  start() {
    this.base = this.transform.position.x;
    this.fase = this.base;
    this.mira = 0;
    this.luz = this.getComponent("light");
  }
  update(dt) {
    if (this.gameObject.health<=0 || Scene.player.health<=0) return;
    const alvo = Scene.player.transform.position;
    const p = this.transform.position;
    const dx = alvo.x-p.x, dz = alvo.z-p.z;
    const perigo = this.gameObject.canSeePlayer && Math.hypot(dx,dz)<this.alcance;
    if (!perigo) {
      this.fase += dt;
      p.x = this.base + Math.sin(this.fase)*this.patrulha;
      this.mira = 0;
    } else {
      this.transform.rotation.y = Math.atan2(dx,dz)*180/Math.PI;
      this.mira += dt;
      if (this.mira >= this.preparo) {
        this.fireAtPlayer(this.dano);
        this.mira = 0;
      }
    }
    const aviso = this.mira > this.preparo-.45;
    if (this.luz.enabled !== aviso) this.luz.enabled = aviso;
  }
}`;

const round=`export default class Operacao extends Component {
  static properties = { segundos: 105, tempoDesarme: 3 };
  start() {
    this.tempo = this.segundos;
    this.progresso = 0;
    this.anteriores = 5;
    this.cartoes = [Scene.find("Chave oeste"), Scene.find("Chave leste")];
    UI.message("Pegue uma chave dourada em uma das duas vielas laterais.");
    this.painel = Scene.find("Terminal A").transform.position;
  }
  update(dt) {
    if (this.fim || Scene.player.health<=0) return;
    this.tempo -= dt;
    if (this.tempo <= 0) {
      this.fim = true;
      UI.message("Tempo esgotado · o sinal foi transmitido");
      Game.damagePlayer(100);
      return;
    }
    let vivos = 0;
    for (let i=1;i<=5;i++) if (Scene.find("Vigia "+i).health>0) vivos++;
    if (vivos<this.anteriores) {
      UI.addScore(100*(this.anteriores-vivos));
      Audio.play("pickup");
      this.anteriores=vivos;
    }
    const p=Scene.player.transform.position;
    const d=Math.hypot(this.painel.x-p.x,this.painel.z-p.z);
    let menor=Infinity;
    if (!this.chave) {
      for (const item of this.cartoes) {
        const q=item.transform.position;
        menor=Math.min(menor, Math.hypot(q.x-p.x,q.z-p.z));
      }
      if (menor<1.45) {
        this.chave=true;
        for (const item of this.cartoes) item.transform.position.y=-5;
        Audio.play("chime");
        UI.message("Acesso liberado · vá até o farol e segure E no terminal.");
        UI.addScore(150);
      }
    }
    const perto=this.chave && d<2.6;
    const usando=Input.getKey("e") || Input.getKey("pad.interact");
    this.progresso = perto && usando ? this.progresso+dt : 0;
    const s=Math.ceil(this.tempo);
    UI.set("tempo", Math.floor(s/60)+":"+String(s%60).padStart(2,"0"));
    UI.set("guardas",vivos);
    UI.set("alvo",!this.chave ? "‹  CHAVE   "+Math.ceil(menor)+" m   ›" : perto ? "SEGURE E   /   "+Math.floor(100*this.progresso/this.tempoDesarme)+"%" : "TERMINAL A    "+Math.ceil(d)+" m");
    if (this.progresso>=this.tempoDesarme) {
      this.fim=true;
      UI.set("alvo","SINAL CORTADO");
      Audio.play("chime");
      UI.addScore(500+s*5);
      UI.message("Porto seguro · operação concluída");
      Game.completeMission();
    }
  }
}`;

const beacon=`export default class Chave extends Component {
  update(dt) {
    const p=this.transform.position;
    if (p.y<0) return;
    p.y=1.08+Math.sin(Time.time*3)*.13;
    this.transform.rotation.y=(Time.time*85)%360;
  }
}`;

export {beacon,watch,round};

export function portExample(makeId){
  const objects=[],guards=[],cards=[];
  function add(id,x,z,extra={}){
    const o={id:makeId(),assetId:id==='empty'?id:'porto-'+id,x,y:0,z,rotation:0,scale:1,behavior:'solid',...extra};
    objects.push(o);
    return o;
  }
  const decor=(id,x,z,y=0,scale=1,rotation=0)=>add(id,x,z,{behavior:'decor',y,scale,rotation});
  const cube=(name,x,z,y,scale,scaleY,scaleZ,color)=>add('empty',x,z,{assetId:'primitive-cube',name,y,scale,scaleY,scaleZ,color});
  add('empty',0,15,{name:'Infiltração',behavior:'spawn'});
  for(let x=-16;x<=16;x+=8)for(let z=-16;z<=16;z+=8)decor('piso',x,z);
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const z=i*6-15;
      const home=['azul','ocre','rosa'][(i+(side>0?1:0))%3];
      add(home,side*16,z,{rotation:-side*90,scaleY:i%3===1?1.5:1});
      decor('flores',side*12.48,z+1.8,0,1,90);
      if(i%2===0)decor('palma',side*12.15,z-1,0,1.34);
    }
    for(const z of [-9,9]){
      add(z*side>0?'azul':'ocre',side*7,z,{rotation:z<0?0:180});
      decor('palma',side*4.9,z+.5,5.18,.91);
      decor('flores',side*5.5,z+3.01);
      decor('flores',side*8.6,z+3.01);
    }
    add('empty',side*12,0,{assetId:'primitive-cube',scale:1.5,scaleY:.82,scaleZ:5,color:'#efd39e'});
    const card=add('empty',side*7,0,{assetId:'primitive-cube',name:side<0?'Chave oeste':'Chave leste',
      behavior:'decor',scale:.66,scaleY:.44,scaleZ:.065,y:1.08,color:'#ffd33f',
      components:{light:{height:0,color:'#ffbb32',intensity:9,range:3},
        particles:{color:'#ffda55',rate:18,lifetime:1,size:.13,speed:.75,spread:.52,gravity:0,offset:0}}});
    cards.push({target:card.id,values:{}});
    for(const z of [-.7,.7])cube('Marca de coleta',side*7,z,.016,1.48,.025,.1,'#ffab12');
    add('carga',side*9.6,side*1.7);
    add('carga',side*9.6,side*1.7,{y:1.61,scale:.78,rotation:9});
    for(const x of [3,9,15])add(x===9?'rosa':'azul',side*x,20,{rotation:180});
    cube('Mureta da marina',side*9,-18,0,18,1.16,.5,'#ebcf9e');
    decor('fios',0,side*9,4.6);
    for(const z of [4.5,5,5.5])cube('Rota lateral',side*4.6,z,.015,1.4,.024,.17,'#f7a627');
    for(const sign of [-1,1]){
      const mark=cube('Seta',side*2.65,5+sign*.24,.018,.81,.028,.16,'#ffb029');
      mark.rotation=side*sign*38;
    }
    decor('flores',side*3.68,9.7,0,.95,90);
    decor('flores',side*3.68,11.25,0,1.15,90);
    for(const z of [7.6,10.55]){
      cube('Janela',side*3.97,z,1.5,.1,2,1.32,'#18364c');
      cube('Peitoril',side*3.88,z,1.43,.3,.13,1.55,'#fff1c9');
      cube('Veneziana',side*3.87,z,1.59,.16,1.86,.11,'#45a0a6');
      cube('Toldo',side*3.68,z,3.48,.85,.11,1.98,'#eb643c');
    }
  }
  add('mar',-4,1,{rotation:90});
  add('fogo',4,-1,{rotation:90});
  for(const [x,z] of [[-1.87,7.4],[2.5,9],[1,1],[-7,-4],[8.7,4],[-2,-10],[2.7,-13],[-8,-15],[8,-15]])add('carga',x,z);
  decor('farol',.4,-22,0,1.24);
  for(const x of [-14,-8,8,14])decor('palma',x,-18.6,0,1.45);
  for(const side of [-1,1])for(let i=0;i<6;i++)decor(i%2?'azul':'ocre',side*(5+i*5),-32-i%2*3,-2,1+i%4*.52,side*13);
  decor('zona',0,-15);
  add('posto',0,-15,{name:'Terminal A'});
  add('empty',0,-14,{behavior:'decor',components:{light:{color:'#ff3925',intensity:9,range:5,height:1.3}}});
  for(const [x,z,patrol,range] of [[0,-2,.75,14],[-8,2,1,10],[8,-3,1,11],[-1,-12,1.2,17],[5,-15,1.4,13]]){
    const o=add('guarda',x,z,{behavior:'decor',name:'Vigia '+(guards.length+1),components:{
      health:{health:68,hide:true,damage:{machine:24}},light:{color:'#ff4928',intensity:8,range:3,height:1.5,startsOff:true}}});
    guards.push({target:o.id,values:{patrulha:patrol,alcance:range}});
  }
  const elements=[];
  const draw=(type,name,x,y,w,h,fill,style={})=>elements.push(vectorElement(makeId(),type,{name,x,y,w,h,fill,strokeWidth:0,...style}));
  const text=(name,x,y,size,fill,value)=>draw('text',name,x,y,200,22,fill,{fontSize:size,text:value});
  draw('rect','Fundo',18,53,187,87,'#101f32',{alpha:.9});
  draw('rect','Identidade',18,53,4,87,'#ffb339');
  text('Operação',31,60,11,'#ffbf57','PORTO  /  07    +    {{var:tempo}}');
  text('Distância',31,78,14,'#ffffff','{{var:alvo}}');
  text('Equipe',31,100,10,'#bce7f6','VIGIAS   {{var:guardas}}    /    HP  {{vida}}');
  draw('bar','Blindagem',31,120,157,6,'#5ee4cf',{stroke:'#475568'});
  return {title:'Porto 07 · Maré de Vidro',category:'aventura',objects,
    scripts:[{name:'Chave.js',code:beacon,bindings:cards},{name:'Vigia.js',code:watch,bindings:guards},{name:'Operacao.js',code:round,bindings:[{target:'player',values:{}}]}],
    objectives:[{id:makeId(),title:'Pegue uma chave na lateral e segure E no terminal do farol.'}],
    playerSettings:{camera:'first',weapon:'machine',speed:5.5,health:100,restartOnDeath:true},
    lighting:{sky:'#88cbee',ambient:1.85,sun:2.35,sunColor:'#ffe4bd',shadows:true,fog:true,visibility:68},
    hud:{inventory:false,health:false,collectibles:false,points:true,objectives:false,objectivesAtStart:true},
    vector:{mode:'hud',elements}};
}

export const portSpawns=[[0,15],[0,-15],[-11,14],[11,-14],[11,14],[-11,-14],[-10,-5],[10,5]];
export function portArena(makeId){
  const game=portExample(makeId);
  game.title='Porto 07 · Último sobrevivente';
  game.playerSettings.friendlyFire=true;
  game.playerSettings.restartOnDeath=false;
  game.scripts=[];
  game.objectives=[];
  game.objects=game.objects.filter(o=>!['porto-guarda','porto-posto','porto-zona','empty'].includes(o.assetId)
    && !o.name?.startsWith('Chave ') && o.name!=='Marca de coleta' || o.behavior==='spawn');
  game.hud.points=false;
  for(const item of game.vector.elements){
    if(item.name==='Operação')item.text='PORTO 07   /   RODADA {{var:rodada}}';
    if(item.name==='Distância'){item.text='{{var:duelo}}';item.fontSize=11;}
    if(item.name==='Equipe')item.text='VIVOS  {{var:vivos}}    /    HP  {{vida}}';
  }
  return game;
}
