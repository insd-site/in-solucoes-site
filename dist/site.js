'use strict'
const $=q=>document.querySelector(q)
const menu=$('.menu'),nav=$('nav')
function expand(open){
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  if(open) nav.querySelector('a').focus({preventScroll:true})
}
menu.onclick=()=>expand(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))expand(false)})
document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&!nav.contains(e.target))expand(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open')){expand(false);menu.focus()}
})
document.querySelectorAll('[data-service],a[href="#instalar"]').forEach(a=>a.onclick=()=>{
  $(a.hash).open=true
})
const hero=$('.hero')
if(hero){
 const slides=[...hero.querySelectorAll('.slide')]
 const controls=$('.switch')
 controls.hidden=false
 let index=0,start
 hero.addEventListener('story-step',e=>{if(index!==e.detail)change(e.detail-index,true)})
 function change(delta,scrolling=false){
   if(!scrolling && hero.jumpToStep?.((index+slides.length+delta)%slides.length))return
   if(!scrolling&&!document.documentElement.classList.contains('still')){
     hero.querySelector('.echo')?.remove()
     const old=slides[index], copy=old.cloneNode(true)
     copy.classList.add('echo')
     copy.inert=true
     copy.setAttribute('aria-hidden','true')
     copy.style.top=old.offsetTop+'px'
     hero.append(copy)
     const exit=copy.animate([{opacity:1},{opacity:0,transform:'translateX('+(delta>0?-32:32)+'px)'}],{duration:290,easing:'ease-out'})
     exit.onfinish=()=>copy.remove()
   }
   if(scrolling)hero.querySelector('.echo')?.remove()
   hero.dataset.direction=delta>0?"next":"prev"
   slides[index].hidden=true
   index=(index+slides.length+delta)%slides.length
   const active=slides[index]
   active.hidden=false
   hero.dataset.color=active.dataset.color
   $('.meter span').textContent='0'+(index+1)
   $('.meter').setAttribute('aria-label',active.querySelector('.tag').textContent+', '+(index+1)+' de 3')
   $('.meter i').dataset.pos=index
   hero.dispatchEvent(new Event('featured'))
 }
 controls.querySelectorAll('button:not(.freeze)').forEach((btn,i)=>btn.onclick=()=>change(i?1:-1))
 controls.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowLeft'?-1:1)}
 }
 hero.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
 hero.addEventListener('touchend',e=>{
  if(!start)return
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
  if(Math.abs(dx)>60&&Math.abs(dy)<Math.abs(dx)*.55)change(dx>0?-1:1)
  start=null
 },{passive:true})
}
const devices=$('#platforms')
if(devices){
 const steps=[
  ['Abra o InControl no Chrome.','Toque no menu de três pontos e escolha Adicionar à tela inicial.','Escolha Instalar ou criar um atalho e confirme.'],
  ['Abra o InControl no Safari.','Toque em Compartilhar e selecione Adicionar à Tela de Início.','Se aparecer a opção Abrir como App da Web, ative e toque em Adicionar.'],
  ['Abra o InControl pelo Chrome ou Edge.','Procure a opção de instalar o site como aplicativo na barra de endereço ou no menu do navegador.','Confirme a instalação e abra o InControl pelo atalho.']
 ]
 const options=devices.querySelectorAll('button')
 function showSteps(i){
   options.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
   devices.querySelector('ol').replaceChildren(...steps[i].map(text=>{const li=document.createElement('li');li.textContent=text;return li}))
 }
 devices.nextElementSibling.hidden=true
 devices.hidden=false
 options.forEach((b,i)=>b.onclick=()=>showSteps(i))
 showSteps(/iPhone|iPad/i.test(navigator.userAgent)?1:/Android/i.test(navigator.userAgent)?0:2)
}
const form=$('#brief')
if(form){
 const review=$('#review'),fields=form.elements
 const key=new URLSearchParams(location.search).get('tipo')
 const option=Array.from(fields.tipo.options).find(o=>o.dataset.topic===key)
 if(option)fields.tipo.value=option.value
 for(const el of [fields.nome,fields.texto])el.oninput=()=>el.setCustomValidity('')
 form.onsubmit=e=>{
  e.preventDefault()
  for(const el of [fields.nome,fields.texto]){
   if(!el.value.trim()){el.setCustomValidity('Preencha este campo.');el.reportValidity();return}
  }
  const message=['Olá, IN! Meu nome é '+fields.nome.value.trim()+'.','Tenho interesse em '+fields.tipo.value+'.','',fields.texto.value.trim()].join('\n')
  review.querySelector('p').textContent=message
  review.querySelector('a').href='https://wa.me/5573999523614?text='+encodeURIComponent(message)
  review.querySelector('small').textContent=''
  form.hidden=true
  review.hidden=false
  review.querySelector('h2').focus()
 }
 $('#edit').onclick=()=>{review.hidden=true;form.hidden=false;fields.texto.focus()}
 $('#copy').onclick=async()=>{
  const info=review.querySelector('small')
  try{await navigator.clipboard.writeText(review.querySelector('p').textContent);info.textContent='Mensagem copiada.'}
  catch{info.textContent='Selecione a mensagem acima para copiar manualmente.'}
 }
}
const run=document.querySelector('#run')
if(run)run.onclick=()=>{
 const status=document.querySelector('.remote .item')
 run.disabled=true
 status.textContent='Comando recebido'
 setTimeout(()=>status.textContent='Gerando relatório…',700)
 setTimeout(()=>{
  status.textContent='Simulação concluída · 12 vendas no relatório'
  run.textContent='Repetir simulação'
  run.disabled=false
 },1900)
}
