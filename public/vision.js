import * as T from 'three';

export const defaultVision={range:12,angle:110};
const eye=new T.Vector3(),direction=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray();

export function seesPlayer(position,yaw,target,{range,angle},obstacles,ignored=[]){
  const x=target.x-position.x,z=target.z-position.z;
  const horizontal=Math.hypot(x,z);
  if(horizontal>range)return false;
  if(horizontal>1e-5 && (Math.sin(yaw)*x+Math.cos(yaw)*z)/horizontal<Math.cos(T.MathUtils.degToRad(angle/2)))return false;
  eye.set(position.x,position.y+.94,position.z);
  direction.set(x,target.y+.24-eye.y,z);
  const distance=direction.length();
  if(distance>range)return false;
  if(distance<1e-5)return true;
  ray.set(eye,direction.multiplyScalar(1/distance));
  return !obstacles.some(box=>!ignored.includes(box) && ray.intersectBox(box,hit)!==null &&
    hit.distanceToSquared(eye)<distance*distance-1e-5);
}
