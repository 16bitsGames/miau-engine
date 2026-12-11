import * as T from 'three';
import {defaultPath,maxPathPoints,pathPoints} from './motion-path.js';

export function createPathEditor({scene,change}) {
  const $=id=>document.getElementById(id);
  const line=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#77f8ed',depthTest:false}));
  line.renderOrder=5;
  line.visible=false;
  const markers=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:'#d7fffa',size:.23,depthTest:false}));
  markers.renderOrder=6;
  markers.visible=false;
  scene.add(line,markers);
  let selected, rows=[];
  function preview(object){
    const config=object?.components?.path;
    line.visible=markers.visible=Boolean(config);
    if(!config)return;
    const vertices=pathPoints(object).map(({x,y,z})=>new T.Vector3(x,y+.18,z));
    for(const [view,positions] of [[markers,vertices],[line,config.repeat==='loop'?[...vertices,vertices[0]]:vertices]]){
      view.geometry.dispose();
      view.geometry=new T.BufferGeometry().setFromPoints(positions);
    }
  }
  function field(label,initial,min,max,onChange){
    const wrapper=document.createElement('label'), input=document.createElement('input');
    input.type='number';
    input.min=min;
    input.max=max;
    input.step=.1;
    input.value=initial;
    input.onchange=()=>onChange(Math.max(min,Math.min(max,Number.isFinite(input.valueAsNumber)?input.valueAsNumber:initial)));
    wrapper.append(label,input);
    return wrapper;
  }
  function button(text,action){
    const element=document.createElement('button');
    element.type='button';
    element.textContent=text;
    element.onclick=action;
    return element;
  }
  function show(object){
    const previous=selected;
    selected=object;
    const config=object?.components?.path;
    $('path-enabled').checked=Boolean(config);
    $('path-settings').hidden=!config;
    preview(object);
    if(!config)return;
    $('path-speed').value=config.speed;
    $('path-repeat').value=config.repeat;
    $('path-start-pause').value=config.startPause;
    $('path-add-point').disabled=config.points.length>=maxPathPoints;
    const list=$('path-points');
    if(previous?.id===object.id && rows.length===config.points.length){
      for(const [i,inputs] of rows.entries()){
        for(const [key,input] of inputs)input.value=config.points[i][key];
      }
      return;
    }
    list.replaceChildren();
    rows=[];
    for(const [i,point] of config.points.entries()){
      const row=document.createElement('fieldset');
      const legend=document.createElement('legend');
      legend.textContent='Ponto '+(i+2);
      row.append(legend);
      const fields=document.createElement('div');
      fields.className='fields';
      const inputs=[];
      for(const [key,label,min,max] of [['x','X',-80,80],['y','Y',-40,40],['z','Z',-80,80],['pause','Pausa (s)',0,60]]){
        const wrapper=field(label,point[key],min,max,value=>{
          const points=selected.components.path.points.map((entry,j)=>i===j?{...entry,[key]:value}:entry);
          patch({points});
        });
        inputs.push([key,wrapper.querySelector('input')]);
        fields.append(wrapper);
      }
      rows.push(inputs);
      row.append(fields);
      const controls=document.createElement('div');
      controls.className='path-point-buttons';
      const move=delta=>{
        const points=selected.components.path.points.slice();
        [points[i],points[i+delta]]=[points[i+delta],points[i]];
        patch({points});
      };
      const up=button('Subir ponto',()=>move(-1)),down=button('Descer ponto',()=>move(1));
      up.disabled=i===0;
      down.disabled=i===config.points.length-1;
      const remove=button('Remover',()=>patch({points:selected.components.path.points.filter((_,j)=>j!==i)}));
      remove.disabled=config.points.length===1;
      controls.append(up,down,remove);
      row.append(controls);
      list.append(row);
    }
  }
  function patch(data){
    if(selected?.components?.path)change({...selected.components.path,...data});
  }
  $('path-enabled').onchange=event=>change(event.currentTarget.checked?structuredClone(defaultPath):null);
  $('path-speed').onchange=event=>patch({speed:Math.max(.2,Math.min(20,event.currentTarget.valueAsNumber||defaultPath.speed))});
  $('path-start-pause').onchange=event=>patch({startPause:Math.max(0,Math.min(60,event.currentTarget.valueAsNumber||0))});
  $('path-repeat').onchange=event=>patch({repeat:event.currentTarget.value});
  $('path-add-point').onclick=()=>{
    const points=selected?.components?.path?.points;
    if(!points || points.length>=maxPathPoints)return;
    const previous=points.at(-1);
    patch({points:[...points,{...previous,x:Math.min(80,previous.x+2)}]});
  };
  return {show,preview};
}
