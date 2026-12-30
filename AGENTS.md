## Manual e assistente Miau

Sempre que alterar a engine, atualize também o manual em `public/manual.html` na mesma tarefa. Documente o caminho na interface, passos, resultado esperado, limitações e o que é salvo. Para mudanças internas sem impacto visível, atualize a orientação técnica pertinente. Preserve o formato `<section id="..."><h2>...</h2>` que o Miau indexa, adicione o link no sumário e use os nomes reais dos controles. Não edite à mão a referência gerada. Se ela mudar, execute `node update-manual.mjs`. Acrescente perguntas representativas em `test-manual.mjs` e execute `node test-manual.mjs` antes de concluir. Verifique se o Miau encontra o tópico correto e respeite o escopo de publicação solicitado.

## Publicação na VPS

Antes de cada nova publicação após 0.0.9.1, execute `node tools/next-release.mjs` antes de comitar. O comando incrementa o último número da versão publicada e evita duplicação em novas tentativas. Atualize os destaques de release-news em public/index.html e os oito idiomas conforme as mudanças. Verifique a versão no site após publicar. Alterações apenas locais mantêm a versão.

Preserve o histórico de novidades. Acrescente um article data-release com a nova versão e suas traduções ao final da lista dentro de #release-news, antes de Entendi. Não substitua as notas anteriores.
