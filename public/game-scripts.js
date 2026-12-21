import {CharacterStatus} from './character-status.js';
const $=id=>document.getElementById(id);
const worker=()=>new Worker(new URL('./game-worker.js',import.meta.url),{type:'module'});
const template=name=>`export default class ${name} extends Component {
  start() {
  }

  update(dt) {
  }
}`;
export function log(level,name,message){
  const list=$('script-output');
  const line=document.createElement('div');
  line.className=level;
  line.textContent=new Date().toLocaleTimeString()+'  '+name+'  '+message;
  list.append(line);
  while(list.childElementCount>200)list.firstChild.remove();
  $('script-count').textContent=list.childElementCount;
  if(!$('script-console').dataset.seen || level==='error')$('script-console').open=true;
  $('script-console').dataset.seen='1';
  list.scrollTop=list.scrollHeight;
}
function inspect(code){
  return new Promise((resolve,reject)=>{
    const w=worker();
    function finish(error,props){
      clearTimeout(timeout);w.terminate();
      if(error)reject(Error(error));else resolve(props);
    }
    const timeout=setTimeout(()=>finish('Tempo de análise excedido.'),4000);
    w.onerror=()=>finish('Não foi possível carregar o interpretador.');
    w.onmessage=({data})=>finish(data.error,data.properties);
    w.postMessage({check:true,scripts:[{name:'Análise',code}]});
  });
}
let editor;
function loadEditor(){
  if(editor||window.require)return;
  const loader=document.createElement('script');
  loader.src='/vendor/monaco/loader.js';
  loader.onload=()=>{
    window.require.config({paths:{vs:'/vendor/monaco'}});
    window.require(['vs/editor/editor.main'],()=>{
      const plain=$('script-plain');
      const monaco=window.monaco;
      const ts=monaco.typescript??monaco.languages.typescript;
      ts?.javascriptDefaults?.addExtraLib(`
        declare const CharacterStatus: Readonly<${JSON.stringify(CharacterStatus)}>;
        type CharacterStatusValue = typeof CharacterStatus[keyof typeof CharacterStatus];
        interface LabVector {x:number; y:number; z:number; set(x:number,y:number,z?:number):void}
        interface LabTransform {position:LabVector; rotation:LabVector; scale:LabVector; translate(x:number,y:number,z?:number):void; rotate(x:number,y:number,z:number):void}
        interface LabTween {play():void;stop():void;readonly duration:number;readonly delay:number;readonly type:string}
        interface LabObject {hasStatus(status:CharacterStatusValue):boolean;readonly status?:CharacterStatusValue;readonly statuses?:readonly CharacterStatusValue[];readonly health:number;readonly canSeePlayer:boolean;id:string;name:string;enabled:boolean;transform:LabTransform;set(key:string,value:any):void;getComponent(name:"Tween"|"Tween2"):LabTween|null;getComponent(name:string):any}
        declare class Component {onStatusEnter?(status:CharacterStatusValue):void;onStatusExit?(status:CharacterStatusValue):void;fireAtPlayer(amount:number):void;id:string;gameObject:LabObject;transform:LabTransform;getComponent(name:"Tween"|"Tween2"):LabTween|null;getComponent(name:string):any}
        declare const Game:{unlockAchievement(name:string,points?:number):void;UnlockAchievement(name:string,points?:number):void;damagePlayer(amount:number):void;completeMission():void;quit():void};
        declare const Scene:{find(name:string):LabObject;player:LabObject;load(name:string):void};
        interface RemotePlayer {readonly status?:CharacterStatusValue;readonly statuses?:readonly CharacterStatusValue[];id:string;position:number[]}
        declare const Network:{isServer:boolean;isClient:boolean;sender:RemotePlayer;localPlayer:RemotePlayer;players:RemotePlayer[];server(method:string,...args:any[]):void;all(method:string,...args:any[]):void;others(method:string,...args:any[]):void;send(player:RemotePlayer|string,method:string,...args:any[]):void};
        declare const Events:{run(id:number):void;emit(signal:string):void};
        declare const Time:{time:number;deltaTime:number};
        declare const Input:{getKey(key:string):boolean;getKeyDown(key:string):boolean;getKeyUp(key:string):boolean};
        declare const UI:{set(name:string,value:string|number):void;message(text:string):void;addScore(amount:number):void};
      `,'miau-engine.d.ts');
      $('script-code').hidden=false;
      plain.hidden=true;
      editor=window.monaco.editor.create($('script-code'),{value:plain.value,language:'javascript',
        theme:'vs-dark',automaticLayout:true,minimap:{enabled:false},fontSize:14,tabSize:2,scrollBeyondLastLine:false});
      editor.onDidChangeModelContent(()=>{plain.value=editor.getValue();plain.oninput()});
    });
  };
  document.head.append(loader);
}
export function setupScripts({read,save,targets,selected,apply,signal,runEvent,effect,rpc}){
  const dialog=$('script-dialog'),plain=$('script-plain'),list=$('script-list'),name=$('script-name');
  const object=$('script-target'),enabled=$('script-attach'),fields=$('script-fields'),status=$('script-status');
  let draft,index,target,dirty,version=0;
  function current(){return draft[index]}
  function binding(){return current()?.bindings.find(b=>b.target===target)}
  function refreshList(){
    list.replaceChildren(...draft.map((s,i)=>new Option(s.name+(s.bindings.length?'  ·  '+s.bindings.length:''),i)));
    list.value=index;
  }
  function readFields(changed){
    const item=binding();
    if(!item)return;
    item.values[changed.dataset.key]=changed.type==='checkbox'?changed.checked:
      changed.type==='number'?(Number.isFinite(changed.valueAsNumber)?changed.valueAsNumber:0):changed.value;
  }
  async function properties(){
    const token=++version;
    fields.replaceChildren();
    enabled.checked=!!binding();
    status.textContent='Analisando…';
    try{
      const props=await inspect(plain.value);
      if(token!==version)return;
      if(!props||Array.isArray(props)||typeof props!=='object'||Object.keys(props).length>32)throw Error('Use até 32 propriedades simples.');
      for(const [key,value] of Object.entries(props)){
        if(!/^[a-zA-Z_]\w{0,39}$/.test(key)||['id','gameObject','transform','constructor','__proto__'].includes(key)||!['number','boolean','string'].includes(typeof value))throw Error('Propriedade inválida: '+key);
        const label=document.createElement('label'),input=document.createElement('input');
        input.dataset.key=key;
        input.type=typeof value==='boolean'?'checkbox':typeof value==='number'?'number':'text';
        input.step='any';input.maxLength=200;
        const override=binding()?.values[key];
        const shown=typeof override===typeof value?override:value;
        if(input.type==='checkbox')input.checked=shown;else input.value=shown;
        input.disabled=!binding();
        input.oninput=()=>{readFields(input);dirty=true};
        label.append(key,input);fields.append(label);
      }
      status.textContent='Código válido · '+current().bindings.length+' vínculo(s)';
      return true;
    }catch(e){if(token===version)status.textContent=e.message;return false}
  }
  function show(i){
    index=i;refreshList();
    name.value=current().name;
    plain.value=current().code;
    editor?.setValue(plain.value);
    properties();
  }
  function add(){
    if(draft.length>=32){status.textContent='Limite de 32 scripts.';return}
    let number=1;
    const names=new Set(draft.map(s=>s.name.trim().toLowerCase()));
    while(names.has('script'+number+'.js'))number++;
    const name='Script'+number;
    draft.push({name:name+'.js',code:template(name),bindings:[{target,values:{}}]});
    dirty=true;show(draft.length-1);
  }
  function open(id){
    draft=structuredClone(read());
    object.replaceChildren(...targets().map(o=>new Option(o.name,o.id)));
    object.value=id;
    if(!object.value)object.selectedIndex=0;
    target=object.value;
    dialog.showModal();loadEditor();
    if(draft.length)show(Math.max(0,draft.findIndex(s=>s.bindings.some(b=>b.target===target))));
    else add();
    dirty=false;
  }
  $('open-scripts').onclick=()=>open(selected());
  $('attach-script').onclick=()=>open(selected());
  $('script-new').onclick=add;
  $('script-delete').onclick=()=>{
    if(!confirm('Excluir este script e seus vínculos da cena?'))return;
    draft.splice(index,1);dirty=true;
    if(draft.length)show(0);else{save([]);dirty=false;dialog.close()}
  };
  list.onchange=()=>show(Number(list.value));
  name.oninput=()=>{current().name=name.value;dirty=true;refreshList()};
  plain.oninput=()=>{
    if(current().code===plain.value)return;
    current().code=plain.value;dirty=true;version++;
    status.textContent='Alterado · clique em Verificar para atualizar as propriedades.';
  };
  enabled.onchange=()=>{
    if(enabled.checked)current().bindings.push({target,values:{}});
    else current().bindings=current().bindings.filter(b=>b.target!==target);
    dirty=true;refreshList();properties();
  };
  object.onchange=()=>{target=object.value;properties()};
  $('script-check').onclick=properties;
  $('script-save').onclick=async()=>{
    const button=$('script-save');
    if(button.disabled)return;
    button.disabled=true;
    try{
      for(let i=0;i<draft.length;i++){
        if(!draft[i].name.trim()||draft[i].code.length>24000){show(i);status.textContent='Informe o nome e use até 24.000 caracteres.';return}
        if(i===index){if(!await properties())return}
        else try{await inspect(draft[i].code)}catch{show(i);return}
      }
      save(structuredClone(draft));dirty=false;dialog.close();
    }finally{button.disabled=false}
  };
  dialog.oncancel=e=>{if(dirty&&!confirm('Descartar alterações dos scripts?'))e.preventDefault()};
  $('script-close').onclick=()=>{if(!dirty||confirm('Descartar alterações dos scripts?'))dialog.close()};
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('script-save').click()}
  });
  $('script-clear').onclick=()=>{$('script-output').replaceChildren();$('script-count').textContent='0'};
  let net={},calls=[];
  let runner,busy,events=[],elapsed=0,first,watchdog;
  function stop(){
    clearTimeout(watchdog);runner?.terminate();runner=null;events=[];elapsed=0;busy=false;
  }
  function fail(text){log('error','Scripts',text);stop()}
  function start(multiplayer){
    const warned=new Set();
    stop();
    first=read().filter(s=>s.bindings.length);
    if(!first.length)return;
    net={mode:multiplayer?'client':'solo'};calls=[];
    runner=worker();
    runner.onerror=e=>fail(e.message||'Falha no interpretador.');
    runner.onmessage=({data})=>{
      clearTimeout(watchdog);busy=false;
      if(data.error)return fail(data.error);
      if(!Array.isArray(data.commands)||data.commands.length>128)return fail('Saída inválida.');
      for(const cmd of data.commands){
        if(!Array.isArray(cmd)||cmd.some(v=>!['string','number','boolean'].includes(typeof v)))continue;
        const [type,a,b,c]=cmd;
        if(type==='rpc'&&multiplayer&&c==='server')rpc(a,b,cmd.slice(5));
        if(type==='log'&&['log','warn','error'].includes(a))log(a,b,c);
        if(type==='set'&&typeof b==='string'){
          const warning=apply(a,b,c);
          if(warning&&!warned.has(b)){warned.add(b);log('warn','Scripts',warning)}
        }
        if(type==='effect')effect(a,b,c);
        if(type==='runEvent'&&Number.isSafeInteger(a)&&!multiplayer)runEvent(a);
        if(type==='signal'&&typeof a==='string'&&a.length<=60)signal(a);
      }
    };
  }
  return {open,start,stop,
    network(ownId,players,sync,incoming=[]){
      net.ownId=ownId;
      if(players)net.players=players;
      net.sync=sync;
      if(calls.length<128)calls.push(...incoming);
    },
    event(id,method,arg){if(runner&&events.length<64)events.push([id,method,arg])},
    tick(dt,objects,keys){
      if(!runner||(net.mode==='client'&&!net.players))return;
      elapsed=Math.min(.1,elapsed+dt);
      if(busy)return;
      busy=true;
      watchdog=setTimeout(()=>fail('Tempo de execução excedido.'),first?5000:2000);
      runner.postMessage({...net,calls,scripts:first,dt:elapsed,objects:objects(),keys:[...keys()],events});
      first=undefined;elapsed=0;events=[];calls=[];net.sync=undefined;
    }
  };
}
