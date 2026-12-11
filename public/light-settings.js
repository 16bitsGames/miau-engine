export const lightTypes={point:'Pontual · lâmpada',spot:'Direcional · refletor'};
export const lightFields={
  color:{label:'Cor da luz local',value:'#ffd79d'},
  intensity:{label:'Intensidade da luz local',value:30,min:.1,max:120,step:.1},
  range:{label:'Alcance da luz local',value:8,min:1,max:30,step:.1},
  angle:{label:'Abertura do feixe (°)',value:65,min:10,max:140,step:1},
  height:{label:'Altura da luz',value:.6,min:-8,max:12,step:.1}
};
export const defaultPointLight={type:'point',...Object.fromEntries(Object.entries(lightFields).map(([key,{value}])=>[key,value]))};
