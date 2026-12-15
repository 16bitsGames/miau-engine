import {actionGroups,playerTiming,sceneTiming,objectTiming,vectorTiming,timing} from './event-sheet.js';
import {eventName,nameKey} from './event-flow.js';

const $=id=>document.getElementById(id);
const labels=groups=>new Map(groups.flatMap(([,items])=>items));
const actions=labels(actionGroups);
const triggers=owner=>!owner?sceneTiming:owner.behavior==='player'?playerTiming:owner.vectorId?vectorTiming:owner.behavior==='trigger'?timing:objectTiming;
const element=(tag,cls,text)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el;
};
const button=(text,title,click)=>{
  const el=element('button','',text);
  el.type='button';el.title=title;el.setAttribute('aria-label',title);el.onclick=click;
  return el;
};
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hint='Arraste o fundo para navegar · Rodinha para zoom · Botão direito para criar';
const coords=(x,y)=>({x:Math.round(x),y:Math.round(y)});
const kinds={trigger:'Gatilho',action:'Ação',test:'Condição',delay:'Aguardar'};
export function setupGraph({sources,sourceName,rulesFor,openEventSheet,editScene,writeRules,replayEdit,selected,show3D,identifyEvents,copyIds}){
  const tab=$('open-graph'),panel=$('graph-editor'),board=$('graph-board'),plane=$('graph-plane');
  const nodes=$('graph-nodes'),svg=$('graph-lines'),ownerSelect=$('graph-owner'),menu=$('graph-menu');
  const search=menu.querySelector('input'),results=menu.querySelector('div'),info=$('graph-info');
  let offset={x:30,y:30},zoom=1,drag,resumeAfterPlay=false,entries=[],owners=[],selection=new Set();
  const views=new Map();
  const name=o=>o?sourceName(o):'Cena inteira';
  const local=e=>{const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const world=p=>coords((p.x-offset.x)/zoom,(p.y-offset.y)/zoom);
  const source=()=>owners.find(o=>o?.id===ownerSelect.value);
  const pick=id=>entries.find(e=>e.rule.eventId===id);
  function commit(changes){
    editScene(()=>{
      for(const [owner,rules] of changes)writeRules(owner,rules);
    });
  }
  function modify(fn){
    const changes=new Map();
    for(const owner of owners){
      const before=rulesFor(owner),after=before.map(r=>r.graph?fn(r):r);
      if(after.some((r,i)=>r!==before[i]))changes.set(owner,after.filter(Boolean));
    }
    if(changes.size)commit(changes);
  }
  const patch=(id,values)=>modify(r=>r.eventId===id?{...r,graph:{...r.graph,...values}}:r);
  function connect(id,key,to){
    if(to){
      const seen=new Set(),stack=[to];
      while(stack.length){
        const t=stack.pop();
        if(t===id){info.textContent='Essa ligação criaria um ciclo.';return}
        if(seen.has(t))continue;
        seen.add(t);
        const g=pick(t)?.rule.graph;
        if(g)stack.push(g.next,g.no);
      }
    }
    patch(id,{[key]:to});
  }
  function remove(){
    if(!selection.size)return;
    for(const o of owners)for(const r of rulesFor(o))if(!selection.has(r.eventId)&&r.actions.some(a=>a.action==='chainEvent'&&selection.has(a.eventId))){
      info.textContent='Remova a ligação em '+eventName(r)+' antes de excluir.';return;
    }
    modify(r=>{
      if(selection.has(r.eventId))return null;
      const g=r.graph;
      if(!selection.has(g.next)&&!selection.has(g.no))return r;
      return {...r,graph:{...g,next:selection.has(g.next)?undefined:g.next,no:selection.has(g.no)?undefined:g.no}};
    });
    selection.clear();highlight();
  }
  function duplicate(){
    if(!selection.size)return;
    const map=new Map(),changes=new Map();
    const reserved=new Set(owners.flatMap(o=>rulesFor(o).map(r=>nameKey(eventName(r)))));
    for(const id of selection){
      let next;
      do{next=copyIds()}while(reserved.has(nameKey('Evento '+next)));
      map.set(id,next);
    }
    for(const {owner,rule} of entries)if(map.has(rule.eventId)){
      const rules=changes.get(owner)??rulesFor(owner).slice();
      if(rules.length>=24){info.textContent='Limite de 24 eventos por objeto.';return}
      const copy=structuredClone(rule);
      delete copy.eventName;
      copy.eventId=map.get(rule.eventId);
      copy.graph.x+=38;copy.graph.y+=54;
      for(const k of ['next','no'])copy.graph[k]=map.get(copy.graph[k]);
      for(const a of copy.actions)if(a.action==='chainEvent'&&map.has(a.eventId))a.eventId=map.get(a.eventId);
      rules.push(copy);changes.set(owner,rules);
    }
    selection=new Set(map.values());commit(changes);
  }
  function highlight(){
    for(const [id,view] of views)view.classList.toggle('chosen',selection.has(id));
    $('graph-remove').disabled=!selection.size;
  }
  function transform(){
    plane.style.transform='translate('+offset.x+'px,'+offset.y+'px) scale('+zoom+')';
    board.style.backgroundSize=24*zoom+'px '+24*zoom+'px';
    board.style.backgroundPosition=offset.x+'px '+offset.y+'px';
    $('graph-zoom').textContent=Math.round(zoom*100)+'%';
  }
  function fit(){
    if(!views.size){zoom=1;offset={x:30,y:30};transform();return}
    const all=[...views.values()],x=Math.min(...all.map(v=>v.offsetLeft)),y=Math.min(...all.map(v=>v.offsetTop));
    const w=Math.max(...all.map(v=>v.offsetLeft+v.offsetWidth))-x;
    const h=Math.max(...all.map(v=>v.offsetTop+v.offsetHeight))-y;
    zoom=Math.max(.18,Math.min(1,(board.clientWidth-56)/w,(board.clientHeight-56)/h));
    offset=coords((board.clientWidth-w*zoom)/2-x*zoom,(board.clientHeight-h*zoom)/2-y*zoom);transform();
  }
  function scaleAt(p,value){
    const before=world(p);zoom=Math.max(.18,Math.min(2,value));
    offset=coords(p.x-before.x*zoom,p.y-before.y*zoom);transform();
  }
  function endpoint(port){
    const rect=port.getBoundingClientRect(),root=plane.getBoundingClientRect();
    return coords((rect.left+rect.width/2-root.left)/zoom,(rect.top+rect.height/2-root.top)/zoom);
  }
  function wire(start,end,kind){
    const path=document.createElementNS(svg.namespaceURI,'path'),dx=Math.max(55,Math.abs(end.x-start.x)*.48);
    path.setAttribute('d','M'+start.x+' '+start.y+' C'+(start.x+dx)+' '+start.y+' '+(end.x-dx)+' '+end.y+' '+end.x+' '+end.y);
    path.setAttribute('class',kind);svg.append(path);
  }
  function lines(){
    svg.replaceChildren();
    for(const {rule:{graph:g,eventId:id}} of entries)for(const key of ['next','no']){
      const end=views.get(g[key])?.querySelector('.in');
      const out=views.get(id).querySelector('.'+key);
      if(end&&out)wire(endpoint(out),endpoint(end),key);
    }
    if(drag?.port)wire(endpoint(drag.port),drag.cursor,'draft');
  }
  function renderNode({owner,rule:r}){
    const g=r.graph,id=r.eventId,a=r.actions[0];
    const kind=g.test?'test':g.delay!==undefined?'delay':r.event==='manual'?'action':'trigger';
    const title=kind==='trigger'?labels(triggers(owner)).get(r.event):kind==='action'?actions.get(a?.action)??'Chamada manual':kind==='test'?'Se / Senão':'Aguardar';
    const el=element('article','graph-node '+kind);
    el.dataset.id=id;el.style.left=g.x+'px';el.style.top=g.y+'px';
    const bar=element('div','node-bar');
    const edit=()=>openEventSheet(owner?.id,true,id);
    bar.append(element('b','',title),button('⋯','Configurar '+eventName(r),edit));
    el.append(bar);
    const meta=element('div','node-meta','#'+id+' · '+name(owner)+' · '+eventName(r));
    meta.title=meta.textContent;el.append(meta);
    function field(label,key,value,options){
      const input=element(options?'select':'input');
      input.setAttribute('aria-label',label);input.title=label;
      if(options)for(const [v,l] of options)input.add(new Option(l,v));
      else if(typeof value==='number'){
        input.type='number';input.min=key==='delay'?0:-1000000;input.max=1000000;input.step=key==='delay'?'any':1;
      }else input.maxLength=40;
      input.value=value;
      input.onchange=()=>{
        const next=typeof value==='number'?input.valueAsNumber:input.value.trim();
        if(next===''||Number.isNaN(next)||!input.checkValidity()){input.value=value;return}
        patch(id,g.test?{test:{...g.test,[key]:next}}:{[key]:next});
      };
      return input;
    }
    if(g.test){
      const box=element('div','node-test'),t=g.test;
      box.append(field('Consultar','source',t.source,[['variable','Variável'],['item','Item']]),field('Nome','name',t.name),
        field('Comparação','comparison',t.comparison,[['eq','='],['gte','≥'],['lte','≤']]),field('Valor','value',t.value));el.append(box);
    }else if(kind==='delay'){
      const label=element('label','node-delay','Segundos');label.append(field('Atraso (s)','delay',g.delay));el.append(label);
    }else{
      const details=kind==='trigger'?(r.inputKey?.toUpperCase()??(r.event==='timer'?r.interval+' s':'Configurar')) :
        [a?.name,a?.property==='color'?'Cor':a?.property,a?.value,a?.text,a?.item,a?.amount,a?.channel,a?.target&&name(owners.find(o=>o?.id===a.target))].filter(v=>v!=null).join(' · ');
      const config=button(details||'Configurar','Editar '+title,edit);config.className='node-details';el.append(config);
    }
    if(r.actions.length>1||kind==='trigger'&&a){
      const more=element('div','node-extra',r.actions.slice(kind==='trigger'?0:1).map(a=>actions.get(a.action)).join(' · '));
      more.title=more.textContent;el.append(more);
    }
    const port=(key,label)=>{
      const p=button('',label);p.className='graph-port '+key;p.dataset.port=key;
      if(key!=='in'){
        p.title=label+' · Arraste até uma entrada. Botão direito desconecta.';
        p.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();connect(id,key,undefined)};
        if(g[key])p.classList.add('linked');
      }
      el.append(p);
    };
    if(kind!=='trigger')port('in','Entrada');
    port('next',g.test?'Sim':'Saída');
    if(g.test){port('no','Não');el.append(element('span','yes-label','Sim'),element('span','no-label','Não'))}
    nodes.append(el);views.set(id,el);
  }
  function refresh(){
    if(panel.hidden)return;
    menu.hidden=true;
    identifyEvents();
    const current=ownerSelect.value;
    owners=[undefined,...sources()];
    ownerSelect.replaceChildren(...owners.map((o,i)=>new Option(name(o)+(i>1?' · '+(i-1):''),o?.id??'scene')));
    if(owners.some(o=>o?.id===current))ownerSelect.value=current;
    entries=owners.flatMap(owner=>rulesFor(owner).filter(r=>r.graph).map(rule=>({owner,rule})));
    selection=new Set([...selection].filter(id=>pick(id)));
    views.clear();nodes.replaceChildren();
    for(const item of entries)renderNode(item);
    $('graph-empty').hidden=entries.length>0;
    highlight();transform();lines();info.textContent=hint;
  }
  function palette(point){
    const owner=source(),rules=rulesFor(owner);
    if(rules.length>=24){info.textContent='Limite de 24 eventos neste objeto.';return}
    const {availableActions,makeAction}=openEventSheet.prepare(owner);
    const options=[];
    const destinations=owners.flatMap(o=>rulesFor(o).map(r=>[r.eventId,eventName(r)]));
    for(const [category,items] of triggers(owner))for(const [event,label] of items){
      if(event==='manual')continue;
      options.push(['Gatilhos · '+category,label,'trigger',()=>({event,...(event==='keyPressed'?{inputKey:'q'}:{})})]);
    }
    options.push(['Fluxo','Se / Senão','test',()=>({test:{source:'variable',name:'contador',comparison:'gte',value:1}})],
      ['Fluxo','Aguardar (delay)','delay',()=>({delay:1})]);
    for(const [group,items] of actionGroups)for(const [key,label] of items){
      if(availableActions[key]===false||(key==='chainEvent'&&!destinations.length)||(['openDoor','closeDoor'].includes(key)&&owner?.behavior!=='door'))continue;
      options.push(['Ações · '+group,label,'action',()=>({actions:[makeAction(key,{},destinations)]})]);
    }
    function add(make){
      menu.hidden=true;
      const {delay,test,...fields}=make(),g=world(point);
      while(entries.some(({rule:{graph:n}})=>Math.abs(n.x-g.x)<200&&Math.abs(n.y-g.y)<115))g.y+=150;
      const rule={event:'manual',interval:1,chance:100,actions:[],...fields,graph:{...g,delay,test}};
      commit(new Map([[owner,[...rules,rule]]]));
      selection=new Set([rule.eventId]);highlight();
      if(g.y*zoom+offset.y>board.clientHeight-120||g.x*zoom+offset.x>board.clientWidth-220)fit();
      board.focus();
    }
    function filter(){
      results.replaceChildren();let last;
      for(const [group,label,kind,make] of options){
        if(!normalize(group+' '+label).includes(normalize(search.value.trim())))continue;
        if(last!==group)results.append(element('strong','',group));
        last=group;
        const item=button(label,label,()=>add(make));item.className=kind;results.append(item);
      }
      if(!last)results.textContent='Nenhum bloco para este objeto.';
    }
    menu.hidden=false;search.value='';filter();
    menu.style.left=Math.max(3,Math.min(panel.clientWidth-menu.offsetWidth-4,point.x))+'px';
    menu.style.top=Math.max(3,Math.min(panel.clientHeight-menu.offsetHeight-4,board.offsetTop+point.y))+'px';
    search.oninput=filter;search.focus();
  }
  $('graph-add').onclick=$('graph-empty').querySelector('button').onclick=()=>palette({x:Math.max(22,board.clientWidth/2-110),y:Math.max(20,board.clientHeight/2-70)});
  $('graph-remove').onclick=remove;
  $('graph-fit').onclick=fit;
  $('graph-zoom').onclick=()=>scaleAt({x:board.clientWidth/2,y:board.clientHeight/2},1);
  $('graph-undo').onclick=()=>replayEdit(false);
  $('graph-redo').onclick=()=>replayEdit(true);
  board.oncontextmenu=e=>{e.preventDefault();palette(local(e))};
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true},true);
  board.onwheel=e=>{e.preventDefault();e.stopPropagation();scaleAt(local(e),zoom*Math.exp(-e.deltaY*.0012))};
  board.onpointerdown=e=>{
    if(e.button!==0&&e.button!==1)return;
    const node=e.target.closest('.graph-node'),port=e.target.closest('.graph-port'),id=Number(node?.dataset.id);
    if(!port&&e.target.closest('button,input,select'))return;
    e.preventDefault();board.focus();
    const start=local(e);
    if(port){
      drag={port,id,start,cursor:world(start)};
      info.textContent='Solte sobre o conector do outro bloco. Botão direito na saída remove a ligação.';
    }else if(node&&e.button===0){
      if(e.shiftKey&&selection.has(id)){selection.delete(id);highlight();return}
      if(!selection.has(id)&&!e.shiftKey)selection.clear();
      selection.add(id);highlight();
      drag={start,ids:[...selection]};
    }else{drag={start,offset};selection.clear();highlight()}
    board.setPointerCapture(e.pointerId);
  };
  board.onpointermove=e=>{
    if(!drag)return;
    const p=local(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
    if(drag.offset){offset=coords(drag.offset.x+dx,drag.offset.y+dy);transform();return}
    if(drag.port)drag.cursor=world(p);
    else for(const id of drag.ids){
      const g=pick(id).rule.graph,view=views.get(id);
      view.style.left=Math.round(g.x+dx/zoom)+'px';view.style.top=Math.round(g.y+dy/zoom)+'px';
    }
    lines();
  };
  board.onpointerup=e=>{
    if(!drag)return;
    const d=drag;drag=null;
    if(d.port){
      const other=document.elementFromPoint(e.clientX,e.clientY)?.closest('.graph-port');
      info.textContent=hint;lines();
      if(!other||(d.port.dataset.port==='in')===(other.dataset.port==='in'))return;
      const [out,input]=d.port.dataset.port==='in'?[other,d.port]:[d.port,other];
      connect(Number(out.parentElement.dataset.id),out.dataset.port,Number(input.parentElement.dataset.id));
    }else if(d.ids){
      modify(r=>{
        if(!selection.has(r.eventId))return r;
        const view=views.get(r.eventId);
        return {...r,graph:{...r.graph,x:view.offsetLeft,y:view.offsetTop}};
      });
    }
  };
  board.onpointercancel=()=>{drag=null;refresh()};
  window.addEventListener('keydown',e=>{
    if(panel.hidden||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){menu.hidden=true;board.focus();return}
    if(e.target.matches('input,select,textarea,[contenteditable=true]'))return;
    const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
    if(key==='delete'||(ctrl&&['z','y','d','g'].includes(key))){
      e.preventDefault();e.stopImmediatePropagation();
      if(key==='delete')remove();
      if(key==='d')duplicate();
      if(key==='z'||key==='y')replayEdit(key==='y');
    }
  },true);
  function close(){
    if(panel.hidden)return;
    panel.hidden=true;menu.hidden=true;drag=null;
    tab.setAttribute('aria-pressed','false');
    $('show-editor-3d').setAttribute('aria-pressed','true');
  }
  function open(requested){
    if(tab.disabled)return;
    const id=requested??selected();
    show3D();panel.hidden=false;
    $('show-editor-3d').setAttribute('aria-pressed','false');tab.setAttribute('aria-pressed','true');
    refresh();
    if(id&&owners.some(o=>o?.id===id))ownerSelect.value=id;
    fit();board.focus();
    if(requested){selection=new Set(entries.filter(e=>e.owner?.id===requested).map(e=>e.rule.eventId));highlight()}
  }
  tab.onclick=()=>open();
  new ResizeObserver(()=>{if(!panel.hidden)lines()}).observe(board);
  return {open,close,refresh,suspend(){if(!panel.hidden){resumeAfterPlay=true;close()}},resume(){if(resumeAfterPlay){resumeAfterPlay=false;open()}}};
}
