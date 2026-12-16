import express from 'express';
import {randomUUID} from 'node:crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
import {z} from 'zod';
import {accountFor,sameOrigin} from './accounts.js';
import {inspectModel} from './models.js';
import {isPcmWave} from './sounds.js';
import {registerWeaponCopy} from './public/weapons.js';
import {projectResources,collectResources,httpError} from './html5-export.js';

const scope=new AsyncLocalStorage();
export const importedWeapon=id=>scope.getStore()?.has(id);
const MB=1024*1024;
const format='miau-engine-project';
const archive=z.object({
  format:z.literal(format),version:z.literal(1),scene:z.unknown(),
  catalog:z.array(z.object({id:z.uuid(),source:z.enum(['ia','model','character','weapon','imported'])}).passthrough()),
  models:z.array(z.object({id:z.uuid(),data:z.string()})),
  sounds:z.array(z.object({id:z.uuid(),name:z.string().trim().min(1).max(80),data:z.string()}))
});
function requireValid(ok){
  if(!ok)throw httpError(400,'Projeto inválido ou incompleto.');
}
function unpack(list){
  const result=new Map();
  for(const {id,name,data} of list){
    requireValid(!result.has(id)&&data.length<=Math.ceil(4*MB/3)*4);
    const bytes=Buffer.from(data,'base64');
    requireValid(bytes.length>0&&bytes.length<=4*MB&&bytes.toString('base64')===data);
    result.set(id,{id:randomUUID(),name,bytes});
  }
  return result;
}
function prepare(file,schemas){
  const {world,model,weaponCopy,appearanceSchema,characterItem,generatedItemData,starter}=schemas;
  const {catalog,models,sounds,scene:raw}=archive.parse(file);
  requireValid(Buffer.byteLength(JSON.stringify(raw??null))<=2*MB);
  const weaponIds=new Set(catalog.filter(i=>i.source==='weapon').map(i=>i.id));
  const scene=scope.run(weaponIds,()=>world.parse(raw));
  const levels=[scene,...scene.scenes??[]];
  const missing=new Set(levels.flatMap(level=>level.objects.map(o=>o.assetId)));
  for(const item of starter)missing.delete(item.id);
  const audio=unpack(sounds),geometry=unpack(models),assets=new Map(),copies=new Map();
  const neededSounds=new Set(),neededWeapons=new Set();
  collectResources(scene,neededSounds,neededWeapons);
  requireValid(neededSounds.size===audio.size&&[...neededSounds].every(id=>audio.has(id)));
  for(const sound of audio.values())requireValid(isPcmWave(sound.bytes));
  for(const item of catalog){
    const {source,id}=item;
    if(source==='weapon'){
      requireValid(neededWeapons.delete(id));
      copies.set(id,{...weaponCopy.parse(item),id:randomUUID(),source});
      continue;
    }
    requireValid(missing.delete(id));
    if(source==='ia'||source==='model'){
      assets.set(id,{...generatedItemData(model.parse(item)),id:randomUUID(),source,revision:0});
      continue;
    }
    const name=z.string().trim().min(1).max(60).parse(item.name);
    if(source==='character'){
      assets.set(id,characterItem(name,appearanceSchema.parse(item.appearance)));
      continue;
    }
    const media=geometry.get(id);
    const shape=media&&inspectModel(media.bytes.toString('utf8'));
    requireValid(shape);
    const color=z.string().regex(/^#[a-f0-9]{6}$/i).parse(item.color);
    const [w,h,d]=shape.size;
    assets.set(id,{id:media.id,name,color,source,behavior:'solid',model:{pivot:shape.pivot,scale:shape.scale},
      parts:[{shape:'box',color,x:0,y:h/2,z:0,w,h,d,rx:0,ry:0,rz:0}]});
  }
  requireValid(!missing.size&&!neededWeapons.size&&[...geometry.keys()].every(id=>assets.get(id)?.model));
  // Only remap typed references. Never search and replace inside script code or dialogue.
  function remap(value){
    if(!value||typeof value!=='object')return;
    if(value.action==='playSound'&&audio.has(value.sound))value.sound=audio.get(value.sound).id;
    if(copies.has(value.weapon))value.weapon=copies.get(value.weapon).id;
    for(const child of Object.values(value))remap(child);
  }
  for(const level of levels)for(const obj of level.objects)if(assets.has(obj.assetId))obj.assetId=assets.get(obj.assetId).id;
  remap(scene);
  return {scene,assets,copies,geometry,audio};
}

async function saveCopy(db,owner,{scene,assets,copies,geometry,audio}){
  const client=await db.connect(),id=randomUUID();
  try{
    await client.query('BEGIN');
    await client.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[owner]);
    for(const [table,media,limit] of [['uploaded_models',geometry,20],['uploaded_sounds',audio,32]]){
      if(!media.size)continue;
      const {rows:[usage]}=await client.query('SELECT sum(octet_length(data)) AS bytes FROM '+table+' WHERE owner_id=$1',[owner]);
      const total=[...media.values()].reduce((n,m)=>n+m.bytes.length,Number(usage.bytes));
      if(total>limit*MB)throw httpError(409,'Espaço insuficiente para os recursos do projeto.');
    }
    for(const item of [...assets.values(),...copies.values()])
      await client.query('INSERT INTO catalog (id,item,owner_id) VALUES ($1,$2,$3)',[item.id,item,owner]);
    for(const m of geometry.values())
      await client.query('INSERT INTO uploaded_models (id,owner_id,data) VALUES ($1,$2,$3)',[m.id,owner,m.bytes]);
    for(const m of audio.values())
      await client.query('INSERT INTO uploaded_sounds (id,name,owner_id,data) VALUES ($1,$2,$3,$4)',[m.id,m.name,owner,m.bytes]);
    await client.query('INSERT INTO account_drafts (id,owner_id,data) VALUES ($1,$2,$3)',[id,owner,scene]);
    await client.query('COMMIT');
  }catch(error){
    await client.query('ROLLBACK');
    throw error;
  }finally{client.release()}
  for(const copy of copies.values())registerWeaponCopy(copy);
  return id;
}

export function attachProjectFiles(app,schemas){
  const {getDb,world,starter}=schemas;
  app.use('/api/project-files',(req,res,next)=>{
    res.set('Cache-Control','no-store');
    if(!sameOrigin(req)||!req.is('application/json'))return res.sendStatus(403);
    next();
  });
  app.post('/api/project-files/export',express.json({limit:'2mb'}),async(req,res)=>{
    const scene=world.parse(req.body);
    const {custom,weapons,models,sounds}=await projectResources({db:getDb(),starter,scene});
    const encode=({data,...meta})=>({...meta,data:data.toString('base64')});
    res.attachment('project.miau.json').json({format,version:1,scene,catalog:[...custom,...weapons],
      models:models.map(encode),sounds:sounds.map(encode)});
  });
  app.post('/api/project-files/import',async(req,res,next)=>{
    const account=await accountFor(getDb(),req);
    if(!account)return res.status(401).json({error:'Entre na sua conta para importar um projeto.'});
    res.locals.owner=account.id;
    next();
  },express.json({limit:'96mb'}),async(req,res)=>{
    const copy=prepare(req.body,schemas);
    const id=await saveCopy(getDb(),res.locals.owner,copy);
    res.status(201).json({id});
  });
  app.use('/api/project-files',(error,req,res,next)=>{
    if(error instanceof z.ZodError||error.status===400)return res.status(400).json({error:'Projeto inválido ou incompleto.'});
    if(error.status===409||error.status===413)return res.status(error.status).json({error:error.status===413?'Arquivo muito grande.':error.message});
    next(error);
  });
}
