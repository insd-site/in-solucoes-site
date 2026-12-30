import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const store=new Map()
function page({blocked=false,gpc=false,dnt='0',host='www.insolucoesdigitais.com.br'}={}){
 const buttons=['no','yes'].map(choice=>({dataset:{choice},focus(){}}))
 const prefs={}, box={querySelectorAll:()=>buttons,querySelector:()=>buttons[0]}
 const events={},calls=[]
 const context=vm.createContext({
  document:{querySelectorAll:()=>[],getElementById:id=>id==='cookies'?prefs:box,currentScript:{dataset:{page:'termos'}}},
  window:{addEventListener:(k,v)=>events[k]=v,dispatchEvent:e=>events[e.type]()},
  localStorage:{getItem:k=>{if(blocked)throw Error();return store.get(k)},setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  navigator:{globalPrivacyControl:gpc,doNotTrack:dnt},location:{hostname:host,search:'?utm_source=discord&email=private'},
  URL,URLSearchParams,Event,fetch:async(url,o)=>calls.push([url,JSON.parse(o.body)])
 })
 for(const name of ['studio','visitas'])vm.runInContext(readFileSync('dist/'+name+'.js','utf8'),context)
 return {calls,box,prefs,accept:()=>buttons[1].onclick(),reject:()=>buttons[0].onclick()}
}
let a=page()
assert.equal(a.calls.length,0)
a.reject()
a=page()
assert.equal(a.calls.length,0)
a.prefs.onclick()
assert.equal(a.box.hidden,false)
a.accept()
assert.deepEqual(a.calls,[['/api/visitas',{page:'termos',channel:'discord'}]])
for(const opts of [{blocked:true},{gpc:true},{dnt:'1'},{host:'preview.local'}])assert.equal(page(opts).calls.length,0)
a.reject()
assert.equal(page().calls.length,0)
a=page()
a.accept()
store.set('in.until',Date.now()-1)
a=page()
assert.equal(a.box.hidden,false)
assert.equal(a.calls.length,0)
console.log('Consentimento OK')
