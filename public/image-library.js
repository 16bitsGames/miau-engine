const root='/examples/cats/ui/';
const request=r=>new Promise((ok,fail)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
export async function imageLibrary(viewport,project,garden){
 const opening=indexedDB.open('miau-local-images',1);
 opening.onupgradeneeded=()=>opening.result.createObjectStore('projects');
 const db=await request(opening);
 const table=mode=>db.transaction('projects',mode).objectStore('projects');
 const images=await request(table('readonly').get(project))||[];
 const slots=garden?await fetch(root+'sprites.json').then(r=>r.json()):[];
 const layer=document.createElement('div');
 layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3';
 viewport.append(layer);
 const urls=new Map();
 const url=item=>{
  if(!urls.has(item))urls.set(item,URL.createObjectURL(item.file));
  return urls.get(item);
 };
 function render(){
  layer.replaceChildren();
  for(const item of images)if(item.target==='hud'){
   const img=new Image();img.src=url(item);img.alt=item.file.name;
   img.style.cssText='position:absolute;transform:translate(-50%,-50%);height:auto;max-width:none;left:'+item.x+'%;top:'+item.y+'%;width:'+item.width+'%';
   layer.append(img);
  }
 }
 render();
 const dialog=document.createElement('dialog');dialog.id='image-library';
 dialog.style.cssText='width:min(560px,95vw);max-height:85vh;overflow:auto';
 dialog.innerHTML='<form method="dialog"><button style="float:right">Fechar</button></form><h2>Biblioteca de imagens</h2><p>Salvas apenas neste navegador, para este projeto.</p><label>Importar imagens <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif"></label><p role="status"></p><section></section>';
 document.body.append(dialog);
 const list=dialog.querySelector('section'),status=dialog.querySelector('[role=status]'),input=dialog.querySelector('input');
 async function save(){
  render();
  try{await request(table('readwrite').put(images,project));status.textContent='Salvo localmente.'}
  catch{status.textContent='Falha ao salvar. Confira o espaço disponível no navegador.'}
 }
 let pick;
 function refresh(){
  list.replaceChildren();
  for(const item of images){
   const row=document.createElement('article');
   row.style.cssText='padding:12px;border-top:1px solid #667;display:grid;grid-template-columns:70px 1fr;gap:10px';
   const thumb=new Image();thumb.src=url(item);thumb.style.cssText='width:68px;height:68px;object-fit:contain;background:#444';
   const info=document.createElement('div');info.style.minWidth='0';
   const name=document.createElement('div');name.textContent=item.file.name;name.style.overflowWrap='anywhere';
   const select=document.createElement('select');select.style.width='100%';select.ariaLabel='Uso de '+item.file.name;
   select.add(new Option('Somente biblioteca',''));select.add(new Option('Mostrar na tela do jogo','hud'));
   for(const s of slots)select.add(new Option('Substituir · '+s,s));
   select.value=item.target;
   select.onchange=()=>{
    if(slots.includes(select.value))for(const other of images)if(other.target===select.value)other.target='';
    item.target=select.value;save();refresh();
   };
   info.append(name);
   if(pick){
    const insert=document.createElement('button');insert.textContent='Inserir no Editor 2D';
    insert.onclick=()=>{dialog.close();pick(item.file)};info.append(insert);
   }else if(item.target)info.append(select);
   if(item.target==='hud')for(const [field,text] of [['x','X'],['y','Y'],['width','Largura']]){
    const label=document.createElement('label');label.textContent=text+' (%) ';
    const slider=document.createElement('input');slider.type='range';slider.min=field==='width'?1:0;slider.max=100;slider.value=item[field];
    slider.oninput=()=>{item[field]=Number(slider.value);render()};slider.onchange=save;
    label.append(slider);info.append(label);
   }
   const remove=document.createElement('button');remove.textContent='Remover';
   remove.onclick=()=>{images.splice(images.indexOf(item),1);URL.revokeObjectURL(urls.get(item));urls.delete(item);save();refresh()};
   info.append(remove);row.append(thumb,info);list.append(row);
  }
  if(!images.length)list.textContent='Importe PNG, JPG, GIF ou WebP de até 8 MB por imagem.';
 }
 input.onchange=async()=>{
  const failed=[];
  for(const file of input.files){
   try{
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>8388608)throw Error();
    const img=new Image(),src=URL.createObjectURL(file);
    try{img.src=src;await img.decode();if(img.naturalWidth*img.naturalHeight>16777216)throw Error()}finally{URL.revokeObjectURL(src)}
    images.push({file,target:'',x:50,y:50,width:20});
   }catch{failed.push(file.name)}
  }
  input.value='';refresh();await save();
  if(failed.length)status.textContent='Arquivos inválidos ou grandes demais: '+failed.join(', ');
 };
 return {open(callback){pick=callback;refresh();dialog.showModal()},art(){return new Map(images.filter(i=>slots.includes(i.target)).map(i=>[i.target,url(i)]))}};
}
