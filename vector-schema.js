import { z } from 'zod';

const coordinate = z.number().finite().min(-4096).max(4096);
const color = z.string().regex(/^#[a-f0-9]{6}$/i);
export const tweenSchema=z.object({
  type:z.enum(['fade','position','rotation','scale']),autoPlay:z.boolean(),
  delay:z.number().nonnegative(),duration:z.number().nonnegative(),
  x:z.number(),y:z.number(),z:z.number(),alpha:z.number().min(0).max(1),color:color.optional()
});
const element = z.object({
  id:z.string().min(1).max(64),
  name:z.string().trim().min(1).max(60),
  type:z.enum(['rect','ellipse','text','path','bar','button','image']),
  image:z.string().max(1600000).regex(/^(?:data:image\/(?:png|jpeg|webp|gif);base64,[a-zA-Z0-9+/]+=*|\/examples\/[\w-]+\/ui\/(?:[\w-]+\/)?[\w-]+\.(?:png|jpe?g|webp|gif|svg))$/).optional(),
  font:z.enum(['','Playtime','serif','monospace']).optional(),
  capScale:z.boolean().optional(),textColor:color.optional(),
  modal:z.boolean().optional(),radius:z.number().min(0).max(540).optional(),grayscale:z.boolean().optional(),
  maxHeightPct:z.number().min(1).max(100).optional(),
  pill:z.boolean().optional(),typewriter:z.boolean().optional(),advanceText:z.boolean().optional(),scaleWidth:z.boolean().optional(),
  flipX:z.boolean().optional(),centerText:z.boolean().optional(),
  page:z.string().max(40).optional(),targetPage:z.string().max(40).optional(),
  visibleWhen:z.string().max(40).optional(),clickable:z.boolean().optional(),
  progressKey:z.string().max(40).optional(),travelKey:z.string().max(40).optional(),travel:z.number().min(-1920).max(1920).optional(),
  layer:z.enum(['hud','world','avatar']),
  tween:tweenSchema.optional(),tween2:tweenSchema.optional(),
  anchor:z.enum(['top-left','top-right','bottom-left','bottom-right','top-center','bottom-center','center']),
  x:coordinate,y:coordinate,w:z.number().min(1).max(1920),h:z.number().min(1).max(1080),
  fill:color,stroke:color,alpha:z.number().min(0).max(1).optional(),fillAlpha:z.number().min(0).max(1).optional(),strokeAlpha:z.number().min(0).max(1).optional(),strokeWidth:z.number().min(0).max(32),
  text:z.string().max(160),fontSize:z.number().min(8).max(100),
  points:z.array(z.tuple([coordinate,coordinate])).max(256).optional(),
  smooth:z.boolean().optional(),
  gradient:z.object({color,direction:z.enum(['vertical','horizontal','diagonal'])}).optional(),
  cuts:z.array(z.object({width:z.number().min(1).max(32),points:z.array(z.tuple([z.number().min(-8192).max(8192),z.number().min(-8192).max(8192)])).min(2).max(256)})).max(128).optional(),
  closed:z.boolean().optional(),
  pivotX:coordinate.optional(),
  pivotY:coordinate.optional(),
  parallax:z.number().min(0).max(1).optional(),
  collision:z.boolean().optional(),
  channel:z.string().trim().max(40).optional(),
  startsDisabled:z.boolean().optional(),
  spawn:z.boolean().optional(),
  touchDamage:z.number().int().min(0).max(1000).optional(),
  damageInterval:z.number().min(.2).max(30).optional(),
  receivesDamage:z.boolean().optional(),
  damageMultiplier:z.number().min(.01).max(100).optional(),
  maxHealth:z.number().int().min(1).max(10000).optional(),
  action:z.enum(['none','restart'])
}).refine(item=>item.type!=='path' || (item.points?.length ?? 0)>=2,'Um traço precisa de pelo menos dois pontos.');

const animationKey = z.object({
  time:z.number().int().min(0).max(60000),x:coordinate,y:coordinate,
  rz:z.number().min(-360).max(360),w:z.number().min(.05).max(8),h:z.number().min(.05).max(8)
});
const animation = z.object({
  id:z.uuid(),name:z.string().trim().min(1).max(60),
  layer:z.enum(['hud','world','avatar']),duration:z.number().int().min(100).max(60000),
  loop:z.boolean(),autoplay:z.boolean().optional(),trigger:z.literal('walking').optional(),
  tracks:z.array(z.object({part:z.string().min(1).max(64),keys:z.array(animationKey).min(1).max(100)})).max(97)
}).refine(clip=>new Set(clip.tracks.map(track=>track.part)).size===clip.tracks.length &&
  clip.tracks.every(({keys})=>keys.every((key,index)=>key.time<=clip.duration && (!index || keys[index-1].time<key.time))),
  'As faixas precisam ter quadros em ordem e dentro da duração.');

export const createVectorSceneSchema = eventRule=>z.object({
  mode:z.enum(['hud','2d']),
  pages:z.array(z.string().min(1).max(40)).max(64).optional(),
  animations:z.array(animation).max(8).optional(),
  elements:z.array(element.and(z.object({eventRules:z.array(eventRule.extend({event:z.union([eventRule.shape.event,z.literal('uiClick'),z.literal('uiStart')])})).optional()}))).max(512)
}).refine(data=>new Set(data.elements.map(item=>item.id)).size===data.elements.length,'IDs de elementos vetoriais repetidos.')
  .refine(data=>{
    const clips=data.animations ?? [];
    const parts=new Map(data.elements.map(item=>[item.id,item.layer]));
    const count=clips.reduce((total,clip)=>total+clip.tracks.reduce((sum,track)=>sum+track.keys.length,0),0);
    return count<=400 && new Set(clips.map(clip=>clip.id)).size===clips.length &&
      clips.every(clip=>clip.tracks.every(track=>track.part==='*' || parts.get(track.part)===clip.layer));
  },'Animações 2D com alvos inválidos ou mais de 400 quadros.');
