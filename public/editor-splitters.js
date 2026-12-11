const storageKey = 'mundo-lab.editor-panel-widths';
const minimum = {left:228,right:240};
const viewportMinimum = 320;

export function setupEditorSplitters(layout) {
  layout.id='editor-layout';
  const sides=['left','right'];
  const handles=Object.fromEntries(sides.map(side=>[side,layout.querySelector('[data-splitter="'+side+'"]')]));
  let preferred={...minimum}, widths={...minimum}, drag;
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    for (const side of sides) {
      if (Number.isFinite(saved?.[side])) preferred[side]=Math.max(minimum[side],Math.round(saved[side]));
    }
  } catch {
    // The layout still works when browser storage is unavailable.
  }

  function render() {
    const available=Math.max(0,layout.clientWidth-viewportMinimum-minimum.left-minimum.right);
    const requested=sides.map(side=>preferred[side]-minimum[side]);
    const extra=requested[0]+requested[1];
    const left=Math.round(extra>available ? requested[0]*available/extra : requested[0]);
    const right=extra>available ? available-left : requested[1];
    widths={left:minimum.left+left,right:minimum.right+right};
    for (const side of sides) {
      const other=side==='left' ? 'right' : 'left';
      layout.style.setProperty('--editor-'+side,widths[side]+'px');
      handles[side].setAttribute('aria-valuenow',String(widths[side]));
      handles[side].setAttribute('aria-valuemax',String(Math.max(minimum[side],layout.clientWidth-viewportMinimum-widths[other])));
      handles[side].setAttribute('aria-valuetext',widths[side]+' pixels');
    }
  }

  function resize(side,desired) {
    const other=side==='left' ? 'right' : 'left';
    const max=layout.clientWidth-viewportMinimum-widths[other];
    preferred={...widths,[side]:Math.max(minimum[side],Math.min(Math.round(desired),max))};
    render();
  }

  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(preferred)); } catch {}
  }

  for (const side of sides) {
    const handle=handles[side], direction=side==='left' ? 1 : -1;
    handle.addEventListener('pointerdown',event=>{
      if (drag || event.button!==0) return;
      event.preventDefault();
      handle.focus({preventScroll:true});
      drag={id:event.pointerId,x:event.clientX,width:widths[side]};
      handle.setPointerCapture(event.pointerId);
      layout.classList.add('resizing-editor-panels');
    });
    handle.addEventListener('pointermove',event=>{
      if (drag?.id===event.pointerId && handle.hasPointerCapture(event.pointerId)) {
        resize(side,drag.width+(event.clientX-drag.x)*direction);
      }
    });
    handle.addEventListener('lostpointercapture',event=>{
      if (drag?.id!==event.pointerId) return;
      drag=undefined;
      layout.classList.remove('resizing-editor-panels');
      save();
    });
    handle.addEventListener('keydown',event=>{
      let desired;
      if (event.key==='Home') desired=minimum[side];
      else if (event.key==='End') desired=Number(handle.getAttribute('aria-valuemax'));
      else if (event.key==='ArrowLeft' || event.key==='ArrowRight') {
        desired=widths[side]+(event.key==='ArrowRight' ? 1 : -1)*direction*(event.shiftKey ? 32 : 12);
      } else return;
      event.preventDefault();
      event.stopPropagation();
      resize(side,desired);
      save();
    });
  }
  new ResizeObserver(render).observe(layout);
  render();
}
