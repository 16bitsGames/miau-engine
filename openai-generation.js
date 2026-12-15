export const defaultOpenAIModel='gpt-6-luna';
export const generationOutputLimit=1800;

export async function requestOpenAIModel({key,model,instructions,prompt,schema}){
  const response=await fetch('https://api.openai.com/v1/responses',{
    method:'POST',
    signal:AbortSignal.timeout(45000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({
      model,
      instructions,
      input:prompt,
      store:false,
      reasoning:{effort:'none'},
      max_output_tokens:generationOutputLimit,
      text:{verbosity:'low',format:{type:'json_schema',name:'item_3d',strict:true,schema}}
    })
  });
  if(!response.ok){
    const detail=await response.json().catch(()=>null);
    const code=detail?.error?.code;
    console.error('OpenAI geração',{status:response.status,code,requestId:response.headers.get('x-request-id')});
    if(response.status===401)return {error:'A geração de itens está indisponível. Tente novamente mais tarde.'};
    if(response.status===403 || response.status===404)return {error:'A geração de itens está indisponível. Tente novamente mais tarde.'};
    if(response.status===429)return {error:code==='insufficient_quota'?
      'A geração de itens está indisponível. Tente novamente mais tarde.':
      'O limite de solicitações foi atingido. Aguarde e tente de novo.'};
    return {error:'A geração de itens está indisponível. Tente novamente mais tarde.'};
  }
  const data=await response.json();
  if(data.usage){
    const {input_tokens:input,output_tokens:output,output_tokens_details:details}=data.usage;
    console.info('OpenAI geração',{model,input,output,reasoning:details?.reasoning_tokens});
  }
  if(data.status==='incomplete' && data.incomplete_details?.reason==='max_output_tokens'){
    return {error:'O modelo atingiu o limite de saída. Peça uma versão mais simples e acrescente detalhes no editor.'};
  }
  const content=(data.output ?? []).filter(item=>item.type==='message').flatMap(item=>item.content ?? []);
  if(content.some(part=>part.type==='refusal')){
    return {error:'Não foi possível gerar esse item. Tente outra descrição.'};
  }
  if(data.status!=='completed')return {error:'A geração não foi concluída.'};
  const output=content.filter(part=>part.type==='output_text').map(part=>part.text).join('');
  return {data:JSON.parse(output)};
}
