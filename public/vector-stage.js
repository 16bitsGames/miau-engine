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
  let nodes = [], data;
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
        data=layout;
        for (const layer of Object.values(layers)) layer.replaceChildren();
        nodes=layout.elements.map(item=>{
          const visual=createVectorVisual(item,item.layer!=='world' ? onAction : undefined);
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
      for (const {item,root,update,background} of nodes) {
        const playerHud=item.layer==='hud' && (item.type==='bar'||/\{\{\s*(vida|vidaMaxima|vidaPercentual|municao|capacidade|pontos)\s*\}\}/.test(item.text));
        root.style.display=disabled.has(item.id)||(playerHud&&values.usesPlayer===false)?'none':'';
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
        if(background){
          placement=`scale(${vectorWidth/item.w} ${vectorHeight/item.h})`;
        }else if(item.layer==='hud'&&['text','button','bar'].includes(item.type)){
          // Keep typography and controls proportional around their chosen anchor.
          const [vertical,horizontal]=item.anchor.split('-');
          const ax=horizontal==='right'?vectorWidth:item.anchor==='center'?vectorWidth/2:0;
          const ay=vertical==='bottom'?vectorHeight:item.anchor==='center'?vectorHeight/2:0;
          placement=`translate(${ax+(item.x-ax)*ux} ${ay+(item.y-ay)*uy}) scale(${ux} ${uy})`;
        }
        root.setAttribute('transform',placement
          +vectorTransform(pose,...vectorItemPivot(item))
          +vectorTransform(animation.get(item.layer)?.get(item.id),...vectorItemPivot(item)));
        update(values);
      }
    },
    play:(clip,now)=>playback.play(clip,now),
    reset(){playback.reset();},
    hide(){svg.setAttribute('hidden','');playback.reset();}
  };
}
