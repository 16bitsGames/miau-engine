import {statusTriggers} from './character-status.js';
import {statusTargets,initialStatus,choices as statusChoices,switchTarget} from './status-fields.js';
import {catalog as badgeCatalog,badgeOptions} from './achievement-ui.js';
import {t as translate} from './i18n.js';
import {eventName,nameKey} from './event-flow.js';
import { characterAnimations } from './character-animations.js';
import {defaultVision} from './vision.js';
import {readableProperty,availableObjectProperties,currentPropertyValue,objectProperty} from './object-properties.js';
import {effectSwitches} from './effect-switches.js';
const targetedEffects={...effectSwitches,cameraOn:{component:'camera'},cameraOff:{component:'camera'},playTween:{component:'tween'},stopTween:{component:'tween'}};
import { modelClipKey } from './model-animation.js';
import { movementEvents } from './zone-events.js';
import { weaponEntries } from './weapons.js';
const eventKeys = [...'abcdefghijklmnopqrstuvwxyz0123456789', ' '].map(key=>[key,key===' ' ? 'Espaço' : key.toUpperCase()]);
const playerTiming = [
  ['Teclado', [['keyPressed','Ao pressionar uma tecla']]],
  ['Missões', [['missionCompleted','Ao concluir a missão']]],
  ['Movimento', [['jump','Ao pular'],['walking','Está andando'],['jumping','Está pulando'],['running','Está correndo']]],
  ['Vida e combate', [['damage','Ao tomar dano'],['receiveHit','Ao receber um golpe'],['death','Ao morrer'],['shoot','Ao disparar']]],
  ['Inventário', [['inventoryCollect','Ao coletar um item'],['inventoryEquip','Ao equipar um item'],['inventoryUnequip','Ao desequipar um item'],
    ['inventoryUse','Ao usar um item'],['inventoryDrop','Ao largar um item'],['inventoryDeliver','Ao entregar um item']]]
];
const sceneTiming = [['Cena e tempo', [['start','Start · Ao iniciar a cena'],['update','Update · A cada quadro'],['timer','A cada intervalo'],['scriptSignal','Ao receber sinal de script']]]];
const objectTiming = [
  ['Visão', [['seePlayer','Ao ver o jogador']]],
  ['Teclado', [['keyPressed','Ao pressionar uma tecla perto do objeto']]],
  ['Contato e proximidade', [['enter','Ao tocar o objeto'],['exit','Ao parar de tocar'],
    ['while','Enquanto toca o objeto'],['near','Quando o jogador estiver perto']]],
  ['Interação e diálogo', [['interact','Ao pressionar E perto do objeto'],['dialogueChoice','Ao escolher resposta no diálogo']]],
  ['Vida e combate', [['hit','Ao acertar com disparo'],['receiveHit','Ao receber um golpe'],['destroyed','Ao morrer (vida zerada)']]],
  ['Veículos e corrida', [['vehicleEnter','Ao entrar no veículo'],['vehicleExit','Ao sair do veículo'],
    ['racePass','Ao passar pelo ponto de corrida']]],
  ['Percurso', [['pathArrival','Ao chegar a um ponto do percurso']]],
  ['Inventário', [['inventoryCollect','Quando este item for coletado'],['inventoryDeliver','Ao receber uma entrega']]]
];
const uiTiming=[['Interface',[['uiStart','Start · Ao iniciar a cena'],['uiClick','Ao clicar']]]];
const vectorTiming = [
  ['Contato e proximidade', [['enter','Ao tocar o objeto'],['exit','Ao parar de tocar'],
    ['while','Enquanto toca o objeto'],['near','Quando o jogador estiver perto']]],
  ['Interação', [['interact','Ao pressionar E perto do objeto'],['keyPressed','Ao pressionar uma tecla perto do objeto']]]
];
const timing = [['Zona', [['enter','Ao entrar'],['exit','Ao sair'],['while','Enquanto estiver na zona']]]];
const presetSounds = [['chime','Sino'],['alert','Alerta'],['pickup','Coleta'],['dawn','Melodia da aurora']];
const doorActions = [['openDoor','Abrir esta porta'],['closeDoor','Fechar esta porta']];
for(const groups of [sceneTiming,objectTiming,playerTiming,vectorTiming,uiTiming,timing])
  groups.push(['Encadeamento',[['manual','Somente por chamada']]]);

for(const groups of new Set([sceneTiming,objectTiming,playerTiming,vectorTiming,uiTiming,timing]))
  groups.push(['Estado do personagem',[['statusEnter','Ao entrar no estado'],['statusExit','Ao sair do estado'],['statusWhile','Enquanto estiver no estado']]]);
const actionGroups = [
  ['Câmera',[['cameraOn','Ativar câmera'],['cameraOff','Desativar câmera']]],
  ['Tween',[['playTween','Reproduzir Tween'],['stopTween','Parar Tween']]],
  ['Eventos',[['chainEvent','Executar Evento quando este terminar']]],
  ['Cenas', [['changeScene','Trocar de cena'],['saveProgress','Salvar progresso da fase'],['loadProgress','Continuar jogo salvo'],['toggleSound','Alternar som'],['toggleFullscreen','Alternar tela cheia'],['quitGame','Fechar jogo']]],
  ['Objetos', [['enable','Habilitar objetos'],['disable','Desativar objetos'],['animateModel','Reproduzir animação'],['readProperty','Ler propriedade'],['changeProperty','Mudar propriedade'],['callScript','Executar função de script'],...doorActions]],
  ['Variáveis booleanas',[['createBoolean','Criar variável booleana'],['setBoolean','Gravar variável booleana']]],
  ['Variáveis e pontos', [['createVariable','Criar variável'],['setVariable','Definir variável'],['addVariable','Somar à variável'],['addScore','Somar pontos'],['unlockAchievement','Desbloquear conquista']]],
  ['Iluminação e partículas', [['lightOn','Ligar luz'],['lightOff','Desligar luz'],
    ['particlesOn','Ligar partículas'],['particlesOff','Desligar partículas'],
    ['flashlightOn','Ligar lanterna'],['flashlightOff','Desligar lanterna']]],
  ['Depuração (Debug)', [['consoleLog','Log no console (console.log)']]],
  ['Mensagens e sons', [['showMessage','Mostrar mensagem'],['playSound','Tocar som']]],
  ['Jogador e combate', [['healPlayer','Curar jogador'],['damagePlayer','Causar dano ao jogador'],
    ['teleportPlayer','Teletransportar jogador'],['equipWeapon','Equipar arma'],['unequipWeapon','Desequipar arma'],
    ['punchPlayer','Soco no jogador']]],
  ['Personagens', [['animateCharacter','Reproduzir animação de personagem'],['alertPursuer','Alertar perseguidor']]],
  ['Inventário', [['giveItem','Adicionar ao inventário'],['removeItem','Retirar do inventário'],['collectObject','Coletar item']]],
  ['Missões', [['startObjectives','Iniciar missão'],['completeObjective','Concluir etapa'],['completeMission','Concluir missão']]]
];
const usesDoor = action=>doorActions.some(([key])=>key===action);
const comparisons = [['eq','Igual a'],['gte','Maior ou igual a'],['lte','Menor ou igual a']];
const variableInput = {type:'text',maxLength:40};
const variableNumber = {type:'number',min:-1000000,max:1000000};
const usesVariable = action=>action==='createVariable' || action==='setVariable' || action==='addVariable';
const itemAmount = {type:'number',min:1,max:999};
const usesItem = action=>action==='giveItem' || action==='removeItem';
const targeting = [['one','Sortear um'],['all','Executar todos']];

function renderField(label,value,change,options) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  const input = document.createElement(Array.isArray(options) ? 'select' : 'input');
  input.setAttribute('aria-label',label);
  if (Array.isArray(options)) {
    for (const [key,name] of options) input.add(new Option(name,key));
  } else {
    Object.assign(input,options);
  }
  input.value = value ?? '';
  input.onchange = ()=>{
    let next = input.value;
    if (input.type==='number') {
      next = input.value==='' && options.optional ? undefined
        : Number.isFinite(input.valueAsNumber)
          ? Math.min(input.max===""?Infinity:Number(input.max),Math.max(input.min===""?-Infinity:Number(input.min),options.step==='any' ? input.valueAsNumber : Math.round(input.valueAsNumber)))
          : value;
    } else if (input.type==='text') {
      next = next.trim() || (options.optional ? undefined : value || 'principal');
    }
    change(next);
    input.value = next ?? '';
  };
  wrapper.append(input);
  return wrapper;
}

function button(label,run) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.onclick = run;
  return element;
}

function searchText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
}

function renderEventPicker(field,entry,value,change,groups) {
  const picker = document.createElement('details');
  picker.className = 'event-timing';
  picker.name = 'event-timing';
  const summary = document.createElement('summary');
  const selected = groups.flatMap(([,options])=>options).find(([key])=>key===value);
  const label = document.createElement('span');
  label.className = 'event-field-label';
  label.textContent = field;
  const selection = document.createElement('span');
  selection.className = 'event-timing-selection';
  selection.textContent = selected?.[1] ?? 'Escolher '+entry;
  summary.append(label,selection);

  const panel = document.createElement('div');
  panel.className = 'event-timing-panel';
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = entry==='propriedade'?'Buscar propriedade…':'Buscar '+entry+'…';
  search.setAttribute('aria-label',entry==='propriedade'?search.placeholder:'Buscar '+entry+' por nome ou categoria');
  const results = document.createElement('div');
  results.className = 'event-timing-results';
  const empty = document.createElement('p');
  empty.setAttribute('role','status');

  function renderResults() {
    const terms = searchText(search.value).trim().split(/\s+/).filter(Boolean);
    results.replaceChildren();
    for (const [category,options] of groups) {
      const matches = options.filter(([,name])=>{
        const text = searchText([category,name,translate(category),translate(name)].join(' '));
        return terms.every(term=>text.includes(term));
      });
      if (!matches.length) continue;
      const group = document.createElement('section');
      const title = document.createElement('h4');
      title.textContent = category;
      group.append(title);
      for (const [key,name] of matches) {
        const option = button(name,()=>{
          if (key===value) {
            picker.open = false;
            summary.focus();
          } else change(key);
        });
        option.setAttribute('aria-pressed',String(key===value));
        const indicator = document.createElement('span');
        indicator.className = 'event-option-indicator';
        indicator.setAttribute('aria-hidden','true');
        if (key===value) indicator.textContent = '✓';
        option.prepend(indicator);
        group.append(option);
      }
      results.append(group);
    }
    empty.textContent = results.childElementCount ? '' : (entry==='propriedade'?'Nenhuma propriedade encontrada.':entry==='ação' ? 'Nenhuma ação encontrada.' : 'Nenhum gatilho encontrado.');
  }

  renderResults();
  search.addEventListener('input',renderResults);
  picker.addEventListener('toggle',()=>{
    if (picker.open) search.focus();
  });
  picker.addEventListener('keydown',event=>{
    if (event.key==='Escape' && picker.open) {
      event.preventDefault();
      event.stopPropagation();
      picker.open = false;
      summary.focus();
    }
    if (event.target===search && event.key==='Enter') {
      event.preventDefault();
      results.querySelector('button')?.click();
    }
  });
  panel.append(search,results,empty);
  picker.append(summary,panel);
  return picker;
}

export function setupEventSheet({identifyEvents,sources,sourceName,rulesFor,saveRules,objectives,uploadedSounds,isCharacter,modelClips,hasFlashlight,hasObjectLight,sceneTargets,propertySource}) {
  const dialog = document.getElementById('events-dialog');
  const selector = document.getElementById('event-zone');
  const list = document.getElementById('event-cards');
  const add = document.getElementById('add-event');
  const empty = document.getElementById('event-empty');
  const currentZone = ()=>sources().find(zone=>zone.id===selector.value);

  function patchRule(index,change,refresh=false) {
    const zone = currentZone();
    const rules = rulesFor(zone);
    saveRules(zone,rules.map((rule,i)=>i===index ? change(rule) : rule));
    if (refresh) render();
  }
  function patchAction(ruleIndex,actionIndex,change,refresh=false) {
    patchRule(ruleIndex,rule=>{
      const actions=rule.actions.slice(),before=actions[actionIndex],after=change(before);
      actions[actionIndex]=after;
      if(!rule.graph?.inputs||(before.action===after.action&&before.property===after.property))return {...rule,actions};
      const inputs=Object.fromEntries(Object.entries(rule.graph.inputs).filter(([key])=>!key.startsWith(actionIndex+'.')));
      return {...rule,actions,graph:{...rule.graph,inputs}};
    },refresh);
  }

  function prepare(zone){
    const weaponOptions = weaponEntries().map(([id,{name}])=>[id,name]);
    const pickups = sources().filter(object=>object.behavior==='collect' && !object.components?.pursue && !object.features?.pursue);
    const characters = sources().filter(isCharacter);
    const pursuers=sources().filter(object=>object.components?.pursue || object.behavior==='monster-spawn');
    const animatedModels = sources().filter(object=>modelClips(object).length);
    const propertyTargets = sources().filter(object=>object.behavior!=='player' && propertySource(object));
    const propertyOptions = object=>availableObjectProperties(propertySource(object),Boolean(object.vectorId));
    const propertyAction = (object,property,action)=>action?.action==='readProperty'?
      {action:'readProperty',target:object.id,property,name:action.name}:({
      action:'changeProperty',target:object.id,property,
      value:currentPropertyValue(propertySource(object),objectProperty(property))
    });
    const stages = objectives();
    const destinations=sceneTargets();
    const targetsByEffect={
      camera:sources().filter(o=>o.components?.camera),
      tween:sources().filter(o=>o.components?.tween||o.components?.tween2),
      light:sources().filter(hasObjectLight),
      particles:sources().filter(object=>object.components?.particles)
    };
    const availableActions = {
      collectObject: Boolean(pickups.length),
      readProperty: Boolean(propertyTargets.length),
      changeProperty: Boolean(propertyTargets.length),
      animateCharacter: Boolean(characters.length),
      alertPursuer:Boolean(pursuers.length),
      animateModel: Boolean(animatedModels.length),
      punchPlayer: Boolean(characters.length),
      startObjectives: Boolean(stages.length),
      completeObjective: Boolean(stages.length),
      completeMission: Boolean(stages.length),
      changeScene:Boolean(destinations.length)
    };
    for(const [key,{component}] of Object.entries(targetedEffects)){
      availableActions[key]=component==='flashlight' ? hasFlashlight() : Boolean(targetsByEffect[component].length);
    }
    function makeAction(value,current={},destinationsForRule=[]){
      if(value==='chainEvent'){
        if(!destinationsForRule.length){alert('Crie outro evento na cena para poder selecioná-lo.');return current}
        return {action:value,eventId:destinationsForRule[0][0],delay:0};
      }
      const effect=targetedEffects[value];
      if(effect){
        if(effect.component==='flashlight')return {action:value};
        const targets=targetsByEffect[effect.component];
        const target=targets.find(o=>o.id===zone?.id)??targets[0];
        return {action:value,target:target?.id??current.target,...(effect.component==='tween'&&!target?.components?.tween?{slot:'tween2'}:{})};
      }
      if(value==='callScript')return {action:value,target:zone?.id??'player',method:'ativar'};
      if (value==='changeProperty'||value==='readProperty') {
        const target = propertyTargets.includes(zone) ? zone : propertyTargets[0];
        return propertyAction(target,target.vectorId ? '2d.x' : 'x',{action:value});
      }
      if(value==='changeScene')return {action:value,scene:destinations[0].id,keepHealth:true,keepInventory:true,keepScore:true};
      if (value==='unlockAchievement') return {action:value,text:badgeCatalog?.[0]?.id??'First Win',amount:badgeCatalog?.[0]?.points??25};
      if (value==='consoleLog') return {action:value,text:'Evento executado'};
      if (value==='showMessage') return {action:value,text:'Mensagem do jogo'};
      if (value==='playSound') return {action:value,sound:'chime'};
      if (value==='healPlayer' || value==='damagePlayer') return {action:value,amount:25};
      if (value==='teleportPlayer') return {action:value,x:zone?.x ?? 0,y:zone?.y ?? 0,z:zone?.z ?? 0};
      if (value==='collectObject') return {action:value,target:pickups.includes(zone) ? zone.id : pickups[0].id};
      if (usesItem(value)) return {action:value,item:current.item ?? 'Chave',amount:current.amount ?? 1};
      if (value==='equipWeapon') return {action:value,weapon:weaponOptions[0][0]};
      if (['saveProgress','loadProgress','toggleSound','toggleFullscreen','quitGame'].includes(value) || value==='unequipWeapon' || value==='startObjectives' || value==='completeMission') return {action:value};
      if (value==='punchPlayer') return {action:value,target:characters.includes(zone) ? zone.id : characters[0]?.id ?? current.target,amount:24,range:1};
      if (value==='animateModel') {
        const object=animatedModels.includes(zone) ? zone : animatedModels[0];
        return {action:value,target:object.id,clip:modelClipKey(modelClips(object)[0])};
      }
      if(value==='alertPursuer')return {action:value,target:(pursuers.includes(zone) ? zone : pursuers[0])?.id ?? current.target};
      if (value==='animateCharacter') return {action:value,target:characters.includes(zone) ? zone.id : characters[0]?.id ?? current.target,animation:'punch'};
      if (value==='addScore') return {action:value,amount:1};
      if (value==='completeObjective') return {action:value,target:stages[0]?.id ?? current.target};
      if (usesDoor(value)) return {action:value};
      if(value==='createBoolean'||value==='setBoolean')return {action:value,name:current.name??'ativo',value:current.value===true};
      if (usesVariable(value)) return {action:value,name:current.name ?? 'contador',value:current.value ?? 1};
      return {action:value,channel:current.channel ?? 'principal',execution:current.execution ?? 'all'};
    }
    return {weaponOptions,pickups,characters,pursuers,animatedModels,propertyTargets,propertyOptions,propertyAction,stages,destinations,targetsByEffect,availableActions,makeAction};
  }
  let focusId;
  function render() {
    identifyEvents();
    const allRules=[undefined,...sources()].flatMap(owner=>rulesFor(owner).map(rule=>({rule,owner})));
    const zone=currentZone();
    empty.hidden=true;
    selector.disabled=false;
    const {weaponOptions,pickups,characters,pursuers,animatedModels,propertyTargets,propertyOptions,propertyAction,stages,destinations,targetsByEffect,availableActions,makeAction}=prepare(zone);
    const rules = rulesFor(zone);
    empty.hidden = rules.length>0;
    empty.textContent = zone ? 'Este objeto ainda não tem eventos.' : 'Nenhum evento para a cena inteira.';
    add.hidden=Boolean(focusId);
    add.disabled = rules.length>=24;
    list.replaceChildren();
    for (const [index,rule] of rules.entries()) {
      const card = document.createElement('section');
      card.className = 'event-card';
      card.hidden=Boolean(focusId && focusId!==rule.eventId);
      const heading = document.createElement('h3');
      heading.textContent = 'ID '+rule.eventId;
      const name=document.createElement('input');
      name.maxLength=60;
      name.setAttribute('aria-label','Nome do evento');
      name.value=eventName(rule);
      const validate=()=>{
        const duplicate=allRules.some(({rule:other})=>other.eventId!==rule.eventId&&nameKey(eventName(other))===nameKey(name.value));
        name.setCustomValidity(!name.value.trim()?'Informe um nome.':duplicate?'Já existe um evento com esse nome na cena.':'');
      };
      const warning=document.createElement('small');
      warning.setAttribute('role','alert');
      warning.hidden=true;
      name.oninput=()=>{
        validate();
        warning.textContent=name.validationMessage;
        warning.hidden=name.validity.valid;
      };
      name.onchange=()=>{
        validate();
        if(!name.validity.valid){
          warning.textContent=name.validationMessage+' O nome anterior foi mantido.';
          warning.hidden=false;
          name.value=eventName(rule);name.setCustomValidity('');return;
        }
        patchRule(index,current=>({...current,eventName:name.value.trim()}),true);
      };
      heading.append(name);
      const destinationsForRule=allRules.filter(entry=>entry.rule.eventId!==rule.eventId)
        .map(({rule:target,owner})=>[target.eventId,eventName(target)+' · ID '+target.eventId+' · '+(owner?sourceName(owner):'Cena inteira')]);
      const conditions = document.createElement('div');
      conditions.className = 'event-conditions';
      const targets=statusTargets(sources(),isCharacter,sourceName);
      const defaultStatus=()=>initialStatus(targets,zone);
      function statusFields(key){
        const ref=rule[key]??defaultStatus();
        const set=value=>patchRule(index,r=>({...r,[key]:value}),true);
        return [renderField('Personagem',ref.target,target=>set(switchTarget(ref,target)),targets),
          renderField('Estado',ref.status,status=>set({...ref,status}),statusChoices(ref.target))];
      }
      const groups = zone ? (zone.behavior==='player' ? playerTiming : zone.behavior==='trigger' ? timing : zone.interfaceLayer ? uiTiming : zone.vectorId ? vectorTiming : objectTiming) : sceneTiming;
      conditions.append(
        renderEventPicker('Quando','gatilho',rule.event,value=>{
          patchRule(index,current=>({...current,event:value,statusWatch:statusTriggers.includes(value)?current.statusWatch??defaultStatus():undefined,...(value==='keyPressed' ? {inputKey:current.inputKey ?? 'q'} : {}),
            ...(movementEvents.includes(value) && !movementEvents.includes(current.event) ? {interval:1} : {}),actions:['interact','keyPressed','manual'].includes(value) ? current.actions
            : current.actions.map(action=>usesDoor(action.action) ? {action:'enable',channel:'principal',execution:'all'} : action)}),true);
          list.children[index]?.querySelector('.event-timing summary')?.focus();
        },groups),
        renderField('Atraso inicial (s)',rule.startDelay??0,value=>patchRule(index,current=>({...current,startDelay:value})),{type:'number',min:0,step:'any'}),
        renderField('Chance (%)',rule.chance,value=>patchRule(index,current=>({...current,chance:value})),{type:'number',min:0,max:100})
      );
      if (zone) conditions.append(
        renderField('Vida até (%)',rule.maxHealth,value=>patchRule(index,current=>({...current,maxHealth:value})),
          {type:'number',min:0,max:100,optional:true,placeholder:'Qualquer vida'})
      );
      if(statusTriggers.includes(rule.event))conditions.append(...statusFields('statusWatch'));
      if(rule.event==='dialogueChoice'){
        const replies=zone?.dialogue?.lines.flatMap((line,i)=>line.replies.map(reply=>[reply.id,'Fala '+(i+1)+' · '+reply.text])) ?? [];
        if(rule.dialogueReply && !replies.some(([id])=>id===rule.dialogueReply))replies.unshift([rule.dialogueReply,'Resposta removida']);
        conditions.append(renderField('Resposta do diálogo',rule.dialogueReply ?? '',value=>patchRule(index,current=>({...current,dialogueReply:value || undefined})),
          [['','Qualquer resposta'],...replies]));
      }
      if (rule.event==='keyPressed') {
        conditions.append(renderField('Tecla',rule.inputKey ?? 'q',inputKey=>patchRule(index,current=>({...current,inputKey})),eventKeys));
      }
      if (rule.event.startsWith('inventory')) {
        conditions.append(renderField('Item da ação',rule.inventoryItem,value=>patchRule(index,current=>({...current,inventoryItem:value})),
          {...variableInput,optional:true,placeholder:'Qualquer item'}));
      }
      if (rule.event==='pathArrival') {
        conditions.append(renderField('Número do ponto',rule.pathPoint,value=>patchRule(index,current=>({...current,pathPoint:value})),
          {type:'number',min:1,max:16,optional:true,placeholder:'Qualquer ponto'}));
      }
      if(rule.event==='seePlayer'){
        conditions.append(
          renderField('Alcance da visão',rule.distance ?? defaultVision.range,distance=>patchRule(index,current=>({...current,distance})),
            {type:'number',step:'any',min:2,max:20}),
          renderField('Campo de visão (°)',rule.visionAngle ?? defaultVision.angle,visionAngle=>patchRule(index,current=>({...current,visionAngle})),
            {type:'number',min:20,max:360})
        );
      }
      if (rule.event==='near') {
        conditions.append(renderField('Distância do jogador',rule.distance ?? 1.4,value=>patchRule(index,current=>({...current,distance:value})),
          {type:'number',step:'any',min:.3,max:20}));
      }
      if(rule.event==='scriptSignal') conditions.append(renderField('Sinal',rule.signal??'ativar',signal=>patchRule(index,current=>({...current,signal})),{type:'text',maxLength:60}));
      if (rule.event==='while' || rule.event==='timer' || rule.event==='statusWhile' || rule.event==='near' || movementEvents.includes(rule.event)) {
        conditions.append(renderField('Intervalo (s)',rule.interval,value=>patchRule(index,current=>({...current,interval:value})),
          {type:'number',step:'any',min:.01,max:180}));
      }
      const variableCondition = document.createElement('div');
      variableCondition.className = 'event-action';
      if (rule.variableCondition) {
        const condition = rule.variableCondition;
        const set = (key,value)=>patchRule(index,current=>({
          ...current,variableCondition:{...current.variableCondition,[key]:value}
        }));
        variableCondition.append(
          renderField('Variável da condição',condition.name,value=>set('name',value),variableInput),
          renderField('Comparação',condition.comparison,value=>set('comparison',value),comparisons),
          renderField('Valor da condição',condition.value,value=>set('value',value),{...variableNumber,step:'any'}),
          button('Remover condição',()=>patchRule(index,current=>{
            const {variableCondition,...remaining} = current;
            return remaining;
          },true))
        );
      } else {
        variableCondition.append(button('Adicionar condição de variável',()=>patchRule(index,current=>({
          ...current,variableCondition:{name:'contador',comparison:'gte',value:1}
        }),true)));
      }
      const inventoryCondition = document.createElement('div');
      inventoryCondition.className = 'event-action';
      if (zone && rule.itemCondition) {
        const condition = rule.itemCondition;
        const set = (key,value)=>patchRule(index,current=>({...current,itemCondition:{...current.itemCondition,[key]:value}}));
        inventoryCondition.append(
          renderField('Item necessário',condition.item,value=>set('item',value),variableInput),
          renderField('Quantidade mínima',condition.amount,value=>set('amount',value),itemAmount),
          button('Remover condição de inventário',()=>patchRule(index,({itemCondition,...current})=>current,true))
        );
      } else if (zone) {
        inventoryCondition.append(button('Exigir item no inventário',()=>patchRule(index,current=>({...current,itemCondition:{item:'Chave',amount:1}}),true)));
      }
      const conditionSection = document.createElement('section');
      conditionSection.className = 'event-section';
      const conditionHeading = document.createElement('h4');
      conditionHeading.textContent = 'Gatilho e condições';
      const statusBox=document.createElement('div');
      statusBox.className='event-action';
      if(rule.statusCondition){
        statusBox.append(...statusFields('statusCondition'),renderField('Comparação',rule.statusCondition.not?'no':'yes',
          value=>patchRule(index,r=>({...r,statusCondition:{...r.statusCondition,not:value==='no'}})),[['yes','Está'],['no','Não está']]),
          button('Remover condição de estado',()=>patchRule(index,({statusCondition,...rest})=>rest,true)));
      }else statusBox.append(button('Adicionar condição de estado',()=>patchRule(index,r=>({...r,statusCondition:defaultStatus()}),true)));
      conditionSection.append(conditionHeading,conditions,statusBox,variableCondition);
      if (zone) conditionSection.append(inventoryCondition);
      const rows = document.createElement('section');
      rows.className = 'event-section event-actions';
      const actionsHeading = document.createElement('h4');
      actionsHeading.textContent = 'Ações';
      rows.append(actionsHeading);
      for (const [actionIndex,action] of rule.actions.entries()) {
        const row = document.createElement('div');
        row.className = 'event-action';
        const remove = button('Remover ação',()=>patchRule(index,current=>({
          ...current,actions:current.actions.filter((_,i)=>i!==actionIndex),
          ...(current.graph?.inputs?{graph:{...current.graph,inputs:Object.fromEntries(Object.entries(current.graph.inputs).flatMap(([key,id])=>{
            const [index,field]=key.split('.');
            if(!field||Number(index)<actionIndex)return [[key,id]];
            return Number(index)===actionIndex?[]:[[(Number(index)-1)+'.'+field,id]];
          }))}}:{})
        }),true));
        remove.disabled = rule.actions.length===1;
        const canUseDoor = zone?.behavior==='door' && ['interact','keyPressed','manual'].includes(rule.event);
        const groups = actionGroups.map(([category,options])=>[category,options.filter(([key])=>
          usesDoor(key) ? canUseDoor : availableActions[key]!==false || key===action.action
        )]);
        row.append(renderEventPicker('Ação','ação',action.action,value=>{
          patchAction(index,actionIndex,current=>makeAction(value,current,destinationsForRule),true);
          list.children[index]?.querySelectorAll('.event-actions .event-timing summary')[actionIndex]?.focus();
        },groups));
        const effect=targetedEffects[action.action];
        if(effect){
          const objects=targetsByEffect[effect.component];
          if(objects&&effect.component==='tween'){
            const choices=objects.flatMap(o=>['tween','tween2'].flatMap((slot,i)=>o.components[slot]?[[o.id+':'+slot,sourceName(o)+' · Tween '+(i+1)]]:[]));
            const selected=action.target+':'+(action.slot??'tween');
            if(!choices.some(([id])=>id===selected))choices.unshift([selected,'Objeto indisponível']);
            row.append(renderField('Objeto alvo',selected,value=>{
              const [target,slot]=value.split(':');
              patchAction(index,actionIndex,current=>({...current,target,slot}));
            },choices));
          }else if(objects){
            const targets=objects.map((object,i)=>[object.id,sourceName(object)+' · X '+object.x+' / Z '+object.z+' · '+(i+1)]);
            if(!objects.some(object=>object.id===action.target))targets.unshift([action.target,'Objeto indisponível']);
            row.append(renderField('Objeto alvo',action.target,target=>patchAction(index,actionIndex,current=>({...current,target})),targets));
          }
        } else if(action.action==='chainEvent'){
          const choices=destinationsForRule.filter(([id])=>!action.customOnly||allRules.some(({rule})=>rule.eventId===id&&rule.graph?.custom));
          if(!choices.some(([id])=>id===action.eventId))choices.unshift([action.eventId,'Evento indisponível · ID '+action.eventId]);
          row.append(
            renderField('Evento de destino',action.eventId,id=>patchAction(index,actionIndex,current=>({...current,eventId:Number(id)})),choices),
            renderField('Atraso (s)',action.delay,delay=>patchAction(index,actionIndex,current=>({...current,delay})),{type:'number',min:0,max:Number.MAX_SAFE_INTEGER,step:'any'})
          );
        } else if(action.action==='changeScene'){
          const destination=destinations.find(scene=>scene.id===action.scene);
          const choices=destinations.map(({id,name})=>[id,name]);
          if(!destination)choices.unshift([action.scene,'Cena indisponível']);
          const arrivals=[['','Primeiro ponto inicial'],...(destination?.arrivals ?? [])];
          if(action.arrival && !arrivals.some(([id])=>id===action.arrival))arrivals.push([action.arrival,'Ponto removido']);
          row.append(
            renderField('Cena de destino',action.scene,scene=>patchAction(index,actionIndex,current=>({...current,scene,arrival:undefined}),true),choices),
            renderField('Ponto de chegada',action.arrival ?? '',arrival=>patchAction(index,actionIndex,current=>({...current,arrival:arrival || undefined})),arrivals)
          );
          for(const [key,label] of [['keepHealth','Manter vida'],['keepInventory','Manter inventário'],['keepScore','Manter pontuação']]){
            const wrapper=document.createElement('label');
            wrapper.className='feature-check';
            const input=document.createElement('input');
            input.type='checkbox';
            input.checked=Boolean(action[key]);
            input.onchange=()=>patchAction(index,actionIndex,current=>({...current,[key]:input.checked}));
            wrapper.append(input,label);
            row.append(wrapper);
          }
        } else if(action.action==='createBoolean'||action.action==='setBoolean'){
          row.append(
            renderField('Variável',action.name,name=>patchAction(index,actionIndex,current=>({...current,name})),variableInput),
            renderField('Valor',String(action.value),value=>patchAction(index,actionIndex,current=>({...current,value:value==='true'})),[['false','Falso'],['true','Verdadeiro']])
          );
        } else if (usesVariable(action.action)) {
          row.append(
            renderField('Variável',action.name,value=>patchAction(index,actionIndex,current=>({...current,name:value})),variableInput),
            renderField('Valor da ação',action.value,value=>patchAction(index,actionIndex,current=>({...current,value})),{...variableNumber,step:'any'})
          );
        } else if (action.action==='unlockAchievement') {
          if(badgeCatalog?.length)row.append(renderField('Conquista',action.text,text=>patchAction(index,actionIndex,c=>({...c,text,amount:badgeCatalog.find(a=>a.id===text)?.points??25})),badgeOptions(action)));
          else row.append(renderField('Conquista',action.text,text=>patchAction(index,actionIndex,c=>({...c,text})),{type:'text',maxLength:60}),
            renderField('Pontos (G)',action.amount,amount=>patchAction(index,actionIndex,c=>({...c,amount})),{type:'number',min:1,max:100}));
        } else if (action.action==='showMessage'||action.action==='consoleLog') {
          row.append(renderField('Mensagem',action.text,text=>patchAction(index,actionIndex,current=>({...current,text})),{type:'text',maxLength:160}));
        } else if (action.action==='playSound') {
          const options = [...presetSounds,...uploadedSounds().map(({id,name})=>[id,name])];
          if (!options.some(([id])=>id===action.sound)) options.push([action.sound,'Som indisponível']);
          row.append(renderField('Som',action.sound,sound=>patchAction(index,actionIndex,current=>({...current,sound})),options));
        } else if (usesItem(action.action)) {
          row.append(renderField('Nome do item',action.item,item=>patchAction(index,actionIndex,current=>({...current,item})),variableInput),
            renderField('Quantidade',action.amount,amount=>patchAction(index,actionIndex,current=>({...current,amount})),itemAmount));
        } else if (action.action==='equipWeapon') {
          row.append(renderField('Arma da biblioteca',action.weapon,weapon=>patchAction(index,actionIndex,current=>({...current,weapon})),weaponEntries(action.weapon).map(([id,{name}])=>[id,name])));
        } else if(action.action==='alertPursuer'){
          const targets=pursuers.map((object,i)=>[object.id,sourceName(object)+' · X '+object.x+' / Z '+object.z+' · '+(i+1)]);
          if(!pursuers.some(object=>object.id===action.target))targets.unshift([action.target,'Objeto indisponível']);
          row.append(renderField('Perseguidor',action.target,target=>patchAction(index,actionIndex,current=>({...current,target})),targets));
        } else if (action.action==='animateModel') {
          const targets=animatedModels.map((object,index)=>[object.id,sourceName(object)+' · '+(index+1)]);
          if (!targets.some(([id])=>id===action.target)) targets.unshift([action.target,'Objeto indisponível']);
          const target=animatedModels.find(object=>object.id===action.target);
          const clips=(target ? modelClips(target) : []).map(clip=>[modelClipKey(clip),clip.name]);
          if (!clips.some(([key])=>key===action.clip)) clips.unshift([action.clip,'Animação indisponível']);
          row.append(
            renderField('Objeto animado',action.target,id=>patchAction(index,actionIndex,current=>({
              ...current,target:id,clip:modelClipKey(modelClips(animatedModels.find(object=>object.id===id))[0])
            }),true),targets),
            renderField('Animação do objeto',action.clip,clip=>patchAction(index,actionIndex,current=>({...current,clip})),clips)
          );
        } else if (action.action==='animateCharacter' || action.action==='punchPlayer') {
          const targets = characters.map((item,i)=>[item.id,sourceName(item)+' · X '+item.x+' / Z '+item.z+' · '+(i+1)]);
          if (!characters.some(item=>item.id===action.target)) targets.unshift([action.target,'Personagem indisponível']);
          row.append(renderField('Personagem da cena',action.target,target=>patchAction(index,actionIndex,current=>({...current,target})),targets));
          if (action.action==='punchPlayer') {
            row.append(renderField('Dano do soco',action.amount,amount=>patchAction(index,actionIndex,current=>({...current,amount})),{type:'number',min:1,max:1000}),
              renderField('Alcance do soco',action.range,range=>patchAction(index,actionIndex,current=>({...current,range})),{type:'number',step:'any',min:.1,max:10}));
          } else row.append(renderField('Animação',action.animation,animation=>patchAction(index,actionIndex,current=>({...current,animation})),Object.entries(characterAnimations)));
        } else if (action.action==='addScore') {
          row.append(renderField('Pontos',action.amount,amount=>patchAction(index,actionIndex,current=>({...current,amount})),variableNumber));
        } else if (action.action==='completeObjective') {
          const targets = stages.map(({id,title},i)=>[id,(i+1)+'. '+title]);
          if (!stages.some(stage=>stage.id===action.target)) targets.unshift([action.target,'Etapa removida']);
          row.append(renderField('Etapa do objetivo',action.target,target=>patchAction(index,actionIndex,current=>({...current,target})),targets));
        } else if (action.action==='collectObject') {
          const items = pickups.map((item,i)=>[item.id,sourceName(item)+' · X '+item.x+' / Z '+item.z+' · '+(i+1)]);
          if (!pickups.some(item=>item.id===action.target)) items.unshift([action.target,'Item indisponível']);
          row.append(renderField('Item coletável',action.target,target=>patchAction(index,actionIndex,current=>({...current,target})),items));
        } else if (action.action==='healPlayer' || action.action==='damagePlayer') {
          row.append(renderField('Quantidade de vida',action.amount,amount=>patchAction(index,actionIndex,current=>({...current,amount})),{type:'number',min:1,max:100}));
        } else if(action.action==='callScript'){
          row.append(renderField('Objeto',action.target,target=>patchAction(index,actionIndex,current=>({...current,target})),sources().map(o=>[o.id,sourceName(o)])),
            renderField('Função',action.method,method=>patchAction(index,actionIndex,current=>({...current,method})),{type:'text',maxLength:40}));
        } else if (action.action==='changeProperty'||action.action==='readProperty') {
          const reading=action.action==='readProperty';
          const object = propertyTargets.find(entry=>entry.id===action.target);
          const cameraLabel=translate('Câmera');
          const hasCamera=entry=>Boolean(propertySource(entry)?.components?.camera);
          const targets = propertyTargets.map(entry=>[entry.id,(hasCamera(entry)?'📷 '+cameraLabel+' · ':'')+sourceName(entry)+' · X '+entry.x+' / Z '+entry.z]);
          if (!object) targets.unshift([action.target,'Objeto indisponível']);
          row.append(renderField('Objeto',action.target,target=>patchAction(index,actionIndex,()=>{
            const entry=propertyTargets.find(item=>item.id===target);
            return propertyAction(entry,entry.vectorId ? '2d.x' : 'x',action);
          },true),targets));
          const field = objectProperty(action.property);
          if (object && field) {
            const groups=new Map();
            for(const [key,entry] of propertyOptions(object)){
              if(reading&&!readableProperty(entry))continue;
              if(!groups.has(entry.group))groups.set(entry.group,[]);
              groups.get(entry.group).push([key,entry.label]);
            }
            const sections=[...groups];
            const cameraIndex=sections.findIndex(([group])=>group==='Câmera');
            const shortcuts=new Map();
            if(cameraIndex>=0){
              sections.unshift(...sections.splice(cameraIndex,1));
            }else{
              // Show an explicit target for each camera when another object is selected.
              for(const mount of propertyTargets.filter(hasCamera)){
                const options=[];
                for(const [key,entry] of propertyOptions(mount)){
                  if(entry.group!=='Câmera'||(reading&&!readableProperty(entry)))continue;
                  const id=mount.id+':'+key;
                  shortcuts.set(id,{mount,key});
                  options.push([id,translate(entry.label)+' → '+sourceName(mount)]);
                }
                sections.push(['📷 '+cameraLabel+' · '+sourceName(mount)+' · X '+mount.x+' / Z '+mount.z,options]);
              }
            }
            const picker=renderEventPicker('Propriedade','propriedade',action.property,property=>{
              const shortcut=shortcuts.get(property);
              patchAction(index,actionIndex,()=>propertyAction(shortcut?.mount??object,shortcut?.key??property,action),true);
            },sections);
            picker.querySelector('.event-timing-selection').textContent=translate(field.group)+' · '+translate(field.label);
            row.append(picker);
            if(reading){
              row.append(renderField('Variável',action.name,name=>patchAction(index,actionIndex,current=>({...current,name})),{...variableInput,optional:true,placeholder:'Opcional'}));
            }else{
              const input = field.options ? Object.entries(field.options) : field.type==='boolean' ? [['true','Sim'],['false','Não']]
                : field.type==='number' ? {type:'number',min:Number.isFinite(field.min)?field.min:'',max:Number.isFinite(field.max)?field.max:'',step:field.integer ? '1' : 'any'}
                : {type:field.type,maxLength:field.max ?? 7,optional:field.value===''};
              row.append(renderField('Novo valor',action.value,value=>patchAction(index,actionIndex,current=>({...current,
                value:field.type==='boolean' ? value==='true' : value ?? ''
              })),input));
            }
          }
        } else if (action.action==='teleportPlayer') {
          for (const axis of ['x','y','z']) {
            row.append(renderField('Destino '+axis.toUpperCase(),action[axis],value=>patchAction(index,actionIndex,current=>({...current,[axis]:value})),
              {type:'number',step:'any',min:axis==='y'?0:-80,max:axis==='y'?40:80}));
          }
        } else if (!['saveProgress','loadProgress','toggleSound','toggleFullscreen','quitGame','unequipWeapon','startObjectives','completeMission'].includes(action.action) && !usesDoor(action.action)) {
          row.append(
            renderField('Canal',action.channel,value=>patchAction(index,actionIndex,current=>({...current,channel:value})),{type:'text',maxLength:40}),
            renderField('Alvos',action.execution,value=>patchAction(index,actionIndex,current=>({...current,execution:value})),targeting)
          );
        }
        row.append(remove);
        rows.append(row);
      }
      const footer = document.createElement('div');
      footer.className = 'event-footer';
      const addAction = button('Adicionar ação',()=>patchRule(index,current=>({
        ...current,actions:[...current.actions,{action:'enable',channel:current.actions.find(action=>action.channel)?.channel ?? 'principal',execution:'all'}]
      }),true));
      addAction.disabled = rule.actions.length>=12;
      footer.append(addAction,button('Remover evento',()=>{
        const ref=[undefined,...sources()].flatMap(owner=>rulesFor(owner)).find(r=>[r.graph?.next,r.graph?.no,r.graph?.input,...Object.values(r.graph?.inputs??{})].includes(rule.eventId)||r.actions.some(a=>a.action==='chainEvent'&&a.eventId===rule.eventId));
        if(ref){alert('Remova primeiro a ligação em '+eventName(ref)+'.');return}
        const current = currentZone();
        if(focusId)dialog.close();
        saveRules(current,rulesFor(current).filter((_,i)=>i!==index));
        render();
      }));
      footer.lastElementChild.classList.add('danger');
      card.append(heading,warning,conditionSection,rows,footer);
      list.append(card);
    }
  }

  add.onclick = ()=>{
    const zone = currentZone();
    const rules = rulesFor(zone);
    if (rules.length>=24) return;
    saveRules(zone,[...rules,{event:zone?.behavior==='player' ? 'jump' : zone?.interfaceLayer ? 'uiStart' : zone ? 'enter' : 'start',chance:100,interval:12,
      actions:zone?.components?.tween||zone?.components?.tween2?[{action:'playTween',target:zone.id,slot:zone.components.tween?'tween':'tween2'}]:[{action:'enable',channel:rules[0]?.actions.find(action=>action.channel)?.channel ?? 'principal',execution:'all'}]}]);
    render();
  };
  selector.onchange = render;
  document.getElementById('close-events').onclick = ()=>dialog.close();
  function open(selectedId,objectOnly=false,focus){
    focusId=focus;
    const options = sources();
    selector.replaceChildren(new Option('Cena inteira','scene'),...options.map((zone,index)=>
      new Option(zone.behavior==='player' ? 'Jogador' : sourceName(zone)+' · '+(index+1)+' · X '+zone.x+' / Z '+zone.z,zone.id)
    ));
    selector.value = options.some(zone=>zone.id===selectedId) ? selectedId : 'scene';
    const source = currentZone();
    const locked = Boolean(objectOnly && source);
    selector.parentElement.hidden = locked||Boolean(focus);
    document.getElementById('events-heading').textContent = focus ? 'Graph · '+(source?sourceName(source):'Cena inteira') : locked
      ? 'Eventos · '+sourceName(source) : 'Eventos da cena';
    render();
    dialog.showModal();
  }
  return Object.assign(open,{prepare});
}
export {uiTiming,eventKeys,playerTiming,sceneTiming,objectTiming,vectorTiming,timing,actionGroups};
