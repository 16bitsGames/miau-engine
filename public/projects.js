
const prefix = 'mundo-lab.project.';
const validId = /^[a-f0-9-]{36}$/i;

export function readDraft(id) {
  if (!validId.test(id)) return null;
  const raw = localStorage.getItem(prefix+id);
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw);
    return draft.id===id && typeof draft.title==='string' && Array.isArray(draft.objects)
      ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(id,scene) {
  const value = {...scene,id,updated:Date.now()};
  localStorage.setItem(prefix+id,JSON.stringify(value));
}

function drafts() {
  const result = [];
  for (let index=0;index<localStorage.length;index++) {
    const key = localStorage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const draft = readDraft(key.slice(prefix.length));
    if (draft) result.push(draft);
  }
  return result.sort((a,b)=>b.updated-a.updated);
}

function projectCard(title,search,label) {
  const row = document.createElement('li');
  row.className = 'project-card';
  const link = document.createElement('a');
  link.className = 'project-card-link';
  link.href = '/?'+new URLSearchParams(search);
  const preview = document.createElement('div');
  preview.className = 'project-preview';
  preview.setAttribute('aria-hidden','true');
  preview.textContent = '◇';
  const details = document.createElement('div');
  details.className = 'project-card-details';
  const type = document.createElement('small');
  type.textContent = label;
  const heading = document.createElement('h3');
  heading.translate=false;heading.textContent = title;
  details.append(type,heading);
  link.append(preview,details);
  row.append(link);
  return {row,preview};
}

export function setupProjectDialogs(api,currentAccount,currentScene) {
  const $ = id=>document.getElementById(id);
  const projects = $('projects-dialog');
  const list = $('draft-list');
  const message = $('projects-message');
  const search = $('project-search');
  const transfer=$('project-transfer'),fileInput=$('project-file'),open=$('transfer-open');
  let busy=false;
  function progress(title,text){
    $('transfer-title').textContent=title;
    $('transfer-status').textContent=text;
    open.hidden=true;
    if(!transfer.open)transfer.showModal();
  }
  async function download(load){
    if(busy)return;
    busy=true;
    progress('Exportar projeto','Preparando arquivo…');
    try{
      const scene=await load();
      const response=await fetch('/api/project-files/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(scene)});
      if(!response.ok)throw Error((await response.json()).error);
      const link=document.createElement('a');
      link.href=URL.createObjectURL(await response.blob());
      link.download=(scene.title.replace(/[\\/:*?"<>|]/g,'_').trim()||'Miau')+'.miau.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      transfer.close();
    }catch(error){progress('Exportar projeto',error.message)}
    finally{busy=false}
  }
  if(currentScene){
    $('export-project').hidden=false;
    $('export-project').onclick=()=>download(currentScene);
  }
  for(const button of document.querySelectorAll('[data-import-project]'))button.onclick=()=>{
    if(busy)return;
    if(!currentAccount()){
      button.closest('dialog')?.close();
      $('open-account').click();
      return;
    }
    fileInput.click();
  };
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];fileInput.value='';
    if(!file||busy)return;
    busy=true;
    try{
      if(file.size>96*1024*1024)throw Error('Arquivo muito grande.');
      const data=await file.text();
      let archive;
      try{archive=JSON.parse(data)}catch{}
      if(archive?.format!=='miau-engine-project'||archive.version!==1||!archive.scene)
        throw Error('Projeto inválido ou incompleto.');
      if(!confirm('Criar um novo rascunho? Recursos personalizados serão copiados para o catálogo compartilhado. Importe apenas arquivos confiáveis.'))return;
      progress('Importar projeto','Importando projeto…');
      const response=await fetch('/api/project-files/import',{method:'POST',headers:{'Content-Type':'application/json'},body:data});
      const result=await response.json();
      if(!response.ok)throw Error(result.error);
      progress('Importar projeto','Projeto importado como novo rascunho.');
      open.href='/?contaProjeto='+result.id;
      open.target=currentScene?'_blank':'_self';
      open.rel='noopener';open.hidden=false;
    }catch(error){progress('Importar projeto',error.message)}
    finally{busy=false}
  };
  let previewRun;
  let loading = false;
  let cards = [];

  function filterProjects() {
    if (loading || !cards.length) return;
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    let visible = 0;
    for (const {title,row} of cards) {
      row.hidden = !title.toLocaleLowerCase('pt-BR').includes(query);
      if (!row.hidden) visible++;
    }
    message.textContent = visible===0 ? 'Nenhum projeto encontrado.' : visible===1 ? '1 projeto' : visible+' projetos';
  }

  search.addEventListener('input',filterProjects);
  $('open-projects').onclick = async ()=>{
    previewRun?.abort();
    previewRun = new AbortController();
    const {signal} = previewRun;
    cards = [];
    loading = true;
    list.replaceChildren();
    search.value = '';
    message.textContent = 'Carregando projetos…';
    projects.showModal();
    projects.scrollTop = 0;
    try {
      const account = currentAccount();
      const online = account ? (await api('account/drafts')).drafts : [];
      const local = drafts();
      if (signal.aborted) return;
      for (const draft of online) {
        const own = draft.role==='owner';
        const card = projectCard(draft.title,
          own ? {contaProjeto:draft.id} : {colaboracao:draft.id,dono:draft.owner},
          own ? 'Meu projeto' : draft.role==='editor' ? 'Compartilhado · Edição' : 'Compartilhado · Leitura');
        if (own) {
          const manage = document.createElement('button');
          manage.type = 'button';
          manage.className = 'project-collaborators';
          manage.textContent = 'Colaboradores';
          manage.setAttribute('aria-label','Colaboradores de '+draft.title);
          manage.onclick = ()=>openCollaborators(draft);
          card.row.append(manage);
        }
        const path = own ? 'account/drafts/'+draft.id : 'account/shared-drafts/'+draft.owner+'/'+draft.id;
        cards.push({...card,title:draft.title,load:()=>api(path)});
      }
      for (const draft of local) {
        const card = projectCard(draft.title,{rascunho:draft.id},'Neste navegador');
        cards.push({...card,title:draft.title,load:()=>draft});
      }
      for(const card of cards){
        const button=document.createElement('button');
        button.type='button';button.className='project-collaborators';
        button.textContent='Exportar projeto';
        button.onclick=()=>download(card.load);
        card.row.append(button);
      }
      list.append(...cards.map(card=>card.row));
      loading = false;
      if (cards.length) {
        filterProjects();
        loadProjectPreviews(api,cards,signal);
      } else {
        message.textContent = 'Nenhum projeto salvo. Crie um projeto ou abra um exemplo para começar.';
      }
    } catch {
      if (signal.aborted) return;
      loading = false;
      message.textContent = 'Não foi possível carregar os projetos.';
    }
  };
  $('close-projects').onclick = ()=>projects.close();
  projects.addEventListener('close',()=>{
    if (!projects.open) previewRun?.abort();
  });
  const collaborators = $('collaborators-dialog');
  const shareForm = $('share-draft');
  const shareStatus = $('collaborators-status');
  let sharingPath;
  function showInvite(token){
    $('invite-create').hidden=!!token;
    $('invite-create').disabled=false;
    $('invite-active').hidden=!token;
    $('invite-url').value=token?location.origin+'/?colaboracao=convite#'+token:'';
  }
  for(const [id,method] of [['invite-create','POST'],['invite-revoke','DELETE']]){
    const button=$(id);
    button.onclick=async()=>{
      const path=sharingPath;
      button.disabled=true;
      try{
        const {token}=await api(path+'/link',{},{method});
        if(path===sharingPath){
          showInvite(token);
          shareStatus.textContent=token?'Link criado.':'Link desativado.';
        }
      }catch(e){shareStatus.textContent=e.message}
      finally{button.disabled=false}
    };
  }
  $('invite-copy').onclick=async()=>{
    const field=$('invite-url');
    field.select();
    try{
      await navigator.clipboard.writeText(field.value);
      shareStatus.textContent='Link copiado.';
    }catch{shareStatus.textContent='Copie o link selecionado.'}
  };
  async function listCollaborators(path) {
    const {collaborators:members,token} = await api(path);
    if (path!==sharingPath) return;
    showInvite(token);
    const list = $('collaborators-list');
    list.replaceChildren();
    for (const member of members) {
      const row = document.createElement('li');
      const change = document.createElement('button');
      change.type = 'button';
      change.textContent = 'Alterar';
      change.onclick = ()=>{
        $('collaborator-email').value = member.email;
        $('collaborator-role').value = member.role;
        $('collaborator-role').focus();
      };
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Revogar';
      remove.onclick = async ()=>{
        try {
          await api(path+'/'+member.id,{},{method:'DELETE'});
          await listCollaborators(path);
          shareStatus.textContent = 'Acesso revogado.';
        } catch(error) { shareStatus.textContent = error.message; }
      };
      row.append(member.name+' ('+member.email+') · '+(member.role==='editor'?'Edição':'Leitura'),change,remove);
      list.append(row);
    }
  }
  async function openCollaborators(draft) {
    const path = sharingPath = 'account/drafts/'+draft.id+'/collaborators';
    shareForm.reset();
    shareStatus.textContent = '';
    $('collaborators-heading').textContent = 'Colaboradores de '+draft.title;
    $('collaborators-list').replaceChildren();
    showInvite(null);
    $('invite-create').disabled=true;
    collaborators.showModal();
    try { await listCollaborators(path); } catch(error) { shareStatus.textContent = error.message; }
  }
  shareForm.onsubmit = async event=>{
    event.preventDefault();
    const path = sharingPath;
    const submit = shareForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await api(path,{email:$('collaborator-email').value,role:$('collaborator-role').value},{method:'PUT'});
      await listCollaborators(path);
      shareStatus.textContent = 'Acesso salvo.';
      shareForm.reset();
    } catch(error) { shareStatus.textContent = error.message; }
    finally { submit.disabled = false; }
  };
}


function loadProjectPreviews(api,cards,signal) {
  const queue = [];
  let busy = false;
  let assets;
  async function renderQueue() {
    if (busy || signal.aborted) return;
    busy = true;
    let stage;
    try {
      assets ??= Promise.all([import('./world-preview.js'),api('catalog?includeArchived=1')]);
      const [{createWorldPreview},items] = await assets;
      if (signal.aborted) return;
      stage = createWorldPreview(items);
      while (queue.length && !signal.aborted) {
        const card = queue.shift();
        try {
          const scene = await card.load();
          if (signal.aborted) return;
          const url = stage.render(scene);
          if (!url) continue;
          const image = new Image(480,270);
          image.alt = '';
          image.src = url;
          card.preview.replaceChildren(image);
        } catch {
          // The project can still be opened if its preview fails.
        }
      }
    } catch {
      queue.length = 0;
    } finally {
      stage?.dispose();
      busy = false;
    }
  }
  if (!('IntersectionObserver' in window)) {
    queue.push(...cards);
    renderQueue();
    return;
  }
  const byRow = new Map(cards.map(card=>[card.row,card]));
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      queue.push(byRow.get(entry.target));
    }
    if (queue.length) renderQueue();
  },{root:document.getElementById('projects-dialog'),rootMargin:'120px'});
  for (const card of cards) observer.observe(card.row);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
}
