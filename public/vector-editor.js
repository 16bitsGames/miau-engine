import {setupComponentPicker,tweenSlots} from './component-picker.js';
import {vectorTweenDefaults} from './tween.js';
import { setupVectorTimeline } from './vector-timeline.js';
import { vectorItemPivot, vectorLayerPivot, vectorRootTrack, vectorTransform } from './vector-animation.js';
import { vectorAlpha, canCollideAsVector, createVectorVisual, simplifyStroke, svgNode, vectorElement, vectorCollisionRect, vectorHeight, vectorWidth, vectorWorldOriginX, vectorWorldOriginY } from './vector-graphics.js';

export function setupVectorEditor({read,sceneKey,apply,canOpen,onViewChange,onEvents,onSelectionChange}) {
  const $=id=>document.getElementById(id);
  const panel=$('vector-editor'), surface=$('vector-surface'), inspector=$('vector-inspect'), properties=$('vector-properties');
  const layer=$('vector-layer');
  const threeD=$('show-editor-3d'), twoD=$('open-vector-editor'), viewport=$('viewport');
  let layout, source, currentScene, selected, tool='select', poseTool='move', drag;
  const undo=[], redo=[];
  const samples={vida:100,vidaMaxima:100,vidaPercentual:.75,municao:6,capacidade:12,pontos:100};
  const fields=[...properties.querySelectorAll('[data-field]')];
  const refreshComponents=setupComponentPicker(true);
  const selection=()=>layout.elements.find(item=>item.id===selected);
  const shapeTools=[$('vector-select-tool'),...$('catalog-2d').querySelectorAll('button[data-tool]')];
  const timeline=setupVectorTimeline({layout:()=>layout,layer:()=>layer.value,change,repaint:paint});
  const poseTools=[...$('vector-animation-tools').querySelectorAll('[data-pose-tool]')];
  function selectPoseTool(mode) {
    poseTool=mode;
    surface.dataset.poseTool=mode;
    for (const button of poseTools) button.setAttribute('aria-pressed',String(button.dataset.poseTool===mode));
    paint();
  }
  for (const button of poseTools) button.onclick=()=>selectPoseTool(button.dataset.poseTool);

  function updateToolbar() {
    for (const button of shapeTools) button.setAttribute('aria-pressed',String(button.dataset.tool===tool));
    $('vector-undo').disabled=!undo.length;
    $('vector-redo').disabled=!redo.length;
    for (const id of ['vector-delete','vector-front','vector-back']) $(id).disabled=!selection();
  }

  function paint() {
    if (!layout) return;
    surface.replaceChildren();
    if (layer.value!=='hud') {
      const x = layer.value==='world' ? vectorWorldOriginX : 480, y = layer.value==='world' ? vectorWorldOriginY : 270;
      surface.append(svgNode('path',{d:`M0 ${y}H960 M${x} 0V540`,stroke:'#66708d','stroke-dasharray':'5 6','pointer-events':'none'}));
    }
    const drawing=svgNode('g',{'data-vector-drawing-layer':'',transform:vectorTransform(timeline.poseFor(vectorRootTrack),...vectorLayerPivot(layer.value))});
    surface.append(drawing);
    for (const item of layout.elements.filter(item=>item.layer===layer.value)) {
      const visual=createVectorVisual(item);
      visual.root.setAttribute('transform',`translate(${item.x} ${item.y})`+vectorTransform(timeline.poseFor(item.id),...vectorItemPivot(item)));
      visual.update(samples);
      drawing.append(visual.root);
      const collider=vectorCollisionRect(item);
      if (collider && !timeline.isActive()) surface.append(svgNode('rect',{
        x:collider.x,y:collider.y,width:collider.w,height:collider.h,fill:'#48eac5','fill-opacity':.10,
        stroke:'#48eac5','stroke-width':1.5,'stroke-dasharray':'5 3','pointer-events':'none','data-vector-collider':item.id
      }));
    }
    if (timeline.isActive()) {
      const target=layout.elements.find(item=>item.id===timeline.targetId() && item.layer===layer.value);
      if (target && timeline.poseFor(target.id)) drawPoseHandles(drawing,target);
      return;
    }
    const item=selection();
    if (!item) return;
    surface.append(svgNode('rect',{
      x:item.x,y:item.y,width:item.w,height:item.h,fill:'none',stroke:'#e7d5ff','stroke-dasharray':'5 4','pointer-events':'none'
    }));
    if (tool==='select' && item.type==='path') {
      item.points.forEach(([x,y],index)=>surface.append(svgNode('circle',{
        cx:item.x+x,cy:item.y+y,r:4.5,fill:'#ffffff',stroke:'#7657b5','stroke-width':2,'data-vector-point':index
      })));
    }
  }

  function drawPoseHandles(drawing,item) {
    const [px,py]=vectorItemPivot(item);
    const handles=svgNode('g',{
      'data-vector-id':item.id,transform:`translate(${item.x} ${item.y})`+vectorTransform(timeline.poseFor(item.id),px,py)
    });
    handles.append(svgNode('rect',{x:0,y:0,width:item.w,height:item.h,fill:'none',stroke:'#d3c1ff',
      'stroke-dasharray':'5 4','vector-effect':'non-scaling-stroke','pointer-events':'none'}));
    handles.append(svgNode('circle',{cx:px,cy:py,r:3.5,fill:'#ffd790','pointer-events':'none'}));
    if (poseTool==='rotate' || poseTool==='scale') {
      const x=poseTool==='rotate' ? item.w/2 : px>item.w/2 ? 0 : item.w;
      const y=poseTool==='rotate' ? -18 : py>item.h/2 ? 0 : item.h;
      if (poseTool==='rotate') handles.append(svgNode('line',{x1:x,y1:0,x2:x,y2:y,stroke:'#bca5ff','pointer-events':'none'}));
      handles.append(svgNode('circle',{cx:x,cy:y,r:6,fill:'#ad96fa',stroke:'#fff','data-pose-handle':poseTool}));
    }
    drawing.append(handles);
  }

  function render() {
    timeline.refresh();
    paint();
    updateToolbar();
    const item=selection();
    $('vector-selected-name').textContent=item ? item.name : 'Propriedades do desenho';
    inspector.hidden=panel.hidden || !item;
    onSelectionChange();
    $('vector-object-events').hidden=!item;
    $('vector-object-events').textContent=item?.eventRules?.length ? 'Eventos ('+item.eventRules.length+')' : 'Eventos';
    properties.hidden=!item;
    if (!item) return;
    for(const slot of tweenSlots){
      const tween=item[slot];
      $('vector-'+slot+'-enabled').checked=Boolean(tween);
      $('vector-'+slot+'-settings').hidden=!tween;
      if(tween){
        for(const key of ['type','delay','duration','x','y','z','alpha'])$('vector-'+slot+'-'+key).value=tween[key];
        $('vector-'+slot+'-axes').hidden=tween.type==='fade';
        for(const key of ['x','y','z'])$('vector-'+slot+'-'+key).closest('label').hidden=(key==='z')!==(tween.type==='rotation');
        $('vector-'+slot+'-fade').hidden=tween.type!=='fade';
        $('vector-'+slot+'-tint').checked=Boolean(tween.color);
        $('vector-'+slot+'-color').hidden=!tween.color;
        $('vector-'+slot+'-color').value=tween.color??item.fill;
        $('vector-'+slot+'-autoplay').checked=tween.autoPlay;
      }
    }
    for (const input of fields) {
      const field=input.dataset.field;
      input.closest('label').hidden = (['text','fontSize'].includes(field) && !['text','button'].includes(item.type))
        || (['channel','startsDisabled','spawn','touchDamage','damageInterval','receivesDamage','damageMultiplier','maxHealth'].includes(field) && item.layer!=='world')
        || (['pivotX','pivotY'].includes(field) && !timeline.isActive())
        || (field==='damageInterval' && !item.touchDamage)
        || (['damageMultiplier','maxHealth'].includes(field) && !item.receivesDamage)
        || (field==='startsDisabled' && !item.channel) || (field==='collision' && !canCollideAsVector(item)) || (field==='closed' && item.type!=='path') || (field==='anchor' && item.layer!=='hud')
        || (field==='action' && (item.type!=='button' || item.layer!=='hud')) || (['w','h'].includes(field) && item.type==='path');
      if (input.type==='checkbox') input.checked=Boolean(item[field]);
      else if(field==='alpha') input.value=vectorAlpha(item);
      else input.value=item[field] ?? (field==='touchDamage' ? 0 : ['damageInterval','damageMultiplier'].includes(field) ? 1 : field==='maxHealth' ? 100 : field==='pivotX' ? item.w/2 : field==='pivotY' ? item.h/2 : '');
    }
    refreshComponents();
  }

  function applyLayout() {
    apply(structuredClone(layout));
    source=read();
  }

  function remember(before) {
    if (JSON.stringify(before)===JSON.stringify(layout)) return;
    undo.push(before);
    if (undo.length>40) undo.shift();
    redo.length=0;
    applyLayout();
  }
  function change(update) {
    const before=structuredClone(layout);
    update();
    remember(before);
    render();
  }
  function restore(source,target) {
    if (!source.length) return;
    timeline.stopPreview();
    target.push(layout);
    layout=source.pop();
    if (!selection()) selected=undefined;
    $('vector-mode').value=layout.mode;
    applyLayout();
    render();
  }

  function refresh() {
    const next=read(), scene=sceneKey();
    if (panel.hidden || (layout && source===next && currentScene===scene)) return;
    const sameScene=currentScene===scene;
    source=next;
    currentScene=scene;
    layout=structuredClone(next ?? {mode:'hud',elements:[]});
    drag=undefined;
    timeline.stopPreview();
    if (!sameScene || !selection()) selected=undefined;
    undo.length=redo.length=0;
    tool='select';
    if (!sameScene) layer.value='hud';
    $('vector-mode').value=layout.mode;
    $('vector-editor-message').textContent='';
    render();
  }
  function setView(vector) {
    if (vector && !canOpen()) return;
    panel.hidden=!vector;
    viewport.classList.toggle('editing-vector',vector);
    threeD.setAttribute('aria-pressed',String(!vector));
    twoD.setAttribute('aria-pressed',String(vector));
    if (vector) {
      refresh();
      inspector.hidden=!selection();
    } else {
      inspector.hidden=true;
      timeline.setActive(false);
    }
    onViewChange(vector);
    onSelectionChange();
  }
  twoD.onclick=()=>setView(true);
  threeD.onclick=()=>setView(false);
  $('vector-apply').onclick=()=>{
    applyLayout();
    $('vector-editor-message').textContent='Aplicado à cena.';
  };
  $('vector-object-events').onclick=()=>{
    const item=selection();
    if (!item) return;
    apply(structuredClone(layout));
    source=read();
    onEvents(item.id);
  };
  $('vector-animation-mode').onclick=()=>{
    const active=!timeline.isActive();
    tool='select';
    timeline.setActive(active);
    if (active && selected) timeline.choose(selected);
    selectPoseTool('move');
    render();
  };
  $('vector-mode').onchange=event=>change(()=>{layout.mode=event.target.value;});
  layer.onchange=()=>{selected=undefined;timeline.stopPreview();render();};
  $('vector-undo').onclick=()=>restore(undo,redo);
  $('vector-redo').onclick=()=>restore(redo,undo);
  $('vector-delete').onclick=()=>change(()=>{
    layout.elements=layout.elements.filter(item=>item.id!==selected);
    for (const clip of layout.animations ?? []) clip.tracks=clip.tracks.filter(track=>track.part!==selected);
    selected=undefined;
  });
  for (const [id,front] of [['vector-front',true],['vector-back',false]]) $(id).onclick=()=>change(()=>{
    const index=layout.elements.findIndex(item=>item.id===selected);
    if (index<0) return;
    const [item]=layout.elements.splice(index,1);
    if (front) layout.elements.push(item);
    else layout.elements.unshift(item);
  });
  for (const button of shapeTools) button.onclick=()=>{
    if (button.dataset.tool!=='select' && timeline.isActive()) timeline.setActive(false);
    tool=button.dataset.tool;
    paint();
    updateToolbar();
  };
  properties.onsubmit=event=>event.preventDefault();
  properties.onchange=event=>{
    const input=event.target;
    const item=selection();
    const slot=tweenSlots.find(key=>input.id.startsWith('vector-'+key+'-'));
    if(item&&slot){
      const key=input.id.slice(('vector-'+slot+'-').length);
      if(!input.checkValidity()||(input.type==='number'&&!Number.isFinite(input.valueAsNumber))){render();return}
      change(()=>{
        if(key==='enabled'){
          if(input.checked)item[slot]=vectorTweenDefaults(item);
          else delete item[slot];
        }else if(key==='type'){
          const {delay,duration,autoPlay}=item[slot];
          item[slot]={...vectorTweenDefaults(item,input.value),delay,duration,autoPlay};
        }else if(key==='tint'){
          if(input.checked)item[slot].color=item.fill;
          else delete item[slot].color;
        }else if(key==='autoplay')item[slot].autoPlay=input.checked;
        else item[slot][key]=input.type==='number'?input.valueAsNumber:input.value;
      });
      return;
    }
    if (!item || !input.dataset.field || !input.checkValidity()) return;
    change(()=>{
      if(input.dataset.field==='alpha'){delete item.fillAlpha;delete item.strokeAlpha;}
      item[input.dataset.field]=input.type==='number' ? Number(input.value) : input.type==='checkbox' ? input.checked : input.dataset.field==='channel' ? input.value.trim() : input.value;
    });
  };
  function historyShortcut(event) {
    if (!(event.ctrlKey || event.metaKey) || event.target.matches('input,textarea,select')) return;
    if (event.key.toLowerCase()==='z' || event.key.toLowerCase()==='y') {
      event.preventDefault();
      event.stopPropagation();
      if (event.shiftKey || event.key.toLowerCase()==='y') restore(redo,undo);
      else restore(undo,redo);
    }
  }
  panel.addEventListener('keydown',historyShortcut);
  inspector.addEventListener('keydown',historyShortcut);

  function point(event) {
    const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(surface.getScreenCTM().inverse());
    return [Math.round(Math.max(0,Math.min(vectorWidth,x))),Math.round(Math.max(0,Math.min(vectorHeight,y)))];
  }
  surface.addEventListener('pointerdown',event=>{
    if (drag || event.button!==0) return;
    $('object-inspector').hidden=false;
    $('vector-editor-message').textContent='';
    const [x,y]=point(event);
    if (timeline.isActive()) {
      const id=event.target.closest('[data-vector-id]')?.dataset.vectorId;
      timeline.choose(id ?? vectorRootTrack);
      const base=timeline.poseFor(id ?? vectorRootTrack);
      if (!base) return;
      if (id) selected=id;
      render();
      const item=id ? selection() : undefined;
      const parent=item ? surface.querySelector('[data-vector-drawing-layer]') : surface;
      const matrix=parent.getScreenCTM().inverse();
      const pointer=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix);
      const [px,py]=item ? vectorItemPivot(item) : vectorLayerPivot(layer.value);
      const pivot={x:(item?.x ?? 0)+px+base.x,y:(item?.y ?? 0)+py+base.y};
      drag={id:event.pointerId,pointer,base,matrix,pivot,mode:poseTool,animation:true,moved:false};
      surface.setPointerCapture(event.pointerId);
      return;
    }
    const before=structuredClone(layout);
    if (tool==='select') {
      const handle=event.target.dataset.vectorPoint;
      if (handle===undefined) selected=event.target.closest('[data-vector-id]')?.dataset.vectorId;
      const item=selection();
      render();
      if (!item) return;
      drag={id:event.pointerId,x,y,item,before,handle,from:[item.x,item.y]};
    } else {
      if (layout.elements.length>=96) {
        $('vector-editor-message').textContent='A cena já tem 96 elementos.';
        return;
      }
      const item=vectorElement(crypto.randomUUID(),tool,{layer:layer.value,x,y});
      if (tool==='path') Object.assign(item,{w:1,h:1,points:[[0,0],[0,0]],stroke:'#e0baff'});
      layout.elements.push(item);
      selected=item.id;
      drag={id:event.pointerId,x,y,item,before,drawing:true};
      paint();
    }
    surface.setPointerCapture(event.pointerId);
  });
  function dragAnimatedPose(event) {
    const {pointer,base,pivot,mode,matrix}=drag;
    const next=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix);
    const dx=next.x-pointer.x, dy=next.y-pointer.y;
    if (!drag.moved && Math.hypot(dx,dy)<2) return;
    drag.moved=true;
    let pose={...base};
    if (mode==='move') {
      pose.x+=dx;
      pose.y+=dy;
    } else if (mode==='rotate') {
      const start=Math.atan2(pointer.y-pivot.y,pointer.x-pivot.x);
      const angle=Math.atan2(next.y-pivot.y,next.x-pivot.x)-start;
      pose.rz+=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI;
    } else {
      const angle=base.rz*Math.PI/180;
      const cos=Math.cos(angle), sin=Math.sin(angle);
      const axes=point=>{
        const x=point.x-pivot.x,y=point.y-pivot.y;
        return [x*cos+y*sin,-x*sin+y*cos];
      };
      const [x,y]=axes(pointer), [nx,ny]=axes(next);
      if (event.shiftKey) {
        const factor=Math.hypot(nx,ny)/Math.max(1,Math.hypot(x,y));
        pose.w*=factor;pose.h*=factor;
      } else {
        if (Math.abs(x)>=2) pose.w*=nx/x;
        if (Math.abs(y)>=2) pose.h*=ny/y;
      }
    }
    timeline.updatePose(pose);
  }
  surface.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    const [x,y]=point(event), {item}=drag;
    if (drag.animation) {
      dragAnimatedPose(event);
      return;
    }
    if (drag.handle!==undefined) item.points[Number(drag.handle)]=[x-item.x,y-item.y];
    else if (!drag.drawing) {
      item.x=drag.from[0]+x-drag.x;
      item.y=drag.from[1]+y-drag.y;
    } else if (item.type==='path') {
      const next=[x-drag.x,y-drag.y];
      const last=item.points.at(-1);
      if (item.points.length<1024 && Math.hypot(next[0]-last[0],next[1]-last[1])>=3) item.points.push(next);
    } else {
      if (!drag.resized && Math.hypot(x-drag.x,y-drag.y)<4) return;
      drag.resized=true;
      Object.assign(item,{x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.max(1,Math.abs(x-drag.x)),h:Math.max(1,Math.abs(y-drag.y))});
    }
    paint();
  });
  function finish(event,cancel) {
    if (drag?.id!==event.pointerId) return;
    if (drag.animation) {
      const moved=drag.moved;
      drag=undefined;
      if (cancel) timeline.cancelPose();
      else if (moved) timeline.recordPose();
      return;
    }
    if (cancel) layout=drag.before;
    else {
      const item=drag.item;
      if (item.type==='path') {
        if (drag.drawing) {
          const points=simplifyStroke(item.points);
          item.points=points.length>256 ? points.filter((_,index)=>index%Math.ceil(points.length/255)===0 || index===points.length-1) : points;
          if (!item.points.some(([x,y])=>x || y)) layout.elements=layout.elements.filter(entry=>entry!==item);
        }
        const xs=item.points.map(([x])=>x), ys=item.points.map(([,y])=>y);
        const left=Math.min(...xs), top=Math.min(...ys);
        item.points=item.points.map(([x,y])=>[x-left,y-top]);
        item.x+=left;item.y+=top;
        item.w=Math.max(1,Math.max(...xs)-left);
        item.h=Math.max(1,Math.max(...ys)-top);
      }
      remember(drag.before);
    }
    drag=undefined;
    if (!selection()) selected=undefined;
    render();
  }
  surface.addEventListener('pointerup',event=>finish(event,false));
  surface.addEventListener('pointercancel',event=>finish(event,true));
  function selectDrawing(id) {
    setView(true);
    const item=layout?.elements.find(entry=>entry.id===id);
    if (!item) return;
    layer.value=item.layer;
    selected=id;
    timeline.refresh();
    timeline.choose(id);
    tool='select';
    render();
    $('object-inspector').hidden=false;
  }
  return {
    refresh,selectDrawing,stopAnimationPreview:()=>timeline.stopPreview(),show2D:()=>setView(true),show3D:()=>setView(false),
    isActive:()=>!panel.hidden,
    list:()=>panel.hidden ? read()?.elements ?? [] : layout?.elements ?? [],
    selectionId:()=>panel.hidden ? undefined : selected
  };
}
