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
  const classes=[],instances=[],out=[],cache=new Map();
  const Time={time:0,deltaTime:0};
  let keys=[],previous=[],current='',scene=[],acc=0;
  function send(...command){ if(out.length<128)out.push(command); }
  const console=Object.fromEntries(['log','warn','error'].map(level=>[level,(...args)=>
    send('log',level,current,args.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(' ').slice(0,600))]));
  const Input={
    getKey:k=>keys.includes(k.toLowerCase()),
    getKeyDown:k=>Input.getKey(k)&&!previous.includes(k.toLowerCase()),
    getKeyUp:k=>!Input.getKey(k)&&previous.includes(k.toLowerCase())
  };
  const UI={message:text=>send('effect','message',String(text)),addScore:n=>send('effect','score',n)};
  const Audio={play:name=>send('effect','sound',name)};
  const Scene={load:name=>send('effect','scene',name),find:name=>scene.find(o=>o.name===name||o.id===name),get player(){return scene[0]}};
  const Events={emit:name=>send('signal',name)};
  class Component {
    get transform(){return this.gameObject.transform}
    getComponent(name){return this.gameObject.getComponent(name)}
    get gameObject(){return Scene.find(this.id)}
  }
  function wrap(data){
    if(cache.has(data.id))return Object.assign(cache.get(data.id),data);
    const obj={...data,getComponent(name){
      const key=name[0].toLowerCase()+name.slice(1);
      if(!Object.hasOwn(this.components??{},key))return null;
      return new Proxy({},{
        get:(_,field)=>obj.components[key]?.[field],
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
    current=item.name;
    try{item.instance[method](...args)}
    catch(e){console.error(method+': '+e.message,e.stack);item.failed=true}
  }
  function register(Type){
    if(!(Type.prototype instanceof Component))throw Error('Use uma classe que estenda Component.');
    classes.push(Type);
    const props=Type.properties??{};
    if(!props||typeof props!=='object'||Array.isArray(props)||Object.keys(props).length>32)throw Error('Use até 32 propriedades simples.');
    for(const [key,v] of Object.entries(props)){
      if(!/^[a-zA-Z_]\w{0,39}$/.test(key)||key in Type.prototype||key==='id'||!['number','boolean','string'].includes(typeof v)||String(v).length>200)throw Error('Propriedade inválida: '+key);
    }
    return JSON.stringify(props);
  }
  function tick(frame){
    scene=frame.objects.map(wrap);
    previous=keys;keys=frame.keys;
    Time.deltaTime=frame.dt;Time.time+=frame.dt;
    if(frame.scripts){
      frame.scripts.forEach(({name,bindings},index)=>{
        const Type=classes[index];
        for(const {target,values} of bindings){
          if(!Scene.find(target))continue;
          current=name;
          const instance=Object.assign(new Type(),Type.properties,{id:target});
          for(const [key,v] of Object.entries(values)){
            if(Object.hasOwn(Type.properties??{},key)&&typeof v===typeof Type.properties[key])instance[key]=v;
          }
          instances.push({instance,name});
        }
      });
      for(const i of instances)call(i,'awake');
    }
    const active=[];
    for(const i of instances){
      const obj=i.instance.gameObject;
      if(!obj?.enabled){
        if(i.active)call(i,'onDisable');
        i.active=false;continue;
      }
      if(!i.active)call(i,'onEnable');
      i.active=true;
      if(!i.started){call(i,'start');i.started=true}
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
    return JSON.stringify(out.splice(0));
  }
  return {register,tick,Component,Time,Scene,Input,Events,UI,Audio,console};
}
self.onmessage=async({data})=>{
  let file='Scripts';
  try{
    if(!vm){
      vm=(await engine).newContext();
      vm.runtime.setMemoryLimit(16*1024*1024);
      vm.runtime.setMaxStackSize(256*1024);
      evaluate('const {register,tick,Component,Time,Scene,Input,Events,UI,Audio,console}=('+environment.toString()+')(); "null"',file);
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
