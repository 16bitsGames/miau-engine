export const weapons = Object.freeze({
  pistol:Object.freeze({name:'Pistola',capacity:6,reload:1000,cooldown:300,damage:24,range:28,length:.24,color:'#ffe499',sound:'chime',speed:90}),
  machine:Object.freeze({name:'Metralhadora',capacity:30,reload:1800,cooldown:105,damage:9,range:30,length:.41,color:'#2ae3b2',sound:'pickup',speed:110,automatic:true}),
  shotgun:Object.freeze({name:'Espingarda',capacity:12,reload:2400,cooldown:720,damage:42,range:15,length:.55,color:'#ff9e61',sound:'alert',speed:72,pellets:5}),
  bazooka:Object.freeze({name:'Bazuca',capacity:1,reload:2700,cooldown:850,damage:95,range:40,length:.68,color:'#f477ee',sound:'alert',speed:30,blastRadius:3.5})
});

const weaponCopies = new Map();
export function registerWeaponCopy({id,name,base,capacity,reload,damage,archived=false,canArchive=false}) {
  const original = weapons[base];
  weaponCopies.set(id,{...original,name,base,capacity,reload,damage:damage ?? original.damage,configuredDamage:damage,archived,canArchive});
}
export function weaponEntries(currentId) {
  return [...Object.entries(weapons),...[...weaponCopies].filter(([id,weapon])=>!weapon.archived || id===currentId)];
}

const legacy = {pulse:'pistol',prism:'shotgun',nova:'bazooka'};
export function canonicalWeaponId(id) {
  return Object.hasOwn(legacy,id) ? legacy[id] : id;
}
export function weaponById(id) {
  const key = canonicalWeaponId(id);
  return Object.hasOwn(weapons,key) ? weapons[key] : weaponCopies.get(key);
}
export function normalizeWeaponDamage(damage) {
  if (!damage || typeof damage!=='object' || Array.isArray(damage)) return damage;
  const next = {...damage};
  for (const [from,to] of Object.entries(legacy)) {
    if (Object.hasOwn(next,from)) { next[to] ??= next[from]; delete next[from]; }
  }
  return next;
}
export function normalizeWeaponScene(scene) {
  for (const rules of [scene.sceneRules,scene.playerRules,...scene.objects.map(object=>object.eventRules)]) {
    for (const rule of rules ?? []) {
      for (const action of rule.actions) {
        if (action.action==='equipWeapon') action.weapon = canonicalWeaponId(action.weapon);
      }
    }
  }
  if (scene.playerSettings) scene.playerSettings.weapon = canonicalWeaponId(scene.playerSettings.weapon);
  for (const object of scene.objects) {
    if (object.components?.health) object.components.health.damage = normalizeWeaponDamage(object.components.health.damage);
  }
  return scene;
}
export function setWeapon(progress,id) {
  progress.weapon = canonicalWeaponId(id);
  progress.ammo = weaponById(id)?.capacity ?? 0;
  progress.reloadUntil = 0;
  progress.nextShot = 0;
}
export function refreshWeapon(progress,now) {
  if (!progress.reloadUntil || now<progress.reloadUntil) return false;
  progress.ammo = weaponById(progress.weapon)?.capacity ?? 0;
  progress.reloadUntil = 0;
  return true;
}
export function spendShot(progress,now) {
  const weapon = weaponById(progress.weapon);
  if (!weapon) return false;
  refreshWeapon(progress,now);
  if (!progress.ammo || now<progress.nextShot) return false;
  progress.ammo--;
  progress.nextShot = now+weapon.cooldown;
  if (!progress.ammo) progress.reloadUntil = now+weapon.reload;
  return true;
}
