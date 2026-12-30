const identity=require('../lib/identity')
const pages=['inicio','servicos','produtos','portfolio','empresa','incontrol','remote-order','contato','privacidade','termos','demo']
const channels=['instagram','google','facebook','whatsapp','discord','bing','youtube','tiktok','direto','interno','outro']
const day=i=>new Date(Date.now()-86400000*i).toISOString().slice(0,10)
module.exports=async function visitas(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex')
 const deny=code=>res.status(code).end()
 const {KV_REST_API_URL,KV_REST_API_TOKEN}=process.env
 // Use a URL e o token da mesma integração, sem misturar bancos.
 const native=KV_REST_API_URL!==undefined||KV_REST_API_TOKEN!==undefined
 const url=native?KV_REST_API_URL:process.env.UPSTASH_REDIS_REST_URL
 const token=native?KV_REST_API_TOKEN:process.env.UPSTASH_REDIS_REST_TOKEN
 if(!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/i.test(url||'')||!token)return deny(503)
 const run=async commands=>{
  const r=await fetch(url.replace(/\/$/,'')+'/pipeline',{method:'POST',redirect:'error',signal:AbortSignal.timeout(4000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(commands)})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(!Array.isArray(data)||data.length!==commands.length||data.some(x=>x.error))throw Error()
  return data.map(x=>x.result)
 }
 try{
  if(req.method==='GET'){
   const status=await identity.authenticate(req,res)
   if(status!==200)return deny(status)
   const days=Array.from({length:30},(_,i)=>day(i))
   const reports=await run(days.map(d=>['HGETALL','in:v1:'+d]))
   const entries=[]
   reports.forEach((r,i)=>{for(let j=0;j<r.length;j+=2)entries.push([days[i],...r[j].split('|'),Number(r[j+1])])})
   return res.status(200).json(entries)
  }
  if(req.method!=='POST')return deny(405)
  if(!['https://www.insolucoesdigitais.com.br','https://insolucoesdigitais.com.br'].includes(req.headers.origin)||req.headers['sec-fetch-site']!=='same-origin')return deny(403)
  if(req.headers['content-type']!=='application/json'||Number(req.headers['content-length'])>180)return deny(400)
  if(!req.body||Object.keys(req.body).length!==2)return deny(400)
  const {page,channel}=req.body
  if(!pages.includes(page)||!channels.includes(channel))return deny(400)
  const cc=req.headers['x-vercel-ip-country']||'',region=req.headers['x-vercel-ip-country-region']||''
  const zone=cc==='BR'&&/^[A-Z]{2}$/.test(region)?'BR-'+region:/^[A-Z]{2}$/.test(cc)?cc:'ND'
  const k='in:v1:'+day(0)
  await run([['HINCRBY',k,[page,channel,zone].join('|'),1],['EXPIREAT',k,Date.parse(day(-30))/1000]])
  return deny(204)
 }catch{return deny(503)}
}
