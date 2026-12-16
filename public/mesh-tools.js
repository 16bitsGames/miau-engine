import * as T from 'three';
import {topology,meshGeometry,extrude} from './editable-mesh.js';

const $=id=>document.getElementById(id);
export function meshTools(scene,transform,edit,reselect){
  const pivot=new T.Object3D(),wire=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x182335}));
  const dots=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:6,sizeAttenuation:false,color:0xffffff}));
  const highlight=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:10,sizeAttenuation:false,color:0xffad23,depthTest:false}));
  const fill=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.42,color:0xffac22,side:T.DoubleSide,depthWrite:false}));
  highlight.renderOrder=5;
  for(const o of [wire,dots,highlight,fill]){
    o.visible=false;
    scene.add(o);
  }
  scene.add(pivot);
  const buttons=document.querySelectorAll('[data-mesh-mode]');
  let mode='object',part,mesh,data,indices=[],face=-1,start;
  function change(next){
    mode=next;
    for(const tool of document.querySelectorAll('[data-generated-mode]')){
      tool.disabled=mode==='vertex' && tool.dataset.generatedMode!=='translate';
      if(mode==='vertex' && !tool.disabled)tool.click();
    }
    reset();
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.meshMode===next));
  }
  function reset(){
    indices=[];face=-1;start=null;
    for(const o of [wire,dots,highlight,fill])o.visible=false;
    $('mesh-options').hidden=true;
    $('mesh-face-tools').hidden=true;
  }
  for(const b of buttons)b.onclick=()=>{change(b.dataset.meshMode);reselect();};
  $('mesh-snap').onchange=({target})=>{
    transform.setTranslationSnap(target.checked ? .1 : null);
    transform.setRotationSnap(target.checked?Math.PI/12:null);
    transform.setScaleSnap(target.checked ? .1 : null);
  };
  function world(i){return mesh.localToWorld(new T.Vector3(...data.vertices[i]));}
  function draw(o,points){
    o.geometry.dispose();
    o.geometry=new T.BufferGeometry().setFromPoints(points);
    o.visible=points.length>0;
  }
  function edges(ids){return ids.map((i,j)=>[i,ids[(j+1)%ids.length]]);}
  function guides(){
    const points=data.vertices.map((_,i)=>world(i));
    draw(wire,data.faces.flatMap(f=>edges(f.indices).flat().map(i=>points[i])));
    dots.visible=mode==='vertex';
    if(dots.visible)draw(dots,points);
    draw(highlight,indices.map(i=>points[i]));
    fill.visible=false;
    if(mode==='face' && indices.length)draw(fill,(indices.length===4?[0,1,2,0,2,3]:[0,1,2]).map(j=>points[indices[j]]));
  }
  function focus(){
    transform.detach();
    guides();
    $('mesh-info').textContent=indices.length?({vertex:'Vértice',edge:'Aresta',face:'Face'})[mode]+' · '+(mode==='face'?face+1:indices.map(i=>i+1).join(' – ')):'Clique na malha para selecionar.';
    $('mesh-face-tools').hidden=mode!=='face'||!indices.length;
    if(!indices.length)return;
    $('mesh-color').value=data.faces[face].color??part.color;
    pivot.position.copy(indices.reduce((p,i)=>p.add(world(i)),new T.Vector3()).divideScalar(indices.length));
    pivot.rotation.set(0,0,0);
    pivot.scale.setScalar(1);
    transform.attach(pivot);
  }
  $('mesh-color').onchange=e=>edit(()=>{
    data.faces[face].color=e.target.value;
    part.mesh=data;
  });
  $('mesh-extrude').onclick=()=>{
    const depth=$('mesh-depth').valueAsNumber;
    if(!Number.isFinite(depth)||!depth||Math.abs(depth)>12)return $('mesh-depth').focus();
    edit(()=>{
      if(extrude(data,face,mesh.matrixWorld,depth)){
        indices=data.faces[face].indices;
        part.mesh=data;
      }else reset();
    });
    if(!indices.length)$('mesh-info').textContent='Não foi possível extrudar esta face.';
  };
  return {
    clear(){change('object');part=mesh=data=null;},
    bind(p,m){
      if(mode==='object')return false;
      if(p!==part)reset();
      part=p;mesh=m;data=p.mesh??topology(m.geometry);
      $('mesh-options').hidden=false;
      focus();
      return true;
    },
    pick(hit){
      if(mode==='object'||hit.object!==mesh)return;
      face=mesh.geometry.userData.faceMap?.[hit.faceIndex]??data.sourceFaces[hit.faceIndex];
      const ids=data.faces[face]?.indices;
      if(!ids)return;
      const closest=(options,distance)=>options.reduce((a,b)=>distance(a)<=distance(b)?a:b);
      if(mode==='face')indices=ids;
      if(mode==='vertex')indices=[closest(ids,i=>world(i).distanceToSquared(hit.point))];
      if(mode==='edge')indices=closest(edges(ids),([a,b])=>new T.Line3(world(a),world(b)).closestPointToPoint(hit.point,true,new T.Vector3()).distanceToSquared(hit.point));
      focus();
    },
    begin(){
      start=null;
      if(transform.object!==pivot)return;
      pivot.updateMatrixWorld();
      start={inverse:pivot.matrixWorld.clone().invert(),points:indices.map(world)};
    },
    drag(){
      if(transform.object!==pivot)return false;
      if(!start)return true;
      pivot.updateMatrixWorld();
      const delta=pivot.matrixWorld.clone().multiply(start.inverse);
      indices.forEach((i,j)=>{
        data.vertices[i]=mesh.worldToLocal(start.points[j].clone().applyMatrix4(delta)).clampScalar(-12,12).toArray();
      });
      part.mesh=data;
      if(mesh.geometry.userData.editable)mesh.geometry.dispose();
      mesh.geometry=meshGeometry(data,part.color);
      mesh.material.vertexColors=true;
      mesh.material.color.set(0xffffff);
      mesh.material.side=T.DoubleSide;
      mesh.material.needsUpdate=true;
      guides();
      return true;
    }
  };
}
