export const vaultId='cc000000-7777-4000-8000-000000000001';
export function vaultExample(){
  const objects=[],scripts=[];
  function add(assetId,name,x,z,options={}){
    const object={id:'c0000000-0000-4000-8000-'+String(objects.length+1).padStart(12,'0'),
      assetId,name,behavior:'solid',x,y:0,z,rotation:0,scale:1,scaleY:1,scaleZ:1,...options};
    objects.push(object);
    return object;
  }
  function box(name,x,y,z,scale,scaleY,scaleZ,color,behavior='solid'){
    return add('primitive-cube',name,x,z,{y,scale,scaleY,scaleZ,color,behavior});
  }
  for(const z of [2,-2,-6]){
    for(const x of [-4,0,4])add('house-floor-stone','Piso',x,z);
    for(const x of [-6,6])add('house-wall','Parede lateral',x,z,{rotation:90});
  }
  for(const x of [-4,0,4]){
    add('house-wall','Parede do fundo',x,-8);
    if(x)add('house-wall','Divisória',x,0);
    box('Rodapé',x,0,4,4,.3,.18,'#313a56');
  }
  add('house-frame','Batente',0,0);
  box('Porta',0,0,0,1.55,2.22,.2,'#254469');
  box('Painel',-1.3,.45,.16,.68,.98,.15,'#162340');
  const button=box('Interruptor',-1.3,.74,.3,.43,.43,.22,'#ff853d');
  box('Indicador',0,2.48,.16,1.35,.12,.1,'#ff853d','decor');
  for(const x of [-4,4]){
    box('Faixa de segurança',x,.82,.16,3.96,.34,.06,'#234167','decor');
    box('Sinalização',x,1.2,.16,3.96,.05,.06,'#ffb441','decor');
    box('Coluna',x,0,-6,.8,2.8,.8,'#1b3052');
    box('Luz',x,.2,-5.56,.16,2.4,.08,'#4ed8ff','decor');
    add('empty','Reflexo',x,-5,{behavior:'decor',components:{light:{color:'#47bfff',range:5,intensity:12}}});
  }
  box('Tapete',0,.02,-4,3,.02,4,'#473575','decor');
  const chest=box('Baú',0,.04,-4,1.65,.8,1,'#9d481e');
  box('Tampa',0,.84,-4,1.76,.25,1.08,'#ffc44b','decor');
  box('Fecho',0,.59,-3.47,.24,.38,.09,'#ffd572','decor');
  for(const x of [-.63,.63])box('Cinta',x,.05,-3.49,.1,.79,.04,'#ffbb4c','decor');
  add('gem','Tesouro',0,-4,{behavior:'decor',y:.14,scale:.55,scaleY:.55,scaleZ:.55});
  for(const side of [-1,1]){
    box('Luz de acesso',side*.92,.16,.16,.08,1.94,.07,'#a8eeff','decor');
    box('Guia',side*.87,.03,1.55,.065,.01,2.9,'#ffe496','decor');
  }
  add('spawn','Entrada',0,1.45,{behavior:'spawn'});
  const bind=(object,name,code)=>scripts.push({name,code,bindings:[{target:object.id,values:{}}]});
  bind(button,'Interruptor.js',`export default class Interruptor extends Component {
  static rpc = { abrir: "server", avisar: "clients" };
  static sync = { aberta: false };

  onInteract() { Network.server("abrir"); }

  abrir() {
    const [x,y,z] = Network.sender.position;
    const p = this.transform.position;
    if (this.aberta || Math.hypot(x-p.x,y-p.y,z-p.z)>2.6) return;
    this.aberta = true;
    const porta = Scene.find("Porta");
    porta.transform.scale.y = 0.22;
    porta.transform.position.y = 2.35;
    Scene.find("Indicador").set("color", "#38ffa6");
    this.gameObject.set("color", "#38ffa6");
    Network.all("avisar");
  }

  avisar() {
    Audio.play("chime");
    UI.message("Porta aberta! Atravesse e pressione E no baú.");
  }

  onSync(nome, valor) { console.log(nome, valor); }
}`);
  bind(chest,'Bau.js',`export default class Bau extends Component {
  static rpc = { pegar: "server", mensagem: "clients" };
  static sync = { vencedor: "" };

  onInteract() { Network.server("pegar"); }

  pegar() {
    const [x,y,z] = Network.sender.position;
    const p = this.transform.position;
    if (Math.hypot(x-p.x,y-p.y,z-p.z)>3 || Scene.find("Porta").y<2) return;
    if (this.vencedor) {
      Network.send(Network.sender, "mensagem", "O baú já foi aberto.");
      return;
    }
    this.vencedor = Network.sender.id;
    Scene.find("Tampa").transform.position.set(0, .1, -4.9);
    Scene.find("Tesouro").transform.position.y = 1;
    Scene.find("Fecho").set("color", "#37ffc1");
    Network.send(Network.sender, "mensagem", "Você encontrou o tesouro!");
    Network.others("mensagem", "Outro jogador encontrou o tesouro!");
  }

  mensagem(texto) { UI.message(texto); Audio.play("pickup"); }
  onSync(nome, valor) { console.log(nome, valor); }
}`);
  return {title:'Sala do Cofre',category:'aventura',objects,scripts,
    hud:{health:false,points:false,inventory:false,collectibles:false},
    lighting:{sky:'#172641',ambient:1.4,sun:1.3}};
}
