import { canonicalWeaponId,setWeapon,weaponById } from './weapons.js';

export function createPlayerProgress(weapon=null,objectivesActive=true) {
  const progress = {items:new Map(),equippedItem:null,objectivesActive,points:0,scoring:false,stage:0};
  setWeapon(progress,weapon);
  return progress;
}

export function updatePlayerProgress(progress,action,objectives=[]) {
  if (action.action==='equipWeapon' || action.action==='unequipWeapon') {
    if (action.action==='equipWeapon' && !weaponById(action.weapon)) return false;
    const next = action.action==='equipWeapon' ? canonicalWeaponId(action.weapon) : null;
    if (progress.weapon===next) return false;
    setWeapon(progress,next);
    return true;
  }
  if(action.action==='startObjectives'){
    if(!objectives.length || progress.objectivesActive)return false;
    progress.objectivesActive=true;
    return true;
  }
  if (action.action==='completeMission') {
    if (!progress.objectivesActive || progress.stage>=objectives.length) return false;
    progress.stage = objectives.length;
    return true;
  }
  if (action.action==='completeObjective') {
    if(progress.objectivesActive===false)return false;
    if (objectives[progress.stage]?.id!==action.target) return false;
    progress.stage++;
    return true;
  }
  if (action.action==='addScore') {
    progress.points = Math.max(-1000000,Math.min(1000000,progress.points+action.amount));
    progress.scoring = true;
    return true;
  }
  if (action.action!=='giveItem' && action.action!=='removeItem') return undefined;
  const previous = progress.items.get(action.item) ?? 0;
  if (action.action==='removeItem') {
    if (previous<action.amount) return false;
    if (previous===action.amount) {
      progress.items.delete(action.item);
      if(progress.equippedItem===action.item)progress.equippedItem=null;
    }
    else progress.items.set(action.item,previous-action.amount);
    return true;
  }
  if (previous===999 || (!previous && progress.items.size>=100)) return false;
  progress.items.set(action.item,Math.min(999,previous+action.amount));
  return true;
}
