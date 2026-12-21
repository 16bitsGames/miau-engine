import {Worker} from 'node:worker_threads';
import {z} from 'zod';

const scalar=z.union([z.string().max(200),z.number(),z.boolean()]);
const method=z.string().regex(/^[a-zA-Z_]\w{0,39}$/);
const packet=z.object({key:z.string().max(50),method,args:z.array(scalar).max(8)});
let workers=0;
export function roomScripts(room,world,change){
  let first=world.scripts?.filter(s=>s.bindings.length);
  if(!first?.length)return;
  const bindings=new Map();
  first.forEach((s,index)=>s.bindings.forEach(({target})=>bindings.set(index+':'+target,target)));
  const state=new Map(),events=[];
  let runner,busy=false,failed=false,watchdog,last=0,queue=[];
  function stop(){
    clearTimeout(watchdog);
    if(runner){runner.terminate();runner=null;workers--}
  }
  function fail(reason){
    failed=true;stop();
    console.warn('Scripts da sala interrompidos',String(reason).slice(0,300));
  }
  function result({commands,error}){
    clearTimeout(watchdog);busy=false;
    if(!runner)return;
    if(error||!Array.isArray(commands)||commands.length>384)return fail(error??'Resposta inválida');
    const messages=[];
    for(const cmd of commands){
      if(!Array.isArray(cmd))continue;
      const [type,key,field,value,from,...args]=cmd;
      if(type==='runEvent'&&Number.isSafeInteger(key))room.flow.run(key);
      if(type==='set'&&room.objects.has(key)&&typeof field==='string'&&scalar.safeParse(value).success){
        change(room,{target:key,property:room.objects.get(key).vectorId?'2d.'+field:field,value});
      }
      if(type==='log'&&key==='error')console.warn('Script da sala',String(field).slice(0,60),String(value).slice(0,300));
      if(!bindings.has(key)||!method.safeParse(field).success)continue;
      if(type==='sync'&&scalar.safeParse(value).success){
        const id=key+':'+field;
        if(!state.has(id)&&state.size>=256)return fail('Limite de 256 campos por cena excedido.');
        state.set(id,[key,field,value]);room.dirty=true;
      }
      if(type==='rpc'&&typeof value==='string'&&typeof from==='string'&&packet.safeParse({key,method:field,args}).success){
        messages.push({to:value,call:[key,field,from,...args]});
      }
    }
    if(messages.length){
      for(const [socket,peer] of room.peers){
        const calls=messages.filter(({to,call})=>to==='all'||to===peer.id||(to==='others'&&peer.id!==call[2])).map(m=>m.call);
        if(calls.length&&socket.readyState===1&&socket.bufferedAmount<65536)
          socket.send(JSON.stringify({type:'scriptCalls',calls,epoch:peer.epoch,sync:[...state.values()]}));
      }
    }
  }
  return {
    stop,
    snapshot:()=>[...state.values()],
    receive(peer,data,now){
      if(failed||!peer.state||!peer.canAct()||queue.length>=64)return;
      const parsed=packet.safeParse(data);
      if(!parsed.success)return;
      const {key,method,args}=parsed.data;
      const id=bindings.get(key);
      if(!id||room.disabled.has(id)||room.consumed.has(id))return;
      if(!peer.rpcWindow||now-peer.rpcWindow.start>=1000)peer.rpcWindow={start:now,count:0};
      if(++peer.rpcWindow.count>16)return;
      queue.push([key,method,peer.id,...args]);
    },
    event(name){if(events.length<128)events.push(['*','OnEventComplete',name])},
    tick(now){
      if(busy||failed||now-last<.05)return;
      const players=[...room.peers.values()].filter(p=>p.state&&p.canAct()).map(p=>({...room.statusFor?.('player',p),id:p.id,position:p.state.position,health:p.health}));
      if(!players.length)return;
      if(!runner){
        if(workers>=16)return;
        runner=new Worker(new URL('./room-script-worker.js',import.meta.url),{resourceLimits:{maxOldGenerationSizeMb:48}});
        workers++;
        runner.on('error',fail);runner.on('message',result);
      }
      const objects=[{...room.statusFor?.('player',room.peers.values().next().value),id:'player',name:'Jogador',enabled:true}];
      for(const obj of room.objects.values()){
        const o=obj.vectorId?room.vector.elements.find(e=>e.id===obj.id):obj;
        if(!o)continue;
        const {id,x,y,z,rotation,rotationX,rotationZ,scale,scaleY,scaleZ,color,fill,w,h}=o;
        objects.push({...room.statusFor?.(id),id,x,y,z,rotation,rotationX,rotationZ,scale,scaleY,scaleZ,color,fill,w,h,
          name:o.name??room.assets.get(obj.assetId)?.name,enabled:!room.disabled.has(id)&&!room.consumed.has(id)});
      }
      busy=true;
      watchdog=setTimeout(()=>fail('Tempo excedido'),first?5000:1200);
      runner.postMessage({mode:'server',dt:last?Math.min(now-last,.1):0,players,objects,keys:[],events:events.splice(0),scripts:first,calls:queue});
      queue=[];last=now;first=undefined;
    }
  };
}
