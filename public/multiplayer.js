import * as T from 'three';
import { makeAvatar,poseAvatar,disposeAvatar,actionPose,setAvatarWeapon } from './avatar.js';

export function connectRoom({scene,usesPlayer=()=>true,world,room,localState,setStatus,setWorld,setActors,setVehicles,setPathTime,setDrops,setDialogue,setSelf,setScene,onEffect,onNetwork}) {
  const peers = new Map();
  const endpoint = new URL('/api/rooms',location.href);
  endpoint.protocol = location.protocol==='https:' ? 'wss:' : 'ws:';
  endpoint.search = new URLSearchParams({world,room});
  let socket, ownId, timer, closed=false, retries=0, nextSend=0, previous='';

  let worldRevision = -1,epoch=0;
  const actionTimes = new Map();

  function removePeer(id) {
    const peer = peers.get(id);
    disposeAvatar(peer.model);
    peer.view.removeFromParent();
    peers.delete(id);
  }
  function receive(message) {
    if (message.type==='welcome') {
      ownId = message.id;
      epoch=message.epoch ?? 0;
      setScene(message.scene);
      setSelf(null);
      nextSend = 0;
      previous = '';
      retries = 0;
      worldRevision = -1;
      actionTimes.clear();
      return;
    }
    if(message.type==='sceneChange'){
      epoch=message.epoch;
      worldRevision=-1;
      previous='';
      nextSend=0;
      actionTimes.clear();
      for(const id of peers.keys())removePeer(id);
      setPathTime(null);
      setDrops([]);
      setDialogue(null);
      setScene(message.scene,message.position,true);
      return;
    }
    if(message.type==='dialogue'){setDialogue(message.presentation);return;}
    if (message.type==='eventEffect') { onEffect(message.action); return; }
    if(message.type==='scriptCalls'){
      if(message.epoch===epoch)onNetwork?.(ownId,undefined,message.sync,message.calls);
      return;
    }
    if (message.type!=='snapshot') return;
    if(message.sync)onNetwork?.(ownId,message.players.map(({id,position})=>({id,position})),message.sync);
    if (message.world.revision!==worldRevision) {
      worldRevision = message.world.revision;
      setWorld(message.world);
    }
    setActors(message.actors ?? []);
    setVehicles(message.vehicles ?? []);
    setPathTime(message.pathTime);
    setDrops(message.drops ?? []);
    setSelf(message.self);
    const count=message.count===1 ? '1 jogador' : message.count+' jogadores';
    setStatus(count+(message.sceneScoped ? ' nesta cena' : ' na sala'));
    const present = new Set();
    for (const state of message.players) {
      if (state.id===ownId) continue;
      present.add(state.id);
      let peer = peers.get(state.id);
      if (!peer) {
        const view = new T.Group();
        view.position.fromArray(state.position);
        view.rotation.y = state.yaw;
        scene.add(view);
        const model = makeAvatar(state.appearance);
        view.add(model);
        peer = {view,model,look:JSON.stringify(state.appearance),target:view.position.clone()};
        peers.set(state.id,peer);
      } else {
        const look = JSON.stringify(state.appearance);
        if (look!==peer.look) {
          disposeAvatar(peer.model);
          peer.model = makeAvatar(state.appearance);
          peer.view.add(peer.model);
          peer.look = look;
        }
      }
      peer.target.fromArray(state.position);
      if (peer.view.position.distanceToSquared(peer.target)>25) peer.view.position.copy(peer.target);
      peer.yaw = state.yaw;
      if (state.shot!==peer.shot) {
        if (state.shot) peer.shotTime = performance.now();
        peer.shot = state.shot;
      }
      if (state.punch!==peer.punch) {
        if (state.punch) peer.punchTime = performance.now();
        peer.punch = state.punch;
      }
      peer.pose = state.pose;
      setAvatarWeapon(peer.model,state.weapon);
    }
    for (const id of peers.keys()) if (!present.has(id)) removePeer(id);
  }

  function open() {
    setStatus(retries ? 'Reconectando sala…' : 'Conectando sala…');
    socket = new WebSocket(endpoint);
    socket.onmessage = event=>receive(JSON.parse(event.data));
    socket.onclose = event=>{
      ownId = undefined;
      setActors([]);
      setVehicles([]);
      setPathTime(null);
      setDrops([]);
      setDialogue(null);
      setSelf(null);
      for (const id of peers.keys()) removePeer(id);
      if (closed) return;
      if (event.code===4004) setStatus('Jogo indisponível');
      else if (event.code===1008) setStatus('Sala cheia');
      else if (retries>=3) setStatus('Sala desconectada');
      else {
        setStatus('Reconectando sala…');
        timer = setTimeout(open,700*2**retries++);
      }
    };
  }
  open();

  return {
    get playerId(){return ownId},
    respawn(keepCheckpoint) {
      if (!ownId || socket.readyState!==WebSocket.OPEN) return false;
      socket.send(JSON.stringify({type:'respawn',keepCheckpoint,epoch}));
      previous = '';
      return true;
    },
    rpc(key,method,args){
      if(ownId&&socket.readyState===WebSocket.OPEN&&socket.bufferedAmount<8192)
        socket.send(JSON.stringify({type:'scriptRpc',key,method,args,epoch}));
    },
    sport(type,input){
      if(ownId&&socket.readyState===WebSocket.OPEN&&socket.bufferedAmount<4096)
        socket.send(JSON.stringify({...input,type,epoch}));
    },
    sendAction(action) {
      if (!ownId || socket.readyState!==WebSocket.OPEN) return false;
      const key = action.type+':'+(action.operation ?? action.reply ?? action.key ?? '')+':'+action.id;
      const now = performance.now();
      if (now-(actionTimes.get(key) ?? -Infinity)>=(action.type==='fireWeapon' ? 95 : 180) && socket.bufferedAmount<4096) {
        actionTimes.set(key,now);
        const state = JSON.stringify({...localState(),epoch});
        if (state!==previous) socket.send(state);
        socket.send(JSON.stringify({...action,epoch}));
      }
      return true;
    },
    update(now,dt) {
      if (ownId && socket.readyState===WebSocket.OPEN && now>=nextSend) {
        nextSend = now+65;
        const local=localState();
        const state=JSON.stringify({...local,epoch});
        if ((local.vehicleInput || state!==previous) && socket.bufferedAmount<4096) {
          previous = state;
          socket.send(state);
        }
      }
      const smoothing = 1-Math.exp(-dt*17);
      for (const peer of peers.values()) {
        const attack = !peer.pose.death && (actionPose('punch',(now-(peer.punchTime ?? -Infinity))/1000) ||
          actionPose('shoot',.29+(now-(peer.shotTime ?? -Infinity))/1000));
        peer.view.visible=usesPlayer();
        poseAvatar(peer.model,{...peer.pose,...(attack || {})});
        peer.view.position.lerp(peer.target,smoothing);
        const angle = peer.yaw-peer.view.rotation.y;
        peer.view.rotation.y += Math.atan2(Math.sin(angle),Math.cos(angle))*smoothing;
      }
    },
    close() {
      closed = true;
      clearTimeout(timer);
      socket.close();
      for (const id of peers.keys()) removePeer(id);
      setStatus('');
    }
  };
}