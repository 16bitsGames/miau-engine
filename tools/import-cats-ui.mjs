import {cp,readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const src=resolve(process.argv[2]||'../Cats3d','dist'),dest=resolve('public/examples/cats/ui');
await mkdir(dest,{recursive:true});
for(const path of ['fonts','flags','art','garden-sticker.svg','translations.js'])
 await cp(resolve(src,path),resolve(dest,path),{recursive:true});
const read=file=>readFile(resolve(src,file),'utf8');
const save=(file,body)=>writeFile(resolve(dest,file),body);
await save('sprites.json',JSON.stringify((await readdir(resolve(src,'art'))).filter(f=>f.endsWith('.png')&&f!=='sprt_icon_mouse.png')));
await save('i18n.js',(await read('i18n.js')).replace("import {storage as platformStorage} from './platform-bootstrap.js';","const platformStorage=localStorage;").replace('cade-gatos-language','miau.cats.language'));
await save('cat-particles.js',(await read('cat-particles.js')).replace("document,random=", "document,iconUrl,random=").replace("'art/sprt_icon_found.png'","iconUrl").replace('position:fixed','position:absolute'));
