import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ZipFile } from 'yazl';
import yauzl from 'yauzl';
import { buildGameFiles, httpError } from './html5-export.js';

const electronVersion = '45.7.0';
const targets = {
  windows:{platform:'win32-x64',label:'Windows x64',size:158514720,hash:'911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82'},
  linux:{platform:'linux-x64',label:'Linux x64',size:124016222,hash:'12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d'},
  'mac-arm64':{platform:'darwin-arm64',label:'macOS Apple Silicon',size:121020017,hash:'6ccded869a1211225ae94258a0988429fe02aedbdafd979e09fb91c9445a01b3'},
  'mac-x64':{platform:'darwin-x64',label:'macOS Intel',size:125261575,hash:'1c1610dd4f2176690ad8b89a4db62f1beef155c05db372bd5c5c4493f5bc3091'}
};
export const desktopFormats = Object.keys(targets);
const runtimes = new Map();

async function cacheRuntime({platform,size:runtimeSize,hash:runtimeHash}) {
  const archiveName = `electron-v${electronVersion}-${platform}.zip`;
  const directory = join(tmpdir(),'miau-engine-electron');
  const destination = join(directory,archiveName);
  await mkdir(directory,{recursive:true});
  if ((await stat(destination).catch(()=>null))?.size===runtimeSize) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(destination)) hash.update(chunk);
    if (hash.digest('hex')===runtimeHash) return destination;
  }
  const temp = destination+'.'+randomUUID()+'.part';
  try {
    const response = await fetch(`https://github.com/electron/electron/releases/download/v${electronVersion}/${archiveName}`,{
      signal:AbortSignal.timeout(180000)
    });
    if (!response.ok || !response.body) throw new Error('Download indisponível.');
    const hash = createHash('sha256');
    let bytes = 0;
    const verify = new Transform({
      transform(chunk,_encoding,done) {
        bytes += chunk.length;
        if (bytes>runtimeSize) return done(new Error('Tamanho inesperado do Electron.'));
        hash.update(chunk);
        done(null,chunk);
      }
    });
    await pipeline(Readable.fromWeb(response.body),verify,createWriteStream(temp,{flags:'wx'}));
    if (bytes!==runtimeSize || hash.digest('hex')!==runtimeHash) throw new Error('Checksum do Electron inválido.');
    await rename(temp,destination);
    return destination;
  } finally {
    await rm(temp,{force:true});
  }
}

export function desktopRuntime(format) {
  if (!runtimes.has(format)) {
    runtimes.set(format,cacheRuntime(targets[format]).catch(error=>{
      runtimes.delete(format);
      throw error;
    }));
  }
  return runtimes.get(format);
}

function desktopGameName(title) {
  const clean = title.normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f]/g,' ')
    .replace(/\s+/g,' ').trim().replace(/[. ]+$/g,'');
  let shortened = '';
  for (const character of [...clean].slice(0,80)) {
    if (Buffer.byteLength(shortened+character)>180) break;
    shortened += character;
  }
  const name = shortened.replace(/^[. ]+|[. ]+$/g,'') || 'Miau Engine';
  const reserved = /^(?:CON|PRN|AUX|NUL|COM[0-9¹²³]|LPT[0-9¹²³])(?:\s*\.|$)/i;
  return reserved.test(name) ? 'Jogo - '+name : name;
}

export async function exportDesktop(format,options) {
  const [files,archive,launcher] = await Promise.all([
    buildGameFiles(options),
    desktopRuntime(format).catch(error=>{
      console.error('Runtime de desktop:',format,error.message);
      throw httpError(503,'Não foi possível preparar o pacote. Tente a exportação novamente.');
    }),
    readFile(join(options.root,'desktop-player.cjs'))
  ]);
  delete files['LEIA-ME.txt'];
  const title = desktopGameName(options.scene.title);
  const mac = format.startsWith('mac-');
  const linux = format==='linux';
  const bundle = title+'.app';
  const resources = mac ? bundle+'/Contents/Resources' : 'resources';
  const originalResources = mac ? 'Electron.app/Contents/Resources' : 'resources';
  const appDirectory = resources+'/app';
  let executable = mac ? bundle : linux ? title : title+'.exe';

  const source = await yauzl.openPromise(archive,{lazyEntries:true,autoClose:false});
  const output = new ZipFile();
  const stream = new PassThrough();
  output.on('error',error=>stream.destroy(error));
  output.outputStream.on('error',error=>stream.destroy(error));
  output.outputStream.pipe(stream);
  stream.once('close',()=>source.close());
  (async ()=>{
    try {
      const entries = [];
      for await (const entry of source.eachEntry()) {
        if (stream.destroyed) return;
        if (entry.fileName!==originalResources+'/default_app.asar') entries.push(entry);
      }
      if (linux && entries.some(entry=>entry.fileName.replace(/\/$/,'')===executable && entry.fileName!=='electron')) {
        const paths = new Set(entries.map(entry=>entry.fileName.replace(/\/$/,'')));
        do { executable += '-jogo'; } while (paths.has(executable));
      }
      for (const entry of entries) {
        if (stream.destroyed) return;
        let name = entry.fileName;
        if (mac && name.startsWith('Electron.app/')) name = bundle+name.slice('Electron.app'.length);
        if (!mac && name===(linux ? 'electron' : 'electron.exe')) name = executable;
        const mode = entry.externalFileAttributes>>>16;
        if (name.endsWith('/')) {
          output.addEmptyDirectory(name,mode ? {mode} : {});
          continue;
        }
        const executableMode = linux && name===executable ? 0o100755 : mode;
        output.addReadStreamLazy(name,{
          compressionLevel:1,size:entry.uncompressedSize,...(executableMode ? {mode:executableMode} : {})
        },callback=>source.openReadStream(entry,callback));
      }
      output.addBuffer(launcher,appDirectory+'/main.cjs');
      output.addBuffer(Buffer.from(JSON.stringify({
        name:'miau-engine-game',productName:options.scene.title,version:'1.0.0',main:'main.cjs'
      })),appDirectory+'/package.json');
      for (const [name,value] of Object.entries(files)) {
        const [data,settings] = Array.isArray(value) ? value : [value,{}];
        output.addBuffer(Buffer.isBuffer(data) ? data : Buffer.from(data),appDirectory+'/game/'+name,{compressionLevel:settings.level ?? 3});
      }
      const platformNote = mac
        ? 'Este pacote não está assinado nem notarizado para distribuição pública no macOS.\r\n'
        : 'Mantenha o executável junto com os outros arquivos da pasta.\r\n';
      output.addBuffer(Buffer.from(
        `Miau Engine · Jogo para ${targets[format].label}\r\n\r\nExtraia o ZIP inteiro e abra ${executable}.\r\n`
        +platformNote+'O jogo roda em modo individual.\r\n'
      ),'LEIA-ME.txt');
      output.end();
    } catch (error) {
      stream.destroy(error);
    }
  })();
  return stream;
}
