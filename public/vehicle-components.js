export const defaultVehicle = Object.freeze({driveMode:'manual',maxSpeed:16,acceleration:10,steering:2,seatHeight:1.05,trackWidth:0,botSpeed:0});
export const defaultRaceGate = Object.freeze({order:1,finish:false,laps:1,radius:2,vehicleOnly:true,countdown:3});

export function raceRoute(objects) {
  const gates=objects.filter(object=>object.components?.raceGate)
    .sort((a,b)=>a.components.raceGate.order-b.components.raceGate.order);
  if (!gates.length) return [];
  if (!gates.every((gate,i)=>gate.components.raceGate.order===i+1 && gate.components.raceGate.finish===(i===gates.length-1))) return null;
  return gates;
}
