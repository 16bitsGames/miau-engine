import * as T from 'three';
import {applyPose,rootPose,samplePose} from './model-animation.js';
import {modelCollisionBoxes} from './model-collision.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';

const $=id=>document.getElementById(id);
const limit=40;
const fields=[
  ['Posição',[['x','X'],['y','Y'],['z','Z']],-12,12,.01],
  ['Rotação (°)',[['rx','X'],['ry','Y'],['rz','Z']],-360,360,1],
  ['Tamanho',[['w','Largura'],['h','Altura'],['d','Profundidade']],.03,12,.01]
];
const round=value=>Math.round(value*1000)/1000;
function readPose(mesh){
  const [x,y,z]=mesh.position.toArray().map(round);
  const [w,h,d]=mesh.scale.toArray().map(round);
  const [rx,ry,rz]=[mesh.rotation.x,mesh.rotation.y,mesh.rotation.z].map(v=>round(T.MathUtils.clamp(T.MathUtils.radToDeg(v),-360,360)));
  return {x,y,z,w,h,d,rx,ry,rz};
}
const shapeNames={box:'Caixa',sphere:'Esfera',cylinder:'Cilindro',cone:'Cone',gem:'Cristal',
  capsule:'Cápsula',taper:'Tronco de cone',wing_right:'Asa direita',wing_left:'Asa esquerda'};

export function setupGeneratedEditor({setup,makeItem,disposeItem}){
  const panel=$('generated-editor'),preview=$('preview'),list=$('generated-parts'),name=$('generated-name');
  const inputs=new Map();
  let model,modelView,stage,orbit,transform,outline,selected=-1,dragBefore,dragPose,pointerStart;
  let undo=[],redo=[];
  let animating=false,clipIndex=-1,time=0,playStart;
  const timeline=$('generated-timeline'),clips=$('generated-clips'),scrubber=$('generated-scrubber');
  const timeField=$('generated-time'),timelineStatus=$('generated-timeline-status');
  const activeClip=()=>model?.animations[clipIndex];
  const selectedMesh=()=>selected<0 ? modelView : modelView?.children[selected];
  const collisionBoxes=[],collisionHelpers=[];
  for(const [legend,dimensions,min,max,step] of fields){
    const group=document.createElement('fieldset');
    const title=document.createElement('legend');
    title.textContent=legend;
    group.append(title);
    for(const [key,label] of dimensions){
      const wrapper=document.createElement('label'),input=document.createElement('input');
      input.type='number';
      input.min=min;
      input.max=max;
      input.step=step;
      input.onchange=()=>{
        const value=input.valueAsNumber;
        if(animating){
          if(!activeClip() || !Number.isFinite(value)){updateFields();return;}
          const mesh=selectedMesh();
          const before=snapshot();
          applyPose(mesh,{...readPose(mesh),[key]:T.MathUtils.clamp(value,min,max)});
          if(saveKey())record(before);
          showPose();
          renderKeys();
        }else if(selected>=0){
          edit(()=>{if(Number.isFinite(value))model.parts[selected][key]=T.MathUtils.clamp(value,min,max);},false);
        }
      };
      inputs.set(key,input);
      wrapper.append(label,input);
      group.append(wrapper);
    }
    $('generated-fields').append(group);
  }
  for(const [id,label] of Object.entries(shapeNames)){
    $('generated-shape').add(new Option(label,id));
    $('generated-add-shape').add(new Option(label,id));
  }

  function initStage(){
    stage=setup(preview);
    const canvas=stage.renderer.domElement;
    orbit=new OrbitControls(stage.camera,canvas);
    orbit.enableDamping=true;
    orbit.minDistance=.15;
    orbit.maxDistance=110;
    transform=new TransformControls(stage.camera,canvas);
    transform.setSize(.72);
    stage.scene.add(transform.getHelper());
    outline=new T.BoxHelper(new T.Object3D(),'#a7ffe9');
    stage.scene.add(outline);
    const grid=new T.GridHelper(24,24,'#879dc6','#4b5980');
    grid.position.y=-.002;
    stage.scene.add(grid);
    transform.addEventListener('dragging-changed',({value})=>{
      orbit.enabled=!value;
      if(value){
        dragBefore=snapshot();
        if(animating)dragPose=readPose(transform.object);
      }
      else if(dragBefore){
        if(animating){
          if(JSON.stringify(dragPose)!==JSON.stringify(readPose(transform.object)))saveKey();
          showPose();
          renderKeys();
        }
        record(dragBefore);
        dragBefore=null;
        updateFields();
      }
    });
    transform.addEventListener('objectChange',()=>{
      const mesh=transform.object;
      if(!model || !mesh)return;
      mesh.position.clampScalar(-12,12);
      mesh.scale.clampScalar(.03,12);
      if(!animating && selected>=0)Object.assign(model.parts[selected],readPose(mesh));
      updateCollisionPreview();
      updateFields();
    });
    const ray=new T.Raycaster(),mouse=new T.Vector2();
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0 || transform.dragging || transform.axis)return;
      pointerStart={x:event.clientX,y:event.clientY,id:event.pointerId};
    });
    canvas.addEventListener('pointerup',event=>{
      const start=pointerStart;
      pointerStart=null;
      if(!start || start.id!==event.pointerId || Math.hypot(start.x-event.clientX,start.y-event.clientY)>4 || !modelView)return;
      const rect=canvas.getBoundingClientRect();
      mouse.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
      ray.setFromCamera(mouse,stage.camera);
      const hit=ray.intersectObjects(modelView.children,false)[0];
      if(hit)select(modelView.children.indexOf(hit.object));
    });
    canvas.addEventListener('pointercancel',()=>{pointerStart=null;});
  }

  function snapshot(){return {model:structuredClone(model),selected,clipIndex,time};}
  function record(before){
    if(JSON.stringify(before.model)===JSON.stringify(model))return;
    undo.push(before);
    if(undo.length>70)undo.shift();
    redo=[];
    refreshButtons();
  }
  function refreshButtons(){
    const available=Boolean(model) && selected>=0;
    $('generated-delete').disabled=!available || model.parts.length<2;
    $('generated-duplicate').disabled=!available || model.parts.length>=limit;
    $('generated-add').disabled=!model || model.parts.length>=limit;
    $('generated-undo').disabled=!undo.length;
    $('generated-redo').disabled=!redo.length;
  }
  function updateFields(){
    const part=animating && selectedMesh() ? readPose(selectedMesh()) : model?.parts[selected];
    for(const input of inputs.values())input.disabled=animating && (!activeClip() || playStart!==undefined);
    if(!part)return;
    for(const [key,input] of inputs)input.value=part[key];
    if(!animating){
      $('generated-shape').value=part.shape;
      $('generated-color').value=part.color;
    }
  }
  function select(index){
    selected=index;
    const mesh=animating ? selectedMesh() : modelView?.children[index];
    if(mesh && (!animating || (activeClip() && playStart===undefined)))transform.attach(mesh);
    else transform.detach();
    outline.visible=Boolean(transform.object);
    list.value=String(index);
    if(animating)renderKeys();
    updateFields();
    refreshButtons();
  }
  function updateCollisionPreview(){
    const mode=model?.collision;
    if(!modelView || !mode || mode==='none'){
      for(const helper of collisionHelpers)helper.visible=false;
      return;
    }
    modelView.updateMatrixWorld(true);
    modelCollisionBoxes(modelView,mode,collisionBoxes);
    for(const [index,box] of collisionBoxes.entries()){
      if(!collisionHelpers[index]){
        collisionHelpers[index]=new T.Box3Helper(box,'#60e7a0');
        stage.scene.add(collisionHelpers[index]);
      }
      collisionHelpers[index].box=box;
      collisionHelpers[index].visible=true;
    }
    for(let i=collisionBoxes.length;i<collisionHelpers.length;i++)collisionHelpers[i].visible=false;
  }
  function render(rebuildList=true){
    transform.detach();
    if(modelView)disposeItem(modelView);
    modelView=makeItem(model.parts);
    stage.scene.add(modelView);
    if(rebuildList){
      const options=model.parts.map((part,index)=>new Option((index+1)+'. '+shapeNames[part.shape],String(index)));
      if(animating)options.unshift(new Option('Objeto inteiro','-1'));
      list.replaceChildren(...options);
    }
    name.value=model.name;
    $('generated-collision').value=model.collision;
    if(animating)refreshTimeline();
    else updateCollisionPreview();
    select(selected);
  }
  function edit(action,rebuildList=true){
    if(!model)return;
    const before=snapshot();
    if(playStart!==undefined)seek(time);
    action();
    record(before);
    render(rebuildList);
  }
  function frame(){
    if(!modelView)return;
    stage.resize();
    const sphere=new T.Box3().setFromObject(modelView,true).getBoundingSphere(new T.Sphere());
    const angle=T.MathUtils.degToRad(stage.camera.fov/2);
    const aperture=Math.min(angle,Math.atan(Math.tan(angle)*stage.camera.aspect));
    orbit.target.copy(sphere.center);
    stage.camera.position.copy(sphere.center).add(new T.Vector3(1,.6,.8).normalize()
      .multiplyScalar(Math.max(.35,1.2*sphere.radius/Math.sin(aperture))));
    orbit.update();
  }
  function open(item){
    panel.hidden=false;
    if(!stage)initStage();
    model={name:item.name,parts:structuredClone(item.parts),collision:item.collision ?? 'none',animations:structuredClone(item.animations ?? [])};
    timelineStatus.textContent='';
    selected=0;
    clipIndex=model.animations.length ? 0 : -1;
    time=0;
    setMode(false);
    undo=[];redo=[];
    render();
    frame();
  }
  function clear(){
    panel.hidden=true;
    playStart=undefined;
    model=undefined;
    if(!stage)return;
    transform.detach();
    outline.visible=false;
    if(modelView)disposeItem(modelView);
    modelView=undefined;
    updateCollisionPreview();
  }
  function restore(source,destination){
    const state=source.pop();
    if(!state)return;
    destination.push(snapshot());
    ({model,selected,clipIndex,time}=state);
    playStart=undefined;
    clipIndex=Math.min(clipIndex,model.animations.length-1);
    if(clipIndex<0 && model.animations.length)clipIndex=0;
    if(!animating && selected<0)selected=0;
    render();
  }

  function setMode(value){
    animating=value;
    playStart=undefined;
    timeline.hidden=!value;
    $('generated-geometry').hidden=value;
    $('generated-delete').hidden=value;
    $('generated-duplicate').hidden=value;
    $('generated-model-mode').setAttribute('aria-pressed',String(!value));
    $('generated-animation-mode').setAttribute('aria-pressed',String(value));
    if(!value && selected<0)selected=0;
  }

  function showPose(){
    const bases=[rootPose,...model.parts];
    const meshes=[modelView,...modelView.children];
    const tracks=new Map(activeClip()?.tracks.map(track=>[track.part,track.keys]));
    meshes.forEach((mesh,index)=>{
      const base=bases[index],keys=tracks.get(index-1);
      applyPose(mesh,keys ? samplePose(keys,base,time) : base);
    });
    updateCollisionPreview();
    updateFields();
  }

  function renderKeys(){
    const clip=activeClip();
    if(!clip)return;
    const keys=clip.tracks.find(track=>track.part===selected)?.keys ?? [];
    const playing=playStart!==undefined;
    $('generated-delete-key').disabled=playing || !keys.some(key=>key.time===time);
    $('generated-set-key').disabled=playing;
    $('generated-track').replaceChildren(...keys.map(key=>{
      const tick=document.createElement('i');
      tick.style.left=(key.time/clip.duration*100)+'%';
      return tick;
    }));
    $('generated-keys').replaceChildren(...keys.map(({time:keyTime})=>{
      const key=document.createElement('button');
      key.type='button';
      key.textContent='◆ '+(keyTime/1000).toLocaleString('pt-BR')+' s';
      key.setAttribute('aria-pressed',String(keyTime===time));
      key.onclick=()=>seek(keyTime);
      return key;
    }));
  }

  function saveKey(){
    const clip=activeClip();
    if(!clip)return false;
    let track=clip.tracks.find(track=>track.part===selected);
    const key={...readPose(selectedMesh()),time};
    const index=track?.keys.findIndex(entry=>entry.time===time) ?? -1;
    if(index>=0){track.keys[index]=key;return true;}
    const count=model.animations.reduce((total,entry)=>total+entry.tracks.reduce((sum,item)=>sum+item.keys.length,0),0);
    if(count>=400 || track?.keys.length>=100){
      timelineStatus.textContent='Limite de 100 quadros por faixa e 400 por item. Remova um quadro para continuar.';
      return false;
    }
    if(!track){track={part:selected,keys:[]};clip.tracks.push(track);}
    track.keys.push(key);
    track.keys.sort((a,b)=>a.time-b.time);
    timelineStatus.textContent='Quadro gravado.';
    return true;
  }

  function syncTime(){
    scrubber.value=time;
    timeField.value=round(time/1000);
  }

  function refreshTimeline(){
    const clip=activeClip();
    clips.replaceChildren(...model.animations.map((item,index)=>new Option(item.name,String(index))));
    if(!clip)clips.add(new Option('Nenhuma animação',''));
    clips.value=clip ? String(clipIndex) : '';
    $('generated-new-clip').disabled=model.animations.length>=8;
    $('generated-clip-controls').hidden=!clip;
    $('generated-play-clip').textContent='Reproduzir';
    if(clip){
      time=Math.min(time,clip.duration);
      $('generated-clip-name').value=clip.name;
      $('generated-duration').value=clip.duration/1000;
      $('generated-loop').checked=clip.loop;
      $('generated-autoplay').checked=Boolean(clip.autoplay);
      scrubber.max=clip.duration;
      timeField.max=clip.duration/1000;
      syncTime();
    }
    showPose();
    renderKeys();
  }

  function seek(next){
    if(!Number.isFinite(next))return syncTime();
    playStart=undefined;
    time=T.MathUtils.clamp(Math.round(next),0,activeClip().duration);
    $('generated-play-clip').textContent='Reproduzir';
    syncTime();
    showPose();
    select(selected);
  }

  $('generated-model-mode').onclick=()=>{setMode(false);render();};
  $('generated-animation-mode').onclick=()=>{setMode(true);render();};
  $('generated-new-clip').onclick=()=>edit(()=>{
    playStart=undefined;
    clipIndex=model.animations.push({id:crypto.randomUUID(),name:'Animação '+(model.animations.length+1),duration:2000,loop:true,tracks:[]})-1;
    selected=-1;
    time=0;
    timelineStatus.textContent='Escolha o tempo e mova, gire ou escale o alvo para gravar um quadro.';
  });
  clips.onchange=()=>{
    playStart=undefined;
    clipIndex=Number(clips.value);
    time=0;
    timelineStatus.textContent='';
    refreshTimeline();
    select(selected);
  };
  $('generated-delete-clip').onclick=()=>edit(()=>{
    playStart=undefined;
    model.animations.splice(clipIndex,1);
    clipIndex=Math.min(clipIndex,model.animations.length-1);
    time=0;
    timelineStatus.textContent='';
  });
  $('generated-clip-name').onchange=event=>edit(()=>{activeClip().name=event.target.value.trim() || activeClip().name;},false);
  $('generated-duration').onchange=event=>edit(()=>{
    const clip=activeClip();
    const duration=event.target.valueAsNumber;
    if(!Number.isFinite(duration))return;
    const last=Math.max(100,...clip.tracks.map(track=>track.keys.at(-1).time));
    clip.duration=T.MathUtils.clamp(Math.round(duration*20)*50,last,60000);
    playStart=undefined;
  },false);
  $('generated-loop').onchange=event=>edit(()=>{activeClip().loop=event.target.checked;playStart=undefined;},false);
  $('generated-autoplay').onchange=event=>edit(()=>{
    const clip=activeClip();
    for(const entry of model.animations)entry.autoplay=entry===clip && event.target.checked;
  },false);
  scrubber.oninput=()=>seek(scrubber.valueAsNumber);
  timeField.onchange=()=>seek(Math.round(timeField.valueAsNumber*20)*50);
  $('generated-set-key').onclick=()=>{
    const before=snapshot();
    if(saveKey())record(before);
    renderKeys();
  };
  $('generated-delete-key').onclick=()=>edit(()=>{
    const clip=activeClip(),track=clip.tracks.find(entry=>entry.part===selected);
    track.keys=track.keys.filter(key=>key.time!==time);
    if(!track.keys.length)clip.tracks=clip.tracks.filter(entry=>entry!==track);
    timelineStatus.textContent='Quadro removido.';
  },false);
  $('generated-play-clip').onclick=()=>{
    if(playStart!==undefined){seek(time);return;}
    const clip=activeClip();
    if(time>=clip.duration)time=0;
    playStart=performance.now()-time;
    $('generated-play-clip').textContent='Pausar';
    select(selected);
    updateFields();
  };

  $('generated-collision').onchange=event=>edit(()=>{model.collision=event.target.value;},false);
  name.onchange=()=>edit(()=>{model.name=name.value.trim() || model.name;},false);
  list.onchange=()=>select(Number(list.value));
  $('generated-shape').onchange=event=>edit(()=>{model.parts[selected].shape=event.target.value;});
  $('generated-color').onchange=event=>edit(()=>{model.parts[selected].color=event.target.value;},false);
  $('generated-add').onclick=()=>edit(()=>{
    const near=model.parts[selected];
    model.parts.push({shape:$('generated-add-shape').value,color:'#aea1ed',x:near?.x??0,y:.5,z:near?.z??0,w:1,h:1,d:1,rx:0,ry:0,rz:0});
    selected=model.parts.length-1;
  });
  $('generated-delete').onclick=()=>edit(()=>{
    for(const clip of model.animations){
      clip.tracks=clip.tracks.filter(track=>track.part!==selected);
      for(const track of clip.tracks)if(track.part>selected)track.part--;
    }
    model.parts.splice(selected,1);
    selected=Math.min(selected,model.parts.length-1);
  });
  $('generated-duplicate').onclick=()=>edit(()=>{
    const part={...model.parts[selected]};
    part.x=part.x>11.75?part.x-.25:part.x+.25;
    selected=model.parts.push(part)-1;
  });
  $('generated-undo').onclick=()=>restore(undo,redo);
  $('generated-redo').onclick=()=>restore(redo,undo);
  $('generated-frame').onclick=frame;
  for(const button of document.querySelectorAll('[data-generated-mode]')){
    button.onclick=()=>{
      if(!transform)return;
      transform.setMode(button.dataset.generatedMode);
      for(const tool of document.querySelectorAll('[data-generated-mode]'))tool.setAttribute('aria-pressed',String(tool===button));
    };
  }
  return {
    open,clear,data:()=>model && {...model,name:name.value.trim()},
    update(){
      if(!model || panel.hidden)return;
      if(playStart!==undefined){
        const clip=activeClip(),elapsed=performance.now()-playStart;
        if(!clip.loop && elapsed>=clip.duration)seek(clip.duration);
        else{
          time=clip.loop ? elapsed%clip.duration : elapsed;
          syncTime();
          showPose();
        }
      }
      if(outline.visible && transform.object)outline.setFromObject(transform.object);
      orbit.update();
      stage.renderer.render(stage.scene,stage.camera);
    }
  };
}
