import * as T from 'three';
import { punchImpactMs,punchDurationMs } from './punch-hit.js';
import { normalizeAccessories,mountIndices } from './accessory-blueprint.js';
import {attachAccessoryEffects,disposeAccessoryEffects} from './accessory-effects.js';
import { accessoryPart,accessoryRoot } from './accessory-mesh.js';
import { accessorySlots } from './accessory-slots.js';
import { proportions } from './avatar-proportions.js';
import { weaponById } from './weapons.js';

const storageKey = 'mundo-lab.avatar';
export const defaults = Object.freeze({
  skin:'#bf845e',hairColor:'#36283f',shirt:'#8d79f1',pants:'#35496f',shoes:'#e9eaf8',
  hair:'short',accessory:'none',customAccessories:Object.freeze({}),...Object.fromEntries(Object.keys(accessorySlots).map(field=>[field,'none'])),
  ...Object.fromEntries(Object.keys(proportions).map(field=>[field,1]))
});
const colorFields = ['skin','hairColor','shirt','pants','shoes'];
export function normalizeAppearance(data) {
  const appearance = {...defaults};
  for (const field of colorFields) {
    if (/^#[0-9a-f]{6}$/i.test(data?.[field])) appearance[field] = data[field];
  }
  if (['none','short','curly','long'].includes(data?.hair)) appearance.hair = data.hair;
  for (const [field,{options}] of Object.entries(accessorySlots)) {
    if (Object.hasOwn(options,data?.[field])) appearance[field] = data[field];
    else if (data?.accessory && Object.hasOwn(options,data.accessory)) appearance[field] = data.accessory;
  }
  for (const [field,{min,max}] of Object.entries(proportions)) {
    if (Number.isFinite(data?.[field])) appearance[field] = T.MathUtils.clamp(data[field],min,max);
  }
  appearance.customAccessories = normalizeAccessories(data?.customAccessories);
  return appearance;
}
export function readAppearance() {
  try {
    return normalizeAppearance(JSON.parse(localStorage.getItem(storageKey)));
  } catch {
    return {...defaults};
  }
}
export function saveAppearance(appearance) {
  localStorage.setItem(storageKey,JSON.stringify(normalizeAppearance(appearance)));
}

const box = new T.BoxGeometry(1,1,1);
const round = new T.SphereGeometry(.5,12,8);
function segment(parent,geometry,material,x,y,z,w,h,d) {
  const mesh = new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  parent.add(mesh);
  return mesh;
}

export function makeAvatar(appearance) {
  appearance = normalizeAppearance(appearance);
  const avatar = new T.Group();
  const materials = Object.fromEntries(Object.entries({
    ...Object.fromEntries(colorFields.map(field=>[field,appearance[field]])),
    trim:'#f7e9a2',face:'#241e31',sole:'#25314a',pack:'#45baa9'
  }).map(([key,color])=>{
    const material = new T.MeshStandardMaterial({color,roughness:.72,flatShading:true});
    material.name = key;
    return [key,material];
  }));
  const add = (parent,key,geometry,...placement)=>segment(parent,geometry,materials[key],...placement);
  const torso = new T.Group(), head = new T.Group(), neck = new T.Group();
  avatar.add(torso,neck);
  neck.add(head);
  const anchors = {head:[],back:[],arms:[],legs:[]};
  const anchor = (slot,parent)=>{
    const group = new T.Group();
    parent.add(group);
    anchors[slot].push(group);
    return group;
  };
  const headGear = anchor('head',head), backGear = anchor('back',torso);
  add(torso,'shirt',box,0,.065,0,.43,.41,.27);
  add(torso,'trim',box,0,.17,.14,.12,.048,.014);
  add(head,'skin',round,0,.455,0,.405,.43,.38);
  for (const side of [-1,1]) {
    add(head,'face',round,side*.07,.48,.181,.034,.043,.014);
    add(head,'skin',round,side*.197,.44,0,.06,.088,.068);
  }
  add(head,'face',round,0,.397,.18,.058,.017,.013);
  if (appearance.hair==='short' || appearance.hair==='long') {
    add(head,'hairColor',round,0,.57,-.032,.423,.234,.396);
    add(head,'hairColor',box,-.077,.547,.135,.22,.088,.11).rotation.z=.19;
    if (appearance.hair==='long') {
      add(head,'hairColor',round,0,.407,-.137,.39,.42,.17);
      for (const side of [-1,1]) add(head,'hairColor',round,side*.17,.385,-.034,.12,.31,.19);
    }
  }
  if (appearance.hair==='curly') {
    for (const [x,y,z] of [[0,.63,0],[-.12,.61,.04],[.12,.61,.04],[-.115,.60,-.105],[.115,.60,-.105],[0,.58,.12],[0,.6,-.12]]) {
      add(head,'hairColor',round,x,y,z,.187,.175,.182);
    }
  }
  const limbs = [];
  for (const side of [-1,1]) {
    const arm = new T.Group();
    arm.position.set(side*.259*appearance.torso,.135*(appearance.torso-1)+.21*appearance.torso,0);
    arm.scale.setScalar(appearance.arms);
    add(arm,'shirt',box,0,-.076,0,.13,.167,.17);
    const hand = new T.Group();
    hand.position.y = -.227;
    hand.scale.setScalar(appearance.hands);
    arm.add(hand);
    add(hand,'skin',round,0,0,0,.124,.204,.145);
    avatar.add(arm);
    const leg = new T.Group();
    leg.position.set(side*.114,-.135,0);
    add(leg,'pants',box,0,-.089,0,.194,.18,.218);
    const knee=new T.Group();
    knee.position.y=-.18;
    leg.add(knee);
    add(knee,'pants',box,0,-.089,0,.194,.18,.218);
    leg.scale.y = appearance.legs;
    const foot = new T.Group();
    foot.position.y = -.30;
    foot.scale.set(appearance.feet,appearance.feet,appearance.feet);
    knee.add(foot);
    add(foot,'shoes',box,0,.079,.057,.207,.123,.322);
    add(foot,'sole',box,0,.016,.057,.212,.032,.328);
    avatar.add(leg);
    const armGear = anchor('arms',arm), legGear = anchor('legs',knee);
    legGear.position.y=.18;
    if (!appearance.customAccessories.arms && appearance.armAccessory==='bracers') {
      add(armGear,'sole',box,0,-.18,0,.162,.13,.185);
      add(armGear,'trim',box,0,-.18,.097,.084,.034,.018);
    }
    if (!appearance.customAccessories.legs && appearance.legAccessory==='guards') {
      add(legGear,'sole',box,0,-.238,.105,.16,.20,.075);
      add(legGear,'pack',box,0,-.232,.147,.105,.125,.024);
    }
    limbs.push({arm,leg,knee,side});
  }
  if (!appearance.customAccessories.head && appearance.headAccessory==='cap') {
    add(headGear,'shirt',round,0,.63,0,.467,.188,.441);
    add(headGear,'trim',box,0,.583,.178,.316,.028,.235);
  } else if (!appearance.customAccessories.head && appearance.headAccessory==='glasses') {
    for (const side of [-1,1]) {
      add(headGear,'sole',box,side*.088,.477,.184,.145,.087,.028);
      add(headGear,'pack',box,side*.088,.479,.201,.116,.06,.011);
    }
    add(headGear,'sole',box,0,.484,.191,.052,.022,.031);
  }
  if (!appearance.customAccessories.back && appearance.backAccessory==='backpack') {
    add(backGear,'pack',box,0,.05,-.207,.33,.32,.18);
    add(backGear,'trim',box,0,.105,-.304,.16,.058,.022);
    for (const side of [-1,1]) add(backGear,'pack',box,side*.139,.113,.143,.045,.25,.025);
  }
  torso.scale.setScalar(appearance.torso);
  torso.position.y = .135*(appearance.torso-1);
  head.scale.setScalar(appearance.head);
  const neckHeight = .26;
  neck.position.y = neckHeight+.405*(appearance.torso-1);
  head.position.y = -neckHeight*appearance.head;
  avatar.userData.neck = neck;
  avatar.userData.heightScale = appearance.height;
  avatar.userData.footOffset = .135+.48*appearance.legs;
  avatar.userData.accessoryAnchors = anchors;
  avatar.userData.limbs = limbs;
  avatar.userData.materials = Object.values(materials);
  avatar.userData.shirtMaterial = materials.shirt;
  for (const [slot,accessory] of Object.entries(appearance.customAccessories)) {
    for (const index of mountIndices(slot,accessory.side)) {
      const root = accessoryRoot(slot,index,accessory.side==='both');
      for (const data of accessory.parts) {
        const part = accessoryPart(data);
        root.add(part);
        avatar.userData.materials.push(part.material);
      }
      anchors[slot][index].add(root);
      attachAccessoryEffects(avatar,root,accessory.effects,root.children[accessory.effects?.lightPart ?? 0]);
    }
  }
  return avatar;
}

export const standingHalfHeight = .615;
export const crouchingHalfHeight = .43;
export const deathDuration = .85;

export function locomotionPose(distance,running=false,crouched=false) {
  const phase = distance*2.2;
  return {
    stride:Math.sin(phase)*(crouched ? .24 : running ? .74 : .42),
    lift:Math.sin(phase)**2*(crouched ? .012 : running ? .058 : .026),
    lean:running ? .19 : 0
  };
}

const actionFrames = {
  punch:[
    {time:0},
    {time:.18,turn:-.43,frontArm:.32,backArm:-.95,frontLeg:-.15,backLeg:.24},
    {time:punchImpactMs/1000,turn:.48,tilt:.12,frontArm:-1.56,backArm:-.85,frontLeg:-.19,backLeg:.22},
    {time:.41,turn:.34,tilt:.08,frontArm:-1.47,backArm:-.78},
    {time:punchDurationMs/1000}
  ],
  kick:[
    {time:0},
    {time:.24,turn:-.28,tilt:-.16,frontLeg:-.75,frontArm:.48,backArm:-.68},
    {time:.43,turn:.28,tilt:-.3,frontLeg:-1.46,frontArm:.7,backArm:-1},
    {time:.57,turn:.12,tilt:-.18,frontLeg:-.66,frontArm:.37,backArm:-.66},
    {time:.9}
  ],
  shoot:[
    {time:0},
    {time:.30,turn:.18,frontArm:-1.45,backArm:-1.34,frontReach:-.43,backReach:.39},
    {time:.35,turn:.18,tilt:-.1,frontArm:-1.63,backArm:-1.51,frontReach:-.43,backReach:.39},
    {time:.48,turn:.18,frontArm:-1.45,backArm:-1.34,frontReach:-.43,backReach:.39},
    {time:.88}
  ]
};

export function actionPose(kind,time) {
  const frames = actionFrames[kind];
  if (!frames) return null;
  const next = frames.findIndex(frame=>frame.time>time);
  if (next<=0) return null;
  const from = frames[next-1], to = frames[next];
  const blend = T.MathUtils.smoothstep(time,from.time,to.time);
  const pose = {action:{}};
  for (const field of ['turn','tilt','frontArm','backArm','frontLeg','backLeg','frontReach','backReach']) {
    pose.action[field] = T.MathUtils.lerp(from[field] ?? 0,to[field] ?? 0,blend);
  }
  return pose;
}

export function characterAnimationPose(kind,time) {
  if ((kind==='walk' || kind==='run') && time<2.4) {
    const running = kind==='run';
    return locomotionPose(time*(running ? 8.2 : 5.4),running);
  }
  if (kind==='jump' && time<.8) return {airborne:true,rise:1-2*time/.8,lift:4*time*(.8-time)};
  if (kind==='crouch' && time<1.5) {
    return {crouch:T.MathUtils.smoothstep(time,0,.26)*(1-T.MathUtils.smoothstep(time,1.05,1.5))};
  }
  if (kind==='death' && time<deathDuration+.35) return {death:Math.min(time/deathDuration,1)};
  return actionPose(kind,time);
}

export function tiltAvatarHead(avatar,pitch) {
  avatar.userData.neck.rotation.x = pitch;
}

export function poseAvatar(avatar,{
  stride=0,crouch=0,airborne=false,rise=0,death=0,halfHeight=standingHalfHeight,lift=0,lean=0,swim=false,swimPhase=0,seatPose,action,headPitch=0
}={}) {
  const fall = T.MathUtils.smoothstep(death,0,.64);
  const shrink = 1-.45*T.MathUtils.smoothstep(death,.62,1);
  const visualHeight = T.MathUtils.lerp(standingHalfHeight,crouchingHalfHeight,crouch);
  const tumble = fall*Math.PI*.49;
  avatar.rotation.x = swim ? 1.19+.055*Math.cos(swimPhase*2) : lean+(action?.tilt ?? 0);
  avatar.rotation.y = action?.turn ?? 0;
  avatar.rotation.z = tumble;
  tiltAvatarHead(avatar,headPitch);
  const scaleY = shrink*visualHeight/standingHalfHeight*avatar.userData.heightScale;
  avatar.scale.set(shrink,scaleY,shrink);
  avatar.position.set(-.22*fall,lift+avatar.userData.footOffset*scaleY*Math.cos(tumble)-halfHeight,0);
  if(swim)avatar.position.set(0,-.12,0);
  if(seatPose)avatar.position.set(0,.135*scaleY-.475,0);
  for (const {arm,leg,knee,side} of avatar.userData.limbs) {
    knee.rotation.x=seatPose ? 1.43 : 0;
    if(swim){
      const phase=swimPhase+(side===1?0:Math.PI);
      arm.rotation.set(-Math.PI+phase,.12*side,.27*side);
      leg.rotation.set(.30*Math.sin(phase*2+side*.8),0,.11*side);
      continue;
    }
    arm.rotation.x = seatPose ? (seatPose==='driver'?-.84:-.3) : airborne ? -.95-.44*rise : stride*side-.53*crouch;
    leg.rotation.x = seatPose ? -1.47 : airborne ? side*.29-.34+.25*rise : -stride*side+.31*crouch;
    arm.rotation.z = seatPose ? side*.10 : side*(.16*crouch+.94*fall);
    leg.rotation.z = seatPose ? side*.035 : side*.18*fall;
    if (action) {
      const front = side===1;
      arm.rotation.x += front ? action.frontArm : action.backArm;
      arm.rotation.y = front ? action.frontReach : action.backReach;
      leg.rotation.x += front ? action.frontLeg : action.backLeg;
    } else {
      arm.rotation.y = 0;
    }
  }
}

export function setAvatarWeapon(avatar,id) {
  const current = avatar.userData.equipment;
  if (current?.id===id) return;
  if (current) {
    current.mesh.removeFromParent();
    current.material.dispose();
    delete avatar.userData.equipment;
  }
  const weapon = weaponById(id);
  if (!weapon) return;
  const hand = avatar.userData.limbs.find(limb=>limb.side===1).arm;
  const material = new T.MeshStandardMaterial({color:weapon.color,emissive:weapon.color,emissiveIntensity:.3});
  const mesh = new T.Group();
  mesh.position.set(0,-.29,.05);
  hand.add(mesh);
  const base = weapon.base ?? id;
  const width = base==='bazooka' ? .19 : base==='shotgun' ? .127 : .086;
  segment(mesh,box,material,0,-weapon.length*.40,0,width,weapon.length,.105);
  if (base==='pistol') segment(mesh,box,material,0,.025,-.072,.069,.10,.14);
  if (base==='machine') segment(mesh,box,material,0,-.08,-.105,.068,.086,.21);
  if (base==='shotgun') {
    for (const x of [-.036,.036]) segment(mesh,box,material,x,-.36,.021,.058,.26,.122);
  }
  if (base==='bazooka') segment(mesh,box,material,0,-.41,0,.23,.13,.2);
  avatar.userData.equipment = {id,mesh,material};
}

export function disposeAvatar(avatar) {
  disposeAccessoryEffects(avatar);
  setAvatarWeapon(avatar,null);
  avatar.removeFromParent();
  for(const g of avatar.userData.modelGeometry??[])g.dispose();
  for (const material of avatar.userData.materials) material.dispose();
}