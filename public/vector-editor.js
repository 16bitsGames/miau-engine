import {setupComponentPicker,tweenSlots} from './component-picker.js';
import {vectorTweenDefaults} from './tween.js';
import { setupVectorTimeline } from './vector-timeline.js';
import { vectorItemPivot, vectorLayerPivot, vectorRootTrack, vectorTransform } from './vector-animation.js';
import { findPaintRegion, vectorAlpha, canCollideAsVector, createVectorVisual, simplifyStroke, svgNode, vectorElement, vectorCollisionRect, vectorHeight, vectorWidth, vectorWorldOriginX, vectorWorldOriginY } from './vector-graphics.js';

export function setupVectorEditor({copyRules,read,sceneKey,apply,canOpen,onViewChange,onEvents,onSelectionChange}) {
  const $=id=>document.getElementById(id);
  const panel=$('vector-editor'), surface=$('vector-surface'), inspector=$('vector-inspect'), properties=$('vector-properties');
  const layer=$('vector-layer'),pagePicker=$('vector-page');
  let currentPage='';
  function pageForLayer(){return layer.value==='hud'&&currentPage?{page:currentPage}:{}}
  function onPage(item){return item.layer===layer.value&&(item.layer!=='hud'||item.page==='*'||(item.page||'')===currentPage)}
  function pages(){
    const names=layout.pages??[];
    if(!names.includes(currentPage)&&currentPage!=='*')currentPage='';
    const options=()=>names.map(name=>new Option(name,name));
    pagePicker.replaceChildren(new Option('Principal',''),...options(),new Option('Todas (persistente)','*'));
    pagePicker.value=currentPage;
    pagePicker.disabled=$('vector-new-page').disabled=layer.value!=='hud';
    properties.querySelector('[data-field=page]').replaceChildren(new Option('Principal',''),...options(),new Option('Todas (persistente)','*'));
    properties.querySelector('[data-field=targetPage]').replaceChildren(new Option('Não mudar',''),new Option('Principal','@main'),...options());
  }
  pagePicker.onchange=()=>{currentPage=pagePicker.value;selected=undefined;render()};
  const pageDialog=$('vector-page-dialog');
  $('vector-new-page').onclick=()=>{pageDialog.returnValue='';pageDialog.querySelector('input').value='';pageDialog.showModal()};
  pageDialog.onclose=()=>{
    const name=pageDialog.querySelector('input').value.trim();
    if(pageDialog.returnValue!=='ok'||!name||name==='*'||name==='@main')return;
    change(()=>{
      const names=layout.pages??=[];
      if(!names.includes(name)&&names.length<64)names.push(name);
      currentPage=name;selected=undefined;
    });
  };
  let replaceId;
  const fileInput=$('vector-image-file');
  $('vector-add-image').onclick=()=>{replaceId=null;fileInput.click()};
  $('vector-replace-image').onclick=()=>{replaceId=selected;fileInput.click()};
  fileInput.onchange=()=>{const file=fileInput.files[0];fileInput.value='';if(file)insertImage(file,replaceId)};
  async function insertImage(file,id){
    const message=$('vector-editor-message'),original=layout;
    try{
      if(!['image/jpeg','image/png','image/gif','image/webp'].includes(file.type)||file.size>8388608)throw Error('Use PNG, JPG, GIF ou WebP de até 8 MB.');
      const image=await new Promise((resolve,reject)=>{
        const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
      });
      const img=new Image();img.src=image;await img.decode();
      if(original!==layout||panel.hidden)return;
      const ratio=Math.min(1,260/img.naturalWidth,180/img.naturalHeight);
      const w=Math.max(1,Math.round(img.naturalWidth*ratio)),h=Math.max(1,Math.round(img.naturalHeight*ratio));
      let src=image;
      if(src.length>1600000){
        if(file.type==='image/gif')throw Error('Use um GIF menor que 1,2 MB.');
        const c=document.createElement('canvas'),r=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
        c.width=Math.max(1,Math.round(img.naturalWidth*r));c.height=Math.max(1,Math.round(img.naturalHeight*r));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);src=c.toDataURL('image/webp',.88);
      }
      if(src.length>1600000||(!id&&layout.elements.length>=512))throw Error('Imagem ou cena acima do limite.');
      const item=id?layout.elements.find(o=>o.id===id):vectorElement(crypto.randomUUID(),'image',{...pageForLayer(),layer:layer.value,name:file.name.slice(0,60),w,h,x:Math.round((960-w)/2),y:Math.round((540-h)/2)});
      if(!item)return;
      change(()=>{item.image=src;if(!id)layout.elements.push(item);selected=item.id;tool='select'});
      selectDrawing(item.id);
    }catch(error){message.textContent=error.message||'Imagem inválida.'}
  }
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

  const ink=$('paint-color'),size=$('paint-size'),opacity=$('paint-alpha');
  const paintTools=['rect','ellipse','line','brush','path','silhouette','bucket','sample','erase'];
  for(const hex of ['#ffffff','#dce3ec','#838a99','#322016','#12121a','#000000','#763c25',
    '#f84833','#ff902b','#ffe65c','#46ba86','#5cb4bd','#2766c9','#9653c9']){
    const swatch=document.createElement('button');
    swatch.type='button';swatch.style.background=hex;swatch.title=hex;
    swatch.setAttribute('aria-label',hex);
    swatch.onclick=()=>{ink.value=hex};
    $('paint-palette').append(swatch);
  }
  size.oninput=()=>$('paint-size-value').value=size.value+' px';
  opacity.oninput=()=>$('paint-alpha-value').value=opacity.value+'%';
  $('paint-gradient').onchange=()=>$('paint-direction').hidden=!$('paint-gradient').checked;
  function applyPaint(item){
    const open=item.type==='path'&&!item.closed;
    item[open?'stroke':'fill']=ink.value;
    item.alpha=opacity.valueAsNumber/100;
    if($('paint-gradient').checked)item.gradient={color:$('paint-end').value,direction:$('paint-angle').value};
    else delete item.gradient;
  }
  function compact(points){
    const path=simplifyStroke(points,.7);
    if(path.length<=256)return path;
    return Array.from({length:256},(_,i)=>path[Math.round(i*(path.length-1)/255)]);
  }
  function updateToolbar() {
    surface.dataset.paint=tool;
    $('paint-tip').textContent=tool==='erase'?'Arraste sobre um desenho para apagar partes dele.':tool==='bucket'?'Clique em um desenho para aplicar a cor ou o degradê.':tool==='silhouette'?'Desenhe à mão livre. Solte para fechar e preencher.':tool==='line'||tool==='ellipse'||tool==='rect'?'Segure Shift para restringir a forma ou a direção.':'';
    for (const button of shapeTools) button.setAttribute('aria-pressed',String(button.dataset.tool===tool));
    $('vector-undo').disabled=!undo.length;
    $('vector-redo').disabled=!redo.length;
    const item=selection();
    $('vector-delete').disabled=$('vector-duplicate').disabled=!item;
    if(item){
      const stack=layout.elements.filter(o=>o.layer===item.layer);
      const z=stack.indexOf(item)+1;
      $('vector-z').max=stack.length;
      $('vector-z').value=z;
      $('vector-z-total').textContent='/ '+stack.length;
      $('vector-back').disabled=$('vector-bottom').disabled=z===1;
      $('vector-front').disabled=$('vector-top').disabled=z===stack.length;
    }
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
    for (const item of layout.elements.filter(onPage)) {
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
    if (!item || tool!=='select') return;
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
    pages();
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
    $('vector-replace-image').hidden=item.type!=='image';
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
      input.closest('label').hidden = (field==='maxHeightPct'&&(!item.scaleWidth||item.layer!=='hud')) || (field==='textColor'&&item.type!=='button') || (field==='modal'&&(item.layer!=='hud'||item.type!=='rect')) || (field==='radius'&&!['rect','button'].includes(item.type)) || (field==='grayscale'&&item.type!=='image') || (field==='pill'&&!['button','rect'].includes(item.type)) || (field==='typewriter'&&item.type!=='text') || (['advanceText','scaleWidth','capScale'].includes(field)&&item.layer!=='hud') || (['flipX','progressKey'].includes(field)&&item.type!=='image') || (['page','targetPage','travelKey','travel'].includes(field)&&item.layer!=='hud') || (['text','fontSize','font','centerText'].includes(field) && !['text','button'].includes(item.type))
        || (['channel','startsDisabled','spawn','touchDamage','damageInterval','receivesDamage','damageMultiplier','maxHealth'].includes(field) && item.layer!=='world')
        || (['pivotX','pivotY'].includes(field) && !timeline.isActive())
        || (field==='damageInterval' && !item.touchDamage)
        || (['damageMultiplier','maxHealth'].includes(field) && !item.receivesDamage)
        || (field==='startsDisabled' && !item.channel) || (field==='parallax' && (item.layer!=='world'||item.collision||item.spawn||item.touchDamage||item.eventRules?.length)) || (field==='collision' && !canCollideAsVector(item)) || (field==='closed' && item.type!=='path') || (field==='anchor' && item.layer!=='hud')
        || (['w','h'].includes(field) && item.type==='path');
      if (input.type==='checkbox') input.checked=Boolean(item[field]);
      else if(field==='textColor')input.value=item.textColor??'#171428';
      else if(field==='alpha') input.value=vectorAlpha(item);
      else input.value=item[field] ?? (['parallax','touchDamage'].includes(field) ? 0 : ['damageInterval','damageMultiplier'].includes(field) ? 1 : field==='maxHealth' ? 100 : field==='pivotX' ? item.w/2 : field==='pivotY' ? item.h/2 : '');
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
    if (!sameScene){layer.value='hud';currentPage=''}
    $('vector-mode').value=layout.mode;
    $('vector-editor-message').textContent='';
    render();
  }
  function setView(vector) {
    pendingInspector=undefined;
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
  function duplicateDrawing(){
    const item=selection();
    if(!item||drag)return;
    const message=$('vector-editor-message');
    if(layout.elements.length>=512){message.textContent='A cena já tem 512 elementos.';return}
    const clips=layout.animations??[];
    const tracks=clips.flatMap(clip=>clip.tracks);
    const total=tracks.reduce((n,track)=>n+track.keys.length*(track.part===item.id?2:1),0);
    if(total>400||clips.some(c=>c.tracks.length>=97&&c.tracks.some(t=>t.part===item.id))){
      message.textContent='Limite de quadros atingido.';return;
    }
    const copy=structuredClone(item);
    copy.id=crypto.randomUUID();
    const base=item.name.replace(/ \(\d+\)$/,'');
    const names=new Set(layout.elements.map(o=>o.name));
    for(let i=2;;i++){
      const suffix=' ('+i+')';
      copy.name=base.slice(0,60-suffix.length)+suffix;
      if(!names.has(copy.name))break;
    }
    const dx=item.x+item.w+16>vectorWidth?-16:16;
    const dy=item.y+item.h+16>vectorHeight?-16:16;
    copy.x=Math.max(-4096,Math.min(4096,item.x+dx));
    copy.y=Math.max(-4096,Math.min(4096,item.y+dy));
    for(const tween of [copy.tween,copy.tween2]){
      if(tween?.type==='position'){tween.x+=dx;tween.y+=dy}
    }
    message.textContent='';
    change(()=>{
      layout.elements.splice(layout.elements.indexOf(item)+1,0,copy);
      if(item.eventRules?.length)copyRules(item,copy,layout);
      for(const clip of clips){
        const track=clip.tracks.find(t=>t.part===item.id);
        if(track)clip.tracks.push({...structuredClone(track),part:copy.id});
      }
      selected=copy.id;
      tool='select';
    });
    if(timeline.isActive())timeline.choose(copy.id);
    $('object-inspector').hidden=false;
  }
  $('vector-duplicate').onclick=duplicateDrawing;
  window.addEventListener('keydown',event=>{
    if(panel.hidden||!canOpen()||!selection()||event.isComposing||event.altKey||event.shiftKey||
      !(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='d'||
      document.querySelector('dialog[open]')||event.target.matches('textarea,input,select,[contenteditable=true]'))return;
    event.preventDefault();
    if(!event.repeat)duplicateDrawing();
  });
  $('vector-delete').onclick=()=>change(()=>{
    layout.elements=layout.elements.filter(item=>item.id!==selected);
    for (const clip of layout.animations ?? []) clip.tracks=clip.tracks.filter(track=>track.part!==selected);
    selected=undefined;
  });
  function moveToZ(position){
    const item=selection();
    if(!item)return;
    const stack=layout.elements.filter(o=>o.layer===item.layer);
    const from=stack.indexOf(item);
    const to=Math.max(0,Math.min(stack.length-1,Math.round(position)-1));
    if(!Number.isFinite(to)||from===to){updateToolbar();return}
    change(()=>{
      stack.splice(from,1);
      stack.splice(to,0,item);
      let index=0;
      layout.elements=layout.elements.map(o=>o.layer===item.layer?stack[index++]:o);
    });
  }
  const zOrder=$('vector-z');
  zOrder.onchange=()=>moveToZ(zOrder.valueAsNumber);
  zOrder.onkeydown=e=>{if(e.key==='Enter')zOrder.blur()};
  $('vector-back').onclick=()=>moveToZ(zOrder.valueAsNumber-1);
  $('vector-front').onclick=()=>moveToZ(zOrder.valueAsNumber+1);
  $('vector-bottom').onclick=()=>moveToZ(1);
  $('vector-top').onclick=()=>moveToZ(Number(zOrder.max));
  for (const button of shapeTools) button.onclick=()=>{
    if (button.dataset.tool!=='select' && timeline.isActive()) timeline.setActive(false);
    tool=button.dataset.tool;
    if(paintTools.includes(tool))selected=undefined;
    render();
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
      if(input.dataset.field==='page')currentPage=input.value;
      if(input.dataset.field==='maxHeightPct'&&!input.value){delete item.maxHeightPct;return}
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
  let pendingInspector;
  function checkInspectorExit(target){
    if(!pendingInspector||drag)return;
    if(target?.closest('[data-vector-id]')?.dataset.vectorId===pendingInspector||target?.hasAttribute('data-vector-point'))return;
    if(selected===pendingInspector&&!panel.hidden&&canOpen())$('object-inspector').hidden=false;
    pendingInspector=undefined;
  }
  surface.addEventListener('pointerleave',()=>checkInspectorExit(null));
  surface.addEventListener('pointerdown',event=>{
    if (drag || event.button!==0) return;
    surface.focus({preventScroll:true});
    pendingInspector=undefined;
    $('vector-editor-message').textContent='';
    const [x,y]=point(event);
    if (timeline.isActive()) {
      const id=event.target.closest('[data-vector-id]')?.dataset.vectorId;
      timeline.choose(id ?? vectorRootTrack);
      const base=timeline.poseFor(id ?? vectorRootTrack);
      if (!base) return;
      if (id){selected=id;$('object-inspector').hidden=true;}
      render();
      const item=id ? selection() : undefined;
      const parent=item ? surface.querySelector('[data-vector-drawing-layer]') : surface;
      const matrix=parent.getScreenCTM().inverse();
      const pointer=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix);
      const [px,py]=item ? vectorItemPivot(item) : vectorLayerPivot(layer.value);
      const pivot={x:(item?.x ?? 0)+px+base.x,y:(item?.y ?? 0)+py+base.y};
      drag={id:event.pointerId,pointer,base,matrix,pivot,mode:poseTool,animation:true,moved:false,inspected:id};
      surface.setPointerCapture(event.pointerId);
      return;
    }
    if(['sample','bucket','erase'].includes(tool)){
      const id=event.target.closest('[data-vector-id]')?.dataset.vectorId;
      const item=layout.elements.find(o=>o.id===id);
      if(tool==='bucket'){
        const region=findPaintRegion(layout.elements.filter(onPage),layer.value,item,x,y);
        if(region?.item){
          change(()=>{region.item.closed=true;applyPaint(region.item)});
        }else if(region){
          if(layout.elements.length>=512){$('vector-editor-message').textContent='A cena já tem 512 elementos.';return}
          const xs=region.points.map(p=>p[0]),ys=region.points.map(p=>p[1]);
          const left=Math.min(...xs),top=Math.min(...ys);
          const fill=vectorElement(crypto.randomUUID(),'path',{...pageForLayer(),layer:layer.value,closed:true,strokeWidth:0,
            x:left,y:top,w:Math.max(1,Math.max(...xs)-left),h:Math.max(1,Math.max(...ys)-top),
            points:compact(region.points.map(([u,v])=>[u-left,v-top]))});
          applyPaint(fill);
          change(()=>layout.elements.splice(region.index,0,fill));
        }else if(item)change(()=>applyPaint(item));
        return;
      }
      if(!item)return;
      if(tool==='sample'){
        ink.value=item.type==='path'&&!item.closed?item.stroke:item.fill;
        opacity.value=Math.max(1,Math.round(vectorAlpha(item)*100));opacity.oninput();
        $('paint-gradient').checked=!!item.gradient;
        if(item.gradient){$('paint-end').value=item.gradient.color;$('paint-angle').value=item.gradient.direction}
        $('paint-gradient').onchange();

      }else{
        if(item.cuts?.length>=128){$('vector-editor-message').textContent='Limite de borracha atingido.';return}
        const before=structuredClone(layout);
        const cut={width:size.valueAsNumber,points:[[x-item.x,y-item.y],[x-item.x+.01,y-item.y]]};
        (item.cuts??=[]).push(cut);
        drag={id:event.pointerId,item,cut,before};
        surface.setPointerCapture(event.pointerId);
        paint();
      }
      return;
    }
    const before=structuredClone(layout);
    if (tool==='select') {
      const handle=event.target.dataset.vectorPoint;
      if (handle===undefined) selected=event.target.closest('[data-vector-id]')?.dataset.vectorId;
      const item=selection();
      if(item)$('object-inspector').hidden=true;
      render();
      if (!item) return;
      drag={id:event.pointerId,x,y,item,before,handle,from:[item.x,item.y]};
    } else {
      if (layout.elements.length>=512) {
        $('vector-editor-message').textContent='A cena já tem 512 elementos.';
        return;
      }
      const type=['brush','line','silhouette'].includes(tool)?'path':tool;
      const item=vectorElement(crypto.randomUUID(),type,{...pageForLayer(),layer:layer.value,x,y});
      if(type==='path')Object.assign(item,{w:1,h:1,points:[[0,0],[.01,0]],smooth:tool==='brush'||tool==='silhouette',
        closed:tool==='silhouette',strokeWidth:tool==='silhouette'?0:tool==='path'?1:size.valueAsNumber});
      if(paintTools.includes(tool)){
        item.name=shapeTools.find(b=>b.dataset.tool===tool).lastChild.textContent.trim();
        applyPaint(item);
      }
      layout.elements.push(item);
      selected=paintTools.includes(tool)?undefined:item.id;
      drag={id:event.pointerId,x,y,item,before,drawing:true,tool};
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
    if(!drag)checkInspectorExit(event.target);
    if (drag?.id!==event.pointerId) return;
    let [x,y]=point(event);
    const {item}=drag;
    if(drag.cut){
      const points=drag.cut.points,last=points.at(-1);
      if(event.shiftKey){
        const [sx,sy]=points[0],dx=x-item.x-sx,dy=y-item.y-sy;
        const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
        const distance=Math.hypot(dx,dy);
        drag.cut.points=[points[0],[sx+Math.cos(angle)*distance,sy+Math.sin(angle)*distance]];
        paintStroke(item);
        return;
      }
      const next=[x-item.x,y-item.y];
      if(Math.hypot(next[0]-last[0],next[1]-last[1])>=1){
        points.push(next);
        if(points.length>1024)drag.cut.points=compact(points);
        paintStroke(item);
      }
      return;
    }
    if(drag.drawing&&event.shiftKey){
      const dx=x-drag.x,dy=y-drag.y;
      if(drag.tool==='line'){
        const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
        x=drag.x+Math.round(Math.hypot(dx,dy)*Math.cos(angle));
        y=drag.y+Math.round(Math.hypot(dx,dy)*Math.sin(angle));
      }else if(['ellipse','rect'].includes(drag.tool)){
        const side=Math.max(Math.abs(dx),Math.abs(dy));
        x=drag.x+Math.sign(dx||1)*side;y=drag.y+Math.sign(dy||1)*side;
      }
    }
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
      if(drag.tool==='line')item.points[1]=next;
      else if(Math.hypot(next[0]-last[0],next[1]-last[1])>=1){
        item.points.push(next);
        if(item.points.length>1024)item.points=compact(item.points);
      }
    } else {
      if (!drag.resized && Math.hypot(x-drag.x,y-drag.y)<4) return;
      drag.resized=true;
      Object.assign(item,{x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.max(1,Math.abs(x-drag.x)),h:Math.max(1,Math.abs(y-drag.y))});
    }
    if(drag.drawing)paintStroke(item);
    else paint();
  });
  function paintStroke(item){
    const current=surface.querySelector('[data-vector-id="'+CSS.escape(item.id)+'"]');
    if(!current || vectorCollisionRect(item)){paint();return}
    const visual=createVectorVisual(item);
    visual.root.setAttribute('transform','translate('+item.x+' '+item.y+')');
    visual.update(samples);
    current.replaceWith(visual.root);
  }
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
      if(drag.cut)drag.cut.points=compact(drag.cut.points);
      else if (item.type==='path') {
        if (drag.drawing) item.points=compact(item.points);
        const xs=item.points.map(([x])=>x), ys=item.points.map(([,y])=>y);
        const left=Math.min(...xs), top=Math.min(...ys);
        item.points=item.points.map(([x,y])=>[x-left,y-top]);
        for(const cut of item.cuts??[])cut.points=cut.points.map(([x,y])=>[x-left,y-top]);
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
  surface.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    const inspect=drag.animation?drag.inspected:!drag.cut&&drag.item?.id;
    const created=drag.drawing;
    finish(event,false);
    if(!inspect||inspect!==selected)return;
    pendingInspector=inspect;
    checkInspectorExit(created||event.pointerType!=='mouse'?null:document.elementFromPoint(event.clientX,event.clientY));
  });
  surface.addEventListener('pointercancel',event=>finish(event,true));
  function selectDrawing(id) {
    setView(true);
    const item=layout?.elements.find(entry=>entry.id===id);
    if (!item) return;
    layer.value=item.layer;if(item.page!=='*')currentPage=item.page||'';
    selected=id;
    timeline.refresh();
    timeline.choose(id);
    tool='select';
    render();
    $('object-inspector').hidden=false;
  }
  return {
    visibleList:()=>layout?.elements.filter(onPage)??[],insertImage,refresh,selectDrawing,stopAnimationPreview:()=>timeline.stopPreview(),show2D:()=>setView(true),show3D:()=>setView(false),
    isActive:()=>!panel.hidden,
    list:()=>panel.hidden ? read()?.elements ?? [] : layout?.elements ?? [],
    selectionId:()=>panel.hidden ? undefined : selected
  };
}
