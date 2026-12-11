export const defaultCategory = 'outros';
export const gameCategories = Object.freeze({
  aventura:'Aventura',
  corrida:'Corrida',
  exploracao:'Exploração',
  plataforma:'Plataforma',
  quebraCabeca:'Quebra-cabeça',
  simulacao:'Simulação',
  terror:'Terror',
  outros:'Outros'
});
export function fillCategorySelect(select,all=false) {
  select.replaceChildren();
  if (all) select.add(new Option('Todas as categorias',''));
  for (const [id,name] of Object.entries(gameCategories)) select.add(new Option(name,id));
}
