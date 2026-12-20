import {parse} from 'acorn';

// Inspect declarations only. Never run project code on the web server.
export function projectAchievements(data){
  if(data.achievements)return new Map(data.achievements.map(a=>[a.id.toLowerCase(),a.points]));
  const result=new Map();
  function declare(name,points=25){
    if(typeof name!=='string'||!name.trim()||name.trim().length>60||!Number.isInteger(points)||points<1||points>100)return;
    const id=name.trim().toLowerCase();
    if(!result.has(id))result.set(id,points);
  }
  const pending=[data];
  while(pending.length){
    const node=pending.pop();
    if(!node||typeof node!=='object')continue;
    if(node.action==='unlockAchievement')declare(node.text,node.amount);
    if(typeof node.code==='string'&&Array.isArray(node.bindings)){
      try{pending.push(parse(node.code,{ecmaVersion:'latest',sourceType:'module'}))}catch{continue}
    }
    if(node.type==='CallExpression'&&node.callee?.object?.name==='Game'&&
      ['UnlockAchievement','unlockAchievement'].includes(node.callee.property?.name)){
      const [name,points]=node.arguments;
      if(name?.type==='Literal'&&(!points||points.type==='Literal'))declare(name.value,points?.value);
    }
    for(const value of Object.values(node))if(value&&typeof value==='object')pending.push(value);
  }
  return result;
}
