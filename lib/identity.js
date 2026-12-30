const {randomBytes}=require('node:crypto')
let keys
function config(){
 const id=process.env.GOOGLE_CLIENT_ID||''
 const emails=(process.env.IN_GOOGLE_EMAILS||'').split(',').map(x=>x.trim().toLowerCase())
 if(!/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(id)||emails.length!==2||new Set(emails).size!==2||!emails.every(x=>/^[a-z0-9._+-]+@gmail\.com$/.test(x)))return null
 return {id,emails}
}
const name='__Host-in_login'
function challenge(res){
 const nonce=randomBytes(32).toString('base64url')
 res.setHeader('Set-Cookie',name+'='+nonce+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=300')
 return nonce
}
async function authenticate(req,res,verifyKey){
 const token=/^Bearer ([a-zA-Z0-9._-]{100,6000})$/.exec(req.headers.authorization||'')?.[1]
 const nonce=(req.headers.cookie||'').split(/;\s*/).find(s=>s.startsWith(name+'='))?.slice(name.length+1)
 if(!token||!nonce||!/^[\w-]{43}$/.test(nonce)||req.headers['sec-fetch-site']!=='same-origin')return 401
 const settings=config()
 if(!settings)return 503
 res.setHeader('Set-Cookie',name+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0')
 try{
  const {jwtVerify,createRemoteJWKSet}=await import('jose')
  keys ??= createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'),{timeoutDuration:4500})
  const {payload:p}=await jwtVerify(token,verifyKey ?? keys,{
   algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],audience:settings.id,
   requiredClaims:['sub','nonce','iat','exp','email','email_verified'],maxTokenAge:'5m',clockTolerance:5
  })
  if(!p.sub||p.nonce!==nonce||p.aud!==settings.id||(p.azp&&p.azp!==settings.id))return 401
  if(p.email_verified!==true||typeof p.email!=='string'||!settings.emails.includes(p.email.toLowerCase()))return 403
  return 200
 }catch{return 401}
}
module.exports={config,challenge,authenticate}
