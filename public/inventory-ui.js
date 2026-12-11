import {inventoryActions} from './inventory-interactions.js';

const $=id=>document.getElementById(id);
export function setupInventoryUI({read,recipientFor,onAction,beforeOpen}){
  const dialog=$('inventory-dialog'), list=$('inventory-items');
  let signature, selected;
  function render(){
    if(!dialog.open)return;
    const {progress,canAct}=read();
    const items=[...progress.items];
    if(!progress.items.has(selected))selected=items[0]?.[0];
    const recipient=recipientFor(selected);
    const next=JSON.stringify([items,selected,progress.equippedItem,recipient?.id,canAct]);
    if(next===signature)return;
    signature=next;
    list.replaceChildren(...items.map(([name,count])=>new Option(
      name+' ×'+count+(name===progress.equippedItem?' · equipado':''),name
    )));
    if(selected)list.value=selected;
    list.disabled=!items.length;
    $('inventory-empty').hidden=Boolean(items.length);
    $('inventory-recipient').textContent=recipient ? 'Entrega disponível para '+recipient.name : '';
    for(const operation of inventoryActions){
      const button=$('inventory-'+operation);
      button.disabled=!selected || !canAct ||
        (operation==='equip' && progress.equippedItem===selected) ||
        (operation==='unequip' && progress.equippedItem!==selected) ||
        (operation==='deliver' && !recipient);
    }
  }
  function open(){
    if(dialog.open)return;
    beforeOpen();
    signature=undefined;
    $('inventory-action-status').textContent='';
    dialog.showModal();
    render();
  }
  $('open-inventory').onclick=open;
  $('close-inventory').onclick=()=>dialog.close();
  list.onchange=()=>{selected=list.value;render();};
  for(const operation of inventoryActions){
    $('inventory-'+operation).onclick=()=>{
      const ok=onAction(operation,selected);
      $('inventory-action-status').textContent=ok?'':'Ação indisponível neste momento.';
      render();
      if(ok && operation==='deliver')dialog.close();
    };
  }
  return {open,render,close:()=>dialog.close()};
}
