import {labels as statusLabels,statusTriggers} from './public/character-status.js';
import {attachAchievements} from './achievements.js';
import {maxProjectScenes} from './public/project-limits.js';
import {attachProjectFiles,importedWeapon} from './project-files.js';
import {uniqueEvents,eventEntries} from './public/event-flow.js';
import { createVectorSceneSchema,tweenSchema } from './vector-schema.js';
import { pipeline } from 'node:stream/promises';
import { desktopFormats, exportDesktop } from './desktop-export.js';
import {attachBit} from "./bit-assistant.js";
import {vaultId,vaultExample} from './public/examples/cofre.js';
import {scriptBundle} from './script-bundle.js';
import { exportHtml5 } from './html5-export.js';
import { maxDialogueLines,maxDialogueReplies } from './public/dialogue.js';
import { playerInventoryEvents } from './public/inventory-interactions.js';
import { defaultCategory,gameCategories } from './public/game-categories.js';
import { attachModeration } from './moderation.js';
import { weapons,canonicalWeaponId,normalizeWeaponDamage,registerWeaponCopy,weaponById } from './public/weapons.js';
import { maxSeats } from './public/seats.js';
import { maxPathPoints } from './public/motion-path.js';
import { terrainGrid,terrainPaintGrid,terrainPaintPalette } from './public/terrain.js';
import {readableProperty,objectProperty,validPropertyValue} from './public/object-properties.js';
import { movementEvents } from './public/zone-events.js';
import { characterAnimations } from './public/character-animations.js';
import {localLightSchema} from './light-schema.js';
import { appearanceSchema } from './appearance-schema.js';
import { makeAvatar,poseAvatar,standingHalfHeight,disposeAvatar } from './public/avatar.js';
import { Box3,Vector3 } from 'three';
import { attachModels } from './models.js';
import { attachSounds } from './sounds.js';
import { attachAccounts, accountFor, sameOrigin } from './accounts.js';
import {exampleWorld} from './public/example-rooms.js';
import {portSpawns} from './public/examples/porto.js';
import {exampleProject} from './example-worlds.js';
import { attachRooms } from './rooms.js';
import express from 'express';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import EmbeddedPostgres from 'embedded-postgres';
import { z } from 'zod';
import { starter as publicCatalog } from './catalog.js';
import { bundledAssets } from './bundled-assets.js';
const starter=[...publicCatalog,...bundledAssets];

const root = fileURLToPath(new URL('.', import.meta.url));
const publicOrigin = process.env.PUBLIC_ORIGIN;
let embedded;
async function openDatabase() {
  if (process.env.DATABASE_URL) return new Pool({connectionString:process.env.DATABASE_URL});
  const directory = join(process.env.LOCALAPPDATA || root, 'MundoLab', 'postgres');
  await mkdir(directory,{recursive:true});
  const passwordFile = join(directory,'password');
  if (!existsSync(passwordFile)) {
    await writeFile(passwordFile,randomBytes(24).toString('hex'),{flag:'wx',mode:0o600});
  }
  const password = await readFile(passwordFile,'utf8');
  const port = Number(process.env.PGPORT || 55477);
  const databaseDir = join(directory,'data-utf8');
  embedded = new EmbeddedPostgres({databaseDir, user:'mundo_lab', password, port, persistent:true, initdbFlags:['--encoding=UTF8']});
  if (!existsSync(join(databaseDir,'PG_VERSION'))) await embedded.initialise();
  await embedded.start();
  return new Pool({host:'127.0.0.1',port,user:'mundo_lab',password,database:'postgres'});
}
const number = z.number().min(-12).max(12);
const angle = z.number().min(-360).max(360);
const minPartSize=.03, maxPartSize=12;
const size = z.number().min(minPartSize).max(maxPartSize);
const primitive = z.enum(['triangle','box','sphere','cylinder','cone','gem','capsule','taper','wing_right','wing_left']);
const partColor = z.string().regex(/^#[a-fA-F0-9]{6}$/);
const editableMesh=z.object({
  vertices:z.array(z.tuple([number,number,number])).min(3).max(512),
  faces:z.array(z.object({indices:z.array(z.number().int().nonnegative()).min(3).max(4),color:partColor.optional()})).min(1).max(1024)
}).refine(({vertices,faces})=>faces.every(({indices})=>new Set(indices).size===indices.length&&indices.every(i=>i<vertices.length)));
const shape = z.object({
  mesh:editableMesh.optional(),
  shape:primitive,color:partColor,
  x:number,y:number,z:number,w:size,h:size,d:size,rx:angle,ry:angle,rz:angle
});
const itemName=z.string().trim().min(1).max(60);
const animationPose = shape.pick({x:true,y:true,z:true,w:true,h:true,d:true,rx:true,ry:true,rz:true});
const animationClip = z.object({
  id:z.uuid().optional(),name:itemName,duration:z.number().int().min(100).max(60000),loop:z.boolean(),autoplay:z.boolean().optional(),
  tracks:z.array(z.object({part:z.number().int().min(-1).max(39),
    keys:z.array(animationPose.extend({time:z.number().int().min(0).max(60000)})).min(1).max(100)
  })).max(41)
});
const model = z.object({name:itemName,parts:z.array(shape).min(1).max(40),
  collision:z.enum(['none','bounds','parts']).optional(),animations:z.array(animationClip).max(8).optional()
}).refine(({parts,animations})=>{
  let count=0;
  return !animations || (animations.filter(clip=>clip.autoplay).length<=1 && animations.every(({duration,tracks})=>
    new Set(tracks.map(track=>track.part)).size===tracks.length && tracks.every(({part,keys})=>{
      count+=keys.length;
      return part<parts.length && count<=400 &&
        keys.every(({time},index)=>time<=duration && (!index || time>keys[index-1].time));
    })));
},'Quadros de animação inválidos.');
const behavior = z.enum(['solid','decor','hazard','collect','goal','spawn','door','trigger','monster-spawn']);
const scale = z.number().finite().min(objectProperty('scale').min);
const encounter = z.object({
  channel:z.string().trim().min(1).max(40),event:z.enum(['enter','exit','while']).optional(),
  action:z.enum(['chase','enable','disable']).optional(),execution:z.enum(['one','all']).optional(),chance:z.number().min(0).max(100).optional(),
  interval:z.number().min(.01).max(180).optional(),duration:z.number().min(2).max(120).optional(),
  speed:z.number().min(1).max(10).optional(),distance:z.number().min(2).max(20).optional()
});
const pursueComponent = z.object({
  stopDistance:z.number().min(0).max(10).optional(),
  channel:z.string().trim().min(1).max(40).optional(),speed:z.number().min(1).max(10).optional(),hideUntilTriggered:z.boolean().optional(),
  vision:z.object({range:z.number().min(2).max(20),angle:z.number().min(20).max(360)}).optional()
});
const variableName = z.string().trim().min(1).max(40);
const variableValue = z.number().min(-1000000).max(1000000);
const baseWeaponId = z.enum(Object.keys(weapons));
const weaponId = z.preprocess(canonicalWeaponId,z.string().refine(id=>Boolean(weaponById(id)||importedWeapon(id))));
const weaponCopy = z.object({
  base:baseWeaponId,name:z.string().trim().min(1).max(60),
  capacity:z.number().int().min(1).max(999),reload:z.number().int().min(100).max(60000),damage:z.number().int().min(0).max(10000).optional()
});
const eventIdentity={
  startDelay:z.number().nonnegative().optional(),
  eventId:z.number().int().positive().optional(),
  eventName:z.string().trim().min(1).max(60).optional()
};
const statusRef=z.object({target:z.union([z.literal('player'),z.uuid()]),status:z.enum(Object.keys(statusLabels)),not:z.boolean().optional()});
const eventRule = z.object({
  statusWatch:statusRef.optional(),statusCondition:statusRef.optional(),
  ...eventIdentity,
  graph:z.object({
    custom:z.boolean().optional(),
    data:z.enum(['status','health','maxHealth','points','random','variable','booleanVariable','add','subtract','multiply','divide','eq','ne','gt','lt','gte','lte','and','or','not']).optional(),
    boolA:z.boolean().optional(),boolB:z.boolean().optional(),
    a:z.number().finite().optional(),b:z.number().finite().optional(),
    variable:variableName.optional(),
    min:z.number().finite().optional(),max:z.number().finite().optional(),
    inputs:z.record(z.string().regex(/^[a-zA-Z0-9.]{1,32}$/),z.number().int().positive()).optional(),
    input:z.number().int().positive().optional(),
    x:z.number().finite(),y:z.number().finite(),
    next:z.number().int().positive().optional(),no:z.number().int().positive().optional(),
    delay:z.number().nonnegative().optional(),
    test:z.object({source:z.enum(['variable','item']),name:variableName,comparison:z.enum(['eq','gte','lte']),value:variableValue}).optional()
  }).optional(),
  event:z.enum([...statusTriggers,'manual','enter','exit','while','interact','hit','destroyed','near','vehicleEnter','vehicleExit','racePass','pathArrival','inventoryDeliver','dialogueChoice','inventoryCollect','receiveHit','keyPressed','seePlayer']),
  chance:z.number().min(0).max(100),
  interval:z.number().min(.01).max(180),
  distance:z.number().min(.3).max(20).optional(),
  visionAngle:z.number().min(20).max(360).optional(),
  pathPoint:z.number().int().min(1).max(maxPathPoints+1).optional(),
  inventoryItem:variableName.optional(),
  dialogueReply:z.uuid().optional(),
  inputKey:z.string().regex(/^[a-z0-9 ]$/).optional(),
  maxHealth:z.number().int().min(0).max(100).optional(),
  itemCondition:z.object({item:variableName,amount:z.number().int().min(1).max(999)}).optional(),
  variableCondition:z.object({
    name:variableName,comparison:z.enum(['eq','gte','lte']),value:z.number().min(-1000000).max(1000000)
  }).optional(),
  actions:z.array(z.union([
    z.object({action:z.enum(['enable','disable']),channel:z.string().trim().min(1).max(40),execution:z.enum(['one','all'])}),
    z.object({action:z.enum(['createBoolean','setBoolean']),name:variableName,value:z.boolean()}),
    z.object({action:z.enum(['createVariable','setVariable','addVariable']),name:variableName,value:variableValue}),
    z.object({action:z.enum(['openDoor','closeDoor'])}),
    z.object({action:z.literal('unlockAchievement'),text:z.string().trim().min(1).max(60),amount:z.number().int().min(1).max(100)}),
    z.object({action:z.enum(['showMessage','consoleLog']),text:z.string().trim().min(1).max(160)}),
    z.object({action:z.literal('playSound'),sound:z.union([z.enum(['chime','alert','pickup','dawn']),z.uuid()])}),
    z.object({action:z.literal('collectObject'),target:z.uuid()}),
    z.object({action:z.literal('chainEvent'),customOnly:z.boolean().optional(),eventId:z.number().int().positive(),delay:z.number().nonnegative()}),
    z.object({action:z.literal('callScript'),target:z.union([z.literal('player'),z.uuid()]),method:z.string().regex(/^[a-zA-Z_]\w{0,39}$/)}),
    z.object({action:z.literal('readProperty'),target:z.uuid(),property:z.string().max(80),name:variableName.optional()})
      .refine(({property})=>readableProperty(objectProperty(property))),
    z.object({action:z.literal('changeProperty'),target:z.uuid(),property:z.string().max(80),
      value:z.union([z.number(),z.boolean(),z.string().max(160)])})
      .refine(({property,value})=>validPropertyValue(objectProperty(property),value),'Propriedade ou valor inválido.'),
    z.object({action:z.enum(['giveItem','removeItem']),item:variableName,amount:z.number().int().min(1).max(999)}),
    z.object({action:z.literal('addScore'),amount:variableValue.int()}),
    z.object({action:z.literal('punchPlayer'),target:z.uuid(),amount:z.number().int().min(1).max(1000),range:z.number().min(.1).max(10)}),
    z.object({action:z.enum(['lightOn','lightOff','particlesOn','particlesOff','cameraOn','cameraOff','playTween','stopTween']),target:z.uuid(),slot:z.enum(['tween','tween2']).optional()}),
    z.object({action:z.enum(['flashlightOn','flashlightOff'])}),
    z.object({action:z.literal('changeScene'),scene:z.union([z.literal('initial'),z.uuid()]),arrival:z.uuid().optional(),
      keepHealth:z.boolean(),keepInventory:z.boolean(),keepScore:z.boolean()}),
    z.object({action:z.literal('alertPursuer'),target:z.uuid()}),
    z.object({action:z.literal('animateModel'),target:z.uuid(),clip:itemName}),
    z.object({action:z.literal('animateCharacter'),target:z.uuid(),animation:z.enum(Object.keys(characterAnimations))}),
    z.object({action:z.literal('equipWeapon'),weapon:weaponId}),
    z.object({action:z.literal('unequipWeapon')}),
    z.object({action:z.literal('completeObjective'),target:z.uuid()}),
    z.object({action:z.enum(['startObjectives','completeMission','saveProgress','loadProgress','toggleSound','toggleFullscreen','quitGame'])}),
    z.object({action:z.enum(['healPlayer','damagePlayer']),amount:z.number().int().min(1).max(100)}),
    z.object({action:z.literal('teleportPlayer'),x:z.number().min(-80).max(80),y:z.number().min(0).max(40),z:z.number().min(-80).max(80)})
  ])).max(12)
});
const dialogue=z.object({
  prompt:z.string().trim().min(1).max(70).optional(),
  name:z.string().trim().min(1).max(60),start:z.uuid(),
  lines:z.array(z.object({id:z.uuid(),text:z.string().trim().min(1).max(500),
    replies:z.array(z.object({id:z.uuid(),text:z.string().trim().min(1).max(100),next:z.uuid().nullable(),
      requires:z.object({item:variableName,amount:z.number().int().min(1).max(999)}).optional()})).max(maxDialogueReplies)
  })).min(1).max(maxDialogueLines)
}).refine(({start,lines})=>{
  const lineIds=new Set(lines.map(line=>line.id));
  const replies=lines.flatMap(line=>line.replies);
  return lineIds.size===lines.length && lineIds.has(start) && new Set(replies.map(reply=>reply.id)).size===replies.length &&
    replies.every(reply=>reply.next===null || lineIds.has(reply.next));
},'O diálogo contém falas ou respostas inválidas.');
const placement = z.object({
  triggerEvent:z.object(eventIdentity).optional(),
  dialogue:dialogue.optional(),
  eventRules:z.array(eventRule).optional(),
  encounter:encounter.optional(),
  activation:z.object({channel:z.string().trim().min(1).max(40),startsDisabled:z.boolean().optional()}).optional(),
  features:z.object({pursue:pursueComponent.optional()}).optional(),
  components:z.object({
    camera:z.object({fov:z.number().min(10).max(120),color:partColor.optional(),alpha:z.number().min(0).max(1).optional(),startsOff:z.boolean().optional()}).optional(),
    tween:tweenSchema.optional(),tween2:tweenSchema.optional(),
    pursue:pursueComponent.optional(),
    checkpoint:z.object({}).optional(),
    seats:z.array(z.object({role:z.enum(['driver','passenger']),x:z.number().min(-8).max(8),
      y:z.number().min(.3).max(8),z:z.number().min(-8).max(8)})).min(1).max(maxSeats)
      .refine(seats=>seats.filter(seat=>seat.role==='driver').length<=1).optional(),
    vehicle:z.object({maxSpeed:z.number().min(3).max(35),acceleration:z.number().min(1).max(30),
      driveMode:z.enum(['manual','assisted','cpu']).optional(),trackWidth:z.number().min(0).max(24).optional(),botSpeed:z.number().min(0).max(35).optional(),steering:z.number().min(.5).max(4),seatHeight:z.number().min(.3).max(8)}).optional(),
    path:z.object({pauseWhenHidden:z.boolean().optional(),speed:z.number().min(.2).max(20),repeat:z.enum(['once','loop','pingpong']),startPause:z.number().min(0).max(60),
      points:z.array(z.object({x:z.number().min(-80).max(80),y:z.number().min(-40).max(40),z:z.number().min(-80).max(80),
        pause:z.number().min(0).max(60)})).min(1).max(maxPathPoints)}).optional(),
    water:z.object({depth:z.number().min(.5).max(12),speed:z.number().min(1).max(10),
      direction:z.number().min(-360).max(360).optional(),strength:z.number().min(0).max(10).optional()}).optional(),
    raceGate:z.object({order:z.number().int().min(1).max(30),finish:z.boolean(),laps:z.number().int().min(1).max(10),
      radius:z.number().min(.5).max(12),vehicleOnly:z.boolean(),countdown:z.number().int().min(1).max(15).optional()}).optional(),
    health:z.object({health:z.number().int().min(1).max(10000),hide:z.boolean(),showBar:z.boolean().optional(),multiplier:z.number().min(.01).max(100).optional(),
      damage:z.preprocess(normalizeWeaponDamage,z.partialRecord(z.enum(Object.keys(weapons)),z.number().int().min(0).max(10000)))}).optional(),
    light:localLightSchema.optional(),
    particles:z.object({color:partColor,rate:z.number().int().min(1).max(60),lifetime:z.number().min(.1).max(4),
      size:z.number().min(.05).max(2),speed:z.number().min(-8).max(8),spread:z.number().min(0).max(8),
      gravity:z.number().min(-12).max(12),offset:z.number().min(-8).max(12),startsOff:z.boolean().optional()}).optional(),
    inventoryPickup:z.object({item:variableName,amount:z.number().int().min(1).max(999),onTouch:z.boolean(),perPlayer:z.boolean().optional()}).optional(),
    damageOnTouch:z.object({
      amount:z.number().int().min(1).max(100),interval:z.number().min(.2).max(30)
    }).optional(),
    healOnTouch:z.object({
      amount:z.number().int().min(1).max(100),consume:z.boolean()
    }).optional()
  }).optional(),
  id:z.uuid(),assetId:z.string().max(64),behavior,color:partColor.optional(),name:z.string().trim().min(1).max(60).optional(),groupId:z.uuid().optional(),groupName:z.string().trim().min(1).max(60).optional(),
  x:z.number().min(-80).max(80),y:z.number().min(-8).max(40),z:z.number().min(-80).max(80),
  rotation:angle,rotationX:angle.default(0),rotationZ:angle.default(0),scale,scaleY:scale.optional(),scaleZ:scale.optional()
}).transform(({features,components,...object})=>({
  ...object,scaleY:object.scaleY ?? object.scale,scaleZ:object.scaleZ ?? object.scale,
  components:features || components ? {...features,...components} : undefined
}));
const sceneEvent = eventRule.omit({maxHealth:true,itemCondition:true}).extend({event:z.enum([...statusTriggers,'manual','start','update','timer','scriptSignal']),signal:z.string().max(60).optional()});
const gameCategory = z.enum(Object.keys(gameCategories));
const sceneSchema = z.object({
  eventSequence:z.number().int().nonnegative().optional(),
  vector:createVectorSceneSchema(eventRule).optional(),
  terrain:z.object({heights:z.array(z.number().min(-8).max(12)).length(terrainGrid**2),color:z.string().regex(/^#[a-f0-9]{6}$/i),
    materials:z.array(z.union([z.number().int().min(0).max(terrainPaintPalette.length-1),partColor])).length(terrainPaintGrid**2).optional()}).nullable().optional(),
  category:gameCategory.optional(),
  scripts:z.array(z.object({
    name:z.string().trim().min(1).max(60),code:z.string().max(24000),
    bindings:z.array(z.object({target:z.union([z.literal('player'),z.uuid()]),
      values:z.record(z.string().regex(/^[a-zA-Z_]\w{0,39}$/),z.union([z.number(),z.boolean(),z.string().max(200)]))
    })).max(240)
  })).max(32).optional(),
  objects:z.array(placement).max(240),
  objectives:z.array(z.object({id:z.uuid(),title:z.string().trim().min(1).max(90)})).max(12)
    .refine(stages=>new Set(stages.map(stage=>stage.id)).size===stages.length).optional(),
  lighting:z.object({zenith:partColor.optional(),sky:z.string().regex(/^#[a-f0-9]{6}$/i),ambient:z.number().min(0).max(4),sun:z.number().min(0).max(5),
    shadows:z.boolean().optional(),sunColor:z.string().regex(/^#[a-f0-9]{6}$/i),fog:z.boolean(),visibility:z.number().min(10).max(150)}).partial().optional(),
  hud:z.object({health:z.boolean(),collectibles:z.boolean(),points:z.boolean(),inventory:z.boolean(),objectives:z.boolean(),objectivesAtStart:z.boolean()}).partial().optional(),
  sceneRules:z.array(sceneEvent).optional(),
  playerSettings:z.object({
    modelRig:z.object({height:z.number().min(.1).max(24),parts:z.array(z.enum(['body','head','leftArm','rightArm','leftLeg','rightLeg'])).max(40)}).optional(),
    orbitStart:z.object({shoulder:z.number().min(-1).max(1).optional(),pitch:z.number().min(.15).max(1.23),distance:z.number().min(2.5).max(24)}).optional(),
    enabled:z.boolean().optional(),weapon:weaponId.nullable(),health:z.number().int().min(1).max(1000),speed:z.number().min(.5).max(20).optional(),
    jumpHeight:z.number().min(.2).max(8).optional(),jumpDuration:z.number().min(.25).max(2.5).optional(),
    maxJumps:z.number().int().min(1).max(8).optional(),restartOnDeath:z.boolean().optional(),camera:z.enum(['both','third','first','platform','elevated']),cameraDistance:z.number().min(6).max(36).optional(),appearance:appearanceSchema.optional(),
    flashlight:z.object({color:partColor,intensity:z.number().min(.1).max(120),range:z.number().min(1).max(30),
      angle:z.number().min(10).max(140),startsOn:z.boolean()}).optional(),
    friendlyFire:z.boolean().optional(),meleeAssist:z.boolean().optional(),punchDamage:z.number().int().min(1).max(1000).optional(),punchRange:z.number().min(.1).max(10).optional()}).optional(),
  playerRules:z.array(eventRule.extend({event:z.enum([...statusTriggers,'manual','jump','damage','death','shoot','receiveHit','keyPressed','missionCompleted','inventoryCollect',...movementEvents,...playerInventoryEvents])})).optional()
})
  .refine(scene=>eventEntries(scene).every(({rule})=>!rule.actions||rule.actions.length||rule.graph),'Evento sem ações.')
  .refine(uniqueEvents,'IDs e nomes de eventos devem ser únicos na cena.')
  .refine(({objects})=>objects.filter(object=>object.components?.light).length<=12,'Use até 12 luzes locais por cena.')
  .refine(({objects})=>new Set(objects.map(o=>o.id)).size===objects.length,'IDs de objetos repetidos.')
  .refine(({objects})=>objects.every(o=>{
    const fixed = {'trigger-zone':'trigger','monster-spawn':'monster-spawn'};
    if (fixed[o.assetId]) return !o.dialogue && o.behavior===fixed[o.assetId] && !o.components?.pursue && !o.components?.damageOnTouch && !o.components?.healOnTouch && !o.components?.checkpoint && !o.components?.vehicle && !o.components?.seats && !o.components?.water && !o.components?.path && !o.components?.raceGate && !o.components?.health && !o.components?.light && !o.components?.particles && !o.components?.inventoryPickup && !o.activation;
    if (o.behavior==='door') return o.assetId==='house-door';
    return !Object.values(fixed).includes(o.behavior);
  }),'Comportamento incompatível com a peça.');

const sceneName=z.string().trim().min(1).max(60);
const world=sceneSchema.safeExtend({
  title:z.string().trim().min(1).max(80),
  achievements:z.array(z.object({
    id:z.string().trim().min(1).max(60),name:z.string().trim().min(1).max(60),
    description:z.string().trim().max(200),points:z.number().int().min(1).max(100)
  })).max(200).refine(list=>new Set(list.map(a=>a.id.toLowerCase())).size===list.length,'IDs de conquistas repetidos.').optional(),
  firstSceneName:sceneName.optional(),
  startScene:z.union([z.literal('initial'),z.uuid()]).optional(),
  scenes:z.array(sceneSchema.safeExtend({id:z.uuid(),name:sceneName})).max(maxProjectScenes-1).optional()
}).refine(data=>!data.scenes || new Set(data.scenes.map(scene=>scene.id)).size===data.scenes.length,'IDs de cenas repetidos.')
  .refine(data=>!data.startScene || data.startScene==='initial' || data.scenes?.some(scene=>scene.id===data.startScene),'Cena inicial indisponível.');

const app = express();
app.disable('x-powered-by');
if (publicOrigin) {
  const address = new URL(publicOrigin);
  if (address.protocol!=='https:' || address.origin!==publicOrigin || !process.env.DATABASE_URL) {
    throw new Error('PUBLIC_ORIGIN exige uma origem HTTPS e DATABASE_URL.');
  }
  app.set('trust proxy',1);
  app.use((req,res,next)=>{
    if (req.path==='/api/health' && req.get('host')==='127.0.0.1:7777') return next();
    if (!req.secure || req.get('host')!==address.host) return res.sendStatus(421);
    // Keep SAMEORIGIN as a fallback for browsers without frame-ancestors.
    if (req.path==='/' || req.path.endsWith('.html')) {
      res.set('Content-Security-Policy',"frame-ancestors 'self' https://miauengine.site https://www.miauengine.site");
    }
    res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN'});
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin')!==publicOrigin) return res.sendStatus(403);
    next();
  });
}
attachProjectFiles(app,{getDb:()=>db,starter,world,model,weaponCopy,appearanceSchema,characterItem,generatedItemData});
const parseJson=express.json({limit:'128kb'});
const parseProjectJson=express.json({limit:'2mb'});
app.use((req,res,next)=>{
  const project=req.path==='/api/catalog'||req.path.startsWith('/api/catalog/')||/^\/api\/(worlds\/?$|exports\/|publications\/|account\/(drafts|shared-drafts|invite)\/)/.test(req.path);
  (project ? parseProjectJson : parseJson)(req,res,next);
});
app.use('/vendor/monaco',express.static(join(root,'node_modules','monaco-editor','min','vs')));
app.get('/game-worker.js',async(req,res)=>res.type('js').send(await scriptBundle()));
app.use('/vendor/three',express.static(join(root,'node_modules','three')));
app.use(express.static(join(root,'public')));
let db;
let server;
let roomServer;
app.get('/api/health', async (_,res)=>{
  await db.query('SELECT 1');
  res.json({status:'ok'});
});
app.get('/api/catalog', async (req,res)=>{
  const account=await accountFor(db,req);
  const {rows}=await db.query(
    `SELECT c.item,c.archived_at IS NOT NULL AS archived,
      COALESCE(c.owner_id,m.owner_id) AS owner_id
      FROM catalog c LEFT JOIN uploaded_models m ON m.id=c.id
      WHERE ($1 OR c.archived_at IS NULL)
      ORDER BY c.created_at DESC,c.id`,[req.query.includeArchived==='1']
  );
  res.set('Cache-Control','no-store').json([...publicCatalog,...rows.map(({item,archived,owner_id})=>({
    ...item,archived,canArchive:['ia','model','imported','weapon'].includes(item.source) &&
      (owner_id ? account?.id===owner_id : !publicOrigin)
  }))]);
});
app.post('/api/catalog/weapons',requirePublishingAccount,async (req,res)=>{
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const data = weaponCopy.parse(req.body);
  const item = {...data,id:randomUUID(),source:'weapon'};
  const owner = await accountFor(db,req);
  await db.query('INSERT INTO catalog (id,item,owner_id) VALUES ($1,$2,$3)',[item.id,item,owner?.id ?? null]);
  registerWeaponCopy(item);
  res.status(201).json({...item,canArchive:true});
});
app.put('/api/catalog/weapons/:id',async (req,res)=>{
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const id = z.uuid().parse(req.params.id);
  const changes = weaponCopy.omit({base:true}).parse(req.body);
  const owner = await accountFor(db,req);
  const {rows:[row]} = await db.query(
    `UPDATE catalog SET item=item || $2::jsonb
      WHERE id=$1 AND item->>'source'='weapon' AND archived_at IS NULL
        AND (owner_id=$3::uuid OR ($4 AND owner_id IS NULL))
      RETURNING item`,[id,changes,owner?.id ?? null,!publicOrigin]
  );
  if (!row) return res.status(404).json({error:'Arma indisponível ou sem permissão para editar.'});
  registerWeaponCopy(row.item);
  res.json({...row.item,canArchive:true});
});
app.patch('/api/catalog/:id',async (req,res)=>{
  if(!sameOrigin(req))return res.status(403).json({error:'Origem inválida.'});
  const id=z.uuid().parse(req.params.id);
  const {archived}=z.object({archived:z.boolean()}).parse(req.body);
  const account=await accountFor(db,req);
  const {rows:[row]}=await db.query(
    `UPDATE catalog c SET archived_at=CASE WHEN $4 THEN COALESCE(c.archived_at,now()) ELSE NULL END
      WHERE c.id=$1 AND c.item->>'source' IN ('ia','model','imported','weapon')
        AND (COALESCE(c.owner_id,(SELECT m.owner_id FROM uploaded_models m WHERE m.id=c.id))=$2::uuid
          OR ($3 AND c.owner_id IS NULL AND NOT EXISTS (SELECT 1 FROM uploaded_models m WHERE m.id=c.id)))
      RETURNING c.item`,[id,account?.id ?? null,!publicOrigin,archived]
  );
  if(!row)return res.status(404).json({error:'Item indisponível ou sem permissão para alterá-lo.'});
  if (row.item.source==='weapon') registerWeaponCopy({...row.item,archived});
  res.json({...row.item,archived,canArchive:true});
});

async function requirePublishingAccount(req,res,next) {
  if (publicOrigin && !await accountFor(db,req)) return res.status(401).json({error:'Entre na sua conta para continuar.'});
  next();
}
function generatedItemData(data) {
  const {name,parts,collision,animations}=data;
  return {name,parts,animations:animations ?? [],collision:collision ?? 'none',behavior:['bounds','parts'].includes(collision)?'solid':'decor'};
}
app.post('/api/catalog', requirePublishingAccount, async (req,res)=>{
  const data=generatedItemData(model.parse(req.body));
  const item={...data,id:randomUUID(),source:'model',revision:0};
  const owner=await accountFor(db,req);
  await db.query('INSERT INTO catalog (id,item,owner_id) VALUES ($1,$2,$3)',[item.id,item,owner?.id ?? null]);
  res.status(201).json({...item,canArchive:true});
});
app.put('/api/catalog/:id',async (req,res)=>{
  if(!sameOrigin(req))return res.status(403).json({error:'Origem inválida.'});
  const id=z.uuid().parse(req.params.id);
  const {revision,...modelData}=model.safeExtend({revision:z.number().int().min(0).max(2147483646)}).parse(req.body);
  const data=generatedItemData(modelData);
  const owner=await accountFor(db,req);
  const {rows:[result]}=await db.query(
    `WITH editable AS (
      SELECT id FROM catalog WHERE id=$1 AND item->>'source' IN ('ia','model') AND archived_at IS NULL
        AND (owner_id=$2::uuid OR ($3 AND owner_id IS NULL))
    ), saved AS (
      UPDATE catalog c SET item=c.item || $4::jsonb || jsonb_build_object('revision',$5::integer+1)
        FROM editable WHERE c.id=editable.id AND c.archived_at IS NULL
        AND COALESCE((c.item->>'revision')::integer,0)=$5 RETURNING c.item
    ) SELECT EXISTS(SELECT 1 FROM editable) AS allowed,(SELECT item FROM saved) AS item`,
    [id,owner?.id ?? null,!publicOrigin,data,revision]
  );
  if(!result.allowed)return res.status(404).json({error:'Item indisponível ou sem permissão para editar.'});
  if(!result.item)return res.status(409).json({error:'O item mudou em outra aba. Reabra o modelo para editar a versão atual.'});
  res.json({...result.item,archived:false,canArchive:true});
});
function characterItem(name,appearance){
  const avatar = makeAvatar(appearance);
  poseAvatar(avatar,{lift:standingHalfHeight});
  const bounds = new Box3().setFromObject(avatar,true);
  const center = bounds.getCenter(new Vector3()), size = bounds.getSize(new Vector3());
  disposeAvatar(avatar);
  const item = {id:randomUUID(),name,appearance,source:'character',prefab:'character',behavior:'decor',color:appearance.shirt,
    parts:[{shape:'box',color:appearance.shirt,x:center.x,y:center.y,z:center.z,w:size.x,h:size.y,d:size.z,rx:0,ry:0,rz:0}]};
  return item;
}
app.post('/api/catalog/characters',requirePublishingAccount,async (req,res)=>{
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const {name,appearance} = z.object({name:z.string().trim().min(1).max(60),appearance:appearanceSchema}).parse(req.body);
  const item=characterItem(name,appearance);
  await db.query('INSERT INTO catalog (id,item) VALUES ($1,$2)',[item.id,item]);
  res.status(201).json(item);
});
async function missingAssets(data) {
  const ids = [...new Set([data,...(data.scenes ?? [])].flatMap(scene=>scene.objects.map(o=>o.assetId)))].filter(id=>!starter.some(item=>item.id===id));
  if (!ids.length) return false;
  const {rowCount} = await db.query("SELECT id FROM catalog WHERE id = ANY($1::text[]) AND item->>'source' IS DISTINCT FROM 'weapon'",[ids]);
  return rowCount!==ids.length;
}
app.post('/api/exports/:format',async (req,res)=>{
  const format = z.enum(['html5',...desktopFormats]).parse(req.params.format);
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const scene = world.parse(req.body);
  try {
    const options = {root,db,starter,scene};
    res.set('Cache-Control','no-store');
    if (format!=='html5') {
      const zip = await exportDesktop(format,options);
      res.attachment('miau-engine-'+format+'.zip');
      await pipeline(zip,res);
    } else {
      res.attachment('miau-engine-html5.zip').send(await exportHtml5(options));
    }
  } catch (error) {
    if (!res.headersSent && [400,413,503].includes(error.status)) return res.status(error.status).json({error:error.message});
    throw error;
  }
});
app.post('/api/worlds', async (req,res)=>{
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const owner = await accountFor(db,req);
  if (!owner) return res.status(401).json({error:'Entre na sua conta para publicar.'});
  const data = world.parse(req.body);
  if (await missingAssets(data)) return res.status(400).json({error:'O mundo contém itens fora do catálogo.'});
  const id = randomUUID();
  await db.query('INSERT INTO worlds (id,data,owner_id) VALUES ($1,$2,$3)',[id,data,owner.id]);
  res.status(201).json({id});
});

const publicationWrite = z.object({scene:world,version:z.number().int().min(0).max(2147483646)});
app.put('/api/publications/:id', async (req,res)=>{
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const owner = await accountFor(db,req);
  if (!owner) return res.status(401).json({error:'Entre na sua conta para publicar.'});
  const publication = z.uuid().parse(req.params.id);
  const key = /^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization') ?? '')?.[1];
  const {scene:data,version} = publicationWrite.parse(req.body);
  const keyHash = key ? createHash('sha256').update(key).digest('hex') : '';
  if (await missingAssets(data)) return res.status(400).json({error:'O mundo contém itens fora do catálogo.'});
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const {rows:[current]} = await client.query('SELECT key_hash,version,owner_id FROM publications WHERE id=$1 FOR UPDATE',[publication]);
    const owns = current?.owner_id ? current.owner_id===owner?.id : Boolean(key && current?.key_hash===keyHash);
    if ((current && !owns) || (!current && version!==0)) {
      await client.query('ROLLBACK');
      return res.status(403).json({error:'Este navegador não tem a chave desta publicação.'});
    }
    if (current && current.version!==version) {
      await client.query('ROLLBACK');
      return res.status(409).json({error:'A publicação mudou em outra aba. Reabra o rascunho antes de atualizar.'});
    }
    const id = randomUUID();
    const next = version+1;
    await client.query('INSERT INTO worlds (id,data,publication_id,owner_id) VALUES ($1,$2,$3,$4)',[id,data,publication,owner.id]);
    if (current) {
      await client.query('UPDATE publications SET world_id=$2,version=$3,owner_id=COALESCE(owner_id,$4) WHERE id=$1',[publication,id,next,owner?.id ?? null]);
    } else {
      await client.query('INSERT INTO publications (id,key_hash,world_id,version,owner_id) VALUES ($1,$2,$3,$4,$5)',[publication,keyHash,id,next,owner?.id ?? null]);
    }
    await client.query('COMMIT');
    res.status(current ? 200 : 201).json({id,version:next});
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code==='23505') return res.status(409).json({error:'A publicação mudou em outra aba. Reabra o rascunho antes de atualizar.'});
    throw error;
  } finally {
    client.release();
  }
});
app.get('/api/publications/:id', async (req,res)=>{
  const id = z.uuid().parse(req.params.id);
  const {rows:[publication]} = await db.query('SELECT world_id AS id,version FROM publications WHERE id=$1 AND hidden_at IS NULL',[id]);
  if (!publication) return res.status(404).json({error:'Publicação não encontrada.'});
  res.set('Cache-Control','no-store').json(publication);
});
app.get('/api/worlds', async (req,res)=>{
  const query = z.string().trim().max(80).parse(req.query.q ?? '');
  const offset = z.coerce.number().int().min(0).max(100000).parse(req.query.offset ?? 0);
  const category = z.union([gameCategory,z.literal('')]).parse(req.query.category ?? '');
  const sort = z.enum(['recent','popular']).parse(req.query.sort ?? 'recent');
  const order = sort==='popular' ? 'plays DESC, w.created_at DESC, w.id DESC' : 'w.created_at DESC, w.id DESC';
  const pageSize = 24;
  const {rows} = await db.query(
    "SELECT w.id, w.publication_id AS publication, w.data->>'title' AS title, COALESCE(w.data->>'category',$5) AS category, a.name AS creator, COALESCE(p.play_count,w.play_count) AS plays, jsonb_array_length(w.data->'objects') AS objects "+
    "FROM worlds w LEFT JOIN publications p ON p.id=w.publication_id "+
    "JOIN accounts a ON a.id=COALESCE(p.owner_id,w.owner_id) "+
    "WHERE w.hidden_at IS NULL AND p.hidden_at IS NULL AND (w.publication_id IS NULL OR p.world_id=w.id) AND strpos(lower(w.data->>'title'),lower($1))>0 AND ($4='' OR COALESCE(w.data->>'category',$5)=$4) "+
    `ORDER BY ${order} LIMIT $2 OFFSET $3`,
    [query,pageSize+1,offset,category,defaultCategory]
  );
  res.set('Cache-Control','no-store').json({worlds:rows.slice(0,pageSize),nextOffset:rows.length>pageSize ? offset+pageSize : null});
});
app.post('/api/worlds/:id/play', async (req,res)=>{
  if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
  const id = z.uuid().parse(req.params.id);
  if(id===vaultId)return res.sendStatus(204);
  const {rows} = await db.query(
    `WITH visible AS (
      SELECT w.id,w.publication_id FROM worlds w
      LEFT JOIN publications p ON p.id=w.publication_id
      WHERE w.id=$1 AND w.hidden_at IS NULL AND p.hidden_at IS NULL
      AND COALESCE(p.owner_id,w.owner_id) IS NOT NULL
    ), counted_publication AS (
      UPDATE publications p SET play_count=p.play_count+1
      FROM visible v WHERE p.id=v.publication_id AND p.hidden_at IS NULL
      RETURNING p.id
    ), counted_world AS (
      UPDATE worlds w SET play_count=w.play_count+1
      FROM visible v WHERE w.id=v.id AND v.publication_id IS NULL AND w.hidden_at IS NULL
      RETURNING w.id
    )
    SELECT id FROM counted_publication UNION ALL SELECT id FROM counted_world`,[id]
  );
  if (!rows.length) return res.status(404).json({error:'Jogo não encontrado.'});
  res.status(204).end();
});
app.get('/sala-cofre',(req,res)=>res.redirect('/?jogo='+vaultId+'&sala=cc000000-7777-4000-8000-000000000002'));
const loadVisibleWorld = id=>id===vaultId?{rows:[{data:world.parse(vaultExample())}]}:db.query('SELECT w.data FROM worlds w LEFT JOIN publications p ON p.id=w.publication_id WHERE w.id=$1 AND w.hidden_at IS NULL AND p.hidden_at IS NULL',[id]);
app.get('/api/worlds/:id', async (req,res)=>{
  const id = z.uuid().parse(req.params.id);
  const {rows} = await loadVisibleWorld(id);
  if (!rows.length) return res.status(404).json({error:'Mundo não encontrado.'});
  res.json(rows[0].data);
});
attachBit(app);
attachAccounts(app,()=>db,world);
attachAchievements(app,()=>db);
attachSounds(app,()=>db);
attachModels(app,()=>db);
attachModeration(app,()=>db,ids=>roomServer?.closeWorlds(ids));
app.use((error,req,res,next)=>{
  if (error instanceof z.ZodError || error.status===400 || error.status===413)
    return res.status(error.status || 400).json({error:'Dados inválidos. Confira os campos e limites.'});
  console.error(error);
  res.status(500).json({error:'Erro no servidor.'});
});
async function shutdown() {
  roomServer?.stop();
  if (server) await new Promise(resolve=>server.close(resolve));
  await db?.end();
  if (embedded) await embedded.stop().catch(()=>{});
}
try {
  db = await openDatabase();
  await db.query(`CREATE TABLE IF NOT EXISTS catalog (id text PRIMARY KEY, item jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS worlds (id uuid PRIMARY KEY, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
    ALTER TABLE worlds ADD COLUMN IF NOT EXISTS publication_id uuid;
    CREATE TABLE IF NOT EXISTS publications (
      id uuid PRIMARY KEY,key_hash text NOT NULL,world_id uuid NOT NULL REFERENCES worlds(id),version integer NOT NULL
    );
    CREATE TABLE IF NOT EXISTS accounts (
      id uuid PRIMARY KEY,name text NOT NULL,email text UNIQUE NOT NULL,salt text NOT NULL,password_hash text NOT NULL,avatar jsonb
    );
    CREATE TABLE IF NOT EXISTS achievements(
      account_id uuid REFERENCES accounts(id) ON DELETE CASCADE,
      badge text NOT NULL, points integer NOT NULL CHECK(points>0),
      unlocked_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(account_id,badge)
    );
    ALTER TABLE catalog ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES accounts(id);
    ALTER TABLE catalog ADD COLUMN IF NOT EXISTS archived_at timestamptz;
    CREATE TABLE IF NOT EXISTS account_sessions (
      token_hash text PRIMARY KEY,account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,expires_at timestamptz NOT NULL
    );
    CREATE TABLE IF NOT EXISTS uploaded_models (
      id text PRIMARY KEY REFERENCES catalog(id) ON DELETE CASCADE,owner_id uuid NOT NULL REFERENCES accounts(id),data bytea NOT NULL
    );
    CREATE INDEX IF NOT EXISTS uploaded_models_owner ON uploaded_models(owner_id);
    CREATE TABLE IF NOT EXISTS uploaded_sounds (
      id uuid PRIMARY KEY,name text NOT NULL,owner_id uuid NOT NULL REFERENCES accounts(id),data bytea NOT NULL
    );
    CREATE INDEX IF NOT EXISTS uploaded_sounds_owner ON uploaded_sounds(owner_id);
    ALTER TABLE publications ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES accounts(id);
    CREATE TABLE IF NOT EXISTS account_drafts (
      id uuid NOT NULL,owner_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      data jsonb NOT NULL,publication_id uuid REFERENCES publications(id),updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(id,owner_id)
    );
    ALTER TABLE account_drafts ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
    ALTER TABLE account_drafts ADD COLUMN IF NOT EXISTS invite_id uuid;
    CREATE UNIQUE INDEX IF NOT EXISTS draft_invite_idx ON account_drafts(invite_id) WHERE invite_id IS NOT NULL;
    CREATE TABLE IF NOT EXISTS draft_collaborators (
      draft_id uuid NOT NULL,owner_id uuid NOT NULL,member_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      role text NOT NULL CHECK (role IN ('viewer','editor')),
      PRIMARY KEY(draft_id,owner_id,member_id),
      FOREIGN KEY(draft_id,owner_id) REFERENCES account_drafts(id,owner_id) ON DELETE CASCADE,
      CHECK (owner_id<>member_id)
    );
    CREATE INDEX IF NOT EXISTS draft_collaborators_member ON draft_collaborators(member_id);
    ALTER TABLE accounts ADD COLUMN IF NOT EXISTS moderator boolean NOT NULL DEFAULT false;
    ALTER TABLE worlds ADD COLUMN IF NOT EXISTS hidden_at timestamptz;
    ALTER TABLE worlds ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES accounts(id);
    ALTER TABLE publications ADD COLUMN IF NOT EXISTS hidden_at timestamptz;
    ALTER TABLE publications ADD COLUMN IF NOT EXISTS play_count bigint NOT NULL DEFAULT 0;
    ALTER TABLE worlds ADD COLUMN IF NOT EXISTS play_count bigint NOT NULL DEFAULT 0;
    CREATE TABLE IF NOT EXISTS game_reports (
      id uuid PRIMARY KEY,world_id uuid NOT NULL REFERENCES worlds(id) ON DELETE CASCADE,subject_id uuid NOT NULL,
      reporter_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,reason text NOT NULL,details text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),reviewed_at timestamptz,decision text
    );
    CREATE UNIQUE INDEX IF NOT EXISTS game_reports_open ON game_reports(subject_id,reporter_id) WHERE reviewed_at IS NULL;
    CREATE TABLE IF NOT EXISTS moderation_actions (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,report_id uuid NOT NULL REFERENCES game_reports(id) ON DELETE CASCADE,
      moderator_id uuid REFERENCES accounts(id) ON DELETE SET NULL,decision text NOT NULL,created_at timestamptz NOT NULL DEFAULT now()
    );`);
  const {rows:weaponCopies} = await db.query("SELECT item,archived_at IS NOT NULL AS archived FROM catalog WHERE item->>'source'='weapon'");
  for (const {item,archived} of weaponCopies) registerWeaponCopy({...item,archived});
  const port = Number(process.env.PORT || 7777);
  server = await new Promise((resolve,reject)=>{
    const listener = app.listen(port,process.env.HOST || '127.0.0.1',()=>resolve(listener));
    listener.once('error',reject);
  });
  roomServer = attachRooms(server,async id=>{
    const example=await exampleProject(id);
    if(example){
      const project=world.parse(example);
      if(id===exampleWorld('porto'))project.eliminationSpawns=portSpawns;
      return project;
    }
    const {rows} = await loadVisibleWorld(id);
    const data = rows[0]?.data;
    if (!data) return null;
    const custom = [...new Set([data,...(data.scenes ?? [])].flatMap(scene=>scene.objects.map(object=>object.assetId)))].filter(id=>!starter.some(asset=>asset.id===id));
    const definitions = custom.length ? await db.query('SELECT item FROM catalog WHERE id=ANY($1::text[])',[custom]) : {rows:[]};
    return {...data,assetDefinitions:definitions.rows.map(row=>row.item)};
  },publicOrigin);
  console.log('Miau Engine: http://localhost:'+port);
  for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>shutdown().finally(()=>process.exit()));
} catch(error) {
  console.error(error);
  await shutdown();
  process.exitCode=1;
}