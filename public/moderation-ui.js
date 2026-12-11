export function setupModerationUI({api,world,account}) {
  const $ = id=>document.getElementById(id);
  const report = $('report-dialog');
  const form = $('report-form');
  const review = $('moderation-dialog');
  const filter = $('moderation-filter');
  const list = $('moderation-list');
  const more = $('moderation-more');
  const status = $('moderation-status');
  let generation = 0;
  let nextOffset = 0;
  let deciding = false;
  const reasons = Object.fromEntries([...$('report-reason').options].map(option=>[option.value,option.textContent]));

  $('report-game').onclick = ()=>{
    form.reset();
    form.hidden = !account();
    $('report-status').textContent = account() ? '' : 'Entre na sua conta para denunciar este jogo.';
    report.showModal();
  };
  form.onsubmit = async event=>{
    event.preventDefault();
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await api('moderation/reports',{world,reason:$('report-reason').value,details:$('report-details').value});
      form.hidden = true;
      $('report-status').textContent = 'Denúncia enviada para análise.';
    } catch(error) {
      $('report-status').textContent = error.message;
    } finally { submit.disabled = false; }
  };

  function reviewRow(entry) {
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = entry.title;
    const detail = document.createElement('p');
    detail.textContent = reasons[entry.reason]+(entry.details ? ' · '+entry.details : '');
    row.append(title,detail);
    if (!entry.hidden) {
      const preview = document.createElement('a');
      preview.href = '/?jogo='+encodeURIComponent(entry.world);
      preview.target = '_blank';
      preview.rel = 'noopener';
      preview.textContent = 'Abrir jogo';
      row.append(preview);
    }
    const actions = entry.hidden ? [['restore','Restaurar jogo']] : [['hide','Ocultar jogo']];
    if (!entry.decision) actions.unshift(['dismiss','Arquivar denúncia']);
    for (const [decision,label] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = async ()=>{
        if (deciding) return;
        deciding = true;
        button.disabled = true;
        try {
          await api('moderation/review/'+entry.id,{decision},{method:'PUT'});
          await updateReview(true);
        } catch(error) { status.textContent = error.message; }
        finally { deciding = false; button.disabled = false; }
      };
      row.append(button);
    }
    return row;
  }

  async function updateReview(reset) {
    if (reset) { nextOffset = 0; list.replaceChildren(); }
    if (nextOffset===null) return;
    const request = ++generation;
    more.hidden = true;
    status.textContent = 'Carregando denúncias…';
    try {
      const result = await api('moderation/review?'+new URLSearchParams({status:filter.value,offset:nextOffset}));
      if (request!==generation) return;
      list.append(...result.reports.map(reviewRow));
      nextOffset = result.nextOffset;
      more.hidden = nextOffset===null;
      status.textContent = list.children.length ? '' : 'Nenhuma denúncia nesta fila.';
    } catch(error) {
      if (request===generation) status.textContent = error.message;
    }
  }

  $('open-moderation').onclick = ()=>{
    review.showModal();
    updateReview(true);
  };
  filter.onchange = ()=>updateReview(true);
  more.onclick = ()=>updateReview(false);
  return ()=>{
    $('report-game').hidden = !world;
    $('open-moderation').hidden = !account()?.moderator;
  };
}
