import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bundledAssets as starter} from './bundled-assets.js';
import {buildGameFiles} from './html5-export.js';

const temp=mkdtempSync(join(tmpdir(),'cats-project-'));
try{
 const path=join(temp,'scene.json');
 execFileSync(process.execPath,['tools/create-cats-project.mjs',path]);
 const scene=JSON.parse(readFileSync(path));
 assert.equal(scene.scenes.length,14);
 assert.ok(JSON.stringify(scene).length<2*1024*1024);
 const db={query:async sql=>({rows:sql.includes(' AS bytes')?[{bytes:0,models:0,sounds:0}]:[]})};
 const files=await buildGameFiles({root:process.cwd(),db,starter,scene});
 for(const file of ['cats.js','cats-hud.js','cats/garden.json','cats/ui/fonts/playtime.ttf',
  ...scene.scenes.map((_,i)=>'cats/level-'+(i+2)+'.json')])assert.ok(files['examples/'+file],file);
 assert.equal(JSON.parse(new TextDecoder().decode(files['game.json'])).catalog.length,starter.length);
 console.log('Cats3d OK',starter.length);
}finally{rmSync(temp,{recursive:true})}
