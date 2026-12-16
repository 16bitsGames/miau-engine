import express from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { accountFor,sameOrigin } from './accounts.js';

const maxSoundBytes = 4*1024*1024;
const accountQuota = 32*1024*1024;

export function isPcmWave(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length<44 || bytes.toString('ascii',0,4)!=='RIFF' ||
      bytes.toString('ascii',8,12)!=='WAVE' || bytes.readUInt32LE(4)!==bytes.length-8) return false;
  let format, dataBytes;
  for (let offset=12;offset<bytes.length;) {
    if (offset+8>bytes.length) return false;
    const type = bytes.toString('ascii',offset,offset+4);
    const size = bytes.readUInt32LE(offset+4);
    const start = offset+8;
    offset = start+size+(size%2);
    if (offset>bytes.length) return false;
    if (type==='fmt ') {
      if (format || size<16 || bytes.readUInt16LE(start)!==1) return false;
      const channels = bytes.readUInt16LE(start+2);
      const frequency = bytes.readUInt32LE(start+4);
      const bits = bytes.readUInt16LE(start+14);
      const block = channels*bits/8;
      if (![1,2].includes(channels) || frequency<8000 || frequency>48000 ||
          ![8,16,24,32].includes(bits) || bytes.readUInt16LE(start+12)!==block ||
          bytes.readUInt32LE(start+8)!==frequency*block) return false;
      format = {frequency,block};
    } else if (type==='data') {
      if (dataBytes!==undefined || !format || !size) return false;
      dataBytes = size;
    }
  }
  return Boolean(format && dataBytes && dataBytes%format.block===0 &&
    dataBytes/format.block/format.frequency<=30);
}

export function attachSounds(app,getDb) {
  app.get('/api/sounds',async (_,res)=>{
    const {rows} = await getDb().query('SELECT id,name FROM uploaded_sounds ORDER BY name,id');
    res.json(rows);
  });
  app.get('/api/sounds/:id',async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const {rows:[sound]} = await getDb().query('SELECT data FROM uploaded_sounds WHERE id=$1',[id]);
    if (!sound) return res.sendStatus(404);
    res.set({'Content-Type':'audio/wav','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'}).send(sound.data);
  });
  app.post('/api/sounds',async (req,res,next)=>{
    if (!sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
    const db = getDb();
    const account = await accountFor(db,req);
    if (!account) return res.status(401).json({error:'Entre na sua conta para importar sons.'});
    res.locals.soundOwner = account.id;
    next();
  },express.raw({type:'audio/wav',limit:maxSoundBytes}),async (req,res)=>{
    const name = z.string().trim().min(1).max(80).parse(req.query.name);
    if (!isPcmWave(req.body)) return res.status(400).json({error:'Use um WAV PCM mono ou estéreo de até 30 segundos.'});
    const db = getDb();
    const owner = res.locals.soundOwner;
    const client = await db.connect();
    const id = randomUUID();
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[owner]);
      const {rows:[usage]} = await client.query('SELECT COALESCE(sum(octet_length(data)),0) AS bytes FROM uploaded_sounds WHERE owner_id=$1',[owner]);
      if (Number(usage.bytes)+req.body.length>accountQuota) {
        await client.query('ROLLBACK');
        return res.status(409).json({error:'Sua biblioteca atingiu o limite de 32 MB de áudio.'});
      }
      await client.query('INSERT INTO uploaded_sounds (id,name,owner_id,data) VALUES ($1,$2,$3,$4)',[id,name,owner,req.body]);
      await client.query('COMMIT');
    } catch(error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    res.status(201).json({id,name});
  });
}
