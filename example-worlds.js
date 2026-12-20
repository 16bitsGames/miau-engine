import {exampleIds,exampleName} from './public/example-rooms.js';
export async function exampleProject(world){
  const id=exampleName(world);
  if(!id)return null;
  const unarmed=id==='estacao-desarmado';
  const makeId=exampleIds(world);
  let demo;
  if(id==='porto'){
    const {portArena}=await import('./public/examples/porto.js');
    return portArena(makeId);
  }
  if(id==='lumina'){
    const {dawnVillage}=await import('./public/examples/lumina.js');
    demo=dawnVillage(makeId);
  } else if(id==='graph'){
    const {graphExample}=await import('./public/examples/graph.js');
    demo=graphExample(makeId);
  } else if(id==='cofre'){
    const {vaultExample}=await import('./public/examples/cofre.js');
    demo=vaultExample();
  } else if(id==='basquete'){
    const {basketballExample}=await import('./public/basketball.js');
    demo=basketballExample(makeId);
  } else if(id==='futebol'){
    const {footballExample}=await import('./public/football.js');
    demo=footballExample(makeId);
  } else if(id==='tenis'){
    const {tennisExample}=await import('./public/tennis.js');
    demo=tennisExample(makeId);
  } else if(id==='ambar'){
    const {amberExample}=await import('./public/amber.js');
    demo=amberExample(makeId);
  } else if(id==='sinuca'){
    const {poolExample}=await import('./public/sinuca.js');
    demo=poolExample(makeId);
  } else if(id==='costa'){
    const {coastExample}=await import('./public/examples/costa.js');
    demo=coastExample(makeId);
  } else if (id==='kiko') {
    const {kikoExample}=await import('./public/examples/kiko.js');
    demo=kikoExample(makeId);
  } else if (id==='farol-2d') {
    const {lighthouseVectorExample} = await import('./public/vector-demos.js');
    demo = lighthouseVectorExample(makeId);
  } else if (id==='estacao' || unarmed) {
    const {stationExample} = await import('./public/examples/estacao.js');
    demo = stationExample(makeId,{unarmed:unarmed});
  } else if (id==='quarentena') {
    const {quarantineExample}=await import('./public/examples/quarantine.js');
    demo=quarantineExample(makeId);
  } else if (id==='vale') {
    const {valleyExample}=await import('./public/examples/valley.js');
    demo=valleyExample(makeId);
  } else if (id==='corrida' || id==='cidade') {
    const {raceExample,cityExample} = await import('./public/examples/driving.js');
    demo = (id==='corrida' ? raceExample : cityExample)(makeId);
  } else {
    const {arenaExample,platformExample,sideScrollerExample} = await import('./public/examples/quickstarts.js');
    const examples = {arena:arenaExample,plataforma:platformExample,travessia:sideScrollerExample};
    if (!Object.hasOwn(examples,id)) throw new Error('Exemplo não encontrado. Abra a página inicial para escolher outro.');
    demo = examples[id](makeId);
  }
  return demo;
}
