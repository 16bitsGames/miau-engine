import {createDialogueWriter} from './vector-writer.js';
import { createVectorPlayback, vectorItemPivot, vectorLayerPivot, vectorRootTrack, vectorTransform } from './vector-animation.js';
import { vectorAlpha, createVectorVisual, svgNode, vectorHeight, vectorWidth } from './vector-graphics.js';

// Allow a small margin for rectangles drawn by hand near all four edges.
function coversInterface(item){
  const tolerance=8;
  return item.layer==='hud' && item.type==='rect' &&
    item.x<=tolerance && item.y<=tolerance &&
    item.x+item.w>=vectorWidth-tolerance && item.y+item.h>=vectorHeight-tolerance;
}

export function setupVectorStage(svg,onAction,poses=new Map()) {
  let nodes = [], data, page='';
  const writers=new Map(),reveal=new Map();
  function clearText(){
    for(const writer of writers.values())writer.cancel();
    writers.clear();reveal.clear();
  }
  function action(kind,id,target){
    if(data?.elements.find(o=>o.id===id)?.advanceText&&[...writers.values()].some(w=>w.typing)){
      for(const writer of writers.values())writer.finish();
      return;
    }
    if(target)page=target==='@main'?'':target;
    onAction(kind,id,target);
  }
  const playback=createVectorPlayback();
  const world = svgNode('g'), avatar = svgNode('g'), hud = svgNode('g');
  svg.append(world,avatar,hud);
  const layers = {world:svgNode('g'),avatar:svgNode('g'),hud:svgNode('g')};
  world.append(layers.world);
  avatar.append(layers.avatar);
  hud.append(layers.hud);
  return {
    update(layout,values,projection,disabled,movement,now) {
      if (!layout || !layout.elements.length) { svg.setAttribute('hidden',''); return; }
      svg.removeAttribute('hidden');
      if (layout!==data) {
        if(!data||!layout.pages?.includes(page))page='';
        clearText();data=layout;
        for (const layer of Object.values(layers)) layer.replaceChildren();
        nodes=layout.elements.map(item=>{
          const visual=createVectorVisual(item,item.layer!=='world' ? action : undefined);
          layers[item.layer].append(visual.root);
          return {...visual,item,background:coversInterface(item)};
        });
      }
      const width=svg.clientWidth, height=svg.clientHeight;
      if (!width || !height) return;
      svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
      // Map the whole drawing plane to the viewport before applying local poses.
      const sx=width/vectorWidth,sy=height/vectorHeight;
      hud.setAttribute('transform',`scale(${sx} ${sy})`);
      const unit=Math.min(sx,sy);
      const ux=unit/sx,uy=unit/sy;
      world.style.display=projection ? '' : 'none';
      avatar.style.display=projection && values.usesPlayer!==false ? '' : 'none';
      if (projection) {
        const {origin,unitX,unitY,player,flip} = projection;
        world.setAttribute('transform',`matrix(${unitX[0]} ${unitX[1]} ${unitY[0]} ${unitY[1]} ${origin[0]} ${origin[1]})`);
        avatar.setAttribute('transform',`translate(${player[0]} ${player[1]}) scale(${flip*unitX[0]} ${unitY[1]}) translate(-480 -270)`);
      }
      const animation=playback.frame(layout,movement,now);
      for (const [layer,group] of Object.entries(layers)) {
        const [x,y]=vectorLayerPivot(layer);
        group.setAttribute('transform',vectorTransform(animation.get(layer)?.get(vectorRootTrack),x,y));
      }
      const active=values.page??page;
      const modal=nodes.some(({item,background})=>background&&item.modal&&(item.page||'')===active);
      svg.style.backdropFilter=modal?'blur(7px)':'';
      let panelScale=1;
      if(modal){
        for(const {item,background} of nodes){
          if(background||item.layer!=='hud'||item.page!==active)continue;
          const w=2*Math.max(480-item.x,item.x+item.w-480)+item.strokeWidth;
          const h=2*Math.max(270-item.y,item.y+item.h-270)+item.strokeWidth;
          panelScale=Math.max(.01,Math.min(panelScale,(width-24)/w,(height-24)/h));
        }
      }
      for(const {item} of nodes){
        if(!item.typewriter)continue;
        if(item.page!=='*'&&(item.page||'')!==active){
          writers.get(item.id)?.cancel();writers.delete(item.id);reveal.delete(item.id);continue;
        }
        const sentence=values.labels?.get(item.id)??item.text;
        if(writers.get(item.id)?.sentence===sentence)continue;
        writers.get(item.id)?.cancel();
        const writer=createDialogueWriter({element:{set textContent(v){reveal.set(item.id,v.length)}}});
        writer.sentence=sentence;writers.set(item.id,writer);writer.start(sentence);
      }
      const typing=[...writers.values()].some(w=>w.typing);
      const display={...values,reveal};
      for (const {item,root,update,background} of nodes) {
        if(item.advanceText&&item.type==='image'){
          root.classList.toggle('vector-continue',!typing);
          root.style.opacity=typing?'0':'';
        }
        const playerHud=item.layer==='hud' && (item.type==='bar'||/\{\{\s*(vida|vidaMaxima|vidaPercentual|municao|capacidade|pontos)\s*\}\}/.test(item.text));
        const current=values.page??page;
        const hidden=item.layer==='hud'&&item.page!=='*'&&(item.page||'')!==current;
        root.style.display=hidden||(modal&&item.page==='*')||(item.visibleWhen&&!values.variables?.get(item.visibleWhen))||disabled.has(item.id)||(playerHud&&values.usesPlayer===false)?'none':'';
        const pose=poses.get(item.id);
        if(item.tween?.type==='fade'||item.tween2?.type==='fade'){
          root.setAttribute('opacity',pose?.opacity??vectorAlpha(item));
          const paint=item.type==='bar'?root.lastElementChild:root.firstElementChild;
          if(item.gradient)root.querySelector('stop').setAttribute('stop-color',pose?.fill??(item.type==='path'&&!item.closed?item.stroke:item.fill));
          else if(item.type==='path'&&!item.closed)paint.setAttribute('stroke',pose?.fill??item.stroke);
          else paint.setAttribute('fill',pose?.fill??item.fill);
        }
        let placement=`translate(${item.x} ${item.y})`;
        if(projection && item.layer==='world' && item.parallax && !item.collision && !item.spawn && !item.touchDamage && !item.eventRules?.length){
          const {origin,unitX,unitY}=projection;
          // Offset scenery relative to the starting camera, never move physical geometry.
          const dx=(width/2-origin[0])/unitX[0]-160;
          const dy=(height/2-origin[1])/unitY[1]-300;
          placement='translate('+dx*item.parallax+' '+dy*item.parallax+') '+placement;
        }
        if(modal&&item.layer==='hud'&&!background){
          placement=`translate(${480+(item.x-480)*panelScale/sx} ${270+(item.y-270)*panelScale/sy}) scale(${panelScale/sx} ${panelScale/sy})`;
        }else if(item.scaleWidth&&item.layer==='hud'){
          const scale=Math.min(sx,sy*1.3,item.maxHeightPct?height*item.maxHeightPct/(100*item.h):Infinity);
          const ax=item.anchor.endsWith('-left')?0:item.anchor.endsWith('-right')?vectorWidth:vectorWidth/2;
          placement=`translate(${ax+(item.x-ax)*scale/sx} ${vectorHeight+(item.y-vectorHeight)*scale/sy}) scale(${scale/sx} ${scale/sy})`;
        }else if(background){
          placement=`scale(${vectorWidth/item.w} ${vectorHeight/item.h})`;
        }else if(item.layer==='hud'&&((['text','button','bar','image'].includes(item.type)||item.type==='rect'&&item.anchor==='top-right'||item.capScale)||item.anchor==='bottom-center'||item.anchor==='top-center')){
          // Keep typography and controls proportional around their chosen anchor.
          const [vertical,horizontal]=item.anchor.split('-');
          const ax=horizontal==='right'?vectorWidth:(horizontal==='center'||item.anchor==='center')?vectorWidth/2:0;
          const ay=vertical==='bottom'?vectorHeight:item.anchor==='center'?vectorHeight/2:0;
          const k=item.capScale?Math.min(1,1/unit):1;
          placement=`translate(${ax+(item.x-ax)*ux*k} ${ay+(item.y-ay)*uy*k}) scale(${ux*k} ${uy*k})`;
        }
        if(item.travelKey)placement+=' translate('+(Number(values.variables?.get(item.travelKey)??.5)*(item.travel||0))+' 0)';
        root.setAttribute('transform',placement
          +vectorTransform(pose,...vectorItemPivot(item))
          +vectorTransform(animation.get(item.layer)?.get(item.id),...vectorItemPivot(item)));
        update(display);
      }
    },
    play:(clip,now)=>playback.play(clip,now),
    reset(){clearText();page='';playback.reset();},
    hide(){if(writers.size)clearText();page='';svg.setAttribute('hidden','');playback.reset();}
  };
}
