import {Box3,Vector3} from 'three';

const unitBox=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5));

export function modelCollisionBoxes(mesh,mode,boxes=[]) {
  const separate=mode==='parts';
  const count=separate?mesh.children.length:1;
  boxes.length=count;
  for(let i=0;i<count;i++){
    boxes[i]??=new Box3();
    if(separate)boxes[i].copy(mesh.children[i].geometry?.boundingBox??unitBox).applyMatrix4(mesh.children[i].matrixWorld);
    else{
      boxes[i].makeEmpty();
      const part=new Box3();
      for(const child of mesh.children)boxes[i].union(part.copy(child.geometry?.boundingBox??unitBox).applyMatrix4(child.matrixWorld));
    }
  }
  return boxes;
}
