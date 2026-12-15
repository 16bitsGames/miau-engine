import {unzipSync} from 'three/addons/libs/fflate.module.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
const langs=['en','es','it','de','fr','zh-CN','ja','pt-BR'];
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(6000);
const go=async path=>{await p.goto('http://localhost:7777/'+path);await p.waitForSelector('header [data-language] option',{state:'attached'})};
const pick=async lang=>{
  await p.selectOption('header [data-language]',lang);
  await p.waitForFunction(lang=>document.documentElement.lang===lang,lang);
};
const dict=lang=>JSON.parse(readFileSync('public/i18n/'+lang+'.json','utf8'));
try{
  await go('');
  assert.equal(await p.locator('html').getAttribute('lang'),'en');
  for(const lang of langs){
    await pick(lang);
    assert.equal(await p.locator('#new-project-home').evaluate(n=>n.firstChild.data.trim()),dict(lang)['Criar projeto']);
  }
  await go('manual.html');
  assert.equal(await p.locator('html').getAttribute('lang'),'pt-BR');
  const code=await p.locator('pre').allTextContents();
  for(const lang of langs){
    await pick(lang);
    assert.equal(await p.locator('h1').textContent(),dict(lang)['Manual da Miau Engine']);
    assert.deepEqual(await p.locator('pre').allTextContents(),code);
  }
  await go('?novo=1');
  await p.click('#open-graph');
  await p.fill('#title','Salvar');
  for(const lang of langs){
    await pick(lang);
    assert.equal(await p.inputValue('#title'),'Salvar');
    assert.equal(await p.locator('#save-draft').textContent(),dict(lang)['Salvar']);
    await p.click('#graph-add');
    const label=dict(lang)['Mostrar mensagem'];
    await p.fill('#graph-menu input',label);
    await p.locator('#graph-menu button').filter({hasText:label}).first().waitFor();
    await p.keyboard.press('Escape');
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('header button:not([hidden])')].some(b=>b.getBoundingClientRect().right>innerWidth+1));
    assert.equal(overflow,false,lang);
  }
  await pick('ja');
  await go('?novo=2d');
  await p.waitForSelector('#open-graph:enabled');
  assert.equal(await p.locator('html').getAttribute('lang'),'ja');
  await p.click('#publish');
  const response=p.waitForResponse(r=>r.url().endsWith('/api/exports/html5'));
  await p.click('#export-html5');
  const files=unzipSync(await (await response).body());
  for(const lang of langs)assert.ok(files['i18n/'+lang+'.json']);
  await p.route('http://export.test/**',route=>{
    const path=new URL(route.request().url()).pathname.slice('/game/'.length);
    const contentType=({js:'text/javascript',json:'application/json',css:'text/css',html:'text/html',svg:'image/svg+xml'})[path.split('.').pop()];
    return files[path]?route.fulfill({contentType,body:Buffer.from(files[path])}):route.abort();
  });
  await p.goto('http://export.test/game/index.html');
  await p.waitForSelector('body.published-play #open-game-exit');
  await p.click('#open-game-exit');
  await p.selectOption('#game-exit-menu [data-language]','fr');
  await p.waitForFunction(()=>document.documentElement.lang==='fr');
  assert.deepEqual(errors,[]);
  console.log('OK: 8 idiomas, site, manual, código, Graph, busca, título e preferência no 2D.');
}finally{await browser.close()}
