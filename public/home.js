import './about.js';
import {t as translate} from './i18n.js';
import { setupProjectDialogs } from './projects.js';
import { fillCategorySelect, gameCategories } from './game-categories.js';
import { setupAccountUI } from './account-ui.js';

const $ = id=>document.getElementById(id);
async function api(path,body,{method='POST',headers={}}={}) {
  const response = await fetch('/api/'+path,body===undefined ? {signal:AbortSignal.timeout(10000)} : {
    method,headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível concluir a solicitação.');
  return data;
}
let account;
setupProjectDialogs(api,()=>account);
const render = setupAccountUI({
  api,current:()=>account,onOpen(){},
  onLogin(user){ account=user; },onLogout(){ account=null; }
});
document.getElementById('status').textContent = 'Crie um projeto, abra um rascunho ou explore os exemplos.';
api('account/session').then(session=>{
  if (account===undefined) account=session.account;
  render();
}).catch(()=>{});

const filterGroup = $('example-filters');
const exampleCards = document.querySelectorAll('.start-card[data-genre]');
let firstWithoutTutorial;
for (const card of exampleCards) {
  if (!card.querySelector('.tutorial-link')) firstWithoutTutorial ??= card;
  else if (firstWithoutTutorial) firstWithoutTutorial.before(card);
}
filterGroup.addEventListener('click', event=>{
  const filter = event.target.closest('button[data-filter]');
  if (!filter) return;
  for (const button of filterGroup.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === filter));
  }
  for (const card of exampleCards) {
    card.hidden = filter.dataset.filter !== 'all' && card.dataset.genre !== filter.dataset.filter;
  }
});


const initialAddress = new URL(location.href);
const returnScroll = initialAddress.searchParams.get('rolagem');
function restoreGameListScroll() {
  if (returnScroll===null || !initialAddress.searchParams.has('rolagem')) return;
  initialAddress.searchParams.delete('rolagem');
  history.replaceState(history.state,'',initialAddress);
  const position = Number(returnScroll);
  if (Number.isFinite(position) && position>=0) {
    $('start-screen').scrollTo({top:position,behavior:'instant'});
    window.scrollTo({top:position,behavior:'instant'});
  }
}

for (const id of ['published-games','explore-games']) {
  $(id).addEventListener('click',event=>{
    const link = event.target.closest('a');
    if (!link || event.button!==0) return;
    const game = new URL(link.href);
    const origin = new URL(location.href);
    if (!origin.searchParams.has('explorar') && !origin.hash) origin.hash = 'jogos';
    origin.searchParams.set('rolagem',String(Math.round($('start-screen').scrollTop || window.scrollY)));
    game.searchParams.set('voltar',origin.pathname+origin.search+origin.hash);
    link.href = game.href;
  });
}

let publishedLoad;
const landing = $('landing-view');
if (!landing.hidden) {
  const sortNav = document.querySelector('.published-sort');
  const updatePublishedGames = () => {
    publishedLoad?.abort();
    publishedLoad = new AbortController();
    showPublishedGames(publishedLoad.signal);
  };
  sortNav.addEventListener('click', event=>{
    const link = event.target.closest('a[data-sort]');
    if (!link || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hasAttribute('aria-current')) return;
    history.pushState(null,'',link.href);
    updatePublishedGames();
  });
  window.addEventListener('popstate',()=>{
    const sort = publishedSort();
    if (!sortNav.querySelector(`[data-sort="${sort}"][aria-current]`)) updatePublishedGames();
  });
  updatePublishedGames();
  if (returnScroll===null) document.getElementById(location.hash.slice(1))?.scrollIntoView();

  const pauseHero = $('pause-hero');
  pauseHero.hidden = false;
  pauseHero.addEventListener('click', ()=>{
    const paused = pauseHero.parentElement.classList.toggle('is-paused');
    pauseHero.textContent = paused ? 'Retomar animação' : 'Pausar animação';
  });

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('home-entry');
        observer.unobserve(entry.target);
      }
    },{threshold:.18});
    for (const section of landing.querySelectorAll('.home-feature, .home-community')) {
      observer.observe(section);
    }
  }
}

function publishedSort() {
  return new URLSearchParams(location.search).get('jogos')==='populares' ? 'popular' : 'recent';
}

async function showPublishedGames(signal) {
  const sort = publishedSort();
  for (const link of document.querySelectorAll('.published-sort a')) {
    if (link.dataset.sort===sort) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  await loadGameCards({
    grid:$('published-games'),status:$('published-status'),
    params:new URLSearchParams({sort}),limit:8,signal
  });
  if (!signal.aborted) restoreGameListScroll();
}

if (!$('explore-view').hidden) {
  const params = new URLSearchParams(location.search);
  const form = $('explore-filters');
  const field = name=>form.elements.namedItem(name);
  fillCategorySelect(field('category'),true);
  field('q').value = (params.get('q') ?? '').slice(0,80);
  field('category').value = Object.hasOwn(gameCategories,params.get('category')) ? params.get('category') : '';
  field('sort').value = params.get('sort')==='popular' ? 'popular' : 'recent';
  const query = new URLSearchParams(new FormData(form));
  const offset = Math.max(0,Math.min(100000,parseInt(params.get('offset'),10) || 0));
  if (offset) query.set('offset',String(offset));
  for (const name of ['category','sort']) field(name).addEventListener('change',()=>form.requestSubmit());
  const signal = new AbortController().signal;
  loadGameCards({grid:$('explore-games'),status:$('explore-status'),params:query,signal,
    emptyMessage:'Nenhum jogo encontrado com esses filtros.'}).then(result=>{
    if (!result) return;
    const pagination = $('explore-pagination');
    const setPageLink = (id,target)=>{
      const link = $(id);
      link.hidden = target===null;
      if (target===null) return;
      const page = new URLSearchParams(query);
      if (target) page.set('offset',String(target));
      else page.delete('offset');
      link.href = '/?'+page;
    };
    setPageLink('explore-prev',offset ? Math.max(0,offset-24) : null);
    setPageLink('explore-next',result.nextOffset);
    pagination.hidden = !offset && result.nextOffset===null;
    restoreGameListScroll();
  });
}

async function loadGameCards({grid,status,params,limit,signal,emptyMessage='Ainda não há jogos publicados.'}) {
  grid.setAttribute('aria-busy','true');
  let result;
  try {
    const response = await fetch('/api/worlds?'+params,{signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
    if (!response.ok) throw new Error();
    result = await response.json();
  } catch {
    if (signal.aborted) return;
    status.hidden = false;
    status.textContent = 'Não foi possível carregar os jogos agora.';
    grid.removeAttribute('aria-busy');
    return;
  }
  if (signal.aborted) return;
  grid.removeAttribute('aria-busy');
  const worlds = result.worlds.slice(0,limit ?? result.worlds.length);
  const previous = new Map([...grid.children].map(card=>[card.dataset.worldId,card]));
  const next = document.createDocumentFragment();
  if (!worlds.length) {
    grid.replaceChildren();
    status.hidden = false;
    status.textContent = emptyMessage;
    return result;
  }
  status.hidden = true;
  const cards = worlds.map(world=>{
    const savedImage = previous.get(world.id)?.querySelector('img');
    const card = document.createElement('article');
    card.className = 'start-card';
    card.dataset.worldId = world.id;
    const link = document.createElement('a');
    link.href = world.publication ? '/?projeto='+encodeURIComponent(world.publication) : '/?jogo='+encodeURIComponent(world.id);
    const preview = document.createElement('div');
    preview.className = 'published-preview';
    preview.setAttribute('aria-hidden','true');
    preview.textContent = '◇';
    const copy = document.createElement('div');
    copy.className = 'start-card-copy';
    const category = document.createElement('p');
    category.className = 'start-genre';
    category.textContent = gameCategories[world.category] ?? 'Outros';
    const title = document.createElement('h3');
    title.translate=false;title.textContent = world.title;
    const creator = document.createElement('p');
    const by=document.createElement('span'),author=document.createElement('span');
    by.textContent='Por';author.translate=false;author.textContent=world.creator;
    creator.append(by,' ',author);
    const action = document.createElement('span');
    action.textContent = 'Jogar ↗';
    const plays = document.createElement('p');
    const playCount=document.createElement('span'),playLabel=document.createElement('span');
    playCount.dataset.count=String(Number(world.plays));
    playCount.textContent=Number(world.plays).toLocaleString(document.documentElement.lang);
    playLabel.textContent=Number(world.plays)===1?'partida':'partidas';
    plays.append(playCount,' ',playLabel);
    copy.append(category,title,creator,plays,action);
    link.append(preview,copy);
    card.append(link);
    if (savedImage) preview.replaceChildren(savedImage);
    next.append(card);
    return {world,preview};
  }).filter(({preview})=>!preview.querySelector('img'));
  grid.replaceChildren(next);
  if (!cards.length) return result;

  const loadPreviews = ()=>renderPublishedPreviews(cards,signal);
  if (!('IntersectionObserver' in window)) {
    loadPreviews();
    return result;
  }
  const observer = new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    observer.disconnect();
    loadPreviews();
  },{rootMargin:'300px'});
  observer.observe(grid);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  return result;
}

async function renderPublishedPreviews(cards,signal) {
  let stage;
  try {
    const [{createWorldPreview},items] = await Promise.all([
      import('./world-preview.js'),api('catalog?includeArchived=1')
    ]);
    if (signal.aborted) return;
    stage = createWorldPreview(items);
    for (const {world,preview} of cards) {
      if (signal.aborted) return;
      try {
        const url = stage.render(await api('worlds/'+encodeURIComponent(world.id)));
        if (signal.aborted || !url) continue;
        const image = new Image(480,270);
        image.alt = '';
        image.src = url;
        await image.decode();
        preview.replaceChildren(image);
      } catch {
        // Keep the placeholder when a preview cannot be rendered.
      }
    }
  } catch {
    // Game links remain available when the browser cannot generate previews.
  } finally {
    stage?.dispose();
  }
}

window.addEventListener('miau-language',()=>{for(const el of document.querySelectorAll('#start-screen [data-count]'))el.textContent=Number(el.dataset.count).toLocaleString(document.documentElement.lang)});

const diagram=document.querySelector('img[src="/examples/home-graph.svg"]');
if(diagram){
  const source=diagram.src;
  const svg=fetch(source).then(response=>response.text());
  async function localizeDiagram(){
    const doc=new DOMParser().parseFromString(await svg,'image/svg+xml');
    for(const label of doc.querySelectorAll('text'))label.textContent=translate(label.textContent);
    doc.querySelector('title').textContent=diagram.alt;
    diagram.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(doc));
  }
  window.addEventListener('miau-language',localizeDiagram);
  localizeDiagram().catch(()=>{diagram.src=source});
}
