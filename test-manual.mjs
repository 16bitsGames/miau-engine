import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {search} from './bit-assistant.js';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['update-manual.mjs','--check']);
const manual=readFileSync('public/manual.html','utf8');
const ids=[...manual.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
for(const [,anchor] of manual.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(anchor),anchor);
for(const [question,id] of [
  ['Como criar um link de convite para editar sem conta?','publicar'],
  ['Como disparar um evento pelo script?','codigo'],
  ['Como executar uma função de script?','codigo'],
  ['Como localizar uma peça pelo nome no script?','codigo'],
  ['Como adicionar um script ao jogador?','scripts'],
  ['Como mudar a cor por evento?','regras'],
  ['Como configurar pulo duplo?','jogador'],
  ['Como acender uma lâmpada?','efeitos'],
  ['Como criar partículas?','efeitos'],
  ['Como funciona o autosave?','salvamento'],
  ['Como trocar de fase?','fases'],
  ['Como ler o nome da peça pelo script?','codigo'],
  ['Como navegar no Preview?','preview'],
  ['Como criar uma função remota?','rede'],
  ['Como editar Cats3d em Meus projetos na conta?','jardim-miaus'],
  ['Como jogar Cats3d na Miau Engine?','jardim-miaus'],
  ['Como salvar e recuperar o progresso dos gatos no Cats3d?','jardim-miaus'],
  ['Como editar as 15 cenas do Cats3d e testar qualquer fase?','jardim-miaus'],
  ['Como usar a dica Find no Jardim dos Miaus?','jardim-miaus'],
  ['Como ver as comemorações dos gatos?','jardim-miaus'],
  ['Como editar o menu de mundos do Jardim dos Miaus?','jardim-miaus'],
  ['Como mudar a cor do texto do botão e limitar a escala original?','imagens'],
  ['Como editar a figurinha e janela modal no Editor 2D?','imagens'],
  ['Como editar o contador da dica e foco dos botões?','imagens'],
  ['Como limitar a altura do retrato no diálogo?','imagens'],
  ['Como usar escrita gradual e botão de avançar no diálogo?','imagens'],
  ['Como criar telas de interface no Editor 2D?','imagens'],
  ['Como mover a patinha na barra de progresso?','imagens'],
  ['Como criar uma barra de progresso com imagem?','imagens'],
  ['Como importar uma imagem PNG?','imagens'],
  ['Como colocar um logotipo na tela do jogo?','imagens'],
  ['Como substituir a imagem do botão no Cats3d?','imagens'],
  ['Onde editar a UI do Cats3d no Editor 2D?','jardim-miaus'],
  ['O cenário 3D sumiu e apareceu um fundo roxo','jardim-miaus'],
  ['Como testar o Jardim dos Miaus?','jardim-miaus'],
  ['Como exportar HTML5?','exportar']
])assert.equal(search(question)[0]?.id,id,question);
console.log('Manual atualizado, links internos e 33 buscas verificados');
