import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { accountFor,sameOrigin } from './accounts.js';

export function attachModeration(app,getDb,closeWorldRooms) {
  app.use('/api/moderation',async (req,res,next)=>{
    res.set('Cache-Control','no-store');
    if (req.method!=='GET' && !sameOrigin(req)) return res.status(403).json({error:'Origem inválida.'});
    req.account = await accountFor(getDb(),req);
    if (!req.account) return res.status(401).json({error:'Entre na sua conta para continuar.'});
    next();
  });
  app.post('/api/moderation/reports',async (req,res)=>{
    const {world,reason,details} = z.object({
      world:z.uuid(),reason:z.enum(['inappropriate','harassment','copyright','other']),
      details:z.string().trim().max(500).default('')
    }).parse(req.body);
    const db = getDb();
    const {rows:[target]} = await db.query(
      'SELECT w.id,w.publication_id FROM worlds w LEFT JOIN publications p ON p.id=w.publication_id '+
      'WHERE w.id=$1 AND w.hidden_at IS NULL AND p.hidden_at IS NULL',[world]);
    if (!target) return res.status(404).json({error:'Jogo indisponível para denúncia.'});
    const {rowCount} = await db.query(
      'INSERT INTO game_reports (id,world_id,subject_id,reporter_id,reason,details) VALUES ($1,$2,$3,$4,$5,$6) '+
      'ON CONFLICT (subject_id,reporter_id) WHERE reviewed_at IS NULL DO NOTHING',
      [randomUUID(),world,target.publication_id ?? world,req.account.id,reason,details]);
    if (!rowCount) return res.status(409).json({error:'Você já enviou uma denúncia em análise para este jogo.'});
    res.status(201).json({});
  });
  app.use('/api/moderation/review',(req,res,next)=>{
    if (!req.account.moderator) return res.status(403).json({error:'Acesso reservado à moderação.'});
    next();
  });
  app.get('/api/moderation/review',async (req,res)=>{
    const status = z.enum(['pending','reviewed','hidden']).parse(req.query.status ?? 'pending');
    const offset = z.coerce.number().int().min(0).max(100000).parse(req.query.offset ?? '0');
    const {rows} = await getDb().query(
      "SELECT r.id,r.world_id AS world,r.reason,r.details,r.created_at,r.decision,w.data->>'title' AS title, "+
      "(w.hidden_at IS NOT NULL OR p.hidden_at IS NOT NULL) AS hidden FROM game_reports r JOIN worlds w ON w.id=r.world_id "+
      "LEFT JOIN publications p ON p.id=w.publication_id WHERE CASE $1 WHEN 'pending' THEN r.reviewed_at IS NULL "+
      "WHEN 'hidden' THEN (w.hidden_at IS NOT NULL OR p.hidden_at IS NOT NULL) AND r.decision='hide' ELSE r.reviewed_at IS NOT NULL END "+
      "ORDER BY r.created_at DESC,r.id DESC LIMIT 51 OFFSET $2",
      [status,offset]);
    res.json({reports:rows.slice(0,50),nextOffset:rows.length>50 ? offset+50 : null});
  });
  app.put('/api/moderation/review/:id',async (req,res)=>{
    const id = z.uuid().parse(req.params.id);
    const {decision} = z.object({decision:z.enum(['dismiss','hide','restore'])}).parse(req.body);
    const client = await getDb().connect();
    let affected = [];
    try {
      await client.query('BEGIN');
      const {rows:[report]} = await client.query(
        'SELECT r.world_id,w.publication_id FROM game_reports r JOIN worlds w ON w.id=r.world_id WHERE r.id=$1 FOR UPDATE OF r',[id]);
      if (!report) {
        await client.query('ROLLBACK');
        return res.status(404).json({error:'Denúncia não encontrada.'});
      }
      if (decision!=='dismiss') {
        const hidden = decision==='hide';
        if (report.publication_id) {
          await client.query('UPDATE publications SET hidden_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1',[report.publication_id,hidden]);
          if (hidden) affected = (await client.query('SELECT id FROM worlds WHERE publication_id=$1',[report.publication_id])).rows.map(row=>row.id);
        } else {
          await client.query('UPDATE worlds SET hidden_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1',[report.world_id,hidden]);
          if (hidden) affected = [report.world_id];
        }
      }
      await client.query('UPDATE game_reports SET decision=$2,reviewed_at=now() WHERE id=$1',[id,decision]);
      await client.query('INSERT INTO moderation_actions (report_id,moderator_id,decision) VALUES ($1,$2,$3)',[id,req.account.id,decision]);
      await client.query('COMMIT');
    } catch(error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    closeWorldRooms(affected);
    res.json({});
  });
}
