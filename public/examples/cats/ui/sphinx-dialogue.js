import {createDialogueWriter} from './dialogue-writer.js';
// Dialogue is session-only: it never changes cats, unlocks or saved progress.
export function createSphinxDialogue({root,text,next,skip,replay,portrait,skipLabel,panel,asset=path=>path,writerOptions={},t,onOpen=()=>{},onClose=()=>{}}){
 const seen=new Set();let level=1,page=0,open=false,returnFocus=null;
 const pages=()=>['sphinxAlarm',`sphinxLevel${level}`,'sphinxFind'];
 const writer=createDialogueWriter({element:text,...writerOptions,onStateChange(typing){root.setAttribute('data-typing',String(typing));panel?.setAttribute('data-typing',String(typing));updateNext()}});
 function updateNext(){const label=t(writer.typing?'sphinxComplete':page===pages().length-1?'sphinxPlay':'sphinxNext');next.setAttribute('aria-label',label);next.title=label}
 function render(){
  writer.start(t(pages()[page]),{animate:open});
  const expression=page===0?'sad':page===1&&[4,6,8,13,14].includes(level)?'wat':'impressed';
  root.setAttribute('data-expression',expression);
  portrait?.setAttribute('src',asset(`art/sprt_character_catgirl_${expression}.png`));
  updateNext();
  (skipLabel||skip).textContent=t('sphinxSkip');skipLabel?.setAttribute('data-long',String(t('sphinxSkip').length>7));skip.setAttribute('aria-label',t('sphinxSkip'));replay.textContent=t('sphinxReplay');
 }
 function close({remember=true,focus=true}={}){
  if(!open)return;writer.cancel();open=false;root.hidden=true;if(remember)seen.add(level);onClose();
  if(focus)returnFocus?.focus?.();returnFocus=null;
 }
 function start(id,{found=0,force=false,focusTarget=null}={}){
  close({remember:false,focus:false});
  if(!force&&(found>0||seen.has(id)))return false;
  level=id;page=0;open=true;returnFocus=focusTarget;root.hidden=false;render();onOpen();next.focus();return true;
 }
 function advance(){if(!open)return;if(writer.typing){writer.finish();return}if(page<pages().length-1){page++;render()}else close()}
 next.onclick=advance;skip.onclick=()=>close();panel?.addEventListener('click',e=>{if(!e.target.closest?.('button'))advance()});
 root.addEventListener('keydown',e=>{
  if(!open)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
  else if(e.key==='Tab'){e.preventDefault();(e.target===next?skip:next).focus()}
  else if((e.key==='Enter'||e.key===' ')&&e.target!==skip&&e.target!==next){e.preventDefault();advance()}
  e.stopPropagation();
 });
 root.hidden=true;render();
 return {start,close,render,advance,reset(){seen.clear();close({remember:false,focus:false})},get typing(){return writer.typing},get open(){return open},get page(){return page}};
}
