import { readdir, readFile } from 'node:fs/promises';
import { join,relative } from 'node:path';
import {musicFiles,effectFiles} from './public/game-audio.js';
import {scriptBundle} from './script-bundle.js';
import { strToU8, zipSync } from 'three/addons/libs/fflate.module.js';

const maxMediaBytes = 64 * 1024 * 1024;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const vendorFiles = [
  'build/three.module.js','build/three.core.js','LICENSE',
  'examples/jsm/controls/OrbitControls.js',
  'examples/jsm/controls/TransformControls.js',
  'examples/jsm/loaders/OBJLoader.js'
];

export function httpError(status,message) {
  return Object.assign(new Error(message),{status});
}

export function collectResources(value,sounds,weapons) {
  if (!value || typeof value!=='object') return;
  if (value.action==='playSound' && uuid.test(value.sound)) sounds.add(value.sound.toLowerCase());
  if (uuid.test(value.weapon)) weapons.add(value.weapon);
  for (const child of Object.values(value)) collectResources(child,sounds,weapons);
}

async function runtimeFiles(root) {
  const publicRoot = join(root,'public');
  const paths = (await readdir(publicRoot)).filter(name=>name.endsWith('.js'));
  paths.push('examples/cats/ui/fonts/playtime.ttf','style.css','miau.svg','examples/lumina-attacks.js');
  const files = await Promise.all(paths.map(async name=>[name,await readFile(join(publicRoot,name))]));
  for(const lang of await readdir(join(publicRoot,'i18n'))){
    if(lang.endsWith('.json'))files.push(['i18n/'+lang,await readFile(join(publicRoot,'i18n',lang))]);
  }
  const html = await readFile(join(publicRoot,'index.html'),'utf8');
  const homeStart = html.indexOf('<main id="start-screen"');
  const editorStart = html.indexOf('<main>',homeStart);
  const bootstrap = html.lastIndexOf('<script type="module">');
  if ([homeStart,editorStart,bootstrap].includes(-1)) throw new Error('Estrutura do HTML de exportação indisponível.');
  const page = (html.slice(0,homeStart)+html.slice(editorStart,bootstrap))
    .replace('<html lang="pt-BR">','<html lang="pt-BR" data-html5-game>')
    .replace('href="/style.css"','href="./style.css"')
    .replace('<link rel="stylesheet" href="/home.css">','')
    .replaceAll('"/miau.svg"','"./miau.svg"')
    .replaceAll('"/vendor/three/','"./vendor/three/');
  files.push(['index.html',strToU8(page+'<script type="module">import {initLanguages} from "./i18n.js";await initLanguages();await import("./main.js")</script>\n</body></html>\n')]);
  const vendor = join(root,'node_modules','three');
  for (const name of vendorFiles) files.push(['vendor/three/'+name,await readFile(join(vendor,name))]);
  return Object.fromEntries(files);
}

export async function projectResources({db,starter,scene}) {
  const objectIds = new Set([scene,...(scene.scenes ?? [])].flatMap(level=>level.objects.map(object=>object.assetId)));
  const base = starter.filter(item=>objectIds.delete(item.id));
  const {rows:custom} = await db.query("SELECT id,item FROM catalog WHERE id=ANY($1::text[]) AND item->>'source' IS DISTINCT FROM 'weapon'",[[...objectIds]]);
  if (custom.length!==objectIds.size) throw httpError(400,'Há objetos fora do catálogo. Confira as peças do projeto.');
  const modelIds = custom.filter(({item})=>item.model).map(({id})=>id);
  const soundIds = new Set();
  const weaponIds = new Set();
  collectResources(scene,soundIds,weaponIds);
  const {rows:weaponCopies} = await db.query("SELECT item FROM catalog WHERE id=ANY($1::text[]) AND item->>'source'='weapon'",[[...weaponIds]]);
  const {rows:[media]} = await db.query(
    `SELECT
      (SELECT count(*) FROM uploaded_models WHERE id=ANY($1::text[])) AS models,
      (SELECT count(*) FROM uploaded_sounds WHERE id=ANY($2::uuid[])) AS sounds,
      COALESCE((SELECT sum(octet_length(data)) FROM uploaded_models WHERE id=ANY($1::text[])),0)
      + COALESCE((SELECT sum(octet_length(data)) FROM uploaded_sounds WHERE id=ANY($2::uuid[])),0) AS bytes`,
    [modelIds,[...soundIds]]
  );
  if (Number(media.models)!==modelIds.length || Number(media.sounds)!==soundIds.size)
    throw httpError(400,'Há modelos ou sons indisponíveis. Confira os recursos usados no projeto.');
  if (Number(media.bytes)>maxMediaBytes) throw httpError(413,'O projeto ultrapassa 64 MB em modelos e sons.');
  const [{rows:models},{rows:sounds}] = await Promise.all([
    db.query('SELECT id,data FROM uploaded_models WHERE id=ANY($1::text[])',[modelIds]),
    db.query('SELECT id,name,data FROM uploaded_sounds WHERE id=ANY($1::uuid[])',[[...soundIds]])
  ]);
  return {base,custom:custom.map(row=>row.item),weapons:weaponCopies.map(row=>row.item),models,sounds};
}

export async function buildGameFiles({root,db,starter,scene}) {
  const {base,custom,weapons,models,sounds}=await projectResources({db,starter,scene});
  const files=await runtimeFiles(root);
  if(base.some(item=>item.id.startsWith('cats-'))){
    const folder=join(root,'public','examples','cats');
    const paths=['cats.js','cats-hud.js',...(await readdir(folder,{recursive:true,withFileTypes:true}))
      .filter(file=>file.isFile()).map(file=>relative(join(root,'public','examples'),join(file.parentPath,file.name)).replaceAll('\\','/'))];
    for(const path of paths)files['examples/'+path]=await readFile(join(root,'public','examples',path));
  }
  const music=JSON.stringify(scene).includes('"sound":"dawn"');
  for(const id of [...effectFiles,...(music?musicFiles:[])]){
    const path='audio/'+id+'.mp3';
    files[path]=[await readFile(join(root,'public',path)),{level:0}];
  }
  if ([scene,...(scene.scenes??[])].some(s=>s.scripts?.length)) files['game-worker.js']=await scriptBundle();
  files['game.json'] = strToU8(JSON.stringify({scene,catalog:[...base,...custom,...weapons]},(key,v)=>
    key==='image'&&typeof v==='string'&&v.startsWith('/examples/cats/')?'.'+v:v));
  for (const {id,data} of models) files['assets/models/'+id+'.obj'] = data;
  for (const {id,data} of sounds) files['assets/sounds/'+id+'.wav'] = [data,{level:0}];
  files['LEIA-ME.txt'] = strToU8(
    'Miau Engine · Exportação HTML5\r\n\r\n'
    +'Extraia o ZIP e envie todos os arquivos para a mesma pasta do seu site, mantendo as subpastas.\r\n'
    +'Abra o index.html pelo endereço HTTP ou HTTPS do site. Para testar no computador, use um servidor HTTP local.\r\n'
    +'O jogo roda em modo individual. Salas multiplayer e serviços de conta dependem da Miau Engine.\r\n'
  );
  return files;
}

export async function exportHtml5(options) {
  return Buffer.from(zipSync(await buildGameFiles(options),{level:3}));
}
