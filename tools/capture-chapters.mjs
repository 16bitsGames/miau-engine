import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1120,height:720}});
 await p.goto((process.env.TEST_URL||'http://localhost:7785')+'/?exemplo=lumina');
 p.setDefaultTimeout(12000);
 await p.waitForSelector('.player-entry');
 for(let i=0;i<15;i++){
   await p.click('#open-scenes');
   await p.selectOption('#project-start-scene',{index:i});
   await p.keyboard.press('Escape');
   await p.click('#play');
   await p.waitForSelector('body.playing');
   await p.waitForTimeout(720);
   await p.locator('#viewport>canvas:not(#circuit-panel)').first().screenshot({
     style:'#viewport > :not(canvas),#circuit-panel,#script-console {visibility:hidden!important}',
     path:'public/tutorial/lumina/level'+i+'.jpg',quality:87});
   console.log(i);
   await p.reload();
   await p.waitForSelector('.player-entry');
 }
}finally{await browser.close()}
