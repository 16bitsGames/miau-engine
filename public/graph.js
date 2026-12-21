import {statusTriggers} from './character-status.js';
import {statusTargets,initialStatus,choices as statusChoices,switchTarget} from './status-fields.js';
import {catalog as badgeCatalog,badgeOptions} from './achievement-ui.js';
import {arithmetic,comparisons,logic,numberFields,setNumber} from './graph-numbers.js';
import {objectProperty,readableProperty} from './object-properties.js';
import {t as translate} from './i18n.js';
import {uiTiming,eventKeys,actionGroups,playerTiming,sceneTiming,objectTiming,vectorTiming,timing} from './event-sheet.js';
import {eventName,nameKey} from './event-flow.js';

const $=id=>document.getElementById(id);
const labels=groups=>new Map(groups.flatMap(([,items])=>items));
const actions=labels(actionGroups);
const triggers=owner=>!owner?sceneTiming:owner.behavior==='player'?playerTiming:owner.interfaceLayer?uiTiming:owner.vectorId?vectorTiming:owner.behavior==='trigger'?timing:objectTiming;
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
const booleanActions=['createBoolean','setBoolean'];
const variableActions=['createVariable','setVariable','addVariable'];
const dataLabels={status:'Está no estado',variable:'Ler variável',random:'Sortear número',health:'Vida do jogador',maxHealth:'Vida máxima do jogador',points:'Pontos do jogador'};
export function setupGraph({sources,isCharacter,sourceName,rulesFor,openEventSheet,editScene,writeRules,replayEdit,selected,show3D,identifyEvents,copyIds}){
  const tab=$('open-graph'),panel=$('graph-editor'),board=$('graph-board'),plane=$('graph-plane');
  const nodes=$('graph-nodes'),svg=$('graph-lines'),ownerSelect=$('graph-owner'),menu=$('graph-menu');
  const search=menu.querySelector('input'),results=menu.querySelector('div'),info=$('graph-info');
  let offset={x:30,y:30},zoom=1,drag,resumeAfterPlay=false,entries=[],owners=[],selection=new Set();
  const views=new Map(),expandedInputs=new Set();
  const name=o=>o?sourceName(o):'Cena inteira';
  const local=e=>{const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const world=p=>coords((p.x-offset.x)/zoom,(p.y-offset.y)/zoom);
  const source=()=>owners.find(o=>o?.id===ownerSelect.value);
  const variableList=element('datalist');
  variableList.id='graph-variable-names';
  const booleanList=element('datalist');
  booleanList.id='graph-boolean-names';
  panel.append(variableList,booleanList);
  function booleanNames(){
    const names=new Set();
    for(const owner of owners)for(const rule of rulesFor(owner)){
      if(rule.graph?.data==='booleanVariable')names.add(rule.graph.variable);
      for(const a of rule.actions)if(booleanActions.includes(a.action))names.add(a.name);
    }
    return [...names].filter(Boolean);
  }
  function sceneNames(){
    const names=new Set();
    for(const owner of owners)for(const rule of rulesFor(owner)){
      for(const a of rule.actions)if(variableActions.includes(a.action)||a.action==='readProperty')names.add(a.name);
      names.add(rule.variableCondition?.name);
      if(rule.graph?.test?.source==='variable')names.add(rule.graph.test.name);
      if(rule.graph?.data==='variable')names.add(rule.graph.variable);
    }
    return [...names].filter(Boolean);
  }
  const pick=id=>entries.find(e=>e.rule.eventId===id);
  function outputLabel(id){
    const rule=pick(id)?.rule,action=rule?.actions[0];
    if(action?.action==='readProperty'){
      const prop=objectProperty(action.property);
      return prop?translate(prop.group)+' · '+translate(prop.label):undefined;
    }
    if(rule?.graph.data==='variable')return rule.graph.variable;
    const label=arithmetic[rule?.graph.data]?.label??dataLabels[rule?.graph.data];
    return label&&translate(label);
  }
  const eventList=()=>owners.flatMap(owner=>rulesFor(owner)
    .filter(r=>!r.graph?.data)
    .map(rule=>({rule,owner,label:eventName(rule)+' · #'+rule.eventId+' · '+name(owner)})));
  const existing=$('graph-existing');
  existing.onchange=()=>{
    const id=Number(existing.value),entry=eventList().find(e=>e.rule.eventId===id);
    if(!entry)return;
    const {owner,rule}=entry;
    if(!rule.graph){
      const x=Math.min(0,...entries.map(e=>e.rule.graph.x))-280;
      commit(new Map([[owner,rulesFor(owner).map(r=>r.eventId===id?{...r,graph:{x,y:0}}:r)]]));
    }
    ownerSelect.value=owner?.id??'scene';
    const view=views.get(id);
    selection=new Set([id]);highlight();
    zoom=1;offset=coords((board.clientWidth-view.offsetWidth)/2-view.offsetLeft,(board.clientHeight-view.offsetHeight)/2-view.offsetTop);
    transform();existing.value='';board.focus();
  };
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
      const seen=new Set(),stack=[[to,false,false]];
      while(stack.length){
        const [t,hasEvent,hasWait]=stack.pop();
        const g=pick(t)?.rule.graph;
        if(!g)continue;
        const custom=hasEvent||Boolean(g.custom),wait=hasWait||g.delay>0||Boolean(g.inputs?.delay);
        if(t===id){
          if(!custom||!wait){info.textContent=translate('Use um evento personalizado e uma espera maior que zero no ciclo.');return}
          continue;
        }
        const state=[t,custom,wait].join(':');
        if(seen.has(state))continue;
        seen.add(state);
        stack.push([g.next,custom,wait],[g.no,custom,wait]);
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
      if(Object.values(g.inputs??{}).some(id=>selection.has(id)))r={...r,graph:{...g,inputs:Object.fromEntries(Object.entries(g.inputs).filter(([,id])=>!selection.has(id)))}};
      if(selection.has(g.input))r={...r,graph:{...r.graph,input:undefined}};
      if(!selection.has(g.next)&&!selection.has(g.no))return r;
      return {...r,graph:{...r.graph,next:selection.has(g.next)?undefined:g.next,no:selection.has(g.no)?undefined:g.no}};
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
      for(const [key,id] of Object.entries(copy.graph.inputs??{}))copy.graph.inputs[key]=map.get(id)??id;
      if(map.has(copy.graph.input))copy.graph.input=map.get(copy.graph.input);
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
    for(const {rule} of entries){
      for(const input of views.get(rule.eventId).querySelectorAll('.value-in')){
        const id=input.dataset.field?rule.graph.inputs?.[input.dataset.field]:rule.graph.input;
        const out=views.get(id)?.querySelector('.value-out');
        if(out)wire(endpoint(out),endpoint(input),input.classList.contains('boolean')?'boolean':'data');
      }
    }
    if(drag?.port)wire(endpoint(drag.port),drag.cursor,'draft');
  }
  function renderNode({owner,rule:r}){
    const g=r.graph,id=r.eventId,a=r.actions[0];
    const kind=g.custom?'trigger':g.data?'data':g.test?'test':g.delay!==undefined?'delay':r.event==='manual'?'action':'trigger';
    const textAction=kind==='action'&&['consoleLog','showMessage'].includes(a?.action);
    const gate=logic[g.data],comparison=comparisons[g.data];
    const booleanRead=g.data==='booleanVariable';
    const booleanOutput=Boolean(g.data==='status'||comparison||gate||booleanRead);
    const booleanWrite=kind==='action'&&booleanActions.includes(a?.action);
    const op=arithmetic[g.data]??comparison;
    const title=g.data==='status'?translate('Está no estado'):booleanRead?translate('Ler variável booleana'):gate?gate.label:op?translate(op.label)+' · A '+op.symbol+' B':kind==='action'&&a?.customOnly?translate('Chamar Evento'):g.custom?translate('Evento personalizado'):g.data==='variable'?translate('Ler variável'):g.data==='random'?translate('Sortear número'):g.data?'Obter '+dataLabels[g.data].toLowerCase():kind==='trigger'?labels(triggers(owner)).get(r.event):kind==='action'?(a?.action==='setVariable'?translate('Gravar variável'):actions.get(a?.action)??'Chamada manual'):kind==='test'?'Se / Senão':'Aguardar';
    const el=element('article','graph-node '+kind);
    el.dataset.id=id;el.style.left=g.x+'px';el.style.top=g.y+'px';
    const bar=element('div','node-bar');
    const edit=()=>openEventSheet(owner?.id,true,id);
    bar.append(element('b','',title));
    if(!g.data)bar.append(button('⋯','Configurar '+eventName(r),edit));
    el.append(bar);
    const meta=element('div','node-meta','#'+id+' · '+name(owner)+' · '+eventName(r));
    meta.title=meta.textContent;el.append(meta);
    function field(label,key,value,options){
      const input=element(options?'select':'input');
      input.setAttribute('aria-label',label);input.title=label;
      if(options)for(const [v,l] of options)input.add(new Option(l,v));
      else if(typeof value==='number'){
        input.type='number';input.min=key==='delay'?0:-1000000;input.max=1000000;input.step=key==='delay'||key==='value'?'any':1;
      }else input.maxLength=40;
      if(key==='name'&&g.test?.source==='variable')input.setAttribute('list',variableList.id);
      input.value=value;
      input.onchange=()=>{
        const next=typeof value==='number'?input.valueAsNumber:input.value.trim();
        if(next===''||Number.isNaN(next)||!input.checkValidity()){input.value=value;return}
        patch(id,g.test?{test:{...g.test,[key]:next}}:{[key]:next});
      };
      return input;
    }
    if(g.data==='status'||statusTriggers.includes(r.event)){
      const targets=statusTargets(sources(),isCharacter,name);
      const ref=r.statusWatch??initialStatus(targets,owner);
      const save=statusWatch=>modify(c=>c.eventId===id?{...c,statusWatch}:c);
      for(const [key,options] of [['target',targets],['status',statusChoices(ref.target)]]){
        const select=element('select','node-details');
        select.setAttribute('aria-label',translate(key==='target'?'Personagem':'Estado'));
        for(const [value,label] of options)select.add(new Option(key==='status'?translate(label):label,value));
        select.value=ref[key];
        select.onchange=()=>save(key==='target'?switchTarget(ref,select.value):{...ref,status:select.value});
        el.append(select);
      }
    }
    if(booleanRead||booleanWrite||g.data==='variable'||(kind==='action'&&variableActions.includes(a?.action))){
      const reading=booleanRead||g.data==='variable';
      const input=element('input','node-details');
      input.type='text';input.maxLength=40;
      input.setAttribute('aria-label',translate('Variável'));
      input.setAttribute('list',booleanRead||booleanWrite?booleanList.id:variableList.id);
      input.value=reading?g.variable:a.name;
      input.onfocus=()=>input.select();
      input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
      input.onchange=()=>{
        const name=input.value.trim();
        if(!name){input.value=reading?g.variable:a.name;return}
        if(reading)patch(id,{variable:name});
        else modify(current=>current.eventId===id?{...current,actions:[{...a,name},...current.actions.slice(1)]}:current);
      };
      el.append(input);
      if(booleanRead)el.append(element('div','node-boolean',translate('Booleano →')));
      else if(reading)el.append(element('div','node-value',translate('Número →')));
    }else if(g.custom){
      const input=element('input','node-details');
      input.value=eventName(r);input.maxLength=60;
      input.setAttribute('aria-label',translate('Nome do evento'));
      input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
      input.onchange=()=>{
        const next=input.value.trim();
        if(!next||owners.some(o=>rulesFor(o).some(other=>other.eventId!==id&&nameKey(eventName(other))===nameKey(next)))){
          info.textContent=translate('Escolha um nome de evento único.');
          input.value=eventName(r);return;
        }
        modify(current=>current.eventId===id?{...current,eventName:next}:current);
      };
      el.append(input);
    }else if(g.data){
      el.append(element('div',booleanOutput?'node-boolean':'node-value',booleanOutput?translate('Booleano →'):op?translate('Resultado →'):'Número →'));
      if(g.data==='divide')el.title=translate('Divisão por zero retorna 0.');
    }else if(g.test){
      const predicateGraph=pick(g.inputs?.predicate)?.rule.graph;
      const predicate=predicateGraph?.data;
      const source=comparisons[predicate];
      el.append(element('div','node-condition',predicate==='status'?translate('Está no estado'):predicate==='booleanVariable'?predicateGraph.variable:source?translate(source.label)+' · A '+source.symbol+' B':logic[predicate]?.label??translate('Condição')));
      const box=element('div','node-test'),t=g.test;
      box.hidden=Boolean(g.inputs?.predicate);
      box.append(field('Consultar','source',t.source,[['variable','Variável'],['item','Item']]),field('Nome','name',t.name),
        field('Comparação','comparison',t.comparison,[['eq','='],['gte','≥'],['lte','≤']]),field('Valor','value',t.value));el.append(box);
    }else if(kind==='action'&&a?.action==='chainEvent'){
      const select=element('select','node-details');
      select.setAttribute('aria-label','Evento de destino');
      for(const {rule,label} of eventList())if(rule.eventId!==id&&(!a.customOnly||rule.graph?.custom))select.add(new Option(a.customOnly?eventName(rule):label,rule.eventId));
      select.value=String(a.eventId);
      select.title=select.selectedOptions[0]?.text||'Escolha um evento de destino';
      select.onchange=()=>modify(current=>current.eventId===id
        ?{...current,actions:[{...a,eventId:Number(select.value)},...current.actions.slice(1)]}:current);
      el.append(select);
    }else if(kind==='action'&&a?.property?.startsWith('components.camera.')&&objectProperty(a.property)){
      const prop=objectProperty(a.property),read=a.action==='readProperty';
      const target=owners.find(o=>o?.id===a.target);
      if(readableProperty(prop)){
        const mode=element('select','camera-action-mode');
        mode.setAttribute('aria-label',translate('Ação'));
        for(const key of ['changeProperty','readProperty'])mode.add(new Option(translate(actions.get(key)),key));
        mode.value=a.action;
        mode.onchange=()=>{
          const next={action:mode.value,target:a.target,property:a.property};
          if(read){
            const number=a.name?Number(a.name.trim().replace(',','.')):NaN;
            next.value=prop.type==='number'&&Number.isFinite(number)&&number>=prop.min&&number<=prop.max
              ?number:target?.components?.camera?.[prop.path.at(-1)]??prop.value;
          }
          modify(current=>current.eventId===id?{...current,actions:[next,...current.actions.slice(1)]}:current);
        };
        bar.querySelector('b').replaceWith(mode);
      }
      const caption=translate('Câmera')+' · '+translate(prop.label);
      const config=button(caption,caption+' · '+name(target),edit);
      config.className='node-details';
      el.append(config);
      const input=element('input');
      const label=element('label','node-delay',translate(read?'Variável':'Novo valor'));
      input.type=read?'text':prop.type==='boolean'?'checkbox':prop.type;
      if(read){input.maxLength=40;input.placeholder=translate('Opcional')}
      if(input.type==='number'){input.min=prop.min;input.max=prop.max;input.step='any'}
      if(input.type==='checkbox')input.checked=a.value;
      else input.value=read?(a.name??''):a.value;
      input.onchange=()=>{
        const value=read?input.value.trim():input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value;
        if((!read&&value==='')||Number.isNaN(value)||!input.checkValidity()){input.value=read?(a.name??''):a.value;return}
        modify(current=>current.eventId===id?{...current,actions:[{...a,[read?'name':'value']:read&&!value?undefined:value},...current.actions.slice(1)]}:current);
      };
      label.append(input);el.append(label);
    }else if(kind==='action'&&a?.action==='unlockAchievement'){
      if(badgeCatalog?.length){
        const select=element('select','node-details');
        for(const [key,label] of badgeOptions(a))select.add(new Option(label,key));
        select.value=a.text;
        select.onchange=()=>modify(c=>c.eventId===id?{...c,actions:[{...c.actions[0],text:select.value,amount:badgeCatalog.find(b=>b.id===select.value)?.points??25},...c.actions.slice(1)]}:c);
        el.append(select);
      }else for(const [key,title] of [['text','Conquista'],['amount','Pontos (G)']]){
        const input=element('input','node-details');
        if(key==='amount')Object.assign(input,{type:'number',min:1,max:100});
        else input.maxLength=60;
        input.title=title;input.setAttribute('aria-label',title);input.value=a[key];
        input.onchange=()=>{
          const value=key==='text'?input.value.trim()||a.text:Math.min(100,Math.max(1,Math.round(+input.value)));
          input.value=value;
          modify(c=>c.eventId===id?{...c,actions:[{...c.actions[0],[key]:value},...c.actions.slice(1)]}:c);
        };
        el.append(input);
      }
    }else if(textAction){
      const input=element('input','node-details');
      const linked=outputLabel(g.input);
      input.type='text';input.maxLength=160;input.value=linked||a.text;
      input.disabled=Boolean(linked);
      input.title=linked?'Valor conectado. Clique com o botão direito na entrada verde para remover.':'Mensagem ou valor conectado';
      input.placeholder='Digite a mensagem…';
      input.setAttribute('aria-label',a.action==='consoleLog'?'Mensagem do log':'Mensagem do jogo');
      input.onfocus=()=>input.select();
      input.onkeydown=e=>{
        if(e.isComposing)return;
        if(e.key==='Escape')input.value=a.text;
        if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();input.blur()}
      };
      input.onchange=()=>{
        const text=input.value.trim()||a.text;
        input.value=text;
        if(text!==a.text)modify(current=>current.eventId===id
          ?{...current,actions:[{...current.actions[0],text},...current.actions.slice(1)]}:current);
      };
      el.append(input);
    }else if(r.event==='keyPressed'){
      const label=element('label','node-delay','Tecla'),select=element('select');
      select.setAttribute('aria-label','Tecla');
      for(const [key,text] of eventKeys)select.add(new Option(text,key));
      select.value=r.inputKey??'q';
      select.onchange=()=>modify(current=>current.eventId===id?{...current,inputKey:select.value}:current);
      label.append(select);el.append(label);
    }else if(kind==='delay'){
      const label=element('label','node-delay','Segundos');label.append(field('Atraso (s)','delay',g.delay));el.append(label);
    }else{
      const details=r.event==='start'?'Uma vez ao iniciar':r.event==='update'?'A cada quadro':kind==='trigger'?(r.event==='timer'?r.interval+' s':'Configurar') :
        [a?.name,a?.property==='color'?'Cor':a?.property,a?.value,a?.text,a?.item,a?.amount,a?.channel,a?.target&&name(owners.find(o=>o?.id===a.target))].filter(v=>v!=null).join(' · ');
      const config=button(details||'Configurar','Editar '+title,edit);config.className='node-details';el.append(config);
    }
    if(kind==='trigger'){
      const label=element('label','node-delay','Atraso inicial (s)');
      const input=element('input');
      input.type='number';input.min=0;input.step='any';input.value=r.startDelay??0;
      input.setAttribute('aria-label','Atraso inicial (s)');
      input.onchange=()=>{
        const startDelay=input.valueAsNumber;
        if(!Number.isFinite(startDelay)||startDelay<0){input.value=r.startDelay??0;return}
        modify(current=>current.eventId===id?{...current,startDelay}:current);
      };
      label.append(input);el.append(label);
    }
    if(r.actions.length>1||kind==='trigger'&&a){
      const more=element('div','node-extra',r.actions.slice(kind==='trigger'?0:1).map(a=>actions.get(a.action)).join(' · '));
      more.title=more.textContent;el.append(more);
    }
    const port=(key,label)=>{
      const p=button('',label);p.className='graph-port '+key;p.dataset.port=key;
      if(key==='value-in'){
        p.title='Entrada de dados · Botão direito desconecta';
        p.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();patch(id,{input:undefined})};
        if(g.input)p.classList.add('linked');
      }else if(key==='value-out'){
        p.title='Arraste para uma entrada verde de dados';
        p.oncontextmenu=e=>{
          e.preventDefault();e.stopPropagation();
          modify(r=>{
            const graph=r.graph;
            if(graph.input!==id&&!Object.values(graph.inputs??{}).includes(id))return r;
            return {...r,graph:{...graph,input:graph.input===id?undefined:graph.input,
              inputs:Object.fromEntries(Object.entries(graph.inputs??{}).filter(([,source])=>source!==id))}};
          });
        };
      }else if(key!=='in'){
        p.title=label+' · Arraste até uma entrada. Botão direito desconecta.';
        p.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();connect(id,key,undefined)};
        if(g[key])p.classList.add('linked');
      }
      el.append(p);return p;
    };
    if(g.data){
      const output=port('value-out','Saída de dados');
      if(booleanOutput){
        output.classList.add('boolean');
        output.title=translate('Booleano →');
      }
    }
    else{
      if(kind!=='trigger'||g.custom)port('in','Entrada');
      port('next',g.test?'Sim':'Saída');
      if(textAction)port('value-in','Entrada de dados');
      if(a?.action==='readProperty'){
        el.append(element('div','node-value',translate('Número →')));
        port('value-out','Saída de dados').classList.add('property-output');
      }
    }
    if(g.test){
      const condition=port('value-in','Condição');
      condition.dataset.field='predicate';
      condition.classList.add('boolean');
      condition.classList.toggle('linked',Boolean(g.inputs?.predicate));
      condition.oncontextmenu=e=>{
        e.preventDefault();e.stopPropagation();
        const inputs={...g.inputs};delete inputs.predicate;patch(id,{inputs});
      };
    }
    if(g.test){port('no','Não');el.append(element('span','yes-label','Sim'),element('span','no-label','Não'))}
    const existingNumbers=new Map();
    if(kind==='delay')existingNumbers.set('delay',el.querySelector('input'));
    if(kind==='trigger')existingNumbers.set('startDelay',el.querySelector('.node-delay input'));
    if(g.test)existingNumbers.set('test',el.querySelector('.node-test input[type=number]'));
    if(kind==='action'&&a?.property?.startsWith('components.camera.'))existingNumbers.set('0.value',el.querySelector('input[type=number]'));
    const pins=textAction?[[el.querySelector('.value-in'),el.querySelector('input.node-details')]]:[];
    const booleanPins=gate?[...gate.keys]:[];
    r.actions.forEach((action,i)=>{if(booleanActions.includes(action.action))booleanPins.push(i+'.value')});
    for(const key of booleanPins){
      const index=Number(key.split('.')[0]);
      const action=r.actions[index];
      const letter=action?translate(action.action==='createBoolean'?'Valor inicial':'Valor'):key.toUpperCase();
      const field='bool'+letter;
      const row=element('label','logic-operand',letter);
      if(action)row.classList.add('boolean-value');
      const select=element('select');
      select.setAttribute('aria-label',letter);
      const origin=pick(g.inputs?.[key])?.rule.graph;
      const source=origin?.data;
      const linked=source==='status'?translate('Está no estado'):source==='booleanVariable'?origin.variable:logic[source]?.label??(comparisons[source]&&translate(comparisons[source].label));
      if(linked){
        select.add(new Option(linked));
        select.disabled=true;
      }else{
        select.add(new Option(translate('Falso'),'false'));
        select.add(new Option(translate('Verdadeiro'),'true'));
        select.value=String(action?.value??g[field]??false);
        select.onchange=()=>{
          const value=select.value==='true';
          if(action)modify(current=>current.eventId===id?setNumber(current,key,value):current);
          else patch(id,{[field]:value});
        };
      }
      row.append(select);el.append(row);
      const pin=port('value-in',letter);
      pin.dataset.field=key;
      pin.classList.add('boolean');
      pin.classList.toggle('linked',Boolean(linked));
      pin.oncontextmenu=e=>{
        e.preventDefault();e.stopPropagation();
        const inputs={...g.inputs};delete inputs[key];patch(id,{inputs});
      };
      pins.push([pin,select]);
    }
    const expanded=expandedInputs.has(id);
    const fields=numberFields(r);
    if(!g.data&&(owner||kind!=='trigger')){
      const toggle=button(expanded?'−':'＋',translate('Parâmetros numéricos'),()=>{
        if(expanded)expandedInputs.delete(id);else expandedInputs.add(id);
        refresh();
      });
      toggle.setAttribute('aria-expanded',String(expanded));
      bar.insertBefore(toggle,bar.lastElementChild);
    }
    for(const [key,f] of fields){
      if(key==='maxHealth'&&!owner)continue;
      if(!expanded&&!g.inputs?.[key]&&(
        (key==='maxHealth'&&r.maxHealth==null)||
        (kind!=='trigger'&&((key==='startDelay'&&!r.startDelay)||(key==='chance'&&r.chance===100)))
      ))continue;
      let input=existingNumbers.get(key);
      if(!input){
        const row=element('label','graph-number',translate(f.label));
        input=element('input');
        input.type='number';input.step=f.integer?'1':'any';
        if(Number.isFinite(f.min))input.min=f.min;
        if(Number.isFinite(f.max))input.max=f.max;
        input.value=f.value;
        if(key==='pathPoint'&&!r.pathPoint){input.value='';input.placeholder=translate('Qualquer ponto')}
        if(key==='maxHealth'&&r.maxHealth==null){input.value='';input.placeholder=translate('Qualquer vida')}
        input.onchange=()=>{
          if(!input.value&&['pathPoint','maxHealth'].includes(key)){modify(rule=>rule.eventId===id?setNumber(rule,key,undefined):rule);return}
          const n=input.valueAsNumber;
          if(!Number.isFinite(n)||!input.checkValidity()){input.value=f.value;return}
          modify(rule=>rule.eventId===id?setNumber(rule,key,n):rule);
        };
        row.append(input);el.append(row);
      }
      const pin=port('value-in',f.label);
      pin.dataset.field=key;
      const linked=outputLabel(g.inputs?.[key]);
      pin.classList.toggle('linked',Boolean(linked));
      pin.oncontextmenu=e=>{
        e.preventDefault();e.stopPropagation();
        const inputs={...g.inputs};delete inputs[key];patch(id,{inputs});
      };
      if(linked){
        input.type='text';input.value=linked;input.disabled=true;input.title=input.value;
      }
      pins.push([pin,input]);
    }
    nodes.append(el);views.set(id,el);
    for(const [pin,input] of pins){
      pin.style.top=(input.offsetTop+input.offsetHeight/2-9)+'px';
      pin.style.bottom='auto';
    }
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
    existing.replaceChildren(new Option('Selecionar evento…',''));
    const list=eventList();
    for(const {rule,label} of list)existing.add(new Option(label+(rule.graph?'':' · Trazer ao Graph'),rule.eventId));
    existing.disabled=!list.length;
    booleanList.replaceChildren(...booleanNames().map(name=>new Option(name,name)));
    variableList.replaceChildren(...sceneNames().map(name=>new Option(name,name)));
    views.clear();nodes.replaceChildren();
    for(const item of entries)renderNode(item);
    $('graph-empty').hidden=entries.length>0;
    highlight();transform();lines();info.textContent=hint;
  }
  function palette(point,eventsOnly=false){
    const owner=source();
    const {availableActions,makeAction,propertyOptions,propertyAction,targetsByEffect}=openEventSheet.prepare(owner);
    const options=[];
    const destinations=eventList().map(({rule,label})=>[rule.eventId,label]);
    const player=owners.find(o=>o?.behavior==='player');
    const targets=[...new Set(eventsOnly?[undefined,player,owner]:[owner,player])];
    const quick=[];
    for(const target of targets)for(const [category,items] of triggers(target))for(const [event,label] of items){
      const keyboard=target===player&&event==='keyPressed';
      if((event==='manual'&&(!eventsOnly||target!==owner))||(!eventsOnly&&target!==owner&&!keyboard))continue;
      const shortcut=keyboard||['start','update'].includes(event);
      const group=shortcut?(target?'Jogador · Teclado':'Cena · Execução'):eventsOnly?name(target)+' · '+category:'Gatilhos · '+category;
      (shortcut?quick:options).push([group,label,'trigger',()=>({event,...(statusTriggers.includes(event)?{statusWatch:initialStatus(statusTargets(sources(),isCharacter,name),target)}:{}),...(event==='keyPressed'?{inputKey:'g'}:{})}),target]);
    }
    options.unshift(...quick);
    options.unshift(['Eventos',translate('Evento personalizado'),'trigger',()=>{
      const names=new Set(owners.flatMap(o=>rulesFor(o).map(rule=>nameKey(eventName(rule)))));
      let number=1;
      while(names.has(nameKey(translate('Evento personalizado')+' '+number)))number++;
      return {custom:true,eventName:translate('Evento personalizado')+' '+number};
    },owner]);
    if(!eventsOnly){
      const customEvents=eventList().filter(({rule})=>rule.graph?.custom);
      const call=rule=>({actions:[{action:'chainEvent',customOnly:true,eventId:rule.eventId,delay:0}]});
      options.unshift(['Eventos',translate('Chamar Evento'),'action',()=>call(customEvents[0].rule),undefined,
        'Chamar Evento'+' Call Event',!customEvents.length]);
      for(const {rule} of customEvents){
        options.push([translate('Chamar evento personalizado'),eventName(rule),'action',()=>call(rule)]);
      }
      options.push(['Dados',translate('Sortear número'),'data',()=>({data:'random',min:0,max:1}),undefined,'Random Float Range Sorteio Aleatório']);
      options.push(['Estado do personagem','Está no estado','data',()=>({data:'status',statusWatch:initialStatus(statusTargets(sources(),isCharacter,name),owner)}),undefined,'Character status']);
      for(const [data,gate] of Object.entries(logic)){
        options.push([translate('Lógica'),gate.label,'data',()=>({data}),undefined,'Logic Lógica']);
      }
      for(const [data,op] of Object.entries(comparisons)){
        options.push([translate('Comparações'),translate(op.label)+' · A '+op.symbol+' B','data',
          ()=>({data,a:0,b:0}),undefined,[op.label,'Comparações',op.symbol].join(' ')]);
      }
      for(const [data,op] of Object.entries(arithmetic)){
        options.push([translate('Matemática'),translate(op.label)+' · A '+op.symbol+' B','data',
          ()=>({data,a:0,b:op.initial}),undefined,[data,op.label,'Matemática'].join(' ')]);
      }
      const flags=booleanNames();
      let freshFlag='ativo',serial=2;
      while(flags.includes(freshFlag))freshFlag='ativo'+serial++;
      const flag=flags[0]??freshFlag;
      const flagGroup=translate('Variáveis booleanas');
      options.push(
        [flagGroup,translate('Criar variável booleana'),'action',()=>({actions:[{action:'createBoolean',name:freshFlag,value:false}]})],
        [flagGroup,translate('Ler variável booleana'),'data',()=>({data:'booleanVariable',variable:flag}),undefined,'Get Boolean'],
        [flagGroup,translate('Gravar variável booleana'),'action',()=>({actions:[{action:'setBoolean',name:flag,value:true}]})]
      );
      const names=sceneNames();
      let fresh='contador',suffix=2;
      while(names.includes(fresh))fresh='contador'+suffix++;
      const variable=names[0]??fresh;
      const category=translate('Variáveis');
      options.push([category,translate('Criar variável'),'action',()=>({actions:[{action:'createVariable',name:fresh,value:0}]})],
        [category,translate('Ler variável'),'data',()=>({data:'variable',variable}),undefined,'Get Variable'],
        [category,translate('Gravar variável'),'action',()=>({actions:[{action:'setVariable',name:variable,value:1}]}),undefined,translate('Definir variável')],
        [category,translate('Somar à variável'),'action',()=>({actions:[{action:'addVariable',name:variable,value:1}]})]);
      for(const [data,label] of Object.entries(dataLabels))if(!['random','variable'].includes(data))
        options.push(['Dados · Jogador','Obter '+label.toLowerCase(),'data',()=>({data})]);
      options.push(['Fluxo','Se / Senão','test',()=>({test:{source:'variable',name:'contador',comparison:'gte',value:1}})],
        ['Fluxo','Aguardar (delay)','delay',()=>({delay:1})]);
      const cameras=targetsByEffect.camera;
      for(const mount of cameras.includes(owner)?[owner]:cameras){
        const group=translate('Câmera')+' · '+name(mount);
        for(const [key,field] of propertyOptions(mount)){
          if(field.group!=='Câmera')continue;
          for(const action of readableProperty(field)?['changeProperty','readProperty']:['changeProperty']){
            const label=translate(actions.get(action))+' · '+translate(field.label);
            options.push([group,label,'action',()=>({actions:[propertyAction(mount,key,{action})]})]);
          }
        }
      }
      for(const [group,items] of actionGroups)for(const [key,label] of items){
        if(variableActions.includes(key)||booleanActions.includes(key))continue;
        if(availableActions[key]===false||(key==='chainEvent'&&!destinations.length)||(['openDoor','closeDoor'].includes(key)&&owner?.behavior!=='door'))continue;
        options.push(['Ações · '+group,label,'action',()=>({actions:[makeAction(key,{},destinations)]})]);
      }
    }
    function add(make,target){
      menu.hidden=true;
      const rules=rulesFor(target);
      if(rules.length>=24){info.textContent='Limite de 24 eventos em '+name(target)+'.';return}
      const {custom,delay,test,data,min,max,variable,a,b,...fields}=make(),g=world(point);
      while(entries.some(({rule:{graph:n}})=>Math.abs(n.x-g.x)<200&&Math.abs(n.y-g.y)<115))g.y+=150;
      const rule={event:'manual',interval:1,chance:100,actions:[],...fields,graph:{...g,custom,delay,test,data,min,max,variable,a,b}};
      commit(new Map([[target,[...rules,rule]]]));
      selection=new Set([rule.eventId]);highlight();
      if(g.y*zoom+offset.y>board.clientHeight-120||g.x*zoom+offset.x>board.clientWidth-220)fit();
      board.focus();
    }
    function filter(){
      results.replaceChildren();let last;
      const terms=normalize(search.value.trim()).split(/\s+/);
      for(const [group,label,kind,make,target,aliases='',disabled=false] of options){
        const haystack=normalize([group,label,aliases,translate(group),translate(label),label===translate('Evento personalizado')?'Custom Event':''].join(' '));
        if(!terms.every(term=>haystack.includes(term)))continue;
        if(last!==group)results.append(element('strong','',group));
        last=group;
        const item=button(label,label,()=>add(make,kind==='data'?undefined:kind==='trigger'?target:owner));item.className=kind;
        if(disabled){
          item.disabled=true;
          item.title=translate('Crie primeiro um evento personalizado.');
        }
        results.append(item);
      }
      if(!last)results.textContent='Nenhum bloco para este objeto.';
    }
    search.placeholder=eventsOnly?'Buscar evento…':'Buscar bloco…';
    menu.hidden=false;search.value='';filter();results.scrollTop=0;
    menu.style.left=Math.max(3,Math.min(panel.clientWidth-menu.offsetWidth-4,point.x))+'px';
    menu.style.top=Math.max(3,Math.min(panel.clientHeight-menu.offsetHeight-4,board.offsetTop+point.y))+'px';
    search.oninput=filter;search.focus();
  }
  $('graph-event').onclick=$('graph-empty').querySelector('button').onclick=()=>palette({x:24,y:35},true);
  $('graph-add').onclick=()=>palette({x:Math.max(22,board.clientWidth/2-110),y:Math.max(20,board.clientHeight/2-70)});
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
      info.textContent=port.dataset.port.startsWith('value-')?'Ligue a saída verde à entrada verde da mensagem ou do Log. Botão direito desconecta.':'Solte sobre o conector do outro bloco. Botão direito na saída remove a ligação.';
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
      if(!other)return;
      const ports=[d.port,other];
      if(ports.some(p=>p.dataset.port.startsWith('value-'))){
        const output=ports.find(p=>p.dataset.port==='value-out');
        const input=ports.find(p=>p.dataset.port==='value-in');
        if(output&&input){
          if(output.classList.contains('boolean')!==input.classList.contains('boolean')){
            info.textContent=translate('Conecte números aos pontos verdes e booleanos aos roxos.');
            return;
          }
          const to=Number(input.parentElement.dataset.id),from=Number(output.parentElement.dataset.id),key=input.dataset.field;
          const stack=[from],seen=new Set();
          while(stack.length){
            const id=stack.pop();
            if(id===to){info.textContent='Essa ligação criaria um ciclo.';return}
            if(seen.has(id))continue;
            seen.add(id);stack.push(...Object.values(pick(id)?.rule.graph.inputs??{}));
          }
          patch(to,key?{inputs:{...pick(to).rule.graph.inputs,[key]:from}}:{input:from});
        }
        else info.textContent='Conecte dados entre dois pontos verdes. Use os azuis para execução.';
        return;
      }
      if((d.port.dataset.port==='in')===(other.dataset.port==='in'))return;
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
