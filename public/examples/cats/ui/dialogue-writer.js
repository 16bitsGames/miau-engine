// One pending timer, grapheme-safe reveal, and a stable full-sentence layout.
export function createDialogueWriter({element,onStateChange=()=>{},reducedMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,clock=globalThis}){
 let timer=null,generation=0,characters=[],count=0,typing=false;
 let written,unwritten,accessible;
 const doc=element.ownerDocument;
 if(doc?.createElement&&element.replaceChildren){
  const line=doc.createElement('span');line.className='sphinx-line';line.setAttribute('aria-hidden','true');
  written=doc.createElement('span');unwritten=doc.createElement('span');unwritten.className='sphinx-unwritten';
  accessible=doc.createElement('span');accessible.className='sr-only';accessible.setAttribute('aria-live','polite');accessible.setAttribute('aria-atomic','true');
  line.append(written,unwritten);element.replaceChildren(accessible,line);element.setAttribute('aria-live','off');
 }
 function paint(){const visible=characters.slice(0,count).join('');if(written){written.textContent=visible;unwritten.textContent=characters.slice(count).join('')}else element.textContent=visible}
 function state(value){typing=value;onStateChange(value)}
 function cancel(){generation++;if(timer!==null)clock.clearTimeout(timer);timer=null;if(typing)state(false)}
 function finish(){cancel();count=characters.length;paint();state(false)}
 function delayAfter(character){
  if(character==='.'&&characters[count]==='.')return 30;
  if(character==='.'&&characters[count-2]==='.')return 280;
  if(/[.!?…]/u.test(character))return 180;
  if(/[,;:]/u.test(character))return 110;
  if(character==='\n')return 160;
  return 28;
 }
 function start(sentence,{animate=true}={}){
  cancel();const segmenter=globalThis.Intl?.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
  characters=segmenter?[...segmenter.segment(sentence)].map(s=>s.segment):Array.from(sentence);count=0;
  if(accessible)accessible.textContent=sentence;
  if(!animate||reducedMotion()||!characters.length){finish();return}
  paint();state(true);const current=generation;
  function step(){
   timer=null;if(current!==generation||!typing)return;
   const character=characters[count++];while(characters[count]===' ')count++;paint();
   if(count>=characters.length){state(false);return}
   timer=clock.setTimeout(step,delayAfter(character));
  }
  timer=clock.setTimeout(step,40);
 }
 return{start,finish,cancel,get typing(){return typing}};
}
