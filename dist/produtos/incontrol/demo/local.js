// Explicitly fictional, in-memory demo. No requests to the production API.

import v2 from "./v2.js";
export const events=[];
const roles=[],hookStates=new Map();
import {applyOperation,applyMetaOperation,applyPersonalOperation,META_ACTIONS,PERSONAL_ACTIONS,hasStaffAccess} from "./rules.js";
const stamp=new Date().toISOString();
const baseUser={id:"1",nome:"Lia Silva",user:"lia",cargo:"Admin",grupo:"Horizonte",familia:"Horizonte",especialidade:"Coordenação",telefone:"",obs:"Conta de demonstração"};
const member={id:"2",nome:"Camila Santos",user:"camila",cargo:"User",grupo:"Horizonte",familia:"Horizonte",especialidade:"Operações"};
let users=[baseUser,member,{id:"3",nome:"Rafael Costa",cargo:"01",user:"rafael",grupo:"Horizonte",familia:"Horizonte"}];
let requests=[{id:"4",nome:"João Martins",grupo:"Horizonte",status:"pending",ts:stamp}];
const tokens=new Map(), receipts=new Map();
const actor={id:"1",nome:"Lia Silva"};
let docs={
 inventario:{last_chest_id:2,catalog:{ferro:"Ferro",madeira:"Madeira",tecido:"Tecido",pecas:"Peças"},catalog_inv:{ferro:"ferro",madeira:"madeira",tecido:"tecido",pecas:"pecas"},chests:{
 "1":{nome:"Materiais",items:{ferro:640,madeira:320,tecido:180},history:[{ts:stamp,item:"ferro",display:"Ferro",delta:40,reason:"Reposição",user:actor}]},
 "2":{nome:"Produtos",items:{pecas:45},history:[]}}},
 sd:[{id:"s1",ts:stamp,tipo:"ENTRADA",moeda:"BRL",valor:14500,desc:"Saldo inicial demonstrativo",user:actor},{id:"s2",ts:stamp,tipo:"SAÍDA",moeda:"BRL",valor:1250,desc:"Materiais",user:actor},{id:"s3",ts:stamp,tipo:"ENTRADA",moeda:"USD",valor:3000,desc:"Saldo demonstrativo",user:actor}],
 recipes:[{id:"r1",produto:"Peças",produto_key:"pecas",moeda:"BRL",custo_unit:25,materiais:[{item:"ferro",display:"Ferro",qtd_unit:2}]}],
 production:{in_progress:[],history:[]},
 sales:[{id:"v1",status:"PENDENTE",grupo:"Parceiro demo",items:[{item:"pecas",item_display:"Peças",bau:"2",qtd:6,preco_unit:80,total:480}],total:480,moeda:"BRL",ts:stamp,user:actor}],
 metas:[{id:"m1",titulo:"Reposição semanal",materiais:["Ferro","Tecido"],targets:{Ferro:100,Tecido:50},entrega:"SEXTA",cargos:"",progress:{},charge_days:[4],charge_time:"12:00",last_charge:{}}],
 avisos:[{id:"a1",titulo:"Revisão do estoque",resumo:"Conferir os registros da semana",descricao:"Aviso fictício para demonstrar o painel.",data:"24/12/2026",hora:"09:30"},{id:"a2",titulo:"Planejamento da equipe",resumo:"Metas desta semana disponíveis",descricao:"As metas de demonstração podem ser consultadas na área Equipe.",data:"24/12/2026",hora:"10:00"}],
 ausencias:[],pasta_pessoal:{"1":[{id:"n1",titulo:"Checklist semanal",categoria:"Organização",conteudo:"Revisar materiais e acompanhar as metas.",ts:stamp}],"2":[]},
 logs:[{ts:stamp,event:"notice_create",meta:{user:actor}}],
 grupos:[{nome:"Horizonte",ativo:true,expira_em:"2099-12-31"}]
};
const response=(status,data)=>({status,data});
export async function handleDemo(method,path,auth,p,query=new URLSearchParams()){
 if(path==="/public/version")return response(200,{latest_version:"2.0.0",minimum_version:"2.0.0"});
 if(path==="/health")return response(200,{status:"ok"});
 if(path==="/store/grupos")return response(200,docs.grupos);
 if(path==="/auth/login"){
   const u=p?.login==="demo"||p?.login==="1"?users[0]:p?.login==="membro"||p?.login==="2"?users.find(x=>x.id==="2"):null;
   if(!u||p?.password!=="demo")return response(401,{error:"invalid_login"});
   const t=crypto.randomUUID().replaceAll("-","").repeat(2);tokens.set(t,u.id);return response(200,{token:t,user:u});
 }
 if(path==="/auth/request"){
   if(!p?.id||!p.nome||!p.grupo)return response(400,{error:"invalid_payload"});
   if(users.some(x=>x.id===String(p.id))||requests.some(x=>x.id===String(p.id)&&x.status==="pending"))return response(409,{error:"already_exists"});
   requests.push({id:String(p.id),nome:p.nome,grupo:p.grupo,status:"pending",ts:stamp});return response(200,{ok:true});
 }
 const token=auth?.slice(7),u=users.find(x=>x.id===tokens.get(token));
 if(!u)return response(401,{error:"invalid_token"});
 const actor={...u,_permissions:v2.permissions(u,roles)};
 if(path==="/v2/context")return response(200,v2.context(u,roles));
 if(path==="/v2/status")return response(200,{ok:true,version:"2.0.0",minimum:"2.0.0",maintenance:false,discord_worker:false});
 if(path==="/v2/logs"){if(!v2.can(actor,"logs.view"))return response(403,{error:"forbidden"});return response(200,{logs:docs.logs.slice(-100).reverse(),next:null})}
 if(path==="/v2/roles"&&method==="GET"){if(!hasStaffAccess(u))return response(403,{error:"forbidden"});return response(200,{roles,catalog:v2.PERMISSIONS})}
 if(path.startsWith("/v2/")){
  if(!v2.owner(u)||String(query.get("grupo")||p?.grupo||u.grupo).toLowerCase()!=="horizonte")return response(403,{error:"forbidden"});
  try{
   if(path==="/v2/roles"&&method==="POST"){const r=v2.validateRole(p,roles),i=roles.findIndex(x=>x.id===r.id);if(i<0)roles.push(r);else roles[i]=r;return response(200,{ok:true,role:r})}
   if(method==="DELETE"&&path.startsWith("/v2/roles/")){const id=path.split("/").at(-1),i=roles.findIndex(x=>x.id===id);if(users.some(x=>x.cargo===id))throw v2.fail("role_in_use",409);if(i<0)throw v2.fail("not_found",404);roles.splice(i,1);return response(200,{ok:true})}
   if(path==="/v2/webhooks"&&method==="GET")return response(200,{categories:v2.CATEGORIES,configured:[...hookStates.keys()].map(category=>({category})),delivery:[...hookStates.entries()].map(([category,count])=>({category,state:"sent (simulado)",count}))});
  if(path.startsWith("/v2/webhooks"))return response(403,{error:"forbidden"});
   if(path==="/v2/webhooks/test"){if(!hookStates.has(p.category))throw v2.fail("not_found",404);hookStates.set(p.category,hookStates.get(p.category)+1);return response(200,{ok:true})}
  }catch(e){return response(e.status||400,{error:e.message})}
 }
 if(path==="/auth/logout"){tokens.delete(token);return response(200,{ok:true})}
 if(method==="GET"&&path.startsWith("/store/")){
   const k=path.slice(7);
   if(k==="usuarios")return response(200,users);
   if(!Object.hasOwn(docs,k))return response(404,{error:"not_found"});
   if(v2.moduleReads[k]&&!v2.can(actor,v2.moduleReads[k]))return response(403,{error:"forbidden"});
   if(k==="pasta_pessoal"&&!hasStaffAccess(u))return response(200,{[u.id]:docs[k][u.id]||[]});
   if(k==="ausencias"&&!v2.can(actor,"ausencias.team"))return response(200,docs[k].filter(x=>x.user_id===u.id));
   if(k==="metas"&&!v2.can(actor,"metas.manage"))return response(200,docs[k].map(m=>({...m,progress:Object.fromEntries(Object.entries(m.progress||{}).map(([period,w])=>[period,{[u.id]:w[u.id]||{}}]))})));
   return response(200,docs[k]);
 }
 if(path==="/operations"){
   const key=u.id+"/"+p?.operation_id,fingerprint=JSON.stringify([p?.action,p?.payload]),rec=receipts.get(key);
   if(rec)return response(rec.fingerprint===fingerprint?200:409,rec.fingerprint===fingerprint?rec.result:{error:"operation_id_conflict"});
   const copy=structuredClone(docs);
   try{
     if(!v2.can(actor,v2.actionPerms[p.action]))throw v2.fail("forbidden",403);
     const op=p.action==="chest_replace"?v2.replaceChest(copy.inventario,p.payload,actor):PERSONAL_ACTIONS.has(p.action)?applyPersonalOperation(p.action,p.payload,copy,actor):META_ACTIONS.has(p.action)?applyMetaOperation(p.action,p.payload,copy,actor,users):applyOperation(p.action,p.payload,copy,actor);const {result,log}=op;
     for(const event of v2.eventPayloads(p.action,p.payload,copy,op,u.grupo,actor)){events.unshift(event.payload.embeds[0]);if(events.length>40)events.pop()}
     copy.logs.push(log);docs=copy;receipts.set(key,{fingerprint,result});return response(200,result);
   }catch(e){return response(e.status||400,{error:e.message||"invalid_payload",ok:false})}
 }
 if(path.startsWith("/admin/")&&!hasStaffAccess(u))return response(403,{error:"forbidden"});
 if(method==="GET"&&path==="/admin/users")return response(200,{ok:true,users:users.map(x=>({...x,cargo_nome:roles.find(r=>r.id===x.cargo)?.name||x.cargo}))});
 if(method==="GET"&&path==="/admin/requests")return response(200,{ok:true,requests:requests.filter(r=>r.status==="pending")});
 if(method==="GET"&&path==="/admin/grupos")return response(200,{ok:true,grupos:docs.grupos});
 if(method==="POST"&&path==="/admin/users"){if(String(u.cargo).toLowerCase()!=="admin")return response(403,{error:"forbidden"});if(users.some(x=>x.id===String(p.id)))return response(409,{error:"already_exists"});const {senha_hash,password,...rest}=p;users.push({...rest,id:String(p.id),grupo:p.familia});return response(200,{ok:true})}
 const edit=path.match(/^\/admin\/users\/(\d+)$/);
 if(edit&&method==="PATCH"){const target=users.find(x=>x.id===edit[1]);if(!target)return response(404,{error:"not_found"});const {senha_hash,password,...rest}=p;if(v2.customId(rest.cargo)&&(!v2.owner(u)||!roles.some(r=>r.id===rest.cargo)))return response(403,{error:"invalid_role"});Object.assign(target,rest);return response(200,{ok:true,user:target})}
 if(edit&&method==="DELETE"){if(edit[1]==="1"||String(u.cargo).toLowerCase()!=="admin")return response(403,{error:"forbidden"});users=users.filter(x=>x.id!==edit[1]);return response(200,{ok:true})}
 const approval=path.match(/^\/admin\/requests\/(\d+)\/(accept|reject)$/);
 if(approval){const r=requests.find(x=>x.id===approval[1]&&x.status==="pending");if(!r)return response(404,{error:"not_found"});r.status=approval[2]==="accept"?"accepted":"rejected";if(r.status==="accepted")users.push({id:r.id,nome:r.nome,user:r.id,cargo:"User",grupo:r.grupo,familia:r.grupo});return response(200,{ok:true})}
 return response(404,{error:"not_found"});
}

export async function localRequest(url,{method,headers,body}){
 const path=url.pathname.split('/api/')[1]
 const {status,data}=await handleDemo(method,'/'+path,headers.Authorization,body?JSON.parse(body):{},url.searchParams)
 return {status,ok:status>=200&&status<300,json:async()=>structuredClone(data)}
}