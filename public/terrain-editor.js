import * as T from 'three';
import {terrainGrid,terrainSize,brushTerrain,terrainPaintGrid,terrainPaintPalette,blankTerrainPaint,paintTerrain} from './terrain.js';

export function terrainEditor({scene,canvas,camera,ground,controls,get,set,snapshot,commit,edit,onMode}) {
  const $=id=>document.getElementById(id);
  const ray=new T.Raycaster(), pointer=new T.Vector2();
  const cursor=new T.Mesh(new T.RingGeometry(.96,1.02,48),new T.MeshBasicMaterial({color:'#ceff89',side:T.DoubleSide,depthTest:false}));
  cursor.rotation.x=-Math.PI/2;
  cursor.renderOrder=5;
  cursor.visible=false;
  scene.add(cursor);
  const flatGround=ground.geometry;
  const outsideGround=new T.BufferGeometry();
  const extent=80, edge=terrainSize/2;
  outsideGround.setAttribute('position',new T.Float32BufferAttribute([
    -extent,-extent,0, extent,-extent,0, extent,extent,0, -extent,extent,0,
    -edge,-edge,0, edge,-edge,0, edge,edge,0, -edge,edge,0
  ],3));
  outsideGround.setIndex([0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);
  outsideGround.computeVertexNormals();
  let mesh,texture,active=false,stroke;
  const paintColor=$('terrain-paint-color'), eraser=$('terrain-erase-paint');
  function updateBrushColor(){
    const erasing=eraser.getAttribute('aria-pressed')==='true';
    paintColor.disabled=erasing;
    cursor.material.color.set($('terrain-brush').value==='paint' ? erasing ? '#ffffff' : paintColor.value : '#ceff89');
  }
  paintColor.oninput=updateBrushColor;
  eraser.onclick=()=>{
    eraser.setAttribute('aria-pressed',String(eraser.getAttribute('aria-pressed')!=='true'));
    updateBrushColor();
  };
  function renderPaint(terrain){
    if(!terrain.materials){
      if(mesh.material.map){mesh.material.map=null;mesh.material.needsUpdate=true;}
      mesh.material.color.set(terrain.color);
      return;
    }
    if(!texture){
      texture=new T.DataTexture(new Uint8Array(terrainPaintGrid**2*4),terrainPaintGrid,terrainPaintGrid);
      texture.magFilter=T.LinearFilter;
      texture.minFilter=T.LinearMipmapLinearFilter;
      texture.generateMipmaps=true;
      texture.colorSpace=T.SRGBColorSpace;
    }
    const pixels=texture.image.data;
    const rgb=color=>{
      const value=Number.parseInt(color.slice(1),16);
      return [value>>16,value>>8&255,value&255];
    };
    const palette=terrainPaintPalette.map(({color})=>rgb(color ?? terrain.color));
    const custom=new Map();
    for(let row=0;row<terrainPaintGrid;row++){
      for(let col=0;col<terrainPaintGrid;col++){
        const i=row*terrainPaintGrid+col;
        const offset=((terrainPaintGrid-1-row)*terrainPaintGrid+col)*4;
        const material=terrain.materials[i];
        const legacy=typeof material==='number';
        if(!legacy && !custom.has(material))custom.set(material,rgb(material));
        const shade=legacy?((col*37+row*17+col*row*7)%17)-8:0;
        const [r,g,b]=legacy?palette[material]:custom.get(material);
        pixels[offset]=T.MathUtils.clamp(r+shade,0,255);
        pixels[offset+1]=T.MathUtils.clamp(g+shade,0,255);
        pixels[offset+2]=T.MathUtils.clamp(b+shade,0,255);
        pixels[offset+3]=255;
      }
    }
    texture.needsUpdate=true;
    if(!mesh.material.map){mesh.material.map=texture;mesh.material.needsUpdate=true;}
    mesh.material.color.set('#ffffff');
  }
  function render() {
    const terrain=get();
    ground.geometry=terrain ? outsideGround : flatGround;
    if(!terrain){
      if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh=undefined;}
      return;
    }
    if(!mesh){
      const geometry=new T.PlaneGeometry(terrainSize,terrainSize,terrainGrid-1,terrainGrid-1);
      geometry.rotateX(-Math.PI/2);
      mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({roughness:.95}));
      mesh.receiveShadow=true;
      scene.add(mesh);
    }
    const attribute=mesh.geometry.attributes.position;
    for(let i=0;i<attribute.count;i++)attribute.setY(i,terrain.heights[i]+.005);
    attribute.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
    renderPaint(terrain);
    $('terrain-color').value=terrain.color;
  }
  const blank=()=>Array(terrainGrid**2).fill(0);
  const color=()=>$('terrain-color').value;
  function mode(enabled){
    if(stroke)end();
    active=enabled;
    cursor.visible=false;
    $('terrain-tool').setAttribute('aria-pressed',String(active));
    $('terrain-controls').hidden=!active;
    onMode(active);
  }
  function point(event) {
    const rect=canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(pointer,camera);
    return ray.intersectObject(mesh ?? ground,false)[0]?.point;
  }
  function brush(event) {
    const hit=point(event);
    cursor.visible=Boolean(hit);
    if(!hit)return;
    const radius=T.MathUtils.clamp(Number($('terrain-radius').value)||6,2,16);
    cursor.position.copy(hit);
    cursor.position.y+=.035;
    cursor.scale.setScalar(radius);
    if(!stroke || stroke.pointer!==event.pointerId || stroke.last?.distanceToSquared(hit)<.28)return;
    const last=stroke.last;
    stroke.last=hit.clone();
    const mode=$('terrain-brush').value;
    if(mode==='paint'){
      const terrain=get(), selected=eraser.getAttribute('aria-pressed')==='true'?0:paintColor.value;
      if(!terrain.materials)terrain.materials=blankTerrainPaint();
      if(last){
        const steps=Math.min(80,Math.max(1,Math.ceil(last.distanceTo(hit)/(radius*.45))));
        for(let i=1;i<=steps;i++){
          const x=T.MathUtils.lerp(last.x,hit.x,i/steps),z=T.MathUtils.lerp(last.z,hit.z,i/steps);
          stroke.changed=paintTerrain(terrain.materials,x,z,radius,selected)||stroke.changed;
        }
      }else stroke.changed=paintTerrain(terrain.materials,hit.x,hit.z,radius,selected)||stroke.changed;
      renderPaint(terrain);
      return;
    }
    const strength=T.MathUtils.clamp(Number($('terrain-strength').value)||.8,.1,3);
    stroke.changed=brushTerrain(get().heights,hit.x,hit.z,radius,strength,mode)||stroke.changed;
    render();
  }
  function end(){
    const {before,pointer,changed}=stroke;
    stroke=undefined;
    controls.enabled=true;
    if(canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
    if(changed)commit(before);
    else{set(before.terrain);render();}
  }
  $('terrain-tool').onclick=()=>mode(!active);
  $('terrain-brush').onchange=()=>{
    const painting=$('terrain-brush').value==='paint';
    $('terrain-paint-field').hidden=!painting;
    eraser.hidden=!painting;
    $('terrain-base-color-field').hidden=painting;
    $('terrain-strength-field').hidden=painting;
    $('terrain-tool-hint').textContent=(painting?'Arraste para pintar.':'Arraste para esculpir.')+' Alt + arrastar gira a câmera.';
    updateBrushColor();
  };
  $('terrain-flat').onclick=()=>edit(()=>{set({...get(),heights:blank(),color:color()});render();});
  $('terrain-color').onchange=()=>edit(()=>{set({...get(),heights:get()?.heights ?? blank(),color:color()});render();});
  canvas.addEventListener('pointerdown',event=>{
    if(!active || event.button!==0 || event.altKey || stroke || !point(event))return;
    event.stopImmediatePropagation();event.preventDefault();
    stroke={before:snapshot(),pointer:event.pointerId,changed:false};
    const terrain=get();
    set({heights:terrain?.heights.slice() ?? blank(),color:color(),materials:terrain?.materials?.slice()});
    controls.enabled=false;
    canvas.setPointerCapture(event.pointerId);
    brush(event);
  },true);
  canvas.addEventListener('pointermove',event=>{if(active && !event.altKey)brush(event);},true);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>{
    if(stroke?.pointer===event.pointerId){event.stopImmediatePropagation();end();}
  },true);
  canvas.addEventListener('pointerleave',()=>{cursor.visible=false;});
  return {render,mode,mesh:()=>mesh,active:()=>active,isSculpting:()=>Boolean(stroke)};
}
