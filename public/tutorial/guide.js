import {initLanguages,t} from '../i18n.js';
const game=document.body.dataset.guide||'lumina';
const {lessons,shots,notes,eventParts,chapters,scripts}=await import(`./${game}.js`);
const gameTitle=document.querySelector('header strong').textContent;

const $=s=>document.querySelector(s);
function render(){
  const lang=document.documentElement.lang;
  const [labels,...steps]=lessons[lang];
  const [back,title,edit,prev,next,play,zoom]=labels;
  const n=Math.max(0,Math.min(steps.length-1,(Number(location.hash.slice(1))||1)-1)|0);
  const [heading,...items]=steps[n];
  const shot=shots[n],chapter=chapters?.[n];
  document.title=heading+' · '+gameTitle;
  $('#back').textContent='← '+back;
  $('h1').textContent=title;
  $('progress').max=steps.length;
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
  $('#editor').href='/?exemplo='+game+(chapter==null?'':'&capitulo='+chapter);
  $('#editor').textContent=edit+' ↗';
  const script=scripts?.[n];
  const source=$('#source');
  if(source){
    source.hidden=!script;
    source.open=false;
    source.querySelector('summary').textContent=script?.name||'';
    source.querySelector('pre').textContent=script?.code||'';
  }
  $('#events').hidden=!eventParts[n]&&!script;
  if(script){
    $('#events').textContent='</> '+script.name+' ↗';
    $('#events').href=$('#editor').href+'&script='+encodeURIComponent(script.name);
  }
  if(eventParts[n]){
    $('#events').textContent='⚡ '+t('Eventos')+' ↗';
    $('#events').href=$('#editor').href+'&evento='+encodeURIComponent(eventParts[n]);
  }
  $('h2').textContent=heading;
  $('ol').replaceChildren(...items.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
  $('pre').hidden=!notes[n];
  $('pre').textContent=notes[n]||'';
  $('#shot').src='/tutorial/'+game+'/'+(shot.startsWith('level')?'':lang+'/')+shot+'.jpg';
  $('#shot').alt=heading;
  $('#zoom').ariaLabel=zoom+' · '+heading;
  $('#prev').hidden=n===0;
  $('#prev').href='#'+n;
  $('#prev').textContent='← '+prev;
  $('#next').href=n===steps.length-1?'/?exemplo='+game+'&jogar=1':'#'+(n+2);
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
