import assert from 'node:assert/strict'
import handler from '../api/visitas.js'
import {handleDemo,events} from '../dist/produtos/incontrol/demo/local.js'
import {generateKeyPair,SignJWT,exportJWK} from 'jose'
import google from '../api/google.js'
const {data:{token}}=await handleDemo('POST','/auth/login','',{login:'demo',password:'demo'})
const auth='Bearer '+token
const confirm=()=>handleDemo('POST','/operations',auth,{action:'sale_confirm',payload:{id:'v1',reason:''},operation_id:'teste1'})
const data=async k=>(await handleDemo('GET','/store/'+k,auth)).data
assert.equal((await data('sales'))[0].status,'PENDENTE')
assert.equal((await confirm()).status,200)
assert.equal((await confirm()).status,200)
assert.equal(events.length,3)
assert.equal((await data('inventario')).chests['2'].items.pecas,39)
assert.equal((await data('sales'))[0].status,'CONFIRMADA')
console.log('Demo OK')
const mock=async(method,headers={},body={})=>{
 const response={setHeader(){},status(n){this.code=n;return this},end(){},json(rows){this.rows=rows}}
 await handler({method,headers,body},response)
 return response
}
delete process.env.KV_REST_API_URL
delete process.env.KV_REST_API_TOKEN
delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.GOOGLE_CLIENT_ID
delete process.env.IN_GOOGLE_EMAILS
assert.equal((await mock('GET')).code,503)
const key='old-test'
Object.assign(process.env,{UPSTASH_REDIS_REST_URL:'https://example.upstash.io',UPSTASH_REDIS_REST_TOKEN:'fake',IN_REPORT_KEY:key})
const h={origin:'https://www.insolucoesdigitais.com.br','sec-fetch-site':'same-origin','content-type':'application/json','x-vercel-ip-country':'BR','x-vercel-ip-country-region':'BA'}
let writes=0
globalThis.fetch=async(url,{body})=>{
 const lines=JSON.parse(body)
 if(lines[0][0]==='HINCRBY'){writes++;assert.equal(lines[0][2],'portfolio|instagram|BR-BA');assert.equal(lines[1][0],'EXPIREAT')}
 return {ok:true,json:async()=>lines.map((c,i)=>({result:c[0]==='HGETALL'&&!i?['portfolio|instagram|BR-BA','1']:[]}))}
}
assert.equal((await mock('GET')).code,401)
assert.equal((await mock('POST')).code,403)
assert.equal((await mock('POST',h,{page:'unknown',channel:'instagram'})).code,400)
assert.equal((await mock('POST',h,{page:'portfolio',channel:'instagram'})).code,204)
assert.equal(writes,1)
assert.equal((await mock('GET',{authorization:'Bearer '+key})).code,401)
process.env.KV_REST_API_URL='https://native.upstash.io'
assert.equal((await mock('GET')).code,503)
process.env.KV_REST_API_TOKEN='native-test'
assert.equal((await mock('POST',h,{page:'portfolio',channel:'instagram'})).code,204)
assert.equal(writes,2)
const id='123-abc.apps.googleusercontent.com'
const users=['first@gmail.com','second@gmail.com']
process.env.GOOGLE_CLIENT_ID=id
process.env.IN_GOOGLE_EMAILS=users.join(',')
const response={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},json(v){this.data=v},end(){}}
google({method:'GET',headers:h},response)
assert.equal(response.code,200)
assert.deepEqual(Object.keys(response.data),['clientId','nonce'])
const cookie=response['Set-Cookie'].split(';')[0]
const {privateKey,publicKey}=await generateKeyPair('RS256')
const jwk={...await exportJWK(publicKey),kid:'abc',alg:'RS256'}
const redis=globalThis.fetch
globalThis.fetch=async(url,options)=>String(url)==='https://www.googleapis.com/oauth2/v3/certs'?Response.json({keys:[jwk]}):redis(url,options)
async function check(email,extra={}){
 const jwt=await new SignJWT({nonce:response.data.nonce,aud:id,iss:'https://accounts.google.com',email,email_verified:true,sub:'123',exp:Math.floor(Date.now()/1000)+120,...extra}).setIssuedAt().setProtectedHeader({kid:'abc',alg:'RS256'}).sign(privateKey)
 return mock('GET',{...h,cookie,authorization:'Bearer '+jwt})
}
for(const user of users){
 const result=await check(user)
 assert.equal(result.code,200)
 assert.deepEqual(result.rows[0].slice(1),['portfolio','instagram','BR-BA',1])
}
assert.equal((await check('third@gmail.com')).code,403)
assert.equal((await check(users[0],{email_verified:false})).code,403)
for(const extra of [{aud:'other'},{nonce:'other'},{iss:'other'},{exp:1}])assert.equal((await check(users[0],extra)).code,401)
console.log('Google e Redis simulados OK')
