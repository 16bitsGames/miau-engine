import {parse} from 'acorn';
import {parse as html} from 'parse5';
import fs from 'node:fs';
const keys=new Set();
const add=value=>{
  const s=value.trim().replace(/\s+/g,' ');
  if(/[a-zA-ZÀ-ÿ]/.test(s)&&s.length<2200)keys.add(s);
};
const read=f=>fs.readFileSync(f,'utf8');
function markup(n,manual){
  if(['script','style','code','pre','svg'].includes(n.tagName)||n.attrs?.some(a=>a.name==='translate'&&a.value==='no'))return;
  for(const a of n.attrs??[])if(['title','aria-label','placeholder','alt'].includes(a.name))add(a.value);
  if(n.nodeName==='#text')add(n.value);
  if(manual&&['p','li','td'].includes(n.tagName)&&n.childNodes.every(c=>['#text','strong','b','em','i'].includes(c.nodeName))){
    add(n.childNodes.map(c=>c.value??c.childNodes.map(k=>k.value).join('')).join(''));return;
  }
  for(const c of n.childNodes??[])markup(c,manual);
}
for(const name of ['index','manual'])markup(html(read('public/'+name+'.html')),name==='manual');
markup(html(read('public/bit.js').split('root.innerHTML=`')[1].split('`;')[0]),false);
for(const phrase of ['Interagir','Tecla E','Tem energia?','Sem energia','partida','partidas','Buscar ação…','Buscar gatilho…','Buscar ação por nome ou categoria','Buscar gatilho por nome ou categoria','Obter vida do jogador','Obter vida máxima do jogador','Obter pontos do jogador','Explorar jogos · Miau Engine','Aprender · Miau Engine','Obter vida','Salvar','Vida','Eventos','Gatilhos','Dados','Ações','Ação','Teclado','Pressione','Cor','Evento','Cena','Jogador','Mensagem','A cada quadro','Ilha dos cristais','Novo projeto','Jogos','Projetos','Exemplos','Fechar','Criar conta','Jogar','Idioma'])add(phrase);
const files=fs.readdirSync('public').filter(f=>f.endsWith('.js')&&!['i18n.js','game-worker.js'].includes(f)).map(f=>'public/'+f);
for(const file of [...files,'catalog.js','project-files.js','accounts.js','server.js','bit-assistant.js','html5-export.js','desktop-export.js','moderation.js','draft-sharing.js']){
  const ast=parse(read(file),{ecmaVersion:'latest',sourceType:'module'});
  function visit(x){
    if(!x||typeof x!=='object')return;
    if(x.type==='Literal'&&typeof x.value==='string'||x.type==='TemplateElement'){
      const s=(x.type==='Literal'?x.value:x.value.cooked??'').trim();
      if(/\b(SELECT|UPDATE|DELETE|INSERT|WHERE|FROM|CREATE|ALTER|JOIN|WHEN|VALUES|RETURNING|CONFLICT|REFERENCES|CASCADE|PRIMARY|DROP|TABLE|INDEX|EXISTS|DEFAULT|NOT NULL|ORDER BY|GROUP BY|BEGIN|COMMIT|ROLLBACK)\b|\$\d|\b(?:application|image|audio)\//.test(s))return;
      if(/^(Design an original|PUBLIC_ORIGIN|trust proxy|Miau: Groq|Cache-Control|X-Content|Referrer-Policy|X-Frame|plays DESC|w.created_at|Electron.app|como para uma|export default class|event-section |object-entry |generated-timeline-header )/.test(s))return;
      if(!s||s.length>600||/[{}<>;]|https?:|\/api\/|\.js\b|^[/#.]|^[\w-]+\.[a-z]+$|^[\w-]+:[\w-]+/.test(s))return;
      if(/[À-ÿ]|[A-Z][a-z]|[a-z] [a-zA-Z]/.test(s)&&!/^([a-z]+[A-Z]\w*|[a-z]+-[a-z-]+|[a-z]+ [a-z]+=[^ ]*)$/.test(s))add(s);
      return;
    }
    for(const child of Object.values(x))visit(child);
  }
  visit(ast);
}
const dir='public/i18n/';
fs.mkdirSync(dir,{recursive:true});
const locales=['pt-BR','en','es','it','de','fr','zh-CN','ja'];
const expected=Object.fromEntries([...keys].map(k=>[k,k]));
if(process.argv.includes('--write'))fs.writeFileSync(dir+'pt-BR.json',JSON.stringify(expected,null,1)+'\n');
else for(const locale of locales){
  const dict=JSON.parse(read(dir+locale+'.json'));
  const missing=[...keys].filter(k=>!dict[k]?.trim());
  if(missing.length){console.error(locale,missing.length,missing.slice(0,4));process.exitCode=1}
}
console.log(keys.size,'strings', [...keys].join('').length,'characters');
