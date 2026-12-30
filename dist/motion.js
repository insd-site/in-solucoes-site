/* Efeitos locais, independentes da navegação e do formulário. */
;(()=>{
 const root=document.documentElement
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const pause=document.querySelector('.freeze')
 const mobile=matchMedia('(max-width:760px)')
 const fine=matchMedia('(hover:hover) and (pointer:fine)')
 const all=q=>Array.from(document.querySelectorAll(q))
 let quiet=false
 try{quiet=localStorage.getItem('in.motion')==='off'}catch{}
 const enabled=()=>!quiet&&!reduced.matches
 const effects=[]
 const compact=()=>mobile.matches||matchMediaCoarse.matches
 const matchMediaCoarse=matchMedia('(pointer:coarse)')
 let scrolling=false,idleTimer
 // Congela apenas a decoração durante o gesto. A história continua seguindo a página.
 window.addEventListener('scroll',()=>{
  if(!scrolling){
   scrolling=true
   effects.forEach(e=>e.pause())
  }
  clearTimeout(idleTimer)
  idleTimer=setTimeout(()=>{scrolling=false;effects.forEach(e=>e.resume())},125)
 },{passive:true})
 function sync(){
  root.classList.toggle('still',!enabled())
  if(pause){
   pause.setAttribute('aria-pressed',String(quiet))
   pause.title=quiet?'Ativar efeitos':'Pausar efeitos'
   pause.setAttribute('aria-label',pause.title)
   pause.querySelector('path').setAttribute('d',quiet?'M7 4l13 8-13 8z':'M6 5h4v14H6zM14 5h4v14h-4z')
  }
  effects.forEach(e=>e.sync())
 }
 if(pause)pause.onclick=()=>{
  quiet=!quiet
  try{localStorage.setItem('in.motion',quiet?'off':'on')}catch{}
  sync()
 }
 reduced.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 sync()
 if(!('IntersectionObserver' in window))return
 const appear=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   appear.unobserve(e.target)
   if(enabled())e.target.classList.add('arrive')
  }
 },{rootMargin:'0px 0px -2% 0px'})
 all('.band .split>div,.about .split>div,.projects a,.showcase a,.contact .row,.catalog h1,.policy h2').forEach((el,i)=>{
  el.style.setProperty('--delay',i%2?'.075s':'0s')
  appear.observe(el)
 })
 all('.panel,.showcase a,.kinetic').forEach(el=>{
  el.addEventListener('pointermove',e=>{
   if(!fine.matches||!enabled())return
   const rect=el.getBoundingClientRect()
   const inset=el.classList.contains('kinetic')?.16:0
   el.style.setProperty('--px',(e.clientX-rect.left+rect.width*inset)+'px')
   el.style.setProperty('--py',(e.clientY-rect.top+rect.height*inset)+'px')
  },{passive:true})
  el.addEventListener('pointerleave',()=>el.style.removeProperty('--px'))
 })
 // Os pontos giram num plano inclinado no espaço. A metade traseira desaparece atrás da peça.
 for(const box of all('.kinetic')){
  const canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d')
  if(!ctx)continue
  const theme=box.closest('[data-color]').dataset.color
  const tint={stack:'88,174,255',relay:'255,120,64',violet:'175,113,255'}[theme]
  const rgb=(a)=>'rgba('+tint+','+a+')'
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=64
  const brush=sprite.getContext('2d'),glow=brush.createRadialGradient(32,32,0,32,32,32)
  glow.addColorStop(0,'white');glow.addColorStop(.09,'#ffffffee')
  glow.addColorStop(.21,rgb(.87));glow.addColorStop(.5,rgb(.21));glow.addColorStop(1,rgb(0))
  brush.fillStyle=glow;brush.fillRect(0,0,64,64)
  const TAU=Math.PI*2
  const dust=Array.from({length:210},()=>[Math.random()*TAU,Math.random(),Math.random(),Math.random()])
  let visible=false,frame=0,last=0,t=0,x=0,y=0,tx=0,ty=0,energy=0
  function fit(){
   const size=Math.min(compact()?600:900,Math.round(canvas.clientWidth*Math.min(1.4,devicePixelRatio)))
   if(!size||size===canvas.width)return
   canvas.width=canvas.height=size
   ctx.setTransform(size/720,0,0,size/720,size/2,size/2)
  }
  const active=()=>visible&&enabled()&&!document.hidden&&!box.closest('[hidden]')
  function schedule(){
   if(active()){
    fit()
    if(!scrolling&&!frame){last=0;frame=requestAnimationFrame(draw)}
   }else{
    cancelAnimationFrame(frame);frame=0
    ctx.clearRect(-360,-360,720,720)
   }
  }
  effects.push({sync:schedule,pause(){cancelAnimationFrame(frame);frame=0},resume(){if(active())schedule()}})
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(box)
  if('ResizeObserver' in window)new ResizeObserver(fit).observe(box)
  else window.addEventListener('resize',fit)
  box.addEventListener('pointermove',e=>{
   const rect=box.getBoundingClientRect()
   tx=(e.clientX-rect.left)/rect.width-.5
   ty=(e.clientY-rect.top)/rect.height-.5
  },{passive:true})
  const restore=()=>{tx=ty=0}
  box.addEventListener('pointerleave',restore)
  box.addEventListener('pointercancel',restore)
  box.addEventListener('pointerdown',()=>{energy=1},{passive:true})
  box.closest('.hero')?.addEventListener('featured',()=>{energy=.85;restore();schedule()})
  function draw(now){
   frame=0
   if(!active())return
   frame=requestAnimationFrame(draw)
   if(last&&now-last<(compact()?40:30))return
   const dt=last?Math.min(.06,(now-last)/1000):.016
   last=now;t+=dt*(1+energy*3)
   energy*=Math.exp(-dt*2.7)
   x+=(tx-x)*(1-Math.exp(-dt*5));y+=(ty-y)*(1-Math.exp(-dt*5))
   const c=ctx
   c.clearRect(-360,-360,720,720)
   c.save()
   c.globalCompositeOperation='lighter'
   c.translate(12*x,12*y)
   c.rotate((theme==='stack'?-.35:theme==='relay'?.44:.52)+.11*Math.sin(t*.45)+x*.37)
   const pitch=.41+.08*Math.cos(t*.36)+y*.45
   function point(a,r,h=0){
    const z=Math.sin(a),p=1+z*.087
    return [Math.cos(a)*r*p,(z*r*pitch+h)*p,z]
   }
   function star(X,Y,size,alpha){
    c.globalAlpha=Math.min(1,alpha)
    c.drawImage(sprite,X-size/2,Y-size/2,size,size)
   }
   for(let j=0;j<3;j++){
    const radius=291+j*10+energy*18
    const offset=9*(j-1)
    c.lineWidth=j===1?1:.65
    c.globalAlpha=1
    const grad=c.createLinearGradient(-radius,0,radius,0)
    const a=j===1?.67:.23
    grad.addColorStop(0,rgb(a*.84));grad.addColorStop(.45,rgb(a*.24));grad.addColorStop(1,rgb(a))
    c.strokeStyle=grad
    c.beginPath()
    for(let i=-12;i<=84;i++){
     const [X,Y]=point(i*Math.PI/72,radius,offset)
     c.lineTo(X,Y)
    }
    c.stroke()
   }
   for(let i=0,n=compact()?68:132;i<n;i++){
    const [a,r,v,h]=dust[i]
    const angle=a+t*(.09+.16*v)
    const [X,Y,Z]=point(angle,262+r*68+energy*r*50,(h-.5)*(v>.65?220:50))
    if(Z<0&&Math.abs(X)<220)continue
    const opacity=(.23+.55*v)*(.7+.3*Math.cos(a*21+t*1.8))
    if(i%10===0)star(X,Y,7+r*5,opacity)
    else{c.globalAlpha=opacity;c.fillStyle=i%3?'#fff':rgb(1);c.fillRect(X,Y,1.1+v,1.1+v)}
   }
   for(let k=0;k<2;k++){
    const a=t*.68+.42+Math.PI*k
    for(let i=34;i>=0;i-=2){
     const [X,Y,Z]=point(a-i*.022,301+18*energy)
     const opacity=Math.min(1,Math.max(0,(Z+.44)*3))*(1-i/35)**2
     if(opacity<=0)continue
     star(X,Y,i===0?36:11,i===0?opacity:.58*opacity)
     if(!i){star(X,Y,84,opacity*.42);c.fillStyle='#fff';c.globalAlpha=opacity;c.fillRect(X-14,Y-.5,28,1)}
    }
   }
   c.restore()
  }
 }
 // Fecho em fios de luz. O desenho só roda enquanto a faixa está visível.
 all('.contact').forEach(section=>{
  const surface=document.createElement('canvas')
  const ctx=surface.getContext('2d')
  if(!ctx)return
  surface.setAttribute('aria-hidden','true')
  section.prepend(surface)
  let visible=false,frame=0,last=0,t=0,x=.67,y=.5,tx=x,ty=y,pulse=0
  const update=e=>{
   const r=section.getBoundingClientRect()
   tx=(e.clientX-r.left)/r.width
   ty=(e.clientY-r.top)/r.height
  }
  section.addEventListener('pointermove',update)
  section.addEventListener('pointerdown',e=>{update(e);pulse=1})
  section.addEventListener('pointerleave',()=>{tx=.67;ty=.5})
  const samples=new Float32Array(101)
  function paint(){
   const w=surface.width,h=surface.height
   ctx.clearRect(0,0,w,h)
   ctx.save()
   ctx.scale(w/1200,h/440)
   ctx.globalCompositeOperation='lighter'
   const grad=ctx.createLinearGradient(0,0,1200,0)
   ;['#8152ff','#d898ff','#5824fa','#8957ff','#d4baff','#624fff'].forEach((c,i)=>grad.addColorStop(i/5,c))
   ctx.strokeStyle=grad
   const n=compact()?24:44, steps=compact()?54:96
   for(let i=0;i<=steps;i++){
    const dist=i/steps-x
    samples[i]=Math.exp(-dist*dist*27)*((y-.5)*175-50*pulse)
   }
   for(let j=0;j<=n;j++){
    const k=j/n-.5
    ctx.beginPath()
    for(let i=0;i<=steps;i++){
     const u=i/steps,a=u*6.7+t*.8
     const wave=308+86*Math.sin(a+k*1.7)+42*Math.cos(10*u-t*.54+k*2)
     const twist=k*(110*Math.cos(a*1.42-t)+60)
     const peak=samples[i]
     ctx.lineTo(u*1200,wave+twist+peak)
    }
    ctx.globalAlpha=.23+.45*Math.pow(Math.cos(k*3.14),4)
    ctx.lineWidth=j%12?1:1.8
    ctx.stroke()
    if(j%5===0){ctx.globalAlpha=.035;ctx.lineWidth=24;ctx.stroke()}
   }
   ctx.restore()
  }
  function tick(now){
   frame=requestAnimationFrame(tick)
   const delta=now-last
   if(delta<(compact()?48:32))return
   last=now;t+=Math.min(delta,70)/1000
   x+=(tx-x)*.1;y+=(ty-y)*.1;pulse*=.93
   paint()
  }
  function refresh(){
   cancelAnimationFrame(frame);frame=0
   if(!visible||document.hidden)return
   const width=surface.clientWidth,height=surface.clientHeight
   const ratio=Math.min(devicePixelRatio||1,compact()?1.1:1.25,(compact()?760:1400)/Math.max(1,width))
   const w=Math.round(width*ratio),h=Math.round(height*ratio)
   if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
   if(enabled()){if(!scrolling)frame=requestAnimationFrame(tick)}
   else{t=0;x=.67;y=.5;pulse=0;paint()}
  }
  effects.push({sync:refresh,pause(){cancelAnimationFrame(frame);frame=0},resume(){if(visible&&enabled())refresh()}})
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(section)
  if(window.ResizeObserver)new ResizeObserver(refresh).observe(section)
  else window.addEventListener('resize',refresh)
 })
 all('.founder').forEach(photo=>{
  const orbit=document.createElement('div')
  orbit.className='halo'
  photo.before(orbit);orbit.append(photo)
  appear.observe(orbit)
 })
 all('.about h2 em').forEach(word=>appear.observe(word))
 all('.product .panel').forEach(card=>{
  const light=document.createElement('span')
  light.className='beacon'
  light.setAttribute('aria-hidden','true')
  card.append(light)
 })
})()
