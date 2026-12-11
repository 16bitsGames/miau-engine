import {maxDialogueLines,maxDialogueReplies} from './dialogue.js';

const $=id=>document.getElementById(id);
const id=()=>crypto.randomUUID();
const newLine=()=>({id:id(),text:'Olá! Como posso ajudar?',replies:[]});

function field(label,control){
  const wrapper=document.createElement('label');
  control.setAttribute('aria-label',label);
  wrapper.append(label,control);
  return wrapper;
}
function button(label,onclick){
  const result=document.createElement('button');
  result.type='button';result.textContent=label;result.onclick=onclick;
  return result;
}
function textInput(value,max,change,multiline=false){
  const element=document.createElement(multiline?'textarea':'input');
  element.maxLength=max;element.value=value;
  element.oninput=()=>change(element.value);
  return element;
}

export function setupDialogueEditor(save) {
  const dialog=$('dialogue-editor'),list=$('dialogue-lines'),body=$('dialogue-editor-body');
  let object,draft,selected;
  function render(){
    list.replaceChildren(...draft.lines.map((line,i)=>new Option('Fala '+(i+1),line.id)));
    list.value=selected;
    $('dialogue-first').checked=draft.start===selected;
    $('dialogue-add-line').disabled=draft.lines.length>=maxDialogueLines;
    $('dialogue-delete-line').disabled=draft.lines.length<2;
    const node=draft.lines.find(line=>line.id===selected);
    body.replaceChildren(field('Texto da fala',textInput(node.text,500,value=>{node.text=value;},true)));
    for(const [index,reply] of node.replies.entries()){
      const row=document.createElement('fieldset'),legend=document.createElement('legend');
      legend.textContent='Resposta '+(index+1);
      const target=document.createElement('select');
      target.add(new Option('Encerrar conversa',''));
      for(const [i,line] of draft.lines.entries())target.add(new Option('Ir para fala '+(i+1),line.id));
      target.value=reply.next ?? '';
      target.onchange=()=>{reply.next=target.value || null;};
      const item=textInput(reply.requires?.item ?? '',40,value=>{
        reply.requires=value.trim()?{item:value,amount:reply.requires?.amount ?? 1}:undefined;
      });
      item.placeholder='Sem requisito';
      const amount=document.createElement('input');
      Object.assign(amount,{type:'number',min:1,max:999,value:reply.requires?.amount ?? 1});
      amount.onchange=()=>{if(reply.requires)reply.requires.amount=Math.min(999,Math.max(1,Math.round(amount.valueAsNumber||1)));};
      row.append(legend,field('Texto da resposta '+(index+1),textInput(reply.text,100,value=>{reply.text=value;})),
        field('Destino da resposta '+(index+1),target),field('Item exigido na resposta '+(index+1),item),
        field('Quantidade exigida na resposta '+(index+1),amount),
        button('Remover resposta '+(index+1),()=>{node.replies.splice(index,1);render();}));
      body.append(row);
    }
    const add=button('Adicionar resposta',()=>{node.replies.push({id:id(),text:'Continuar',next:null});render();});
    add.disabled=node.replies.length>=maxDialogueReplies;
    body.append(add);
  }
  list.onchange=()=>{selected=list.value;render();};
  $('dialogue-first').onchange=()=>{draft.start=selected;render();};
  $('dialogue-add-line').onclick=()=>{
    const line=newLine();draft.lines.push(line);selected=line.id;render();
  };
  $('dialogue-delete-line').onclick=()=>{
    draft.lines=draft.lines.filter(line=>line.id!==selected);
    for(const line of draft.lines)for(const reply of line.replies)if(reply.next===selected)reply.next=null;
    if(draft.start===selected)draft.start=draft.lines[0].id;
    selected=draft.start;render();
  };
  $('dialogue-editor-close').onclick=()=>dialog.close();
  $('dialogue-editor-remove').onclick=()=>{save(object,null);dialog.close();};
  $('dialogue-editor-save').onclick=()=>{
    const name=$('dialogue-name').value.trim();
    if(!name || draft.lines.some(line=>!line.text.trim() || line.replies.some(reply=>!reply.text.trim()))){
      $('dialogue-editor-status').textContent='Preencha o nome, o texto de todas as falas e as respostas.';
      return;
    }
    draft.name=name;
    for(const line of draft.lines){
      line.text=line.text.trim();
      for(const reply of line.replies){
        reply.text=reply.text.trim();
        if(reply.requires)reply.requires.item=reply.requires.item.trim();
      }
    }
    save(object,draft);
    dialog.close();
  };
  return target=>{
    object=target;
    const initial=newLine();
    draft=target.dialogue?structuredClone(target.dialogue):{name:'NPC',start:initial.id,lines:[initial]};
    selected=draft.start;
    $('dialogue-name').value=draft.name;
    $('dialogue-editor-status').textContent='';
    $('dialogue-editor-remove').hidden=!target.dialogue;
    render();
    dialog.showModal();
  };
}

export function setupDialoguePlayer({choose,end,beforeOpen}){
  const dialog=$('dialogue-player'),options=$('dialogue-replies');
  let current;
  $('dialogue-player-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(current)end(current);current=null;});
  return {
    show(presentation){
      if(!presentation){
        current=null;
        dialog.close();
        return;
      }
      current=presentation;
      $('dialogue-player-title').textContent=presentation.title;
      $('dialogue-player-text').textContent=presentation.text;
      options.replaceChildren();
      for(const reply of presentation.replies){
        const option=button(reply.text,()=>choose(current,reply.id));
        option.disabled=Boolean(reply.locked);
        options.append(option);
        if(reply.locked){
          const note=document.createElement('small');note.textContent=reply.locked;options.append(note);
        }
      }
      if(!dialog.open){beforeOpen();dialog.showModal();}
    },
    close(){this.show(null);}
  };
}
