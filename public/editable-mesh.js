import * as T from 'three';

// Weld seams and separate normals before editing a primitive.
export function topology(geometry){
  const vertices=[],faces=[],lookup=new Map(),pos=geometry.attributes.position;
  function index(i){
    const v=new T.Vector3().fromBufferAttribute(pos,geometry.index?.getX(i)??i).toArray().map(n=>Math.round(n*1e6)/1e6);
    const key=v.join(',');
    if(!lookup.has(key))lookup.set(key,vertices.push(v)-1);
    return lookup.get(key);
  }
  const quad=geometry instanceof T.BoxGeometry;
  const sourceFaces=[];
  for(let i=0;i<(geometry.index?.count??pos.count);i+=quad?6:3){
    const indices=(quad?[0,1,4,2]:[0,1,2]).map(offset=>index(i+offset));
    sourceFaces[i/3]=faces.length;
    if(quad)sourceFaces[i/3+1]=faces.length;
    if(new Set(indices).size===indices.length)faces.push({indices});
  }
  return Object.defineProperty({vertices,faces},'sourceFaces',{value:sourceFaces});
}

export function meshGeometry(data,color){
  const geometry=new T.BufferGeometry(),positions=[],colors=[],faceMap=[];
  data.faces.forEach(({indices,color:paint},index)=>{
    const rgb=new T.Color(paint??color).toArray();
    for(let j=2;j<indices.length;j++){
      for(const i of [indices[0],indices[j-1],indices[j]]){
        positions.push(...data.vertices[i]);
        colors.push(...rgb);
      }
      faceMap.push(index);
    }
  });
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.userData={editable:true,faceMap};
  return geometry;
}

export function extrude(data,index,matrix,distance){
  const face=data.faces[index],base=face.indices;
  if(!distance || data.vertices.length+base.length>512 || data.faces.length+base.length>1024)return false;
  const points=base.map(i=>new T.Vector3(...data.vertices[i]).applyMatrix4(matrix));
  const delta=T.Triangle.getNormal(...points.slice(0,3),new T.Vector3()).multiplyScalar(distance);
  if(!delta.lengthSq())return false;
  const inverse=matrix.clone().invert();
  const cap=points.map(p=>p.add(delta).applyMatrix4(inverse).toArray());
  if(cap.flat().some(n=>!Number.isFinite(n)||Math.abs(n)>12))return false;
  face.indices=cap.map(v=>data.vertices.push(v)-1);
  base.forEach((i,j)=>{
    const k=(j+1)%base.length;
    data.faces.push({...face,indices:[i,base[k],face.indices[k],face.indices[j]]});
  });
  return true;
}
