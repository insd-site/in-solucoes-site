import v2 from "./v2.js";
// Existing project business rules, copied only for isolated demonstration; not a production backend.

function normalize(s){return String(s||"").trim().toLowerCase();}
function role(u){const r=normalize(u?.cargo);const aliases={"1":"01","2":"02","3":"03","cargo 01":"01","cargo 02":"02","cargo 03":"03","c01":"01","c02":"02","c03":"03"};return Object.hasOwn(aliases,r)?aliases[r]:r;}
function hasStaffAccess(u){return ["admin","gerente","01","02","03"].includes(role(u));}
const TX_KEYS = new Set(['inventario','sd','sales','recipes','production']);
class OperationError extends Error { constructor(code,status=400){super(code);this.status=status;} }
function opAssert(ok,code='invalid_payload',status=400){if(!ok)throw new OperationError(code,status);}
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function strOp(v,max=200){opAssert(typeof v==='string'&&v.trim().length>0&&v.trim().length<=max,'invalid_text');return v.trim();}
function mapKey(v){const k=strOp(v,200);opAssert(!['__proto__','constructor','prototype'].includes(k),'invalid_key');return k;}
function integerOp(v,min=1,max=1000000000){opAssert(typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max,'invalid_quantity');return v;}
function cents(v,zero=false){opAssert(typeof v==='number'&&Number.isFinite(v)&&v>=(zero?0:0.01)&&v<=1e12,'invalid_amount');const c=Math.round(v*100);opAssert(Number.isSafeInteger(c)&&(zero||c>0),'invalid_amount');return c;}
function existingCents(v){const n=typeof v==='string'&&v.trim()?Number(v):v;return cents(n,true);}
function currencyOp(v){opAssert(['BRL','USD'].includes(v),'invalid_currency');return v;}
function timeOp(){const d=new Date();return {ts:d.toISOString(),data:new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Bahia',dateStyle:'short',timeStyle:'short'}).format(d).replace(',','')};}
function applyOperation(action,p,docs,user){
  opAssert(obj(p)); const stamp=timeOp(), actor={id:String(user.id||''),nome:String(user.nome||'')};
  const changed=new Set(); let logMeta={}; const effects={moves:[],ledger:[]}; const touch=k=>{changed.add(k);return docs[k];};
  function inventory(){const i=touch('inventario');opAssert(obj(i),'invalid_existing_data',409);for(const k of ['chests','catalog','catalog_inv']){if(i[k]===undefined)i[k]={};opAssert(obj(i[k]),'invalid_existing_data',409);}return i;}
  function catalog(name){const i=inventory();const display=strOp(name), key=mapKey(display.toLowerCase());if(!Object.hasOwn(i.catalog,key)){i.catalog[key]=display;i.catalog_inv[key]=key;}return {key,display:String(i.catalog[key])};}
  function chest(id,allowFirst=false){const i=inventory();id=mapKey(id);if(!Object.hasOwn(i.chests,id)&&allowFirst&&hasStaffAccess(user)&&id==='1'&&!i.last_chest_id&&Object.keys(i.chests).length===0)i.chests[id]={nome:'Baú 1',items:{},history:[]};const c=Object.hasOwn(i.chests,id)?i.chests[id]:null;opAssert(obj(c),'chest_not_found',409);if(c.items===undefined)c.items={};if(c.history===undefined)c.history=[];opAssert(obj(c.items)&&Array.isArray(c.history),'invalid_existing_data',409);return c;}
  function move(id,name,delta,reason,canonical=false){integerOp(delta,-1000000000,1000000000);opAssert(delta!==0,'invalid_quantity');const c=chest(id,delta>0);const item=canonical?{key:mapKey(name),display:String(inventory().catalog[name]||name)}:catalog(name);const current=Object.hasOwn(c.items,item.key)?Number(c.items[item.key]):0;opAssert(Number.isSafeInteger(current)&&current>=0,'invalid_existing_data',409);const balance=current+delta;opAssert(balance>=0,'insufficient_stock',409);opAssert(Number.isSafeInteger(balance),'invalid_quantity');c.items[item.key]=balance;c.history.push({...stamp,item:item.key,display:item.display,delta,reason,user:actor});c.history=c.history.slice(-200);effects.moves.push({chest:id,chestName:String(c.nome||id),display:item.display,before:current,after:balance,delta,reason});return balance;}
  function list(k){const a=touch(k);opAssert(Array.isArray(a)&&a.every(obj),'invalid_existing_data',409);return a;}
  function ledger(type,moeda,value,desc){currencyOp(moeda);opAssert(['ENTRADA','SAÍDA','SAIDA'].includes(type),'invalid_type');const a=list('sd');let balance=0;for(const x of a){if(String(x.moeda||'BRL').toUpperCase()!==moeda)continue;const t=String(x.tipo||'ENTRADA').toUpperCase();opAssert(['ENTRADA','SAÍDA','SAIDA'].includes(t),'invalid_existing_data',409);balance+=(t==='ENTRADA'?1:-1)*existingCents(x.valor);opAssert(Number.isSafeInteger(balance),'invalid_existing_data',409);}opAssert(type==='ENTRADA'||balance>=value,'insufficient_balance',409);const entry={...stamp,id:crypto.randomUUID(),tipo:type==='ENTRADA'?type:'SAÍDA',moeda,valor:value/100,desc:strOp(desc,500),user:actor};a.push(entry);effects.ledger.push({...entry,before:balance/100,after:(balance+(type==='ENTRADA'?value:-value))/100});return entry;}
  function production(){const x=touch('production');opAssert(obj(x),'invalid_existing_data',409);for(const k of ['in_progress','history']){if(x[k]===undefined)x[k]=[];opAssert(Array.isArray(x[k])&&x[k].every(obj),'invalid_existing_data',409);}return x;}
  function find(a,id){return a.find(x=>String(x.id)===String(id));}
  function pending(id){const a=list('sales'),s=find(a,strOp(id));opAssert(s&&String(s.status||'CONFIRMADA').trim().toUpperCase()==='PENDENTE','sale_not_pending',409);return [a,s];}
  function saleItems(items,fromStored=false){opAssert(Array.isArray(items)&&items.length>0&&items.length<=200,'invalid_items');let total=0;const out=items.map(x=>{opAssert(obj(x),'invalid_items');const key=mapKey(x.item),id=mapKey(String(x.bau||x.chest||'1')),q=integerOp(x.qtd),price=cents(x.preco_unit),value=price*q;opAssert(Number.isSafeInteger(value)&&value<=1e14,'invalid_amount');total+=value;opAssert(Number.isSafeInteger(total)&&total<=1e14,'invalid_amount');return {item:key,item_display:String(inventory().catalog[key]||x.item_display||key),qtd:q,preco_unit:price/100,total:value/100,bau:id};});return {items:out,total};}
  let result={ok:true};
  switch(action){
    case 'catalog': {const x=catalog(p.name);result={ok:true,canon:x.key,display:x.display};break;}
    case 'chest_create': {opAssert(v2.can(user,'baus.manage'),'forbidden',403);const i=inventory();const ids=Object.keys(i.chests).filter(k=>/^\d+$/.test(k)).map(Number);const n=Math.max(0,...ids,Number(i.last_chest_id)||0)+1;opAssert(Number.isSafeInteger(n),'invalid_existing_data',409);const id=String(n);i.last_chest_id=n;i.chests[id]={nome:`Baú ${id}`,items:{},history:[]};result.id=id;break;}
    case 'chest_rename': {opAssert(v2.can(user,'baus.manage'),'forbidden',403);chest(p.chest).nome=strOp(p.name);break;}
    case 'chest_delete': {opAssert(v2.can(user,'baus.manage'),'forbidden',403);const c=chest(p.chest);opAssert(Object.values(c.items).every(v=>Number(v)===0),'chest_not_empty',409);delete inventory().chests[p.chest];break;}
    case 'movement': {result.balance=move(p.chest,p.item,p.delta,strOp(p.reason||'manual',500));logMeta={chest:p.chest,item:p.item,delta:p.delta};break;}
    case 'ledger': {result.entry=ledger(p.tipo,p.moeda,cents(p.valor),p.desc||'Movimentação');logMeta={id:result.entry.id,tipo:result.entry.tipo,moeda:p.moeda,valor:result.entry.valor};break;}
    case 'sale_create': {const a=list('sales');const s=saleItems(p.items);const group=strOp(p.grupo),moeda=currencyOp(p.moeda);const entry={...stamp,id:crypto.randomUUID(),status:'PENDENTE',grupo:group,items:s.items,total:s.total/100,moeda,user:actor};a.push(entry);result.id=entry.id;logMeta={id:entry.id,grupo:group,total:entry.total};break;}
    case 'sale_cancel': {const [a,s]=pending(p.id);a.splice(a.indexOf(s),1);logMeta={id:s.id};break;}
    case 'sale_confirm': {const [,s]=pending(p.id);const detail=saleItems(s.items,true);opAssert(detail.total===existingCents(s.total),'sale_total_mismatch',409);for(const x of detail.items)move(x.bau,x.item,-x.qtd,`venda:${s.grupo}`,true);ledger('ENTRADA',s.moeda||'BRL',detail.total,`Venda confirmada para ${s.grupo}`);Object.assign(s,{status:'CONFIRMADA',confirmada_em:stamp.data,confirmada_ts:stamp.ts,user_confirm:actor});logMeta={id:s.id,total:s.total};break;}
    case 'recipe_create': {const a=list('recipes'),prod=catalog(p.produto);opAssert(Array.isArray(p.materiais)&&p.materiais.length>0&&p.materiais.length<=200,'invalid_items');const materiais=p.materiais.map(x=>{opAssert(obj(x));const item=catalog(x.display||x.item);return {item:item.key,display:item.display,qtd_unit:integerOp(x.qtd_unit)};});const entry={id:crypto.randomUUID(),produto:prod.display,produto_key:prod.key,moeda:currencyOp(p.moeda),custo_unit:cents(p.custo_unit,true)/100,materiais,ts:stamp.ts,user:actor};a.push(entry);result.id=entry.id;logMeta={id:entry.id,produto:entry.produto};break;}
    case 'recipe_delete': {const a=list('recipes'),r=find(a,strOp(p.id));opAssert(r,'recipe_not_found',409);a.splice(a.indexOf(r),1);logMeta={id:r.id};break;}
    case 'production_start': {const rec=find(list('recipes'),strOp(p.id));opAssert(rec,'recipe_not_found',409);const qty=integerOp(p.qtd),src=mapKey(p.chest),prod=production();opAssert(Array.isArray(rec.materiais)&&rec.materiais.length>0,'invalid_existing_data',409);for(const x of rec.materiais){const q=integerOp(integerOp(x.qtd_unit)*qty);move(src,x.item,-q,`fabr:${rec.produto}`,true);}const cost=existingCents(rec.custo_unit||0)*qty;opAssert(Number.isSafeInteger(cost)&&cost<=1e14,'invalid_amount');if(cost)ledger('SAÍDA',rec.moeda||'BRL',cost,`Custo fabricação: ${rec.produto} x${qty}`);const entry={id:crypto.randomUUID(),recipe_id:rec.id,produto:rec.produto,produto_key:rec.produto_key,qtd:qty,src_chest:src,custo_total:cost/100,moeda:rec.moeda||'BRL',started:stamp.data,started_ts:stamp.ts,user:actor};prod.in_progress.push(entry);result.id=entry.id;logMeta={id:entry.id,produto:entry.produto,qtd:qty};break;}
    case 'production_finish': {const prod=production(),e=find(prod.in_progress,strOp(p.id));opAssert(e,'production_not_pending',409);const dst=mapKey(p.chest);move(dst,e.produto,integerOp(e.qtd),'fabr_concluida');Object.assign(e,{dst_chest:dst,finished:stamp.data,finished_ts:stamp.ts,finished_by:actor});prod.in_progress.splice(prod.in_progress.indexOf(e),1);prod.history.push(e);logMeta={id:e.id,dst};break;}
    case 'wash': {const dirty=integerOp(p.dirty),pct=p.pct;opAssert(typeof pct==='number'&&Number.isFinite(pct)&&pct>=0&&pct<=100,'invalid_percentage');const moeda=currencyOp(p.moeda),clean=Math.round(dirty*(100-pct));move(p.chest,`Dinheiro sujo (${moeda})`,dirty,'lavagem_entrada_sujo');if(clean)ledger('SAÍDA',moeda,clean,`Lavagem: entrega ao cliente (${100-pct}%)`);logMeta={sujo:dirty,entregue:clean/100,moeda,bau:p.chest};break;}
    default: throw new OperationError('unknown_operation');
  }
  return {result,changed:[...changed],effects,log:{ts:stamp.ts,event:({movement:'bau_mov',ledger:'sd_mov',sale_create:'venda_pendente_criada',sale_cancel:'venda_pendente_cancelada',sale_confirm:'venda_confirmada',recipe_create:'receita_criada',recipe_delete:'receita_excluida',production_start:'producao_iniciada',production_finish:'producao_concluida',wash:'lavagem_registrada'})[action]||action,meta:{...logMeta,user:actor}}};
}
// Etapa 6: metas e avisos transacionais; horário oficial America/Bahia.
function metaClock(now=new Date()) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bahia',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
  const day=`${parts.year}-${parts.month}-${parts.day}`, time=`${parts.hour}:${parts.minute}`;
  const d=new Date(day+'T00:00:00Z'), weekday=(d.getUTCDay()+6)%7;
  d.setUTCDate(d.getUTCDate()-((weekday+2)%7));
  return {day,time,weekday,period:d.toISOString().slice(0,10),date:`${parts.day}/${parts.month}/${parts.year}`,now};
}
function metaRoles(raw){return (Array.isArray(raw)?raw:typeof raw==='string'?raw.split(/[,;\n]/):[]).map(v=>role({cargo:v})).filter(Boolean);}
function metaMatches(u,raw){return raw==null||raw===''||(typeof raw==='string'&&!raw.trim())||(Array.isArray(raw)&&!raw.length)||metaRoles(raw).includes(role(u));}
function metaQty(n){return n>=1e6&&n%1e6===0?`${n/1e6}kk`:n>=1000&&n%1000===0?`${n/1000}k`:String(n);}
function metaInt(v){const n=Number(v??0);opAssert(Number.isSafeInteger(n)&&n>=0,'invalid_existing_data',409);return n;}
function metaMaterials(m){const a=typeof m.materiais==='string'?m.materiais.split('\n').map(x=>x.trim()).filter(Boolean):m.materiais;opAssert(Array.isArray(a)&&a.length>0&&a.every(x=>typeof x==='string'&&x&&!['__proto__','prototype','constructor'].includes(x))&&obj(m.targets),'invalid_existing_data',409);return a;}
function metaDue(m,c){
  if(!Array.isArray(m.charge_days)||!m.charge_days.some(x=>String(x)===String(c.weekday)))return false;
  const t=String(m.charge_time||'12:00').trim();if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)||t>c.time)return false;
  if(m.last_charge?.[c.day])return false;
  // Não repete a cobrança inicial se a meta foi criada depois do horário agendado.
  const created=String(m.criado_em||'');if(created.startsWith(c.day+'T')&&created.slice(11,16)>t)return false;
  return true;
}
function emitMeta(m,avisos,users,c){
  const mats=metaMaterials(m), targets=m.targets, title=String(m.titulo||'Meta'), entrega=String(m.entrega||'');
  const groups={COMPLETA:[],PARCIAL:[],NADA:[]};
  const goal=mats.map(k=>`- ${k}: ${metaQty(metaInt(targets[k]))}`).join('\n');
  for(const u of users.filter(x=>metaMatches(x,m.cargos))){
    const uid=String(u.id||''), prog=m.progress?.[c.period]?.[uid]||{};
    const stats=mats.map(k=>({k,t:metaInt(targets[k]),n:metaInt(prog[k])}));
    const status=stats.every(x=>x.t>0&&x.n>=x.t)?'COMPLETA':stats.some(x=>x.n>0)?'PARCIAL':'NADA';
    const lines=stats.filter(x=>status!=='PARCIAL'||x.n<x.t).map(x=>status==='COMPLETA'?`${x.k}: ${metaQty(x.n)} / ${metaQty(x.t)}`:`${x.k}: ${status==='NADA'?'0':'fez '+metaQty(x.n)} / ${metaQty(x.t)} (falta ${metaQty(Math.max(0,x.t-x.n))})`);
    groups[status].push(`- ${u.nome||uid} (${u.cargo||''})\n  ${lines.join('\n  ')}`);
  }
  const base={data:c.date,hora:c.time,meta_id:String(m.id||'')};
  const ids=[];function add(x){const id=crypto.randomUUID();avisos.push({...base,...x,id});ids.push(id);}
  const header=`Período: ${c.period} (zera no sábado)\nEntrega: ${entrega}\n\n🎯 ALVOS:\n${goal}`;
  const section=(k,emoji)=>`${emoji} ${k} (${groups[k].length}):\n${groups[k].join('\n')||'- ninguém'}`;
  add({titulo:`Cobrança de meta: ${title}`,resumo:`Período ${c.period} • ${c.time}`,descricao:`📌 COBRANÇA DE META: ${title}\n${header}\n\n${section('COMPLETA','✅')}\n\n${section('PARCIAL','🟡')}\n\n${section('NADA','❌')}`,cargos:['Gerente','01','1','02','2','03','3','Admin'],kind:'META_RELATORIO'});
  const roles=metaRoles(m.cargos);if(roles.length)add({titulo:`Lembrete: meta '${title}'`,resumo:`Entrega: ${entrega} • Período ${c.period}`,descricao:`📌 META: ${title}\n${header}\n\nAbra a aba Metas e registre seu progresso.`,cargos:roles,kind:'META_LEMBRETE'});
  return ids;
}
function applyMetaOperation(action,p,docs,user,users,c=metaClock()){
  const changed=new Set(),actor={id:String(user.id||''),nome:String(user.nome||'')},result={ok:true};let meta={};
  const list=k=>{const a=docs[k];opAssert(Array.isArray(a)&&a.every(obj),'invalid_existing_data',409);changed.add(k);return a;};
  const staff=()=>opAssert(v2.can(user,action==='notice_create'?'avisos.manage':'metas.manage'),'forbidden',403);
  const find=(a,id)=>{const m=a.find(x=>String(x.id)===String(id));opAssert(m,'meta_not_found',409);return m;};
  const emit=m=>emitMeta(m,list('avisos'),users,c);
  switch(action){
    case 'notice_create': {staff();const a=list('avisos'),id=crypto.randomUUID();a.push({id,titulo:strOp(p.titulo,200),resumo:strOp(p.resumo,500),descricao:strOp(p.descricao,100000),data:c.date,hora:c.time});result.id=id;meta={id};break;}
    case 'meta_create': {staff();const a=list('metas');opAssert(Array.isArray(p.materiais)&&p.materiais.length>0&&p.materiais.length<=100&&obj(p.targets),'invalid_items');const mats=p.materiais.map(x=>mapKey(x));opAssert(new Set(mats).size===mats.length,'invalid_items');const targets=Object.fromEntries(mats.map(k=>[k,integerOp(p.targets[k])]));opAssert(Array.isArray(p.charge_days)&&p.charge_days.every(x=>Number.isInteger(x)&&x>=0&&x<=6),'invalid_schedule');opAssert(typeof p.charge_time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.charge_time),'invalid_schedule');opAssert(typeof p.cargos==='string'&&p.cargos.length<=1000,'invalid_payload');const m={id:crypto.randomUUID(),titulo:strOp(p.titulo),materiais:mats,targets,charge_days:[...new Set(p.charge_days)],charge_time:p.charge_time,last_charge:{},entrega:strOp(p.entrega),cargos:p.cargos,criado_em:c.day+'T'+c.time+':00',criado_por:actor,progress:{}};a.push(m);result.id=m.id;meta={meta_id:m.id,aviso_ids:emit(m)};break;}
    case 'meta_progress': {const m=find(list('metas'),p.id),k=mapKey(p.material),uid=mapKey(actor.id);opAssert(metaMatches(user,m.cargos),'forbidden',403);opAssert(metaMaterials(m).includes(k),'invalid_items');const q=integerOp(p.qty);if(m.progress===undefined)m.progress={};opAssert(obj(m.progress),'invalid_existing_data',409);const week=m.progress[c.period]??={};opAssert(obj(week),'invalid_existing_data',409);const mine=Object.hasOwn(week,uid)?week[uid]:(week[uid]={});opAssert(obj(mine),'invalid_existing_data',409);const n=metaInt(mine[k])+q;opAssert(Number.isSafeInteger(n),'invalid_quantity');mine[k]=n;meta={meta_id:m.id,material:k,qty:q};break;}
    case 'meta_delete': {staff();const a=list('metas'),m=find(a,p.id);a.splice(a.indexOf(m),1);meta={meta_id:m.id};break;}
    case 'meta_charge': {staff();const a=list('metas');const ids=a.flatMap(emit);changed.delete('metas');result.count=a.length;meta={aviso_ids:ids};break;}
    default:throw new OperationError('unknown_operation');
  }
  return {result,changed:[...changed],log:{ts:c.now.toISOString(),event:({notice_create:'aviso_criado',meta_charge:'meta_cobrada'})[action]||action,meta:{...meta,user:actor}}};
}
const META_ACTIONS=new Set(['notice_create','meta_create','meta_progress','meta_delete','meta_charge']);
async function metaUsers(db,t,g,ns){const r=await db.query('SELECT app_user_id,user_json FROM auth_users WHERE tenant_id=$1 AND group_id=$2 ORDER BY app_user_id',[t,g]);return r.rows.filter(x=>nsFromUser(x.user_json)===ns&&x.user_json?.ativo!==false&&x.user_json?.ativo!=='false').map(x=>({...x.user_json,id:String(x.user_json?.id??x.app_user_id)}));}
async function metaWrite(db,t,g,key,data){await db.query('INSERT INTO group_store (tenant_id,group_id,key,data,updated_at) VALUES ($1,$2,$3,$4::jsonb,now()) ON CONFLICT (tenant_id,group_id,key) DO UPDATE SET data=EXCLUDED.data,updated_at=now()',[t,g,key,JSON.stringify(data)]);}
async function scheduledGroup(t,g,ns,now=new Date()){
  const db=await pool.connect();try{
    await db.query('BEGIN');await db.query("SET LOCAL lock_timeout='8s'");await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[JSON.stringify([t,g,ns])]);
    const groups=await loadGruposFromStore(t,g,db);if(groupStatus(groups.find(x=>normalize(x?.nome)===ns))){await db.query('COMMIT');return 0;}
    const r=await db.query('SELECT key,data FROM group_store WHERE tenant_id=$1 AND group_id=$2 AND key=ANY($3::text[]) FOR UPDATE',[t,g,[ns+'/metas',ns+'/avisos',ns+'/logs']]);
    const docs=Object.fromEntries(r.rows.map(x=>[x.key,x.data]));const metas=docs[ns+'/metas']??[],avisos=docs[ns+'/avisos']??[],logs=docs[ns+'/logs']??[];
    opAssert([metas,avisos,logs].every(a=>Array.isArray(a)&&a.every(obj)),'invalid_existing_data',409);
    const c=metaClock(now),due=metas.filter(m=>metaDue(m,c));if(!due.length){await db.query('COMMIT');return 0;}
    const users=await metaUsers(db,t,g,ns);
    for(const m of due){const ids=emitMeta(m,avisos,users,c);if(m.last_charge==null)m.last_charge={};opAssert(obj(m.last_charge),'invalid_existing_data',409);m.last_charge[c.day]=true;logs.push({ts:now.toISOString(),event:'meta_cobrada',meta:{meta_id:String(m.id),aviso_ids:ids,user:{id:'system',nome:'InControl (automático)'}}});}
    await metaWrite(db,t,g,ns+'/metas',metas);await metaWrite(db,t,g,ns+'/avisos',avisos);await metaWrite(db,t,g,ns+'/logs',logs.slice(-1000));await db.query('COMMIT');return due.length;
  }catch(e){try{await db.query('ROLLBACK');}catch{}throw e;}finally{db.release();}
}
let metaRunning=false;
async function runMetaScheduler(){if(metaRunning)return;metaRunning=true;try{const r=await pool.query("SELECT tenant_id,group_id,key FROM group_store WHERE tenant_id=$1 AND key LIKE '%/metas'",[TENANT_ID]);for(const x of r.rows){const ns=x.key.slice(0,-6);if(!ns||ns.includes('/'))continue;try{await scheduledGroup(x.tenant_id,x.group_id,ns);}catch(e){console.error('[META:SCHEDULE:GROUP]',e.code||e.message||'error');}}}catch(e){console.error('[META:SCHEDULE]',e.code||'error');}finally{metaRunning=false;}}

const PERSONAL_ACTIONS=new Set(['absence_create','note_create','note_edit']);
function applyPersonalOperation(action,p,docs,user,now=new Date()){
  const uid=mapKey(String(user.id||'')), actor={id:uid,nome:String(user.nome||'')};
  const stamp=timeOp(); let result={ok:true},changed=[],event=action;
  if(action==='absence_create'){
    const a=docs.ausencias;opAssert(Array.isArray(a)&&a.every(obj),'invalid_existing_data',409);
    const motivo=strOp(p.motivo,2000),status=strOp(p.status);
    opAssert(['FALTOU','SAIU MAIS CEDO','NÃO COMPARECEU'].includes(status)&&typeof p.justificada==='boolean'&&typeof p.atrasado==='boolean');
    function date(v){opAssert(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v));const d=new Date(v+'T00:00:00Z');opAssert(Number.isFinite(+d)&&d.toISOString().slice(0,10)===v,'invalid_date');return d;}
    const start=date(p.de),end=date(p.ate),days=(end-start)/86400000+1;opAssert(days>=1&&days<=366,'invalid_date');
    let next=a.reduce((n,x)=>Math.max(n,Number.isSafeInteger(Number(x.id))?Number(x.id):0),0),created=0,skipped=0;
    const known=new Set(a.filter(x=>String(x.user_id)===uid).map(x=>x.data));
    for(let i=0;i<days;i++){const day=new Date(+start+i*86400000).toISOString().slice(0,10);if(known.has(day)){skipped++;continue;}opAssert(Number.isSafeInteger(++next),'invalid_existing_data',409);a.push({id:String(next),user_id:uid,usuario:actor.nome||uid,motivo,status,justificada:p.justificada,atrasado:p.atrasado,data:day,hora:new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Bahia',hour:'2-digit',minute:'2-digit'}).format(now)});created++;}
    result={ok:true,created,skipped};if(created)changed=['ausencias'];event='ausencia_registrada';
  } else {
    const all=docs.pasta_pessoal;opAssert(obj(all),'invalid_existing_data',409);
    const a=Object.hasOwn(all,uid)?all[uid]:[];opAssert(Array.isArray(a)&&a.every(obj),'invalid_existing_data',409);
    const titulo=strOp(p.titulo,200),categoria=strOp(p.categoria||'Geral',100);
    opAssert(typeof p.conteudo==='string'&&p.conteudo.length<=20000);
    const ts=now.toISOString();let id;
    if(action==='note_create'){id=crypto.randomUUID();a.push({id,titulo,categoria,conteudo:p.conteudo,ts});}
    else {id=strOp(p.id);const n=a.find(x=>String(x.id)===id);opAssert(n,'note_not_found',404);opAssert(obj(p.expected)&&['titulo','categoria','conteudo','ts'].every(k=>(n[k]??'')===(p.expected[k]??'')),'note_conflict',409);Object.assign(n,{titulo,categoria,conteudo:p.conteudo,ts});}
    all[uid]=a;changed=['pasta_pessoal'];result={ok:true,id};
  }
  return {result,changed,log:{ts:stamp.ts,event,meta:{user:actor}}};
}


export {applyOperation,applyMetaOperation,applyPersonalOperation,META_ACTIONS,PERSONAL_ACTIONS,hasStaffAccess};
