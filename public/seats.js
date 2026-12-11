export const maxSeats=8;
export const defaultSeats=[
  {role:'driver',x:0,y:1.05,z:0},
  {role:'passenger',x:.65,y:1.05,z:0}
];

export function objectSeats(object){
  const {seats,vehicle}=object.components ?? {};
  const configured=seats ?? (vehicle?[{role:'driver',x:0,y:vehicle.seatHeight,z:0}]:[]);
  if(object.assetId!=='utility-van')return configured;

  // The van faces local +Z, so local +X is the driver's left.
  const index=configured.findIndex(seat=>seat.role==='driver');
  const driver=configured[index];
  if(!driver || driver.x>0)return configured;
  const leftX=driver.x===0 ? .4 : -driver.x;
  const beside=configured.findIndex(seat=>seat.role==='passenger' &&
    Math.abs(seat.z-driver.z)<.01 && Math.abs(seat.x-leftX)<.01);
  return configured.map((seat,i)=>i===index ? {...seat,x:leftX} :
    i===beside ? {...seat,x:driver.x<0?driver.x:-leftX} : seat);
}

export function freeSeat(seats,occupants=[]){
  const driver=seats.findIndex((seat,index)=>seat.role==='driver' && !occupants[index]);
  return driver>=0 ? driver : seats.findIndex((seat,index)=>!occupants[index]);
}

export function seatPosition(seat,x,y,z,yaw){
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  return [x+seat.x*cos+seat.z*sin,y+seat.y,z-seat.x*sin+seat.z*cos];
}
