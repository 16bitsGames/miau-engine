export const effectSwitches = {
  lightOn:{component:'light',enabled:true},
  lightOff:{component:'light',enabled:false},
  particlesOn:{component:'particles',enabled:true},
  particlesOff:{component:'particles',enabled:false},
  flashlightOn:{component:'flashlight',enabled:true},
  flashlightOff:{component:'flashlight',enabled:false}
};

export function initialDisabledEffects(objects){
  return {
    light:new Set(objects.filter(object=>object.components?.light?.startsOff).map(object=>object.id)),
    particles:new Set(objects.filter(object=>object.components?.particles?.startsOff).map(object=>object.id))
  };
}

export function setEffectEnabled(disabled,id,enabled){
  if(enabled)return disabled.delete(id);
  if(disabled.has(id))return false;
  disabled.add(id);
  return true;
}
