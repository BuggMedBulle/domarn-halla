const RULES = 'https://swehockey.se/domare/information/ladda-ned-regelboken/';
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST')return res.status(405).json({error:'Endast POST stöds.'});
  if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:'AI-tjänsten behöver en OPENAI_API_KEY i Vercel.'});
  try {
    const {question='',images=[]}=req.body||{};
    if(typeof question!=='string'||question.length>5000||!Array.isArray(images)||images.length>5)return res.status(400).json({error:'Ogiltig fråga eller för många bilder.'});
    if(!question.trim()&&!images.length)return res.status(400).json({error:'Skriv en fråga eller bifoga en bild.'});
    const content=[{type:'input_text',text:question.trim()||'Analysera denna hockeysituation. Beskriv vad som faktiskt syns och vad som inte kan avgöras.'}];
    for(const image of images) {
      if(typeof image!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))return res.status(400).json({error:'Ogiltigt bildformat.'});
      content.push({type:'input_image',image_url:image,detail:'auto'});
    }
    if(JSON.stringify(content).length>9_000_000)return res.status(413).json({error:'Bilderna är för stora.'});
    const tools=[{type:'web_search'}];
    if(process.env.OPENAI_VECTOR_STORE_ID)tools.unshift({type:'file_search',vector_store_ids:[process.env.OPENAI_VECTOR_STORE_ID],max_num_results:5});
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),55000);
    let response;
    try {
      response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({
        model:process.env.OPENAI_MODEL||'gpt-4.1-mini',store:false,max_output_tokens:1300,tools,
        instructions:'Du är Domarn, hallå?, en saklig, neutral expert på svensk ishockey, särskilt SHL. Svara på svenska. Sök i officiella aktuella spelregler hos Svenska Ishockeyförbundet ('+RULES+') och använd i första hand uppladdade regeldokument om file_search finns. Tillämplig säsong: 2026/27 om inget annat anges. Presentera bedömning, regelstöd, analys och osäkerhet. Skilj på bildens faktiska innehåll, användarens beskrivning och sådant som inte kan fastställas. En bild räcker sällan för att avgöra hela ett händelseförlopp. Ge aldrig ett obekräftat regelnummer som om det vore verifierat. Hitta inte på källor eller citat. Var tydlig med att tjänsten inte är officiell.',
        input:[{role:'user',content}]
      })});
    }finally{clearTimeout(timer)}
    const data=await response.json();
    if(!response.ok){console.error('OpenAI API status',response.status,data?.error?.code);return res.status(502).json({error:'Kunde inte få svar från AI-tjänsten. Försök igen.'})}
    const parts=(data.output||[]).filter(i=>i.type==='message').flatMap(i=>i.content||[]);
    const answer=parts.filter(p=>p.type==='output_text').map(p=>p.text).join('\n').trim();
    const sources=[...new Map(parts.flatMap(p=>p.annotations||[]).filter(a=>a.type==='url_citation'&&/^https:\/\//.test(a.url)).map(a=>[a.url,{url:a.url,title:a.title||a.url}])).values()];
    return res.status(200).json({answer:answer||'Inget svar kunde genereras.',sources});
  }catch(e){console.error('Analysis error',e?.name);return res.status(500).json({error:'Något gick fel. Försök igen.'})}
}