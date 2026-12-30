;(()=>{
 const panel=document.querySelector('.hero,.flow')
 if(!panel)return
 const track=document.createElement('div')
 track.className='pin'
 panel.before(track)
 track.append(panel)
 const home=panel.matches('.hero')
 const items=[...panel.querySelectorAll(home?'.slide':'.take')]
 const buttons=[...panel.querySelectorAll('.brands button,.chapters button')]
 buttons.forEach((button,i)=>button.onclick=()=>{if(!panel.jumpToStep(i))show(i)})

 const root=document.documentElement
 const last=items.length-1
 let distance=0,offset=0,current=-1,frame=0,progress=-1
 const meter=document.createElement('span')
 meter.className='pin-progress'
 meter.setAttribute('aria-hidden','true')
 if(home)panel.append(meter)
 const ticks=panel.querySelector('.ticks')
 const layers=items.map(el=>[el.querySelector('.kinetic'),el.querySelector('.intro')])
 let visible=true
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible&&distance&&!frame)frame=requestAnimationFrame(draw)
 },{rootMargin:'160px 0px'}).observe(track)
 function show(i){
  if(i===current)return
  current=i
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  if(!home){
   panel.dataset.step=i
   items.forEach((el,j)=>{
    el.inert=i!==j
    el.classList.toggle('present',i===j)
   })
  }else panel.dispatchEvent(new CustomEvent('story-step',{detail:i}))
 }
 function draw(){
  frame=0
  if(!distance)return
  const top=track.getBoundingClientRect().top
  const fraction=Math.min(1,Math.max(0,(offset-top)/distance))
  if(progress===fraction)return
  progress=fraction
  const value=fraction*last
  // Evita alternar de cena com a oscilação de poucos pixels do touchpad.
  if(current<0||fraction===0||fraction===1||Math.abs(value-current)>.53)show(Math.round(value))
  if(!home){
   if(ticks)ticks.style.transform='rotate('+(fraction*100)+'deg)'
   return
  }
  meter.style.transform='scaleX('+fraction+')'
  const shift=value-current
  const [art,intro]=layers[current]
  if(art){
   art.style.rotate=(shift*14)+'deg'
   art.style.scale=String(1-Math.abs(shift)*.1)
   art.style.translate='0 '+(shift*-6)+'%'
  }
  if(intro)intro.style.translate='0 '+(shift*-4)+'%'

 }
 panel.jumpToStep=i=>{
  if(!distance)return false
  const y=scrollY+track.getBoundingClientRect().top-offset+distance*i/last
  window.scrollTo({top:y,behavior:'instant'})
  if(frame)cancelAnimationFrame(frame)
  draw()
  return true
 }

 function layout(){
  const prev=distance,oldOffset=offset,rect=track.getBoundingClientRect()
  const size=panel.offsetHeight
  const h=viewportHeight
  offset=Math.max(0,Math.min((h-size)/2,96))
  distance=!root.classList.contains('still')&&size<=h+1?Math.round(h*.72)*last:0
  track.style.setProperty('--hold',offset+'px')
  track.style.setProperty('--length',distance+'px')
  track.classList.toggle('running',!!distance)
  if(prev!==distance){
   progress=-1
   if(!distance){
    for(const [art,intro] of layers){
     if(art)art.style.rotate=art.style.translate=art.style.scale=''
     if(intro)intro.style.translate=''
    }
    if(ticks)ticks.style.transform=''
   }
   if(rect.bottom<=size)window.scrollBy({top:distance-prev,behavior:'instant'})
   else if(rect.top<=offset && current>=0)window.scrollBy({top:rect.top-offset+distance*(prev?Math.min(1,Math.max(0,(oldOffset-rect.top)/prev)):current/last),behavior:'instant'})
  }
  if(frame){cancelAnimationFrame(frame);frame=0}
  if(distance)draw()
  else if(current<0)show(0)
 }
 if(home)panel.addEventListener('featured',()=>{
  const index=items.findIndex(el=>!el.hidden)
  current=index
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)))
 })
 let viewportHeight=innerHeight
 show(0)
 layout()
 window.addEventListener('scroll',()=>{if(visible&&distance&&!frame)frame=requestAnimationFrame(draw)},{passive:true})
 let width=innerWidth
 window.addEventListener('resize',()=>{
  if(innerWidth===width&&matchMedia('(pointer:coarse)').matches)return
  width=innerWidth
  viewportHeight=innerHeight
  layout()
 })
 new ResizeObserver(layout).observe(panel)
 new MutationObserver(layout).observe(root,{attributes:true,attributeFilter:['class']})
 window.addEventListener('pageshow',layout)
})()
