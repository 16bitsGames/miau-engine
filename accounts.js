import { appearanceSchema } from './appearance-schema.js';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { attachDraftSharing,openInvite } from './draft-sharing.js';
import { z } from 'zod';

const derive = promisify(scrypt);
export const digest = value=>createHash('sha256').update(value).digest('hex');
const cookieName = 'mundo_session';
const sessionAge = 30*24*60*60;
const email = z.string().trim().email().max(160).transform(value=>value.toLowerCase());
const password = z.string().min(8).max(128);
const attempts = new Map();
function allowAttempt(ip) {
  const now = Date.now();
  for (const [key,state] of attempts) if (state.until<=now) attempts.delete(key);
  const state = attempts.get(ip) ?? {count:0,until:now+60000};
  attempts.set(ip,state);
  return ++state.count<=30;
}
function tokenFrom(req) {
  return (req.get('cookie') ?? '').match(/(?:^|;\s*)mundo_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}
export async function accountFor(db,req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const {rows:[account]} = await db.query(
    'SELECT a.id,a.name,a.email,a.avatar,a.moderator FROM accounts a JOIN account_sessions s ON s.account_id=a.id WHERE s.token_hash=$1 AND s.expires_at>now()',
    [digest(token)]
  );
  return account ?? null;
}
export function sameOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host===req.get('host'); } catch { return false; }
}
function setSessionCookie(req,res,token,age=sessionAge) {
  res.cookie(cookieName,token,{httpOnly:true,sameSite:'lax',secure:req.secure,path:'/',maxAge:age*1000});
}
async function startSession(db,req,res,account) {
  const token = randomBytes(32).toString('hex');
  const previous = tokenFrom(req);
  if (previous) await db.query('DELETE FROM account_sessions WHERE token_hash=$1',[digest(previous)]);
  await db.query('INSERT INTO account_sessions (token_hash,account_id,expires_at) VALUES ($1,$2,now()+interval \'30 days\')',[digest(token),account.id]);
  setSessionCookie(req,res,token);
}
export async function claimPublication(db,owner,id,key) {
  const {rows:[claimed]} = await db.query(
    'UPDATE publications SET owner_id=$2 WHERE id=$1 AND (owner_id=$2 OR (owner_id IS NULL AND key_hash=$3)) RETURNING id,version',
    [id,owner,key ? digest(key) : '']
  );
  return claimed;
}
export function attachAccounts(app,getDb,world) {
  const credentials = z.object({email,password});
  const registration = credentials.extend({name:z.string().trim().min(2).max(40)});
  const draftData = z.object({scene:world,revision:z.number().int().min(0).optional(),publication:z.object({
    id:z.uuid(),key:z.string().regex(/^[a-f0-9]{64}$/).optional()
  }).optional()});
  app.use('/api/account',(req,res,next)=>{
    res.set('Cache-Control','no-store');
    if (req.method!=='GET' && !sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
    next();
  });
  app.get('/api/account/session',async (req,res)=>res.json({account:await accountFor(getDb(),req)}));
  app.post('/api/account/register',async (req,res)=>{
    if (!allowAttempt(req.ip)) return res.status(429).json({error:'Muitas tentativas. Aguarde um minuto.'});
    const data = registration.parse(req.body);
    const salt = randomBytes(16).toString('hex');
    const hash = (await derive(data.password,salt,64)).toString('hex');
    const db = getDb();
    const {rows:[account]} = await db.query(
      'INSERT INTO accounts (id,name,email,salt,password_hash) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING RETURNING id,name,email,avatar',
      [randomUUID(),data.name,data.email,salt,hash]
    );
    if (!account) return res.status(409).json({error:'Já existe uma conta com esse e-mail.'});
    await startSession(db,req,res,account);
    res.status(201).json({account});
  });
  app.post('/api/account/login',async (req,res)=>{
    if (!allowAttempt(req.ip)) return res.status(429).json({error:'Muitas tentativas. Aguarde um minuto.'});
    const data = credentials.parse(req.body);
    const db = getDb();
    const {rows:[record]} = await db.query('SELECT id,name,email,avatar,salt,password_hash FROM accounts WHERE email=$1',[data.email]);
    const supplied = await derive(data.password,record?.salt ?? 'mundo-lab-login-placeholder',64);
    if (!record || !timingSafeEqual(supplied,Buffer.from(record.password_hash,'hex'))) {
      return res.status(401).json({error:'E-mail ou senha incorretos.'});
    }
    const {salt,password_hash,...account} = record;
    await startSession(db,req,res,account);
    res.json({account});
  });
  app.post('/api/account/logout',async (req,res)=>{
    const token = tokenFrom(req);
    if (token) await getDb().query('DELETE FROM account_sessions WHERE token_hash=$1',[digest(token)]);
    setSessionCookie(req,res,'',0);
    res.json({});
  });
  app.post('/api/account/invite/open',openInvite(getDb));
  app.use('/api/account',async (req,res,next)=>{
    req.account = await accountFor(getDb(),req);
    if (!req.account) return res.status(401).json({error:'Entre na sua conta para continuar.'});
    next();
  });
  app.put('/api/account/avatar',async (req,res)=>{
    const avatar = appearanceSchema.parse(req.body);
    await getDb().query('UPDATE accounts SET avatar=$2 WHERE id=$1',[req.account.id,avatar]);
    res.json({avatar});
  });
  app.get('/api/account/drafts',async (req,res)=>{
    const {rows} = await getDb().query(
      "SELECT d.id,d.owner_id AS owner,d.data->>'title' AS title,COALESCE(c.role,'owner') AS role FROM account_drafts d LEFT JOIN draft_collaborators c ON c.draft_id=d.id AND c.owner_id=d.owner_id AND c.member_id=$1 WHERE d.owner_id=$1 OR c.member_id=$1 ORDER BY d.updated_at DESC",
      [req.account.id]
    );
    res.json({drafts:rows});
  });
  app.get('/api/account/drafts/:id',async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const {rows:[draft]} = await getDb().query(
      'SELECT d.data,d.revision,p.id AS publication,p.version FROM account_drafts d LEFT JOIN publications p ON p.id=d.publication_id AND p.owner_id=d.owner_id WHERE d.id=$1 AND d.owner_id=$2',
      [id,req.account.id]
    );
    if (!draft) return res.status(404).json({error:'Rascunho não encontrado na sua conta.'});
    res.json({...draft.data,revision:draft.revision,publication:draft.publication ? {id:draft.publication,version:draft.version} : undefined});
  });
  app.put('/api/account/drafts/:id',async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const {scene,publication,revision} = draftData.parse(req.body);
    const db = getDb();
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      let link;
      if (publication) {
        link = await claimPublication(client,req.account.id,publication.id,publication.key);
        if (!link) {
          await client.query('ROLLBACK');
          return res.status(403).json({error:'Não foi possível vincular essa publicação à sua conta.'});
        }
      }
      const {rows:[saved]} = await client.query(
        'INSERT INTO account_drafts (id,owner_id,data,publication_id) VALUES ($1,$2,$3,$4) ON CONFLICT (id,owner_id) DO UPDATE SET data=EXCLUDED.data,publication_id=COALESCE(EXCLUDED.publication_id,account_drafts.publication_id),updated_at=now(),revision=account_drafts.revision+1 WHERE account_drafts.revision=$5 RETURNING revision',
        [id,req.account.id,scene,link?.id ?? null,revision ?? null]
      );
      if (!saved) {
        await client.query('ROLLBACK');
        return res.status(409).json({error:'O rascunho mudou. Reabra o projeto para carregar a versão mais recente.'});
      }
      await client.query('COMMIT');
      res.json({id,revision:saved.revision,publication:link});
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  });
  attachDraftSharing(app,getDb,world,email);
}
