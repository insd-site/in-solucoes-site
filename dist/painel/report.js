const get=id=>document.getElementById(id)
const official=location.protocol==='https:'&&['www.insolucoesdigitais.com.br','insolucoesdigitais.com.br'].includes(location.hostname)
const options={credentials:'same-origin',cache:'no-store',redirect:'error'}
let generation=0,timer
function reset(message){
 generation++
 clearTimeout(timer)
 get('google').replaceChildren()
 get('table').replaceChildren()
 get('clear').hidden=true
 get('access').hidden=false
 get('status').textContent=message
 get('retry').hidden=false
}
async function read(credential,attempt){
 if(attempt!==generation)return
 clearTimeout(timer)
 get('google').replaceChildren()
 get('status').textContent='Verificando sua conta…'
 try{
  const r=await fetch('/api/visitas',{...options,headers:{Authorization:'Bearer '+credential}})
  if(attempt!==generation)return
  if(r.status===403)return reset('Esta conta não tem acesso. Escolha outra conta Google.')
  if(r.status===401)return reset('Não foi possível validar o login. Entre novamente.')
  if(!r.ok)throw Error()
  const rows=await r.json()
  if(attempt!==generation)return
  const table=document.createElement('table')
  for(const [i,row] of [['Dia','Página','Canal','Região','Visualizações'],...rows].entries()){
   const tr=table.insertRow()
   row.forEach(v=>{const cell=document.createElement(i?'td':'th');cell.textContent=v;tr.append(cell)})
  }
  get('table').replaceChildren(table)
  get('status').textContent=rows.reduce((n,r)=>n+r[4],0)+' visualizações'
  get('access').hidden=true
  get('clear').hidden=false
  timer=setTimeout(()=>reset('O relatório foi fechado por segurança.'),600000)
 }catch{if(attempt===generation)reset('Relatório indisponível. Tente novamente.')}
}
async function start(){
 if(!official){get('status').textContent='O login está disponível apenas no domínio oficial da IN.';return}
 reset('Preparando acesso seguro…')
 const attempt=generation
 get('retry').hidden=true
 try{
  const r=await fetch('/api/google',options)
  if(!r.ok)throw Error()
  const {clientId,nonce}=await r.json()
  if(!window.google?.accounts?.id)await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='https://accounts.google.com/gsi/client'
   script.onload=resolve
   script.onerror=reject
   document.head.append(script)
  })
  if(attempt!==generation)return
  google.accounts.id.initialize({client_id:clientId,nonce,auto_select:false,callback:result=>read(result.credential,attempt)})
  google.accounts.id.renderButton(get('google'),{theme:'filled_black',size:'large',locale:'pt-BR',text:'signin_with'})
  get('status').textContent=''
  timer=setTimeout(()=>reset('Tempo de login esgotado. Tente novamente.'),300000)
 }catch{if(attempt===generation)reset('Login Google indisponível. Confira a configuração e a conexão.')}
}
get('clear').onclick=()=>reset('Relatório fechado.')
get('retry').onclick=start
addEventListener('pagehide',()=>reset('Relatório fechado.'))
start()
