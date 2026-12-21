import {CharacterStatus} from './public/character-status.js';
import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import {newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';

// Only data crosses the VM boundary. No DOM, networking or host callbacks.
const engine = newQuickJSWASMModuleFromVariant(variant);
let vm;
function evaluate(code,file,budget=30){
  const end=performance.now()+budget;
  vm.runtime.setInterruptHandler(()=>performance.now()>end);
  const result=vm.evalCode(code,file);
  if(result.error){
    const error=vm.dump(result.error);
    result.error.dispose();
    throw Error(String(error?.message ?? error).slice(0,500)+' '+String(error?.stack ?? '').slice(0,350));
  }
  const value=vm.getString(result.value);
  result.value.dispose();
  if(value.length>65536) throw Error('Saída excessiva.');
  return JSON.parse(value);
}
function environment(){
  const classes=[],instances=[],out=[],cache=new Map(),updates=new Map();
  let mode='solo',running,sender,players=[],local,depth=0;
  const scalar=v=>typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v))||(typeof v==='string'&&v.length<=200);
  const Network={
    get isServer(){return mode!=='client'},get isClient(){return mode!=='server'},
    get sender(){return sender},get players(){return players},get localPlayer(){return local},
    server(method,...args){rpc('server',method,args)},
    all(method,...args){rpc('all',method,args)},
    others(method,...args){rpc('others',method,args)},
    send(player,method,...args){rpc(player?.id??player,method,args)}
  };
  function rpc(to,method,args){
    const item=running;
    const side=to==='server'?'server':'clients';
    if(typeof to!=='string'||typeof method!=='string')throw Error('Destino ou método inválido');
    if(!item||!Object.hasOwn(item.rpc,method)||item.rpc[method]!==side||args.length>8||!args.every(scalar))throw Error('RPC inválida: '+method);
    if(mode==='solo'){
      if(to==='others')return;
      if(depth>=8)throw Error('Chamadas recursivas demais');
      depth++;sender=local;call(item,method,...args);depth--;return;
    }
    if((mode==='client')!==(side==='server'))throw Error('Direção de RPC inválida');
    send('rpc',item.key,method,to,sender?.id??'',...args);
  }
  const Time={time:0,deltaTime:0};
  let keys=[],previous=[],current='',scene=[],acc=0;
  function sync(item,key){
    updates.set(item.key+':'+key,['sync',item.key,key,item.state[key]]);
  }
  function send(...command){ if(out.length<128)out.push(command); }
  const console=Object.fromEntries(['log','warn','error'].map(level=>[level,(...args)=>
    send('log',level,current,args.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(' ').slice(0,600))]));
  const Input={
    getKey:k=>keys.includes(k.toLowerCase()),
    getKeyDown:k=>Input.getKey(k)&&!previous.includes(k.toLowerCase()),
    getKeyUp:k=>!Input.getKey(k)&&previous.includes(k.toLowerCase())
  };
  const unlockAchievement=(name,points=25)=>send('effect','unlockAchievement',name,points);
  const Game={unlockAchievement,UnlockAchievement:unlockAchievement,damagePlayer:n=>send('effect','damagePlayer',n),completeMission:()=>send('effect','completeMission',true),quit:()=>send('effect','quitGame',true)};
  const UI={set:(key,value)=>send('effect','hudValue',key,value),message:text=>send('effect','message',String(text)),addScore:n=>send('effect','score',n)};
  const Audio={play:name=>send('effect','sound',name)};
  const Scene={load:name=>send('effect','scene',name),find:name=>scene.find(o=>o.name===name||o.id===name),get player(){return scene[0]}};
  const Events={run:id=>send('runEvent',id),emit:name=>send('signal',name)};
  class Component {
    fireAtPlayer(amount){send('effect','fireAtPlayer',this.id,amount)}
    get transform(){return this.gameObject.transform}
    getComponent(name){return this.gameObject.getComponent(name)}
    get gameObject(){return Scene.find(this.id)}
  }
  function wrap(data){
    if(cache.has(data.id))return Object.assign(cache.get(data.id),data);
    const obj={...data,hasStatus(status){return this.statuses?.includes(status)??false},getComponent(name){
      const key=name[0].toLowerCase()+name.slice(1);
      if(!Object.hasOwn(this.components??{},key))return null;
      return new Proxy({},{
        get:(_,field)=>{
          if((key==='tween'||key==='tween2')&&(field==='play'||field==='stop'))return ()=>send('effect',field+'Tween',obj.id,key);
          return obj.components[key]?.[field];
        },
        set:(_,field,value)=>{
          send('set',obj.id,field==='enabled'?key+'.enabled':'components.'+key+'.'+field,value);
          return true;
        }
      });
    },set(key,v){
      if(this[key]!==v){ this[key]=v;send('set',this.id,key,v); }
    }};
    const vector=(x,y,z)=>({
      get x(){return obj[x]??0},set x(v){obj.set(x,v)},
      get y(){return obj[y]??0},set y(v){obj.set(y,v)},
      get z(){return obj[z]??0},set z(v){obj.set(z,v)},
      set(a,b,c){this.x=a;this.y=b;if(c!==undefined)this.z=c}
    });
    obj.transform={position:vector('x','y','z'),rotation:vector('rotationX','rotation','rotationZ'),
      scale:vector('scale','scaleY','scaleZ'),
      translate(x=0,y=0,z=0){const p=this.position;p.set(p.x+x,p.y+y,p.z+z)},
      rotate(x=0,y=0,z=0){const r=this.rotation;r.set((r.x+x)%360,(r.y+y)%360,(r.z+z)%360)}
    };
    cache.set(obj.id,obj);
    return obj;
  }
  function call(item,method,...args){
    if(item.failed || ['constructor','__proto__'].includes(method) || typeof item.instance[method]!=='function')return;
    const before=running;running=item;current=item.name;
    try{item.instance[method](...args)}
    catch(e){console.error(method+': '+e.message,e.stack);item.failed=true}finally{running=before}
  }
  function register(Type){
    if(!(Type.prototype instanceof Component))throw Error('Use uma classe que estenda Component.');
    classes.push(Type);
    const props=Type.properties??{};
    if(!props||typeof props!=='object'||Array.isArray(props)||Object.keys(props).length>32)throw Error('Use até 32 propriedades simples.');
    for(const [key,v] of Object.entries(props)){
      if(!/^[a-zA-Z_]\w{0,39}$/.test(key)||key in Type.prototype||key==='id'||!['number','boolean','string'].includes(typeof v)||String(v).length>200)throw Error('Propriedade inválida: '+key);
    }
    for(const [method,side] of Object.entries(Type.rpc??{})){
      if(!/^[a-zA-Z_]\w{0,39}$/.test(method)||method==='constructor'||!Object.hasOwn(Type.prototype,method)||typeof Type.prototype[method]!=='function'||!['server','clients'].includes(side))throw Error('RPC inválida: '+method);
    }
    if(Object.keys(Type.sync??{}).length>16)throw Error('Use até 16 variáveis sincronizadas.');
    for(const [key,v] of Object.entries(Type.sync??{})){
      if(!/^[a-zA-Z_]\w{0,39}$/.test(key)||key in Type.prototype||key==='id'||key in props||!scalar(v))throw Error('Variável inválida: '+key);
    }
    return JSON.stringify(props);
  }
  function tick(frame){
    mode=frame.mode??'solo';
    scene=frame.objects.map(wrap);
    const oldPlayers=players;
    players=frame.players??[{id:'player',position:[scene[0].x,scene[0].y,scene[0].z]}];
    local=players.find(p=>p.id===(frame.ownId??'player'));
    sender=local;
    previous=keys;keys=frame.keys;
    Time.deltaTime=frame.dt;Time.time+=frame.dt;
    if(frame.scripts){
      frame.scripts.forEach(({name,bindings},index)=>{
        const Type=classes[index];
        if(mode==='server'&&!Type.rpc&&!Type.sync)return;
        for(const {target,values} of bindings){
          if(!Scene.find(target))continue;
          current=name;
          const instance=Object.assign(new Type(),Type.properties,{id:target});
          for(const [key,v] of Object.entries(values)){
            if(Object.hasOwn(Type.properties??{},key)&&typeof v===typeof Type.properties[key])instance[key]=v;
          }
          const item={instance,name,key:index+':'+target,rpc:Type.rpc??{},state:{...Type.sync}};
          for(const key of Object.keys(item.state)){
            Object.defineProperty(instance,key,{get:()=>item.state[key],set:v=>{
              if(mode==='client')throw Error('Apenas o servidor altera '+key);
              if(!scalar(v)||typeof v!==typeof item.state[key])throw Error('Valor inválido: '+key);
              if(v===item.state[key])return;
              item.state[key]=v;
              if(mode==='server')sync(item,key);
              else call(item,'onSync',key,v);
            }});
            if(mode==='server')sync(item,key);
          }
          instances.push(item);
        }
      });
      if(updates.size>256)throw Error('Use até 256 campos sincronizados por cena.');
      for(const i of instances){
        call(i,'awake');
        if(mode==='server'||mode==='solo')call(i,'onNetworkStart');
      }
    }
    const active=[];
    for(const i of instances){
      for(const [id,key,v] of frame.sync??[]){
        if(id!==i.key||!Object.hasOwn(i.state,key)||typeof i.state[key]!==typeof v)continue;
        if(i.received?.has(key)&&i.state[key]===v)continue;
        (i.received??=new Set()).add(key);
        i.state[key]=v;call(i,'onSync',key,v);
      }
      if(mode==='client'&&local&&i.localId!==local.id){i.localId=local.id;call(i,'onNetworkStart')}
      for(const p of players)if(!oldPlayers.some(o=>o.id===p.id))call(i,'onPlayerJoin',p);
      for(const p of oldPlayers)if(!players.some(o=>o.id===p.id))call(i,'onPlayerLeave',p);
      const obj=i.instance.gameObject;
      if(!obj?.enabled){
        if(i.active){
          for(const status of i.previousStatuses??[])call(i,'onStatusExit',status);
          for(const status of obj?.statuses??[])call(i,'onStatusEnter',status);
          i.previousStatuses=obj?.statuses??[];
        }
        if(i.active)call(i,'onDisable');
        i.active=false;continue;
      }
      if(!i.active)call(i,'onEnable');
      i.active=true;
      if(!i.started){call(i,'start');i.started=true}
      const previous=i.previousStatuses??[],activeStates=obj.statuses??[];
      for(const status of previous)if(!activeStates.includes(status))call(i,'onStatusExit',status);
      for(const status of activeStates)if(!previous.includes(status))call(i,'onStatusEnter',status);
      i.previousStatuses=activeStates;
      for(const [id,method,from,...args] of frame.calls??[]){
        if(id!==i.key||!Object.hasOwn(i.rpc,method)||i.rpc[method]!== (mode==='server'?'server':'clients'))continue;
        sender=players.find(p=>p.id===from);
        if(mode!=='server'||sender)call(i,method,...args);
        sender=local;
      }
      if(!!obj.touch!==!!i.touch){
        call(i,(obj.trigger?'onTrigger':'onCollision')+(obj.touch?'Enter':'Exit'),Scene.player);i.touch=obj.touch;
      }
      for(const [id,event,arg] of frame.events)if(id===obj.id||id==='*')call(i,event,event==='onInteract'?Scene.player:arg);
      active.push(i);
    }
    acc+=frame.dt;
    while(acc>=.02){for(const i of active)call(i,'fixedUpdate',.02);acc-=.02}
    for(const i of active)call(i,'update',frame.dt);
    for(const i of active)call(i,'lateUpdate',frame.dt);
    const commands=out.splice(0);
    if(updates.size){commands.push(...updates.values());updates.clear()}
    return JSON.stringify(commands);
  }
  return {register,tick,Component,Network,Time,Scene,Game,Input,Events,UI,Audio,console};
}
self.onmessage=async({data})=>{
  let file='Scripts';
  try{
    if(!vm){
      vm=(await engine).newContext();
      vm.runtime.setMemoryLimit(16*1024*1024);
      vm.runtime.setMaxStackSize(256*1024);
      evaluate('const CharacterStatus=Object.freeze('+JSON.stringify(CharacterStatus)+');const {register,tick,Component,Network,Time,Scene,Game,Input,Events,UI,Audio,console}=('+environment.toString()+')(); "null"',file,1000);
      for(const script of data.scripts){
        file=script.name;
        const source=script.code.trim().replace(/^export\s+default\s+/,'').replace(/;\s*$/,'');
        const properties=evaluate('register(('+source+'\n))',file,80);
        if(data.check){postMessage({properties});return}
      }
    }
    if(data.scripts)data.scripts=data.scripts.map(({name,bindings})=>({name,bindings}));
    postMessage({commands:evaluate('tick('+JSON.stringify(data)+')',file)});
  }catch(e){postMessage({error:file+' · '+e.message});self.close()}
};
