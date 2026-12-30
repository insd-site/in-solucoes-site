;(()=>{
 const page=document.currentScript.dataset.page
 let sent=false
 function count(){
  if(sent||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||!['www.insolucoesdigitais.com.br','insolucoesdigitais.com.br'].includes(location.hostname))return
  try{const until=Number(localStorage.getItem('in.until'));if(!(until>Date.now() && until<=Date.now()+180*86400000))return;if(localStorage.getItem('in.metrics')!=='yes')return}catch{return}
  let channel='direto'
  const ref=document.referrer?new URL(document.referrer).hostname:''
  const src=new URLSearchParams(location.search).get('utm_source')?.toLowerCase()
  const known=['instagram','google','facebook','whatsapp','discord','bing','youtube','tiktok']
  if(known.includes(src))channel=src
  else if(ref)channel=ref===location.hostname?'interno':known.find(n=>ref.split('.').includes(n))||'outro'
  sent=true
  fetch('/api/visitas',{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({page,channel}),keepalive:true}).catch(()=>{})
 }
 window.addEventListener('in:count',count)
 count()
})()
