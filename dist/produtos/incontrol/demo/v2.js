const modules=['avisos','baus','dinheiro','vendas','fabricacao','lavagem','metas','ausencias','notas'];
const PERMISSIONS=[...modules.flatMap(m=>m==='avisos'?[m+'.view']:[m+'.view',m+'.write']),'baus.manage','avisos.manage','metas.manage','ausencias.team','logs.view'];
const staffRoles=new Set(['admin','gerente','01','02','03']);
const aliases={'1':'01','2':'02','3':'03','cargo 01':'01','cargo 02':'02','cargo 03':'03','c01':'01','c02':'02','c03':'03'};
const norm=v=>String(v??'').trim().toLowerCase();
const role=u=>Object.hasOwn(aliases,norm(u?.cargo))?aliases[norm(u?.cargo)]:norm(u?.cargo);
const customId=v=>/^r_[a-f0-9]{32}$/.test(String(v));
const owner=u=>['admin','gerente'].includes(role(u));
const staff=u=>staffRoles.has(role(u));
const legacyRoles=['User','0','01','02','03','Gerente','Admin'];
const moduleReads={avisos:'avisos.view',inventario:'baus.view',sd:'dinheiro.view',sales:'vendas.view',recipes:'fabricacao.view',production:'fabricacao.view',metas:'metas.view',ausencias:'ausencias.view',pasta_pessoal:'notas.view',logs:'logs.view'};
const actionPerms={catalog:'baus.write',movement:'baus.write',chest_create:'baus.manage',chest_rename:'baus.manage',chest_delete:'baus.manage',chest_replace:'baus.manage',ledger:'dinheiro.write',sale_create:'vendas.write',sale_confirm:'vendas.write',sale_cancel:'vendas.write',recipe_create:'fabricacao.write',recipe_delete:'fabricacao.write',production_start:'fabricacao.write',production_finish:'fabricacao.write',wash:'lavagem.write',notice_create:'avisos.manage',meta_create:'metas.manage',meta_delete:'metas.manage',meta_charge:'metas.manage',meta_progress:'metas.write',absence_create:'ausencias.write',note_create:'notas.write',note_edit:'notas.write'};
function permissions(u,roles=[]){
 if(customId(role(u)))return Array.isArray(roles)?(roles.find(r=>r.id===role(u))?.permissions||[]).filter(p=>PERMISSIONS.includes(p)):[];
 if(staff(u))return [...PERMISSIONS];
 // Preserve existing member workflows, but management stays restricted.
 return PERMISSIONS.filter(p=>p.endsWith('.view')&&!['logs.view'].includes(p)||p.endsWith('.write')&&p!=='avisos.write');
}
function can(u,p){return Array.isArray(u?._permissions)?u._permissions.includes(p):permissions(u).includes(p)}
function context(u,roles){return {permissions:permissions(u,roles),role_name:roles.find(r=>r.id===role(u))?.name||String(u.cargo||'User'),manage_settings:owner(u),manage_users:staff(u)}}
function validateRole(input,existing=[]){
 const name=String(input?.name??'').trim();
 if(!name||name.length>60||legacyRoles.map(norm).includes(norm(name))||customId(norm(name)))throw fail('invalid_role');
 if(!Array.isArray(input?.permissions)||input.permissions.length>PERMISSIONS.length||input.permissions.some(p=>!PERMISSIONS.includes(p)))throw fail('invalid_permissions');
 const id=input.id??'r_'+crypto.randomUUID().replaceAll('-','');
 if(!customId(id))throw fail('invalid_role');
 if(existing.some(r=>r.id!==id&&norm(r.name)===norm(name)))throw fail('role_taken',409);
 const set=new Set(input.permissions);
 for(const p of [...set])if(p.endsWith('.write')||p.endsWith('.manage')||p.endsWith('.team'))set.add(p.split('.')[0]+'.view');
 for(const m of ['vendas','fabricacao','lavagem'])if(set.has(m+'.write'))set.add('baus.view');
 return {id,name,permissions:[...set].sort()};
}
function fail(code,status=400){return Object.assign(new Error(code),{status})}
const cleanKey=k=>typeof k==='string'&&k.trim()&&k.length<=200&&!['__proto__','constructor','prototype'].includes(k.trim().toLowerCase());
function snapshot(items){if(!items||typeof items!=='object'||Array.isArray(items))throw fail('invalid_existing_data',409);return Object.fromEntries(Object.entries(items).map(([k,v])=>{if(!cleanKey(k)||!Number.isSafeInteger(Number(v))||Number(v)<0)throw fail('invalid_existing_data',409);return [k,Number(v)]}).filter(([,v])=>v>0).sort(([a],[b])=>a.localeCompare(b,'en')))}
function replaceChest(inv,p,user,now=new Date()){
 const id=String(p?.chest??'');const c=Object.hasOwn(inv?.chests||{},id)?inv.chests[id]:null;
 if(!c)throw fail('chest_not_found',409);
 if(c.history!==undefined&&!Array.isArray(c.history))throw fail("invalid_existing_data",409);
 if([inv.catalog,inv.catalog_inv].some(x=>x!==undefined&&(!x||typeof x!=="object"||Array.isArray(x))))throw fail("invalid_existing_data",409);
 const before=snapshot(c.items||{}), expected=snapshot(p.expected);
 if(JSON.stringify(before)!==JSON.stringify(expected))throw fail('chest_conflict',409);
 const reason=String(p.reason||'').trim();
 if(!reason||reason.length>500||!Array.isArray(p.items)||p.items.length>2000||p.confirm!==true)throw fail('invalid_payload');
 if(!p.items.length&&p.empty!==true)throw fail('empty_confirmation_required');
 const after=Object.create(null), names=Object.create(null);
 for(const item of p.items){const name=String(item?.name??'').trim(),k=name.toLowerCase();if(!cleanKey(name)||Object.hasOwn(after,k)||!Number.isSafeInteger(item.qty)||item.qty<=0||item.qty>1000000000)throw fail('invalid_items');after[k]=item.qty;names[k]=name}
 const keys=new Set([...Object.keys(before),...Object.keys(after)]);
 const changes=[...keys].map(k=>({item:k,display:String(inv.catalog?.[k]||names[k]||k),before:before[k]||0,after:after[k]||0,delta:(after[k]||0)-(before[k]||0)})).filter(x=>x.delta);
 inv.catalog??={};inv.catalog_inv??={};
 for(const k of Object.keys(after)){if(!Object.hasOwn(inv.catalog,k))inv.catalog[k]=names[k];inv.catalog_inv[k]=k}
 const actor={id:String(user.id||''),nome:String(user.nome||'')},ts=now.toISOString();
 c.items={...after};c.history=Array.isArray(c.history)?c.history:[];
 c.history.push(...changes.map(x=>({...x,ts,reason,user:actor})));c.history=c.history.slice(-200);
 return {result:{ok:true,count:changes.length},changed:['inventario'],log:{ts,event:'bau_inventario_substituido',meta:{chest:id,name:String(c.nome||id),reason,before,after:{...after},changes,user:actor}},effects:{moves:[],ledger:[]}};
}
const CATEGORIES=['avisos','baus','dinheiro','vendas','fabricacao'];
const txt=(s,n=1024)=>String(s??'—').replace(/[\u0000-\u0009\u000b-\u001f]/g,'').slice(0,n)||'—';
function amount(v,c='BRL'){return new Intl.NumberFormat('pt-BR',{style:'currency',currency:c==='USD'?'USD':'BRL'}).format(Number(v)||0)}
function embed(title,color,actor,ns,fields,ts=new Date().toISOString(),description){
 const f=[['Responsável',actor?.nome?actor.nome+' (#'+actor.id+')':'InControl (automático)'],['Grupo',ns],...fields].slice(0,12).map(([name,value])=>({name:txt(name,128),value:txt(value,500),inline:true}));
 let remaining=5350-(description?Math.min(String(description).length,1400):0);for(const x of f){x.value=txt(x.value,Math.max(1,Math.min(500,remaining-x.name.length)));remaining-=x.name.length+x.value.length;}
 return {username:'InControl',allowed_mentions:{parse:[],users:[],roles:[]},embeds:[{title:txt(title,200),color,description:description?txt(description,1400):undefined,fields:f,timestamp:ts,footer:{text:'InControl • Registro operacional'}}]};
}
const itemLines=items=>items.slice(0,25).map(i=>(i.chestName?i.chestName+' • ':'')+i.display+' | '+i.before+' → '+i.after+(i.delta>=0?' (+':' (')+i.delta+')').join('\n')+(items.length>25?'\n… +'+(items.length-25)+' alteração(ões). Consulte o histórico.':'');
function eventPayloads(action,p,docs,op,ns,user){
 const e=[],actor=op.log.meta?.user||{id:user.id,nome:user.nome},ts=op.log.ts,meta=op.log.meta||{};
 const add=(cat,title,color,fields,desc)=>e.push({category:cat,payload:embed(title,color,actor,ns,fields,ts,desc)});
 if(action==='notice_create'){const a=docs.avisos?.find(x=>x.id===op.result.id);if(a)add('avisos','📢 Novo aviso',0x7170e6,[['Título',a.titulo],['Resumo',a.resumo]],a.descricao)}
 if(action==='chest_replace')add('baus','📦 Inventário substituído',0x7170e6,[['Baú',meta.name],['Itens alterados',meta.changes.length],['Motivo',meta.reason]],itemLines(meta.changes)||'Nenhuma diferença.');
 for(const x of op.effects?.moves||[])add('baus',x.delta>0?'📥 Entrada de estoque':'📤 Retirada de estoque',x.delta>0?0x34c98e:0xe66a75,[['Baú',x.chestName],['Item',x.display],['Quantidade',Math.abs(x.delta)],['Saldo anterior',x.before],['Saldo atual',x.after],['Motivo',x.reason]]);
 for(const x of op.effects?.ledger||[])add('dinheiro',x.tipo==='ENTRADA'?'💰 Entrada de dinheiro':'💸 Retirada de dinheiro',x.tipo==='ENTRADA'?0x34c98e:0xe66a75,[['Quantia',amount(x.valor,x.moeda)],['Saldo anterior',amount(x.before,x.moeda)],['Saldo atual',amount(x.after,x.moeda)],['Motivo',x.desc]]);
 if(['chest_create','chest_rename','chest_delete'].includes(action))add('baus',({'chest_create':'📦 Baú criado','chest_rename':'✏️ Baú renomeado','chest_delete':'🗑️ Baú excluído'})[action],0x7170e6,[['Baú',p.name||meta.name||p.chest||op.result.id]]);
 if(action.startsWith('sale_')){const s=meta.sale||docs.sales?.find(x=>x.id===(op.result.id||p.id));if(s)add('vendas',({sale_create:'🛒 Venda registrada',sale_cancel:'❌ Venda cancelada',sale_confirm:'✅ Venda confirmada'})[action],action==='sale_cancel'?0xe66a75:0x34c98e,[['Cliente',s.grupo],['Total',amount(s.total,s.moeda)],['Motivo',meta.reason||s.reason||p.reason||'Fluxo de venda'],['Pedido',s.id]],(s.items||[]).slice(0,25).map(x=>x.qtd+' × '+(x.item_display||x.item)).join('\n'))}
 if(action.startsWith('production_')||action.startsWith('recipe_')){const s=meta.production||meta.recipe||docs.production?.in_progress?.find(x=>x.id===op.result.id)||docs.production?.history?.find(x=>x.id===p.id)||docs.recipes?.find(x=>x.id===op.result.id);add('fabricacao',({production_start:'🏭 Fabricação iniciada',production_finish:'✅ Fabricação concluída',recipe_create:'📋 Receita criada',recipe_delete:'🗑️ Receita excluída'})[action],0x7170e6,[['Produto',s?.produto||meta.produto],['Quantidade',s?.qtd||'—'],['Custo',s?.custo_total!==undefined?(s.moeda?amount(s.custo_total,s.moeda):String(s.custo_total)+' (moeda não registrada)'):'—'],['Baú',p.chest||'—'],['Motivo',p.reason||s?.finish_reason||s?.reason||'Fluxo de fabricação']])}
 // Keep multi-item operations compact: one embed per category for stock changes if numerous.
 const moves=e.filter(x=>x.category==='baus');
 if(moves.length>1){const rest=e.filter(x=>x.category!=='baus');const changes=op.effects.moves;rest.push({category:'baus',payload:embed('📦 Movimentações de estoque',0x7170e6,actor,ns,[['Operação',action],['Alterações',changes.length]],ts,itemLines(changes))});return rest}
 return e;
}

export default {PERMISSIONS,actionPerms,CATEGORIES,can,context,customId,eventPayloads,fail,moduleReads,owner,permissions,replaceChest,validateRole};