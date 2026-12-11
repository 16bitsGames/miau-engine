export function setupSoundLibrary(api) {
  const dialog = document.getElementById('sounds-dialog');
  const form = document.getElementById('upload-sound');
  const fileInput = document.getElementById('sound-file');
  const nameInput = document.getElementById('sound-name');
  const list = document.getElementById('sounds-list');
  const status = document.getElementById('sound-status');
  const preview = new Audio();
  let sounds = [];

  function render() {
    list.replaceChildren();
    for (const sound of sounds) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Ouvir';
      button.setAttribute('aria-label','Ouvir '+sound.name);
      button.onclick = ()=>{
        preview.src = '/api/sounds/'+sound.id;
        preview.play().catch(()=>{ status.textContent = 'Não foi possível reproduzir o som.'; });
      };
      row.append(sound.name,button);
      list.append(row);
    }
  }
  async function refresh() {
    sounds = await api('sounds');
    if (dialog.open) render();
  }
  document.getElementById('open-sounds').onclick = async ()=>{
    status.textContent = '';
    dialog.showModal();
    render();
    try { await refresh(); } catch(error) { status.textContent = error.message; }
  };
  dialog.addEventListener('close',()=>preview.pause());
  fileInput.onchange = ()=>{
    if (!nameInput.value && fileInput.files[0]) nameInput.value = fileInput.files[0].name.replace(/\.wav$/i,'').slice(0,80);
  };
  form.onsubmit = async event=>{
    event.preventDefault();
    const file = fileInput.files[0];
    if (!file) return;
    if (file.size>4*1024*1024) { status.textContent = 'O limite por som é de 4 MB.'; return; }
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    status.textContent = 'Importando som…';
    try {
      const response = await fetch('/api/sounds?'+new URLSearchParams({name:nameInput.value.trim()}),{
        method:'POST',headers:{'Content-Type':'audio/wav'},body:file
      });
      const sound = await response.json();
      if (!response.ok) throw new Error(sound.error);
      sounds = [...sounds,sound].sort((a,b)=>a.name.localeCompare(b.name));
      render();
      status.textContent = 'Som disponível na folha de eventos.';
      form.reset();
    } catch(error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };
  return {refresh,list:()=>sounds};
}
