import {readFileSync,writeFileSync} from 'node:fs';
import {playerTiming,sceneTiming,objectTiming,vectorTiming,timing,actionGroups} from './public/event-sheet.js';
import {propertyReference} from './public/object-properties.js';

const file=new URL('./public/manual.html',import.meta.url);
const original=readFileSync(file,'utf8').replaceAll('\r\n','\n');
const section=(id,title,body)=>'<section id="'+id+'"><h2>'+title+'</h2>\n'+body+'\n</section>';
const list=groups=>groups.map(([category,options])=>'<p><strong>'+category+'</strong> · '+options.map(([,label])=>label).join(' · ')+'</p>').join('\n');
const sections=[['cena','Cena inteira',sceneTiming],['jogador','Jogador',playerTiming],['objeto','Objeto 3D',objectTiming],['desenho','Objeto 2D',vectorTiming],['zona','Zona de gatilho',timing]]
.map(([id,name,groups])=>section('quando-'+id,'Gatilhos de eventos · '+name,list(groups)));
sections.push(section('acoes','Ações de eventos por categoria','<p>Abra Ação e pesquise pelo nome. A lista depende do objeto, dos componentes e dos destinos disponíveis.</p>\n'+list(actionGroups)));
for(const dimension of ['3D','2D']){
  const groups=new Map();
  for(const [key,f] of propertyReference()){
    if(f.vector!==(dimension==='2D'))continue;
    const group=f.group.replace(/(Ponto|Assento) \d+/,'$1 N');
    const path=key.replace(/\.(points|seats)\.\d+\./,'.$1.i.');
    const format=f.options?Object.values(f.options).join(', '):f.type==='number'?(f.max===Infinity?'≥ '+f.min:[f.min,f.max].join(' a ')):({text:'texto',color:'cor hexadecimal',boolean:'ativado ou desativado'})[f.type];
    if(!groups.has(group))groups.set(group,new Set());
    groups.get(group).add('<tr><td>'+f.label+'</td><td><code>'+path+'</code></td><td>'+format+'</td></tr>');
  }
  sections.push(section('campos-'+dimension.toLowerCase(),'Mudar propriedade · campos '+dimension,
    '<p>Localize o campo pelo nome no evento. A chave interna identifica o campo no projeto. Os índices i dos pontos adicionais e assentos começam em zero. Só aparecem campos aplicáveis ao alvo.</p>\n'+
    [...groups].map(([name,rows])=>'<h3>'+name+'</h3><table><thead><tr><th>Propriedade</th><th>Chave interna</th><th>Valores</th></tr></thead><tbody>\n'+[...rows].join('\n')+'\n</tbody></table>').join('\n')));
}
const marker='<!-- referencia gerada -->';
const html=original.replace(/<!-- referencia gerada -->[\s\S]*?<!-- fim referencia -->\n?/,'').replace('<footer>',marker+'\n'+sections.join('\n')+'\n<!-- fim referencia -->\n<footer>');
const nav=[...html.matchAll(/<section id="([\w-]+)"><h2>(.*?)<\/h2>/g)].map(([,id,title])=>'<li><a href="#'+id+'">'+title.replace(/^\d+\. /,'')+'</a></li>').join('\n');
const output=html.replace(/<nav aria-label="Sumário">[\s\S]*?<\/nav>/,'<nav aria-label="Sumário"><strong>Sumário</strong><ol>\n'+nav+'\n</ol></nav>');
if(process.argv.includes('--check')){
  if(output!==original || !original.includes(marker))throw Error('Execute node update-manual.mjs para atualizar o manual');
}else writeFileSync(file,output);
