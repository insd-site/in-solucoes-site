const {config,challenge}=require('../lib/identity')
module.exports=(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex')
 if(req.method!=='GET')return res.status(405).end()
 if(req.headers['sec-fetch-site']!=='same-origin')return res.status(403).end()
 const c=config()
 if(!c)return res.status(503).end()
 return res.status(200).json({clientId:c.id,nonce:challenge(res)})
}
