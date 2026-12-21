import fs from 'node:fs';
const file = new URL('../public/index.html', import.meta.url);
const html = fs.readFileSync(file,'utf8');
const tag = /id="release-news" data-version="(\d+\.\d+\.\d+\.\d+)"/;
const current = html.match(tag)[1];
const response = await fetch('https://miauengine.site/?versionCheck='+Date.now(), {cache:'no-store'});
if(!response.ok) throw Error('Falha ao consultar versão publicada');
const live = (await response.text()).match(tag)?.[1];
if (!live) throw Error('Versão publicada não encontrada');
const next = live.replace(/\d+$/, n=>String(Number(n)+1));
if(current===next) console.log('Versão já preparada',next);
else if(current===live){
  fs.writeFileSync(file,html.replace(tag,match=>match.replace(current,next)));
  console.log('Nova versão',next);
}else throw Error('Versões divergentes '+live+' / '+current);
