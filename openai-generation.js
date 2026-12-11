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
    if(response.status===401)return {error:'A chave da OpenAI é inválida. Confira OPENAI_API_KEY no .env e reinicie.'};
    if(response.status===403 || response.status===404)return {error:'A conta ou o projeto da OpenAI não tem acesso ao modelo configurado.'};
    if(response.status===429)return {error:code==='insufficient_quota'?
      'O projeto da OpenAI está sem saldo ou atingiu a cota de cobrança. Confira o painel da API.':
      'O limite de requisições da OpenAI foi atingido. Aguarde e tente de novo.'};
    return {error:'A OpenAI recusou a geração. Confira o modelo configurado e tente de novo.'};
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
    return {error:'A OpenAI não pôde atender a esse pedido. Tente outra descrição.'};
  }
  if(data.status!=='completed')return {error:'A OpenAI não concluiu a geração.'};
  const output=content.filter(part=>part.type==='output_text').map(part=>part.text).join('');
  return {data:JSON.parse(output)};
}
