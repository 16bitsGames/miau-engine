export const maxStepHeight = .35;

function overlapsFootprint(box,x,z,radius) {
  return x+radius>box.min.x && x-radius<box.max.x && z+radius>box.min.z && z-radius<box.max.z;
}

export function overlapsCharacter(box,x,z,feet,height,radius) {
  return overlapsFootprint(box,x,z,radius) && feet+height>box.min.y && feet<box.max.y-.03;
}

// Test the obstacle top and the space the character needs as it rises.
export function stepOnto(solids,position,x,z,feet,maxFeet,height,radius) {
  let top = feet;
  for (const box of solids) {
    if (overlapsCharacter(box,x,z,feet,height,radius)) top = Math.max(top,box.max.y);
  }
  if (top<=feet || top>maxFeet+1e-6) return undefined;
  if (solids.some(box=>overlapsCharacter(box,x,z,top,height,radius) ||
      (overlapsFootprint(box,position.x,position.z,radius) &&
      box.min.y>=feet+height && box.min.y<top+height))) return undefined;
  return top;
}

export function walkingHeight(solids,position,x,z,floor,height,radius) {
  // Preserve authored elevation and look for support below the current feet.
  const limit = Math.max(floor,position.y);
  let feet = floor;
  for (const box of solids) {
    if (box.max.y<=limit+1e-6 && overlapsFootprint(box,x,z,radius)) feet = Math.max(feet,box.max.y);
  }
  if (!solids.some(box=>overlapsCharacter(box,x,z,feet,height,radius))) return feet;
  return stepOnto(solids,position,x,z,feet,limit+maxStepHeight,height,radius);
}
