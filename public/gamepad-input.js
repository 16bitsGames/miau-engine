const deadZone = .18;
const buttons = {
  jump:0,crouch:1,interact:2,inventory:3,run:4,attack:7,menu:9,camera:11,
  up:12,down:13,left:14,right:15
};

function stick(x=0,y=0) {
  const length = Math.hypot(x,y);
  if (length<=deadZone) return [0,0];
  const strength = (Math.min(length,1)-deadZone)/(1-deadZone);
  return [x/length*strength,y/length*strength];
}

function browserGamepads() {
  try {
    return navigator.getGamepads?.() ?? [];
  } catch {
    return [];
  }
}

export function createGamepadInput(getPads = browserGamepads) {
  let index, previous = {};
  return {
    sample(active) {
      const pads = Array.from(getPads()).filter(pad=>pad?.connected && pad.mapping==='standard');
      const pad = pads.find(candidate=>candidate.index===index) ?? pads[0];
      if (!pad) {
        index = undefined;
        previous = {};
        return null;
      }
      if (index!==pad.index) previous = {};
      index = pad.index;
      const held = {}, justPressed = {};
      for (const [action,number] of Object.entries(buttons)) {
        const button = pad.buttons[number];
        held[action] = Boolean(button?.pressed || button?.value>.35);
        justPressed[action] = active && held[action] && !previous[action];
      }
      previous = held;
      if (!active) return null;
      const [x,y] = stick(pad.axes[0],pad.axes[1]);
      const [lookX,lookY] = stick(pad.axes[2],pad.axes[3]);
      return {x,y,lookX,lookY,held,justPressed};
    }
  };
}

export function navigateGameDialog(dialog,pressed) {
  if (pressed.crouch || pressed.menu || (dialog.id==='inventory-dialog' && pressed.inventory)) {
    dialog.close();
    return;
  }
  const controls = [...dialog.querySelectorAll('button:not(:disabled),a[href],select:not(:disabled)')]
    .filter(control=>control.getClientRects().length);
  if (!controls.length) return;
  const current = document.activeElement;
  if (current?.tagName==='SELECT' && current.size>1 && (pressed.up || pressed.down)) {
    current.selectedIndex = Math.max(0,Math.min(current.options.length-1,current.selectedIndex+(pressed.down ? 1 : -1)));
    current.dispatchEvent(new Event('change',{bubbles:true}));
    return;
  }
  const index = controls.indexOf(current);
  if (pressed.up || pressed.left || pressed.down || pressed.right) {
    const step = pressed.up || pressed.left ? -1 : 1;
    controls[index<0 ? 0 : (index+step+controls.length)%controls.length].focus();
  } else if (pressed.jump) {
    if (index<0) controls[0].focus();
    else if (current.tagName==='SELECT') controls[(index+1)%controls.length].focus();
    else current.click();
  }
}
