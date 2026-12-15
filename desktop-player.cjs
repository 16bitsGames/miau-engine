const { app, BrowserWindow, dialog, protocol } = require('electron');
const { join } = require('node:path');

const gameUrl = 'miau-engine://game/index.html';
protocol.registerSchemesAsPrivileged([
  { scheme:'miau-engine', privileges:{ standard:true, secure:true, supportFetchAPI:true } }
]);

app.whenReady().then(async ()=>{
  protocol.registerSource('miau-engine',{
    routes:[{
      match:{host:'game'},
      source:{type:'directory',root:join(__dirname,'game')}
    }]
  });
  const window = new BrowserWindow({
    width:1280,height:800,
    autoHideMenuBar:true,backgroundColor:'#14111f',
    webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}
  });
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',(event,url)=>{
    if (url!==gameUrl) event.preventDefault();
  });
  window.webContents.session.setPermissionRequestHandler((_contents,permission,callback)=>{
    callback(permission==='pointerLock' || permission==='fullscreen');
  });
  await window.loadURL(gameUrl);
}).catch(error=>{
  dialog.showErrorBox('Não foi possível abrir o jogo',error.message);
  app.quit();
});

app.on('window-all-closed',()=>app.quit());
