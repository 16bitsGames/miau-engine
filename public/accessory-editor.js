import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { makeAvatar,disposeAvatar,poseAvatar,locomotionPose } from './avatar.js';
import {createSpotlightGuide} from './spotlight-guide.js';
import {defaultPointLight,lightTypes} from './light-settings.js';
import {accessorySpotTarget,attachAccessoryEffects,updateAccessoryEffects} from './accessory-effects.js';
import { accessoryMounts,accessoryShapes,accessoryPartLimit,mountIndices,normalizeAccessory,accessoryEffectOptions,defaultAccessoryEffect } from './accessory-blueprint.js';
import { accessoryPart,accessoryRoot } from './accessory-mesh.js';

const storageKey = 'mundo-lab.accessory-library.v1';
const $ = id=>document.getElementById(id);
const axes = ['x','y','z'];
const vectors = {
  position:{label:'Posição',min:-2,max:2,step:.01},
  rotation:{label:'Rotação em graus',min:-360,max:360,step:1},
  scale:{label:'Tamanho',min:.025,max:2,step:.01}
};
const round = n=>Math.round(n*1000)/1000;
const clone = structuredClone;

function readLibrary() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(data) ? data.filter(item=>item?.id && normalizeAccessory(item.model)?.parts.length) : [];
  } catch { return []; }
}

export function setupAccessoryEditor({appearance,onEquip}) {
  const dialog = $('accessory-editor');
  const slot = $('accessory-slot'), side = $('accessory-side'), name = $('accessory-name');
  const list = $('accessory-parts'), saved = $('accessory-saved');
  const viewport = $('accessory-viewport'), color = $('accessory-color');
  const status = text=>{ $('accessory-status').textContent = text; };
  const fields = {};
  let model, selected = -1, editingId, reference, stage, avatar, roots = [], dragBefore, pointerStart, animationStart;
  let library = [], undo = [], redo = [],lastFrame;
  const beamOrigin=new T.Vector3(),beamTarget=new T.Vector3();
  const effectInputs={};
  const lightType=$('accessory-light-type'),lightPart=$('accessory-light-part'),lightStartsOff=$('accessory-light-starts-off');
  for(const [id,label] of Object.entries(lightTypes))lightType.add(new Option(label,id));
  lightType.onchange=()=>change(()=>{model.effects.light.type=lightType.value;});
  lightStartsOff.onchange=()=>change(()=>{model.effects.light.startsOff=lightStartsOff.checked;});
  lightPart.onchange=()=>change(()=>{model.effects.lightPart=Number(lightPart.value);});
  function effectField(container,label,options,onChange){
    const wrapper=document.createElement('label'),input=document.createElement('input');
    Object.assign(input,options);
    wrapper.append(label,input);
    container.append(wrapper);
    input.onchange=()=>onChange(input);
    return input;
  }
  for(const [type,settings] of Object.entries(accessoryEffectOptions)){
    const container=$('accessory-'+type+'-settings');
    effectInputs[type]={};
    $('accessory-'+type+'-enabled').onchange=event=>change(()=>{
      const effects=model.effects ??= {position:[0,0,0]};
      if(event.target.checked)effects[type]=defaultAccessoryEffect(type);
      else delete effects[type];
      if(!effects.light && !effects.particles)delete model.effects;
    });
    for(const [key,{label,min,max,step}] of Object.entries(settings)){
      const options=key==='color' ? {type:'color'} : {type:'number',min,max,step};
      effectInputs[type][key]=effectField(container,label,options,input=>change(()=>{
        if(!model.effects?.[type])return;
        if(key==='color')model.effects[type][key]=input.value;
        else if(Number.isFinite(input.valueAsNumber)){
          const value=T.MathUtils.clamp(input.valueAsNumber,min,max);
          model.effects[type][key]=step===1 ? Math.round(value) : round(value);
        }
      }));
    }
  }
  const effectPosition=axes.map((axis,index)=>effectField($('accessory-effect-position'),axis.toUpperCase(),
    {type:'number',min:-2,max:2,step:.01},input=>change(()=>{
      if(model.effects && Number.isFinite(input.valueAsNumber)){
        model.effects.position[index]=round(T.MathUtils.clamp(input.valueAsNumber,-2,2));
      }
    })));
  function syncEffectFields(){
    const effects=model.effects;
    for(const [type,fields] of Object.entries(effectInputs)){
      $('accessory-'+type+'-enabled').checked=Boolean(effects?.[type]);
      $('accessory-'+type+'-settings').hidden=!effects?.[type];
      for(const [key,input] of Object.entries(fields))input.value=effects?.[type]?.[key] ?? accessoryEffectOptions[type][key].value;
    }
    const light=effects?.light,spot=light?.type==='spot';
    lightType.value=light?.type ?? 'point';
    lightStartsOff.checked=Boolean(light?.startsOff);
    $('accessory-light-direction').hidden=!spot;
    $('accessory-light-reference').hidden=!spot || model.parts.length<2;
    effectInputs.light.angle.parentElement.hidden=!spot;
    lightPart.replaceChildren(...model.parts.map((part,index)=>new Option((index+1)+'. '+accessoryShapes[part.shape],String(index))));
    lightPart.value=String(light?.type==='spot' ? (effects.lightPart ?? 0) : 0);
    $('accessory-effect-origin').hidden=!effects;
    effectPosition.forEach((input,i)=>{input.value=effects?.position[i] ?? 0;});
  }

  for (const [id,{name}] of Object.entries(accessoryMounts)) slot.add(new Option(name,id));
  for (const [shape,title] of Object.entries(accessoryShapes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.onclick = ()=>{
      if (model.parts.length>=accessoryPartLimit) return status('Use até '+accessoryPartLimit+' formas por acessório.');
      change(()=>{
        selected = model.parts.push({shape,color:'#b5a0fa',position:[0,.075,0],rotation:[0,0,0],scale:[.19,.15,.19]})-1;
      });
    };
    $('accessory-shapes').append(button);
  }
  for (const [field,{label,min,max,step}] of Object.entries(vectors)) {
    const set = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = label;
    set.append(legend);
    fields[field] = axes.map((axis,index)=>{
      const wrapper = document.createElement('label');
      wrapper.textContent = axis.toUpperCase();
      const input = document.createElement('input');
      Object.assign(input,{type:'number',min:String(min),max:String(max),step:String(step)});
      input.setAttribute('aria-label',label+' '+axis.toUpperCase());
      input.onchange = ()=>{
        if (!Number.isFinite(input.valueAsNumber)) { syncFields(); return; }
        change(()=>{ model.parts[selected][field][index] = round(T.MathUtils.clamp(input.valueAsNumber,min,max)); });
      };
      wrapper.append(input);
      set.append(wrapper);
      return input;
    });
    $('accessory-vectors').append(set);
  }

  function snapshot() { return {model:clone(model),selected}; }
  function remember(before) {
    if (JSON.stringify(before.model)===JSON.stringify(model)) return;
    undo.push(before);
    if (undo.length>50) undo.shift();
    redo = [];
    syncButtons();
  }
  function change(apply) {
    const before = snapshot();
    apply();
    remember(before);
    rebuild();
  }
  function history(from,to) {
    const entry = from.pop();
    if (!entry) return;
    to.push(snapshot());
    ({model,selected} = entry);
    rebuild();
  }
  function syncButtons() {
    $('accessory-undo').disabled = !undo.length;
    $('accessory-redo').disabled = !redo.length;
    $('accessory-copy').disabled = selected<0 || model.parts.length>=accessoryPartLimit;
    $('accessory-delete').disabled = selected<0;
  }
  function syncFields() {
    const part = model.parts[selected];
    $('accessory-part-settings').hidden = !part;
    if (part) {
      color.value = part.color;
      for (const [field,inputs] of Object.entries(fields)) inputs.forEach((input,i)=>{ input.value = round(part[field][i]); });
    }
    syncButtons();
  }
  function select(index) {
    selected = model.parts[index] ? index : -1;
    list.selectedIndex = selected;
    stage.transform.detach();
    if (selected>=0 && animationStart===undefined) stage.transform.attach(roots[0].parts[selected]);
    syncFields();
  }
  function marker(parent) {
    const indicator = new T.AxesHelper(.23);
    indicator.material.depthTest = false;
    indicator.renderOrder = 20;
    parent.add(indicator);
    const dot = new T.Mesh(new T.SphereGeometry(.018,12,10),
      new T.MeshBasicMaterial({color:'#fff06b',depthTest:false}));
    dot.renderOrder = 21;
    parent.add(dot);
    return {indicator,dot};
  }
  function clearModel() {
    stage.transform.detach();
    for (const {parts,indicator,dot,effectDot,beam} of roots) {
      for (const part of parts) part.material.dispose();
      indicator.dispose();
      dot.geometry.dispose();
      dot.material.dispose();
      effectDot?.geometry.dispose();
      effectDot?.material.dispose();
      beam?.dispose();
    }
    roots = [];
    if (avatar) disposeAvatar(avatar);
  }
  function rebuild() {
    if (!stage) return;
    clearModel();
    const otherAccessories = {...reference.customAccessories};
    delete otherAccessories[model.slot];
    const slotField = {head:'headAccessory',back:'backAccessory',arms:'armAccessory',legs:'legAccessory'}[model.slot];
    avatar = makeAvatar({...reference,[slotField]:'none',customAccessories:otherAccessories});
    poseAvatar(avatar);
    stage.scene.add(avatar);
    for (const index of mountIndices(model.slot,model.side)) {
      const group = accessoryRoot(model.slot,index,model.side==='both');
      avatar.userData.accessoryAnchors[model.slot][index].add(group);
      const parts = model.parts.map(accessoryPart);
      group.add(...parts);
      const lightReference=parts[model.effects?.lightPart ?? 0];
      const anchor=attachAccessoryEffects(avatar,group,model.effects,lightReference);
      let effectDot;
      if(anchor){
        effectDot=new T.Mesh(new T.SphereGeometry(.025,12,10),new T.MeshBasicMaterial({color:'#ff82d4',depthTest:false}));
        effectDot.renderOrder=22;
        anchor.add(effectDot);
      }
      const beam=model.effects?.light?.type==='spot' ? createSpotlightGuide() : null;
      if(beam)stage.scene.add(beam.guide);
      roots.push({group,parts,effectDot,beam,anchor,lightReference,...marker(group)});
    }
    syncEffectFields();
    name.value = model.name;
    slot.value = model.slot;
    side.value = model.side;
    $('accessory-side-label').hidden = !accessoryMounts[model.slot].paired;
    $('accessory-anchor-caption').textContent = 'Ponto amarelo = encaixe (0, 0, 0) de '+accessoryMounts[model.slot].name.toLowerCase()+
      '. Eixos X, Y e Z em vermelho, verde e azul. Arraste o fundo para orbitar.';
    list.replaceChildren(...model.parts.map((item,index)=>new Option((index+1)+'. '+accessoryShapes[item.shape],String(index))));
    select(selected);
  }
  function frame() {
    const at = roots[0]?.group.getWorldPosition(new T.Vector3());
    if (!at) return;
    const back = model.slot==='back';
    stage.orbit.target.copy(at);
    stage.camera.position.copy(at).add(new T.Vector3(.85,.48,back?-1.3:1.3));
    stage.orbit.update();
  }
  function readGizmo() {
    const source = stage.transform.object;
    if (!source || selected<0) return;
    const part = model.parts[selected];
    const values = {position:source.position.toArray(),rotation:[source.rotation.x,source.rotation.y,source.rotation.z].map(T.MathUtils.radToDeg),scale:source.scale.toArray()};
    for (const [field,{min,max}] of Object.entries(vectors)) part[field] = values[field].map(n=>round(T.MathUtils.clamp(n,min,max)));
    source.position.fromArray(part.position);
    source.rotation.set(...part.rotation.map(T.MathUtils.degToRad));
    source.scale.fromArray(part.scale);
    for (const root of roots.slice(1)) {
      const copy = root.parts[selected];
      copy.position.copy(source.position);
      copy.rotation.copy(source.rotation);
      copy.scale.copy(source.scale);
    }
    syncFields();
  }
  function createStage() {
    const scene = new T.Scene();
    scene.background = new T.Color('#212b41');
    scene.add(new T.HemisphereLight('#f9f3ff','#bcc0e8',2.6));
    const sun = new T.DirectionalLight('#fff0cf',2.1);
    sun.position.set(3,6,5);
    scene.add(sun);
    const grid = new T.GridHelper(6,30,'#6e82b7','#42516e');
    grid.position.y = -.616;
    scene.add(grid);
    const camera = new T.PerspectiveCamera(45,1,.02,25);
    const renderer = new T.WebGLRenderer({antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    viewport.append(renderer.domElement);
    const orbit = new OrbitControls(camera,renderer.domElement);
    orbit.enableDamping = true;
    orbit.minDistance = .18;
    orbit.maxDistance = 6;
    const transform = new TransformControls(camera,renderer.domElement);
    transform.setSpace('local');
    transform.size = .65;
    scene.add(transform.getHelper());
    transform.addEventListener('dragging-changed',event=>{ orbit.enabled = !event.value; });
    transform.addEventListener('mouseDown',()=>{ dragBefore = snapshot(); });
    transform.addEventListener('objectChange',readGizmo);
    transform.addEventListener('mouseUp',()=>{
      if (dragBefore) remember(dragBefore);
      dragBefore = undefined;
    });
    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown',event=>{ pointerStart = [event.clientX,event.clientY,transform.dragging || Boolean(transform.axis)]; });
    canvas.addEventListener('pointerup',event=>{
      const press = pointerStart;
      pointerStart = undefined;
      if (event.button!==0 || !press || press[2] || animationStart!==undefined ||
          Math.hypot(event.clientX-press[0],event.clientY-press[1])>5) return;
      const rect = canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
      const hit = ray.intersectObjects(roots.flatMap(root=>root.parts),false)[0];
      if (hit) select(roots.find(root=>root.parts.includes(hit.object)).parts.indexOf(hit.object));
    });
    new ResizeObserver(()=>{
      if (!viewport.clientWidth || !viewport.clientHeight) return;
      camera.aspect = viewport.clientWidth/viewport.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);
    }).observe(viewport);
    return {scene,camera,renderer,orbit,transform};
  }
  function draw(now) {
    if (!dialog.open) return;
    if (animationStart!==undefined) poseAvatar(avatar,locomotionPose((now-animationStart)*.004));
    stage.orbit.update();
    const dt=lastFrame===undefined ? 0 : Math.min(.035,(now-lastFrame)/1000);
    lastFrame=now;
    updateAccessoryEffects(stage.scene,stage.camera,dt);
    const light=model.effects?.light;
    for(const {beam,anchor,lightReference} of roots){
      if(!beam)continue;
      beamOrigin.set(0,light.height ?? 0,0);
      anchor.localToWorld(beamOrigin);
      accessorySpotTarget(lightReference ?? anchor,beamOrigin,beamTarget);
      beam.update(beamOrigin,beamTarget,T.MathUtils.degToRad((light.angle ?? defaultPointLight.angle)/2),light.range);
    }
    stage.renderer.render(stage.scene,stage.camera);
    requestAnimationFrame(draw);
  }

  slot.onchange = ()=>{ change(()=>{ model.slot = slot.value; }); frame(); };
  side.onchange = ()=>{ change(()=>{ model.side = side.value; }); frame(); };
  name.onchange = ()=>{ model.name = name.value; };
  list.onchange = ()=>select(list.selectedIndex);
  color.onchange = ()=>change(()=>{ model.parts[selected].color = color.value; });
  $('accessory-copy').onclick = ()=>change(()=>{
    const copy = clone(model.parts[selected]);
    copy.position[0] = Math.min(2,round(copy.position[0]+.07));
    selected = model.parts.push(copy)-1;
  });
  $('accessory-delete').onclick = ()=>change(()=>{
    model.parts.splice(selected,1);
    if(model.effects?.lightPart===selected)delete model.effects.lightPart;
    else if(model.effects?.lightPart>selected)model.effects.lightPart--;
    selected=Math.min(selected,model.parts.length-1);
  });
  $('accessory-undo').onclick = ()=>history(undo,redo);
  $('accessory-redo').onclick = ()=>history(redo,undo);
  for (const button of dialog.querySelectorAll('[data-model-mode]')) {
    button.onclick = ()=>{
      stage.transform.setMode(button.dataset.modelMode);
      for (const control of dialog.querySelectorAll('[data-model-mode]')) control.setAttribute('aria-pressed',String(control===button));
    };
  }
  $('accessory-snap').onchange = event=>{
    const enabled = event.target.checked;
    stage.transform.setTranslationSnap(enabled ? .05 : null);
    stage.transform.setRotationSnap(enabled ? Math.PI/12 : null);
    stage.transform.setScaleSnap(enabled ? .05 : null);
  };
  $('accessory-frame').onclick = frame;
  const animate = $('accessory-animate');
  animate.onclick = ()=>{
    animationStart = animationStart===undefined ? performance.now() : undefined;
    animate.setAttribute('aria-pressed',String(animationStart!==undefined));
    if (animationStart===undefined) poseAvatar(avatar);
    select(selected);
  };
  function refreshLibrary(selectedId) {
    saved.replaceChildren(new Option(library.length?'Escolha um modelo':'Nenhum modelo salvo',''),
      ...library.map(item=>new Option(item.model.name,item.id)));
    saved.value = selectedId ?? '';
    $('accessory-load').disabled = !saved.value;
  }
  saved.onchange = ()=>{ $('accessory-load').disabled = !saved.value; };
  function load(data,id) {
    model = data;
    editingId = id;
    selected = model.parts.length ? 0 : -1;
    undo = []; redo = [];
    status('');
    rebuild(); frame();
  }
  $('accessory-new').onclick = ()=>load({name:'',slot:model.slot,side:model.side,parts:[]});
  $('accessory-load').onclick = ()=>{
    const entry = library.find(item=>item.id===saved.value);
    if (entry) load(normalizeAccessory(entry.model),entry.id);
  };
  function save(equip) {
    const clean = normalizeAccessory({...model,name:name.value});
    if (!clean?.parts.length) { status('Dê um nome ao acessório e adicione ao menos uma forma.'); return; }
    const id = editingId ?? T.MathUtils.generateUUID().toLowerCase();
    const next = [{id,model:clean},...library.filter(item=>item.id!==id)];
    try { localStorage.setItem(storageKey,JSON.stringify(next)); }
    catch { status('Não foi possível salvar no navegador.'); return; }
    library = next;
    editingId = id;
    refreshLibrary(id);
    if (equip) {
      onEquip(clean.slot,clean);
      dialog.close();
    } else status('Modelo salvo neste navegador.');
  }
  $('accessory-save').onclick = ()=>save(false);
  $('accessory-equip').onclick = ()=>save(true);
  $('accessory-unequip').onclick = ()=>{ onEquip(model.slot,null); dialog.close(); };

  function disposePreview() {
    lastFrame=undefined;
    animationStart = undefined;
    animate.setAttribute('aria-pressed','false');
    if (avatar) { clearModel(); avatar = undefined; }
  }
  dialog.addEventListener('close',disposePreview);
  $('accessory-close').onclick = ()=>dialog.close();
  return ()=>{
    reference = appearance();
    library = readLibrary();
    const current = Object.values(reference.customAccessories ?? {})[0];
    const existing = current && library.find(item=>JSON.stringify(normalizeAccessory(item.model))===JSON.stringify(current));
    if (!stage) {
      dialog.showModal();
      try { stage = createStage(); }
      catch (error) { dialog.close(); throw error; }
    } else dialog.showModal();
    refreshLibrary(existing?.id);
    load(current ? clone(current) : {name:'',slot:'head',side:'both',parts:[]},existing?.id);
    requestAnimationFrame(draw);
  };
}
