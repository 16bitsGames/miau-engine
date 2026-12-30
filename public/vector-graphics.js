export const vectorWidth = 960, vectorHeight = 540;
export const vectorWorldOriginX = 80, vectorWorldOriginY = 350, vectorWorldScale = 32;

export function canCollideAsVector(item) {
  return item.layer==='world' && (item.type==='rect' || item.type==='ellipse' || (item.type==='path' && item.closed));
}

export function vectorCollisionRect(item) {
  if (!item.collision || !canCollideAsVector(item)) return null;
  return vectorElementRect(item);
}

export function vectorElementRect(item) {
  if (item.type!=='path') return {x:item.x,y:item.y,w:item.w,h:item.h};
  const xs=item.points.map(point=>point[0]), ys=item.points.map(point=>point[1]);
  const left=Math.min(...xs), top=Math.min(...ys);
  return {x:item.x+left,y:item.y+top,w:Math.max(1,Math.max(...xs)-left),h:Math.max(1,Math.max(...ys)-top)};
}

export const vectorTypes = {image:'Imagem',rect:'Retângulo',ellipse:'Elipse',text:'Texto',path:'Lápis',bar:'Barra de vida',button:'Botão'};
export const vectorLayers = {hud:'Interface',world:'Cenário 2D',avatar:'Personagem 2D'};

export function vectorElement(id,type,extra={}) {
  return {
    id,type,name:vectorTypes[type],layer:'hud',anchor:'top-left',
    x:0,y:0,w:120,h:40,fill:'#a59aff',stroke:'#22223d',strokeWidth:type==='path' ? 4 : 0,
    text:type==='text' ? 'Texto' : type==='button' ? 'Botão' : '',fontSize:20,action:'none',...extra
  };
}

const svgNamespace = 'http://www.w3.org/2000/svg';
export function svgNode(tag,attrs={}) {
  const node = document.createElementNS(svgNamespace,tag);
  for (const [name,value] of Object.entries(attrs)) node.setAttribute(name,String(value));
  return node;
}

function textValue(text,values) {
  return text.replace(/\{\{\s*([^{}]+?)\s*\}\}/g,(match,key)=>
    Object.hasOwn(values,key) ? String(values[key]) : key.startsWith('var:') ? String(values.variables?.get(key.slice(4)) ?? 0) : match);
}

// Older projects stored separate values for fill and outline.
export function vectorAlpha(item) {
  return item.alpha ?? (item.type==='path'&&!item.closed ? item.strokeAlpha : item.fillAlpha) ?? item.fillAlpha ?? item.strokeAlpha ?? 1;
}

let paintId=0;
export function strokePath(points,smooth){
  let d='M'+points[0].join(' ');
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i],next=points[i+1];
    if(smooth&&next)d+='Q'+x+' '+y+' '+(x+next[0])/2+' '+(y+next[1])/2;
    else d+='L'+x+' '+y;
  }
  return d;
}

// SVG hit testing ignores the interior of an unfilled pencil stroke.
export function findPaintRegion(elements,layer,hit,x,y){
  const context=document.createElement('canvas').getContext('2d');
  const strokes=[];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let i=elements.length-1;i>=0;i--){
    const item=elements[i];
    if(item.layer!==layer)continue;
    if(item===hit)break;
    if(item.type!=='path'||item.closed||item.cuts?.length||!vectorAlpha(item)||!item.strokeWidth)continue;
    const points=item.points.map(([u,v])=>[item.x+u,item.y+v]);
    const tolerance=Math.max(10,item.strokeWidth);
    if(points.length>2 && distance(points[0],points.at(-1))<=tolerance){
      if(context.isPointInPath(new Path2D(strokePath(points,item.smooth)),x,y))return {item};
    }else strokes.push({points,index:i});
  }
  // Join separate pencil or line strokes without changing the originals.
  for(const first of strokes){
    const used=new Set([first]);
    let points=first.points,index=first.index;
    while(used.size<strokes.length){
      let best,reverse,gap=10;
      for(const candidate of strokes){
        if(used.has(candidate))continue;
        for(const end of [false,true]){
          const d=distance(points.at(-1),candidate.points.at(end?-1:0));
          if(d<=gap){best=candidate;reverse=end;gap=d}
        }
      }
      if(!best)break;
      used.add(best);
      index=Math.min(index,best.index);
      points=points.concat(reverse?[...best.points].reverse():best.points);
      if(distance(points[0],points.at(-1))<=10){
        if(points.length>2&&context.isPointInPath(new Path2D(strokePath(points,false)),x,y))return {points,index};
        break;
      }
    }
  }
}

export function createVectorVisual(item,onAction) {
  const root = svgNode('g',{'data-vector-id':item.id});
  const {type,w,h,strokeWidth} = item;
  let {fill,stroke}=item;
  const defs=item.gradient||item.cuts?.length?svgNode('defs'):null;
  if(item.gradient){
    const id='ink-'+(++paintId),axis=item.gradient.direction;
    const gradient=svgNode('linearGradient',{id,gradientUnits:'userSpaceOnUse',x1:0,y1:axis==='diagonal'?h:0,
      x2:axis==='vertical'?0:w,y2:axis==='vertical'?h:0});
    gradient.append(svgNode('stop',{offset:0,'stop-color':type==='path'&&!item.closed?stroke:fill}),
      svgNode('stop',{offset:1,'stop-color':item.gradient.color}));
    defs.append(gradient);
    if(type==='path'&&!item.closed)stroke='url(#'+id+')';
    else fill='url(#'+id+')';
  }
  root.setAttribute('opacity',vectorAlpha(item));
  const paint = {fill,stroke,'stroke-width':strokeWidth};
  let text, meter, image;
  if(type==='image'){
    image=svgNode('image',{width:w,height:h,href:item.image||'',preserveAspectRatio:'none'});
    if(item.grayscale)image.style.filter='grayscale(1)';
    if(item.flipX)image.setAttribute('transform','translate('+w+' 0) scale(-1 1)');
    root.append(image);
  }else if (type==='ellipse') {
    root.append(svgNode('ellipse',{cx:w/2,cy:h/2,rx:w/2,ry:h/2,...paint}));
  } else if (type==='path') {
    const path=strokePath(item.points,item.smooth)+(item.closed?' Z':'');
    root.append(svgNode('path',{...paint,fill:item.closed ? fill : 'none',d:path,'stroke-linecap':'round','stroke-linejoin':'round'}));
  } else if (type==='bar') {
    meter = svgNode('rect',{width:w,height:h,rx:Math.min(6,h/2),fill});
    root.append(svgNode('rect',{width:w,height:h,rx:Math.min(6,h/2),fill:stroke}),meter);
  } else {
    if (type==='rect' || type==='button') root.append(svgNode('rect',{width:w,height:h,rx:item.pill?h/2:(item.radius??(type==='button'?8:0)),...paint}));
    if (type==='text' || type==='button') {
      text = svgNode('text',{
        x:type==='button'||item.centerText ? w/2 : 0,y:type==='button'||item.centerText ? h/2 : item.fontSize,
        ...(type==='button'?{fill:item.textColor??'#171428'}:paint),'font-size':item.fontSize,
        'font-family':item.font||'system-ui,sans-serif','font-weight':item.font?400:650,
        ...(type==='button'||item.centerText ? {'text-anchor':'middle','dominant-baseline':'central'} : {})
      });
      root.append(text);
    }
  }
  if(item.cuts?.length){
    const id='cut-'+(++paintId);
    const area={x:-40,y:-40,width:w+80,height:h+80};
    const mask=svgNode('mask',{id,maskUnits:'userSpaceOnUse',...area});
    mask.append(svgNode('rect',{...area,fill:'white'}));
    for(const cut of item.cuts)mask.append(svgNode('path',{d:strokePath(cut.points,true),stroke:'black',fill:'none',
      'stroke-width':cut.width,'stroke-linecap':'round','stroke-linejoin':'round'}));
    defs.append(mask);
    root.setAttribute('mask','url(#'+id+')');
  }
  if(defs)root.append(defs);
  const restart=type==='button' && item.action==='restart';
  const interactive=item.targetPage||item.clickable||item.eventRules?.some(rule=>rule.event==='uiClick');
  if(restart&&!interactive)root.classList.add('legacy-restart');
  if(onAction&&(interactive||restart)){
    root.classList.add('vector-game-button');
    root.setAttribute('role','button');
    root.setAttribute('tabindex','0');
    root.setAttribute('aria-label',item.text||item.name);
    const click=()=>{
      if(interactive)onAction('uiClick',item.id,item.targetPage);
      else if(restart)onAction('restart'); // Legacy buttons without click events.
    };
    root.addEventListener('click',click);
    root.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();click()}
    });
  }
  function update(values) {
    if(image){
      const src=values.images?.get(item.id)??item.image;
      if(src&&src!==image.getAttribute('href'))image.setAttribute('href',src);
      if(item.progressKey){
        const progress=Number(values.variables?.get(item.progressKey)??.5);
        image.style.clipPath='inset(0 '+(100-100*Math.max(0,Math.min(1,progress)))+'% 0 0)';
      }
    }
    if (meter) meter.setAttribute('width',String(w*Math.max(0,Math.min(1,values.vidaPercentual ?? 1))));
    if (text) {
      const label = values.labels?.get(item.id)??textValue(item.text,values);
      const limit=values.reveal?.get(item.id)??label.length;
      if(text.dataset.label===label&&text.dataset.limit===String(limit))return;
      text.dataset.limit=limit;
      if(onAction&&interactive&&label)root.setAttribute('aria-label',label);
      text.dataset.label=label;
      const lines=[label];
      if(item.font&&(item.centerText||item.typewriter)&&h>=40&&label.length*item.fontSize*.52>w){
        const split=label.indexOf(' ',Math.floor(label.length*.45));
        if(split>0&&split<label.length-1)lines.splice(0,1,label.slice(0,split),label.slice(split+1));
      }
      const size=Math.min(item.fontSize,h/(lines.length*1.1),w/Math.max(1,...lines.map(l=>l.length*.54)));
      if(item.font)text.setAttribute('font-size',size);
      if(item.typewriter){
        text.setAttribute('dominant-baseline','central');
        text.replaceChildren(...lines.map((line,i)=>{
          const span=svgNode('tspan',{x:item.centerText?w/2:0,y:h/2+(i-(lines.length-1)/2)*size*1.1});
          const n=Math.max(0,limit-(i?lines[0].length+1:0));
          const tail=svgNode('tspan',{opacity:0});
          tail.textContent=line.slice(n);span.append(line.slice(0,n),tail);return span;
        }));
      }else if(lines.length===1)text.textContent=label;
      else text.replaceChildren(...lines.map((line,i)=>{
        const span=svgNode('tspan',{x:w/2,y:h/2+(i-.5)*size*1.1});
        span.textContent=line;return span;
      }));
    }
  }
  return {root,update};
}

export function simplifyStroke(points,tolerance=2) {
  if (points.length<=2) return points;
  const [ax,ay] = points[0], [bx,by] = points.at(-1);
  const dx=bx-ax, dy=by-ay, length=dx*dx+dy*dy;
  let split=0, far=tolerance*tolerance;
  for (let i=1;i<points.length-1;i++) {
    const [x,y]=points[i];
    const t=length ? Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)) : 0;
    const distance=(x-ax-t*dx)**2+(y-ay-t*dy)**2;
    if (distance>far) { split=i; far=distance; }
  }
  return split ? [...simplifyStroke(points.slice(0,split+1),tolerance).slice(0,-1),...simplifyStroke(points.slice(split),tolerance)] : [points[0],points.at(-1)];
}
