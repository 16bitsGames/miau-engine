import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

let bundle;
export function scriptBundle(){
  return bundle ??= build({
    entryPoints:[fileURLToPath(new URL('./script-worker.js',import.meta.url))],
    bundle:true,write:false,minify:false,platform:'browser',format:'esm'
  }).then(result=>Buffer.from(result.outputFiles[0].contents));
}
