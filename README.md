# Miau Engine

Editor local para criar, testar, publicar e jogar cenas 3D no navegador com Three.js.

O [manual do usuário](public/manual.html) também está disponível pelo botão **Manual** no editor.

## Iniciar no Windows

Requer Node.js 22 ou superior. No PowerShell, dentro desta pasta:

```powershell
npm.cmd ci
npm.cmd start
```

Acesse http://localhost:7777. O primeiro início prepara o PostgreSQL local na porta 55477, com dados persistentes em `%LOCALAPPDATA%\MundoLab\postgres\data-utf8`. Para usar outro PostgreSQL, crie um banco vazio e informe `DATABASE_URL` no `.env`. O servidor cria as tabelas ao iniciar.

## Criar, testar e publicar

- Abra **Projetos → Novo projeto** ou use a cena de exemplo. Arraste peças do catálogo, ajuste posição, rotação e escala, e use **Shift+clique** para selecionar várias. Peças de casa encaixam na grade. **Ctrl+Z** e **Ctrl+Y** desfazem e refazem.
- Em **Componentes do objeto**, combine perseguição, dano, cura ou checkpoints. Use **Iniciar desativado** e um canal de ativação quando quiser habilitar o objeto durante a partida.
- Em **Eventos**, escolha **Cena inteira** ou uma zona de gatilho. Configure quando a regra roda, chance e condições opcionais, e adicione ações. Ações podem habilitar objetos, desativá-los ou alterar variáveis numéricas. As regras são dados da cena, sem scripts de usuário.
- Use **Testar jogo** para experimentar a cena atual. Use WASD ou as setas para andar, Shift para correr, Espaço para pular e E para abrir portas. A rodinha muda o zoom e entra em primeira pessoa na aproximação máxima.
- **Salvar rascunho** guarda a cena na conta quando você está conectado ou neste navegador como visitante. **Publicar link** salva uma versão no PostgreSQL. **Atualizar publicação** publica uma nova versão no mesmo link. Com uma conta, o editor usa a permissão da conta. Um rascunho de visitante com chave de publicação pode ser aberto e salvo depois de entrar, vinculando a publicação à conta.
- **Explorar** lista os jogos publicados. Em **Personagem**, configure o visual do avatar. Com uma conta, ele fica disponível em outros navegadores.

## Jogar em uma sala

Abra um jogo publicado, clique em **Sala multiplayer** e compartilhe o convite. Uma sala aceita até 16 jogadores e permanece na versão com que foi iniciada. Avatares, portas, coletáveis, eventos da sala e perseguidores são compartilhados. Vida, checkpoints e vitória são individuais.

Por padrão, o servidor escuta apenas no computador local. Para jogar pela rede local, configure `HOST=0.0.0.0`, acesse o jogo pelo endereço IP do servidor e use esse endereço no convite. Visitantes também podem jogar. O estado de uma sala existe enquanto houver participantes.

## Gerar itens com a OpenAI

Preencha `OPENAI_API_KEY` no `.env` e reinicie o servidor. A chave é lida pelo backend. O modelo padrão é `gpt-6-luna`. A geração usa JSON compacto, até 28 peças e um limite de 1.800 tokens de resposta. O modelo usa reasoning desativado. O servidor registra as contagens de tokens informadas pela OpenAI.

Em **Criar item com IA**, descreva um objeto e gere a prévia. A OpenAI descreve as formas, proporções e cores em JSON. O Three.js monta a miniatura 3D. Ao confirmar **Salvar no catálogo**, o modelo fica no PostgreSQL e aparece para quem usa a mesma instância. Cada jogo pode escolher um comportamento diferente para o item.

A geração usa [Structured Outputs da OpenAI](https://developers.openai.com/api/docs/guides/structured-outputs).
## Moderação de jogos

Uma conta comum pode denunciar um jogo publicado na própria página do jogo.
A fila **Moderação** só aparece para contas autorizadas. Para conceder o acesso,
um administrador do PostgreSQL deve identificar o UUID da conta e atualizar
a permissão no banco da Miau Engine:

```sql
UPDATE accounts SET moderator = true WHERE id = '<uuid da conta>';
```

Use `moderator = false` para revogar. A permissão é conferida no servidor em
cada solicitação. Ocultar uma publicação afeta todas as versões e encerra as
salas correspondentes. As decisões ficam registradas em `moderation_actions`.

## Hospedagem com Docker Compose

O arquivo `compose.yaml` executa uma instância da Miau Engine, PostgreSQL 17
com volume persistente e Caddy como proxy HTTPS. As salas WebSocket mantêm
o estado em memória, então mantenha uma única instância da aplicação.

1. Copie `.env.deploy.example` para `.env.deploy`.
2. Defina `MUNDO_DOMAIN` com o hostname, sem protocolo, e
   `POSTGRES_PASSWORD` com uma senha aleatória hexadecimal. Com OpenSSL,
   gere uma com `openssl rand -hex 32`.
3. Aponte o DNS do domínio para o servidor e permita as portas 80 e 443.
   Para um teste privado na própria máquina, use `localhost`. Nesse caso,
   o Caddy emite um certificado pela sua CA local.
4. Execute `docker compose --env-file .env.deploy up -d --build`.
   Confira os serviços com `docker compose --env-file .env.deploy ps`
   e os logs com `docker compose --env-file .env.deploy logs app proxy`.

Apenas o proxy expõe portas no host. A aplicação exige uma origem HTTPS
exata e PostgreSQL externo nesse modo. Cadastro, login e publicação
acontecem no mesmo domínio. É possível jogar sem conta. Publicar, gerar
itens com IA e inserir itens no catálogo exigem sessão.

Para fazer backup em um shell Linux no servidor, use:

```sh
docker compose --env-file .env.deploy exec -T database pg_dump -U mundo_lab -d mundo_lab -Fc > miau-engine.dump
```

Para restaurar, use uma base vazia e execute `pg_restore` antes de iniciar
a aplicação nessa base. O dump inclui os rascunhos, jogos publicados,
catálogo, modelos e sons. Ao migrar o PostgreSQL local do Windows,
gere o dump no banco `postgres` da instância local e restaure em
`mundo_lab` no servidor. As sessões e permissões também fazem parte do dump.
