import express from 'express';
import { randomUUID } from 'node:crypto';
import { Box3, Vector3 } from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { z } from 'zod';
import { accountFor,sameOrigin } from './accounts.js';

const maxModelBytes = 4*1024*1024;
const accountQuota = 20*1024*1024;

export function inspectModel(text) {
  let faces=0, groups=0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.length>4096 || !/^(?:v|vt|vn|f|o|g|s|usemtl|mtllib)\s/.test(line)) return null;
    if ((line.startsWith('o ') || line.startsWith('g ') || line.startsWith('usemtl ')) && ++groups>128) return null;
    if (/^f\s/.test(line)) {
      const vertices = line.split(/\s+/).length-1;
      if (vertices<3 || vertices>32 || (faces+=vertices-2)>30000) return null;
    }
  }
  if (!faces) return null;
  let parsed;
  try { parsed = new OBJLoader().parse(text); } catch { return null; }
  const bounds = new Box3();
  let triangles = 0, valid = true;
  parsed.traverse(mesh=>{
    if (!mesh.isMesh) return;
    const {position,normal,uv,color} = mesh.geometry.attributes;
    triangles += position.count/3;
    if ([position,normal,uv,color].some(attribute=>attribute && !attribute.array.every(Number.isFinite))) {
      valid = false;
      return;
    }
    mesh.geometry.computeBoundingBox();
    bounds.union(mesh.geometry.boundingBox);
  });
  const size = bounds.getSize(new Vector3());
  const extent = Math.max(size.x,size.y,size.z);
  if (!valid || !triangles || triangles>30000 || !Number.isFinite(extent) || extent<=1e-7) return null;
  const pivot = bounds.getCenter(new Vector3());
  pivot.y = bounds.min.y;
  const scale = 2/extent;
  size.multiplyScalar(scale);
  size.set(Math.max(.03,size.x),Math.max(.03,size.y),Math.max(.03,size.z));
  return {pivot:pivot.toArray(),scale,size:size.toArray()};
}

export function attachModels(app,getDb) {
  app.get('/api/models/:id',async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const {rows:[model]} = await getDb().query('SELECT data FROM uploaded_models WHERE id=$1',[id]);
    if (!model) return res.sendStatus(404);
    res.set({'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'}).send(model.data);
  });
  app.post('/api/models',async (req,res,next)=>{
    if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
    const account = await accountFor(getDb(),req);
    if (!account) return res.status(401).json({error:'Entre na sua conta para importar modelos.'});
    res.locals.modelOwner = account.id;
    next();
  },express.raw({type:'application/octet-stream',limit:maxModelBytes}),async (req,res)=>{
    const {name,color} = z.object({
      name:z.string().trim().min(1).max(60),color:z.string().regex(/^#[a-f\d]{6}$/i)
    }).parse(req.query);
    const bytes = req.body;
    const model = Buffer.isBuffer(bytes) && inspectModel(bytes.toString('utf8'));
    if (!model) return res.status(400).json({error:'Use um OBJ com faces válidas, de até 4 MB e 30.000 triângulos.'});
    const [w,h,d] = model.size;
    const id = randomUUID();
    const item = {id,name,color,source:'imported',behavior:'solid',model:{pivot:model.pivot,scale:model.scale},
      parts:[{shape:'box',color,x:0,y:h/2,z:0,w,h,d,rx:0,ry:0,rz:0}]};
    const client = await getDb().connect();
    const owner = res.locals.modelOwner;
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[owner]);
      const {rows:[usage]} = await client.query('SELECT COALESCE(sum(octet_length(data)),0) AS bytes FROM uploaded_models WHERE owner_id=$1',[owner]);
      if (Number(usage.bytes)+bytes.length>accountQuota) {
        await client.query('ROLLBACK');
        return res.status(409).json({error:'Sua biblioteca atingiu o limite de 20 MB de modelos.'});
      }
      await client.query('INSERT INTO catalog (id,item) VALUES ($1,$2)',[id,item]);
      await client.query('INSERT INTO uploaded_models (id,owner_id,data) VALUES ($1,$2,$3)',[id,owner,bytes]);
      await client.query('COMMIT');
    } catch(error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    res.status(201).json({...item,canArchive:true});
  });
}
