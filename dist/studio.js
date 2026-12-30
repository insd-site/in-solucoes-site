;(()=>{
 document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
  const selected=document.getElementById(btn.dataset.pick)
  document.querySelectorAll('#servicos details').forEach(row=>row.open=row===selected)
  selected.querySelector('summary').focus({preventScroll:true})
  selected.scrollIntoView({block:'center'})
 })
 const box=document.getElementById('consent')
 const prefs=document.getElementById('cookies')
 prefs.onclick=()=>{box.hidden=false;box.querySelector('button').focus()}
 box.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
  try{localStorage.removeItem('in.metrics');localStorage.setItem('in.until',String(Date.now()+180*86400000));localStorage.setItem('in.metrics',btn.dataset.choice)}catch{}
  box.hidden=true
  if(btn.dataset.choice==='yes')window.dispatchEvent(new Event('in:count'))
 })
 try{const until=Number(localStorage.getItem('in.until'))
 if(!(until>Date.now() && until<=Date.now()+180*86400000)){
   localStorage.removeItem('in.metrics')
   localStorage.removeItem('in.until')
 }
 box.hidden=['yes','no'].includes(localStorage.getItem('in.metrics'))}catch{box.hidden=false}
})()
