import {projectAchievements} from './project-achievements.js';
import {achievements} from './public/achievement-list.js';
import {accountFor,sameOrigin} from './accounts.js';

// Sample entries have no credentials or account records.
const samples=['PixelPaw','MintComet','LunaByte','CloudFox','SkyPebble','OrbitCat','NovaFin','BlueSprout','CocoaBot','SunnyAce'];
export function attachAchievements(app,getDb){
  app.post('/api/achievements',async(req,res)=>{
    if(!sameOrigin(req))return res.sendStatus(403);
    const db=getDb(),user=await accountFor(db,req);
    if(!user)return res.sendStatus(401);
    let item=achievements.find(x=>x.id===req.body?.id);
    if(req.body?.world){
      const {world,name}=req.body;
      if(typeof world!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(world)||typeof name!=='string'||name.length>60)return res.sendStatus(400);
      const {rows:[game]}=await db.query('SELECT w.data,coalesce(w.publication_id,w.id) AS namespace FROM worlds w LEFT JOIN publications p ON w.publication_id=p.id WHERE w.id=$1 AND w.hidden_at IS NULL AND p.hidden_at IS NULL',[world]);
      if(!game)return res.sendStatus(404);
      const key=name.trim().toLowerCase();
      const points=projectAchievements(game.data).get(key);
      if(!points)return res.sendStatus(400);
      item={id:game.namespace+'.'+key,points};
    }
    if(!item)return res.sendStatus(400);
    const result=await db.query('INSERT INTO achievements(account_id,badge,points) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',[user.id,item.id,item.points]);
    res.json({unlocked:result.rowCount===1,points:item.points});
  });
  app.get('/api/achievements',async(req,res)=>{
    const db=getDb(),user=await accountFor(db,req);
    let prefix='';
    if(req.query.world){
      if(typeof req.query.world!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(req.query.world))return res.sendStatus(400);
      const {rows:[game]}=await db.query('SELECT coalesce(w.publication_id,w.id) AS namespace FROM worlds w LEFT JOIN publications p ON w.publication_id=p.id WHERE w.id=$1 AND w.hidden_at IS NULL AND p.hidden_at IS NULL',[req.query.world]);
      if(!game)return res.sendStatus(404);
      prefix=game.namespace+'.';
    }
    const rows=user?(await db.query('SELECT badge FROM achievements WHERE account_id=$1 AND starts_with(badge,$2)',[user.id,prefix])).rows:[];
    res.set('Cache-Control','private, no-store').json({unlocked:rows.map(r=>r.badge.slice(prefix.length))});
  });
  app.get('/api/ranking',async(req,res)=>{
    const db=getDb(),user=await accountFor(db,req);
    const page=Math.min(10000000,Math.max(1,parseInt(req.query.page,10)||1));
    const {rows}=await db.query(`
      WITH players AS (
        SELECT a.id::text AS key,a.name,coalesce(sum(t.points),0)::int AS points,false AS sample
        FROM accounts a LEFT JOIN achievements t ON a.id=t.account_id GROUP BY a.id
        UNION ALL SELECT name,name,(11-i)::int,true FROM unnest($1::text[]) WITH ORDINALITY d(name,i)
      ), ranked AS (
        SELECT *,row_number() OVER (ORDER BY points DESC,sample,name,key)::int AS rank,count(*) OVER ()::int AS total
        FROM players
      )
      SELECT name,points,sample,rank,total,coalesce(key=$2,false) AS mine FROM ranked
      WHERE rank BETWEEN $3 AND $4 OR key=$2 ORDER BY rank
    `,[samples,user?.id,(page-1)*10+1,page*10]);
    const unlocked=user?(await db.query('SELECT badge FROM achievements WHERE account_id=$1',[user.id])).rows.map(r=>r.badge):[];
    res.set('Cache-Control','private, no-store').json({page,total:rows[0]?.total||0,me:rows.find(r=>r.mine),unlocked,
      players:rows.filter(r=>Math.ceil(r.rank/10)===page)});
  });
}
