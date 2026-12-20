import {achievements} from './achievement-list.js';

let current,identity,registered;
export function configureAwards(items){
  registered=items;
  for(const key of seen)if(key.includes(':preview.'))seen.delete(key);
}
export function localUnlocks(world,user){
  const prefix=(user?.id||'guest')+':',scope=(world||'preview')+'.';
  const ids=new Set();
  for(const key of seen)if(key.startsWith(prefix)){
    const raw=key.slice(prefix.length);
    ids.add(raw.startsWith(scope)?raw.slice(scope.length):raw);
  }
  return ids;
}
const seen=new Set(),counts=new Map(),queue=[];
export function trackDemo(game,getAccount){
  current=game;
  identity=getAccount;
}
function show(){
  const toast=document.createElement('div');
  const {item,guest,preview}=queue[0];
  toast.translate=false;
  toast.setAttribute('role','status');
  toast.style.cssText='position:fixed;bottom:12%;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none;display:flex;align-items:center;gap:14px;background:#13152af7;color:white;border:1px solid #8de8cb;border-radius:28px;padding:12px 22px 12px 12px;box-shadow:0 12px 48px #0007;width:max-content;max-width:90vw;font:14px/1.4 system-ui';
  toast.innerHTML='<span style="border-radius:50%;background:#aaf6d7;color:#17453c;padding:9px;font-size:24px">🏆</span><div><strong style="color:#aaf6d7">Achievement unlocked</strong><br><b></b><br><small></small></div>';
  toast.querySelector('b').textContent=item.name+'  ·  +'+item.points+' G';
  toast.querySelector('small').textContent=preview?'Preview · No ranking points':guest?'Guest mode · Sign in to earn points':item.description;
  (document.fullscreenElement||document.body).append(toast);
  toast.animate([{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0',offset:.09},{opacity:1,offset:.88},{opacity:0}],3800);
  setTimeout(()=>{toast.remove();queue.shift();if(queue.length)show()},3800);
}
export async function unlockAchievement(id){
  if(!current||!id.startsWith(current+'.'))return;
  return award(achievements.find(a=>a.id===id),identity(),{id});
}
export function customAchievement(name,points=25,world,user){
  if(typeof name!=='string'||!name.trim()||name.trim().length>60||!Number.isInteger(points)||points<1||points>100)return;
  name=name.trim();
  const entry=registered?.find(a=>a.id.toLowerCase()===name.toLowerCase());
  if(registered&&!entry)return;
  if(entry)points=entry.points;
  return award({id:(world||'preview')+'.'+name.toLowerCase(),name:entry?.name||name,description:entry?.description||'Game achievement',points},user,{world,name},!world);
}
async function award(item,user,body,preview=false){
  if(!item)return;
  const key=(user?.id||'guest')+':'+item.id;
  if(seen.has(key))return;

  seen.add(key);
  if(user&&!preview){
    try{
      const res=await fetch('/api/achievements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true});
      if(!res.ok)throw Error('Achievement could not be saved');
      const data=await res.json();
      if(!data.unlocked)return;
      item={...item,points:data.points};
    }catch(error){console.warn(error);setTimeout(()=>seen.delete(key),15000);return}
  }
  if(queue.push({item,guest:!user,preview})===1)show();
}
export function milestone(game,first,second){
  if(game!==current)return;
  if(first)unlockAchievement(game+'.1');
  if(second)unlockAchievement(game+'.2');
}
export function countAction(game,target){
  if(game!==current)return;
  const n=(counts.get(game)||0)+1;
  counts.set(game,n);
  milestone(game,true,n>=target);
}
export function teamScore(s,seat){
  if(current!=='basquete'&&current!=='futebol')return;
  milestone(current,s.scores[seat]>0,s.phase==='end'&&s.scores[seat]>s.scores[1-seat]);
}
