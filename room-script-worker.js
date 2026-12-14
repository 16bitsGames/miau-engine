import {parentPort} from 'node:worker_threads';
globalThis.self=globalThis;
globalThis.postMessage=data=>parentPort.postMessage(data);
globalThis.close=()=>parentPort.close();
await import('./script-worker.js');
parentPort.on('message',data=>self.onmessage({data}));
