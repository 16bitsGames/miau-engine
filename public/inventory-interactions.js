import {updatePlayerProgress} from './player-progress.js';

export const inventoryActions=['equip','unequip','use','drop','deliver'];
export const maxInventoryDrops=100;
export const inventoryReach=2.15;
export const playerInventoryEvents=['inventoryEquip','inventoryUnequip','inventoryUse','inventoryDrop','inventoryDeliver'];

export function inventoryAction(progress,operation,item){
  if(!(progress.items.get(item)>0))return false;
  if(operation==='equip'){
    if(progress.equippedItem===item)return false;
    progress.equippedItem=item;
    return true;
  }
  if(operation==='unequip'){
    if(progress.equippedItem!==item)return false;
    progress.equippedItem=null;
    return true;
  }
  if(operation==='use')return true;
  if(operation==='drop' || operation==='deliver'){
    return updatePlayerProgress(progress,{action:'removeItem',item,amount:1});
  }
  return false;
}
export const inventoryEventByAction={
  equip:'inventoryEquip',unequip:'inventoryUnequip',use:'inventoryUse',drop:'inventoryDrop',deliver:'inventoryDeliver'
};
export function dropInRange(drop,position){
  const [x,y,z]=position;
  return Math.hypot(x-drop.x,y-drop.y,z-drop.z)<=inventoryReach;
}
