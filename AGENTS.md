## Publicação na VPS

Antes de cada nova publicação após 0.0.9.1, execute `node tools/next-release.mjs` antes de comitar. O comando incrementa o último número da versão publicada e evita duplicação em novas tentativas. Atualize os destaques de release-news em public/index.html e os oito idiomas conforme as mudanças. Verifique a versão no site após publicar. Alterações apenas locais mantêm a versão.

Preserve o histórico de novidades. Acrescente um article data-release com a nova versão e suas traduções ao final da lista dentro de #release-news, antes de Entendi. Não substitua as notas anteriores.
