import { z } from 'zod';

const base = '/api/account/drafts/:id/collaborators';
const shared = '/api/account/shared-drafts/:owner/:id';
const missing = 'Rascunho compartilhado indisponível.';

export const openInvite=getDb=>async(req,res)=>{
  const token=z.uuid().parse(req.body?.token);
  const {rows:[draft]}=await getDb().query('SELECT data,revision FROM account_drafts WHERE invite_id=$1',[token]);
  if(!draft)return res.status(404).json({error:missing});
  res.json({...draft.data,revision:draft.revision,role:'editor'});
};

export function attachDraftSharing(app,getDb,world,email) {
  // Only the owner can issue or withdraw a link. Repeated creation is idempotent.
  for(const method of ['post','delete'])app[method](base+'/link',async(req,res)=>{
    const id=z.uuid().parse(req.params.id);
    const {rows:[draft]}=await getDb().query(
      'UPDATE account_drafts SET invite_id=CASE WHEN $3 THEN COALESCE(invite_id,gen_random_uuid()) ELSE NULL END WHERE id=$1 AND owner_id=$2 RETURNING invite_id',
      [id,req.account.id,method==='post']);
    if(!draft)return res.status(404).json({error:missing});
    res.json({token:draft.invite_id});
  });
  app.put('/api/account/invite/save',async(req,res)=>{
    const {token,scene,revision}=z.object({token:z.uuid(),scene:world,revision:z.int().nonnegative()}).parse(req.body);
    // Lock and recheck the link before changing either the draft or membership.
    const {rows:[result]}=await getDb().query(`
      WITH active AS (SELECT id,owner_id,revision FROM account_drafts WHERE invite_id=$1 FOR UPDATE),
      saved AS (UPDATE account_drafts d SET data=$2,revision=d.revision+1,updated_at=now()
        FROM active a WHERE d.id=a.id AND d.owner_id=a.owner_id AND a.revision=$3 AND d.invite_id=$1
        AND NOT EXISTS (SELECT 1 FROM draft_collaborators c WHERE c.draft_id=a.id AND c.owner_id=a.owner_id AND c.member_id=$4 AND c.role='viewer')
        RETURNING d.id,d.owner_id,d.revision),
      joined AS (INSERT INTO draft_collaborators(draft_id,owner_id,member_id,role)
        SELECT id,owner_id,$4,'editor' FROM saved WHERE owner_id<>$4 ON CONFLICT DO NOTHING)
      SELECT a.id,a.owner_id AS owner,a.revision AS previous,s.revision FROM active a LEFT JOIN saved s ON true`,
      [token,scene,revision,req.account.id]);
    if(!result)return res.status(404).json({error:missing});
    if(result.previous!==revision)return res.status(409).json({error:'O rascunho mudou. Reabra o projeto para carregar a versão mais recente.'});
    if(result.revision===null)return res.status(403).json({error:'Você não tem permissão para editar este rascunho.'});
    res.json(result);
  });
  app.get(base,async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const db = getDb();
    const {rows:[draft]}=await db.query('SELECT invite_id FROM account_drafts WHERE id=$1 AND owner_id=$2',[id,req.account.id]);
    if (!draft)
      return res.status(404).json({error:'Rascunho não encontrado na sua conta.'});
    const {rows} = await db.query(
      'SELECT a.id,a.name,a.email,c.role FROM draft_collaborators c JOIN accounts a ON a.id=c.member_id WHERE c.draft_id=$1 AND c.owner_id=$2 ORDER BY a.name,a.id',
      [id,req.account.id]
    );
    res.json({collaborators:rows,token:draft.invite_id});
  });
  app.put(base,async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const data = z.object({email,role:z.enum(['viewer','editor'])}).parse(req.body);
    const result = await getDb().query(
      'INSERT INTO draft_collaborators (draft_id,owner_id,member_id,role) '+
      'SELECT d.id,d.owner_id,a.id,$4 FROM account_drafts d JOIN accounts a ON a.email=$3 AND a.id<>d.owner_id WHERE d.id=$1 AND d.owner_id=$2 '+
      'ON CONFLICT (draft_id,owner_id,member_id) DO UPDATE SET role=EXCLUDED.role RETURNING member_id',
      [id,req.account.id,data.email,data.role]
    );
    if (!result.rowCount) return res.status(404).json({error:'Conta colaboradora ou rascunho indisponível.'});
    res.json({});
  });
  app.delete(base+'/:member',async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const member = z.uuid().parse(req.params.member);
    await getDb().query('DELETE FROM draft_collaborators WHERE draft_id=$1 AND owner_id=$2 AND member_id=$3',[id,req.account.id,member]);
    res.json({});
  });
  app.get(shared,async (req,res)=>{
    const owner = z.uuid().parse(req.params.owner);
    const id = z.uuid().parse(req.params.id);
    const {rows:[draft]} = await getDb().query(
      'SELECT d.data,d.revision,c.role FROM account_drafts d JOIN draft_collaborators c ON c.draft_id=d.id AND c.owner_id=d.owner_id WHERE d.id=$1 AND d.owner_id=$2 AND c.member_id=$3',
      [id,owner,req.account.id]
    );
    if (!draft) return res.status(404).json({error:missing});
    res.json({...draft.data,revision:draft.revision,role:draft.role});
  });
  app.put(shared,async (req,res)=>{
    const owner = z.uuid().parse(req.params.owner);
    const id = z.uuid().parse(req.params.id);
    const {scene,revision} = z.object({scene:world,revision:z.number().int().min(0)}).parse(req.body);
    const {rows:[result]} = await getDb().query(
      "WITH access AS (SELECT role FROM draft_collaborators WHERE draft_id=$1 AND owner_id=$2 AND member_id=$3), "+
      "saved AS (UPDATE account_drafts SET data=$4,revision=revision+1,updated_at=now() WHERE id=$1 AND owner_id=$2 AND revision=$5 "+
      "AND EXISTS (SELECT 1 FROM access WHERE role='editor') RETURNING revision) "+
      "SELECT (SELECT role FROM access) AS role,(SELECT revision FROM saved) AS revision",
      [id,owner,req.account.id,scene,revision]
    );
    if (result.role!=='editor') return res.status(403).json({error:'Você não tem permissão para editar este rascunho.'});
    if (result.revision===null) return res.status(409).json({error:'O rascunho mudou. Reabra o projeto para carregar a versão mais recente.'});
    res.json({id,revision:result.revision});
  });
}
