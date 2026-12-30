import './about.js';
import {setupSceneDebug} from './scene-debug.js';
import {characterState,statusPanel} from './character-status.js';
import {setupBadges,catalog as badgeCatalog,setCatalog} from './achievement-ui.js';
import {configureAwards} from './achievements.js';
import {trackDemo,milestone,customAchievement} from './achievements.js';
import {exampleIds,exampleWorld} from './example-rooms.js';
import {createRifle} from './first-person-rifle.js';
import {createScore,effectFiles} from './game-audio.js';
import {maxProjectScenes} from './project-limits.js';
import {objectHealthBars} from './health-bars.js';
import {createSceneCamera} from './scene-camera.js';
import {setupComponentPicker,tweenSlots} from './component-picker.js';
import {createTweens,tweenDefaults,axes as tweenAxes} from './tween.js';
import {t as translate} from './i18n.js';
import {setupGraph} from './graph.js';
import {ensureEventIds,eventName,eventEntries} from './event-flow.js';
import { vectorClipsForObject } from './vector-animation.js';
import { setupEditorSplitters } from './editor-splitters.js';
import { tweenBounds, vectorColliderEntries, vectorEventSources } from './vector-collision.js';
import { vectorWorldOriginX, vectorWorldOriginY, vectorWorldScale } from './vector-graphics.js';
import { setupVectorEditor } from './vector-editor.js';
import { setupVectorStage } from './vector-stage.js';
import {createTouchInput} from './touch-input.js';
import { createGamepadInput, navigateGameDialog } from './gamepad-input.js';
import * as T from 'three';
import {startPool} from './pool.js';
import {isAmber,amberExample} from './amber.js';
import {startAmber} from './amber-view.js';
let amberGame,amberPreview;
function syncAmberEditor(){
  if(!playing&&isAmber(objects))amberPreview??=startAmber(scene,null,null,null,true);
  else{amberPreview?.dispose();amberPreview=null}
}
import {isTennis,tennisExample} from './tennis.js';
import {startTennis} from './tennis-view.js';
import {isFootball,footballExample} from './football.js';
import {startFootball} from './football-view.js';
import {isBasketball,basketballExample} from './basketball.js';
import {startBasketball} from './basketball-view.js';
let sportGame;
let poolGame;
import {bindModel} from './model-rig.js';
import { applyObjectColor,geometries, makeItem,sceneItem } from './item-mesh.js';
import {effectSwitches,initialDisabledEffects,setEffectEnabled} from './effect-switches.js';
import {createParticles,defaultParticles,particlePresets} from './particles.js';
import { modelCollisionBoxes } from './model-collision.js';
import {addAttackClip} from './examples/lumina-attacks.js';
import { createModelPlayback, modelClipKey } from './model-animation.js';
import { setupGeneratedEditor } from './generated-editor.js';
import {accessoryLights} from './accessory-blueprint.js';
import {createSpotlightGuide} from './spotlight-guide.js';
import {defaultPointLight} from './light-settings.js';
import {updateAccessoryEffects} from './accessory-effects.js';
import { setupAccessoryEditor } from './accessory-editor.js';
import { normalizeAccessories } from './accessory-blueprint.js';
import { terrainEditor } from './terrain-editor.js';
import { maxStepHeight,overlapsCharacter,stepOnto } from './character-step.js';
import { terrainHeight } from './terrain.js';
import { createSeatEditor } from './seat-editor.js';
import { freeSeat,objectSeats,seatPosition } from './seats.js';
import { createPathEditor } from './path-editor.js';
import { compilePath,pathArrivals,pathPosition } from './motion-path.js';
import { defaultWater,waterCurrent } from './water.js';
import { createRaceSession } from './race-session.js';
import { renderRace } from './race-ui.js';
import {circuitPanel} from './circuit-panel.js';
import {circuit,circuitStep,driveMode,manualStep} from './circuit.js';
import { defaultVehicle,defaultRaceGate,raceRoute } from './vehicle-components.js';
import { accessorySlots } from './accessory-slots.js';
import { proportions } from './avatar-proportions.js';
import { defaultPlayerSettings,defaultObjectHealth,damageObject,damageObjectByAmount } from './object-health.js';
import { punchHitsPlayer,playerPunchTarget,punchImpactMs,punchDurationMs } from './punch-hit.js';
import { createShotVisuals } from './shot-visuals.js';
import { shotTarget,resolveWeaponShot,blastTargets,shotTravelSeconds } from './shot-target.js';
import { weapons,weaponById,refreshWeapon,spendShot,normalizeWeaponScene,weaponEntries,registerWeaponCopy } from './weapons.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { defaults as defaultAppearance, readAppearance, saveAppearance, normalizeAppearance, makeAvatar, poseAvatar, tiltAvatarHead, locomotionPose, actionPose, characterAnimationPose, setAvatarWeapon, disposeAvatar, standingHalfHeight, crouchingHalfHeight, deathDuration } from './avatar.js';

import { setupDialogueEditor,setupDialoguePlayer } from './dialogue-ui.js';
import { dialogueDistance,dialogueLine,dialoguePresentation,replyAllowed } from './dialogue.js';
import { setupInventoryUI } from './inventory-ui.js';
import { dropInRange,inventoryAction,inventoryEventByAction,inventoryReach,maxInventoryDrops } from './inventory-interactions.js';
import { createPlayerProgress, updatePlayerProgress } from './player-progress.js';
import {defaultVision,seesPlayer} from './vision.js';
import { createEncounters, isEncounterMarker } from './encounters.js';
import { setupSoundLibrary } from './sound-library.js';
import {propertyNumber,readPropertyVariable,applyObjectProperty,objectProperty,validPropertyValue} from './object-properties.js';
import {setupScripts,log as editorLog} from './game-scripts.js';
import { setupEventSheet } from './event-sheet.js';
import { connectRoom } from './multiplayer.js';
import { insideTrigger, activationSpec, zoneRules, matchingDeliveryRule } from './zone-events.js';
import { defaultCategory,fillCategorySelect } from './game-categories.js';
import { readDraft, setupProjectDialogs } from './projects.js';
import { setupModerationUI } from './moderation-ui.js';
import { setupAccountUI } from './account-ui.js';

const $ = id => document.getElementById(id);
const status = message => { $('status').textContent = message; };
async function api(path, body,{method='POST',headers={}}={}) {
  let response;
  try {
    response = await fetch('/api/'+path, body === undefined ? {signal:AbortSignal.timeout(10000)} : {
      method,headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)
    });
  } catch (error) {
    if (error.name==='TimeoutError') throw new Error('O servidor demorou para responder. Recarregue a página para tentar de novo.');
    throw error;
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
function setup(container) {
  const scene = new T.Scene();
  scene.background = new T.Color('#313c58');
  const ambient = new T.HemisphereLight('#f8efff','#a9aec4',2.5);
  scene.add(ambient);
  const sun = new T.DirectionalLight('#fff0cc',2.2);
  sun.position.set(4,11,7);
  scene.add(sun);
  const camera = new T.PerspectiveCamera(48,1,.1,250);
  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  container.append(renderer.domElement);
  function resize() {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth/container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth,container.clientHeight,false);
  }
  new ResizeObserver(resize).observe(container);
  resize();
  return {scene,camera,renderer,resize,ambient,sun};
}
function makeCharacterPiece(appearance=defaultAppearance) {
  const group = new T.Group();
  const model = makeAvatar(appearance);
  poseAvatar(model,{lift:standingHalfHeight});
  group.add(model);
  group.userData.characterModel = model;
  return group;
}
const modelTemplates = new Map();
function loadModel(item) {
  if (!modelTemplates.has(item.id)) {
    const template = fetch(html5Game ? './assets/models/'+encodeURIComponent(item.id)+'.obj' : '/api/models/'+encodeURIComponent(item.id)).then(response=>{
      if (!response.ok) throw new Error('Modelo indisponível.');
      return response.text();
    }).then(text=>{
      const model = new OBJLoader().parse(text);
      const material = new T.MeshStandardMaterial({color:item.color,roughness:.65});
      const materials = new Set();
      model.traverse(child=>{
        if (!child.isMesh) return;
        for (const previous of Array.isArray(child.material) ? child.material : [child.material]) materials.add(previous);
        child.geometry.clearGroups();
        child.material = material;
      });
      for (const previous of materials) previous.dispose();
      model.scale.setScalar(item.model.scale);
      model.position.fromArray(item.model.pivot).multiplyScalar(-item.model.scale);
      return model;
    }).catch(error=>{
      modelTemplates.delete(item.id);
      throw error;
    });
    modelTemplates.set(item.id,template);
  }
  return modelTemplates.get(item.id);
}
const pointLights = new Map();
const modelPlayback=createModelPlayback();
function disposeItem(group) {
  modelPlayback.stop(group);
  particles.remove(group);
  removeObjectLight(group);
  if (group.userData.characterModel) disposeAvatar(group.userData.characterModel);
  group.removeFromParent();
  if(group.userData.threeInstance){
    group.traverse(node=>{if(node.isMesh)node.material.dispose()});
    return;
  }
  group.userData.instanceMaterial?.dispose();
  if (!group.userData.loadedModel) for (const child of group.children) {
    if(child.geometry?.userData.editable)child.geometry.dispose();
    child.material.dispose();
  }
}
const {scene,camera,renderer,ambient,sun,resize:resizeGame} = setup($('viewport'));
const sceneCamera=createSceneCamera(scene);
const cameraOverlay=$('scene-camera-overlay');
let lastOverlay;
function updateCameraOverlay({color='#000000',alpha=0}={}){
  if(lastOverlay?.color===color && lastOverlay.alpha===alpha)return;
  lastOverlay={color,alpha};
  cameraOverlay.hidden=alpha===0;
  cameraOverlay.style.backgroundColor=color;
  cameraOverlay.style.opacity=String(alpha);
}
const particles=createParticles(scene);
const sceneSpotlightGuide=createSpotlightGuide();
scene.add(sceneSpotlightGuide.guide);
const shotVisuals = createShotVisuals(scene);
const fist = new T.Mesh(geometries.box,new T.MeshStandardMaterial({roughness:.8,depthTest:false}));
fist.scale.set(.105,.11,.14);
fist.rotation.z = -.2;
fist.renderOrder = 30;
fist.visible = false;
camera.add(fist);
const drawRifle=createRifle(camera);
scene.add(camera);
const defaultLighting = {shadows:false,sky:'#313c58',ambient:2.5,sun:2.2,sunColor:'#fff0cc',fog:true,visibility:110};
const flashlightDirection=new T.Vector3(),lightDirection=new T.Vector3();
let flashlight,flashlightOn=false,wearableFlashlightOn;
let accessoryLightOverrides=new Map();
const controls = new OrbitControls(camera,renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI*.48;
controls.maxDistance = 90;
controls.minDistance = .75;
camera.position.set(12,12,16);
controls.target.set(0,0,-2);
controls.update();
const ground = new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:'#26324a'}));
ground.rotation.x = -Math.PI/2;
ground.position.y = -.015;
scene.add(ground);
let terrain = null;
const grid = new T.GridHelper(160,160,'#747a81','#53585e');
scene.add(grid);
const avatar = new T.Group();
let appearance = readAppearance();
let avatarModel = makeAvatar(appearance);
let shotTime = -Infinity, playerPunchTime = -Infinity, playerPunchTimer;
const idlePose = {stride:0,crouch:0,airborne:false,rise:0,death:0,halfHeight:standingHalfHeight,lift:0,lean:0};
let playerPose = idlePose;
let strideDistance = 0, jumpsUsed=0, jumping=false;
let halfHeight = standingHalfHeight, crouchPose = 0, deathTime = null, jumpRequested = false;
avatar.add(avatarModel);
avatar.visible = false;
scene.add(avatar);
const bounds = new T.Box3();
const outline = new T.Box3Helper(bounds,0xc5b8ff);
outline.visible = false;
scene.add(outline);
const transform = new TransformControls(camera);
transform.showXY = transform.showXZ = transform.showYZ = transform.showE = transform.showXYZE = false;
transform.minX = transform.minZ = -80;
transform.maxX = transform.maxZ = 80;
transform.minY = 0;
transform.maxY = 40;
scene.add(transform.getHelper());
const groupPivot = new T.Object3D();
scene.add(groupPivot);
const html5Game = document.documentElement.hasAttribute('data-html5-game');
const pageQuery = new URLSearchParams(html5Game ? '' : location.search);
let revealGame=false;
const localPreview=pageQuery.has('novo') && pageQuery.has('local') && ['127.0.0.1','localhost'].includes(location.hostname);
const playExample=(localPreview && pageQuery.get('jogar')==='1') || pageQuery.has('exemplo')&&pageQuery.get('jogar')==='1'&&!['jogo','projeto','editar','rascunho','contaProjeto','colaboracao'].some(key=>pageQuery.has(key));
const shared = html5Game ? 'html5' : pageQuery.get('jogo');
const exampleKey=pageQuery.get('exemplo');
let localGarden=false;
let gardenModule,gardenSession,gardenRun,instantiateThree,imagesUI;
const roomWorld=html5Game ? null : shared || (!localPreview && playExample && exampleWorld(exampleKey==='estacao' && pageQuery.get('desarmado')==='1' ? 'estacao-desarmado' : exampleKey));
let roomId = roomWorld ? pageQuery.get('sala') : null;
const portMatch=playExample && exampleKey==='porto' && Boolean(roomId || pageQuery.has('arena'));
const showInvite=(portMatch || (playExample && ['sinuca','ambar','tenis','futebol','basquete'].includes(exampleKey))) && pageQuery.has('arena');
if(showInvite){
  roomId ||= T.MathUtils.generateUUID().toLowerCase();
  const url=new URL(location.href);
  url.searchParams.set('sala',roomId);
  url.searchParams.delete('arena');
  history.replaceState(null,'',url);
}
let duel=null;
let multiplayer, multiplayerWorld, roomActors = [];
let roomRespawns = 0, awaitingRoomRespawn = false;
let checkpoint = null;
const remoteChasers = new Map();
const editId = pageQuery.get('editar');
let draftId = pageQuery.get('rascunho');
let accountDraftId = pageQuery.get('contaProjeto');
const collaborationId = pageQuery.get('colaboracao');
let inviteToken=collaborationId==='convite' ? location.hash.slice(1) || 'invalid' : null;
let saveAfterLogin=false;
let collaborationPath = inviteToken?'account/invite/save':collaborationId && 'account/shared-drafts/'+encodeURIComponent(pageQuery.get('dono') ?? '')+'/'+encodeURIComponent(collaborationId);
let draftRevision, viewingDraft = false;
let account;
if(!html5Game&&!shared&&exampleKey)trackDemo(exampleKey,()=>account);
let publication;
let savedScene;
let autosaveTimer, lastProjectEdit;
let draftWrite = Promise.resolve();
let publishing = false;
const autosaveDelay = 5000;
const catalog = new Map();
const meshes = new Map();
const objects = [];
let eventSequence=0;
function identifyEvents(){
  eventSequence=ensureEventIds({eventSequence,sceneRules,playerRules,objects,vector:vectorLayout});
}
let sceneRules = [], playerRules = [], objectives = [], hud = {}, lighting = {}, category = defaultCategory;
let vectorLayout, cachedVectorLayout;
const runtimeOriginalObjects = new Map(), runtimeRoomProperties = new Map();
const tweens=createTweens(meshes,runtimeOriginalObjects,syncMesh,id=>vectorLayout?.elements.find(item=>item.id===id));
let runtimeOriginalVector;
let vectorSolids=[], vectorMeshes=new Map();

function syncVectorObjects() {
  if (cachedVectorLayout===vectorLayout) return;
  cachedVectorLayout=vectorLayout;
  vectorMeshes=new Map(vectorEventSources(vectorLayout).map(({object,bounds,position})=>[
    object.id,{position,rotation:{y:0},userData:{object,bounds},get visible(){return !disabledObjectIds.has(object.id) && !consumedHealing.has(object.id);}}
  ]));
  vectorSolids=vectorColliderEntries(vectorLayout).map(([id])=>[id,vectorMeshes.get(id).userData.bounds]);
}
function startTweens(id,components){
  for(const slot of tweenSlots)if(components?.[slot]?.autoPlay)tweens.play(id,slot);
}
function syncTweenBounds(){
  if(!tweens.poses.size)return;
  syncVectorObjects();
  for(const item of vectorLayout?.elements??[]){
    const pose=tweens.poses.get(item.id),mesh=vectorMeshes.get(item.id);
    if(!mesh||!pose)continue;
    mesh.userData.bounds.copy(tweenBounds(item,pose)).getCenter(mesh.position);
  }
}
function drawingObjects() {
  syncVectorObjects();
  return [...vectorMeshes.values()].map(mesh=>mesh.userData.object);
}
function interfaceObjects(){
  return (vectorLayout?.elements??[]).filter(item=>item.layer!=='world').map(item=>({
    id:item.id,vectorId:item.id,interfaceLayer:item.layer,name:item.name,behavior:'decor',
    x:item.x,y:item.y,z:0,components:{tween:item.tween,tween2:item.tween2},eventRules:item.eventRules??[]
  }));
}
function sceneEventObjects() {
  return vectorLayout?.mode==='2d' ? [...objects,...drawingObjects()] : objects;
}
function eventMesh(object) {
  return object.vectorId ? vectorMeshes.get(object.id) : meshes.get(object.id);
}
let previewingScene = false;
const skyDome=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{horizon:{value:new T.Color()},zenith:{value:new T.Color()}},
  vertexShader:`varying float elevation;
    void main(){elevation=position.y;vec4 pos=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=pos.xyww;}`,
  fragmentShader:`uniform vec3 horizon,zenith;varying float elevation;
    void main(){
      gl_FragColor=vec4(mix(horizon,zenith,pow(clamp(elevation*1.8,0.,1.),.58)),1.);
      #include <colorspace_fragment>
    }`
}));
skyDome.frustumCulled=false;
skyDome.renderOrder=-100;
scene.add(skyDome);
function applyLighting(game=false) {
  skyDome.visible=Boolean(lighting.zenith);
  if(skyDome.visible){
    skyDome.material.uniforms.horizon.value.set(lighting.sky??defaultLighting.sky);
    skyDome.material.uniforms.zenith.value.set(lighting.zenith);
  }
  game ||= previewingScene;
  const setting = {...defaultLighting,...lighting};
  renderer.shadowMap.enabled=!!setting.shadows;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=!!setting.shadows;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.1,far:125});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.035;
  sun.shadow.bias=-.00015;
  sun.shadow.radius=2;
  if(setting.shadows)sun.position.set(-37,49,19);
  else sun.position.set(4,11,7);
  ground.receiveShadow=true;
  scene.background.set(game || lighting.sky ? setting.sky : '#32363b');
  ambient.intensity = game ? setting.ambient : Math.max(setting.ambient,1.6);
  sun.intensity = game ? setting.sun : Math.max(setting.sun,1);
  sun.color.set(setting.sunColor);
  scene.fog = game && setting.fog ? new T.Fog(setting.sky,setting.visibility*.382,setting.visibility) : null;
}
applyLighting();
const playerSource = {id:'player',behavior:'player'};
const expandedGroups = new Set();
let gridSnap = true;
let undoHistory=[],redoHistory=[];
const sceneHistories=new Map();
const projectScenes=new Map([['initial',{name:'Cena inicial',data:null}]]);
let activeSceneId='initial',editorSceneId='initial',startSceneId='initial',pendingScene,sceneEntry;
const historyLimit = 80;
let selection = [];
let sceneScripts=[];
let playing=false, won=false, velocity=0, grounded=true;
let playerSettings = defaultPlayerSettings;
const objectHealthStates = new Map();
const healthBars=objectHealthBars($('viewport'));
const defaultTouchDamage = {amount:25,interval:1};
const defaultTouchHeal = {amount:25,consume:true};
let health = defaultPlayerSettings.health, damageClock = 0;
const contactAttacks = new Map();
const damageCooldowns = new Map(), activeLegacyChasers = new Map();
const activeChaserIds = new Set(), disabledObjectIds = new Set();
const healingContacts = new Set(), consumedHealing = new Set();
let loading=false,saving=false;
const keys = new Set();
const gamepad = createGamepadInput();
let gamepadFrame;
const collected = new Set();
let disabledEffects=initialDisabledEffects([]);
let playerProgress = createPlayerProgress();
const rotationFields = {x:'rotationX',y:'rotation',z:'rotationZ'};
const scaleFields = {x:'scale',y:'scaleY',z:'scaleZ'};
const axes = ['x','y','z'];
const positionMin = new T.Vector3(-80,-8,-80);
const positionMax = new T.Vector3(80,40,80);
const transformModes = ['translate','rotate','scale'];
const encounterFields = ['channel','event','action','execution','chance','interval'];
const fields = ['x','y','z',...Object.values(rotationFields),...Object.values(scaleFields),'behavior'];
const hints = {
  translate:'Arraste as setas X, Y e Z para mover por eixo · Arraste o fundo para orbitar',
  rotate:'Arraste um círculo para girar por eixo · Arraste o fundo para orbitar',
  scale:'Arraste uma alça para redimensionar por eixo · Arraste o fundo para orbitar',
  play:'Arraste para girar a câmera · Rodinha para aproximar ou afastar · WASD ou setas para mover · Shift para correr · Espaço para pular · C para agachar · R para reiniciar'
};

const catalogCategories={
  primitives:'Primitivas',construction:'Construção',vehicles:'Veículos',environment:'Ambiente',
  gameplay:'Objetos de jogo',props:'Decoração',weapons:'Armas'
};
const catalogPreview=$('catalog-preview');
let previewStage,previewMesh,previewRequest=0,selectedAssetId;
const expandedCatalog=new Set(['primitives','construction']);
function categoryFor(item){
  if(item.category==='primitives')return 'primitives';
  if(item.modular || item.id==='platform' || ['quarantine-road','quarantine-building','quarantine-house'].includes(item.id))return 'construction';
  if(['utility-van','ferry-deck'].includes(item.id))return 'vehicles';
  if(['water-surface','tree','lava'].includes(item.id))return 'environment';
  if(['spawn','finish','gem','empty','trigger-zone'].includes(item.id))return 'gameplay';
  return 'props';
}
function hideCatalogPreview(){
  previewRequest++;
  catalogPreview.hidden=true;
  if(previewMesh)disposeItem(previewMesh);
  previewMesh=undefined;
}
async function showCatalogPreview(item,button){
  hideCatalogPreview();
  const request=previewRequest;
  const bounds=button.getBoundingClientRect();
  catalogPreview.hidden=false;
  $('catalog-preview-name').textContent=item.name;
  catalogPreview.style.left=Math.max(8,Math.min(bounds.right+12,innerWidth-catalogPreview.offsetWidth-8))+'px';
  catalogPreview.style.top=Math.max(8,Math.min(bounds.top,innerHeight-catalogPreview.offsetHeight-8))+'px';
  try{
    previewStage ??= setup($('catalog-preview-canvas'));
    const {scene,camera,renderer,resize}=previewStage;
    resize();
    renderer.clear();
    let model;
    if(item.model)model=await loadModel(item);
    if(request!==previewRequest)return;
    if(model){
      previewMesh=new T.Group();
      previewMesh.userData.loadedModel=true;
      previewMesh.add(model.clone(true));
    }else previewMesh=item.prefab==='character' ? makeCharacterPiece(item.appearance) : makeItem(item.parts);
    scene.add(previewMesh);
    const box=new T.Box3().setFromObject(previewMesh,true);
    const sphere=box.getBoundingSphere(new T.Sphere());
    const radius=Math.max(.15,sphere.radius);
    camera.position.copy(sphere.center).add(new T.Vector3(1,.75,1.35).normalize().multiplyScalar(radius*3.3));
    camera.lookAt(sphere.center);
    renderer.render(scene,camera);
  }catch{
    if(request===previewRequest)hideCatalogPreview();
  }
}
function bindCatalogCategory(details,key,searching){
  details.open=searching || expandedCatalog.has(key);
  details.querySelector('summary').onclick=()=>{
    if(details.open)expandedCatalog.delete(key);
    else expandedCatalog.add(key);
  };
}
function renderCatalog() {
  const query = $('search').value.trim().toLocaleLowerCase('pt-BR');
  hideCatalogPreview();
  const base=$('catalog');
  base.replaceChildren();
  const categories=new Map();
  for(const [id,title] of Object.entries(catalogCategories)){
    const section=document.createElement('details'),summary=document.createElement('summary'),items=document.createElement('div');
    section.className='catalog-category';
    summary.textContent=title;
    items.className='catalog-category-items';
    section.append(summary,items);
    bindCatalogCategory(section,id,Boolean(query));
    categories.set(id,{section,items});
  }
  for(const id of ['character-library','custom-library'])bindCatalogCategory($(id),id,Boolean(query));
  const characters = $('character-catalog'),custom=$('custom-catalog'),archived=$('archived-catalog');
  characters.replaceChildren();
  custom.replaceChildren();
  archived.replaceChildren();
  for (const item of catalog.values()) {
    if (item.legacy || ![item.name,translate(item.name)].some(n=>n.toLocaleLowerCase().includes(query))) continue;
    const customItem=['ia','model','imported'].includes(item.source);
    if(item.archived){
      if(customItem && item.canArchive){
        const row=document.createElement('div'), name=document.createElement('span');
        row.className='catalog-model-row';
        name.textContent=item.name;
        row.append(name,catalogArchiveButton(item));
        archived.append(row);
      }
      continue;
    }
    const button = document.createElement('button');
    button.className = 'row';
    const swatch = document.createElement('i');
    swatch.className = 'swatch';
    swatch.style.background = item.color ?? item.parts[0].color;
    const name = document.createElement('span');
    if(['ia','model','imported'].includes(item.source)||item.prefab==='character')name.translate=false;
    name.textContent = item.name;
    button.append(swatch,name);
    button.setAttribute('aria-pressed',String(selectedAssetId===item.id));
    button.onclick=()=>{
      selectedAssetId=item.id;
      document.querySelector('.library .row[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
      button.setAttribute('aria-pressed','true');
    };
    button.onpointerenter=()=>showCatalogPreview(item,button);
    button.onpointerleave=hideCatalogPreview;
    button.onfocus=()=>showCatalogPreview(item,button);
    button.onblur=hideCatalogPreview;
    button.draggable = true;
    button.addEventListener('dragstart',event=>{
      hideCatalogPreview();
      event.dataTransfer.setData(catalogDragType,item.id);
      event.dataTransfer.effectAllowed = 'copy';
    });
    if(customItem){
      const row=document.createElement('div'),actions=document.createElement('div');
      row.className='catalog-model-row';
      actions.className='catalog-model-actions';
      if(['ia','model'].includes(item.source)){
        const edit=document.createElement('button');
        edit.type='button';
        edit.className='catalog-model-edit';
        edit.textContent='Editar';
        edit.setAttribute('aria-label','Editar modelo '+item.name);
        edit.onclick=()=>openGeneratedCopy(item);
        actions.append(edit);
      }
      if(item.canArchive)actions.append(catalogArchiveButton(item));
      row.append(button,actions);
      custom.append(row);
    }else (item.prefab==='character' ? characters : categories.get(categoryFor(item)).items).append(button);
  }
  for (const [id,weapon] of weaponEntries()) {
    if (![weapon.name,translate(weapon.name)].some(n=>n.toLocaleLowerCase().includes(query))) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'row';
    button.textContent = weapon.name;
    if (Object.hasOwn(weapons,id)) {
      const lock = document.createElement('span');
      lock.textContent = ' 🔒';
      lock.setAttribute('aria-hidden','true');
      button.append(lock);
      button.setAttribute('aria-label',weapon.name+' (arma base, disponível para cópia)');
      button.title = 'Arma base disponível para cópia';
    }
    button.onclick = ()=>openWeaponEditor(id);
    categories.get('weapons').items.append(button);
  }
  for(const {section,items} of categories.values())if(items.children.length)base.append(section);
  $('character-library').hidden = !characters.children.length;
  $('custom-library').hidden = !custom.children.length && !archived.children.length;
  $('archived-library').hidden = !archived.children.length;
}
function catalogArchiveButton(item){
  const button=document.createElement('button');
  button.type='button';
  button.className='catalog-model-edit'+(item.archived?'':' catalog-model-remove');
  button.textContent=item.archived?'Restaurar':'Excluir';
  button.setAttribute('aria-label',(item.archived?'Restaurar ':'Excluir do catálogo ')+item.name);
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const updated=await api('catalog/'+encodeURIComponent(item.id),{archived:!item.archived},{method:'PATCH'});
      catalog.set(updated.id,updated);
      renderCatalog();
      status(item.archived ? item.name+' voltou ao catálogo.' : item.name+' foi removido do catálogo. Você pode restaurá-lo em Itens removidos.');
    }catch(error){
      status(error.message);
      button.disabled=false;
    }
  };
  return button;
}
function applyCatalogItem(item){
  addAttackClip(item);
  if (item.source==='weapon') {
    registerWeaponCopy(item);
    return false;
  }
  const previous=catalog.get(item.id);
  const revision=item.revision ?? 0, oldRevision=previous?.revision ?? 0;
  if(revision<oldRevision || (playing && previous && revision!==oldRevision))return false;
  catalog.set(item.id,item);
  if(!previous || !['ia','model'].includes(item.source) || revision===oldRevision)return false;
  for(const object of objects){
    if(object.assetId!==item.id)continue;
    const mesh=meshes.get(object.id);
    modelPlayback.stop(mesh);
    for(const child of mesh.children){
      if(child.geometry?.userData.editable)child.geometry.dispose();
      child.material.dispose();
    }
    mesh.clear();
    delete mesh.userData.colliders;
    mesh.add(...sceneItem(item).children.slice());
    configureShadows(mesh,item);
    if (object.color) applyObjectColor(mesh,object.color);
    syncMesh(object);
  }
  return true;
}
async function refreshCatalog() {
  const items = await api('catalog?includeArchived=1');
  let updated=false;
  for(const item of items)if(applyCatalogItem(item))updated=true;
  renderCatalog();
  showSceneLook();
  if(updated)renderSceneObjects();
}
const weaponCopySource = $('weapon-copy-source');
const weaponCopyForm = $('weapon-copy-form');
const weaponCopyStatus = $('weapon-copy-status');
const saveWeaponChanges = $('save-weapon-changes');
const deleteWeapon = $('delete-weapon');
function loadWeaponCopyFields() {
  const weapon = weaponById(weaponCopySource.value);
  $('weapon-copy-name').value = weapon.canArchive ? weapon.name : (weapon.name+' — cópia').slice(0,60);
  $('weapon-copy-capacity').value = weapon.capacity;
  $('weapon-copy-reload').value = weapon.reload/1000;
  $('weapon-copy-damage').value = weapon.damage;
  saveWeaponChanges.hidden = deleteWeapon.hidden = !weapon.canArchive;
  weaponCopyStatus.textContent = '';
}
function selectLibraryWeapon(id) {
  weaponCopySource.replaceChildren(...weaponEntries().map(([key,weapon])=>new Option(weapon.name,key)));
  weaponCopySource.value = id;
  loadWeaponCopyFields();
}
weaponCopySource.onchange = loadWeaponCopyFields;
function openWeaponEditor(id) {
  selectLibraryWeapon(id);
  $('weapons-dialog').showModal();
}
function setWeaponEditorBusy(busy) {
  for (const control of weaponCopyForm.elements) control.disabled = busy;
}
weaponCopyForm.onsubmit = async event=>{
  event.preventDefault();
  const id = weaponCopySource.value;
  const source = weaponById(id);
  const updating = event.submitter===saveWeaponChanges;
  const data = {name:$('weapon-copy-name').value.trim(),capacity:$('weapon-copy-capacity').valueAsNumber,
    reload:Math.round($('weapon-copy-reload').valueAsNumber*1000),damage:$('weapon-copy-damage').valueAsNumber};
  setWeaponEditorBusy(true);
  weaponCopyStatus.textContent = 'Salvando…';
  try {
    const item = updating
      ? await api('catalog/weapons/'+id,data,{method:'PUT'})
      : await api('catalog/weapons',{...data,base:source.base ?? id});
    applyCatalogItem(item);
    renderCatalog();
    selectLibraryWeapon(item.id);
    weaponCopyStatus.textContent = updating ? 'Alterações salvas.' : 'Cópia salva no catálogo.';
  } catch(error) {
    weaponCopyStatus.textContent = error.message;
  } finally {
    setWeaponEditorBusy(false);
  }
};
deleteWeapon.onclick = async ()=>{
  const id = weaponCopySource.value;
  const weapon = weaponById(id);
  if (!window.confirm('Excluir “'+weapon.name+'” do catálogo? Jogos que já usam esta arma poderão continuar a usá-la.')) return;
  setWeaponEditorBusy(true);
  try {
    const item = await api('catalog/'+id,{archived:true},{method:'PATCH'});
    applyCatalogItem(item);
    renderCatalog();
    selectLibraryWeapon(weapon.base);
    weaponCopyStatus.textContent = 'Arma excluída do catálogo.';
  } catch(error) {
    weaponCopyStatus.textContent = error.message;
  } finally {
    setWeaponEditorBusy(false);
  }
};
const modelDialog = $('models-dialog');
const modelForm = $('upload-model');
$('open-models').onclick = ()=>{
  $('model-status').textContent = '';
  modelDialog.showModal();
};
$('model-file').onchange = ()=>{
  const file = $('model-file').files[0];
  if (file && !$('model-name').value) $('model-name').value = file.name.replace(/\.obj$/i,'').slice(0,60);
};
modelForm.onsubmit = async event=>{
  event.preventDefault();
  const file = $('model-file').files[0];
  if (!file) return;
  const message = $('model-status');
  if (file.size>4*1024*1024) { message.textContent = 'O limite por modelo é de 4 MB.'; return; }
  const submit = modelForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  message.textContent = 'Importando modelo…';
  try {
    const query = new URLSearchParams({name:$('model-name').value.trim(),color:$('model-color').value});
    const response = await fetch('/api/models?'+query,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file});
    const item = await response.json();
    if (!response.ok) throw new Error(item.error);
    catalog.set(item.id,item);
    renderCatalog();
    modelForm.reset();
    message.textContent = 'Modelo disponível no catálogo.';
  } catch(error) {
    message.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
};

function configureShadows(mesh,item){
  mesh.traverse(node=>{
    if(node.isMesh && !node.material.transparent && item.prefab!=='empty'){
      node.castShadow=node.receiveShadow=true;
    }
  });
}
function syncMesh(object) {
  const mesh = meshes.get(object.id);
  const item = catalog.get(object.assetId);
  mesh.position.set(object.x,object.y,object.z);
  mesh.rotation.set(...Object.values(rotationFields).map(field=>T.MathUtils.degToRad(object[field])));
  mesh.scale.set(object.scale,object.scaleY,object.scaleZ);
  if(!playing && !previewingScene && selection.length===1 && selection[0].id===object.id)pathEditor.preview(object);
  if (item.behavior==='door') {
    for (const [index,part] of item.parts.entries()) {
      const child = mesh.children[index];
      child.position.set(part.x,part.y,part.z);
      child.rotation.y = T.MathUtils.degToRad(part.ry);
      if (mesh.userData.doorOpen) {
        const hingeX = -.74;
        child.position.set(hingeX+part.z,part.y,hingeX-part.x);
        child.rotation.y += Math.PI/2;
      }
    }
  }
  mesh.updateMatrixWorld(true);
  const box = mesh.userData.bounds ??= new T.Box3();
  if (item.model) {
    const {w,h,d} = item.parts[0];
    box.min.set(-w/2,0,-d/2);
    box.max.set(w/2,h,d/2);
    box.applyMatrix4(mesh.matrixWorld);
    return;
  }
  if(item.collision==='bounds' || item.collision==='parts'){
    mesh.userData.colliders=modelCollisionBoxes(mesh,item.collision,mesh.userData.colliders);
    box.makeEmpty();
    for(const part of mesh.userData.colliders)box.union(part);
    return;
  }
  if (!item.modular) {
    box.setFromObject(mesh,true);
    return;
  }
  box.makeEmpty();
  const colliders = mesh.userData.colliders ??= mesh.children.map(()=>new T.Box3());
  for (const [index,child] of mesh.children.entries()) {
    const partBounds = colliders[index].setFromObject(child,true);
    box.union(partBounds);
  }
}
function snapsToGrid(items) {
  return gridSnap && items.length>0 && items.every(object=>catalog.get(object.assetId).modular);
}
function snapPosition(value,snap) {
  return snap ? Math.round(value) : Math.round(value*100)/100;
}
function placeNewObject(object,mesh) {
  const spawn = objects.find(entry=>entry!==object && entry.behavior==='spawn' && !isChaseTarget(entry));
  if (spawn && object.behavior!=='spawn') {
    const blockers = objects.filter(entry=>entry!==object && entry!==spawn && !isEncounterMarker(entry))
      .map(entry=>meshes.get(entry.id).userData.bounds)
      .filter(box=>box.max.y>spawn.y+.05);
    const offsets = [[1,-2],[-1,-2],[1,-3],[-1,-3],[0,-2],[2,-2],[-2,-2],[0,-4],[1,-4],[-1,-4]];
    for (const [side,forward] of offsets) {
      const snap = snapsToGrid([object]);
      const x = snapPosition(spawn.x+side,snap), z = snapPosition(spawn.z+forward,snap);
      const y = spawn.y;
      if (Math.abs(x)>80 || Math.abs(z)>80) continue;
      const box = mesh.userData.bounds.clone().translate(new T.Vector3(x-object.x,y-object.y,z-object.z));
      if (blockers.some(blocker=>blocker.intersectsBox(box))) continue;
      Object.assign(object,{x,y,z});
      return;
    }
  }
  const offset = objects.length-1;
  object.x = (offset%7)-3;
  object.z = 5+Math.floor(offset/7);
}
function add(assetId, x, z, y=0, data) {
  if (objects.length >= 240) return status('Capacidade da cena atingida (240 objetos).');
  const item = catalog.get(assetId);
  if (!item) throw new Error('Item ausente do catálogo.');
  const object = data
    ? {rotationX:0,rotationZ:0,scaleY:data.scale,scaleZ:data.scale,...data}
    : {rotationX:0,rotationZ:0,id:T.MathUtils.generateUUID().toLowerCase(),assetId,x:x??0,y,z:z??0,rotation:0,scale:1,scaleY:1,scaleZ:1,behavior:item.behavior};
  if(!data && item.prefab==='lamp' && pointLights.size<12){
    object.components={light:{...defaultPointLight,height:.72}};
  }
  if (object.features) {
    object.components = {...object.features,...object.components};
    delete object.features;
  }

  const pursuit = object.components?.pursue;
  if (pursuit && ('channel' in pursuit || 'hideUntilTriggered' in pursuit)) {
    const {channel,hideUntilTriggered,...component} = pursuit;
    if (hideUntilTriggered && !object.activation) object.activation = {channel:channel ?? 'principal'};
    object.components = {...object.components,pursue:component};
  }
  const mesh=mountObjectMesh(object,item);
  objects.push(object);
  syncMesh(object);
  if (!data && x === undefined) {
    placeNewObject(object,mesh);
    syncMesh(object);
    select(object);
  }
  return object;
}
function mountObjectMesh(object,item){
  const mesh = item.threeTemplate ? instantiateThree(item.threeTemplate) : item.prefab==='character' ? makeCharacterPiece(item.appearance) : sceneItem(item);
  if (item.prefab==='empty') {
    const marker=mesh.children[0].material;
    marker.visible=!playing;
    marker.wireframe=true;
  }
  if (item.id==='water-surface') {
    const material=mesh.children[0].material;
    material.transparent=true;
    material.opacity=.85;
    material.depthWrite=false;
    material.roughness=.25;
    material.emissive.set('#073b54');
  }
  if (item.behavior==='trigger') {
    const material = mesh.children[0].material;
    material.transparent = true;
    material.opacity = .24;
    material.depthWrite = false;
  }
  if (object.color) applyObjectColor(mesh,object.color,mesh.userData.characterModel);
  configureShadows(mesh,item);
  mesh.userData.object = object;
  meshes.set(object.id,mesh);
  syncPointLight(object);
  particles.set(mesh,object.components?.particles);
  if (item.model) loadModel(item).then(template=>{
    if (meshes.get(object.id)!==mesh) return;
    for (const child of mesh.children) child.material.dispose();
    mesh.clear();
    const model = template.clone(true);
    let material;
    model.traverse(child=>{
      if (!child.isMesh) return;
      material ??= child.material.clone();
      child.material = material;
    });
    mesh.add(model);
    mesh.userData.loadedModel = true;
    mesh.userData.instanceMaterial = material;
    if (object.color) applyObjectColor(mesh,object.color);
    syncMesh(object);
  }).catch(()=>{ if (meshes.get(object.id)===mesh) status('Falha ao carregar '+item.name+'.'); });
  scene.add(mesh);
  return mesh;
}
function updateSelectionBounds() {
  bounds.makeEmpty();
  for (const object of selection) bounds.union(meshes.get(object.id).userData.bounds);
  if (selection.length) bounds.expandByScalar(.05);
}
function attachSelection() {
  transform.axis = null;
  const snap = snapsToGrid(selection);
  transform.setTranslationSnap(snap && selection.length===1 ? 1 : null);
  transform.setRotationSnap(snap ? Math.PI/2 : null);
  if (playing || previewingScene || terrainTool.active() || !selection.length) {
    transform.detach();
    return;
  }
  if (selection.length===1) {
    transform.attach(meshes.get(selection[0].id));
    return;
  }
  const origins = selection.map(object=>meshes.get(object.id).position);
  new T.Box3().setFromPoints(origins).getCenter(groupPivot.position);
  groupPivot.quaternion.identity();
  groupPivot.scale.setScalar(1);
  groupPivot.updateMatrixWorld(true);
  transform.attach(groupPivot);
}
function groupName(members) {
  return members[0].groupName ?? 'Grupo';
}
function pieceName(object){
  return object.name ?? catalog.get(object.assetId)?.name ?? 'Objeto';
}
const renameObjectDialog=$('rename-object-dialog');
let renameObjectId;
function renamePiece(object,value){
  const name=value.trim();
  if(name)object.name=name;
  else delete object.name;
  if(selection.length===1 && selection[0]===object)$('object-name').value=pieceName(object);
  renderSceneObjects();
}
function openRenamePiece(object){
  renameObjectId=object.id;
  const input=$('rename-object-name');
  input.value=pieceName(object);
  renameObjectDialog.showModal();
  input.select();
}
$('rename-object-form').onsubmit=event=>{
  event.preventDefault();
  const object=meshes.get(renameObjectId)?.userData.object;
  if(object)editScene(()=>renamePiece(object,$('rename-object-name').value));
  renameObjectDialog.close();
};
$('object-name').onchange=event=>{
  if(selection.length===1)editScene(()=>renamePiece(selection[0],event.target.value));
};
function objectRow(object,name,groupMembers=null) {
  const active = groupMembers ? groupMembers.every(member=>selection.includes(member)) : selection.includes(object);
  const button = document.createElement('button');
  button.className = 'row'+(active?' selected':'');
  button.setAttribute('aria-pressed',String(active));
  if(groupMembers||object.name||['ia','model','imported'].includes(catalog.get(object.assetId)?.source))button.translate=false;
  button.textContent = name;
  button.onclick = event=>{
    if (vectorEditor.isActive()) vectorEditor.show3D();
    if (object.groupId && !groupMembers && !event.shiftKey) {
      $('object-inspector').hidden = false;
      setSelection([object]);
    }
    else select(object,event.shiftKey);
  };
  if (groupMembers) return button;
  const row = document.createElement('div');
  row.className = 'object-entry';
  const events = document.createElement('button');
  events.type = 'button';
  events.className = 'object-events';
  button.title=name;
  events.onclick = ()=>openEventSheet(object.id,true);
  const rename=document.createElement('button');
  rename.type='button';
  rename.className='object-rename';
  rename.onclick=()=>openRenamePiece(object);
  row.append(button,...objectShortcuts(events,object.id,name),
    objectShortcut(rename,'Renomear peça','M15 5l4 4M3 21l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z',name));
  return row;
}
function scriptShortcut(button,name){
  return objectShortcut(button,'Scripts','M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',name);
}
function objectShortcuts(events,id,name){
  return [
    objectShortcut(events,'Eventos','M14 2 4 14h7l-1 8 10-12h-7z',name),
    objectShortcut(graphButton(id,name),'Graph','M2 9h6v6H2zM16 3h6v6h-6zM16 15h6v6h-6zM8 12h4V6h4M12 12v6h4',name)
  ];
}
function objectShortcut(button,label,path,name){
  button.title=translate(label);
  button.setAttribute('aria-label',button.title+' · '+name);
  button.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
  return button;
}
function graphButton(id,name){
  const button=document.createElement('button');
  button.className='graph-shortcut';
  button.type='button';
  button.title='Graph · '+name;
  button.setAttribute('aria-label',button.title);
  button.textContent='Graph';
  button.onclick=()=>graph.open(id);
  return button;
}
function renderSceneObjects() {
  syncAmberEditor();
  const groups = new Map();
  for (const object of objects) {
    if (!object.groupId) continue;
    if (!groups.has(object.groupId)) groups.set(object.groupId,[]);
    groups.get(object.groupId).push(object);
  }
  const playerEntry = document.createElement('div');
  playerEntry.className = 'object-entry player-entry';
  const playerName = document.createElement('span');
  playerName.textContent = 'Jogador';
  const playerEvents = document.createElement('button');
  playerEvents.type = 'button';
  playerEvents.className = 'object-events';
  playerEvents.onclick = ()=>openEventSheet(playerSource.id,true);
  const properties = document.createElement('button');
  properties.type = 'button';
  properties.className = 'object-events';
  properties.onclick = openPlayerSettings;
  const scriptButton=document.createElement('button');
  scriptButton.type='button';
  scriptButton.className='object-events';
  scriptButton.onclick=()=>scriptHost.open('player');
  const playerLabel=translate('Jogador');
  playerName.title=playerLabel;
  playerEntry.append(playerName,
    objectShortcut(properties,'Propriedades','M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',playerLabel),
    ...objectShortcuts(playerEvents,'player',playerLabel),
    scriptShortcut(scriptButton,playerLabel));
  const rows = [playerEntry];
  const drawings=vectorEditor.isActive()?vectorEditor.visibleList():vectorEditor.list();
  const objectList=$('objects');
  const scroll=objectList.scrollTop;
  if (drawings.length) {
    const group=document.createElement('details');
    group.className='vector-object-list';
    const selectedId=vectorEditor.selectionId();
    group.open=Boolean(vectorEditor.isActive() || objectList.querySelector('.vector-object-list[open]') || selectedId);
    const heading=document.createElement('summary');
    heading.translate=false;heading.textContent=(document.documentElement.lang==='en'?'2D Objects':'Objetos 2D')+' ('+drawings.length+')';
    group.append(heading);
    for (const drawing of [...drawings].reverse()) {
      const row=document.createElement('div'), name=document.createElement('button');
      row.className='object-entry';
      name.type='button';
      name.className='row'+(drawing.id===selectedId ? ' selected' : '');
      name.setAttribute('aria-pressed',String(drawing.id===selectedId));
      name.translate=false;name.textContent=drawing.name;name.title=drawing.name;
      name.onclick=()=>vectorEditor.selectDrawing(drawing.id);
      row.append(name);
      {
        const events=document.createElement('button');
        events.type='button';
        events.className='object-events';

        events.onclick=()=>{
          vectorEditor.selectDrawing(drawing.id);
          $('vector-object-events').click();
        };
        const scripts=document.createElement('button');
        scripts.type='button';scripts.classList.add('object-events','vector-scripts');
        scripts.onclick=()=>scriptHost.open(drawing.id);
        row.append(
          ...objectShortcuts(events,drawing.id,drawing.name),
          scriptShortcut(scripts,drawing.name)
        );
      }
      group.append(row);
    }
    rows.push(group);
  }
  for (const object of objects) {
    const members = groups.get(object.groupId);
    if (!members) {
      rows.push(objectRow(object,pieceName(object)));
    } else if (members[0]===object) {
      const name = groupName(members);
      const wrapper = document.createElement('div');
      const header = document.createElement('div');
      header.className = 'group-header';
      const children = document.createElement('div');
      children.className = 'group-members';
      children.id = 'group-members-'+object.groupId;
      for (const member of members) children.append(objectRow(member,pieceName(member)));
      const toggle = document.createElement('button');
      toggle.className = 'group-toggle';
      toggle.type = 'button';
      toggle.setAttribute('aria-controls',children.id);
      function showExpanded(expanded) {
        children.hidden = !expanded;
        toggle.setAttribute('aria-expanded',String(expanded));
        toggle.setAttribute('aria-label',(expanded?'Recolher ':'Expandir ')+name);
      }
      showExpanded(expandedGroups.has(object.groupId));
      toggle.onclick = ()=>{
        const expand = children.hidden;
        if (expand) expandedGroups.add(object.groupId);
        else expandedGroups.delete(object.groupId);
        showExpanded(expand);
      };
      header.append(toggle,objectRow(object,name,members));
      wrapper.append(header,children);
      rows.push(wrapper);
    }
  }
  $('count').textContent = objects.length+drawings.length;
  objectList.replaceChildren(...rows);
  objectList.scrollTop=scroll;
}
function commonGroup(items){
  const id=items[0]?.groupId;
  return Boolean(id && items.every(object=>object.groupId===id)
    && objects.every(object=>object.groupId!==id || items.includes(object)));
}
const sceneLook=$('scene-look');
function showSceneLook(){
  const object=selection.length===1 ? selection[0] : null;
  const current=catalog.get(object?.assetId);
  const available=current && !isEncounterMarker(object) && object.behavior!=='door' &&
    (current.prefab==='character' || object.components?.pursue);
  $('scene-look-field').hidden=!available;
  if(!available)return;
  const choices=[...catalog.values()].filter(item=>item.prefab==='character' && !item.archived);
  if(!choices.includes(current))choices.unshift(current);
  sceneLook.replaceChildren(...choices.map(item=>{
    const option=new Option(item.name,item.id);
    if(item.source!=='base')option.translate=false;
    return option;
  }));
  sceneLook.value=current.id;
}
sceneLook.onchange=()=>{
  const object=selection[0],item=catalog.get(sceneLook.value);
  if(playing || selection.length!==1 || $('scene-look-field').hidden ||
      item?.prefab!=='character' || item.archived || object.assetId===item.id)return;
  editScene(()=>{
    transform.detach();
    disposeItem(meshes.get(object.id));
    // Keep the same object and ID so groups, Graph links and script bindings survive.
    object.name??=pieceName(object);
    object.assetId=item.id;
    delete object.color;
    mountObjectMesh(object,item);
    syncMesh(object);
    setSelection([object]);
  });
};
function showObjectColor(object) {
  const item = catalog.get(object.assetId);
  const legacy = object.behavior==='monster-spawn';
  const character = item.prefab==='character' || legacy;
  $('object-color-field').hidden = item.prefab==='empty' || object.behavior==='trigger';
  $('object-color-label').firstChild.textContent = character ? 'Cor da roupa' : 'Cor';
  $('object-color').value = object.color ?? (legacy ? '#71384d' : character ? item.appearance?.shirt ?? defaultAppearance.shirt : item.color ?? item.parts[0]?.color ?? '#ffffff');
  $('reset-object-color').disabled = !object.color;
}
function changeObjectColor(color) {
  const object = selection.length===1 ? selection[0] : null;
  if (!object || $('object-color-field').hidden || object.color===color) return;
  editScene(()=>{
    if (color) object.color = color;
    else delete object.color;
    const mesh = meshes.get(object.id);
    applyObjectColor(mesh,color,mesh.userData.characterModel);
    showObjectColor(object);
  });
}
$('object-color').onchange = event=>changeObjectColor(event.target.value);
$('reset-object-color').onclick = ()=>changeObjectColor();
function setSelection(items) {
  finishDrag();
  selection = items;
  attachSelection();
  updateSelectionBounds();
  const count = selection.length;
  outline.visible = count>0 && !playing;
  $('inspect').hidden = count===0;
  $('single-properties').hidden = count!==1;
  const sameGroup=commonGroup(items);
  const groupButton=$('toggle-selection-group');
  groupButton.hidden=count<2 && !sameGroup;
  groupButton.textContent=sameGroup ? 'Desagrupar' : 'Agrupar';
  $('rename-group').hidden = !sameGroup;
  if (sameGroup) {
    $('group-name').setCustomValidity('');
    $('group-name').value = groupName(items);
  }
  $('selection-heading').hidden = count<=1;
  $('selection-heading').textContent = count+(sameGroup ? ' peças no grupo' : ' peças selecionadas');
  $('remove').textContent = count>1 ? 'Excluir '+count+' peças' : 'Excluir objeto';
  const marker = count===1 && isEncounterMarker(items[0]) ? items[0] : null;
  $('behavior-field').hidden = Boolean(marker);
  showSceneLook();
  $('edit-scene-character').hidden = count!==1 || catalog.get(items[0].assetId)?.prefab!=='character';
  $('encounter-settings').hidden = !marker;
  showObjectComponents(count===1 && !marker ? items[0] : null);
  if (marker) showEncounterSettings(marker);
  if (count===1) {
    $('object-name').value=pieceName(items[0]);
    showObjectColor(items[0]);
    $('door-behavior').disabled = catalog.get(selection[0].assetId).behavior!=='door';
    for (const field of fields) showField(selection[0],field);
  }
  renderSceneObjects();
}
$('rename-group').onsubmit = event=>{
  event.preventDefault();
  const input = $('group-name');
  const name = input.value.trim();
  if (!name) {
    input.setCustomValidity('Digite um nome para o grupo.');
    input.reportValidity();
    return;
  }
  editScene(()=>{
    for (const object of selection) object.groupName = name;
    input.value = name;
    renderSceneObjects();
  });
  input.blur();
};
$('group-name').oninput = event=>event.target.setCustomValidity('');
$('close-object-inspector').onclick = ()=>{ $('object-inspector').hidden = true; };
function select(object,extend=false) {
  if (!object) return setSelection([]);
  $('object-inspector').hidden = false;
  const members = object.groupId ? objects.filter(entry=>entry.groupId===object.groupId) : [object];
  if (!extend) return setSelection(members);
  const otherItems = selection.filter(entry=>!members.includes(entry));
  setSelection(members.every(member=>selection.includes(member)) ? otherItems : [...otherItems,...members]);
}
function groupSelection() {
  if(selection.length<2 || commonGroup(selection))return;
  const groupId = T.MathUtils.generateUUID().toLowerCase();
  const usedNames = new Set(objects.map(object=>object.groupName));
  let index = 1;
  while (usedNames.has('Grupo '+index)) index++;
  for (const object of selection) {
    object.groupId = groupId;
    object.groupName = 'Grupo '+index;
  }
  setSelection(selection);
  status('Peças agrupadas.');
}
function ungroupSelection() {
  const groupIds = new Set(selection.map(object=>object.groupId).filter(Boolean));
  for (const object of objects) {
    if (!groupIds.has(object.groupId)) continue;
    delete object.groupId;
    delete object.groupName;
  }
  setSelection(selection);
  status('Peças desagrupadas.');
}
$('toggle-selection-group').onclick=()=>editScene(commonGroup(selection) ? ungroupSelection : groupSelection);
function sceneSnapshot(includeTitle=false) {
  return {
    objects:objects.map(object=>({...object})),
    badgeCatalog,scripts:sceneScripts,sceneRules,playerRules,objectives,hud,lighting,category,playerSettings,terrain,vectorLayout,
    selectedIds:selection.map(object=>object.id),
    title:includeTitle ? $('title').value : undefined
  };
}
function recordEdit(before) {
  identifyEvents();
  const after = sceneSnapshot(before.title!==undefined);
  if (before.badgeCatalog===after.badgeCatalog && before.scripts===after.scripts && before.title===after.title && JSON.stringify(before.objects)===JSON.stringify(after.objects) && JSON.stringify(before.sceneRules)===JSON.stringify(after.sceneRules) && JSON.stringify(before.playerRules)===JSON.stringify(after.playerRules) && before.objectives===after.objectives && before.hud===after.hud && before.lighting===after.lighting && before.category===after.category && before.playerSettings===after.playerSettings && before.terrain===after.terrain && before.vectorLayout===after.vectorLayout) return;
  undoHistory.push({before,after});
  if (undoHistory.length>historyLimit) undoHistory.shift();
  redoHistory.length=0;
  projectChanged();
}
function editScene(edit,includeTitle=false) {
  finishDrag();
  const before = sceneSnapshot(includeTitle);
  edit();
  recordEdit(before);
}
function clearScene() {
  if(tweens.poses.size)cachedVectorLayout=null;
  tweens.clear();
  runtimeOriginalObjects.clear();
  runtimeRoomProperties.clear();
  runtimeOriginalVector=undefined;
  transform.detach();
  for (const mesh of meshes.values()) disposeItem(mesh);
  meshes.clear();
  objects.length=0;
  sceneScripts=[];
  sceneRules = [];
  playerRules = [];
  playerSettings = defaultPlayerSettings;
  objectives = [];
  hud = {};
  vectorLayout = undefined;
  lighting = {};
  terrain = null;
  renderTerrain();
  category = defaultCategory;
  applyLighting();
}
function currentSceneData(authored=false){
  const drawing = authored ? runtimeOriginalVector ?? vectorLayout : vectorLayout;
  return {eventSequence,...(sceneScripts.length?{scripts:sceneScripts}:{}),objects:authored ? objects.map(object=>runtimeOriginalObjects.get(object.id) ?? object) : objects,sceneRules,playerRules,objectives,hud,lighting,category,playerSettings,...(terrain ? {terrain} : {}),...(drawing ? {vector:drawing} : {})};
}
function storeActiveScene(){
  const entry=projectScenes.get(activeSceneId);
  entry.data=structuredClone(currentSceneData());
  entry.selectedIds=selection.map(object=>object.id);
}
function loadSceneData(content,selectedIds=[]){
  const data=normalizeWeaponScene(structuredClone(content));
  clearScene();
  select(null);
  eventSequence=ensureEventIds(data);
  sceneScripts=data.scripts??[];
  sceneRules=data.sceneRules ?? [];
  playerRules=data.playerRules ?? [];
  playerSettings={...defaultPlayerSettings,...data.playerSettings};
  objectives=data.objectives ?? [];
  hud=data.hud ?? {};
  vectorLayout=gardenModule?gardenModule.gardenLayout(data.objects,data.vector):data.vector;
  if(gardenModule){
    const garden=gardenModule.gardenScene(data.objects);
    $('vector-mode').disabled=garden;
  }
  lighting=data.lighting ?? {};
  terrain=data.terrain ?? null;
  category=data.category ?? defaultCategory;
  renderTerrain();
  applyLighting(playing);
  for(const object of data.objects)add(object.assetId,object.x,object.z,object.y,object);
  if(!playing)setSelection(selectedIds.map(id=>meshes.get(id)?.userData.object).filter(Boolean));
}
function loadProjectScenes(data){
  projectScenes.clear();
  const {title,firstSceneName,scenes,startScene,achievements,...first}=data;
  setCatalog(achievements);
  projectScenes.set('initial',{name:firstSceneName ?? 'Cena inicial',data:first});
  for(const {id,name,...content} of scenes ?? [])projectScenes.set(id,{name,data:content});
  startSceneId=projectScenes.has(startScene) ? startScene : 'initial';
  activeSceneId='initial';
  loadSceneData(first);
  storeActiveScene();
}
function openSceneInEditor(id){
  const entry=projectScenes.get(id);
  if(!entry || id===activeSceneId)return;
  finishDrag();
  storeActiveScene();
  sceneHistories.set(activeSceneId,{undo:undoHistory,redo:redoHistory});
  const history=sceneHistories.get(id);
  undoHistory=history?.undo ?? [];
  redoHistory=history?.redo ?? [];
  activeSceneId=id;
  loadSceneData(entry.data,entry.selectedIds);
  graph.close();
  if (vectorLayout?.mode==='2d') vectorEditor.show2D();
  else vectorEditor.refresh();
  if (previewingScene) resetPreviewNavigation();
  frameObjects();
}
function sceneTargets(){
  return [...projectScenes].filter(([id])=>id!==activeSceneId).map(([id,entry])=>({
    id,name:entry.name,arrivals:[...entry.data.objects,...(entry.data.vector?.mode==='2d'
      ? vectorEventSources(entry.data.vector).map(({object})=>object) : [])]
      .filter(object=>object.behavior==='spawn').map((object,i)=>
      [object.id,(object.name ?? 'Ponto inicial '+(i+1))+' · X '+object.x+' / Y '+object.y+' / Z '+object.z])
  }));
}
const scenesDialog=$('scenes-dialog'),sceneSelector=$('project-scenes'),sceneNameInput=$('project-scene-name');
const startSceneSelector=$('project-start-scene');
startSceneSelector.onchange=()=>{
  if (startSceneId===startSceneSelector.value) return;
  startSceneId=startSceneSelector.value;
  projectChanged();
};
function renderSceneList(){
  const options=()=>[...projectScenes].map(([id,entry])=>new Option(entry.name,id));
  sceneSelector.replaceChildren(...options());
  startSceneSelector.replaceChildren(...options());
  startSceneSelector.value=startSceneId;
  sceneSelector.value=activeSceneId;
  sceneNameInput.value=projectScenes.get(activeSceneId).name;
  $('new-scene').disabled=projectScenes.size>=maxProjectScenes;
}
$('open-scenes').onclick=()=>{
  renderSceneList();
  scenesDialog.showModal();
};
sceneNameInput.onchange=()=>{
  const entry=projectScenes.get(activeSceneId);
  const name = sceneNameInput.value.trim() || entry.name;
  if (entry.name!==name) {
    entry.name=name;
    projectChanged();
  }
  renderSceneList();
};
sceneSelector.onchange=()=>{
  openSceneInEditor(sceneSelector.value);
  renderSceneList();
  scenesDialog.close();
};
$('new-scene').onclick=()=>{
  if(projectScenes.size>=maxProjectScenes)return;
  const id=T.MathUtils.generateUUID().toLowerCase();
  projectScenes.set(id,{name:'Cena '+(projectScenes.size+1),data:{objects:[],category,playerSettings:structuredClone(playerSettings),
    ...(vectorLayout?.mode==='2d' ? {vector:{mode:'2d',elements:[]}} : {})}});
  openSceneInEditor(id);
  projectChanged();
  renderSceneList();
  sceneNameInput.focus();
  sceneNameInput.select();
};
function replayEdit(redo) {
  finishDrag();
  const source = redo ? redoHistory : undoHistory;
  const destination = redo ? undoHistory : redoHistory;
  const entry = source.pop();
  if (!entry) return;
  const snapshot = redo ? entry.after : entry.before;
  clearScene();
  setCatalog(snapshot.badgeCatalog);
  sceneScripts=snapshot.scripts;
  sceneRules = snapshot.sceneRules;
  playerRules = snapshot.playerRules;
  playerSettings = snapshot.playerSettings;
  terrain = snapshot.terrain ?? null;
  renderTerrain();
  objectives = snapshot.objectives;
  hud = snapshot.hud;
  vectorLayout = snapshot.vectorLayout;
  lighting = snapshot.lighting;
  category = snapshot.category;
  applyLighting();
  for (const object of snapshot.objects) add(object.assetId,object.x,object.z,object.y,object);
  if (snapshot.title!==undefined) $('title').value = snapshot.title;
  setSelection(snapshot.selectedIds.map(id=>meshes.get(id).userData.object));
  destination.push(entry);
  projectChanged();
  status(redo ? 'Ação refeita.' : 'Ação desfeita.');
}
function isChaseTarget(object) {
  return Boolean(object.components?.pursue) || object.behavior==='monster-spawn';
}
function setObjectEnabled(object,enabled) {
  if(enabled&&disabledObjectIds.has(object.id))startTweens(object.id,object.components);
  if (enabled) disabledObjectIds.delete(object.id);
  else disabledObjectIds.add(object.id);
  if (!object.vectorId && !isEncounterMarker(object)) meshes.get(object.id).visible = enabled;
}
function showObjectActivation(object) {
  $('object-activation').hidden = !object;
  const activation = object?.activation;
  $('activation-disabled').checked = Boolean(activation && activation.startsDisabled!==false);
  $('activation-channel').value = activation?.channel ?? '';
}
$('activation-disabled').onchange = event=>editScene(()=>{
  const [object] = selection;
  if (selection.length!==1 || isEncounterMarker(object)) return;
  if (event.target.checked || object.activation) {
    object.activation = {channel:object.activation?.channel ?? 'principal',startsDisabled:event.target.checked};
  }
  showObjectActivation(object);
});
$('activation-channel').onchange = event=>editScene(()=>{
  const [object] = selection;
  if (selection.length!==1 || isEncounterMarker(object)) return;
  const startsDisabled = Boolean(object.activation && object.activation.startsDisabled!==false);
  const channel = event.target.value.trim() || (startsDisabled ? 'principal' : '');
  if (channel) object.activation = {channel,startsDisabled};
  else delete object.activation;
  showObjectActivation(object);
});
const refreshComponents=setupComponentPicker();
function showObjectComponents(object) {
  $('open-dialogue-editor').hidden=!object;
  showObjectActivation(object);
  pathEditor.show(object);
  seatEditor.show(object);
  $('object-components').hidden = !object;
  const pursuit = object?.components?.pursue;
  $('pursue-enabled').checked = Boolean(pursuit);
  $('checkpoint-enabled').checked = Boolean(object?.components?.checkpoint);
  $('pursue-settings').hidden = !pursuit;
  $('pursue-stop').value=pursuit?.stopDistance??0;
  $('pursue-speed').value = pursuit?.speed ?? '';
  $('pursue-vision').checked=Boolean(pursuit?.vision);
  $('pursue-vision-fields').hidden=!pursuit?.vision;
  $('patrol-help').hidden=!(pursuit && object?.components?.path);
  for(const [field,value] of Object.entries(defaultVision))$('pursue-vision-'+field).value=pursuit?.vision?.[field] ?? value;
  const damage = object?.components?.damageOnTouch;
  $('touch-damage-enabled').checked = Boolean(damage);
  $('touch-damage-settings').hidden = !damage;
  $('touch-damage-amount').value = damage?.amount ?? defaultTouchDamage.amount;
  $('touch-damage-interval').value = damage?.interval ?? defaultTouchDamage.interval;
  $('water-enabled').checked=Boolean(object?.components?.water);
  $('water-settings').hidden=!object?.components?.water;
  for(const [field,fallback] of Object.entries(defaultWater)){
    $('water-'+field).value=object?.components?.water?.[field] ?? fallback;
  }
  showVehicleComponents(object);
  const health = object?.components?.health;
  $('object-health-enabled').closest('label').hidden = !health && catalog.get(object?.assetId)?.prefab==='empty';
  $('object-health-enabled').checked = Boolean(health);
  $('object-damage-multiplier').value = health?.multiplier ?? 1;
  $('object-health-settings').hidden = !health;
  $('object-health-max').value = health?.health ?? defaultObjectHealth.health;
  $('object-health-bar').checked=!!health?.showBar;
  $('object-health-hide').checked = health?.hide ?? defaultObjectHealth.hide;
  for (const [id,weapon] of Object.entries(weapons)) $('damage-'+id).value = health?.damage?.[id] ?? weapon.damage;
  const light = object?.components?.light;
  const lens=object?.components?.camera;
  $('scene-camera-enabled').checked=Boolean(lens);
  $('scene-camera-settings').hidden=!lens;
  $('scene-camera-fov').value=lens?.fov??48;
  $('scene-camera-color').value=lens?.color??'#000000';
  $('scene-camera-alpha').value=lens?.alpha??0;
  $('scene-camera-off').checked=Boolean(lens?.startsOff);
  $('scene-camera-hint').hidden=playerSettings.enabled===false;
  $('point-light-enabled').checked = Boolean(light);
  $('point-light-settings').hidden = !light;
  $('point-light-starts-off').checked=Boolean(light?.startsOff);
  const spotlight=light?.type==='spot';
  $('point-light-angle-field').hidden=!spotlight;
  $('spotlight-direction').hidden=!spotlight;
  for (const [field,fallback] of Object.entries(defaultPointLight)) $('point-light-'+field).value = light?.[field] ?? fallback;
  for(const slot of tweenSlots){
    const tween=object?.components?.[slot];
    $(slot+'-enabled').checked=Boolean(tween);
    $(slot+'-settings').hidden=!tween;
    if(tween){
      for(const key of ['type','delay','duration','x','y','z','alpha'])$(slot+'-'+key).value=tween[key];
      $(slot+'-axes').hidden=tween.type==='fade';
      $(slot+'-fade').hidden=tween.type!=='fade';
      $(slot+'-tint').checked=Boolean(tween.color);
      $(slot+'-color').hidden=!tween.color;
      $(slot+'-color').value=tween.color??'#ffffff';
      $(slot+'-autoplay').checked=tween.autoPlay;
    }
  }
  const emitter=object?.components?.particles;
  $('particles-enabled').checked=Boolean(emitter);
  $('particle-settings').hidden=!emitter;
  $('particles-starts-off').checked=Boolean(emitter?.startsOff);
  for(const [field,fallback] of Object.entries(defaultParticles))$('particle-'+field).value=emitter?.[field] ?? fallback;
  const pickup = object?.behavior==='collect' ? object.components?.inventoryPickup : undefined;
  $('inventory-pickup-label').hidden = object?.behavior!=='collect';
  $('inventory-pickup-enabled').checked = Boolean(pickup);
  $('inventory-pickup-settings').hidden = !pickup;
  $('inventory-pickup-item').value = pickup?.item ?? '';
  $('inventory-pickup-amount').value = pickup?.amount ?? 1;
  $('inventory-pickup-touch').checked = pickup?.onTouch ?? false;
  $('inventory-pickup-per-player').checked=Boolean(pickup?.perPlayer);
  const healing = object?.components?.healOnTouch;
  $('touch-heal-enabled').checked = Boolean(healing);
  $('touch-heal-settings').hidden = !healing;
  $('touch-heal-amount').value = healing?.amount ?? defaultTouchHeal.amount;
  $('touch-heal-consume').checked = healing?.consume ?? defaultTouchHeal.consume;
  refreshComponents();
}
function removeObjectLight(mesh) {
  const light=pointLights.get(mesh);
  if(!light)return;
  light.removeFromParent();
  light.target?.removeFromParent();
  light.dispose();
  pointLights.delete(mesh);
}
function syncPointLight(object) {
  const mesh=meshes.get(object.id);
  const config=object.components?.light;
  if(!config){removeObjectLight(mesh);return;}
  const spot=config.type==='spot';
  let light=pointLights.get(mesh);
  if(!light || Boolean(light.isSpotLight)!==spot){
    removeObjectLight(mesh);
    light=spot ? new T.SpotLight() : new T.PointLight();
    pointLights.set(mesh,light);
    scene.add(light);
    if(spot)scene.add(light.target);
  }
  light.color.set(config.color);
  light.intensity=config.intensity;
  light.distance=config.range;
  if(spot){
    light.angle=T.MathUtils.degToRad((config.angle ?? defaultPointLight.angle)/2);
    light.penumbra=.38;
  }
}
function configureFlashlight(){
  const config=playerSettings.flashlight;
  flashlightOn=Boolean(config?.startsOn);
  wearableFlashlightOn=undefined;
  if(config){
    if(!flashlight){
      flashlight=new T.SpotLight();
      flashlight.visible=false;
      scene.add(flashlight,flashlight.target);
    }
    flashlight.color.set(config.color);
    flashlight.intensity=config.intensity;
    flashlight.distance=config.range;
    flashlight.angle=T.MathUtils.degToRad(config.angle/2);
    flashlight.penumbra=.45;
  }
  updateFlashlightHUD();
}
function hasFlashlight(){
  return Boolean(playerSettings.flashlight) || accessoryLights(appearance).some(light=>light.type==='spot');
}
function isFlashlightOn(){
  return flashlightOn || (wearableFlashlightOn ??
    accessoryLights(appearance).some(light=>light.type==='spot' && !light.startsOff));
}
function updateFlashlightHUD(){
  const control=$('flashlight-hud');
  control.hidden=!playing || !hasFlashlight();
  control.setAttribute('aria-pressed',String(isFlashlightOn()));
}
function toggleFlashlight(){
  if(!playing || !health)return;
  setFlashlight(!isFlashlightOn());
}
function setFlashlight(enabled){
  if(!hasFlashlight())return false;
  flashlightOn=Boolean(playerSettings.flashlight) && enabled;
  wearableFlashlightOn=enabled;
  updateFlashlightHUD();
  return true;
}
function accessoryLightEnabled(owner,config){
  if(!playing)return true;
  if(owner===avatarModel && config.type==='spot' && wearableFlashlightOn!==undefined)return wearableFlashlightOn;
  return accessoryLightOverrides.get(owner.parent?.userData.object?.id) ?? !config.startsOff;
}
function hasObjectLight(object){
  return Boolean(object?.components?.light || accessoryLights(catalog.get(object?.assetId)?.appearance).length);
}
function updateFlashlight(){
  if(!flashlight)return;
  flashlight.visible=Boolean(playing && usesPlayer() && health && playerSettings.flashlight && flashlightOn);
  if(!flashlight.visible)return;
  if(isFirstPerson()){
    camera.getWorldDirection(flashlightDirection);
    flashlight.position.copy(camera.position);
  }else{
    avatar.getWorldDirection(flashlightDirection);
    flashlight.position.copy(avatar.position);
    flashlight.position.y+=halfHeight*.55;
  }
  flashlight.target.position.copy(flashlight.position).add(flashlightDirection);
}
$('flashlight-hud').onclick=toggleFlashlight;
function setObjectComponent(object,name,value) {
  const components = {...object.components};
  if (value) components[name] = value;
  else delete components[name];
  if (Object.keys(components).length) object.components = components;
  else delete object.components;
  if (name==='light') syncPointLight(object);
  if (name==='particles') particles.set(meshes.get(object.id),value);
  showObjectComponents(object);
}
for (const [id,component,initial] of [
  ['pursue-enabled','pursue',{}],
  ['scene-camera-enabled','camera',{fov:48}],
  ['point-light-enabled','light',defaultPointLight],
  ['particles-enabled','particles',defaultParticles],
  ['object-health-enabled','health',defaultObjectHealth],
  ['vehicle-enabled','vehicle',defaultVehicle],
  ['race-gate-enabled','raceGate',defaultRaceGate],
  ['water-enabled','water',defaultWater],
  ['checkpoint-enabled','checkpoint',{}],
  ['touch-damage-enabled','damageOnTouch',defaultTouchDamage],
  ['touch-heal-enabled','healOnTouch',defaultTouchHeal],
  ['inventory-pickup-enabled','inventoryPickup',{item:'Chave',amount:1,onTouch:true}]
]) {
  $(id).onchange = event=>editScene(()=>{
    const [object] = selection;
    if (selection.length!==1 || isEncounterMarker(object)) return;
    if (component==='light' && event.target.checked && pointLights.size>=12) {
      event.target.checked = false;
      status('Use até 12 luzes locais por cena.');
      return;
    }
    setObjectComponent(object,component,event.target.checked ? {...initial} : null);
  });
}
for(const slot of tweenSlots){
  $(slot+'-enabled').onchange=e=>editScene(()=>{
    const [object]=selection;
    if(selection.length===1)setObjectComponent(object,slot,e.target.checked?tweenDefaults(object):null);
  });
  $(slot+'-type').onchange=e=>editScene(()=>{
    const [object]=selection,old=object.components[slot];
    const next=tweenDefaults(object,e.target.value);
    setObjectComponent(object,slot,{...next,delay:old.delay,duration:old.duration,autoPlay:old.autoPlay});
  });
  for(const key of ['delay','duration','x','y','z','alpha','autoplay','color','tint']){
    $(slot+'-'+key).onchange=({target})=>{
      const value=target.type==='number'?target.valueAsNumber:target.type==='checkbox'?target.checked:target.value;
      if(!target.checkValidity()||Number.isNaN(value)){showObjectComponents(selection[0]);return}
      editScene(()=>key==='tint'?updateComponentField(slot,'color',value?'#ffffff':undefined):updateComponentField(slot,key==='autoplay'?'autoPlay':key,value));
    };
  }
}
$('scene-camera-fov').onchange=e=>editScene(()=>updateComponentField('camera','fov',componentNumber(e.target,48)));
$('scene-camera-color').onchange=e=>editScene(()=>{
  const [object]=selection;
  const lens=object?.components?.camera;
  if(selection.length===1&&lens)setObjectComponent(object,'camera',{alpha:1,...lens,color:e.target.value});
});
$('scene-camera-alpha').onchange=e=>editScene(()=>updateComponentField('camera','alpha',componentNumber(e.target,0)));
$('scene-camera-off').onchange=e=>editScene(()=>updateComponentField('camera','startsOff',e.target.checked));
$('scene-camera-copy').onclick=()=>{
  const [object]=selection;
  if(selection.length!==1||!object.components?.camera||playing||previewingScene)return;
  editScene(()=>{
    const position=camera.position.clone().clamp(positionMin,positionMax);
    const rotation=new T.Euler().setFromQuaternion(camera.quaternion,'XYZ');
    for(const axis of ['x','y','z']){
      object[axis]=position[axis];
      object[rotationFields[axis]]=T.MathUtils.radToDeg(rotation[axis]);
    }
    object.components.camera.fov=camera.fov;
    syncMesh(object);
    setSelection([object]);
  });
};
function updateComponentField(component,field,value) {
  const [object] = selection;
  const current = object?.components?.[component];
  if (selection.length!==1 || !current) return;
  const next = {...current,[field]:value};
  if (value===undefined) delete next[field];
  setObjectComponent(object,component,next);
}
function showVehicleComponents(object) {
  const vehicle=object?.components?.vehicle, gate=object?.components?.raceGate;
  $('vehicle-enabled').checked=Boolean(vehicle);
  $('vehicle-settings').hidden=!vehicle;
  $('vehicle-botSpeed').closest('label').hidden=driveMode(vehicle)!=='cpu';
  $('vehicle-seatHeight').disabled=Boolean(object?.components?.seats);
  $('race-gate-enabled').checked=Boolean(gate);
  $('race-gate-settings').hidden=!gate;
  $('race-laps-field').hidden=!gate?.finish;
  $('race-countdown-field').hidden=gate?.order!==1;
  for(const [prefix,settings,defaults] of [['vehicle',vehicle,defaultVehicle],['race',gate,defaultRaceGate]]){
    for(const [field,fallback] of Object.entries(defaults)){
      const input=$(prefix+'-'+field);
      if(field==='driveMode')input.value=driveMode(settings);
      else if(input.type==='checkbox')input.checked=settings?.[field] ?? fallback;
      else input.value=settings?.[field] ?? fallback;
    }
  }
}
for (const [prefix,component,defaults] of [['vehicle','vehicle',defaultVehicle],['race','raceGate',defaultRaceGate]]) {
  for (const [field,fallback] of Object.entries(defaults)) {
    const input=$(prefix+'-'+field);
    input.onchange=()=>editScene(()=>{
      if(field==='driveMode'){
        const object=selection[0],vehicle=object.components.vehicle;
        const trackWidth=input.value!=='manual' && !(vehicle.trackWidth>2)?11:vehicle.trackWidth;
        setObjectComponent(object,'vehicle',{...vehicle,driveMode:input.value,trackWidth});
        return;
      }
      const value=input.type==='checkbox'?input.checked:componentNumber(input,fallback);
      updateComponentField(component,field,['order','laps','countdown'].includes(field)?Math.round(value):value);
    });
  }
}
for(const [field,fallback] of Object.entries(defaultWater)){
  const input=$('water-'+field);
  input.onchange=()=>editScene(()=>updateComponentField('water',field,componentNumber(input,fallback)));
}
function componentNumber(input,fallback) {
  const value = input.valueAsNumber;
  return Number.isFinite(value) ? T.MathUtils.clamp(value,Number(input.min),Number(input.max)) : fallback;
}
$('object-damage-multiplier').onchange = event=>editScene(()=>{
  const value = componentNumber(event.target,1);
  updateComponentField('health','multiplier',value);
  event.target.value = value;
});
$('object-health-max').onchange = event=>editScene(()=>updateComponentField('health','health',Math.round(componentNumber(event.target,100))));
$('object-health-bar').onchange=event=>editScene(()=>updateComponentField('health','showBar',event.target.checked));
$('object-health-hide').onchange = event=>editScene(()=>updateComponentField('health','hide',event.target.checked));
for (const [id,weapon] of Object.entries(weapons)) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  label.textContent = 'Dano de '+weapon.name;
  Object.assign(input,{id:'damage-'+id,type:'number',min:'0',max:'10000'});
  input.onchange = ()=>{
    const health = selection[0]?.components?.health;
    if (!health) return;
    const amount = Math.round(componentNumber(input,weapon.damage));
    editScene(()=>updateComponentField('health','damage',{...health.damage,[id]:amount}));
  };
  label.append(input);
  $('object-weapon-damage').append(label);
}

const playerDialog = $('player-settings');
const playerCameraType=$('player-camera');
const playerPerspective=$('player-perspective');
function syncPlayerCameraFields(){
  $('player-perspective-field').hidden=playerCameraType.value!=='third';
  $('camera-distance-field').hidden=playerCameraType.value!=='elevated';
}
playerCameraType.onchange=syncPlayerCameraFields;
const usesPlayer=()=>playerSettings.enabled!==false;
const playerEnabled=$('player-enabled');
function syncPlayerEnabled(){
  $('player-options').disabled=!playerEnabled.checked;
}
playerEnabled.onchange=syncPlayerEnabled;
function openPlayerSettings() {
  playerEnabled.checked=usesPlayer();
  syncPlayerEnabled();
  const looks=$('player-look');
  looks.replaceChildren(new Option('Avatar do jogador',''));
  if(playerSettings.appearance)looks.add(new Option('Personagem atual','current'));
  for(const item of catalog.values())if(item.prefab==='character'&&item.appearance&&!item.archived)looks.add(new Option(item.name,item.id));
  looks.value=playerSettings.appearance?'current':'';
  $('player-distance').value=playerSettings.cameraDistance??19;
  $('player-weapon').replaceChildren(new Option('Nenhuma',''),...weaponEntries(playerSettings.weapon).map(([id,weapon])=>new Option(weapon.name,id)));
  $('player-weapon').value = playerSettings.weapon ?? '';
  $('player-health').value = playerSettings.health;
  $('player-speed').value = playerSettings.speed;
  $('player-jump-height').value = playerSettings.jumpHeight;
  $('player-jump-duration').value = playerSettings.jumpDuration;
  $('player-max-jumps').value = playerSettings.maxJumps;
  $('player-friendly-fire').checked=Boolean(playerSettings.friendlyFire);
  $('player-restart-on-death').checked=Boolean(playerSettings.restartOnDeath);
  const platform=playerSettings.camera==='platform';
  playerCameraType.value=platform || playerSettings.camera==='elevated'?playerSettings.camera:'third';
  playerPerspective.value=playerCameraType.value!=='third' ? 'both' : playerSettings.camera;
  syncPlayerCameraFields();
  $('player-assist').checked=!!playerSettings.meleeAssist;
  $('player-punch-damage').value = playerSettings.punchDamage;
  $('player-punch-range').value = playerSettings.punchRange;
  playerDialog.showModal();
}
$('player-settings-form').onsubmit = event=>{
  event.preventDefault();
  const weapon = $('player-weapon').value;
  editScene(()=>{
    playerSettings = {modelRig:playerSettings.modelRig,orbitStart:playerSettings.orbitStart,enabled:playerEnabled.checked,camera:playerCameraType.value==='third'?playerPerspective.value:playerCameraType.value,
      cameraDistance:componentNumber($('player-distance'),19),
      appearance:$('player-look').value==='current'?playerSettings.appearance:catalog.get($('player-look').value)?.appearance,
      weapon:weaponById(weapon) ? weapon : null,
      health:Math.round(componentNumber($('player-health'),defaultPlayerSettings.health)),
      speed:componentNumber($('player-speed'),defaultPlayerSettings.speed),
      jumpHeight:componentNumber($('player-jump-height'),defaultPlayerSettings.jumpHeight),
      jumpDuration:componentNumber($('player-jump-duration'),defaultPlayerSettings.jumpDuration),
      friendlyFire:$('player-friendly-fire').checked,
      restartOnDeath:$('player-restart-on-death').checked,
      maxJumps:Math.round(componentNumber($('player-max-jumps'),defaultPlayerSettings.maxJumps)),
      ...(playerSettings.flashlight ? {flashlight:playerSettings.flashlight} : {}),
      meleeAssist:$('player-assist').checked,
      punchDamage:Math.round(componentNumber($('player-punch-damage'),defaultPlayerSettings.punchDamage)),
      punchRange:componentNumber($('player-punch-range'),defaultPlayerSettings.punchRange)};
    $('scene-camera-hint').hidden=!usesPlayer();
  });
  playerDialog.close();
};
$('particle-apply').onclick=()=>editScene(()=>{
  const [object]=selection;
  const preset=particlePresets[$('particle-preset').value];
  if(selection.length===1 && object.components?.particles && preset)setObjectComponent(object,'particles',{...preset,startsOff:object.components.particles.startsOff});
});
$('particles-starts-off').onchange=event=>editScene(()=>updateComponentField('particles','startsOff',event.target.checked));
$('point-light-starts-off').onchange=event=>editScene(()=>updateComponentField('light','startsOff',event.target.checked));
$('particle-color').onchange=event=>editScene(()=>updateComponentField('particles','color',event.target.value));
for(const field of ['rate','lifetime','size','speed','spread','gravity','offset']){
  $('particle-'+field).onchange=event=>editScene(()=>{
    const value=componentNumber(event.target,defaultParticles[field]);
    updateComponentField('particles',field,field==='rate' ? Math.round(value) : value);
  });
}
$('point-light-color').onchange = event=>editScene(()=>updateComponentField('light','color',event.target.value));
$('point-light-type').onchange = event=>editScene(()=>updateComponentField('light','type',event.target.value));
for (const field of ['intensity','range','angle','height']) {
  $('point-light-'+field).onchange = event=>editScene(()=>updateComponentField('light',field,componentNumber(event.target,defaultPointLight[field])));
}
$('pursue-vision').onchange=event=>editScene(()=>
  updateComponentField('pursue','vision',event.target.checked ? {...defaultVision} : undefined));
for(const field of ['range','angle']){
  $('pursue-vision-'+field).onchange=event=>editScene(()=>{
    const vision=selection[0]?.components?.pursue?.vision;
    if(vision)updateComponentField('pursue','vision',{...vision,[field]:componentNumber(event.target,defaultVision[field])});
  });
}
$('pursue-stop').onchange=event=>editScene(()=>updateComponentField('pursue','stopDistance',componentNumber(event.target,0)));
$('pursue-speed').onchange = event=>editScene(()=>updateComponentField('pursue','speed',componentNumber(event.target)));

$('touch-damage-amount').onchange = event=>editScene(()=>{
  updateComponentField('damageOnTouch','amount',Math.round(componentNumber(event.target,defaultTouchDamage.amount)));
});
$('touch-damage-interval').onchange = event=>editScene(()=>{
  updateComponentField('damageOnTouch','interval',componentNumber(event.target,defaultTouchDamage.interval));
});

$('touch-heal-amount').onchange = event=>editScene(()=>{
  updateComponentField('healOnTouch','amount',Math.round(componentNumber(event.target,defaultTouchHeal.amount)));
});
$('touch-heal-consume').onchange = event=>editScene(()=>{
  updateComponentField('healOnTouch','consume',event.target.checked);
});

$('inventory-pickup-item').onchange = event=>editScene(()=>updateComponentField('inventoryPickup','item',event.target.value.trim() || 'Chave'));
$('inventory-pickup-amount').onchange = event=>editScene(()=>updateComponentField('inventoryPickup','amount',Math.round(componentNumber(event.target,1))));
$('inventory-pickup-touch').onchange = event=>editScene(()=>updateComponentField('inventoryPickup','onTouch',event.target.checked));
$('inventory-pickup-per-player').onchange = event=>editScene(()=>updateComponentField('inventoryPickup','perPlayer',event.target.checked));

function encounterSettings(object) {
  const rules = {...catalog.get(object.assetId).settings,...object.encounter};
  if (rules.action==='chase') rules.action = 'enable';
  return rules;
}
function rulesForZone(object) {
  return zoneRules(object,catalog.get(object.assetId)?.settings);
}
const lightingDialog = $('lighting-dialog');
function renderLightingControls() {
  const settings = {...defaultLighting,...lighting};
  for (const [field,value] of Object.entries(settings)) {
    const input = $('light-'+field);
    if ((field==='fog'||field==='shadows')) input.checked = value;
    else input.value = value;
  }
  $('light-visibility').disabled = !settings.fog;
}
$('open-lighting').onclick = ()=>{
  renderLightingControls();
  lightingDialog.showModal();
};
for (const [field,initial] of Object.entries(defaultLighting)) {
  $('light-'+field).onchange = ({target:input})=>{
    const value = typeof initial==='number' ? componentNumber(input,initial)
      : (field==='fog'||field==='shadows') ? input.checked : input.value;
    editScene(()=>{ lighting = {...lighting,[field]:value}; applyLighting(); });
    renderLightingControls();
  };
}
for (const [preset,config] of Object.entries({
  day:{sky:'#82b8ed',ambient:2.4,sun:3,sunColor:'#fff2d0',fog:false},
  night:{sky:'#12182a',ambient:.65,sun:.35,sunColor:'#8dafff',fog:true,visibility:55},
  default:{}
})) {
  $('lighting-'+preset).onclick = ()=>{
    editScene(()=>{ lighting = config; applyLighting(); });
    renderLightingControls();
  };
}

const objectiveDialog = $('game-settings');
const categoryInput = $('game-category');
fillCategorySelect(categoryInput);
categoryInput.onchange = ()=>editScene(()=>{ category = categoryInput.value; });
const hudLabels = {health:'Vida',collectibles:'Coletados',points:'Pontos',inventory:'Inventário',objectives:'Etapa atual'};
function renderGameSettings() {
  categoryInput.value = category;
  const list = $('objective-steps');
  list.replaceChildren();
  for (const [index,stage] of objectives.entries()) {
    const row = document.createElement('li');
    const name = document.createElement('input');
    name.maxLength = 90;
    name.value = stage.title;
    name.setAttribute('aria-label','Nome da etapa '+(index+1));
    name.onchange = ()=>{
      const title = name.value.trim() || stage.title;
      editScene(()=>{ objectives = objectives.map(item=>item.id===stage.id ? {...item,title} : item); });
      name.value = title;
    };
    row.append(name);
    for (const [label,marker,offset] of [['Subir','↑',-1],['Descer','↓',1],['Remover','×',0]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = marker;
      button.setAttribute('aria-label',label+' etapa '+(index+1));
      button.disabled = index+offset<0 || index+offset>=objectives.length;
      button.onclick = ()=>{
        editScene(()=>{
          const next = objectives.slice();
          const [item] = next.splice(index,1);
          if (offset) next.splice(index+offset,0,item);
          objectives = next;
        });
        renderGameSettings();
      };
      row.append(button);
    }
    list.append(row);
  }
  $('add-objective').hidden = objectives.length>=12;
  const starts=$('objectives-autostart');
  starts.checked=hud.objectivesAtStart!==false;
  starts.onchange=()=>editScene(()=>{hud={...hud,objectivesAtStart:starts.checked};});
  const options = $('hud-options');
  options.replaceChildren();
  for (const [key,label] of Object.entries(hudLabels)) {
    const wrapper = document.createElement('label');
    wrapper.className = 'feature-check';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = hud[key]!==false;
    checkbox.onchange = ()=>editScene(()=>{ hud = {...hud,[key]:checkbox.checked}; });
    wrapper.append(checkbox,label);
    options.append(wrapper);
  }
}
$('open-game-settings').onclick = ()=>{
  renderGameSettings();
  objectiveDialog.showModal();
};
$('add-objective').onsubmit = event=>{
  event.preventDefault();
  const input = $('objective-title');
  const title = input.value.trim();
  if (!title || objectives.length>=12) return;
  editScene(()=>{ objectives = [...objectives,{id:T.MathUtils.generateUUID().toLowerCase(),title}]; });
  input.value = '';
  renderGameSettings();
  if (objectives.length<12) input.focus();
};

const soundLibrary = setupSoundLibrary(api);
const eventOptions = {
  identifyEvents,
  sceneTargets,
  propertySource:object=>object.vectorId ? vectorLayout?.elements.find(item=>item.id===object.vectorId) : object,
  hasFlashlight,hasObjectLight,
  modelClips:object=>object.vectorId
    ? vectorClipsForObject(vectorLayout,object.vectorId)
    : (catalog.get(object.assetId)?.animations ?? []).filter(clip=>clip.tracks.length),
  isCharacter:object=>catalog.get(object.assetId)?.prefab==='character',
  uploadedSounds:soundLibrary.list,
  objectives:()=>objectives,
  sources:()=>[playerSource,...objects,...drawingObjects(),...interfaceObjects()],
  sourceName:object=>object===playerSource ? 'Jogador' : pieceName(object),
  rulesFor:zone=>zone===playerSource ? playerRules : zone ? rulesForZone(zone) : sceneRules,
  saveRules:(zone,rules)=>editScene(()=>writeRules(zone,rules))
};
function writeRules(zone,rules){
    if (!zone) { sceneRules = rules; return; }
    if (zone===playerSource) { playerRules = rules; return; }
    if (zone.vectorId) {
      vectorLayout={...vectorLayout,elements:vectorLayout.elements.map(item=>item.id===zone.vectorId ? {...item,eventRules:rules} : item)};
      vectorEditor.refresh();
      renderSceneObjects();
      return;
    }
    zone.eventRules = rules;
    if (selection.length===1 && selection[0]===zone && isEncounterMarker(zone)) showEncounterSettings(zone);
  }
const openEventSheet=setupEventSheet(eventOptions);
const graph=setupGraph({
  ...eventOptions,openEventSheet,editScene,writeRules,replayEdit,
  selected:()=>vectorEditor.isActive()?vectorEditor.selectionId():selection[0]?.id,
  show3D:()=>vectorEditor.show3D(),
  copyIds:()=>++eventSequence
});
$('open-events').onclick = () => openEventSheet();
$('open-zone-events').onclick = () => openEventSheet(selection[0]?.id,true);
$('open-object-events').onclick = () => openEventSheet(selection[0]?.id,true);
$('open-dialogue-editor').onclick=()=>{
  if(selection.length===1 && !isEncounterMarker(selection[0]))openDialogueEditor(selection[0]);
};
function showExecutionMode(execution,action) {
  const disable = action==='disable';
  const state = disable ? 'ativos' : 'desativados';
  const verb = disable ? 'Desativa' : 'Habilita';
  $('encounter-execution-help').textContent = execution==='all'
    ? verb+' todos os objetos '+state+' do canal.'
    : verb+' um objeto do canal escolhido ao acaso entre os '+state+'.';
}
function showEncounterSettings(object) {
  const rules = encounterSettings(object);
  const trigger = object.behavior==='trigger';
  $('encounter-heading').textContent = trigger ? 'Gatilho de ativação' : 'Ponto de aparição';
  const advanced = trigger && Boolean(object.eventRules);
  $('advanced-event-note').hidden = !advanced;
  $('trigger-rules').hidden = !trigger || advanced;
  $('encounter-channel').parentElement.hidden = advanced;
  if (trigger) {
    showExecutionMode(rules.execution,rules.action);
    $('encounter-interval-field').hidden = rules.event!=='while';
  }
  for (const field of encounterFields) {
    $('encounter-'+field).value = rules[field] ?? '';
  }
}
for (const field of encounterFields) {
  const input = $('encounter-'+field);
  input.onchange = ()=>editScene(()=>{
    const [object] = selection;
    if (selection.length!==1 || !isEncounterMarker(object)) return;
    const rules = encounterSettings(object);
    const value = input.type==='number'
      ? Number.isFinite(input.valueAsNumber) ? T.MathUtils.clamp(input.valueAsNumber,Number(input.min),Number(input.max)) : rules[field]
      : input.value.trim() || rules[field];
    if (value!==rules[field]) object.encounter = {...rules,[field]:value};
    if (field==='execution' || field==='action') showExecutionMode($('encounter-execution').value,$('encounter-action').value);
    if (field==='event') $('encounter-interval-field').hidden = value!=='while';
    input.value = value;
  });
}
function showField(object,field) {
  const value = object[field];
  $(field).value = Object.values(rotationFields).includes(field) ? Math.round(value*100)/100 : value;
}
function updateEditorHint() {
  $('hint').textContent = hints[transform.mode]+' · Shift+clique para selecionar várias peças';
}
$('grid-snap').onclick = ()=>{
  finishDrag();
  gridSnap = !gridSnap;
  $('grid-snap').setAttribute('aria-pressed',String(gridSnap));
  attachSelection();
};
for (const mode of transformModes) {
  $(mode+'-tool').onclick = ()=>{
    finishDrag();
    transform.axis = null;
    transform.setMode(mode);
    for (const tool of transformModes) {
      $(tool+'-tool').setAttribute('aria-pressed',String(tool===mode));
    }
    updateEditorHint();
  };
}
for (const field of fields) $(field).onchange = event=>editScene(()=>{
  if (selection.length!==1) return;
  const [selected] = selection;
  const input = event.target;
  if (field==='behavior') selected[field]=input.value;
  else {
    const value = input.valueAsNumber;
    if (Number.isFinite(value)) selected[field]=T.MathUtils.clamp(value,Number(input.min),input.max===''?Infinity:Number(input.max));
    input.value=selected[field];
  }
  syncMesh(selected);
  updateSelectionBounds();
});
function removeSelected() {
  const removed=new Set(selection.map(o=>o.id));
  sceneScripts=sceneScripts.map(s=>({...s,bindings:s.bindings.filter(b=>!removed.has(b.target))}));
  for (const object of selection) {
    disposeItem(meshes.get(object.id));
    meshes.delete(object.id);
    objects.splice(objects.indexOf(object),1);
  }
  select(null);
}
$('remove').onclick = ()=>editScene(removeSelected);
const ray = new T.Raycaster();
const plane = new T.Plane(new T.Vector3(0,1,0));
const intersection = new T.Vector3();
const canvas = renderer.domElement;
const touchInput=createTouchInput($('viewport'),canvas);
const pointer = new T.Vector2();
const catalogDragType = 'application/x-mundo-lab-asset';
let selectionPress, objectDrag;

function aimRay(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(
    (event.clientX-rect.x)/rect.width*2-1,
    1-(event.clientY-rect.y)/rect.height*2
  );
  ray.setFromCamera(pointer,camera);
}
function finishDrag() {
  if (!objectDrag) return;
  const {pointerId,axis,before} = objectDrag;
  objectDrag = null;
  if (axis) transform.pointerUp(null);
  canvas.classList.remove('moving-object');
  controls.enabled = !playing;
  if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
  if (selection.length>1) attachSelection();
  recordEdit(before);
}
canvas.addEventListener('pointerdown',event=>{
  if (playing || terrainTool.active() || objectDrag || event.button!==0 || !event.isPrimary) return;
  aimRay(event);
  if (!event.shiftKey && selection.length && event.pointerType==='mouse') {
    transform.getHelper().updateMatrixWorld(true);
    transform.pointerHover(pointer);
    if (['X','Y','Z'].includes(transform.axis)) {
      transform.getHelper().updateMatrixWorld(true);
      selectionPress = null;
      transform.pointerDown({x:pointer.x,y:pointer.y,button:0});
      startDrag(event,{axis:true});
      return;
    }
  }
  const hit = ray.intersectObjects([...meshes.values()],true)[0];
  let itemRoot = hit?.object;
  while (itemRoot && !itemRoot.userData.object) itemRoot = itemRoot.parent;
  const object = itemRoot?.userData.object;
  if (!object || event.shiftKey || !selection.includes(object) ||
      event.pointerType!=='mouse' || transform.mode!=='translate') {
    selectionPress = {id:event.pointerId,x:event.clientX,y:event.clientY,extend:event.shiftKey,object};
    return;
  }
  selectionPress = null;
  plane.constant = -hit.point.y;
  startDrag(event,{
    object,startX:event.clientX,startY:event.clientY,
    offsetX:object.x-hit.point.x,offsetZ:object.z-hit.point.z
  });
},true);
function startDrag(event,drag) {
  objectDrag = {...drag,pointerId:event.pointerId,before:sceneSnapshot()};
  if (selection.length>1) objectDrag.group = captureGroup();
  controls.enabled = false;
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('moving-object');
  event.stopImmediatePropagation();
}
canvas.addEventListener('pointermove',event=>{
  const drag = objectDrag;
  if (!drag) {
    if (selectionPress?.id===event.pointerId &&
        Math.hypot(event.clientX-selectionPress.x,event.clientY-selectionPress.y)>5) selectionPress.moved=true;
    if (!playing && selection.length && !selectionPress && event.buttons===0) {
      aimRay(event);
      transform.pointerHover(pointer);
    }
    return;
  }
  if (drag.pointerId!==event.pointerId) return;
  if (drag.axis) {
    aimRay(event);
    transform.pointerMove({x:pointer.x,y:pointer.y,button:-1});
    return;
  }
  if (Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<4 && !drag.moved) return;
  drag.moved = true;
  aimRay(event);
  if (!ray.ray.intersectPlane(plane,intersection)) return;
  const snap = snapsToGrid(selection) && !drag.group;
  const x = snapPosition(intersection.x+drag.offsetX,snap);
  const z = snapPosition(intersection.z+drag.offsetZ,snap);
  if (drag.group) {
    const origin = drag.group.entries.find(entry=>entry.object===drag.object).position;
    applyGroup(drag.group,'translate',new T.Vector3(x-origin.x,0,z-origin.z));
    return;
  }
  drag.object.x = T.MathUtils.clamp(x,-80,80);
  drag.object.z = T.MathUtils.clamp(z,-80,80);
  syncMesh(drag.object);
  updateSelectionBounds();
  $('x').value = drag.object.x;
  $('z').value = drag.object.z;
});
function captureGroup() {
  const entries = selection.map(object=>{
    const mesh = meshes.get(object.id);
    return {object,position:mesh.position.clone(),rotation:mesh.quaternion.clone(),scale:mesh.scale.clone()};
  });
  const origins = new T.Box3().setFromPoints(entries.map(entry=>entry.position));
  return {
    entries,center:groupPivot.position.clone(),
    minOffset:positionMin.clone().sub(origins.min),
    maxOffset:positionMax.clone().sub(origins.max)
  };
}
function applyGroup(group,mode,value) {
  const change = value.clone();
  if (mode==='translate') {
    if (snapsToGrid(selection)) {
      for (const axis of axes) change[axis] = Math.round(change[axis]);
    }
    change.clamp(group.minOffset,group.maxOffset);
  }
  if (mode==='scale') {
    const axis = transform.axis.toLowerCase();
    change[axis] = Math.max(0,change[axis]);
  }
  const positions = group.entries.map(({position})=>{
    if (mode==='translate') return position.clone().add(change);
    const offset = position.clone().sub(group.center);
    if (mode==='rotate') offset.applyQuaternion(change);
    else offset.multiply(change);
    return offset.add(group.center);
  });
  if (positions.some(position=>axes.some(axis=>position[axis]<positionMin[axis]-1e-8 || position[axis]>positionMax[axis]+1e-8))) return;
  const orientation = new T.Euler();
  for (const [index,{object,rotation,scale}] of group.entries.entries()) {
    const next = positions[index].clamp(positionMin,positionMax);
    for (const axis of axes) object[axis] = next[axis];
    if (mode==='rotate') {
      orientation.setFromQuaternion(rotation.clone().premultiply(change));
      for (const axis of axes) object[rotationFields[axis]] = T.MathUtils.radToDeg(orientation[axis]);
    } else if (mode==='scale') {
      for (const axis of axes) object[scaleFields[axis]] = Math.max(0,scale[axis]*change[axis]);
    }
    syncMesh(object);
  }
  if (mode==='translate') groupPivot.position.copy(group.center).add(change);
  if (mode==='scale') groupPivot.scale.copy(change);
  updateSelectionBounds();
}
transform.addEventListener('objectChange',()=>{
  const {mode} = transform;
  if (objectDrag?.group) {
    const group = objectDrag.group;
    const value = mode==='translate' ? groupPivot.position.clone().sub(group.center)
      : mode==='rotate' ? groupPivot.quaternion : groupPivot.scale;
    applyGroup(group,mode,value);
    return;
  }
  const [selected] = selection;
  if (transform.mode==='rotate') {
    for (const [axis,field] of Object.entries(rotationFields)) {
      selected[field] = T.MathUtils.radToDeg(transform.object.rotation[axis]);
      showField(selected,field);
    }
  } else {
    const axis = transform.axis.toLowerCase();
    if (transform.mode==='scale') {
      const field = scaleFields[axis];
      const value = Math.round(transform.object.scale[axis]*100)/100;
      selected[field] = Math.max(0,value);
      showField(selected,field);
    } else {
      selected[axis] = Math.round(transform.object.position[axis]*100)/100;
      showField(selected,axis);
    }
  }
  syncMesh(selected);
  updateSelectionBounds();
});
canvas.addEventListener('pointerup',event=>{
  if (objectDrag?.pointerId===event.pointerId) {
    const {object,moved} = objectDrag;
    finishDrag();
    if (object && !moved && selection.length>1) select(object);
    return;
  }
  const press = selectionPress;
  if (press?.id!==event.pointerId || event.button!==0) return;
  selectionPress = null;
  if (playing || terrainTool.active() || press.moved || Math.hypot(event.clientX-press.x,event.clientY-press.y)>5) return;
  if (press.object && meshes.has(press.object.id)) select(press.object,press.extend);
  else if (!press.extend) select(null);
});
for (const type of ['pointercancel','lostpointercapture']) {
  canvas.addEventListener(type,event=>{
    if (objectDrag?.pointerId===event.pointerId) finishDrag();
    if (selectionPress?.id===event.pointerId) selectionPress=null;
  });
}
canvas.addEventListener('dragover',event=>{
  if (playing || !event.dataTransfer.types.includes(catalogDragType)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});
canvas.addEventListener('drop',event=>{
  const assetId = event.dataTransfer.getData(catalogDragType);
  if (playing || !event.dataTransfer.types.includes(catalogDragType) || !catalog.has(assetId)) return;
  event.preventDefault();
  aimRay(event);
  plane.constant = 0;
  if (!ray.ray.intersectPlane(plane,intersection) || Math.abs(intersection.x)>80 || Math.abs(intersection.z)>80) return;
  editScene(()=>{
    const snap = gridSnap && catalog.get(assetId).modular;
    const object = add(assetId,snapPosition(intersection.x,snap),snapPosition(intersection.z,snap));
    if (object) select(object);
  });
});

const playCameraFocus = new T.Vector3();
// The player collider climbs whole steps. Filter their height before using
// it for both ends of the camera boom so a stair never tilts the view.
let orbitHeight,orbitHeightMid;
function resetCameraFocus(){
  playCameraFocus.copy(avatar.position);
  orbitHeight=orbitHeightMid=avatar.position.y;
}
function followOrbitHeight(dt){
  const blend=1-Math.exp(-14*dt);
  orbitHeight+=(avatar.position.y-orbitHeight)*blend;
  orbitHeightMid+=(orbitHeight-orbitHeightMid)*blend;
  playCameraFocus.y+=(orbitHeightMid-playCameraFocus.y)*blend;
}
const playCameraAim = new T.Vector3();
const playCameraOffset = new T.Vector3();
const playCameraRay = new T.Raycaster();
const platformCamera=new T.OrthographicCamera(-9,9,5,-5,.05,110);
const scenePreviewCamera = camera.clone();
const scenePreviewPlatformCamera = platformCamera.clone();
const previewNavigation = $('scene-preview-navigation');
const previewKeys = new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','q','e','shift','r']);
const previewPosition = new T.Vector3(),previewDirection = new T.Vector3(),previewMotion = new T.Vector3();
let previewSpawn,previewDrag,previewYaw=0,previewPitch=0,previewZoom=1;

function resetPreviewNavigation() {
  previewSpawn = spawnCoordinates(sceneSpawn(editorSpawnDisabled));
  previewPosition.fromArray(previewSpawn);
  previewYaw = previewPitch = 0;
  previewZoom = 1;
}
function previewLookDirection() {
  const horizontal = Math.cos(previewPitch);
  return previewDirection.set(Math.sin(previewYaw)*horizontal,Math.sin(previewPitch),-Math.cos(previewYaw)*horizontal);
}
function movePreview(dt) {
  const right = Number(keys.has('d') || keys.has('arrowright'))-Number(keys.has('a') || keys.has('arrowleft'));
  const forward = Number(keys.has('w') || keys.has('arrowup'))-Number(keys.has('s') || keys.has('arrowdown'));
  const rise = Number(keys.has('e'))-Number(keys.has('q'));
  const speed = keys.has('shift') ? 18 : 6;
  if (isPlatformCamera()) {
    previewMotion.set(right,forward+rise,0);
  } else {
    const sin = Math.sin(previewYaw),cos = Math.cos(previewYaw);
    previewMotion.set(right*cos+forward*sin,rise,right*sin-forward*cos);
  }
  previewPosition.addScaledVector(previewMotion,speed*dt/Math.max(1,previewMotion.length()));
}
previewNavigation.addEventListener('pointerdown',event=>{
  if (!event.isPrimary || (event.button!==0 && event.button!==2)) return;
  previewDrag = {id:event.pointerId,x:event.clientX,y:event.clientY};
  previewNavigation.focus({preventScroll:true});
  previewNavigation.setPointerCapture(event.pointerId);
});
previewNavigation.addEventListener('pointermove',event=>{
  if (event.pointerId!==previewDrag?.id) return;
  const dx = event.clientX-previewDrag.x,dy = event.clientY-previewDrag.y;
  if (isPlatformCamera()) {
    const unitsPerPixel = (scenePreviewPlatformCamera.top-scenePreviewPlatformCamera.bottom)/Math.max(1,canvas.clientHeight);
    previewPosition.x -= dx*unitsPerPixel;
    previewPosition.y += dy*unitsPerPixel;
  } else {
    previewYaw += dx*.005;
    previewPitch = T.MathUtils.clamp(previewPitch-dy*.005,-1.5,1.5);
  }
  previewDrag.x = event.clientX;
  previewDrag.y = event.clientY;
});
previewNavigation.addEventListener('lostpointercapture',()=>{ previewDrag = undefined; });
previewNavigation.addEventListener('contextmenu',event=>event.preventDefault());
previewNavigation.addEventListener('wheel',event=>{
  event.preventDefault();
  if (isPlatformCamera()) previewZoom = T.MathUtils.clamp(previewZoom*Math.exp(event.deltaY*.001),.35,6);
  else previewPosition.addScaledVector(previewLookDirection(),T.MathUtils.clamp(-event.deltaY*.012,-5,5));
},{passive:false});

function setScenePreview(active) {
  if (previewingScene===active) return;
  previewingScene = active;
  $('debug-scene').hidden=!active;
  if(!active)sceneDebug.close();
  $('viewport').classList.toggle('previewing-scene',active);
  $('show-scene-preview').setAttribute('aria-pressed',String(active));
  previewNavigation.hidden = !active;
  keys.clear();
  if (active) {
    finishDrag();
    hideCatalogPreview();
    terrainTool.mode(false);
    resetPreviewNavigation();
    previewNavigation.focus({preventScroll:true});
    $('hint').textContent = isPlatformCamera() ? 'Arraste ou use WASD para mover · Rodinha para zoom · Shift acelera · R volta ao início'
      : 'Arraste para olhar · WASD para mover · Q desce / E sobe · Shift acelera · R volta ao início';
  } else {
    if (previewDrag && previewNavigation.hasPointerCapture(previewDrag.id)) previewNavigation.releasePointerCapture(previewDrag.id);
    previewDrag = undefined;
    updateEditorHint();
  }
  controls.enabled = !active;
  grid.visible = !active;
  outline.visible = !active && selection.length>0;
  pathEditor.preview(!active && selection.length===1 ? selection[0] : null);
  attachSelection();
  applyLighting();
}
function editorSpawnDisabled(object) {
  const activation = activationSpec(object);
  return Boolean(activation && activation.startsDisabled!==false);
}
function sceneSpawn(isDisabled,arrival) {
  const points = sceneEventObjects().filter(object=>object.behavior==='spawn' && !isChaseTarget(object) && !isDisabled(object));
  return points.find(object=>object.id===arrival) ?? points[0];
}
function spawnCoordinates(spawn) {
  const x = spawn?.x ?? 0, z = spawn?.z ?? 0, y = spawn?.y ?? 0;
  const ground = spawn?.vectorId && !terrain ? y : Math.max(y,terrainHeight(terrain,x,z));
  return [x,ground+standingHalfHeight,z];
}
function previewView() {
  if (isPlatformCamera()) {
    const halfWidth = Math.max(6,5.2*camera.aspect)*previewZoom, halfHeight = halfWidth/camera.aspect;
    const view = scenePreviewPlatformCamera;
    Object.assign(view,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    view.updateProjectionMatrix();
    const {x,y,z} = previewPosition;
    view.position.set(x+1.6,y+3.05,z+26);
    view.lookAt(x+1.6,y+.8,z);
    view.updateMatrixWorld();
    return view;
  }
  const view = scenePreviewCamera;
  view.aspect = camera.aspect;
  view.updateProjectionMatrix();
  view.position.copy(previewPosition);
  view.position.y += standingHalfHeight*.73;
  view.lookAt(previewLookDirection().add(view.position));
  return view;
}
let platformAspect=0;
const cameraHits = [];
const cameraWallMargin = .28;
let cameraClearance = null;
const defaultCameraDistance = 10;
const minCameraDistance = 2.5;
const defaultCameraPitch = Math.atan2(6,8);
let playCameraYaw = 0, playCameraPitch = defaultCameraPitch, playCameraDistance = defaultCameraDistance;
let firstPersonPitch = 0;
let cameraDrag;
let automaticMousePress = null;
const mouseHoldDelay = 180;
function isFirstPerson() {
  if (!usesPlayer() || isPlatformCamera()) return false;
  return playerSettings.camera==='first' || (playerSettings.camera==='both' && playCameraDistance===minCameraDistance);
}
function elevated(){return playerSettings.camera==='elevated';}
function isPlatformCamera(){return vectorLayout?.mode==='2d' || playerSettings.camera==='platform';}
function hasMouseLock() {
  return document.pointerLockElement===canvas;
}
function updatePlayCameraMode() {
  const firstPerson = isFirstPerson();
  avatar.visible = usesPlayer() && !firstPerson;
  $('crosshair').hidden = !firstPerson;
  const firstPersonHint = hasMouseLock()
    ? 'Primeira pessoa · Mova o mouse para olhar · Esc libera o cursor'
    : 'Primeira pessoa · Clique na cena para capturar o mouse';
  $('hint').textContent = isPlatformCamera() ? 'A/D ou ←/→ para mover · Espaço para pular · Shift para correr · E para interagir'
    : elevated() ? 'WASD ou setas para mover · Shift para correr · Espaço para pular · E para interagir'
    : firstPerson ? firstPersonHint+(playerSettings.camera==='both' ? ' · Role para baixo para voltar à terceira pessoa' : '') : hints.play;
}
function requestMouseLock() {
  if (hasMouseLock() || !canvas.requestPointerLock) return;
  const request = canvas.requestPointerLock();
  request?.catch(()=>{});
}
function releaseMouseLock() {
  if (hasMouseLock()) document.exitPointerLock();
}
document.addEventListener('pointerlockchange',()=>{
  if (!hasMouseLock()) automaticMousePress = null;
  if (hasMouseLock() && (!playing || !isFirstPerson() || $('avatar-dialog').open)) {
    releaseMouseLock();
    return;
  }
  if (playing && isFirstPerson()) {
    if (!hasMouseLock()) {
      keys.clear();
      jumpRequested = false;
    }
    updatePlayCameraMode();
  }
});
canvas.addEventListener('click',event=>{
  if (event.pointerType==='touch' || event.sourceCapabilities?.firesTouchEvents) return;
  if (!playing || !isFirstPerson() || event.button!==0 || document.querySelector('dialog[open]')) return;
  requestMouseLock();
  if(amberGame)return;
  if (!weaponById(playerProgress.weapon)?.automatic) usePlayerAttack();
});
canvas.addEventListener('mousemove',event=>{
  if (!playing || !isFirstPerson() || !hasMouseLock()) return;
  if(amberGame?.aerial)return;
  playCameraYaw -= event.movementX*.007;
  firstPersonPitch = T.MathUtils.clamp(firstPersonPitch+event.movementY*.006,-1.35,1.35);
  followAvatar(0);
});
function stopCameraDrag() {
  if (!cameraDrag) return;
  const {id} = cameraDrag;
  cameraDrag = null;
  canvas.classList.remove('orbiting-character');
  if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
}
canvas.addEventListener('pointerdown',event=>{
  if (!playing || !usesPlayer() || cameraDrag || event.pointerType!=='mouse' || event.button!==0 || document.querySelector('dialog[open]')) return;
  if(isPlatformCamera()||elevated()){
    if(weaponById(playerProgress.weapon)?.automatic){
      automaticMousePress=event.pointerId;
      fireEquippedWeapon();
    }else usePlayerAttack();
    return;
  }
  if (isFirstPerson()) {
    if (weaponById(playerProgress.weapon)?.automatic) {
      automaticMousePress = event.pointerId;
      requestMouseLock();
      fireEquippedWeapon();
    }
    return;
  }
  cameraDrag = {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,started:performance.now(),firing:false};
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('orbiting-character');
});
canvas.addEventListener('pointermove',event=>{
  if (cameraDrag?.id!==event.pointerId) return;
  if (!cameraDrag.moved && Math.hypot(event.clientX-cameraDrag.x,event.clientY-cameraDrag.y)<5) return;
  cameraDrag.moved = true;
  playCameraYaw -= (event.clientX-cameraDrag.x)*.007;
  playCameraPitch = T.MathUtils.clamp(playCameraPitch+(event.clientY-cameraDrag.y)*.006,.15,1.23);
  cameraDrag.x = event.clientX;
  cameraDrag.y = event.clientY;
  followAvatar(0);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(type,event=>{
    if (cameraDrag?.id!==event.pointerId) return;
    const shoot = type==='pointerup' && !cameraDrag.moved && !cameraDrag.firing &&
      Math.hypot(event.clientX-cameraDrag.x,event.clientY-cameraDrag.y)<5;
    stopCameraDrag();
    if (shoot && playing && !isFirstPerson() && !document.querySelector('dialog[open]')) usePlayerAttack();
  });
}

for (const type of ['pointerup','pointercancel']) {
  window.addEventListener(type,event=>{
    if (automaticMousePress===event.pointerId) automaticMousePress = null;
  });
}
window.addEventListener('blur',()=>{ automaticMousePress = null; stopCameraDrag(); });

function zoomPlayCamera(factor,lockOnEnter=false) {
  const wasFirstPerson = isFirstPerson();
  playCameraDistance = T.MathUtils.clamp(playCameraDistance*factor,playerSettings.camera==='third' ? Math.max(2.5,minCameraDistance+.5) : minCameraDistance,24);
  if (isFirstPerson()!==wasFirstPerson) {
    cameraClearance = null;
    if (isFirstPerson()) {
      stopCameraDrag();
      if (lockOnEnter && navigator.userActivation?.isActive) requestMouseLock();
    } else {
      releaseMouseLock();
    }
    updatePlayCameraMode();
  }
  followAvatar(0);
}
canvas.addEventListener('wheel',event=>{
  if (!playing || !usesPlayer() || event.ctrlKey || event.metaKey || !event.deltaY) return;
  if (elevated() || playerSettings.camera==='first' || isPlatformCamera()) { event.preventDefault(); return; }
  event.preventDefault();
  const pixelsPerUnit = event.deltaMode===1 ? 16 : event.deltaMode===2 ? canvas.clientHeight : 1;
  const factor = Math.exp(event.deltaY*pixelsPerUnit*.0015);
  zoomPlayCamera(factor,true);
},{passive:false});

let cameraReturn;
const scoreAudio=createScore();
let eventAudio, messageTimer, soundRound = 0;
const decodedSounds = new Map();
const playingSounds = new Set();

const pendingBlasts = new Set();
const pendingPunches = new Map();
function stopEventSounds(keepMusic=false) {
  scoreAudio.stop(keepMusic);
  automaticMousePress = null;
  stopCameraDrag();
  for (const timer of pendingBlasts) clearTimeout(timer);
  pendingBlasts.clear();
  clearTimeout(playerPunchTimer);
  playerPunchTime = -Infinity;
  fist.visible = false;
  for (const punch of pendingPunches.values()) clearTimeout(punch.timer);
  pendingPunches.clear();
  shotVisuals.clear();
  clearCharacterActions();
  soundRound++;
  for (const source of playingSounds) source.stop();
  playingSounds.clear();
}
function playUploadedSound(id) {
  const round = soundRound;
  if (!decodedSounds.has(id)) {
    if (decodedSounds.size>=16) decodedSounds.delete(decodedSounds.keys().next().value);
    decodedSounds.set(id,fetch(html5Game ? './assets/sounds/'+encodeURIComponent(id)+'.wav' : '/api/sounds/'+encodeURIComponent(id)).then(response=>{
      if (!response.ok) throw new Error('Som indisponível');
      return response.arrayBuffer();
    }).then(bytes=>eventAudio.decodeAudioData(bytes)));
  }
  decodedSounds.get(id).then(buffer=>{
    if (!playing || soundRound!==round || eventAudio.state!=='running' || playingSounds.size>=12) return;
    const source = eventAudio.createBufferSource();
    source.buffer = buffer;
    source.connect(eventAudio.destination);
    playingSounds.add(source);
    source.onended = ()=>{ playingSounds.delete(source); source.disconnect(); };
    source.start();
  }).catch(()=>{ decodedSounds.delete(id); });
}
const eventResults = new Map();

function battleActive(){
  for(const id of activeChaserIds){
    if(meshes.get(id)?.visible && encounters.isAlerted(id))return true;
  }
  return false;
}
function unlockEventAudio() {
  if (!playing && !shared && this!==$('play')) return;
  if (gameMuted || !window.AudioContext) return;
  eventAudio ??= new AudioContext();
  scoreAudio.unlock(eventAudio);
  if (eventAudio.state==='suspended') eventAudio.resume().catch(()=>{});
}
$('play').addEventListener('click',unlockEventAudio);
window.addEventListener('pointerdown',unlockEventAudio);
window.addEventListener('keydown',unlockEventAudio);

function teleportPlayer(action) {
  jumping=false;
  jumpsUsed=0;
  avatar.position.set(action.x,action.y+halfHeight,action.z);
  velocity = 0;
  grounded = false;
  resetCameraFocus();
  cameraClearance = null;
  updateAvatarBox();
  touchContactBox.copy(avatarBox).expandByScalar(.015);
  followAvatar(0);
}
let dispatchingDamage = false;
function applyEventDamage(amount,hit=false) {
  if (!health || dispatchingDamage) return false;
  if(amount>0 && playerSettings.meleeAssist)scoreAudio.effect('hurt',.65);
  if(amount>0 && amount<health)reactToHit(avatar);
  setHealth(Math.max(0,health-amount));
  if((playerSettings.meleeAssist || isFirstPerson()) && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const flash=document.createElement('div');
    flash.className='combat-flash';
    $('viewport').append(flash);
    flash.animate([{opacity:.78},{opacity:0}],{duration:320}).finished.finally(()=>flash.remove());
  }
  dispatchingDamage = true;
  try {
    if (hit) encounters.playerEvent('receiveHit');
    scriptHost.event('player','onDamage',amount);
    encounters.playerEvent('damage');
  } finally { dispatchingDamage = false; }
  if (!health) beginDeath('Você ficou sem vida.');
  return true;
}
function collectPlacement(object,mesh,force=false) {
  if (collected.has(object.id)) return false;
  const pickup = object.components?.inventoryPickup;
  if (pickup && ((!force && !pickup.onTouch) || !updatePlayerProgress(playerProgress,{...pickup,action:'giveItem'}))) return false;
  collected.add(object.id);
  if (force || pickup) consumedHealing.add(object.id);
  if (force || pickup || !object.components?.healOnTouch) mesh.visible = false;
  score();
  const item = pickup?.item ?? catalog.get(object.assetId)?.name;
  encounters.objectEvent('inventoryCollect',object,undefined,undefined,item);
  encounters.playerEvent('inventoryCollect',item);
  return true;
}
function playShot(id) {
  const weapon = weaponById(id);
  if (!playing || !weapon) return;
  shotTime = performance.now();
  if(id==='machine'||weapon.base==='machine')scoreAudio.effect('rifle',.48);
  else presentEventEffect({action:'playSound',sound:weapon.sound});
}
function attackDirection() {
  return isFirstPerson() ? camera.getWorldDirection(new T.Vector3()) : avatar.getWorldDirection(new T.Vector3());
}
function usePlayerAttack() {
  if(poolGame)return;
  if (playerProgress.weapon) { fireEquippedWeapon(); return; }
  if (!playing || !health || won || deathTime!==null || performance.now()-playerPunchTime<punchDurationMs) return;
  if(playerSettings.meleeAssist && !isFirstPerson()){
    const origin=avatar.position.clone().add(new T.Vector3(0,.3,0));
    const nearby=localShotTargets().filter(({object})=>isChaseTarget(object)||['solid','door'].includes(object.behavior));
    const enemy=playerPunchTarget(origin,null,playerSettings.punchRange,nearby);
    if(enemy){
      const delta=meshes.get(enemy.id).userData.bounds.getCenter(new T.Vector3()).sub(origin);
      if(Math.hypot(delta.x,delta.z)>.001)avatar.rotation.y=Math.atan2(delta.x,delta.z);
    }
  }
  const direction = attackDirection();
  if (roomId) {
    multiplayer?.sendAction({type:'playerPunch',direction:direction.toArray()});
    return;
  }
  playerPunchTime = performance.now();
  if(playerSettings.meleeAssist)scoreAudio.effect('swing',.32);
  playerPunchTimer = setTimeout(()=>{
    if (!playing || !health || won || playerProgress.weapon) return;
    const target = playerPunchTarget(avatar.position.clone().add(new T.Vector3(0,.3,0)),
      direction,playerSettings.punchRange,localShotTargets());
    if (target) showObjectDamage(target,damageObjectByAmount(objectHealthStates,target,playerSettings.punchDamage));
  },punchImpactMs);
}
function fireEquippedWeapon() {
  if(portMatch && duel?.phase!=='active')return;
  const weapon = weaponById(playerProgress.weapon);
  if (!weapon || !health || won || deathTime!==null) return;
  const now = performance.now();
  if (roomId ? !playerProgress.ammo : !spendShot(playerProgress,now)) return;
  const direction = attackDirection();
  if (roomId && !multiplayer?.sendAction({type:'fireWeapon',direction:direction.toArray()})) return;
  if (roomId) return;
  renderPlayerProgress();
  const origin = avatar.position.clone();
  origin.y += .3;
  const {hits,ends,impact} = resolveWeaponShot(origin,direction,localShotTargets(Boolean(weapon.blastRadius)),weapon);
  const weaponId = playerProgress.weapon;
  shotVisuals.add({weapon:weaponId,origin:origin.toArray(),ends});
  playShot(weaponId);
  if (impact) {
    const timer = setTimeout(()=>{
      pendingBlasts.delete(timer);
      shotVisuals.explode(impact.toArray(),weapon.blastRadius);
      applyWeaponHits(blastTargets(impact,direction,localShotTargets(),weapon.blastRadius,hits),weaponId);
    },shotTravelSeconds(origin.distanceTo(impact),weapon)*1000);
    pendingBlasts.add(timer);
  } else if (!weapon.blastRadius) applyWeaponHits(hits,weaponId);
  encounters.playerEvent('shoot');
}
function localShotTargets(includeDecor=false) {
  const targets = [];
  for (const object of objects) {
    const mesh = meshes.get(object.id);
    if (!mesh.visible) continue;
    const reacts = object.components?.health || object.eventRules?.some(rule=>rule.event==='hit');
    if (!reacts && object.behavior!=='solid' && object.behavior!=='door' && !(includeDecor && object.behavior==='decor')) continue;
    targets.push({object,reacts,boxes:activeChaserIds.has(object.id) ? [mesh.userData.bounds] : mesh.userData.colliders ?? [mesh.userData.bounds]});
  }
  if (vectorLayout?.mode==='2d') {
    for (const object of drawingObjects()) {
      const mesh = eventMesh(object);
      const reacts = object.components?.health || object.eventRules?.some(rule=>rule.event==='hit');
      if (mesh.visible && reacts) targets.push({object,reacts,boxes:[mesh.userData.bounds]});
    }
  }
  return targets;
}
function applyWeaponHits(hits,weaponId) {
  for (const hit of hits) {
    const damage = damageObject(objectHealthStates,hit,weaponId);
    showObjectDamage(hit,damage,true);
  }
}
const hitReactions=new Map();
const reducedHitMotion=matchMedia('(prefers-reduced-motion: reduce)');
function reactToHit(mesh){
  if(mesh)hitUntil.set(mesh,performance.now()+350);
  if(mesh?.visible && !reducedHitMotion.matches)hitReactions.set(mesh,performance.now());
}

// Layer recoil over the current pose only while drawing. Physics, pursuit and
// animation timelines continue to use the original transform.
function renderHits(draw,view,now){
  const poses=[];
  try{
    for(const [mesh,start] of hitReactions){
      const t=(now-start)/310;
      if(t>=1 || !mesh.visible || !mesh.parent){
        hitReactions.delete(mesh);
        continue;
      }
      const root=modelPlayback.rootFor(mesh);
      poses.push([root,root.quaternion.clone(),root.scale.clone(),root.position.clone()]);
      const kick=t<.22 ? Math.sin(t/.22*Math.PI/2) : Math.cos((t-.22)*Math.PI*2)*Math.pow((1-t)/.78,2);
      root.rotateX(-.31*kick);
      root.rotateZ(.14*kick);
      root.scale.y*=1-.14*kick;
      root.position.y+=.09*Math.max(0,kick);
    }
    draw(view);
  }finally{
    for(const [root,q,s,p] of poses){
      root.quaternion.copy(q);
      root.scale.copy(s);
      root.position.copy(p);
      root.updateMatrixWorld(true);
    }
  }
}

function enemyDeathBurst(mesh){
  const bounds=mesh.userData.bounds;
  const center=bounds.getCenter(new T.Vector3());
  const size=T.MathUtils.clamp((bounds.max.y-bounds.min.y)*.48,.8,1.8);
  const spread=reducedHitMotion.matches ? .65 :3.2*size;
  particles.burst(center,{color:'#bd84ff',size:.37*size,speed:1.3,spread,gravity:-4,lifetime:.48},24);
  particles.burst(center,{color:'#ffe398',size:.2*size,speed:3.6,spread:spread*.75,gravity:-5,lifetime:.85},18);
}
function showObjectDamage(hit,damage,isShot=false) {
  const victim=meshes.get(hit.id);
  if(isShot && damage && victim?.visible && isFirstPerson()){
    particles.burst(victim.userData.bounds.getCenter(new T.Vector3()),{color:'#ffca62',size:.13,speed:1.6,spread:1.8,gravity:-7,lifetime:.26},10);
  }
  if(damage && hit.components?.pursue && playerSettings.meleeAssist){
    scoreAudio.effect('strike',.67);
    if(!damage.health)scoreAudio.effect('vanish');
  }
  if(damage?.health===0 && victim?.visible && hit.components?.pursue)enemyDeathBurst(victim);
  if(damage?.health>0 && (hit.components?.pursue || meshes.get(hit.id)?.userData.characterModel))reactToHit(meshes.get(hit.id));
  if (damage?.health>0 && !hit.components?.health?.showBar) presentEventEffect({action:'showMessage',text:'Vida do alvo: '+damage.health+'/'+damage.max});
  if(damage)healthBars.hit(hit.id);
  if (isShot) encounters.objectEvent('hit',hit);
  if (isShot || damage) encounters.objectEvent('receiveHit',hit);
  if (damage?.health===0) {
    if (damage.hide) {
      consumedHealing.add(hit.id);
      if (!hit.vectorId) meshes.get(hit.id).visible = false;
    }
    encounters.objectEvent('destroyed',hit);
  }
}
const characterActions = new Map();
function updateCharacterActions(now) {
  for (const [id,animation] of characterActions) {
    const mesh = meshes.get(id);
    const model = mesh?.userData.characterModel;
    const pose = model && mesh.visible && characterAnimationPose(animation.kind,(now-animation.started)/1000);
    if (!pose) {
      characterActions.delete(id);
      if (model && !activeChaserIds.has(id)) poseAvatar(model,{lift:standingHalfHeight});
    } else {
      poseAvatar(model,{...pose,lift:standingHalfHeight+(pose.lift ?? 0)});
    }
  }
}
function clearCharacterActions() {
  for (const id of characterActions.keys()) {
    const model = meshes.get(id)?.userData.characterModel;
    if (model) poseAvatar(model,{lift:standingHalfHeight});
  }
  characterActions.clear();
}
function startCharacterPunch(action) {
  const id = action.target;
  const mesh = meshes.get(id);
  if (!playing || !health || won || !mesh?.visible || !mesh.userData.characterModel) return false;
  const now = performance.now();
  if (now<(pendingPunches.get(id)?.until ?? 0)) return false;
  presentEventEffect({action:'animateCharacter',target:id,animation:'punch'});
  const animation = characterActions.get(id);
  const timer = setTimeout(()=>{
    if (!playing || !health || won || !mesh.visible || characterActions.get(id)!==animation) return;
    const position = mesh.position.clone().add(new T.Vector3(0,.62,0));
    const direction = mesh.getWorldDirection(new T.Vector3());
    const cover = localShotTargets().filter(({object})=>object.id!==id &&
      (object.behavior==='solid' || object.behavior==='door'));
    if (punchHitsPlayer({position,direction,boxes:[mesh.userData.bounds],player:avatar.position,range:action.range,cover})) {
      applyEventDamage(action.amount,true);
    }
  },punchImpactMs);
  pendingPunches.set(id,{timer,until:now+punchDurationMs});
  return true;
}
const physicalObjectFields = new Set(['x','y','z','rotation','rotationX','rotationZ','scale','scaleY','scaleZ']);
function syncRuntimeObject(object,property) {
  const mesh = meshes.get(object.id);
  if (!mesh) return;
  if (!property || physicalObjectFields.has(property)) syncMesh(object);
  if (!property || property==='color') applyObjectColor(mesh,object.color,mesh.userData.characterModel);
  if (!property || property==='component.light' || property.startsWith('components.light.')) syncPointLight(object);
  if (!property || property==='component.particles' || property.startsWith('components.particles.')) particles.set(mesh,object.components?.particles);
  if(property==='components.camera.startsOff'&&!usesPlayer())sceneCamera.switchCamera(object.id,!object.components.camera.startsOff);
  if (property==='components.light.startsOff' || property==='components.particles.startsOff') {
    const component = objectProperty(property).path[1];
    setEffectEnabled(disabledEffects[component],object.id,!object.components[component].startsOff);
  }
  if (property && (physicalObjectFields.has(property) || property.startsWith('components.path.'))) {
    const entry=movingPaths.find(entry=>entry.object===object);
    if (entry) entry.path=compilePath(object);
  }
  if (property==='components.health.health') {
    const life=objectHealthStates.get(object.id);
    if (life!==undefined) objectHealthStates.set(object.id,Math.min(life,object.components.health.health));
  }
  if (property==='component.health') objectHealthStates.delete(object.id);
  if (property?.startsWith('components.raceGate.') && !roomId) resetRace();
  encounters.refreshObject(object,property);
}
function changeRuntimeProperty({target,property,value},fromRoom=false) {
  const field = objectProperty(property);
  if (!playing || !validPropertyValue(field,value)) return false;
  if (field.vector) {
    const index=vectorLayout?.elements.findIndex(item=>item.id===target && (item.layer!=='world'||vectorLayout.mode==='2d'))??-1;
    if (index<0) return false;
    if (property==='2d.enabled' || property==='2d.startsDisabled') {
      if (!fromRoom || vectorLayout.elements[index].layer!=='world') setObjectEnabled(vectorMeshes.get(target)?.userData.object ?? {id:target,vectorId:target},
        property==='2d.enabled' ? value : !value);
      if (property==='2d.enabled') return true;
    }
    const item={...vectorLayout.elements[index]};
    if (!applyObjectProperty(item,property,value,true)) return false;
    runtimeOriginalVector ??= vectorLayout;
    const elements=vectorLayout.elements.slice();
    elements[index]=item;
    vectorLayout={...vectorLayout,elements};
    return true;
  }
  const object=meshes.get(target)?.userData.object;
  if (!object) return false;
  if (property==='enabled') {
    if (!fromRoom && (!value || (!collected.has(target) && !consumedHealing.has(target)))) setObjectEnabled(object,value);
    return true;
  }
  const oldValue = field.component ? Boolean(object.components?.[field.component]) : field.path.reduce((parent,key)=>parent?.[key],object);
  if (oldValue===value) return true;
  const original={...object};
  if (!applyObjectProperty(object,property,value)) return false;
  if (!runtimeOriginalObjects.has(target)) runtimeOriginalObjects.set(target,original);
  if (!fromRoom && property==='activation.startsDisabled' &&
      (value || (!collected.has(target) && !consumedHealing.has(target)))) setObjectEnabled(object,!value);
  syncRuntimeObject(object,property);
  return true;
}
function restoreRuntimeProperties() {
  if(tweens.poses.size)cachedVectorLayout=null;
  tweens.clear();
  for (const [id,original] of runtimeOriginalObjects) {
    const object=meshes.get(id)?.userData.object;
    if (!object) continue;
    for (const key of Object.keys(object)) if (!Object.hasOwn(original,key)) delete object[key];
    Object.assign(object,original);
    syncRuntimeObject(object);
  }
  runtimeOriginalObjects.clear();
  runtimeRoomProperties.clear();
  if (runtimeOriginalVector) {
    vectorLayout=runtimeOriginalVector;
    runtimeOriginalVector=undefined;
  }
}
let quitRequested=false;
function requestGameExit(){
  if(!playing)return false;
  if(quitRequested)return true;
  quitRequested=true;
  // Finish the current event before tearing down its scene.
  queueMicrotask(()=>{
    quitRequested=false;
    if(!playing)return;
    document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
    if(!shared&&!viewingDraft){exitPlay();return}
    releaseMouseLock();
    scriptHost.stop();
    stopEventSounds();
    renderer.setAnimationLoop(null);
    if(!html5Game){
      location.assign(viewingDraft?'/':$('leave-game').href);
      return;
    }
    if(location.protocol==='miau-engine:'){window.close();return}
    playing=false;
    const end=$('game-ended');
    end.oncancel=e=>e.preventDefault();
    end.querySelector('button').onclick=()=>location.reload();
    end.showModal();
  });
  return true;
}
let gameMuted=false;
function progressKey(){
  const project=shared && !html5Game ? 'game:'+shared : accountDraftId ? 'draft:'+accountDraftId :
    pageQuery.has('exemplo') ? 'example:'+pageQuery.get('exemplo') : 'local:'+$('title').value;
  return 'miau:progress:v1:'+project;
}
function gameProgress(save){
  if(!playing||roomId||pendingScene)return false;
  try{
    if(save){
      const data={id:activeSceneId,name:projectScenes.get(activeSceneId).name,
        health,items:[...playerProgress.items],equippedItem:playerProgress.equippedItem,
        points:playerProgress.points,scoring:playerProgress.scoring};
      localStorage.setItem(progressKey(),JSON.stringify(data));
      return true;
    }
    const data=JSON.parse(localStorage.getItem(progressKey()));
    // Examples regenerate UUIDs on each visit. Only accept an unambiguous scene name.
    const matches=[...projectScenes].filter(([,s])=>s.name===data?.name);
    const scene=projectScenes.has(data?.id)?data.id:matches.length===1?matches[0][0]:null;
    if(!scene||!Number.isFinite(data.health)||!Number.isFinite(data.points)||!Array.isArray(data.items)){
      presentEventEffect({action:'showMessage',text:'Nenhuma partida salva neste navegador.'});
      return false;
    }
    pendingScene={scene,restore:{health:data.health,inventory:new Map(data.items),
      equippedItem:data.equippedItem,points:data.points,scoring:data.scoring}};
    return true;
  }catch{
    presentEventEffect({action:'showMessage',text:'Não foi possível acessar o progresso neste navegador.'});
    return false;
  }
}
function presentEventEffect(action) {
  if(action.action==='saveProgress'||action.action==='loadProgress')return gameProgress(action.action==='saveProgress');
  if(action.action==='toggleSound'){
    gameMuted=!gameMuted;
    if(gameMuted)eventAudio?.suspend().catch(()=>{});else unlockEventAudio();
    presentEventEffect({action:'showMessage',text:gameMuted?'Som desligado':'Som ligado'});
    return true;
  }
  if(action.action==='toggleFullscreen'){
    const task=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
    task?.catch(()=>presentEventEffect({action:'showMessage',text:'Tela cheia indisponível.'}));
    return Boolean(task);
  }
  if(action.action==='unlockAchievement'){customAchievement(action.text,action.amount,html5Game?null:shared,account);return true}
  if(action.action==='quitGame')return requestGameExit();
  if(action.action==='cameraOn'||action.action==='cameraOff')return !usesPlayer()&&sceneCamera.switchCamera(action.target,action.action==='cameraOn');
  if(action.action==='playTween')return tweens.play(action.target,action.slot);
  if(action.action==='stopTween')return tweens.stop(action.target,action.slot);
  if(action.dataFrom && (action.action==='consoleLog'||action.action==='showMessage')){
    const data=sceneRules.find(r=>r.eventId===action.dataFrom)?.graph?.data;
    const value=data==='health'?health:data==='maxHealth'?playerSettings.health:data==='points'?playerProgress.points:action.text;
    action={...action,text:String(value)};
  }
  if(action.action==='consoleLog'){
    if($('script-output'))editorLog('log','Eventos',action.text);
    return true;
  }
  if(action.action==='eventComplete'){scriptHost.event('*','OnEventComplete',action.name);return true}
  if(action.action==='callScript'){scriptHost.event(action.target,action.method);return true}
  if(action.action==='readProperty'){
    const item=vectorLayout?.elements.find(entry=>entry.id===action.target);
    return readPropertyVariable(item??meshes.get(action.target)?.userData.object,disabledObjectIds,encounters.variables,action,Boolean(item));
  }
  if (action.action==='changeProperty') return changeRuntimeProperty(action);
  if (action.action==='playerPunch') { playerPunchTime = performance.now(); return true; }
  if (action.action==='punchPlayer') return startCharacterPunch(action);
  if(action.action==='alertPursuer'){
    const mesh=meshes.get(action.target);
    if(!playing || !health || !mesh?.visible || !isChaseTarget(mesh.userData.object))return false;
    encounters.alert(action.target);
    return true;
  }
  if(action.action==='changeScene'){
    if(!playing || roomId || pendingScene || action.scene===activeSceneId || !projectScenes.has(action.scene))return false;
    pendingScene=action;
    return true;
  }
  const effect=effectSwitches[action.action];
  if(effect){
    if(!playing)return false;
    if(effect.component==='flashlight')return setFlashlight(effect.enabled);
    const object=meshes.get(action.target)?.userData.object;
    const attachment=effect.component==='light' && accessoryLights(catalog.get(object?.assetId)?.appearance).length>0;
    if(!object?.components?.[effect.component] && !attachment)return false;
    if(attachment)accessoryLightOverrides.set(object.id,effect.enabled);
    if(object.components?.[effect.component])setEffectEnabled(disabledEffects[effect.component],object.id,effect.enabled);
    return true;
  }
  if (action.action==='animateModel') {
    if (!playing || disabledObjectIds.has(action.target)) return false;
    const mesh=meshes.get(action.target);
    if (!mesh) {
      const clip=vectorClipsForObject(vectorLayout,action.target).find(entry=>modelClipKey(entry)===action.clip);
      return vectorStage.play(clip,performance.now());
    }
    const item=catalog.get(mesh.userData.object.assetId);
    const clip=item.animations?.find(entry=>modelClipKey(entry)===action.clip);
    return modelPlayback.play(mesh,item,clip,performance.now());
  }
  if (action.action==='animateCharacter') {
    const mesh = meshes.get(action.target);
    if (!playing || !mesh?.visible || !mesh.userData.characterModel) return false;
    characterActions.set(action.target,{kind:action.animation,started:performance.now()});
    return true;
  }
  if (action.action==='weaponBlast') {
    if (playing) shotVisuals.explode(action.position,action.radius);
    return true;
  }
  if (action.action==='weaponFired' || action.action==='weaponTrace') {
    if (playing) shotVisuals.add(action);
    if (action.action==='weaponFired') playShot(action.weapon);
    return true;
  }
  if (!playing) return false;
  if (['startObjectives','completeObjective','completeMission'].includes(action.action) && (!health || won)) return false;
  const updated = updatePlayerProgress(playerProgress,action,objectives);
  if (updated!==undefined) {
    if (updated) {
      const completed = ['completeObjective','completeMission'].includes(action.action) && playerProgress.stage===objectives.length;
      if (completed) won = true;
      score();
      if (completed) encounters.playerEvent('missionCompleted');
    }
    return updated;
  }
  if (action.action==='collectObject') {
    const mesh = meshes.get(action.target);
    if (!mesh?.visible || mesh.userData.object.behavior!=='collect' || collected.has(action.target) ||
        isChaseTarget(mesh.userData.object)) return false;
    return collectPlacement(mesh.userData.object,mesh,true);
  }
  if (action.action==='healPlayer') {
    if (!health || health===playerSettings.health) return false;
    setHealth(Math.min(playerSettings.health,health+action.amount));
    return true;
  }
  if (action.action==='damagePlayer') return applyEventDamage(action.amount);
  if (action.action==='teleportPlayer') {
    if (!health || won) return false;
    teleportPlayer(action);
    return true;
  }
  if (action.action==='showMessage') {
    const message = $('event-message');
    message.textContent = action.text;
    message.hidden = false;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(()=>{ message.hidden = true; },3500);
  } else if (action.action==='playSound') {
    if(action.sound==='dawn')scoreAudio.start(objects.some(o=>o.components?.pursue));
    else if(eventAudio?.state==='running'&&!gameMuted){
      if(effectFiles.includes(action.sound))scoreAudio.effect(action.sound);
      else playUploadedSound(action.sound);
    }
  }
}
function recordEventResult(source,index,result) {
  if (shared) return;
  const key = (source?.id ?? source ?? 'scene')+':'+index;
  const t = performance.now();
  const last = eventResults.get(key);
  if (last?.result===result && t-last.time<500) return;
  eventResults.set(key,{result,time:t});
  const location = typeof source==='string' ? source
    : source ? pieceName(source) : 'Cena';
  const item = document.createElement('li');
  const rule=(typeof source==='string'?playerRules:source?rulesForZone(source):sceneRules)[index];
  item.textContent = location+' · '+(rule?.eventId?eventName(rule)+' (ID '+rule.eventId+')':'Evento '+(index+1))+' · '+result;
  const list = $('event-log');
  list.prepend(item);
  if (list.children.length>12) list.lastElementChild.remove();
}

function commitSceneChange(){
  const transition=pendingScene;
  if(!transition || !playing || quitRequested)return;
  pendingScene=undefined;
  const carry={
    health:transition.keepHealth ? health || undefined : undefined,
    inventory:transition.keepInventory ? new Map(playerProgress.items) : undefined,
    equippedItem:transition.keepInventory ? playerProgress.equippedItem : null,
    points:transition.keepScore ? playerProgress.points : undefined,
    scoring:transition.keepScore && playerProgress.scoring
  };
  mountGameScene(transition.scene,{arrival:transition.arrival,carry:transition.restore??carry});
}
function mountGameScene(id,entry){
  gardenSession?.dispose();gardenSession=null;
  dialoguePlayer.close();
  inventoryUI.close();
  releaseMouseLock();
  stopCameraDrag();
  keys.clear();
  clearTimeout(messageTimer);
  $('event-message').hidden=true;
  encounters.reset();
  restorePaths();
  clearVehicles();
  activeSceneId=id;
  loadSceneData(projectScenes.get(id).data);
  enterPlay(entry);
}
function enterPlay(transition) {
  configureAwards(badgeCatalog);
  if(!shared&&!playExample)$('open-game-exit').hidden=false;
  graph.suspend();
  if (previewingScene) vectorEditor.show3D();
  vectorEditor.stopAnimationPreview();
  $('event-diagnostics').hidden = Boolean(shared || playExample);
  $('event-log').replaceChildren();
  eventResults.clear();
  finishDrag();
  if (!playing) {
    if(projectScenes.size>1)storeActiveScene();
    editorSceneId=activeSceneId;
    cameraReturn = {position:camera.position.clone(),target:controls.target.clone()};
    let launchScene=gardenModule&&!shared&&!playExample&&gardenModule.gardenScene(objects)?activeSceneId:startSceneId;
    if(gardenModule){
      const first=gardenModule.levelOf(projectScenes.get(launchScene).data.objects)||1;
      gardenRun=gardenModule.resumeRun(first,!shared&&(!playExample||pageQuery.get('teste')==='1'));
      if(shared||playExample&&!pageQuery.has('capitulo')){
        const last=[...projectScenes].find(([,entry])=>gardenModule.levelOf(entry.data.objects)===gardenRun.active);
        if(last)launchScene=last[0];
      }
    }
    if(activeSceneId!==launchScene){
      activeSceneId=launchScene;
      loadSceneData(projectScenes.get(launchScene).data);
    }
  }
  if(!playing || transition){
    sceneEntry=transition;
    playCameraYaw = 0;
    playCameraPitch = playerSettings.orbitStart?.pitch ?? defaultCameraPitch;
    firstPersonPitch = 0;
    playCameraDistance = (playerSettings.camera==='first' || (playerSettings.camera==='both' && shared && pageQuery.get('visao')==='primeira-pessoa'))
      ? minCameraDistance : playerSettings.orbitStart?.distance ?? defaultCameraDistance;
  }
  terrainTool.mode(false);
  transform.detach();
  playing=true;
  if(playerSettings.appearance||playerSettings.modelRig||transition)applyAppearance(appearance);
  pathEditor.preview(null);
  resetPaths();
  applyLighting(true);
  controls.enabled=false;
  grid.visible=false;
  outline.visible=false;
  document.body.classList.add('playing');
  $('debug-scene').hidden=Boolean(shared||playExample||html5Game||viewingDraft);
  document.body.classList.toggle('without-player',!usesPlayer());
  $('play').textContent=shared || viewingDraft ?'↻ Reiniciar':'■ Voltar ao editor';
  updatePlayCameraMode();
  $('health').hidden = hud.health===false;
  reset(false,Boolean(transition?.server));
}
function exitPlay() {
  gardenSession?.dispose();gardenSession=null;
  sceneDebug.close();
  $('debug-scene').hidden=true;
  if(!shared&&!playExample)$('open-game-exit').hidden=true;
  amberGame?.dispose();amberGame=null;
  sportGame?.dispose();sportGame=null;
  poolGame?.dispose();poolGame=null;
  queueMicrotask(()=>graph.resume());
  scriptHost.stop();
  hitReactions.clear();
  contactAttacks.clear();
  modelPlayback.clear();
  particles.reset();
  dialoguePlayer.close();
  inventoryUI.close();
  syncInventoryDrops([]);
  $('open-inventory').hidden=true;
  stopEventSounds();
  resetSwimming();
  releaseMouseLock();
  stopCameraDrag();
  playing=false;
  if(playerSettings.appearance||playerSettings.modelRig)applyAppearance(appearance);
  restoreRuntimeProperties();
  pendingScene=undefined;
  updateFlashlightHUD();
  restorePaths();
  if(activeSceneId!==editorSceneId){
    activeSceneId=editorSceneId;
    const entry=projectScenes.get(activeSceneId);
    loadSceneData(entry.data,entry.selectedIds);
  }
  pathEditor.preview(selection.length===1?selection[0]:null);
  clearVehicles();
  applyLighting();
  encounters.reset();
  controls.enabled=true;
  grid.visible=true;
  outline.visible=selection.length>0;
  attachSelection();
  avatar.visible=false;
  $('crosshair').hidden = true;
  document.body.classList.remove('playing','without-player');
  $('play').textContent='▶ Testar jogo';
  vectorEditor.refresh();
  updateEditorHint();
  $('score').hidden=true;
  $('player-progress').hidden=true;
  $('current-objective').hidden=true;
  $('event-diagnostics').hidden = true;
  $('event-message').hidden = true;
  clearTimeout(messageTimer);
  $('health').hidden=true;
  $('checkpoint-status').hidden=true;
  restoreScenePieces();
  syncAmberEditor();
  camera.position.copy(cameraReturn.position);
  controls.target.copy(cameraReturn.target);
  controls.update();
  keys.clear();
  scheduleAutosave();
}
function setCheckpoint(value) {
  checkpoint = value ?? null;
  $('checkpoint-status').hidden = !checkpoint || !playing;
}
function reset(keepCheckpoint=false,serverTransition=false) {
  gardenSession?.dispose();gardenSession=null;
  sceneDebug.reset();
  hitUntil=new WeakMap();motion.clear();attackingUntil.clear();
  amberGame?.dispose();amberGame=null;
  sportGame?.dispose();sportGame=null;
  poolGame?.dispose();poolGame=null;
  if(portMatch && multiplayer && !serverTransition)return;
  touchInput.reset();
  touchInput.setShortcuts(playerRules);
  scriptHud.clear();
  vectorStage.reset();
  const transition=keepCheckpoint && checkpoint ? undefined : sceneEntry;
  pendingScene=undefined;
  configureFlashlight();
  particles.reset();
  jumping=false;
  jumpsUsed=0;
  hitReactions.clear();
  contactAttacks.clear();
  modelPlayback.clear();
  dialoguePlayer.close();
  inventoryUI.close();
  if(!roomId && (!keepCheckpoint || !checkpoint)) {
    restoreRuntimeProperties();
    syncInventoryDrops([]);
  }
  if(!roomId)resetPaths();
  resetSwimming();
  shotTime = -Infinity;
  clearVehicles();
  const continuousMusic=sceneRules.some(rule=>rule.event==='start' && !rule.startDelay &&
    rule.chance===100 && !rule.variableCondition && !rule.itemCondition &&
    rule.actions.some(a=>a.action==='playSound' && a.sound==='dawn'));
  stopEventSounds(continuousMusic);
  if (!serverTransition && multiplayer?.respawn(keepCheckpoint)) awaitingRoomRespawn = true;
  if (!keepCheckpoint) setCheckpoint(null);
  won=false;
  deathTime = null;
  halfHeight = standingHalfHeight;
  crouchPose = 0;
  jumpRequested = false;
  damageClock = 0;
  damageCooldowns.clear();
  healingContacts.clear();
  setHealth(Math.min(transition?.carry?.health ?? playerSettings.health,playerSettings.health));
  if (!checkpoint || multiplayerWorld) {
    objectHealthStates.clear();
    healthBars.clear();
    consumedHealing.clear();
    collected.clear();
    if (!multiplayerWorld) {
      playerProgress = createPlayerProgress(playerSettings.weapon,hud.objectivesAtStart!==false);
      const carry=transition?.carry;
      if(carry?.inventory){
        playerProgress.items=new Map(carry.inventory);
        if(carry.inventory.has(carry.equippedItem))playerProgress.equippedItem=carry.equippedItem;
      }
      if(carry?.points!==undefined){
        playerProgress.points=carry.points;
        playerProgress.scoring=carry.scoring;
      }
    }
    encounters.reset();
    sceneCamera.reset(objects);
    disabledObjectIds.clear();
    disabledEffects=initialDisabledEffects(objects);
    accessoryLightOverrides.clear();
    for (const object of sceneEventObjects()) {
      const activation = activationSpec(object);
      if (activation && activation.startsDisabled!==false) disabledObjectIds.add(object.id);
    }
    restoreScenePieces();
    if (multiplayerWorld) applySharedWorld(multiplayerWorld);
  }
  if (!roomId && terrain) {
    for (const object of objects) {
      if (!object.components?.vehicle) continue;
      movedVehicles.add(object);
      syncMesh({...object,y:object.y+terrainHeight(terrain,object.x,object.z)});
    }
  }
  const spawn = sceneSpawn(object=>disabledObjectIds.has(object.id),transition?.arrival);
  avatar.position.fromArray(checkpoint?.position ?? transition?.position ?? spawnCoordinates(spawn));
  syncAmberEditor();
  if(playing&&isAmber(objects)){
    amberGame=startAmber(scene,avatar,canvas,roomId?action=>multiplayer?.sendAction({type:'amber',...action}):null);
    playCameraYaw=0;firstPersonPitch=.32;
  }
  if(playing&&isTennis(objects))sportGame=startTennis(scene,avatar,canvas,roomId?input=>multiplayer?.sport('tennis',input):null);
  else if(playing&&isBasketball(objects))sportGame=startBasketball(scene,avatar,canvas,roomId?input=>multiplayer?.sport('basketball',input):null);
  else if(playing&&isFootball(objects))sportGame=startFootball(scene,avatar,canvas,roomId?input=>multiplayer?.sport('football',input):null);
  if(playing)poolGame=startPool(scene,objects,meshes,avatar,canvas,keys,(angle)=>{
    playCameraYaw=-angle;
    playCameraPitch=.4;
    resetCameraFocus();
    cameraClearance=null;
  },roomId?action=>multiplayer?.sendAction({type:"pool",...action}):null);
  avatar.rotation.y = Math.PI;
  strideDistance = 0;
  avatarModel.userData.motion?.reset();
  setPlayerPose();
  resetCameraFocus();
  cameraClearance = null;
  followAvatar(0);
  velocity=0;
  grounded=true;
  updateAvatarBox();
  touchContactBox.copy(avatarBox).expandByScalar(.015);
  scriptKeys.clear();
  if(!keepCheckpoint)for(const item of vectorLayout?.elements??[])if(!disabledObjectIds.has(item.id))startTweens(item.id,item);
  if(!keepCheckpoint)for(const object of objects)if(!disabledObjectIds.has(object.id))startTweens(object.id,object.components);
  scriptHost.start(roomId);
  if(!keepCheckpoint)for(const item of interfaceObjects())encounters.objectEvent('uiStart',item);
  encounters.update(0);
  if(playing && gardenModule && objects.some(o=>catalog.get(o.assetId)?.threeTemplate)){
    gardenSession=gardenModule.startGarden(canvas,meshes,{
      level:gardenModule.levelOf(objects),run:gardenRun,
      go(level){
        const dest=[...projectScenes].find(([,entry])=>gardenModule.levelOf(entry.data.objects)===level);
        if(dest&&dest[0]!==activeSceneId)pendingScene={scene:dest[0]};
      },layout:vectorLayout,art:imagesUI?.art(),scene,restart:()=>reset()});
  }
  if(!usesPlayer())return;
  resetRace();
  updateDoorHint();
  score();
}
const inventoryDrops=new Map();
function syncInventoryDrops(drops){
  const ids=new Set(drops.map(drop=>drop.id));
  for(const [id,{mesh}] of inventoryDrops){
    if(ids.has(id))continue;
    mesh.removeFromParent();
    mesh.material.dispose();
    inventoryDrops.delete(id);
  }
  for(const drop of drops){
    if(inventoryDrops.has(drop.id))continue;
    const mesh=new T.Mesh(geometries.gem,new T.MeshStandardMaterial({color:'#f5c561',emissive:'#80551b',emissiveIntensity:.45}));
    mesh.position.set(drop.x,drop.y,drop.z);
    mesh.scale.setScalar(.52);
    scene.add(mesh);
    inventoryDrops.set(drop.id,{drop,mesh});
  }
}
function nearbyInventoryDrop(){
  const position=avatar.position.toArray();
  return [...inventoryDrops.values()].find(({drop})=>dropInRange(drop,position))?.drop;
}
function collectInventoryDrop(drop){
  if(roomId)return multiplayer?.sendAction({type:'inventoryPickup',id:drop.id});
  if(!updatePlayerProgress(playerProgress,{action:'giveItem',item:drop.item,amount:1}))return false;
  syncInventoryDrops([...inventoryDrops.values()].filter(entry=>entry.drop.id!==drop.id).map(entry=>entry.drop));
  renderPlayerProgress();
  encounters.playerEvent('inventoryCollect',drop.item);
  return true;
}
function inventoryRecipient(item){
  if(!item || driving || roomCar)return null;
  let recipient=null,best=inventoryReach;
  for(const object of objects){
    const rules=object.eventRules;
    if(!rules?.some(rule=>rule.event==='inventoryDeliver' && (!rule.inventoryItem || rule.inventoryItem===item)))continue;
    if(!roomId && !matchingDeliveryRule(rules,item,playerProgress.items,encounters.variables,100*health/playerSettings.health))continue;
    const mesh=meshes.get(object.id);
    if(!mesh.visible)continue;
    const distance=mesh.userData.bounds.distanceToPoint(avatar.position);
    if(distance>best)continue;
    best=distance;
    recipient={id:object.id,name:pieceName(object),object};
  }
  return recipient;
}
function performInventoryAction(operation,item){
  if(!playing || !health || won || !playerProgress.items.has(item))return false;
  if(['drop','deliver'].includes(operation) && (driving || roomCar))return false;
  const recipient=operation==='deliver'?inventoryRecipient(item):null;
  if(operation==='deliver' && !recipient)return false;
  if(roomId)return multiplayer?.sendAction({type:'inventoryAction',operation,item,id:recipient?.id});
  if(operation==='drop' && inventoryDrops.size>=maxInventoryDrops)return false;
  const inventoryBefore=recipient?new Map(playerProgress.items):undefined;
  if(!inventoryAction(playerProgress,operation,item))return false;
  if(operation==='drop'){
    const x=avatar.position.x+Math.sin(avatar.rotation.y)*.75,z=avatar.position.z+Math.cos(avatar.rotation.y)*.75;
    const drop={id:T.MathUtils.generateUUID().toLowerCase(),item,x,y:avatar.position.y-halfHeight+.24,z};
    syncInventoryDrops([...inventoryDrops.values()].map(entry=>entry.drop).concat(drop));
  }
  if(recipient)encounters.objectEvent('inventoryDeliver',recipient.object,undefined,undefined,item,inventoryBefore);
  encounters.playerEvent(inventoryEventByAction[operation],item);
  renderPlayerProgress();
  return true;
}
function renderPlayerProgress() {
  const panel = $('player-progress');
  const weapon = weaponById(playerProgress.weapon);
  const labels = hud.points!==false && playerProgress.scoring ? ['Pontos '+playerProgress.points] : [];
  if (weapon && !vectorLayout?.elements.some(item=>item.layer==='hud' && item.type==='text' && item.text.includes('{{municao}}'))) labels.push(weapon.name+' · '+(playerProgress.reloadUntil ? 'Recarregando…' : playerProgress.ammo+'/'+weapon.capacity)+' · F para disparar');
  const items = [...playerProgress.items];
  $('open-inventory').hidden=!playing || hud.inventory===false;
  if(playerProgress.equippedItem && hud.inventory!==false)labels.push('Equipado: '+playerProgress.equippedItem);
  inventoryUI.render();
  if (hud.inventory!==false && items.length) labels.push('Inventário '+items.map(([item,count])=>item+' ×'+count).join(', '));
  panel.hidden = !playing || !labels.length;
  const text = translate(labels.join(' · '));
  if (panel.textContent!==text) panel.textContent = text;
  const objective = $('current-objective');
  const current = objectives[playerProgress.stage];
  objective.hidden = !playing || hud.objectives===false || playerProgress.objectivesActive===false || !current || won;
  const description = current ? translate('Etapa')+' '+(playerProgress.stage+1)+'/'+objectives.length+' · '+current.title : '';
  if (objective.textContent!==description) objective.textContent = description;
}
function score() {
  renderPlayerProgress();
  $('score').hidden = !playing || (!won && hud.collectibles===false && deathTime===null);
  const total = objects.filter(o=>o.behavior==='collect' && !isChaseTarget(o)).length;
  $('score').textContent = won ? 'Objetivo alcançado! · R reinicia' : 'Coletados '+collected.size+'/'+total;
}
const pressed = (...names)=>names.some(name=>keys.has(name));
function movementInput() {
  const right = pressed('d','arrowright'), left = pressed('a','arrowleft');
  const back = pressed('s','arrowdown'), forward = pressed('w','arrowup');
  return {
    x:right || left ? Number(right)-Number(left) : gamepadFrame?.x ?? 0,
    y:back || forward ? Number(back)-Number(forward) : gamepadFrame?.y ?? 0
  };
}
function vehicleBrake() {
  return pressed(' ') || Boolean(gamepadFrame?.held.jump);
}
const avatarBox = new T.Box3();
const radius=.27;
const runSpeedMultiplier=8.2/defaultPlayerSettings.speed, crouchSpeedMultiplier=2.55/defaultPlayerSettings.speed;
function restoreScenePieces() {
  $('interaction').hidden = true;
  for (const mesh of meshes.values()) {
    const object=mesh.userData.object;
    mesh.visible = !playing || (!isEncounterMarker(object) && !(playerSettings.modelRig && object.behavior==='spawn') && !disabledObjectIds.has(object.id));
    if (catalog.get(object.assetId)?.prefab==='empty') mesh.children[0].material.visible=!playing;
    if (mesh.userData.doorOpen) {
      mesh.userData.doorOpen = false;
      syncMesh(mesh.userData.object);
    }
  }
}
function hasInteraction(object) {
  return object.eventRules?.some(rule=>rule.event==='interact') ||
    (sceneScripts.some(s=>s.bindings.some(b=>b.target===object.id)&&/\bonInteract\s*\(/.test(s.code)));
}
let driving;
let vehicleSpeed=0;
const movedVehicles=new Set();
const instruments=circuitPanel($('viewport'));
let race,roomRace,guide;
const gridBots=[],drivers=new Map();
let roomVehicles=new Map();
let roomCar=null,roomSeat=null,roomDriver=false;
let soloSeat=-1;

function placeSeatedPlayer(mesh,index,dt,driver,speed){
  const seat=objectSeats(mesh.userData.object)[index];
  if(!seat)return false;
  const yaw=mesh.rotation.y;
  avatar.position.fromArray(seatPosition(seat,mesh.position.x,mesh.position.y,mesh.position.z,yaw));
  avatar.rotation.y=yaw;
  halfHeight=standingHalfHeight;
  setPlayerPose({seatPose:driver?'driver':'passenger',halfHeight});
  if(driver && !cameraDrag){
    const difference=yaw+Math.PI-playCameraYaw;
    playCameraYaw+=Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-(mesh.userData.object.components?.vehicle?.trackWidth>2?10:5)*dt));
  }
  const config=mesh.userData.object.components?.vehicle;
  if(config?.trackWidth>2 && roomId && !guide)guide=circuit(raceRoute(objects)??[]);
  if(config?.trackWidth>2 && guide && !won){
    const other=objects.filter(o=>o.components?.vehicle&&o.id!==mesh.userData.object.id).map(o=>meshes.get(o.id).position);
    instruments.draw(guide,other,mesh.position,speed,config.maxSpeed,eventAudio);
  }else instruments.hide();
  $('vehicle-hud').hidden=false;
  $('vehicle-hud').textContent=driver ? Math.round(Math.abs(speed)*3.6)+' km/h · Espaço freia · E sai' :
    (seat.role==='passenger'?'Passageiro':'Assento do motorista')+' · E sai';
  return true;
}

function availableSeat(object){
  return freeSeat(objectSeats(object),roomVehicles.get(object.id)?.occupants);
}

function vehicleInput(){
  const active=!document.hidden && !document.querySelector('dialog[open]');
  const {x,y} = movementInput();
  return {
    throttle:active && Math.abs(y)>.25 ? -Math.sign(y) : 0,
    steer:active && Math.abs(x)>.25 ? -Math.sign(x) : 0,
    brake:!active || vehicleBrake()
  };
}

function updateRoomVehicles(dt){
  const smoothing=1-Math.exp(-dt*21);
  for(const [id,state] of roomVehicles){
    const mesh=meshes.get(id);
    if(!mesh)continue;
    const object=mesh.userData.object;
    if(!object.components?.vehicle)continue;
    const [x,y,z]=state.position;
    const distance=(mesh.position.x-x)**2+(mesh.position.y-y)**2+(mesh.position.z-z)**2;
    const initialized=movedVehicles.has(object);
    const amount=initialized && distance<25 ? smoothing : 1;
    const difference=state.yaw-mesh.rotation.y;
    const angle=Math.atan2(Math.sin(difference),Math.cos(difference));
    if(!initialized || distance>.000001 || Math.abs(angle)>.0001){
      const yaw=mesh.rotation.y+angle*amount;
      syncMesh({...object,x:T.MathUtils.lerp(mesh.position.x,x,amount),y:T.MathUtils.lerp(mesh.position.y,y,amount),
        z:T.MathUtils.lerp(mesh.position.z,z,amount),rotation:T.MathUtils.radToDeg(yaw)});
    }
    movedVehicles.add(object);
  }
}

function driveRoomVehicle(dt){
  const state=roomVehicles.get(roomCar),mesh=meshes.get(roomCar);
  if(!state || !mesh)return false;
  return placeSeatedPlayer(mesh,roomSeat,dt,roomDriver,state.speed);
}

function clearVehicles(){
  driving=undefined;
  roomCar=roomSeat=null;
  roomDriver=false;
  soloSeat=-1;
  vehicleSpeed=0;
  for(const object of movedVehicles)if(meshes.has(object.id))syncMesh(object);
  movedVehicles.clear();
  $('vehicle-hud').hidden=true;instruments.hide();
  renderRace(null);
  gridBots.length=0;drivers.clear();guide=null;
  race=roomRace=undefined;
}
function enterVehicle(object,index){
  driving=object;
  soloSeat=index;
  vehicleSpeed=0;
  if(object.components?.vehicle)movedVehicles.add(object);
  velocity=0;
  jumpRequested=false;
  const mesh=meshes.get(object.id);
  playCameraYaw=mesh.rotation.y+Math.PI;
  if(isSoloDriver())encounters.objectEvent('vehicleEnter',object);
}
function isSoloDriver(){
  return Boolean(driving?.components?.vehicle && objectSeats(driving)[soloSeat]?.role==='driver');
}
function leaveVehicle(){
  const object=driving, mesh=meshes.get(object.id);
  const halfWidth=(mesh.userData.bounds.max.x-mesh.userData.bounds.min.x)/2;
  const halfDepth=(mesh.userData.bounds.max.z-mesh.userData.bounds.min.z)/2;
  const positions=[[halfWidth+.55,0],[-halfWidth-.55,0],[0,halfDepth+.55],[0,-halfDepth-.55]];
  for(const [dx,dz] of positions){
    const x=mesh.position.x+dx,z=mesh.position.z+dz,feet=terrainHeight(terrain,x,z);
    if(Math.abs(x)>79 || Math.abs(z)>79 || solidBounds(true).some(box=>overlapsSideHeight(box,x,z,feet)))continue;
    const wasDriver=isSoloDriver();
    driving=undefined;soloSeat=-1;vehicleSpeed=0;velocity=0;
    avatar.position.set(x,feet+standingHalfHeight,z);
    $('vehicle-hud').hidden=true;instruments.hide();
    if(wasDriver)encounters.objectEvent('vehicleExit',object);
    return;
  }
  presentEventEffect({action:'showMessage',text:'Sem espaço para sair. Mova o veículo.'});
}
function driveVehicle(dt){
  if(!driving)return false;
  const object=driving, mesh=meshes.get(object.id), config=object.components.vehicle;
  if(!mesh.visible){driving=undefined;vehicleSpeed=0;$('vehicle-hud').hidden=true;instruments.hide();return false;}
  if(!isSoloDriver())return placeSeatedPlayer(mesh,soloSeat,dt,false,0);
  if(race && !race.isRacing('solo'))return placeSeatedPlayer(mesh,soloSeat,dt,true,0);
  const {x:sideways,y:backward} = movementInput();
  const throttle = -backward, steer = -sideways, brake = vehicleBrake();
  const target=brake ? 0 : throttle*config.maxSpeed*(throttle<0?.45:1);
  const change=(brake ? config.acceleration*3 : config.acceleration)*dt;
  vehicleSpeed+=T.MathUtils.clamp(target-vehicleSpeed,-change,change);
  if(guide && driveMode(config)==='assisted'){
    if(!drivers.has(object.id))drivers.set(object.id,guide.nearest(mesh.position.x,mesh.position.z));
    const p=circuitStep(guide,drivers.get(object.id),config,vehicleSpeed,steer,dt);
    vehicleSpeed=p.speed;
    syncMesh({...object,x:p.x,z:p.z,rotation:T.MathUtils.radToDeg(p.yaw)});
    return placeSeatedPlayer(mesh,soloSeat,dt,true,vehicleSpeed);
  }
  const p=manualStep(guide,mesh.position,mesh.rotation.y,config,vehicleSpeed,steer,dt);
  const {yaw}=p;
  let {x,z}=p;
  vehicleSpeed=p.speed;
  let y=terrainHeight(terrain,x,z)+object.y;
  const own=mesh.userData.bounds;
  const radius=Math.min(1.4,Math.max(.35,Math.min(own.max.x-own.min.x,own.max.z-own.min.z)*.48));
  const height=Math.max(.5,own.max.y-own.min.y);
  const blocking=objects.some(other=>{
    if(other===object || other.components?.water || activeChaserIds.has(other.id) || !['solid','door'].includes(other.behavior))return false;
    const view=meshes.get(other.id);
    if(!view.visible)return false;
    return (view.userData.colliders ?? [view.userData.bounds]).some(box=>box.max.y>y+.06 && box.min.y<y+height &&
      x+radius>box.min.x && x-radius<box.max.x && z+radius>box.min.z && z-radius<box.max.z);
  });
  if(blocking || Math.abs(x)>78 || Math.abs(z)>78){x=mesh.position.x;y=mesh.position.y;z=mesh.position.z;vehicleSpeed=0;}
  syncMesh({...object,x,y,z,rotation:T.MathUtils.radToDeg(yaw)});
  return placeSeatedPlayer(mesh,soloSeat,dt,true,vehicleSpeed);
}
function resetRace(){
  race=null;
  const route=raceRoute(objects);
  if(route===null){presentEventEffect({action:'showMessage',text:'Corrida: numere os pontos em ordem e marque apenas o último como chegada.'});return;}
  gridBots.length=0;drivers.clear();guide=circuit(route);
  if(roomId)return;
  if(route.length)race=createRaceSession(route);
  if(guide)for(const car of objects){
    const config=car.components?.vehicle;
    if(driveMode(config)!=='cpu')continue;
    const state=guide.nearest(car.x,car.z);
    gridBots.push({id:car.id,name:car.name||'CPU '+(gridBots.length+1),order:gridBots.length+2,car,config,state:{...state,line:state.lane},speed:0});
  }
}
function syncSoloRace(){
  if(!race)return;
  const driverRequired=race.view('solo').driversOnly;
  const eligible=health && (isSoloDriver() || !driverRequired);
  const clock=performance.now()/1000;
  const entries=eligible?[{id:'solo',name:'Você',order:1},...gridBots.filter(b=>b.id!==driving?.id)]:[];
  race.sync(clock,entries);
  if(race.phase==='waiting'&&eligible)for(const bot of entries.slice(1)){
    if(!race.view(bot.id).ready)race.toggle(bot.id);
  }
}
function updateRace(dt){
  if(!race)return;
  for(const rival of gridBots){
    if(!race.isRacing(rival.id))continue;
    const {car,config,state}=rival;
    rival.speed=Math.min(config.maxSpeed,config.botSpeed||config.maxSpeed,rival.speed+dt*config.acceleration);
    const p=circuitStep(guide,state,config,rival.speed,0,dt,true);
    movedVehicles.add(car);
    syncMesh({...car,x:p.x,z:p.z,rotation:T.MathUtils.radToDeg(p.yaw)});
    if(!meshes.get(car.id).visible)race.retire(car.id);
    else race.advance(car.id,[p.x,car.y,p.z],true,id=>meshes.get(id).visible);
  }
  const result=race.advance('solo',avatar.position.toArray(),isSoloDriver(),id=>meshes.get(id).visible);
  if(result){
    encounters.objectEvent('racePass',result.gate);
    if(result.finished){
      instruments.hide();
      $('vehicle-hud').hidden=true;
      // Keep timing the remaining drivers until they cross the line.
      won=true;
      vehicleSpeed=0;
      score();
    }
  }
  renderRace(race.view('solo'));
}
function raceReady(){
  const current=roomId?roomRace:race?.view('solo');
  if(!current)return;
  if(roomId){
    multiplayer?.sendAction({type:current.phase==='finished'?'raceRestart':'raceReady'});
  }else if(current.phase==='finished')reset();
  else{
    syncSoloRace();
    race.toggle('solo');
    syncSoloRace();
    renderRace(race.view('solo'));
  }
}
$('race-ready').onclick=raceReady;

function nearbyInteraction(matches=()=>true) {
  let nearest;
  let best = 2.1;
  for (const object of sceneEventObjects()) {
    const mesh = eventMesh(object);
    if (gridBots.some(bot=>bot.id===object.id))continue;
    if (!matches(object) || !mesh.visible || (object.behavior!=='door' && !object.dialogue && !hasInteraction(object) && !object.eventRules?.some(rule=>rule.event==='keyPressed') && availableSeat(object)<0)) continue;
    if (object.behavior==='door' && activeChaserIds.has(object.id) && !hasInteraction(object)) continue;
    const distance = mesh.userData.bounds.distanceToPoint(avatar.position);
    if (distance<best) {
      best = distance;
      nearest = mesh;
    }
  }
  return nearest;
}
function contextualInteractionKey(mesh) {
  const object = mesh?.userData.object;
  if (!object) return;
  const rule = object.eventRules?.find(entry=>entry.event==='keyPressed');
  if (rule && (!mesh.userData.doorOpen || !hasInteraction(object))) return rule.inputKey ?? 'q';
}
function updateDoorHint() {
  const mesh = playing && !won && deathTime===null && !driving && !roomCar ? nearbyInteraction() : null;
  const hint = $('interaction');
  const drop=playing && !won && deathTime===null && !driving && !roomCar ? nearbyInventoryDrop() : null;
  hint.hidden=!mesh && !drop;
  const interactLabel = touchInput.visible ? '' : gamepadFrame ? 'X · ' : 'E · ';
  if(drop){hint.textContent=interactLabel+'Recolher '+drop.item;return;}
  if (!mesh) return;
  const object = mesh.userData.object;
  const key = contextualInteractionKey(mesh);
  if (key!==undefined) {
    hint.hidden=Boolean(mesh.userData.doorOpen);
    hint.textContent=(touchInput.visible || gamepadFrame ? interactLabel : (key===' ' ? 'Espaço' : key.toUpperCase())+' · ')+(object.behavior==='door' ? 'Usar porta' : 'Interagir com '+pieceName(object));
    return;
  }
  const seat=objectSeats(object)[availableSeat(object)];
  hint.textContent = interactLabel+(object.dialogue ? (object.dialogue.prompt ?? 'Conversar com '+object.dialogue.name) : seat ? (seat.role==='driver' && object.components?.vehicle ? 'Dirigir ' :
    seat.role==='passenger' ? 'Entrar como passageiro em ' : 'Sentar em ')+pieceName(object) :
    hasInteraction(object) ? 'Interagir com '+pieceName(object)
    : mesh.userData.doorOpen ? 'Fechar porta' : 'Abrir porta');
}
function updateAvatarBox() {
  const p = avatar.position;
  avatarBox.min.set(p.x-radius,p.y-halfHeight,p.z-radius);
  avatarBox.max.set(p.x+radius,p.y+halfHeight,p.z+radius);
}
function changeDoor(door,open,send=true) {
  const object = door.userData.object;
  if (object.behavior!=='door' || Boolean(door.userData.doorOpen)===open) return;
  updateAvatarBox();
  door.userData.doorOpen = open;
  syncMesh(object);
  const blocked = door.userData.colliders.some(box=>box.intersectsBox(avatarBox));
  if (blocked || (send && sharedRoomObject(object) && multiplayer?.sendAction({type:'door',id:object.id,open}))) {
    door.userData.doorOpen = !open;
    syncMesh(object);
  }
}
function interactNearby() {
  if(poolGame)return poolGame.interact();
  if (deathTime!==null) return;
  if(roomCar){multiplayer?.sendAction({type:'vehicleExit'});return;}
  if (won) return;
  if (driving) { leaveVehicle();updateDoorHint();return; }
  const drop=nearbyInventoryDrop();
  if(drop){collectInventoryDrop(drop);updateDoorHint();return;}
  const mesh = nearbyInteraction();
  if (!mesh) return;
  const object = mesh.userData.object;
  const index=availableSeat(object);
  scriptHost.event(object.id,'onInteract');
  if(object.dialogue){
    if(roomId)multiplayer?.sendAction({type:'dialogueOpen',id:object.id});
    else showLocalDialogue(object,object.dialogue.start);
  }else if(index>=0){
    if(roomId)multiplayer?.sendAction({type:'vehicleEnter',id:object.id});
    else enterVehicle(object,index);
  }
  else if (hasInteraction(object)) {
    if (!multiplayer?.sendAction({type:'interact',id:object.id})) {
      encounters.objectEvent('interact',object,object.behavior==='door' ? open=>changeDoor(mesh,open,false) : undefined);
    }
  } else if (!object.eventRules?.some(rule=>rule.event==='keyPressed')) {
    changeDoor(mesh,!mesh.userData.doorOpen);
  }
  updateDoorHint();
}
function solidBounds(includeDoors=false,forChase=false) {
  syncVectorObjects();
  const pieces=objects.filter(object=>meshes.get(object.id).visible &&
    !object.components?.water && !activeChaserIds.has(object.id) && !(forChase && isChaseTarget(object)) &&
    (object.behavior==='solid' || (includeDoors && object.behavior==='door'))).flatMap(object=>{
    const {bounds,colliders} = meshes.get(object.id).userData;
    return colliders ?? [bounds];
  });
  return pieces.concat(vectorSolids.filter(([id])=>!disabledObjectIds.has(id) && !consumedHealing.has(id)).map(([,box])=>box));
}
function openDoorsForMonster(x,feet,z) {
  for (const object of objects) {
    if (object.behavior!=='door' || activeChaserIds.has(object.id) || !meshes.get(object.id).visible) continue;
    const mesh = meshes.get(object.id);
    if (mesh.userData.doorOpen || !mesh.userData.colliders.some(box=>overlapsSideHeight(box,x,z,feet,standingHalfHeight))) continue;
    if (hasInteraction(object) || object.eventRules?.some(rule=>rule.event==='keyPressed') || (multiplayer && sharedRoomObject(object))) return false;
    updateAvatarBox();
    mesh.userData.doorOpen = true;
    syncMesh(object);
    if (mesh.userData.colliders.some(box=>box.intersectsBox(avatarBox))) {
      mesh.userData.doorOpen = false;
      syncMesh(object);
      return false;
    }
  }
  return true;
}
function setHealth(value) {
  health = value;
  $('health').textContent = 'Vida '+health+'/'+playerSettings.health;
}
const touchContactBox = new T.Box3();
function touchesPlayer(object,mesh) {
  if (!mesh.visible) return false;
  const hitboxes = activeChaserIds.has(object.id) ? [mesh.userData.bounds] : mesh.userData.colliders ?? [mesh.userData.bounds];
  return hitboxes.some(box=>touchContactBox.intersectsBox(box));
}
function applyTouchDamage(elapsed) {
  damageClock += elapsed;
  const now=performance.now();
  for (const object of sceneEventObjects()) {
    const legacyActor = activeLegacyChasers.get(object.id);
    const damage = legacyActor ? {amount:playerSettings.health,interval:1} : object.components?.damageOnTouch;
    const chase=object.components?.pursue;
    const attack=contactAttacks.get(object.id);
    if (!damage && !attack) continue;
    const mesh = legacyActor ?? eventMesh(object);
    const ready=damage && mesh?.visible && (!chase || !(chase.vision || object.components.path) || encounters.isAlerted(object.id));
    if(attack){
      const age=now-attack.start;
      if(!ready || !chase || age>=attack.duration){
        contactAttacks.delete(object.id);
        modelPlayback.stop(attack.mesh);
      }
      if(!ready || !chase || attack.struck || age<attack.duration*.4)continue;
      attack.struck=true;
      if(!touchesPlayer(object,mesh))continue;
    }else{
      if(!ready || damageClock<(damageCooldowns.get(object.id) ?? 0) || !touchesPlayer(object,mesh))continue;
      damageCooldowns.set(object.id,damageClock+damage.interval);
      const item=chase && catalog.get(object.assetId);
      const clip=item?.animations?.find(a=>a.contactAttack);
      if(clip && modelPlayback.play(mesh,item,clip,now)){
        contactAttacks.set(object.id,{mesh,start:now,duration:clip.duration,struck:false});
        continue;
      }
    }
    applyEventDamage(damage.amount,true);
    if (!health) return true;
  }
  return false;
}
function applyTouchHealing() {
  for (const object of objects) {
    const healing = object.components?.healOnTouch;
    if (!healing || consumedHealing.has(object.id)) continue;
    const mesh = meshes.get(object.id);
    if (!touchesPlayer(object,mesh)) {
      healingContacts.delete(object.id);
      continue;
    }
    if (health>=playerSettings.health || healingContacts.has(object.id)) continue;
    setHealth(Math.min(playerSettings.health,health+healing.amount));
    if (healing.consume && !object.components?.inventoryPickup) {
      consumedHealing.add(object.id);
      mesh.visible = false;
      if (object.behavior==='collect' && !isChaseTarget(object) && !object.components?.inventoryPickup) {
        collected.add(object.id);
        score();
      }
    } else {
      healingContacts.add(object.id);
    }
  }
}
function activateChaser(object) {
  const legacy = object.behavior==='monster-spawn';
  const view = legacy
    ? makeCharacterPiece({...defaultAppearance,skin:'#acb885',hair:'none',shirt:object.color ?? '#71384d',pants:'#363448',shoes:'#242235'})
    : meshes.get(object.id);
  const character = view.userData.characterModel;
  if (legacy) {
    view.position.set(object.x,object.y,object.z);
    scene.add(view);
    activeLegacyChasers.set(object.id,view);
  }
  const hasContactEffect = legacy || object.components?.damageOnTouch || object.components?.healOnTouch || object.components?.checkpoint;
  const hitbox = (object.components?.health || hasContactEffect || hasInteraction(object) || object.eventRules?.some(rule=>rule.event==='hit' || rule.event==='near')) ? (view.userData.bounds ??= new T.Box3()) : null;
  hitbox?.setFromObject(view);
  activeChaserIds.add(object.id);
  view.visible = true;
  return {
    mesh:view,position:view.position,isVisible:()=>view.visible,get yaw(){return view.rotation.y;},
    idle(){motion.delete(object.id);if(character)poseAvatar(character,{lift:standingHalfHeight});},
    move(x,z,yaw,stride,running=true,y=view.position.y,moving=true) {
      if(moving)motion.set(object.id,running?'running':'walking');else motion.delete(object.id);
      view.position.x = x;
      view.position.y = y;
      view.position.z = z;
      view.rotation.y = yaw;
      // Graph reads the runtime object. Keep its pose in step with the mesh, while
      // retaining the authored transform for restart, editor and project export.
      if (!legacy && !roomId) {
        if (!runtimeOriginalObjects.has(object.id)) runtimeOriginalObjects.set(object.id,{...object});
        object.x=x;
        object.y=y;
        object.z=z;
        object.rotation=T.MathUtils.radToDeg(yaw);
      }
      if (character) poseAvatar(character,{...(moving ? locomotionPose(stride,running) : {}),lift:standingHalfHeight});
      hitbox?.setFromObject(view);
    },
    release() {
      motion.delete(object.id);
      activeChaserIds.delete(object.id);
      if (legacy) {
        activeLegacyChasers.delete(object.id);
        disposeItem(view);
      } else {
        view.visible = !disabledObjectIds.has(object.id) && !consumedHealing.has(object.id) && !collected.has(object.id);
        if (character) poseAvatar(character,{lift:standingHalfHeight});
        syncMesh(object);
      }
    }
  };
}
const encounters = createEncounters({
  eventObjects:()=>[...sceneEventObjects(),...interfaceObjects()],
  doorFor:object=>object?.behavior==='door'?open=>changeDoor(meshes.get(object.id),open):undefined,
  complete:name=>scriptHost.event('*','OnEventComplete',name),
  hasStatus:ref=>!roomId&&matchesStatus(ref),
  playerNumber:(key,action)=>{
    if(key==='status')return matchesStatus(action);
    if(key!=='property')return key==='health'?health:key==='maxHealth'?playerSettings.health:playerProgress.points;
    const item=vectorLayout?.elements.find(entry=>entry.id===action.target);
    return propertyNumber(item??meshes.get(action.target)?.userData.object,disabledObjectIds,action,Boolean(item));
  },
  player:avatar,rulesFor:rulesForZone,sceneRules:()=>roomWorld && roomId ? [] : sceneRules,playerRules:()=>!usesPlayer() || roomWorld && roomId ? [] : playerRules,playerHealth:()=>100*health/playerSettings.health,
  triggerZones:()=>!usesPlayer() || roomWorld && roomId ? [] : sceneEventObjects().filter(object=>object.behavior==='trigger' || object.eventRules?.length).map(eventMesh),
  isTouching:mesh=>touchesPlayer(mesh.userData.object,mesh),
  distanceTo:mesh=>mesh.visible ? mesh.userData.bounds.distanceToPoint(avatar.position) : Infinity,
  canSee:(mesh,config)=>mesh.visible && Boolean(health) &&
    seesPlayer(mesh.position,mesh.rotation.y,avatar.position,config,solidBounds(true,true),
      mesh.userData.colliders ?? [mesh.userData.bounds]),
  channelTargets:(channel,enabled)=>sceneEventObjects().filter(object=>disabledObjectIds.has(object.id)===enabled &&
    activationSpec(object)?.channel===channel && !consumedHealing.has(object.id) && !collected.has(object.id)),
  setEnabled:setObjectEnabled,effect:presentEventEffect,diagnose:recordEventResult,items:()=>playerProgress.items,
  enabledChasers:()=>!usesPlayer() || roomWorld && roomId ? [] : objects.filter(object=>isChaseTarget(object) && !disabledObjectIds.has(object.id) &&
    !consumedHealing.has(object.id) && !collected.has(object.id)),
  chaseVision:object=>object.components?.pursue?.vision,
  chaseSpeed:object=>object.components?.pursue?.speed ?? 4.3,
  activateChaser,solidBounds:()=>solidBounds(false,true),openDoors:openDoorsForMonster,
  playerFeet:()=>avatar.position.y-halfHeight
});
function overlapsSideHeight(box, x, z, feet, height=halfHeight) {
  return overlapsCharacter(box,x,z,feet,height*2,radius);
}
function movePlayerOnAxis(position,axis,delta,feet,solids,maxFeet=feet) {
  if (!delta) return feet;
  const start = position[axis];
  let next = start+delta;
  if (maxFeet>feet) {
    const x = axis==='x' ? next : position.x, z = axis==='z' ? next : position.z;
    const top = stepOnto(solids,position,x,z,feet,maxFeet,halfHeight*2,radius);
    if (top!==undefined) {
      position[axis] = next;
      return top;
    }
  }
  for (const box of solids) {
    const x = axis==='x' ? next : position.x;
    const z = axis==='z' ? next : position.z;
    if (!overlapsSideHeight(box,x,z,feet)) continue;
    next = delta>0 ? Math.max(start,box.min[axis]-radius) : Math.min(start,box.max[axis]+radius);
  }
  position[axis] = next;
  return feet;
}
function beginDeath(reason='Você morreu.') {
  if (deathTime!==null) return;
  dialoguePlayer.close();
  inventoryUI.close();
  setHealth(0);
  deathTime = 0;
  scriptHost.event('player','onDeath');
  encounters.playerEvent('death');
  keys.clear();
  $('score').hidden = false;
  $('score').textContent = reason+' Voltando ao início…';
  updateDoorHint();
}
function cameraObstacleDistance(distance) {
  playCameraRay.far = distance;
  const relief=terrainTool.mesh();
  if(relief){
    playCameraRay.intersectObject(relief,false,cameraHits);
    if(cameraHits.length)playCameraRay.far=cameraHits[0].distance;
    cameraHits.length=0;
  }
  for (const mesh of meshes.values()) {
    if (!mesh.visible || catalog.get(mesh.userData.object.assetId)?.prefab==='empty' || mesh.userData.object.components?.water || mesh.userData.object.id===(roomCar ?? driving?.id) || activeChaserIds.has(mesh.userData.object.id) || !playCameraRay.ray.intersectsBox(mesh.userData.bounds)) continue;
    playCameraRay.intersectObject(mesh,true,cameraHits);
    if (cameraHits.length) {
      playCameraRay.far = cameraHits[0].distance;
      cameraHits.length = 0;
    }
  }
  return playCameraRay.far;
}
// Use the primary pointer so tapping a touchscreen laptop doesn't change its rendering.
const mobileView=matchMedia('(pointer: coarse), (hover: none) and (any-pointer: coarse)');
const sightline=new T.Ray();
const sightHit=new T.Vector3();
const sightHidden=[],sightFaded=[];
function renderStandard(view){renderer.render(scene,view);}
function renderElevated(view){
  sightline.origin.copy(view.position);
  sightline.direction.subVectors(avatar.position,view.position);
  const distance=sightline.direction.length();
  sightline.direction.normalize();
  const limit=(distance-.3)**2;
  const obstructs=box=>box && box.max.y>=avatar.position.y+.55 &&
    sightline.intersectBox(box,sightHit) && sightHit.distanceToSquared(view.position)<limit;
  try{
    for(const mesh of meshes.values()){
      if(!mesh.visible||!obstructs(mesh.userData.bounds))continue;
      // A railing can extend above the player while the deck stays underfoot.
      const parts=modelPlayback.rootFor(mesh).children;
      const boxes=mesh.userData.colliders;
      const separate=boxes?.length===parts.length && parts.length>1;
      for(let i=0;i<parts.length;i++){
        if(separate&&!obstructs(boxes[i]))continue;
        const part=parts[i];
        if(!part.visible||!part.isMesh||!part.material.visible||part.material.transparent)continue;
        if(mobileView.matches){
          sightHidden.push(part);
          part.visible=false;
        }else{
          const mat=part.material;
          sightFaded.push([mat,mat.opacity,mat.depthWrite]);
          mat.transparent=true;
          mat.depthWrite=false;
          mat.opacity=.19;
        }
      }
    }
    renderer.render(scene,view);
  }finally{
    for(const part of sightHidden)part.visible=true;
    sightHidden.length=0;
    for(const [mat,opacity,depthWrite] of sightFaded){
      mat.transparent=false;
      mat.opacity=opacity;
      mat.depthWrite=depthWrite;
    }
    sightFaded.length=0;
  }
}
function followAvatar(dt) {
  const car=meshes.get(roomCar??driving?.id);
  if(car?.userData.object.components?.vehicle?.trackWidth>2 && !cameraDrag && !isFirstPerson()){
    const speed=Math.abs(roomCar?roomVehicles.get(roomCar)?.speed??0:vehicleSpeed);
    const distance=7.5+speed*.034;
    camera.position.copy(car.position).add(playCameraOffset.set(Math.sin(playCameraYaw)*distance,3.55+speed*.025,Math.cos(playCameraYaw)*distance));
    camera.lookAt(playCameraAim.copy(car.position).add(playCameraOffset.set(-Math.sin(playCameraYaw)*3,1.95,-Math.cos(playCameraYaw)*3)));
    return;
  }
  if(elevated()){
    playCameraYaw=0;
    playCameraFocus.lerp(avatar.position,1-Math.exp(-dt*8));
    const distance=(playerSettings.cameraDistance??19)*Math.max(1,1.25/camera.aspect);
    camera.position.copy(playCameraFocus).add(playCameraOffset.set(0,.69*distance,.724*distance));
    camera.lookAt(playCameraFocus);
    return;
  }
  if(isPlatformCamera()){
    if(camera.aspect!==platformAspect){
      platformAspect=camera.aspect;
      const halfWidth=Math.max(6,5.2*platformAspect);
      const halfHeight=halfWidth/platformAspect;
      Object.assign(platformCamera,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
      platformCamera.updateProjectionMatrix();
    }
    playCameraFocus.lerp(avatar.position,1-Math.exp(-dt*8));
    playCameraAim.copy(playCameraFocus);
    playCameraAim.x+=1.6;
    playCameraAim.y+=.8;
    platformCamera.position.copy(playCameraAim).add(playCameraOffset.set(0,2.25,26));
    platformCamera.lookAt(playCameraAim);
    return;
  }
  const blend=1-Math.exp(-dt*(playerSettings.modelRig?12:7));
  playCameraFocus.x+=(avatar.position.x-playCameraFocus.x)*blend;
  playCameraFocus.z+=(avatar.position.z-playCameraFocus.z)*blend;
  if(isFirstPerson() || orbitHeight===undefined){
    orbitHeight=orbitHeightMid=playCameraFocus.y=avatar.position.y;
  }else followOrbitHeight(dt);
  playCameraAim.copy(avatar.position);
  const pitchForHead = isFirstPerson() && deathTime===null ? firstPersonPitch : 0;
  if ((playerPose.headPitch ?? 0)!==pitchForHead) {
    playerPose = {...playerPose,headPitch:pitchForHead};
    tiltAvatarHead(avatarModel,pitchForHead);
  }
  if (isFirstPerson()) {
    const fall = deathTime===null ? 0 : T.MathUtils.smoothstep(deathTime,0,deathDuration);
    const pitch = firstPersonPitch+.16*fall;
    const horizontal = Math.cos(pitch);
    playCameraAim.y += T.MathUtils.lerp(halfHeight*.73,-halfHeight+.18,fall);
    camera.position.copy(playCameraAim);
    playCameraOffset.set(
      -horizontal*Math.sin(playCameraYaw),-Math.sin(pitch),-horizontal*Math.cos(playCameraYaw)
    );
    if (!driving && !roomCar) avatar.rotation.y = playCameraYaw+Math.PI;
    camera.lookAt(playCameraAim.add(playCameraOffset));
    return;
  }
  if(playerSettings.modelRig)playCameraAim.copy(playCameraFocus);
  playCameraAim.y=playCameraFocus.y+.2;
  const shoulder=playerSettings.orbitStart?.shoulder??0;
  playCameraAim.x+=shoulder*Math.cos(playCameraYaw);
  playCameraAim.z-=shoulder*Math.sin(playCameraYaw);
  const horizontal = playCameraDistance*Math.cos(playCameraPitch);
  playCameraOffset.set(
    horizontal*Math.sin(playCameraYaw),
    playCameraDistance*Math.sin(playCameraPitch),
    horizontal*Math.cos(playCameraYaw)
  ).add(playCameraFocus).sub(playCameraAim);
  const desired = playCameraOffset.length();
  if (desired<.001) return;
  playCameraOffset.multiplyScalar(1/desired);
  playCameraRay.set(playCameraAim,playCameraOffset);
  const hit = cameraObstacleDistance(desired);
  const blocked = hit<desired;
  const limit = blocked ? Math.max(hit*.5,hit-cameraWallMargin) : desired;
  if (blocked || cameraClearance!==null) {
    const previous = cameraClearance ?? desired;
    cameraClearance = limit<previous ? limit : T.MathUtils.damp(previous,limit,9,dt);
    if (!blocked && desired-cameraClearance<.015) cameraClearance = null;
  }
  camera.position.copy(playCameraAim).addScaledVector(playCameraOffset,cameraClearance ?? desired);
  camera.lookAt(playCameraAim);
}
const waterRay = new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
const waterHits=[];
let swimming=false, swimPhase=0;
function resetSwimming() {
  swimming=false;
  swimPhase=0;
  $('swim-hud').hidden=true;
}

function waterAt(position,feet) {
  const {x,y,z}=position;
  const bed=terrainHeight(terrain,x,z);
  let surface;
  for(const object of objects){
    const water=object.components?.water;
    if(!water)continue;
    const mesh=meshes.get(object.id), box=mesh.userData.bounds;
    if(!mesh.visible || x<box.min.x || x>box.max.x || z<box.min.z || z>box.max.z ||
       feet>box.max.y-.12 || y<box.min.y-water.depth-.12)continue;
    waterRay.ray.origin.set(x,box.max.y+.1,z);
    waterRay.intersectObject(mesh,true,waterHits);
    const level=waterHits[0]?.point.y;
    waterHits.length=0;
    if(level===undefined || feet>level-.12 || y<level-water.depth-.12 || bed>level-.54)continue;
    if(!surface || level>surface.level)surface={level,speed:water.speed,current:waterCurrent(water,mesh.rotation.y)};
  }
  return surface;
}

function swim(dt,dx,dz,water,solids) {
  jumping=false;
  jumpsUsed=0;
  const p=avatar.position;
  const x=p.x,z=p.z;
  halfHeight=crouchingHalfHeight;
  crouchPose=0;
  grounded=false;
  velocity=0;
  jumpRequested=false;
  const speed=water.speed*dt/Math.max(1,Math.hypot(dx,dz));
  const feet=water.level+.12-halfHeight;
  movePlayerOnAxis(p,'x',dx*speed+water.current.x*dt,feet,solids);
  if(!isPlatformCamera())movePlayerOnAxis(p,'z',dz*speed+water.current.z*dt,feet,solids);
  p.y=Math.max(water.level+.12,terrainHeight(terrain,p.x,p.z)+halfHeight);
  const paddling=Boolean(dx || dz);
  if(!isFirstPerson() && paddling && (p.x!==x || p.z!==z))avatar.rotation.y=Math.atan2(dx,dz);
  swimPhase=(swimPhase+dt*(paddling?6.5:1.6))%(2*Math.PI);
  swimming=true;
  const hud=$('swim-hud');
  hud.hidden=false;
  const strength=Math.hypot(water.current.x,water.current.z);
  hud.textContent=strength>0?'Nadando · Correnteza '+strength.toFixed(1)+' u/s':'Nadando · WASD para se mover';
  setPlayerPose({swim:true,swimPhase,halfHeight});
}
function walk(dt,dx,dz,feet,solids) {
  const p=avatar.position;
  const previousX=p.x, previousZ=p.z;
  const motion=avatarModel.userData.motion;
  const startFeet=feet, wasGrounded=grounded;

  if(swimming)resetSwimming();
  const flying=amberGame?.flying;
  if(flying){
    jumpRequested=jumping=grounded=false;
    jumpsUsed=0;
  }
  const wasCrouched = halfHeight===crouchingHalfHeight;
  const needsClearance = wasCrouched && solids.some(box=>overlapsSideHeight(box,p.x,p.z,feet,standingHalfHeight));
  const crouched = (grounded && (keys.has('c') || Boolean(gamepadFrame?.held.crouch))) || needsClearance;
  halfHeight = crouched ? crouchingHalfHeight : standingHalfHeight;
  crouchPose = T.MathUtils.damp(crouchPose,Number(crouched),19,dt);
  const running = !crouched && (keys.has('shift') || Boolean(gamepadFrame?.held.run));
  let pace=crouched ? crouchSpeedMultiplier : running ? runSpeedMultiplier : 1;
  if(motion){
    const input=motion.input(dx,dz,dt,running ? 1.85 : pace);
    dx=input.x;dz=input.z;
    pace=input.pace;
  }
  const speed = playerSettings.speed*pace*dt/Math.max(1,Math.hypot(dx,dz));
  const maxFeet = feet+(grounded && !jumpRequested ? maxStepHeight : 0);
  feet = movePlayerOnAxis(p,'x',dx*speed,feet,solids,maxFeet);
  feet = movePlayerOnAxis(p,'z',dz*speed,feet,solids,maxFeet);
  const {jumpHeight,jumpDuration}=playerSettings;
  const jumpSpeed=4*jumpHeight/jumpDuration;
  const spent=grounded ? 0 : Math.max(1,jumpsUsed);
  if (jumpRequested && !crouched && spent<playerSettings.maxJumps) {
    jumpsUsed=spent+1;
    velocity=jumpSpeed;
    jumping=true;
    grounded=false;
    const beforeJump = p.clone();
    scriptHost.event('player','onJump');
    encounters.playerEvent('jump');
    if (!p.equals(beforeJump) || deathTime!==null) { jumpRequested = false; return false; }
  }
  jumpRequested = false;
  const gravity=flying ? 0 : jumping ? 2*jumpSpeed/jumpDuration : 17;
  if(flying){
    const up=pressed(' ')||Boolean(gamepadFrame?.held.jump);
    const down=pressed('c')||Boolean(gamepadFrame?.held.crouch);
    velocity=(Number(up)-Number(down))*(running?8:4);
  }
  let nextFeet=feet+(velocity-gravity*dt/2)*dt;
  if(flying)nextFeet=Math.min(34,nextFeet);
  velocity-=gravity*dt;
  grounded=false;
  for (const box of solids) {
    if (p.x+radius<=box.min.x || p.x-radius>=box.max.x || p.z+radius<=box.min.z || p.z-radius>=box.max.z) continue;
    if (feet>=box.max.y-.035 && nextFeet<=box.max.y && nextFeet<=feet) {
      nextFeet=box.max.y;
      velocity=0;
      grounded=true;
    } else if (feet+halfHeight*2<=box.min.y && nextFeet+halfHeight*2>=box.min.y && nextFeet>feet) {
      nextFeet=box.min.y-halfHeight*2;
      velocity=0;
    }
  }
  const surface = terrainHeight(terrain,p.x,p.z);
  // Keep the player from falling and restarting a 2D intro made only of UI.
  const uiOnly=vectorLayout?.mode==='2d' && !objects.length && vectorLayout.elements.every(item=>item.layer==='hud');
  if (Math.abs(p.x)<=80 && Math.abs(p.z)<=80 && nextFeet<=surface && (terrain || ((vectorLayout?.mode!=='2d'||uiOnly) && feet>=-.04))) {
    nextFeet=surface;
    grounded=true;
    velocity=0;
  }
  // Follow small drops continuously. Never snap during a jump or across a ledge.
  if(motion && wasGrounded && !jumping && !grounded && velocity<=0){
    let support=surface;
    for(const box of solids){
      if(box.max.y<=feet && p.x+radius>box.min.x && p.x-radius<box.max.x &&
        p.z+radius>box.min.z && p.z-radius<box.max.z) support=Math.max(support,box.max.y);
    }
    if(support<=feet && feet-support<=maxStepHeight){
      nextFeet=support;grounded=true;velocity=0;
    }
  }
  p.y=nextFeet+halfHeight;
  const movedX = p.x-previousX, movedZ = p.z-previousZ;
  const distance = Math.hypot(movedX,movedZ);
  if (!isFirstPerson() && distance>0 && !(playerSettings.meleeAssist && performance.now()-playerPunchTime<punchImpactMs)) avatar.rotation.y = motion ? motion.turn(avatar.rotation.y,movedX,movedZ,dt) : Math.atan2(movedX,movedZ);
  motion?.advance(dt,distance,playerSettings.speed,running,grounded,
    grounded && wasGrounded ? nextFeet-startFeet : 0,T.MathUtils.clamp(velocity/jumpSpeed,-1,1));
  if (grounded) {
    jumping=false;
    jumpsUsed=0;
    strideDistance += distance;
  }
  const movement=jumping ? 'jumping' : grounded && distance>1e-5 && !crouched ? (running ? 'running' : 'walking') : undefined;
  setPlayerPose({
    ...(!motion && grounded && distance>0 ? locomotionPose(strideDistance,running,crouched) : {}),
    movement,jumpCount:jumpsUsed,crouch:crouchPose,airborne:!grounded && !crouched,rise:T.MathUtils.clamp(velocity/jumpSpeed,-1,1),halfHeight
  });
  if(flying)velocity=0;
}
let movingPaths=[],pathClock=0,roomPathTime=null;
function restorePaths(){
  for(const {object} of movingPaths)if(meshes.has(object.id))syncMesh(object);
  movingPaths=[];
}
function resetPaths(){
  restorePaths();
  pathClock=0;
  roomPathTime=null;
  movingPaths=objects.filter(object=>object.components?.path && !object.components.vehicle && !object.components.pursue)
    .map(object=>({object,path:compilePath(object)}));
}

function updatePaths(dt){
  if(!movingPaths.length || (roomId && !roomPathTime))return;
  const next=roomId ? Math.max(pathClock,roomPathTime.time+Math.min(.15,(performance.now()-roomPathTime.received)/1000)) : pathClock+dt;
  const player=avatar.position, feet=player.y-halfHeight;
  let rider=null;
  for(const entry of movingPaths){
    const {object,path}=entry;
    const mesh=meshes.get(object.id);
    const bounds=mesh.userData.bounds;
    if(!roomId && object.components.path.pauseWhenHidden && !mesh.visible){
      entry.paused=(entry.paused??0)+next-pathClock;
      continue;
    }
    const paused=entry.paused??0;
    const {x,y,z}=pathPosition(path,next-paused);
    if(usesPlayer() && !rider && mesh.visible && object.behavior==='solid' && grounded && !swimming && !driving && !roomCar &&
      Math.abs(bounds.max.y-feet)<.08 && player.x>=bounds.min.x && player.x<=bounds.max.x &&
      player.z>=bounds.min.z && player.z<=bounds.max.z && next-pathClock<.2){
      rider={mesh,dx:x-mesh.position.x,dy:y-mesh.position.y,dz:z-mesh.position.z};
    }
    if(mesh.userData.characterModel){if(mesh.position.distanceToSquared({x,y,z})>1e-9)motion.set(object.id,'walking');else motion.delete(object.id)}
    if(mesh.position.x!==x || mesh.position.y!==y || mesh.position.z!==z)syncMesh({...object,x,y,z});
    if(!roomId && mesh.visible){
      for(const point of pathArrivals(path,pathClock-paused,next-paused))encounters.objectEvent('pathArrival',object,undefined,point);
    }
  }
  if(rider && (rider.dx || rider.dy || rider.dz)){
    const own=rider.mesh.userData.colliders ?? [rider.mesh.userData.bounds];
    const blockers=solidBounds(true).filter(box=>!own.includes(box));
    movePlayerOnAxis(player,'x',rider.dx,feet,blockers);
    if(!isPlatformCamera())movePlayerOnAxis(player,'z',rider.dz,feet,blockers);
    player.y+=rider.dy;
  }
  pathClock=next;
}
function simulate(dt,elapsed=dt) {
  if(portMatch && (duel?.phase!=='active'||!health)){
    if(!health && deathTime!==null)deathTime=Math.min(deathDuration,deathTime+dt);
    followAvatar(dt);
    return;
  }
  tweens.update(elapsed);
  syncTweenBounds();
  updatePaths(dt);
  if(!usesPlayer()){
    encounters.update(dt,elapsed);
    followAvatar(0);
    return;
  }
  if (deathTime!==null) {
    if(!roomId){encounters.advancePending(elapsed);encounters.updateStatuses()}
    if(swimming)resetSwimming();
    deathTime += dt;
    if (deathTime>=deathDuration) {
      if(playerSettings.restartOnDeath){
        if(roomId){
          setPlayerPose({death:1,crouch:crouchPose,halfHeight});
          followAvatar(dt);
        }else if(activeSceneId!==startSceneId)mountGameScene(startSceneId,{});
        else{
          sceneEntry=undefined;
          reset();
        }
      }else reset(true);
    } else {
      setPlayerPose({death:deathTime/deathDuration,crouch:crouchPose,halfHeight});
      followAvatar(dt);
    }
    return;
  }
  if (won) {
    if(gridBots.length && race?.phase==='running' && race.view('solo').finished){
      syncSoloRace();
      updateRace(dt);
    }
    // Finish queued sequences without restarting simulation or firing new triggers.
    if(!roomId)encounters.advancePending(elapsed);
    if(roomCar)driveRoomVehicle(dt);
    return followAvatar(dt);
  }
  syncSoloRace();
  const p = avatar.position;
  const drivingNow=roomId ? driveRoomVehicle(dt) : driveVehicle(dt);
  if (drivingNow) {
    jumping=false;
    jumpsUsed=0;
    if(swimming)resetSwimming();
  }
  if (!drivingNow) {
    const feet = p.y-halfHeight;
    const {x:sideways,y:backward} = movementInput();
    const sin = Math.sin(playCameraYaw), cos = Math.cos(playCameraYaw);
    const dx = isPlatformCamera() ? sideways : sideways*cos+backward*sin;
    const dz = isPlatformCamera() ? 0 : backward*cos-sideways*sin;
    const solids = solidBounds(true);
    amberGame?.solids(solids);
    const water=waterAt(p,feet);
    if(water)swim(dt,dx,dz,water,solids);
    else if(walk(dt,dx,dz,feet,solids)===false)return;
  }

  if (p.y< -12 && !multiplayerWorld) return beginDeath();
  updateAvatarBox();
  touchContactBox.copy(avatarBox).expandByScalar(.015);
  followAvatar(dt);
  encounters.update(dt,elapsed,health && !drivingNow && !roomId ? playerPose.movement : undefined);
  if (deathTime!==null || won) return;
  updateRace(dt);
  if (won) return;
  if (roomId) {
    updateDoorHint();
    return;
  }
  if (applyTouchDamage(elapsed)) return;
  const reached = objects.find(object=>object.components?.checkpoint && touchesPlayer(object,meshes.get(object.id)));
  if (reached && reached.id!==checkpoint?.id) {
    setCheckpoint({id:reached.id,position:[p.x,p.y-halfHeight+.62,p.z]});
  }
  applyTouchHealing();
  for (const object of objects) {
    const mesh = meshes.get(object.id);
    if (!mesh.visible || activeChaserIds.has(object.id) || !avatarBox.intersectsBox(mesh.userData.bounds)) continue;
    if (object.behavior==='hazard') {
      applyEventDamage(playerSettings.health);
      return;
    }
    if (object.behavior==='collect' && !collected.has(object.id)) {
      collectPlacement(object,mesh);
    }
    if (object.behavior==='goal' && !objectives.length) {
      won=true;
      score();
      break;
    }
  }
  updateDoorHint();
}
const kitDialog = $('kits-dialog');
const kitStorage = 'mundo-lab.kits.v1';
function readKits() {
  try {
    const kits = JSON.parse(localStorage.getItem(kitStorage) ?? '[]');
    return Array.isArray(kits) ? kits : [];
  } catch { return []; }
}
function writeKits(kits) {
  try {
    localStorage.setItem(kitStorage,JSON.stringify(kits));
    return true;
  } catch {
    $('kit-status').textContent = 'Sem espaço disponível para salvar neste navegador.';
    return false;
  }
}
function renderKits() {
  const list = $('kits-list');
  const kits = readKits();
  list.replaceChildren();
  for (const kit of kits) {
    const row = document.createElement('li');
    const title = document.createElement('span');
    title.textContent = kit.name+' · '+kit.objects.length+(kit.objects.length===1 ? ' peça' : ' peças');
    const insert = document.createElement('button');
    insert.type = 'button';
    insert.textContent = 'Inserir';
    insert.setAttribute('aria-label','Inserir '+kit.name);
    insert.onclick = ()=>insertKit(kit);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Excluir';
    remove.setAttribute('aria-label','Excluir '+kit.name+' da biblioteca');
    remove.onclick = ()=>{
      if (!confirm('Excluir “'+kit.name+'” da biblioteca de conjuntos?')) return;
      if (writeKits(readKits().filter(item=>item.id!==kit.id))) renderKits();
    };
    row.append(title,insert,remove);
    list.append(row);
  }
  if (!kits.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Nenhum conjunto salvo neste navegador.';
    list.append(empty);
  }
}
function showKits() {
  $('kit-name').value = commonGroup(selection) ? groupName(selection) : '';
  $('save-kit').hidden = !selection.length;
  $('kit-help').hidden = Boolean(selection.length);
  $('kit-status').textContent = '';
  renderKits();
  kitDialog.showModal();
}
$('open-kits').onclick = ()=>showKits();
$('save-kit').onsubmit = event=>{
  event.preventDefault();
  const name = $('kit-name').value.trim();
  if (!name || !selection.length) return;
  const kit = {id:T.MathUtils.generateUUID().toLowerCase(),name,objects:selection};
  if (!writeKits([kit,...readKits()])) return;
  $('kit-status').textContent = 'Conjunto salvo neste navegador.';
  renderKits();
};

function copyEventRules(original,ids) {
  return original.eventRules?.map(rule=>({...rule,actions:rule.actions.map(action=>
    (['collectObject','animateModel','animateCharacter','punchPlayer','alertPursuer','readProperty','changeProperty','callScript','cameraOn','cameraOff','playTween','stopTween'].includes(action.action) || Object.hasOwn(effectSwitches,action.action)) && ids.has(action.target) ? {...action,target:ids.get(action.target)} : action
  )}));
}
function relinkCopiedEvents(copies,vector){
  const entries=eventEntries({objects:copies});
  const oldIds=entries.map(({rule})=>rule.eventId);
  for(const {rule} of entries){delete rule.eventId;delete rule.eventName}
  if(vector)eventSequence=ensureEventIds({eventSequence,sceneRules,playerRules,objects,vector});
  else identifyEvents();
  const ids=new Map(entries.map(({rule},i)=>[oldIds[i],rule.eventId]));
  for(const {rule} of entries)if(rule.graph){
    const {next,no}=rule.graph;
    if(rule.graph.inputs)rule.graph.inputs=Object.fromEntries(Object.entries(rule.graph.inputs).map(([key,id])=>[key,ids.get(id)??id]));
    rule.graph={...rule.graph,input:ids.get(rule.graph.input)??rule.graph.input,x:rule.graph.x+32,y:rule.graph.y+32,next:ids.get(next)??next,no:ids.get(no)??no};
  }
  for(const {rule} of entries)if(rule.actions)rule.actions=rule.actions.map(action=>
    action.action==='chainEvent'&&ids.has(action.eventId)?{...action,eventId:ids.get(action.eventId)}:action);
}
function insertKit(kit) {
  const entries = kit.objects;
  const error = entries.some(object=>!catalog.has(object.assetId)) ? 'Este conjunto contém peças indisponíveis.'
    : objects.length+entries.length>240 ? 'O conjunto ultrapassa o limite de 240 objetos.'
    : pointLights.size+entries.filter(object=>object.components?.light).length>12 ? 'O conjunto ultrapassa o limite de 12 luzes locais.'
    : '';
  if (error) { $('kit-status').textContent = error; return; }
  const ids = new Map(entries.map(object=>[object.id,T.MathUtils.generateUUID().toLowerCase()]));
  const groupId = entries.length>1 ? T.MathUtils.generateUUID().toLowerCase() : undefined;
  const originBounds = new T.Box3().setFromPoints(entries.map(({x,y,z})=>new T.Vector3(x,y,z)));
  const center = originBounds.getCenter(new T.Vector3());
  const offset = controls.target.clone().sub(center);
  offset.y = -originBounds.min.y;
  const snap = snapsToGrid(entries);
  for (const axis of ['x','z']) offset[axis] = snapPosition(offset[axis],snap);
  offset.clamp(positionMin.clone().sub(originBounds.min),positionMax.clone().sub(originBounds.max));
  editScene(()=>{
    const copies = entries.map(original=>{
      const copy = {...original,triggerEvent:original.triggerEvent?{...original.triggerEvent}:undefined,id:ids.get(original.id),groupId,groupName:groupId ? kit.name : undefined,
        x:original.x+offset.x,y:original.y+offset.y,z:original.z+offset.z,eventRules:copyEventRules(original,ids)};
      return add(copy.assetId,copy.x,copy.z,copy.y,copy);
    });
    relinkCopiedEvents(copies);
    setSelection(copies);
  });
  kitDialog.close();
  status('Conjunto inserido: '+kit.name+'.');
}

function duplicateSelected() {
  if (pointLights.size+selection.filter(object=>object.components?.light).length>12) return status('Use até 12 luzes locais por cena.');
  if (objects.length+selection.length>240) return status('Não há espaço para duplicar a seleção (limite de 240 objetos).');
  const step = snapsToGrid(selection) ? 1 : .01;
  const distance = Math.ceil((bounds.max.x-bounds.min.x+.25)/step)*step;
  const right = positionMax.x-Math.max(...selection.map(object=>object.x));
  const left = Math.min(...selection.map(object=>object.x))-positionMin.x;
  const offset = right>=distance || right>=left ? Math.min(distance,right) : -Math.min(distance,left);
  if (offset===0) return status('Não há espaço ao lado da seleção para duplicá-la.');
  const copiedGroups = new Map();
  const copiedIds = new Map(selection.map(object=>[object.id,T.MathUtils.generateUUID().toLowerCase()]));
  sceneScripts=sceneScripts.map(s=>({...s,bindings:[...s.bindings,
    ...s.bindings.filter(b=>copiedIds.has(b.target)).map(b=>({...b,target:copiedIds.get(b.target)}))]}));
  const copies = selection.map(original=>{
    const x = T.MathUtils.clamp(original.x+offset,positionMin.x,positionMax.x);
    const copy = {...original,triggerEvent:original.triggerEvent?{...original.triggerEvent}:undefined,id:copiedIds.get(original.id),x};
    if (original.eventRules) copy.eventRules = copyEventRules(original,copiedIds);
    if (original.groupId) {
      if (!copiedGroups.has(original.groupId)) {
        copiedGroups.set(original.groupId,T.MathUtils.generateUUID().toLowerCase());
      }
      copy.groupId = copiedGroups.get(original.groupId);
    }
    return add(original.assetId,x,original.z,original.y,copy);
  });
  relinkCopiedEvents(copies);
  setSelection(copies);
  status(copies.length===1 ? 'Peça duplicada.' : copies.length+' peças duplicadas.');
}
function fireInputRule(key) {
  if (!health || won) return;
  const matchesKey = rule=>rule.event==='keyPressed' && (rule.inputKey ?? 'q')===key;
  const hasPlayerRule = playerRules.some(matchesKey);
  const mesh = !driving && !roomCar && nearbyInteraction(object=>object.eventRules?.some(matchesKey));
  if (roomId) {
    if (hasPlayerRule || mesh) multiplayer?.sendAction({type:'eventKey',key});
  } else {
    if (hasPlayerRule) encounters.playerEvent('keyPressed',undefined,key);
    if (mesh && health && !won) {
      const object = mesh.userData.object;
      encounters.objectEvent('keyPressed',object,object.behavior==='door' ? open=>changeDoor(mesh,open,false) : undefined,
        undefined,undefined,undefined,undefined,key);
    }
  }
}

function requestPlayerJump() {
  if (!driving && !roomCar && !swimming) jumpRequested = true;
}

window.addEventListener('keydown',event=>{
  const key = event.key.toLowerCase();
  if (previewingScene) {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
        document.querySelector('dialog[open]') || event.target.matches?.('input,textarea,select,[contenteditable]') || !previewKeys.has(key)) return;
    event.preventDefault();
    if (key==='r') resetPreviewNavigation();
    else keys.add(key);
    return;
  }
  const editorShortcut = !playing && !shared && !vectorEditor.isActive() && !event.isComposing && event.ctrlKey &&
    !event.altKey && !event.metaKey && !document.querySelector('dialog[open]');
  if (editorShortcut && key==='g' && (event.shiftKey
    ? selection.some(object=>object.groupId)
    : selection.length>1)) {
    event.preventDefault();
    if (!event.repeat) editScene(event.shiftKey ? ungroupSelection : groupSelection);
    return;
  }
  if (editorShortcut && !event.shiftKey && key==='d' && selection.length) {
    event.preventDefault();
    if (!event.repeat) editScene(duplicateSelected);
    return;
  }
  if (editorShortcut && !event.shiftKey && (key==='z' || key==='y') &&
      !event.target.matches?.('textarea,input:not([type=number]),[contenteditable=true]')) {
    event.preventDefault();
    if (!event.repeat) replayEdit(key==='y');
    return;
  }
  if (!playing && !shared && !vectorEditor.isActive() && selection.length && key==='delete' &&
      !document.querySelector('dialog[open]') && !event.target.matches?.('input,textarea,[contenteditable=true]')) {
    event.preventDefault();
    if (!event.repeat) editScene(removeSelected);
    return;
  }
  if(key==='i' && $('inventory-dialog').open){
    event.preventDefault();
    if(!event.repeat)inventoryUI.close();
    return;
  }
  if (document.querySelector('dialog[open]') || !playing || event.target.matches?.('input,textarea,select,[contenteditable]')) return;
  if(!usesPlayer()){
    if(key==='escape'&&!shared)exitPlay();
    else if(!event.ctrlKey&&!event.metaKey&&!event.altKey)scriptKeys.add(key);
    return;
  }
  if(sportGame?.key(event)||amberGame?.key(event)||poolGame?.key(event)){event.preventDefault();return;}
  if (!event.repeat && !event.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey &&
      health && !won && /^[a-z0-9 ]$/.test(key)) {
    fireInputRule(key);
  }
  if(!event.ctrlKey&&!event.metaKey&&!event.altKey)scriptKeys.add(key);
  if(key==='l' && hasFlashlight() && !event.ctrlKey && !event.altKey && !event.metaKey){
    event.preventDefault();
    if(!event.repeat)toggleFlashlight();
    return;
  }
  if (!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ','c','e','f','r','i','k','escape'].includes(key)) return;
  event.preventDefault();
  if (key==='r' && !event.repeat) reset();
  if(key==='i'){if(!event.repeat && hud.inventory!==false)inventoryUI.open();return;}
  if(key==='k'){if(!event.repeat)raceReady();return;}
  if (key==='f') {
    if (!event.repeat) { keys.add(key); usePlayerAttack(); }
    return;
  }
  if (key==='e') {
    if (!event.repeat) interactNearby();
    return;
  }
  if (key==='escape') {
    if (isFirstPerson()) releaseMouseLock();
    else if (!shared) exitPlay();
    return;
  }
  if (key===' ') {
    if (isSoloDriver() || roomDriver || amberGame?.flying) keys.add(key);
    else if (!event.repeat) requestPlayerJump();
    return;
  }
  keys.add(key);
});
const scriptKeys=new Set();
window.addEventListener('blur',()=>scriptKeys.clear());
window.addEventListener('keyup',event=>{scriptKeys.delete(event.key.toLowerCase());keys.delete(event.key.toLowerCase())});
window.addEventListener('blur',()=>{
  keys.clear();
  releaseMouseLock();
  stopCameraDrag();
});
$('play').onclick = ()=>playing && !shared && !viewingDraft ? exitPlay() : enterPlay();

const avatarForm = $('avatar-form');
const avatarDialog = $('avatar-dialog');
let avatarStage, avatarOrbit, previewAvatar, avatarPreviewDirty = false;
let previewAnimation;
for (const button of avatarDialog.querySelectorAll('[data-avatar-animation]')) {
  button.onclick = ()=>{
    previewAnimation = {kind:button.dataset.avatarAnimation,elapsed:0};
  };
}
function animatePreview(dt) {
  if (!previewAnimation) return;
  const {kind} = previewAnimation;
  const time = previewAnimation.elapsed += dt;
  const pose = characterAnimationPose(kind,time);
  if (pose) poseAvatar(previewAvatar,pose);
  else {
    previewAnimation = null;
    poseAvatar(previewAvatar);
  }
}
const accessorySlotKeys = {headAccessory:'head',backAccessory:'back',armAccessory:'arms',legAccessory:'legs'};
const accessoryLabels = new Map();
let draftAccessories = {};
function showDraftAccessories() {
  for (const [slot,caption] of accessoryLabels) {
    const custom = draftAccessories[slot];
    caption.hidden = !custom;
    caption.textContent = custom ? 'Criado: '+custom.name : '';
  }
}
for (const [name,{label,options}] of Object.entries(accessorySlots)) {
  const row = document.createElement('label');
  row.textContent = label;
  const select = document.createElement('select');
  select.name = name;
  select.setAttribute('aria-label',label+' · acessório');
  for (const [id,title] of Object.entries(options)) select.add(new Option(title,id));
  const slot = accessorySlotKeys[name];
  const caption = document.createElement('small');
  caption.hidden = true;
  accessoryLabels.set(slot,caption);
  select.addEventListener('change',()=>{ delete draftAccessories[slot]; showDraftAccessories(); });
  row.append(select,caption);
  $('avatar-accessory-slots').append(row);
}
const proportionOutputs = new Map();
for (const [name,{label,min,max}] of Object.entries(proportions)) {
  const row = document.createElement('label');
  const caption = document.createElement('span');
  caption.textContent = label;
  const input = document.createElement('input');
  Object.assign(input,{type:'range',name,min:String(Math.round(min*100)),max:String(Math.round(max*100)),step:'1',value:'100'});
  input.setAttribute('aria-label',label);
  const output = document.createElement('output');
  const update = ()=>{ output.textContent = input.value+'%'; };
  input.addEventListener('input',update);
  proportionOutputs.set(name,update);
  row.append(caption,input,output);
  $('avatar-proportions').append(row);
  update();
}
function fillAvatarForm(values) {
  draftAccessories = normalizeAccessories(values?.customAccessories);
  showDraftAccessories();
  for (const [name,value] of Object.entries(normalizeAppearance(values))) {
    if (name==='customAccessories') continue;
    const input = avatarForm.elements.namedItem(name);
    if (proportionOutputs.has(name)) {
      input.value = Math.round(value*100);
      proportionOutputs.get(name)();
    } else input.value = value;
  }
  avatarPreviewDirty = true;
}
function avatarFormValues() {
  const values = Object.fromEntries(new FormData(avatarForm));
  for (const name of proportionOutputs.keys()) values[name] = Number(values[name])/100;
  return normalizeAppearance({...values,customAccessories:draftAccessories});
}
const openAccessoryEditor = setupAccessoryEditor({appearance:avatarFormValues,onEquip(slot,model){
  if (model) draftAccessories[slot] = model;
  else delete draftAccessories[slot];
  showDraftAccessories();
  avatarPreviewDirty = true;
}});
$('open-accessory-editor').onclick = openAccessoryEditor;
function showCharacterEditor(values,name='') {
  keys.clear();
  releaseMouseLock();
  stopCameraDrag();
  jumpRequested = false;
  fillAvatarForm(values);
  $('catalog-character-name').value = name;
  $('catalog-character-status').textContent = '';
  previewAnimation = null;
  avatarDialog.showModal();
  if (!avatarStage) {
    avatarStage = setup($('avatar-preview'));
    avatarStage.scene.background.set('#353e60');
    const pedestal = new T.Mesh(new T.CylinderGeometry(.67,.77,.14,32),new T.MeshStandardMaterial({color:'#495878'}));
    pedestal.position.y = -.68;
    avatarStage.scene.add(pedestal);
    avatarStage.camera.position.set(1.4,.75,2.7);
    avatarOrbit = new OrbitControls(avatarStage.camera,avatarStage.renderer.domElement);
    avatarOrbit.target.set(0,.05,0);
    avatarOrbit.enablePan = false;
    avatarOrbit.enableDamping = true;
    avatarOrbit.minDistance = 1.65;
    avatarOrbit.maxDistance = 4;
    avatarOrbit.maxPolarAngle = Math.PI*.58;
    avatarOrbit.update();
  }
  avatarStage.resize();
}
$('open-avatar').onclick = ()=>showCharacterEditor(appearance);
$('edit-scene-character').onclick = ()=>{
  const asset = catalog.get(selection[0]?.assetId);
  if (asset?.prefab==='character') showCharacterEditor(asset.appearance ?? defaultAppearance,asset.appearance ? asset.name : '');
};
$('save-catalog-character').onclick = async ()=>{
  const input = $('catalog-character-name');
  const message = $('catalog-character-status');
  const button = $('save-catalog-character');
  const name = input.value.trim();
  if (!name) { message.textContent = 'Digite um nome para o personagem.'; input.focus(); return; }
  button.disabled = true;
  try {
    const item = await api('catalog/characters',{name,appearance:avatarFormValues()});
    catalog.set(item.id,item);
    renderCatalog();
    showSceneLook();
    message.textContent = 'Salvo no Catálogo de personagens.';
  } catch(error) { message.textContent = error.message; }
  finally { button.disabled = false; }
};
$('close-avatar').onclick = ()=>avatarDialog.close();
$('reset-avatar').onclick = ()=>fillAvatarForm(defaultAppearance);
avatarForm.oninput = ()=>{ avatarPreviewDirty = true; };
function applyAppearance(value) {
  appearance = value;
  disposeAvatar(avatarModel);
  avatarModel = makeAvatar(playing && playerSettings.modelRig ? defaultAppearance : playing && playerSettings.appearance ? playerSettings.appearance : appearance);
  if(playing && playerSettings.modelRig){
    const spawn=objects.find(o=>o.behavior==='spawn'&&!isChaseTarget(o));
    bindModel(avatarModel,catalog.get(spawn?.assetId)?.parts,playerSettings.modelRig);
  }
  avatarModel.traverse(node=>{if(node.isMesh)node.castShadow=true;});
  setAvatarWeapon(avatarModel,playerProgress.weapon);
  poseAvatar(avatarModel,playerPose);
  avatar.add(avatarModel);
  updateFlashlightHUD();
}
avatarForm.onsubmit = async event=>{
  event.preventDefault();
  const submit = avatarForm.querySelector('[type=submit]');
  if (submit.disabled) return;
  submit.disabled = true;
  try {
    const value = avatarFormValues();
    if (account) {
      const {avatar} = await api('account/avatar',value,{method:'PUT'});
      account.avatar = avatar;
      applyAppearance(avatar);
      status('Personagem salvo na sua conta.');
    } else {
      saveAppearance(value);
      applyAppearance(value);
      status('Personagem salvo neste navegador.');
    }
    avatarDialog.close();
  } catch (error) {
    status(error.message || 'Não foi possível salvar o personagem.');
  } finally {
    submit.disabled = false;
  }
};
$('search').oninput = renderCatalog;
const generatedEditor=setupGeneratedEditor({setup,makeItem,disposeItem});
const modelerDialog=$('modeler-dialog');
let editingCatalogItem;
function openGeneratedCopy(item){
  if(loading || saving)return;
  $('modeler-title').textContent='Editar modelo do catálogo';
  editingCatalogItem=item;
  $('modeler-status').textContent=item.canArchive?'Salvar alterações atualiza o item nas cenas que já o usam.':'';
  $('save-copy-item').hidden=!item.canArchive;
  $('save-copy-item').disabled=false;
  $('save-item').textContent=item.canArchive?'Salvar alterações':'Salvar como novo item';
  $('save-item').disabled=false;
  modelerDialog.showModal();
  generatedEditor.open(item);
}
$('open-modeler').onclick = ()=>{
  if(loading || saving)return;
  editingCatalogItem=undefined;
  $('save-copy-item').hidden=true;
  $('modeler-title').textContent='Modelador 3D';
  $('modeler-status').textContent='';
  $('save-item').textContent='Salvar no catálogo';
  $('save-item').disabled=false;
  modelerDialog.showModal();
  generatedEditor.open({name:'',parts:[{shape:'box',color:'#8abce6',x:0,y:.5,z:0,w:1,h:1,d:1,rx:0,ry:0,rz:0}]});
};
$('close-modeler').onclick = ()=>modelerDialog.close();
modelerDialog.addEventListener('close',()=>generatedEditor.clear());
async function saveGeneratedItem(update){
  const data=generatedEditor.data();
  if (!data || loading || saving) return;
  if(!$('generated-name').reportValidity() || !data.name){
    $('modeler-status').textContent='Digite um nome para salvar o modelo.';
    return;
  }
  saving=true;
  $('save-item').disabled=true;
  $('save-copy-item').disabled=true;
  try {
    const item=update ? await api('catalog/'+encodeURIComponent(editingCatalogItem.id),
      {...data,revision:editingCatalogItem.revision ?? 0},{method:'PUT'}) : await api('catalog',data);
    const changed=applyCatalogItem(item);
    $('search').value='';
    renderCatalog();
    if(changed)renderSceneObjects();
    modelerDialog.close();
    status(update?item.name+' foi atualizado no catálogo.':item.name+' está disponível no catálogo compartilhado.');
  } catch(error) {
    $('modeler-status').textContent=error.message;
    $('save-item').disabled=false;
  } finally {
    saving=false;
    $('save-copy-item').disabled=false;
  }
}
$('save-item').onclick=()=>saveGeneratedItem(Boolean(editingCatalogItem?.canArchive));
$('save-copy-item').onclick=()=>saveGeneratedItem(false);
function setPlayerPose(pose={}) {
  playerPose = {...idlePose,...pose,headPitch:isFirstPerson() && deathTime===null ? firstPersonPitch : 0};
  setAvatarWeapon(avatarModel,playerProgress.weapon);
  const now = performance.now();
  const punch = !pose.death && actionPose('punch',(now-playerPunchTime)/1000);
  const attack = punch || (!pose.death && actionPose('shoot',.29+(now-shotTime)/1000));
  fist.visible = playing && isFirstPerson() && Boolean(punch);
  if (fist.visible) {
    const reach = Math.max(0,-punch.action.frontArm/1.56);
    fist.position.set(.26-.17*reach,-.28+.17*reach,-.28-.26*reach);
    fist.material.color.set(appearance.skin);
  }
  const finalPose={...playerPose,...(attack || {})};
  poseAvatar(avatarModel,finalPose);
  avatarModel.userData.motion?.pose(avatarModel,finalPose);
}
function sharedRoomObject(object) {
  return !isChaseTarget(object);
}
function applySharedWorld(state) {
  for (const change of state.properties ?? []) {
    const key=change.target+':'+change.property;
    if (runtimeRoomProperties.get(key)===change.value) continue;
    if (changeRuntimeProperty(change,true)) runtimeRoomProperties.set(key,change.value);
  }
  accessoryLightOverrides=new Map(state.accessoryLightOverrides ?? []);
  if(state.disabledLights && state.disabledParticles){
    disabledEffects={light:new Set(state.disabledLights),particles:new Set(state.disabledParticles)};
  }
  const doors = new Set(state.doors);
  const pickups = new Set(state.collected);
  const disabled = new Set(state.disabled);
  const consumed = new Set(state.consumed);
  consumedHealing.clear();
  for (const id of consumed) consumedHealing.add(id);
  for (const object of objects) {
    const mesh = meshes.get(object.id);
    if (disabled.has(object.id)) disabledObjectIds.add(object.id);
    else disabledObjectIds.delete(object.id);
    if (!isEncounterMarker(object)) {
      const pickedUp = pickups.has(object.id);
      mesh.visible = !disabled.has(object.id) && !consumed.has(object.id) &&
        (!pickedUp || Boolean(object.components?.healOnTouch));
    }
    if (!sharedRoomObject(object)) continue;
    if (object.behavior==='door' && Boolean(mesh.userData.doorOpen)!==doors.has(object.id)) {
      mesh.userData.doorOpen = doors.has(object.id);
      syncMesh(object);
    }
    if (object.behavior==='collect') {
      if (pickups.has(object.id)) collected.add(object.id);
      else collected.delete(object.id);
    }
  }
  for (const object of drawingObjects()) {
    if (disabled.has(object.id)) disabledObjectIds.add(object.id);
    else disabledObjectIds.delete(object.id);
  }
  score();
  updateDoorHint();
}
function updateRemoteChasers(dt) {
  const visible = new Map(roomActors.filter(state=>!consumedHealing.has(state.id) && !collected.has(state.id))
    .map(state=>[state.id,state]));
  for (const [id,actor] of remoteChasers) {
    if (visible.has(id)) continue;
    actor.release();
    remoteChasers.delete(id);
  }
  const smoothing = 1-Math.exp(-dt*17);
  for (const [id,state] of visible) {
    let actor = remoteChasers.get(id);
    if (!actor) {
      const object = meshes.get(id)?.userData.object;
      if (!object || !isChaseTarget(object)) continue;
      actor = activateChaser(object);
      remoteChasers.set(id,actor);
      actor.move(state.position[0],state.position[2],state.yaw,state.stride,state.running,state.position[1],state.moving);
      continue;
    }
    const [x,y,z] = state.position;
    actor.move(T.MathUtils.lerp(actor.position.x,x,smoothing),
      T.MathUtils.lerp(actor.position.z,z,smoothing),state.yaw,state.stride,state.running,
      T.MathUtils.lerp(actor.position.y,y,smoothing),state.moving);
  }
}
function showDuel(next){
  const {phase,number,round,spawn,seconds,alive,winner,late,victories}=next;
  if(!duel || duel.round!==round){
    const [x,z]=spawn;
    avatar.position.set(x,.615,z);
    playCameraYaw=Math.atan2(x,z);
    firstPersonPitch=0;
    velocity=0;grounded=true;jumping=false;jumpRequested=false;
    deathTime=null;halfHeight=standingHalfHeight;crouchPose=0;
    setPlayerPose();
    updateAvatarBox();
    keys.clear();
    automaticMousePress=null;
    shotVisuals.clear();
    $('score').hidden=true;
  }
  duel=next;
  scriptHud.set('rodada',round);
  scriptHud.set('vivos',alive);
  scriptHud.set('duelo','JOGADOR '+(number+1)+'    /    '+victories+' VIT.');
  const banner=$('duel-status');
  const title=phase==='waiting'?'Aguardando adversários':
    phase==='countdown'?'Início em '+seconds:
    phase==='finished'?(winner===null?'Empate':winner===number&&!late?'Vitória!':'Jogador '+(winner+1)+' venceu'):
    late?'Partida em andamento':!health?'Eliminado':'';
  banner.hidden=!title;
  banner.dataset.phase=phase;
  banner.firstElementChild.textContent=title;
  banner.lastElementChild.textContent=phase==='waiting'?'Use ⋯ para copiar o link da sala':
    phase==='finished'?'Próxima rodada em '+seconds+' s':
    phase==='countdown'?'Vence o último sobrevivente':'Aguarde a próxima rodada';
}
function applyRoomSelf(state) {
  if(state)amberGame?.sync(state.amber,state.amberError);else amberGame?.disconnect();
  sportGame?.sync(state?.tennis??state?.football??state?.basketball);
  poolGame?.sync(state?.pool);
  if (!state) {
    clearVehicles();
    roomRespawns = 0;
    awaitingRoomRespawn = false;
    playerProgress = createPlayerProgress(null,hud.objectivesAtStart!==false);
    renderPlayerProgress();
    return;
  }
  if (awaitingRoomRespawn && state.respawns<=roomRespawns) return;
  roomRespawns = state.respawns;
  awaitingRoomRespawn = false;
  if(roomCar!==state.car || roomSeat!==state.seat){
    roomCar=state.car;
    roomSeat=state.seat;
    roomDriver=state.driver;
    if(roomCar){
      const car=roomVehicles.get(roomCar);
      if(car)playCameraYaw=car.yaw+Math.PI;
      jumpRequested=false;
    }else{
      if(state.exit)avatar.position.fromArray(state.exit);
      velocity=0;
      $('vehicle-hud').hidden=true;instruments.hide();
    }
  }
  roomRace=state.race;
  renderRace(roomRace);
  const progress = state.progress;
  if (progress) {
    playerProgress = {...progress,items:new Map(progress.items)};
    renderPlayerProgress();
  }
  setCheckpoint(state.checkpoint);
  if (health>state.health && state.health>0)hitUntil.set(avatar,performance.now()+350);
  if (health!==state.health) setHealth(state.health);
  if(state.duel){
    showDuel(state.duel);
    if(!state.health && deathTime===null)deathTime=0;
  }else if (!state.health && deathTime===null) beginDeath('Você ficou sem vida.');
  if (won!==state.won) {
    won = state.won;
    score();
  }
}
function joinRoom() {
  if (!roomWorld || !roomId || multiplayer) return;
  clearVehicles();
  resetPaths();
  encounters.reset();
  multiplayer = connectRoom({
    scene,usesPlayer:()=>!sportGame&&usesPlayer(),world:roomWorld,room:roomId,onNetwork:scriptHost.network,
    localState:()=>({position:avatar.position.toArray(),yaw:Math.atan2(Math.sin(avatar.rotation.y),Math.cos(avatar.rotation.y)),pose:playerPose,appearance,
      vehicleInput:roomDriver ? vehicleInput() : undefined}),
    setStatus:text=>{ sportGame?.connection(text);amberGame?.connection(text);poolGame?.connection(text); $('room-status').textContent = text; },
    setActors:actors=>{ roomActors = actors; },
    setDrops:syncInventoryDrops,
    setDialogue:presentation=>dialoguePlayer.show(presentation),
    setVehicles:states=>{roomVehicles=new Map(states.map(state=>[state.id,state]));},
    setPathTime:time=>{
      if(Number.isFinite(time)){roomPathTime={time,received:performance.now()};}
      else if(roomPathTime){resetPaths();}
    },
    setSelf:applyRoomSelf,onEffect:presentEventEffect,
    setScene:(id,position,transition)=>{
      if(!projectScenes.has(id) || (!transition && id===activeSceneId))return;
      roomActors=[];
      roomVehicles.clear();
      updateRemoteChasers(0);
      multiplayerWorld=undefined;
      awaitingRoomRespawn=false;
      roomRespawns=0;
      mountGameScene(id,{position,server:true});
    },
    setWorld:state=>{
      multiplayerWorld = state;
      applySharedWorld(state);
    }
  });
}
function disconnectRoom() {
  multiplayer?.close();
  multiplayer = undefined;
  multiplayerWorld = undefined;
  roomActors = [];
  roomVehicles.clear();
  syncInventoryDrops([]);
  clearVehicles();
  updateRemoteChasers(0);
}
function updateRoomMenu(){
  $('room-menu').hidden=!roomWorld;
  $('open-room').hidden=Boolean(roomId);
  $('room-invite').hidden=!roomId;
  $('room-feedback').textContent='';
  $('room-url').value=roomId ? location.href : '';
}
$('open-room').onclick = ()=>{
  releaseMouseLock();
  keys.clear();
  if (!roomId) {
    restoreRuntimeProperties();
    roomId = T.MathUtils.generateUUID().toLowerCase();
    const address = new URL(location.href);
    if(exampleKey==='porto' && playExample){
      address.searchParams.set('arena','1');
      location.replace(address);
      return;
    }
    address.searchParams.set('sala',roomId);
    history.replaceState(null,'',address);
    if(poolGame||amberGame||sportGame)reset(false,true);
  }
  if(!multiplayer)scriptHost.start(roomId);
  joinRoom();
  updateRoomMenu();
};

$('copy-room').onclick = async ()=>{
  $('room-url').select();
  try { await navigator.clipboard.writeText($('room-url').value); $('room-feedback').textContent='Convite copiado.'; }
  catch { $('room-feedback').textContent='O link está selecionado para copiar.'; }
};
$('leave-room').onclick = ()=>{
  if(portMatch){
    const url=new URL(location.href);
    url.searchParams.delete('sala');
    location.replace(url);
    return;
  }
  disconnectRoom();
  roomId = null;
  reset();
  const address = new URL(location.href);
  address.searchParams.delete('sala');
  history.replaceState(null,'',address);
  updateRoomMenu();
};
window.addEventListener('pagehide',disconnectRoom);
window.addEventListener('pageshow',event=>{ if (event.persisted) joinRoom(); });

function sceneData() {
  const entries=[...projectScenes];
  const dataFor=(id,entry)=>id===activeSceneId && (!playing || projectScenes.size===1) ? currentSceneData(true) : entry.data;
  const first=entries[0][1];
  const result={title:$('title').value.trim(),...dataFor('initial',first)};
  if(badgeCatalog)result.achievements=badgeCatalog;
  if(first.name!=='Cena inicial' || entries.length>1)result.firstSceneName=first.name;
  if(startSceneId!=='initial')result.startScene=startSceneId;
  if(entries.length>1)result.scenes=entries.slice(1).map(([id,entry])=>({...dataFor(id,entry),id,name:entry.name}));
  return result;
}
function projectChanged() {
  graph.refresh();
  lastProjectEdit = performance.now();
  window.dispatchEvent(new Event('mundo:project-changed'));
  scheduleAutosave();
}
function scheduleAutosave() {
  if(inviteToken)return;
  if(localGarden)return;
  clearTimeout(autosaveTimer);
  if (lastProjectEdit===undefined || savedScene===undefined || !account || playing || shared || viewingDraft || publishing) return;
  autosaveTimer = setTimeout(autosave,Math.max(0,autosaveDelay-(performance.now()-lastProjectEdit)));
}
async function autosave() {
  const editTime = lastProjectEdit;
  await draftWrite;
  if (editTime!==lastProjectEdit || !account || playing || shared || viewingDraft || publishing) return;
  if (performance.now()-lastProjectEdit<autosaveDelay) {
    scheduleAutosave();
    return;
  }
  if (objectDrag || terrainTool.isSculpting()) {
    autosaveTimer = setTimeout(autosave,autosaveDelay);
    return;
  }
  const scene = sceneData();
  const snapshot = JSON.stringify(scene);
  if (!scene.title || snapshot===savedScene) return;
  try {
    await queueDraftSave(JSON.parse(snapshot));
    if (editTime===lastProjectEdit) status('Projeto salvo automaticamente.');
  } catch (error) {
    status(error.message || 'Não foi possível salvar automaticamente.');
  }
}
$('title').addEventListener('input',projectChanged);
function queueDraftSave(scene) {
  const owner = account?.id;
  const save = draftWrite.then(()=>{
    if (!account || account.id!==owner) throw new Error('Entre na sua conta para salvar o projeto.');
    return saveProjectDraft(scene);
  });
  draftWrite = save.catch(()=>{});
  return save;
}
async function saveProjectDraft(scene) {
  if (!account) throw new Error('Entre na sua conta para salvar o projeto.');
  if (collaborationPath) {
    const result = await api(collaborationPath,{scene,revision:draftRevision,token:inviteToken??undefined},{method:'PUT'});
    if(inviteToken){
      inviteToken=null;
      const own=result.owner===account.id;
      if(own){
        accountDraftId=result.id;
        collaborationPath=null;
        $('publish').hidden=false;
        $('publish').disabled=false;
      }else collaborationPath='account/shared-drafts/'+result.owner+'/'+result.id;
      history.replaceState(null,'','/?'+new URLSearchParams(own?{contaProjeto:result.id}:{colaboracao:result.id,dono:result.owner}));
    }
    draftRevision = result.revision;
  } else {
    const id = accountDraftId ?? T.MathUtils.generateUUID().toLowerCase();
    const link = publication?.version ? {id:publication.id,key:publication.key} : undefined;
    const result = await api('account/drafts/'+id,{scene,publication:link,revision:draftRevision},{method:'PUT'});
    draftRevision = result.revision;
    if (result.publication) publication = {id:result.publication.id,version:publication.version};
    accountDraftId = id;
    draftId = null;
    history.replaceState(null,'','/?'+new URLSearchParams({contaProjeto:id}));
  }
  savedScene = JSON.stringify(scene);
}
function updatePublicationLabel() {
  $('publish-here').textContent = publication?.version ? 'Atualizar publicação' : 'Publicar aqui';
}
setupProjectDialogs(api,()=>account,shared||viewingDraft?null:sceneData);
const updateModeration = setupModerationUI({api,world:shared,account:()=>account});
const renderAccount = setupAccountUI({
  api,current:()=>account,
  onOpen:()=>{ releaseMouseLock(); keys.clear(); },
  onLogin:async (user,registered)=>{
    account = user;
    updateModeration();
    if (registered && !account.avatar) {
      try { account.avatar = (await api('account/avatar',appearance,{method:'PUT'})).avatar; } catch {}
    }
    applyAppearance(account.avatar ?? defaultAppearance);
    if(inviteToken && saveAfterLogin){
      saveAfterLogin=false;
      $('save-draft').click();
    }else if ((accountDraftId || collaborationPath) && savedScene===undefined) location.reload();
    else {
      scheduleAutosave();
      status('Você entrou na sua conta.');
    }
  },
  onLogout:()=>{
    account = null;
    clearTimeout(autosaveTimer);
    updateModeration();
    applyAppearance(readAppearance());
    if (accountDraftId || collaborationPath) location.assign('/?novo=1');
    else status('Você saiu da conta.');
  }
});
$('account-dialog').addEventListener('close',()=>{saveAfterLogin=false});
$('save-draft').onclick = async ()=>{
  if(localGarden){
    finishDrag();
    try{
      const data=sceneData();
      await gardenModule.saveGarden(data);
      savedScene=JSON.stringify(data);
      status('Jardim salvo neste navegador.');
    }catch{status('Não foi possível salvar o jardim neste navegador.')}
    return;
  }
  if (!account) {
    saveAfterLogin=!!inviteToken;
    $('open-account').click();
    status('Entre na sua conta para salvar ou publicar o projeto.');
    return;
  }
  finishDrag();
  const scene = sceneData();
  if (!scene.title) {
    status('Digite um nome para salvar seu projeto.');
    $('title').focus();
    return;
  }
  try {
    $('save-draft').disabled=true;
    await queueDraftSave(JSON.parse(JSON.stringify(scene)));
    status(collaborationPath ? 'Rascunho compartilhado salvo.' : 'Rascunho salvo na sua conta.');
  } catch (error) {
    status(error.message || 'Não foi possível salvar o rascunho.');
  } finally {
    $('save-draft').disabled=false;
  }
};
window.addEventListener('beforeunload',event=>{
  if (shared || savedScene===undefined || savedScene===JSON.stringify(sceneData())) return;
  event.preventDefault();
  event.returnValue = true;
});
const publishPage = $('publish-page');
const publishStatus = $('publish-page-status');
$('publish').onclick = ()=>{
  if(localGarden)return;
  if (collaborationPath) return;
  finishDrag();
  keys.clear();
  releaseMouseLock();
  publishStatus.textContent = '';
  updatePublicationLabel();
  publishPage.showModal();
};
$('close-publish-page').onclick = ()=>publishPage.close();
$('publish-here').onclick = async ()=>{
  publishStatus.textContent = '';
  if (!account) {
    $('open-account').click();
    publishStatus.textContent = 'Entre na sua conta para publicar o projeto.';
    return;
  }
  if (collaborationPath) return;
  $('publish-here').disabled=true;
  publishing = true;
  try {
    finishDrag();
    const scene = JSON.parse(JSON.stringify(sceneData()));
    if (!scene.title) {
      publishPage.close();
      status('Digite um nome para publicar seu projeto.');
      $('title').focus();
      return;
    }
    publication ??= {id:T.MathUtils.generateUUID().toLowerCase(),version:0};
    await queueDraftSave(scene);
    const published = await api('publications/'+publication.id,{scene,version:publication.version},
      {method:'PUT',headers:publication.key ? {Authorization:'Bearer '+publication.key} : {}});
    publication = {...publication,version:published.version};
    await queueDraftSave(scene);
    updatePublicationLabel();
    $('share-url').value=new URL('?projeto='+publication.id,location.href).href;
    $('share-dialog').showModal();
  } catch(error) {
    publishStatus.textContent = error.message;
  } finally {
    $('publish-here').disabled=false;
    publishing = false;
    scheduleAutosave();
  }
};
async function downloadGameExport(format,button) {
  button.disabled = true;
  publishStatus.textContent = 'Preparando o pacote…';
  try {
    const scene = sceneData();
    if (!scene.title) throw new Error('Digite um nome para exportar seu projeto.');
    const response = await fetch('/api/exports/'+format,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(scene)
    });
    if (!response.ok) {
      const error = await response.json().catch(()=>({}));
      throw new Error(error.error ?? 'Não foi possível exportar o jogo.');
    }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    const filename = scene.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    link.href = url;
    link.download = (filename || 'miau-engine')+'-'+(format==='windows' || format==='linux' ? format+'-x64' : format)+'.zip';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    publishStatus.textContent = format==='html5'
      ? 'ZIP pronto. Extraia os arquivos e envie para a pasta do seu site.'
      : 'ZIP pronto. Extraia todos os arquivos e abra o jogo pelo arquivo com o nome dele.';
  } catch (error) {
    publishStatus.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}
$('choose-mac-export').onclick = ()=>{
  const options = $('mac-export-options');
  options.hidden = !options.hidden;
  $('choose-mac-export').setAttribute('aria-expanded',String(!options.hidden));
};
for (const format of ['html5','windows','linux','mac-arm64','mac-x64']) {
  const button = $('export-'+format);
  button.onclick = ()=>downloadGameExport(format,button);
}
const consolePublish = {
  xbox:{
    platform:'Xbox Series X',program:'ID@Xbox',
    url:'https://learn.microsoft.com/en-us/xbox/game-publishing/publishing-processes/managed-creators/overview'
  },
  switch:{
    platform:'Nintendo Switch 2',program:'Nintendo Developer Portal',
    url:'https://developer.nintendo.com/home/developing-for-switch2'
  },
  ps5:{
    platform:'PlayStation 5',program:'PlayStation Partners',
    url:'https://partners.playstation.net/'
  }
};
for (const button of publishPage.querySelectorAll('button[data-console]')) {
  button.onclick = ()=>{
    const {platform,program,url} = consolePublish[button.dataset.console];
    $('console-publish-heading').textContent = translate('Publicar no {platform}').replace('{platform}',platform);
    $('console-publish-requirement').textContent =
      translate('Para publicar no {platform}, cadastre-se pelo {program} e siga as etapas de aprovação da plataforma.').replace('{platform}',platform).replace('{program}',program);
    $('console-partner-program').href = url;
    $('console-publish-info').showModal();
  };
}
$('close-share').onclick = ()=>$('share-dialog').close();
$('copy').onclick = async ()=>{
  $('share-url').select();
  try { await navigator.clipboard.writeText($('share-url').value); status('Link copiado.'); }
  catch { $('room-feedback').textContent='O link está selecionado para copiar.'; }
};
setupBadges({scene:sceneData,change:items=>editScene(()=>setCatalog(items)),world:html5Game?null:shared,
  demo:shared?null:exampleKey,account:()=>account,offline:html5Game});
const gameOptions = $('game-exit-menu');
$('open-game-exit').onclick=()=>openGameOptions();
function openGameOptions(fromController=false) {
  releaseMouseLock();
  stopCameraDrag();
  keys.clear();
  $('restart-gamepad').hidden = portMatch || (!fromController && !touchInput.visible);
  $('leave-test-gamepad').hidden = Boolean(shared) || playExample || viewingDraft;
  $('leave-game').hidden = (!shared && !playExample) || html5Game;
  updateRoomMenu();
  gameOptions.showModal();
}
$('restart-gamepad').onclick = ()=>{
  gameOptions.close();
  reset();
};
$('leave-test-gamepad').onclick = ()=>{
  gameOptions.close();
  exitPlay();
};

function updateGamepad(dt,dialog) {
  const active=playing && !document.hidden && document.hasFocus();
  const pad=gamepad.sample(active);
  const touchActive=active && !dialog && usesPlayer() && touchInput.available;
  const frame=touchInput.sample(touchActive,Boolean(driving || roomCar),
    hud.inventory!==false,touchActive && hasFlashlight(),playerSettings.camera==='both' && !isPlatformCamera()) ?? pad;
  gamepadFrame = dialog ? null : frame;
  if(sportGame&&!dialog&&!frame?.justPressed.menu){sportGame.pad(frame);return}
  if (!frame) return;
  const {held,justPressed,lookX,lookY} = frame;
  if (dialog) {
    if (['engine-about','badges-dialog','game-exit-menu','inventory-dialog','dialogue-player'].includes(dialog.id)) navigateGameDialog(dialog,justPressed);
    return;
  }
  if (justPressed.menu) {
    openGameOptions(true);
    gamepadFrame = null;
    return;
  }
  if(!usesPlayer())return;
  if (!isPlatformCamera() && !elevated()) {
    if (justPressed.camera && playerSettings.camera==='both') {
      zoomPlayCamera(isFirstPerson() ? defaultCameraDistance/minCameraDistance : 0);
    }
    if (lookX || lookY) {
      playCameraYaw -= lookX*(frame.touch ? .007 : 2.75*dt);
      if (isFirstPerson()) firstPersonPitch = T.MathUtils.clamp(firstPersonPitch+lookY*(frame.touch ? .006 : 2.25*dt),-1.35,1.35);
      else playCameraPitch = T.MathUtils.clamp(playCameraPitch+lookY*(frame.touch ? .006 : 1.8*dt),.15,1.23);
      followAvatar(0);
    }
  }
  if(frame.touch){
    for(const key of Object.keys(justPressed))if(key.startsWith('key:'))fireInputRule(key.slice(4));
  }
  if (justPressed.jump) { fireInputRule(' '); requestPlayerJump(); }
  if (justPressed.interact) {
    const key = !driving && !roomCar && !nearbyInventoryDrop()
      ? contextualInteractionKey(nearbyInteraction()) : undefined;
    fireInputRule(key ?? 'e');
    if (key===undefined || key==='e') interactNearby();
    if (document.querySelector('dialog[open]')) return;
  }
  if (justPressed.inventory && hud.inventory!==false) {
    inventoryUI.open();
    return;
  }
  if (justPressed.up && hasFlashlight()) toggleFlashlight();
  if (justPressed.down) raceReady();
  if (justPressed.attack && !driving && !roomCar) {
    unlockEventAudio();
    fireInputRule('f');
    usePlayerAttack();
  } else if (held.attack && !driving && !roomCar && weaponById(playerProgress.weapon)?.automatic) fireEquippedWeapon();
}
const vectorEditor = setupVectorEditor({
  read:()=>vectorLayout,
  copyRules:(original,copy,layout)=>{
    copy.eventRules=structuredClone(copyEventRules(original,new Map([[original.id,copy.id]])));
    relinkCopiedEvents([copy],layout);
  },
  sceneKey:()=>activeSceneId,
  onViewChange:()=>{ graph.close();setScenePreview(false); finishDrag(); hideCatalogPreview(); },
  onSelectionChange:()=>renderSceneObjects(),
  onEvents:id=>openEventSheet(id,true),
  canOpen:()=>!playing && !shared && !viewingDraft,
  apply:layout=>{
    if(gardenModule)layout=gardenModule.gardenLayout(objects,layout);
    const changed = JSON.stringify(vectorLayout ?? {mode:'hud',elements:[]})!==JSON.stringify(layout);
    if (!changed) return;
    editScene(()=>{ vectorLayout=layout; renderSceneObjects(); });
    status('Interface vetorial aplicada à cena.');
  }
});
$('show-scene-preview').onclick = ()=>{
  if (playing || previewingScene) return;
  vectorEditor.show3D();
  $('show-editor-3d').setAttribute('aria-pressed','false');
  setScenePreview(true);
};
const vectorOverlay = $('vector-game-stage');
const vectorStage = setupVectorStage(vectorOverlay,(action,id,target)=>{
  if(!playing||document.querySelector('dialog[open]'))return;
  if(action==='restart')reset();
  if(action==='uiClick'){
    gardenSession?.hud?.click(id,target);
    const source=interfaceObjects().find(item=>item.id===id);
    if(source)encounters.objectEvent(action,source);
  }
},tweens.poses);
const vectorProjectionPoint = new T.Vector3();
const sceneDebug=setupSceneDebug({
  viewport:$('viewport'),scene,renderer,resize:resizeGame,avatar,fist,
  release(){
    releaseMouseLock();stopCameraDrag();automaticMousePress=null;
    keys.clear();scriptKeys.clear();jumpRequested=false;
  }
});
function renderVectorGame(now,previewPosition,view) {
  const mode2d = !gardenSession && (playing || previewingScene) && vectorLayout?.mode==='2d';
  $('viewport').classList.toggle('vector-platform',mode2d);
  if ((!playing && !(previewingScene && mode2d)) || !vectorLayout?.elements.length) { vectorStage.hide(); return; }
  let projection;
  if (mode2d) {
    const project = (x,y,z)=>{
      vectorProjectionPoint.set(x,y,z).project(previewingScene ? view : platformCamera);
      return [(vectorProjectionPoint.x+1)*canvas.clientWidth/2,(1-vectorProjectionPoint.y)*canvas.clientHeight/2];
    };
    const ox=-vectorWorldOriginX/vectorWorldScale, oy=vectorWorldOriginY/vectorWorldScale, unit=1/vectorWorldScale;
    const origin=project(ox,oy,0);
    const x=project(ox+unit,oy,0), y=project(ox,oy-unit,0);
    projection={
      origin,unitX:[x[0]-origin[0],x[1]-origin[1]],unitY:[y[0]-origin[0],y[1]-origin[1]],
      player:project(...(previewPosition ?? avatar.position.toArray())),
      flip:!previewingScene && Math.sin(avatar.rotation.y)<-.01 ? -1 : 1
    };
  }
  if (previewingScene) {
    const disabled = new Set(drawingObjects().filter(editorSpawnDisabled).map(object=>object.id));
    const capacity = weaponById(playerSettings.weapon)?.capacity ?? 0;
    vectorStage.update(vectorLayout,{usesPlayer:usesPlayer(),vida:playerSettings.health,vidaMaxima:playerSettings.health,vidaPercentual:1,
      municao:capacity,capacidade:capacity,pontos:0,coletados:0,objetivo:objectives[0]?.title??'',variables:new Map()},projection,disabled,'idle',0);
    return;
  }
  vectorStage.update(vectorLayout,{usesPlayer:usesPlayer(),
    vida:health,vidaMaxima:playerSettings.health,vidaPercentual:health/playerSettings.health,
    municao:playerProgress.ammo ?? 0,capacidade:weaponById(playerProgress.weapon)?.capacity ?? 0,
    pontos:playerProgress.points,coletados:collected.size,objetivo:objectives[playerProgress.stage]?.title??(won?translate('Objetivo alcançado!'):''),variables:scriptHud.size?new Map([...encounters.variables,...scriptHud]):encounters.variables,
    ...gardenSession?.hud?.values,
    ...(gardenSession?{variables:new Map([...encounters.variables,...scriptHud,...gardenSession.hud.variables])}:{})
  },projection,new Set([...disabledObjectIds,...consumedHealing]),playerPose.movement,now);
}
let lastFrame;
document.addEventListener('visibilitychange',()=>{ lastFrame = undefined; });
const scriptHud=new Map();
function sightToPlayer(mesh,targets=localShotTargets()){
  if(!mesh?.visible || !usesPlayer() || !health || won || !mesh.userData.bounds)return;
  const box=mesh.userData.bounds;
  const origin=box.getCenter(new T.Vector3());
  origin.y=box.min.y+(box.max.y-box.min.y)*.73;
  const direction=avatar.position.clone().sub(origin);
  const range=direction.length();
  const cover=targets.filter(t=>t.object.id!==mesh.userData.object.id);
  if(range && !shotTarget(origin,direction.normalize(),cover,range).blocked)return origin;
}
const scriptHost=setupScripts({
  read:()=>playing&&!usesPlayer()?sceneScripts.map(s=>({...s,bindings:s.bindings.filter(b=>b.target!=='player')})):sceneScripts,
  rpc:(key,method,args)=>multiplayer?.rpc(key,method,args),
  save:scripts=>editScene(()=>{sceneScripts=scripts}),
  selected:()=>vectorEditor.isActive()?vectorEditor.selectionId():selection[0]?.id,
  targets:()=>[{id:'player',name:'Jogador'},...objects.map(o=>({id:o.id,name:pieceName(o)+' · X '+o.x+' / Z '+o.z})),
    ...(vectorLayout?.elements??[]).map(o=>({id:o.id,name:'2D · '+o.name}))],
  runEvent:id=>!roomId&&encounters.runEvent(id),
  signal:name=>!roomId&&encounters.playerEvent('scriptSignal',name),
  effect(kind,value,slot){
    if(kind==='unlockAchievement'&&playing)return customAchievement(value,slot,html5Game?null:shared,account);
    if(kind==='quitGame')return requestGameExit();
    if(!playing)return;
    if(kind==='playTween'||kind==='stopTween'){
      if(typeof value==='string')presentEventEffect({action:kind,target:value,slot:slot==='tween2'?'tween2':'tween'});
      return;
    }
    if(roomId&&!['message','sound'].includes(kind))return;
    if(kind==='message'&&typeof value==='string')presentEventEffect({action:'showMessage',text:value.slice(0,160)});
    if(kind==='sound'&&['chime','alert','pickup'].includes(value))presentEventEffect({action:'playSound',sound:value});
    if(kind==='hudValue' && typeof value==='string' && value.length<=48 && (scriptHud.has(value)||scriptHud.size<64)){
      if(typeof slot==='string'||Number.isFinite(slot))scriptHud.set(value,String(slot).slice(0,80));
    }
    if(kind==='completeMission')presentEventEffect({action:'completeMission'});
    if(kind==='damagePlayer' && !won && Number.isFinite(value) && value>0)applyEventDamage(Math.min(value,10000),true);
    if(kind==='fireAtPlayer' && Number.isFinite(slot) && slot>0){
      const origin=sightToPlayer(meshes.get(value));
      if(origin){
        attackingUntil.set(value,performance.now()+350);
        shotVisuals.add({weapon:'pistol',origin:origin.toArray(),end:avatar.position.toArray()});
        scoreAudio.effect('hurt',.65);
        applyEventDamage(Math.min(slot,10000),true);
      }
    }
    if(kind==='score'&&Number.isSafeInteger(value)&&Math.abs(value)<=10000)presentEventEffect({action:'addScore',amount:value});
    if(kind==='scene'&&typeof value==='string'){
      const scene=[...projectScenes].find(([id,entry])=>id===value||entry.name===value)?.[0];
      if(scene)presentEventEffect({action:'changeScene',scene});
    }
  },
  apply(target,property,value){
    if(!playing||roomId)return;
    if(target==='player'){
      if(['x','y','z'].includes(property)&&Number.isFinite(value)&&Math.abs(value)<=100){
        avatar.position[property]=value;updateAvatarBox();
      }
      return;
    }
    if(typeof target!=='string'||typeof property!=='string')return;
    if(['light.enabled','particles.enabled'].includes(property)&&typeof value==='boolean'){
      presentEventEffect({action:property.split('.')[0]+(value?'On':'Off'),target});return;
    }
    if(!meshes.has(target))property='2d.'+property;
    const field=objectProperty(property);
    if(field?.type==='number'&&!validPropertyValue(field,value)){
      return field.label+': valor inválido ('+value+'). Use '+(field.integer?'um inteiro ':'')+'entre '+field.min+' e '+field.max+'.';
    }
    changeRuntimeProperty({target,property,value});
  }
});
const scriptMouseButtons=['mouse0','mouse1','mouse2'];
canvas.addEventListener('pointerdown',event=>{
  if(playing&&event.pointerType!=='touch'&&scriptMouseButtons[event.button])scriptKeys.add(scriptMouseButtons[event.button]);
});
window.addEventListener('pointerup',event=>scriptKeys.delete(scriptMouseButtons[event.button]));
window.addEventListener('pointercancel',()=>scriptKeys.clear());
function scriptInputKeys(){
  const input=new Set(scriptKeys);
  if(gamepadFrame?.touch){
    const {x,y,held,justPressed}=gamepadFrame;
    if(x<-.25)input.add('a');
    if(x>.25)input.add('d');
    if(y<-.25)input.add('w');
    if(y>.25)input.add('s');
    for(const [action,key] of Object.entries({jump:' ',run:'shift',crouch:'c',attack:'f',interact:'e',inventory:'i',up:'l'})){
      if(held[action]||justPressed[action])input.add(key);
    }
  }
  for(const [button,held] of Object.entries(gamepadFrame?.held??{})){
    if(held)input.add('pad.'+button.toLowerCase());
  }
  return input;
}
let hitUntil=new WeakMap();
const motion=new Map(),attackingUntil=new Map();
const showStatus=statusPanel($('character-status'));
function pursuing(id){
  return roomId?roomActors.some(a=>a.id===id&&a.alerted):encounters.isChasing(id);
}
function playerStatus(now){
  const chased=roomId?roomActors.some(a=>a.targetId&&a.targetId===multiplayer?.playerId):
    Array.from(activeChaserIds).some(id=>encounters.isChasing(id));
  return characterState({player:true,dead:deathTime!==null||health<=0,disabled:!usesPlayer(),
    hit:hitUntil.get(avatar)>now,attack:now-shotTime<300||now-playerPunchTime<460,
    reload:Boolean(playerProgress.reloadUntil),seated:driving||roomCar,driver:roomCar?roomDriver:isSoloDriver(),
    swim:swimming,fly:amberGame?.flying,air:playerPose.airborne,falling:velocity<0,
    crouch:playerPose.crouch>.1,move:playerPose.movement,chased});
}
function actorStatus(obj,now){
  const mesh=activeLegacyChasers.get(obj.id)??meshes.get(obj.id);
  if(!mesh?.userData.characterModel&&!obj.components?.pursue)return;
  return characterState({dead:objectHealthStates.get(obj.id)===0,disabled:!mesh?.visible,
    hit:hitUntil.get(mesh)>now,attack:attackingUntil.get(obj.id)>now,
    animation:characterActions.get(obj.id)?.kind,move:motion.get(obj.id),
    chasing:pursuing(obj.id),patrol:Boolean(obj.components?.path)});
}
function matchesStatus(ref){
  if(!ref)return false;
  const now=performance.now();
  const obj=ref.target==='player'?null:objects.find(o=>o.id===ref.target);
  const state=ref.target==='player'?playerStatus(now):obj&&actorStatus(obj,now);
  return Boolean(state&&state.statuses.includes(ref.status)!==Boolean(ref.not));
}
function scriptObjects(){
  const now=performance.now();
  const sightSources=new Set(sceneScripts.flatMap(s=>s.bindings.map(b=>b.target)));
  const targets=sightSources.size&&!roomId?localShotTargets():null;
  const rows=[{...playerStatus(now),id:'player',name:'Jogador',enabled:usesPlayer(),health,x:avatar.position.x,y:avatar.position.y,z:avatar.position.z}];
  for(const obj of [...sceneEventObjects(),...interfaceObjects()]){
    const mesh=eventMesh(obj);
    const data=obj.vectorId?vectorLayout.elements.find(item=>item.id===obj.id):obj;
    if(!data)continue;
    const {id,x,y,z,rotation,rotationX,rotationZ,scale,scaleY,scaleZ,color,fill,w,h}=data;
    const components={};
    for(const [key,settings] of Object.entries(obj.components??{})){
      if(!settings||Array.isArray(settings))continue;
      components[key]=Object.fromEntries(Object.entries(settings).filter(([,v])=>['number','string','boolean'].includes(typeof v)));
      if(key==='light'||key==='particles')components[key].enabled=!disabledEffects[key].has(id);
    }
    const life=objectHealthStates.get(id)??obj.components?.health?.health;
    rows.push({...actorStatus(obj,now),id,components,health:life,canSeePlayer:Boolean(targets && sightSources.has(id) && sightToPlayer(mesh,targets)),name:obj.vectorId?data.name:pieceName(obj),x,y,z,rotation,rotationX,rotationZ,scale,scaleY,scaleZ,color,fill,w,h,
      trigger:obj.behavior==='trigger',enabled:!disabledObjectIds.has(id),touch:usesPlayer()&&(obj.behavior==='trigger'?insideTrigger(mesh,avatar.position):!!mesh?.userData.bounds&&touchesPlayer(obj,mesh))});
  }
  return rows;
}
renderer.setAnimationLoop(now=>{
  const elapsed = lastFrame===undefined ? 0 : (now-lastFrame)/1000;
  const dt = Math.min(elapsed,.035);
  lastFrame = now;
  if (multiplayer) {updateRemoteChasers(dt);updateRoomVehicles(dt);}
  const activeDialog = document.querySelector('dialog[open]');
  updateGamepad(dt,activeDialog);
  if (playing && !activeDialog && !document.querySelector('dialog[open]') && !document.hidden) {
    if(!sportGame&&!poolGame?.locked&&!amberGame?.aerial){
      // Keep collision steps short even if rendering takes more than 35 ms.
      const span=avatarModel.userData.motion ? Math.min(elapsed,.1) : dt;
      const count=Math.max(1,Math.ceil(span/.035));
      for(let i=0;i<count && playing && !pendingScene;i++){
        simulate(span/count,elapsed/count);
        if(document.querySelector('dialog[open]'))break;
      }
    }
    else setPlayerPose();
    amberGame?.update(camera,halfHeight,keys,dt);
    sportGame?.update(Math.min(elapsed,.12),camera);
    poolGame?.update(Math.min(elapsed,.12),camera);
    scriptHost.tick(elapsed,scriptObjects,scriptInputKeys);
  }
  commitSceneChange();
  multiplayer?.update(now,dt);
  if (previewingScene) {
    if (activeDialog || document.hidden) keys.clear();
    else movePreview(dt);
  } else if (!playing) controls.update();
  const previewHidden = [];
  if (previewingScene) {
    outline.visible = false;
    for (const mesh of meshes.values()) {
      const object = mesh.userData.object;
      if (!mesh.visible) continue;
      const visual = isEncounterMarker(object) || editorSpawnDisabled(object) ? mesh
        : catalog.get(object.assetId)?.prefab==='empty' ? mesh.children[0].material : null;
      if (visual?.visible) {
        visual.visible = false;
        previewHidden.push(visual);
      }
    }
  }
  for (const [mesh,light] of pointLights) {
    light.visible = mesh.visible && (!playing || !disabledEffects.light.has(mesh.userData.object.id))
      && (!previewingScene || !mesh.userData.object.components.light.startsOff);
    if (light.visible) {
      const height=mesh.userData.object.components.light.height ?? defaultPointLight.height;
      if(light.isSpotLight){
        light.position.set(0,height,0);
        mesh.localToWorld(light.position);
        lightDirection.set(0,-1,0).transformDirection(mesh.matrixWorld);
        light.target.position.copy(light.position).add(lightDirection);
      }else{
        mesh.getWorldPosition(light.position);
        light.position.y+=height*mesh.scale.y;
      }
    }
  }
  if (playing && !roomId && refreshWeapon(playerProgress,performance.now())) renderPlayerProgress();
  if (playing && usesPlayer() && weaponById(playerProgress.weapon)?.automatic && !document.querySelector('dialog[open]')) {
    if (cameraDrag && !cameraDrag.moved && performance.now()-cameraDrag.started>=mouseHoldDelay) cameraDrag.firing = true;
    if (keys.has('f') || ((isFirstPerson() || isPlatformCamera() || elevated()) ? automaticMousePress!==null : cameraDrag?.firing && !cameraDrag.moved)) fireEquippedWeapon();
  }
  const selectedLight=!playing && !previewingScene && selection.length===1 ? pointLights.get(meshes.get(selection[0].id)) : null;
  if(selectedLight?.isSpotLight){
    sceneSpotlightGuide.update(selectedLight.position,selectedLight.target.position,selectedLight.angle,selectedLight.distance);
  }else sceneSpotlightGuide.guide.visible=false;
  updateFlashlight();
  const animationTime=performance.now();
  if(playing){
    for(const object of objects){
      const item=catalog.get(object.assetId);
      if(item?.animations?.length)modelPlayback.update(meshes.get(object.id),item,animationTime);
    }
  }
  if(playing)scoreAudio.update(battleActive);
  if(playing && !shared && !html5Game){
    const vars=encounters.variables;
    switch(exampleKey){
      case 'lumina': milestone(exampleKey,collected.size>=1,collected.size>=3);break;
      case 'kiko': milestone(exampleKey,vars.get('chamas0')>=1,vars.get('chamas2')>=3);break;
      case 'graph': milestone(exampleKey,vars.get('energia')===1,playerProgress.points>=100);break;
      case 'porto': milestone(exampleKey,playerProgress.points>=100,playerProgress.points>=500);break;
    }
  }
  updateCharacterActions(animationTime);
  const monitor=playing&&!shared&&!playExample&&!sportGame&&!html5Game&&(usesPlayer()||activeChaserIds.size>0||characterActions.size>0||objects.some(o=>meshes.get(o.id)?.userData.characterModel));
  showStatus(animationTime,monitor,monitor&&usesPlayer()?playerStatus(animationTime):null,()=>{
    const rows=[];
    for(const obj of objects){
      const state=actorStatus(obj,animationTime);
      if(state)rows.push([pieceName(obj),state]);
    }
    return rows;
  });
  updateCurrentIndicator();
  shotVisuals.update(dt);
  particles.update(dt,mesh=>{
    const object=mesh.userData.object;
    return playing ? !disabledEffects.particles.has(object.id) : !previewingScene && selection.length===1 && selection[0]===object;
  });
  const view = gardenSession?.view(camera.aspect,dt) ?? sceneCamera.resolve({objects,meshes,playing,preview:previewingScene,player:usesPlayer(),
    selected:selection.length===1?selection[0]:null,aspect:camera.aspect,rootFor:modelPlayback.rootFor,hidden:previewHidden})
    ?? (previewingScene ? previewView() : playing && isPlatformCamera() ? platformCamera : camera);
  updateAccessoryEffects(scene,view,dt,playing && isFirstPerson() ? avatar : undefined,accessoryLightEnabled);
  updateCameraOverlay(view.userData.overlay);
  const equipped=playerProgress.weapon;
  drawRifle(playing && isFirstPerson() && health>0 && (equipped==='machine'||weaponById(equipped)?.base==='machine'),
    animationTime,shotTime,playerProgress.reloadUntil||0,['walk','run'].includes(playerPose.movement));
  if(vectorLayout?.mode!=='2d')sceneDebug.frame(view,dt,now,false,playing&&usesPlayer()&&isFirstPerson()&&!sportGame,previewingScene?previewPosition:playing&&usesPlayer()&&!sportGame?avatar.position:null);
  const draw=playing && usesPlayer() && elevated()?renderElevated:renderStandard;
  if(playing && hitReactions.size)renderHits(draw,view,animationTime);
  else draw(view);
  healthBars.update(playing&&!roomId?objects:[],meshes,view,objectHealthStates);
  for (const visual of previewHidden) visual.visible = true;
  renderVectorGame(now,previewingScene ? previewSpawn : null,view);
  if(vectorLayout?.mode==='2d')sceneDebug.frame(view,dt,now,true,false);
  if(revealGame && playing){
    revealGame=false;
    delete document.documentElement.dataset.gameLoading;
  }
  if (avatarDialog.open && avatarStage) {
    if (avatarPreviewDirty) {
      if (previewAvatar) disposeAvatar(previewAvatar);
      previewAvatar = makeAvatar(avatarFormValues());
      avatarStage.scene.add(previewAvatar);
      avatarPreviewDirty = false;
    }
    animatePreview(dt);
    avatarOrbit.update();
    updateAccessoryEffects(avatarStage.scene,avatarStage.camera,dt);
    avatarStage.renderer.render(avatarStage.scene,avatarStage.camera);
  }
  if (modelerDialog.open) generatedEditor.update();
});
const openDialogueEditor=setupDialogueEditor((object,value)=>editScene(()=>{
  if(value)object.dialogue=value;
  else delete object.dialogue;
}));
function showLocalDialogue(object,nodeId){
  const node=dialogueLine(object,nodeId);
  const mesh=meshes.get(object.id);
  if(!playing || !health || won || !node || !mesh?.visible ||
     mesh.userData.bounds.distanceToPoint(avatar.position)>dialogueDistance){
    dialoguePlayer.close();
    return;
  }
  dialoguePlayer.show(dialoguePresentation(object,node,playerProgress.items));
}
const dialoguePlayer=setupDialoguePlayer({
  beforeOpen:()=>{releaseMouseLock();keys.clear();},
  end:session=>{if(roomId)multiplayer?.sendAction({type:'dialogueClose',id:session.npc,node:session.node});},
  choose:(session,replyId)=>{
    if(roomId){
      multiplayer?.sendAction({type:'dialogueReply',id:session.npc,node:session.node,reply:replyId});
      return;
    }
    const object=meshes.get(session.npc)?.userData.object;
    const reply=object && dialogueLine(object,session.node)?.replies.find(reply=>reply.id===replyId);
    if(!reply || !replyAllowed(reply,playerProgress.items))return;
    const mesh=meshes.get(object.id);
    if(!mesh.visible || !health || won || mesh.userData.bounds.distanceToPoint(avatar.position)>dialogueDistance){
      dialoguePlayer.close();
      return;
    }
    encounters.objectEvent('dialogueChoice',object,undefined,undefined,undefined,undefined,reply.id);
    showLocalDialogue(object,reply.next);
  }
});
const inventoryUI=setupInventoryUI({
  read:()=>({progress:playerProgress,canAct:playing && Boolean(health) && !won}),
  recipientFor:inventoryRecipient,
  onAction:performInventoryAction,
  beforeOpen:()=>{releaseMouseLock();keys.clear();}
});
const seatEditor=createSeatEditor(value=>editScene(()=>{
  if(selection.length===1 && !isEncounterMarker(selection[0]))setObjectComponent(selection[0],'seats',value);
}));
const pathEditor=createPathEditor({scene,change:value=>editScene(()=>{
  if(selection.length===1 && !isEncounterMarker(selection[0]))setObjectComponent(selection[0],'path',value);
})});
const terrainTool=terrainEditor({scene,canvas,camera,ground,controls,get:()=>terrain,set:value=>{terrain=value;},
  snapshot:sceneSnapshot,commit:recordEdit,edit:editScene,onMode:enabled=>{
    if(enabled){finishDrag();transform.detach();}
    else if(!playing)attachSelection();
  }});
function renderTerrain(){terrainTool.render();}
const currentArrow=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(),1,'#70eeff');
const currentDirection=new T.Vector3();
currentArrow.visible=false;
currentArrow.line.material.depthTest=false;
currentArrow.cone.material.depthTest=false;
currentArrow.line.renderOrder=currentArrow.cone.renderOrder=6;
scene.add(currentArrow);
function updateCurrentIndicator(){
  const object=selection.length===1?selection[0]:null;
  const water=object?.components?.water;
  currentArrow.visible=!playing && !terrainTool.active() && Boolean(water?.strength);
  if(!currentArrow.visible)return;
  const mesh=meshes.get(object.id);
  const vector=waterCurrent(water,mesh.rotation.y);
  const length=Math.min(5,1+water.strength*.65);
  currentDirection.set(vector.x,0,vector.z).normalize();
  currentArrow.position.set(mesh.position.x,mesh.userData.bounds.max.y+.22,mesh.position.z);
  currentArrow.setDirection(currentDirection);
  currentArrow.setLength(length,.55,.35);
}
function frameObjects(items=objects) {
  const box = new T.Box3();
  const relief = terrainTool.mesh();
  if (items===objects && relief) box.setFromObject(relief);
  if(items===objects&&isAmber(objects))box.set(new T.Vector3(-20,0,-20),new T.Vector3(20,14,20));
  for (const object of items) box.union(meshes.get(object.id).userData.bounds);
  if (box.isEmpty()) return;
  const sphere = box.getBoundingSphere(new T.Sphere());
  const vertical = T.MathUtils.degToRad(camera.fov/2);
  const halfAngle = Math.min(vertical,Math.atan(Math.tan(vertical)*camera.aspect));
  const distance = Math.min(controls.maxDistance,Math.max(1.5,1.12*sphere.radius/Math.sin(halfAngle)));
  controls.target.copy(sphere.center);
  camera.position.copy(sphere.center).add(new T.Vector3(.42,.77,.55).normalize().multiplyScalar(distance));
  controls.update();
}
$('frame-scene').onclick = ()=>{ if (!playing) { finishDrag(); frameObjects(selection.length ? selection : objects); } };

function showReleaseNews(){
  const news=$('release-news');
  const key='miau:release:'+ (account?.id??'guest');
  const releases=[...news.querySelectorAll('[data-release]')];
  let seen;
  try {seen=localStorage.getItem(key)} catch {}
  const last=releases.findIndex(entry=>entry.dataset.release===seen);
  releases.forEach((entry,index)=>entry.hidden=index<=last);
  if(last===releases.length-1)return;
  news.hidden=false;
  news.onclick=e=>{
    if(!e.target.closest('button'))return;
    news.hidden=true;
    try {localStorage.setItem(key,news.dataset.version)} catch {}
  };
}

async function setupLocalImages(){
  const button=$('open-images');
  const id=['rascunho','contaProjeto','editar','projeto','exemplo'].find(k=>pageQuery.has(k));
  const key=id?'?'+id+'='+pageQuery.get(id):'local:'+$('title').value;
  try{
    const {imageLibrary}=await import('./image-library.js');
    imagesUI=await imageLibrary($('viewport'),key,Boolean(gardenModule));
    button.hidden=Boolean(playExample);
    button.onclick=()=>imagesUI.open();
    $('vector-library').onclick=()=>imagesUI.open(file=>vectorEditor.insertImage(file));
  }catch(error){console.warn('Biblioteca de imagens indisponível',error)}
}
async function loadProjectAssets(world){
  if(![world,...(world.scenes||[])].some(s=>s.objects.some(o=>/^cats-(garden|level-\d+)-/.test(o.assetId))))return;
  gardenModule=await import('./examples/cats.js');
  ({instantiateThree}=await import('./three-import.js'));
  await gardenModule.loadAssets(catalog);
  ground.visible=false;
  if(!shared&&!viewingDraft)await setupLocalImages();
}
async function initialize() {
  $('play').disabled=true;
  $('publish').disabled=true;
  updateEditorHint();
  try {
    if (html5Game) {
      document.body.classList.add('shared','playing','published-play');
      const response = await fetch('./game.json');
      if (!response.ok) throw new Error('Não foi possível carregar os arquivos do jogo.');
      const {scene:world,catalog:items} = await response.json();
      for (const item of items) applyCatalogItem(item);
      normalizeWeaponScene(world);
      $('title').value = world.title;
      document.querySelector('title').translate=false;
      document.title = world.title;
      $('open-game-exit').hidden=false;
      $('open-game-exit').onclick=()=>openGameOptions();
      await loadProjectAssets(world);
      loadProjectScenes(world);
      enterPlay();
      revealGame=true;
      return;
    }
    const projectLink = pageQuery.get('projeto');
    if(!shared && !projectLink && (pageQuery.has('jogo') || pageQuery.has('projeto')))throw Error('Link inválido.');
    if (projectLink && !shared) {
      const {id} = await api('publications/'+encodeURIComponent(projectLink));
      const address = new URL(location.href);
      address.searchParams.set('jogo',id);
      address.searchParams.delete('projeto');
      location.replace(address);
      return;
    }
    if (shared) {
      document.body.classList.add('shared','playing','published-play');
      $('title').readOnly=true;
      const returnPath = pageQuery.get('voltar');
      if (returnPath?.startsWith('/?') || returnPath?.startsWith('/#')) {
        const catalogPage = new URL(returnPath,location.origin);
        if (catalogPage.origin===location.origin && catalogPage.pathname==='/') {
          const allowed = catalogPage.searchParams.has('explorar')
            ? ['explorar','q','category','sort','offset','rolagem']
            : ['jogos','rolagem'];
          const query = new URLSearchParams([...catalogPage.searchParams].filter(([key])=>allowed.includes(key)));
          $('leave-game').href = (query.size ? '/?'+query : '/') + (query.has('explorar') ? '' : '#jogos');
        }
      }
      const exitButton = $('open-game-exit');
      exitButton.hidden = false;
      exitButton.onclick = ()=>openGameOptions();
    }
    if (!shared) soundLibrary.refresh().catch(()=>{});
    $('publish').disabled = true;
    const accountSession = api('account/session').then(session=>{
      if (account===undefined) {
        account = session.account;
        if (account) applyAppearance(account.avatar ?? defaultAppearance);
      }
      renderAccount();
      updateModeration();
    }).catch(error=>{
      console.warn('Falha ao carregar a sessão',error);
      $('open-account').title = 'Não foi possível carregar a sessão. Abra Entrar para autenticar novamente.';
    });
    await refreshCatalog();
    if (shared || editId || draftId || accountDraftId || collaborationPath) {
      const world = shared || editId ? await api('worlds/'+encodeURIComponent(shared || editId))
        : inviteToken ? await api('account/invite/open',{token:inviteToken}) : collaborationPath ? await api(collaborationPath) : accountDraftId ? await api('account/drafts/'+encodeURIComponent(accountDraftId)) : readDraft(draftId);
      if (!world) throw new Error('Rascunho não encontrado neste navegador. Abra Projetos para escolher outro.');
      normalizeWeaponScene(world);
      $('title').value=world.title;
      draftRevision = world.revision;
      if (collaborationPath) {
        viewingDraft = world.role==='viewer';
        $('publish').hidden = true;
        if (viewingDraft) { document.body.classList.add('shared'); $('title').readOnly = true; }
      }
      if ((draftId || accountDraftId) && !shared && !editId) publication = world.publication;
      await loadProjectAssets(world);
      loadProjectScenes(world);
      if (shared || viewingDraft) {
        enterPlay();
        if (shared) {
          fetch('/api/worlds/'+encodeURIComponent(shared)+'/play',{method:'POST',keepalive:true}).catch(()=>{});
          updateRoomMenu();
          joinRoom();
          revealGame=true;
        }
      } else {
        frameObjects();
      }
    } else if (pageQuery.has('exemplo')) {
      const id = pageQuery.get('exemplo');
      const makeId = roomWorld ? exampleIds(roomWorld) : ()=>T.MathUtils.generateUUID().toLowerCase();
      let demo;
      if(id==='gatos'){
        gardenModule=await import('./examples/cats.js');
        ({instantiateThree}=await import('./three-import.js'));
        localGarden=true;
        demo=await gardenModule.gardenExample(makeId,catalog);
        await setupLocalImages();
        ground.visible=false;
        $('publish').hidden=true;
        $('save-draft').textContent='Salvar localmente';
      } else if(id==='porto'){
        const {portExample,portArena}=await import('./examples/porto.js');
        demo=(portMatch?portArena:portExample)(makeId);
      } else if(id==='lumina'){
        const {dawnVillage}=await import('./examples/lumina.js');
        demo=dawnVillage(makeId);
      } else if(id==='graph'){
        const {graphExample}=await import('./examples/graph.js');
        demo=graphExample(makeId);
      } else if(id==='cofre'){
        const {vaultExample}=await import('./examples/cofre.js');
        demo=vaultExample();
      } else if(id==='basquete'){
        demo=basketballExample(makeId);
      } else if(id==='futebol'){
        demo=footballExample(makeId);
      } else if(id==='tenis'){
        demo=tennisExample(makeId);
      } else if(id==='ambar'){
        demo=amberExample(makeId);
      } else if(id==='sinuca'){
        const {poolExample}=await import('./sinuca.js');
        demo=poolExample(makeId);
      } else if(id==='costa'){
        const {coastExample}=await import('./examples/costa.js');
        demo=coastExample(makeId);
      } else if (id==='kiko') {
        const {kikoExample}=await import('./examples/kiko.js');
        demo=kikoExample(makeId);
      } else if (id==='farol-2d') {
        const {lighthouseVectorExample} = await import('./vector-demos.js');
        demo = lighthouseVectorExample(makeId);
      } else if (id==='estacao') {
        const {stationExample} = await import('./examples/estacao.js');
        demo = stationExample(makeId,{unarmed:pageQuery.get('desarmado')==='1'});
      } else if (id==='quarentena') {
        const {quarantineExample}=await import('./examples/quarantine.js');
        demo=quarantineExample(makeId);
      } else if (id==='vale') {
        const {valleyExample}=await import('./examples/valley.js');
        demo=valleyExample(makeId);
      } else if (id==='corrida' || id==='cidade') {
        const {raceExample,cityExample} = await import('./examples/driving.js');
        demo = (id==='corrida' ? raceExample : cityExample)(makeId);
      } else {
        const {arenaExample,platformExample,sideScrollerExample} = await import('./examples/quickstarts.js');
        const examples = {arena:arenaExample,plataforma:platformExample,travessia:sideScrollerExample};
        if (!Object.hasOwn(examples,id)) throw new Error('Exemplo não encontrado. Abra a página inicial para escolher outro.');
        demo = examples[id](makeId);
      }
      $('title').value = demo.title;
      loadProjectScenes(demo);
      if(gardenModule&&pageQuery.has('capitulo')){
        const chapter=Number(pageQuery.get('capitulo'));
        const dest=[...projectScenes].find(([,entry])=>gardenModule.levelOf(entry.data.objects)===chapter);
        if(dest){if(playExample)startSceneId=dest[0];else openSceneInEditor(dest[0])}
      }
      if(['lumina','kiko'].includes(id) && !playExample && pageQuery.has('capitulo')){
        const chapter=Number(pageQuery.get('capitulo'));
        if(Number.isInteger(chapter) && chapter>0 && chapter<=demo.scenes.length)
          openSceneInEditor(demo.scenes[chapter-1].id);
      }
      frameObjects();
      if(playExample){
        viewingDraft=true;
        document.body.classList.add('shared','playing','published-play');
        $('leave-game').href='/?aprender=1';
        $('open-game-exit').hidden=false;
        $('open-game-exit').onclick=()=>openGameOptions();
        enterPlay();
        joinRoom();
        if(showInvite)openGameOptions();
        revealGame=true;
      }
    } else if(localPreview){
      const file=await (await fetch('/local.miau.json',{cache:'no-store'})).json();
      if(file.format!=='miau-engine-project'||file.version!==1)throw Error('Invalid local project');
      for(const item of file.catalog)applyCatalogItem({...item,behavior:item.collision==='none'?'decor':'solid'});
      renderCatalog();
      $('title').value=file.scene.title;
      loadProjectScenes(file.scene);
      const start=objects.find(o=>o.behavior==='spawn');
      if(start){
        controls.target.set(start.x,start.y+.5,start.z);
        camera.position.copy(controls.target).add(new T.Vector3(2.4,3.4,5));
        controls.update();
      }else frameObjects();
      if(playExample){
        document.body.classList.add('shared','playing','published-play');
        enterPlay();
      }
    } else if (pageQuery.has('novo')) {
      const is2d=pageQuery.get('novo')==='2d';
      $('title').value=is2d ? 'Meu jogo 2D' : 'Meu novo jogo';
      if (is2d) loadProjectScenes({objects:[],vector:{mode:'2d',elements:[]}});
    } else {
      for (const [id,x,z,y] of [
        ['spawn',0,3,0],['platform',0,0,0],['gem',0,0,.5],['lava',0,-2.5,0],
        ['platform',0,-4.6,0],['gem',0,-4.6,.5],['finish',0,-7,0],
        ['tree',-3,-2,0],['tree',3,-5,0],['crate',3,0,0]
      ]) add(id,x,z,y);
    }
    if (!shared && !viewingDraft) {
      select(null);
      const updateCatalog = ()=>refreshCatalog().catch(error=>status(error.message));
      window.addEventListener('focus',updateCatalog);
      setInterval(()=>{ if (!document.hidden) updateCatalog(); },15000);
    }
    $('play').disabled=false;
    if (!shared && !viewingDraft) {
      $('show-editor-3d').disabled=false;
      $('open-graph').disabled=Boolean(shared||viewingDraft);
      $('open-scripts').disabled=Boolean(shared||viewingDraft);
      import('./bit.js').then(({setupBit})=>setupBit(()=>{
        if(!$('graph-editor').hidden)return 'Miau Graph · programação por blocos';
        if(vectorEditor.isActive()){
          const item=vectorEditor.list().find(o=>o.id===vectorEditor.selectionId());
          return 'Editor 2D · '+(item?.type??'sem desenho selecionado');
        }
        const obj=selection[0];
        const colorField=!selection.length?'sem seleção':selection.length>1?'seleção múltipla':
          $('object-color-field').hidden?'sem propriedade Cor':$('object-color-label').firstChild.textContent.trim();
        return 'Editor 3D · '+colorField+($('object-inspector').hidden?' · painel fechado':'')+' · '+(obj ? [catalog.get(obj.assetId)?.prefab??obj.assetId,obj.behavior,...Object.keys(obj.components??{})].join(', ') : 'sem seleção');
      })).catch(error=>console.error('Miau',error));
      $('show-scene-preview').disabled=false;
      $('open-vector-editor').disabled=false;
      updatePublicationLabel();
      accountSession.then(()=>{
        const accountRequired = accountDraftId || collaborationPath;
        $('save-draft').disabled = Boolean(accountRequired && !account && !inviteToken);
        if(inviteToken&&!account)status('Você pode editar agora. Entre ou crie uma conta para salvar antes de fechar a aba.');
        $('publish').disabled = Boolean(collaborationPath || (accountRequired && !account));
      });
      $('open-events').disabled=false;
      $('open-scenes').disabled=false;
      $('edit-badges').disabled=false;
      if(!html5Game&&!shared&&!viewingDraft&&!gardenModule)await setupLocalImages();
      savedScene = JSON.stringify(sceneData());
      accountSession.then(scheduleAutosave);
      accountSession.then(showReleaseNews);
      if (vectorLayout?.mode==='2d') vectorEditor.show2D();
      if(pageQuery.get('exemplo')==='graph')graph.open();
      if(pageQuery.get('exemplo')==='kiko' && pageQuery.has('evento')){
        const target=pageQuery.get('evento');
        const drawing=vectorLayout?.elements.find(item=>item.name===target && item.eventRules?.length);
        if(drawing)openEventSheet(drawing.id,true);
      }
      if(pageQuery.get('exemplo')==='porto' && pageQuery.has('script')){
        const script=sceneScripts.find(s=>s.name===pageQuery.get('script'));
        if(script?.bindings.length)scriptHost.open(script.bindings[0].target);
      }
      if(pageQuery.get('exemplo')==='costa' && pageQuery.get('evento')==='scene')openEventSheet();
      if(pageQuery.get('exemplo')==='lumina' && pageQuery.has('evento')){
        const target=pageQuery.get('evento');
        const source=target==='player'?playerSource:objects.find(o=>o.assetId==='dawn-'+target && o.eventRules?.length);
        if(source)openEventSheet(source.id,true);
      }
    }
    status(viewingDraft?'Rascunho em modo de leitura.':shared?'Jogo carregado.':vectorLayout?.mode==='2d'
      ? 'Desenhe o cenário e configure as propriedades dos objetos 2D.'
      : 'Arraste uma peça do catálogo para a cena.');
  } catch(error) {
    if(document.documentElement.dataset.gameLoading)window.dispatchEvent(new Event('game-load-error'));
    else if (shared) document.body.classList.add('published-load-error');
    status(error.message);
  }
}
if (!shared) setupEditorSplitters($('viewport').closest('main'));
initialize();