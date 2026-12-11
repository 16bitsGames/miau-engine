import * as T from 'three';
import { starter } from './catalog.js';
import { colliderBounds } from './room-pursuit.js';

const builtins = new Map(starter.map(asset=>[asset.id,asset]));

export function setupRoomEffects(room,world) {
  const assets = new Map((world.assetDefinitions ?? []).map(asset=>[asset.id,asset]));
  const entries = [];
  for (const object of room.objects.values()) {
    if (!['hazard','collect','goal','monster-spawn'].includes(object.behavior) &&
        !object.components?.damageOnTouch && !object.components?.healOnTouch && !object.components?.checkpoint) continue;
    const asset = object.behavior==='monster-spawn' ? undefined : builtins.get(object.assetId) ?? assets.get(object.assetId);
    entries.push({object,asset,bounds:object.vectorId ? room.sources.get(object.id).bounds : colliderBounds(object,asset)});
  }
  const playerBox = new T.Box3();
  const movedBox = new T.Box3();
  const shift = new T.Vector3();

  function worldChanged() {
    room.revision++;
    room.dirty = true;
  }

  function applyEffects(peer,clock,actors) {
    if (!peer.state || !peer.canAct()) return;
    const [x,y,z] = peer.state.position;
    if (y< -12) {
      peer.health = 0;
      room.playerEvent('death',peer);
      room.dirty = true;
      return;
    }
    const h = peer.state.pose.halfHeight, radius = .285;
    playerBox.min.set(x-radius,y-h-.015,z-radius);
    playerBox.max.set(x+radius,y+h+.015,z+radius);
    const touching = [];
    for (const entry of entries) {
      const {object,bounds} = entry;
      const id = object.id;
      if (room.disabled.has(id) || room.consumed.has(id) || peer.pickups.has(id) ||
          (room.collected.has(id) && !object.components?.healOnTouch)) continue;
      const actor = actors.get(id);
      if (object.behavior==='monster-spawn' && !actor) continue;
      if (actor) {
        shift.set(actor.position[0]-object.x,actor.position[1]-object.y,actor.position[2]-object.z);
        if (bounds.some(box=>movedBox.copy(box).translate(shift).intersectsBox(playerBox))) touching.push(entry);
      } else if (bounds.some(box=>box.intersectsBox(playerBox))) touching.push(entry);
    }
    for (const {object} of touching) {
      const damage = object.behavior==='monster-spawn' || object.behavior==='hazard'
        ? {amount:peer.maxHealth,interval:1} : object.components?.damageOnTouch;
      if (!damage || (object.components?.pursue && (object.components.pursue.vision || object.components.path) && !actors.get(object.id)?.alerted) || clock<(peer.damageCooldowns.get(object.id) ?? 0)) continue;
      peer.damageCooldowns.set(object.id,clock+damage.interval);
      room.applyDamage(peer,damage.amount,true);
      if (!peer.health || performance.now()<(peer.teleportUntil ?? 0)) return;
    }
    const contacts = new Set();
    const reached = touching.find(({object})=>object.components?.checkpoint);
    if (reached && peer.checkpoint?.id!==reached.object.id) {
      peer.checkpoint = {id:reached.object.id,position:[x,y-h+.62,z]};
      room.dirty = true;
    }
    for (const {object} of touching) {
      const healing = object.components?.healOnTouch;
      if (healing && !room.consumed.has(object.id)) {
        if (peer.healingContacts.has(object.id)) contacts.add(object.id);
        else if (peer.health<peer.maxHealth) {
          peer.health = Math.min(peer.maxHealth,peer.health+healing.amount);
          room.dirty = true;
          contacts.add(object.id);
          if (healing.consume && !object.components?.inventoryPickup) {
            room.consumed.add(object.id);
            worldChanged();
          }
        }
      }
      if (object.components?.pursue || object.features?.pursue) continue;
      if (object.behavior==='collect') {
        if (room.consumed.has(object.id) && !room.collected.has(object.id)) {
          room.collected.add(object.id);
          worldChanged();
        } else room.collect(peer,object);
      }
      if (object.behavior==='goal' && !room.objectives.length) {
        peer.won = true;
        room.dirty = true;
      }
    }
    peer.healingContacts = contacts;
  }

  return clock=>{
    const actors = new Map(room.pursuit.snapshot().map(actor=>[actor.id,actor]));
    for (const peer of room.peers.values()) applyEffects(peer,clock,actors);
  };
}