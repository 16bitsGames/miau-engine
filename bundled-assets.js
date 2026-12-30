import {readFileSync} from 'node:fs';
// Packaged meshes are resolved on demand, without expanding the public palette.
export const bundledAssets=Array.from({length:15},(_,i)=>{
 const name=i?'level-'+(i+1):'garden';
 const {object}=JSON.parse(readFileSync(new URL('./public/examples/cats/'+name+'.json',import.meta.url)));
 return object.children.map((node,index)=>({id:'cats-'+name+'-'+index,name:node.name||name,legacy:true,source:'base',parts:[],behavior:'decor'}));
}).flat();
