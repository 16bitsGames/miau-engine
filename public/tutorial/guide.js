import {initLanguages,t} from '../i18n.js';
import {lessons} from './lumina.js';

const shots=['level0','scenes','terrain','player','light','lua','item','mill','goals','collect','altar','hud','portal','combat',
  ...Array.from({length:14},(_,i)=>'level'+(i+1)),'menu'];
const eventParts={7:'lever',9:'player',10:'altar',12:'portal',14:'ooze',15:'glyph2',16:'hydra',17:'spark',
  18:'sigil-moon',19:'lens-aqua',20:'portal',21:'polaris',22:'glyph2',23:'lever',24:'veil',25:'hot',26:'clock6',27:'umbriel1'};
const notes={
  1:'Vila do Amanhecer → Floresta dos Sussurros',
  2:'X / Z   •   Pousada das rosas (−7, 3)   •   Ateliê das marés (7, 3)\n#73b855   •   #e7a966   •   #1bc3c7',
  3:'Chegada à praça   X 0   Y 0   Z 10',
  4:'☀ #ffe0bd   •   ☁ #ffdfc3',
  5:'Lua   X −1.42   Z 9.35   Y↻ 55°',
  6:'Sol de âmbar   Y 1   × 0.75\nX / Z   (−12, 9)   (12, 9)   (−5, −12.4)',
  7:'Moinho do nascente   (−6, 0, −16)\nVelas do moinho   (−6, 4.58, −13.63)   Z↻ 24°\nManivela do moinho   (−3.2, 0, −12.3)',
  9:'Sol de âmbar → sois + 1\nUpdate   •   sois = 3 → ✓ 1 → sois = 4',
  10:'Altar da alvorada   X 0   Z 2\nSol de âmbar × 3   →   + aurora   − cipós',
  11:'LUMINA   ·   {{coletados}} / 3\n{{objetivo}}',
  12:'Floresta dos Sussurros   X 0   Z −15.55',
  14:'sombras = 4 → sentinela → cristal → ruinas',
  27:'forma1 → lua → forma2 → sol → forma3 → liberto',
  28:'Abertura → Menu principal → Prólogo · A longa noite → Vila do Amanhecer\nCréditos → Menu principal'
};
const $=s=>document.querySelector(s);
function render(){
  const lang=document.documentElement.lang;
  const [labels,...steps]=lessons[lang];
  const [back,title,edit,prev,next,play,zoom]=labels;
  const n=Math.max(0,Math.min(steps.length-1,(Number(location.hash.slice(1))||1)-1)|0);
  const [heading,...items]=steps[n];
  const shot=shots[n],chapter=n===28?16:Math.max(0,n-13);
  document.title=heading+' · Lumina';
  $('#back').textContent='← '+back;
  $('h1').textContent=title;
  $('progress').value=n+1;
  $('progress').ariaLabel=title;
  $('nav').replaceChildren();
  $('#jump').replaceChildren();
  $('#jump').ariaLabel=title;
  steps.forEach(([name],i)=>{
    const a=document.createElement('a'),num=document.createElement('span');
    num.textContent=String(i+1).padStart(2,'0');
    a.append(num,name);
    a.href='#'+(i+1);
    if(n===i)a.setAttribute('aria-current','step');
    $('nav').append(a);
    $('#jump').add(new Option((i+1)+' · '+name,i+1,false,n===i));
  });
  $('#count').textContent=(n+1)+' / '+steps.length;
  $('#editor').href='/?exemplo=lumina&capitulo='+chapter;
  $('#editor').textContent=edit+' ↗';
  $('#events').hidden=!eventParts[n];
  if(eventParts[n]){
    $('#events').textContent='⚡ '+t('Eventos')+' ↗';
    $('#events').href=$('#editor').href+'&evento='+eventParts[n];
  }
  $('h2').textContent=heading;
  $('ol').replaceChildren(...items.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
  $('pre').hidden=!notes[n];
  $('pre').textContent=notes[n]||'';
  $('#shot').src='/tutorial/lumina/'+(shot.startsWith('level')?'':lang+'/')+shot+'.jpg';
  $('#shot').alt=heading;
  $('#zoom').ariaLabel=zoom+' · '+heading;
  $('#prev').hidden=n===0;
  $('#prev').href='#'+n;
  $('#prev').textContent='← '+prev;
  $('#next').href=n===steps.length-1?'/?exemplo=lumina&jogar=1':'#'+(n+2);
  $('#next').textContent=(n===steps.length-1?play:next)+' →';
  $('nav [aria-current]').scrollIntoView({block:'nearest'});
  window.scrollTo(0,0);
}
$('#jump').onchange=e=>location.hash=e.target.value;
$('#zoom').onclick=()=>{
  const img=$('dialog img');
  img.src=$('#shot').src;
  img.alt=$('#shot').alt;
  $('dialog').showModal();
  $('dialog').scrollTo(0,0);
};
$('dialog').onclick=()=>$('dialog').close();
window.addEventListener('hashchange',render);
window.addEventListener('miau-language',render);
await initLanguages();
