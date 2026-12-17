// One adaptive score per scene. Decoded buffers are reused across transitions.
export const musicFiles=['dawn','grove','siege'];
export const effectFiles=['pickup','chime','alert','swing','strike','hurt','vanish','rifle'];

export function createScore(){
  const buffers=new Map(),voices=new Set();
  let context,ambient,current,wanted,round=0,lastBattle=-Infinity,nextCheck=0;
  function load(id){
    if(!buffers.has(id)){
      const url=new URL('./audio/'+id+'.mp3',import.meta.url);
      buffers.set(id,fetch(url).then(r=>{
        if(!r.ok)throw Error(id);
        return r.arrayBuffer();
      }).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{
        buffers.delete(id);
        console.warn('Audio',id,error);
      }));
    }
    return buffers.get(id);
  }
  function retire(voice){
    const now=context.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(voice.gain.gain.value,now);
    voice.gain.gain.linearRampToValueAtTime(0,now+.7);
    voice.source.stop(now+.72);
  }
  async function play(id,loop,volume){
    if(!context)return;
    const ticket=round;
    const buffer=await load(id);
    if(!buffer || ticket!==round || (loop && wanted!==id))return;
    if(!loop && (voices.size>=16 || context.state!=='running'))return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;
    source.loop=loop;
    const voice={source,gain,id};
    voices.add(voice);
    source.connect(gain).connect(context.destination);
    source.onended=()=>{voices.delete(voice);source.disconnect();gain.disconnect();};
    if(loop){
      if(current)retire(current);
      current=voice;
      gain.gain.setValueAtTime(0,context.currentTime);
      gain.gain.linearRampToValueAtTime(volume,context.currentTime+.7);
    }else{
      gain.gain.value=volume;
      source.playbackRate.value=.96+Math.random()*.08;
    }
    source.start();
  }
  function select(id){
    if(id===wanted)return;
    wanted=id;
    if(context)play(id,true,.42);
  }
  function unlock(ctx){
    if(context===ctx)return;
    context=ctx;
    if(wanted)play(wanted,true,.42);
  }
  function update(inCombat){
    if(ambient!=='grove'||!context||context.currentTime<nextCheck)return;
    const now=context.currentTime;
    nextCheck=now+.25;
    if(inCombat())lastBattle=now;
    select(now-lastBattle<4?'siege':ambient);
  }
  function stop(keepMusic=false){
    round++;
    if(!keepMusic)current=null;
    for(const voice of voices){
      if(voice===current)continue;
      voice.source.stop();
      voices.delete(voice);
    }
    wanted=current?.id;
    ambient=null;
    nextCheck=0;
    lastBattle=-Infinity;
  }
  return {unlock,stop,update,
    start(hasEnemies){ambient=hasEnemies?'grove':'dawn';select(ambient);},
    effect(id,volume=.44){if(effectFiles.includes(id))play(id,false,volume);}
  };
}
