export const defaultWater=Object.freeze({depth:3,speed:3.2,direction:0,strength:0});

// Zero degrees follows the object's positive Z axis; 90 degrees follows its positive X axis.
export function waterCurrent(water,yaw=0){
  const angle=(water.direction ?? 0)*Math.PI/180+yaw;
  const strength=water.strength ?? 0;
  return {x:Math.sin(angle)*strength,z:Math.cos(angle)*strength};
}
