import { weaponById } from './weapons.js';

export const defaultPlayerSettings = Object.freeze({enabled:true,weapon:null,friendlyFire:false,health:100,speed:5.4,jumpHeight:1.4,jumpDuration:.8,maxJumps:1,camera:'both',punchDamage:24,punchRange:1});
export const defaultObjectHealth = Object.freeze({health:100,hide:true,multiplier:1,damage:{}});

export function damageObject(states,object,weaponId) {
  const config = object.components?.health;
  const weapon = weaponById(weaponId);
  if (!config || !weapon) return null;
  return damageObjectByAmount(states,object,weapon.configuredDamage ?? config.damage?.[weapon.base ?? weaponId] ?? weapon.damage);
}

export function damageObjectByAmount(states,object,damage) {
  const config = object.components?.health;
  if (!config) return null;
  const previous = states.get(object.id) ?? config.health;
  if (!previous || !damage) return null;
  const health = Math.max(0,Math.round((previous-damage*(config.multiplier ?? 1))*100)/100);
  if (health===previous) return null;
  states.set(object.id,health);
  return {health,max:config.health,hide:config.hide};
}
