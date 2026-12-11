import * as T from 'three';

const forward=new T.Vector3(0,0,1);

export function createSpotlightGuide(){
  const guide=new T.Group();
  guide.name='Guia do feixe';
  guide.visible=false;
  guide.renderOrder=24;
  const direction=new T.Vector3();
  const lines=[];
  const segments=32;
  for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
    const rim=[Math.cos(a),Math.sin(a),1];
    lines.push(...rim,Math.cos(b),Math.sin(b),1);
    if(i%8===0)lines.push(0,0,0,...rim);
  }
  lines.push(0,0,0,0,0,1);
  const outline=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3));
  const far=new T.LineSegments(outline,new T.LineBasicMaterial({
    color:'#ffe18c',transparent:true,opacity:.45,depthTest:false,depthWrite:false
  }));
  const near=new T.LineSegments(outline,new T.LineBasicMaterial({
    color:'#fff3a8',depthTest:false,depthWrite:false
  }));
  const arrowGeometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
    0,0,0,0,0,1,
    0,0,1,-.15,0,.77, 0,0,1,.15,0,.77,
    0,0,1,0,-.15,.77, 0,0,1,0,.15,.77
  ],3));
  const arrow=new T.LineSegments(arrowGeometry,near.material);
  for(const line of [far,near,arrow]){
    line.frustumCulled=false;
    line.renderOrder=24;
    guide.add(line);
  }
  return {
    guide,
    update(origin,target,angle,range){
      guide.visible=true;
      guide.position.copy(origin);
      direction.subVectors(target,origin).normalize();
      guide.quaternion.setFromUnitVectors(forward,direction);
      const slope=Math.tan(angle),nearReach=Math.min(range,.6);
      far.scale.set(range*slope,range*slope,range);
      near.visible=nearReach<range;
      near.scale.set(nearReach*slope,nearReach*slope,nearReach);
      arrow.scale.setScalar(nearReach);
    },
    dispose(){
      guide.removeFromParent();
      outline.dispose();
      arrowGeometry.dispose();
      far.material.dispose();
      near.material.dispose();
    }
  };
}
