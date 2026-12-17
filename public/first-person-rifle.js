import * as T from 'three';

// Camera-local viewmodel. Does not participate in world collision or aiming.
export function createRifle(camera){
  const model=new T.Group();
  camera.add(model);
  model.visible=false;
  const dark=0x172234,metal=0x435467,trim=0x81a0aa,paint=0xf19a2f,glove=0x273747;
  const geo=new T.BoxGeometry();
  const materials=new Map();
  function block(color,x,y,z,w,h,d){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.58}));
    const part=new T.Mesh(geo,materials.get(color));
    part.scale.set(w,h,d);
    part.position.set(x,y,z);
    model.add(part);
    return part;
  }
  block(dark,0,0,0,.074,.094,.34);
  block(metal,0,.014,.021,.079,.054,.25);
  block(paint,0,.029,.04,.081,.012,.21);
  block(dark,0,-.002,-.21,.058,.065,.18);
  block(metal,0,.004,-.34,.026,.027,.13);
  block(dark,0,.004,-.414,.039,.039,.067);
  block(paint,0,.004,-.393,.04,.04,.012);
  for(let i=0;i<9;i++)block(metal,0,.004,-.29+i*.018,.062,.072,.009);
  for(let i=0;i<18;i++)block(dark,0,.05,-.113+i*.015,.052,.008,.009);
  block(dark,0,.06,.01,.074,.018,.072);
  for(const s of [-1,1]){
    block(dark,s*.031,.087,.01,.011,.047,.043);
    block(trim,s*.031,.085,.032,.009,.025,.003);
    block(metal,s*.015,.049,-.272,.009,.034,.016);
  }
  block(dark,0,.114,.01,.072,.012,.043);
  block(paint,0,.057,-.267,.006,.016,.01);
  block(dark,-.04,0,.01,.006,.026,.085);
  block(trim,-.044,0,.016,.003,.009,.04);
  block(dark,0,-.09,-.05,.048,.14,.063).rotation.x=.21;
  block(glove,-.12,-.085,-.105,.079,.086,.34).rotation.set(.43,-.65,0);
  block(glove,-.034,-.048,-.213,.066,.067,.113);
  for(let i=0;i<4;i++)block(0x594c43,-.045,-.023,-.251+i*.023,.037,.046,.019);
  block(glove,.019,-.084,.091,.097,.1,.11);
  const flash=new T.Mesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:0xffdf81}));
  flash.position.set(0,0,-.49);
  flash.scale.set(.05,.055,.1);
  model.add(flash);
  return (active,now,lastShot,reloadUntil,moving)=>{
    model.visible=active;
    if(!active)return;
    const recoil=Math.max(0,1-(now-lastShot)/119);
    const reload=Math.sin(Math.PI*Math.min(1,Math.max(0,(reloadUntil-now)/1800)));
    const sway=moving?Math.sin(now*.012)*.005:0;
    model.position.set(.145*Math.min(1,camera.aspect)+sway,-.145+Math.sin(now*.003)*.002+Math.abs(sway)-reload*.075,-.41+recoil*.026);
    model.rotation.set(.052+.065*recoil,.205,-.06+reload*.88);
    flash.visible=now-lastShot<55;
    flash.rotation.z=now*.04;
  };
}
