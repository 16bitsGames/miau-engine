import {defaultSeats,maxSeats} from './seats.js';

export function createSeatEditor(change){
  const $=id=>document.getElementById(id);
  let selected,previousLength=-1;
  function save(index,field,value){
    const seats=selected.components.seats.map((seat,i)=>i===index?{...seat,[field]:value}:
      field==='role' && value==='driver' && seat.role==='driver'?{...seat,role:'passenger'}:seat);
    change(seats);
  }
  function show(object){
    const previous=selected;
    selected=object;
    const seats=object?.components?.seats;
    $('seats-enabled').checked=Boolean(seats);
    $('seats-settings').hidden=!seats;
    if(!seats){previousLength=-1;return;}
    $('seat-add').disabled=seats.length>=maxSeats;
    const rows=$('seat-rows');
    if(previous?.id!==object.id || previousLength!==seats.length){
      rows.replaceChildren();
      for(const [i] of seats.entries()){
        const row=document.createElement('fieldset');
        const title=document.createElement('legend');
        title.textContent='Assento '+(i+1);
        const label=document.createElement('label');
        label.textContent='Função';
        const select=document.createElement('select');
        select.add(new Option('Motorista','driver'));
        select.add(new Option('Passageiro','passenger'));
        select.onchange=()=>save(i,'role',select.value);
        label.append(select);
        const fields=document.createElement('div');
        fields.className='fields';
        for(const [key,min,max] of [['x',-8,8],['y',.3,8],['z',-8,8]]){
          const label=document.createElement('label'),input=document.createElement('input');
          label.textContent=key.toUpperCase();
          Object.assign(input,{type:'number',min,max,step:.05});
          input.onchange=()=>{
            const value=Number.isFinite(input.valueAsNumber)?input.valueAsNumber:selected.components.seats[i][key];
            save(i,key,Math.max(min,Math.min(max,value)));
          };
          label.append(input);
          fields.append(label);
        }
        const remove=document.createElement('button');
        remove.type='button';
        remove.textContent='Remover assento';
        remove.disabled=seats.length===1;
        remove.onclick=()=>change(selected.components.seats.filter((_,j)=>i!==j));
        row.append(title,label,fields,remove);
        rows.append(row);
      }
    }
    previousLength=seats.length;
    for(const [i,row] of [...rows.children].entries()){
      const {role,x,y,z}=seats[i];
      row.querySelector('select').value=role;
      for(const [j,input] of [...row.querySelectorAll('input')].entries())input.value=[x,y,z][j];
    }
  }
  $('seats-enabled').onchange=event=>{
    const y=selected?.components?.vehicle?.seatHeight ?? defaultSeats[0].y;
    change(event.target.checked?defaultSeats.map(seat=>({...seat,y})):null);
  };
  $('seat-add').onclick=()=>{
    const current=selected?.components?.seats;
    if(!current || current.length>=maxSeats)return;
    change([...current,{role:'passenger',x:(current.length%2?1:-1)*.65,y:current[0].y,z:-Math.floor(current.length/2)*.65}]);
  };
  return {show};
}
