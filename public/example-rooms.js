// Stable IDs let the server rebuild a trusted example without accepting client scene data.
const examples=['lumina','graph','farol-2d','estacao','estacao-desarmado','quarentena','vale','corrida','cidade','arena','plataforma','travessia','porto','kiko','costa','sinuca','ambar','tenis','futebol','basquete'];
const rooms=new Map(examples.map((name,i)=>[name,'ec000000-7777-4000-8000-'+String(i+1).padStart(12,'0')]));
rooms.set('cofre','cc000000-7777-4000-8000-000000000001');
export const exampleWorld=name=>rooms.get(name);
export const exampleName=id=>[...rooms].find(([,value])=>value===id)?.[0];
export function exampleIds(world){
  let counter=0;
  return ()=>world.slice(-8)+'-7777-4000-8000-'+String(++counter).padStart(12,'0');
}
