import {localRequest,events} from "./local.js";
import {Client,ApiError,VERSION,PRODUCT_URL,role,group,roleMatches,orderUser,hashPassword,older,parseVersion} from "./api.js";
const $=s=>document.querySelector(s), api=new Client(localRequest);
const content=$("#content"), header=$("#header"), nav=$("#nav"), toastEl=$("#toast"), dialog=$("#dialog"), dialogBody=$("#dialog-body");
let route="login", data={}, working=false, formMode=false, selectedChest=null, demo=false, installPrompt=null, versionInfo=null, toastTimer, navRun=0;
const desktopShell=()=>new URL(document.baseURI).searchParams.get("desktop")==="1";
const platformLabel=()=>desktopShell()?"DESKTOP":/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1?"MOBILE":"WEB";
const isAppInstalled=()=>desktopShell()||navigator.standalone===true||window.matchMedia?.("(display-mode: standalone)")?.matches===true;
const limits={};const tabs={baus:"itens",vendas:"PENDENTE",fabricacao:"receitas",metas:"minhas"};
const icons={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
 box:'<path d="M3 7h18v14H3zM2 3h20v4H2zM10 11h4"/>',
 ops:'<path d="M4 7h15l-4-4m4 4-4 4M20 17H5l4 4m-4-4 4-4"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.9M14 3.2a4 4 0 0 1 0 7.6"/><circle cx="10" cy="7" r="4"/>',
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-2 7-3 9h18c-1-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
 wallet:'<path d="M19 8V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2v-2M2 7h17a2 2 0 0 1 2 2v2h-5a3 3 0 0 0 0 6h5v-6m-5 3h.1"/>',
 cart:'<path d="M2 3h3l3 12h11l3-8H6"/><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>',
 factory:'<path d="M3 21V9l7 4V9l7 4V3h4v18Zm5-4h1m4 0h1m4 0h1"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-10 4 4 4m0-4-4 4"/>',
 note:'<path d="M4 3h12l4 4v14H4zm12 0v5h4M8 12h8m-8 4h8"/>',
 shield:'<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
 arrow:'<path d="m9 18 6-6-6-6"/>',
 back:'<path d="m15 18-6-6 6-6"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2 6m2-13v7h-7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 edit:'<path d="m14 5 5 5M4 20l4-1 12-12-4-4L4 15z"/>',
 trash:'<path d="M3 6h18m-2 0-1 15H6L5 6m4 0V3h6v3m-5 4v7m4-7v7"/>',
 logout:'<path d="M10 17l5-5-5-5m5 5H3m12-9h6v18h-6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 alert:'<path d="M12 3 2 21h20L12 3zm0 6v5m0 3v1"/>',
 money:'<circle cx="12" cy="12" r="9"/><path d="M12 5v14m3-11H10a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H9"/>',
 building:'<path d="M4 21V3h12v18m0-12h4v12M8 7h4m-4 4h4m-4 4h4M2 21h20"/>',
 dots:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5m0 3v1"/>'
};
function icon(name){const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.7");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");svg.innerHTML=icons[name]||icons.dots;return svg}
function h(tag,attrs={},...children){
 const el=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs||{})){
  if(v===undefined||v===null||v===false)continue;
  if(k==="class")el.className=v;
  else if(k.startsWith("on")&&typeof v==="function")el.addEventListener(k.slice(2),v);
  else if(k==="value")el.value=v;
  else if(k==="checked"||k==="selected"||k==="hidden"||k==="disabled")el[k]=Boolean(v);
  else if(k==="text")el.textContent=String(v);
  else if(k==="dataset")Object.assign(el.dataset,v);
  else el.setAttribute(k,v===true?"":String(v));
 }
 function append(c){if(c===null||c===undefined||c===false)return;if(Array.isArray(c))c.forEach(append);else el.append(c instanceof Node?c:document.createTextNode(String(c)))}
 children.forEach(append);return el;
}
const box=(...c)=>h("div",{class:"card stack-sm"},...c);
const stack=(...c)=>h("div",{class:"stack"},...c);
const row=(...c)=>h("div",{class:"row"},...c);
const between=(...c)=>h("div",{class:"between"},...c);
const grid=(...c)=>h("div",{class:"grid-2"},...c);
const sub=v=>h("p",{class:"muted"},v);
const label=v=>h("h3",{},v);
const heading=(name,desc,action)=>h("div",{class:"heading"},h("div",{class:"grow"},h("h2",{},name),desc?sub(desc):null),action);
const badge=(s,type="")=>h("span",{class:"badge "+type},s);
const dotBadge=(s,type="green")=>h("span",{class:"badge "+type},h("span",{class:"dot"}),s);
const ico=(name,c="")=>h("span",{class:"ico "+c},icon(name));
const button=(name,fn,{glyph,kind="",small=false,full=false}={})=>h("button",{type:"button",class:"button "+kind+(small?" small":"")+(full?" full":""),onclick:fn},glyph?icon(glyph):null,name);
const iconButton=(name,glyph,fn)=>h("button",{type:"button",class:"iconbtn",title:name,"aria-label":name,onclick:fn},icon(glyph));
const field=(caption,control)=>h("label",{class:"field"},caption,control);
const text=(name,caption,{value="",type="text",placeholder="",required=true,maxlength=200,...rest}={})=>field(caption,h("input",{name,type,value,placeholder,required,maxlength,...rest}));
const area=(name,caption,{value="",placeholder="",required=true,maxlength=20000}={})=>field(caption,h("textarea",{name,placeholder,required,maxlength},value));
const select=(name,caption,options,value)=>field(caption,h("select",{name,required:true},options.map(o=>{const [k,v]=Array.isArray(o)?o:[o,o];return h("option",{value:k,selected:String(k)===String(value)},v)})));
const check=(name,caption,checked=false)=>h("label",{class:"check"},h("input",{name,type:"checkbox",checked}),caption);
const tile=(name,description,glyph,target,color="")=>permittedRoute(target)?h("button",{class:"tile",type:"button",onclick:()=>show(target)},ico(glyph,color),h("span",{},h("strong",{},name),h("small",{},description)),h("span",{class:"arrow"},icon("arrow"))):null;
const quick=(name,description,glyph,target,color="")=>permittedRoute(target)?h("button",{class:"quick",type:"button",onclick:()=>show(target)},ico(glyph,color),h("span",{class:"quicktext"},h("strong",{},name),h("small",{},description))):null;
const empty=msg=>box(h("div",{class:"empty"},icon("box"),h("p",{},msg)));
const loading=()=>h("div",{class:"loading-state"},h("div",{class:"spinner"}),sub("Carregando dados…"));
const objects=x=>Array.isArray(x)?x.filter(v=>v&&typeof v==="object"&&!Array.isArray(v)):[];
const dict=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{};
const val=(v,d="—")=>v===null||v===undefined||v===""?d:String(v);
const money=(v,c="BRL")=>{const n=Number(v);return Number.isFinite(n)?new Intl.NumberFormat("pt-BR",{style:"currency",currency:c==="USD"?"USD":"BRL"}).format(n):"—"};
const qty=v=>Number.isFinite(Number(v))?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(v):val(v);
const uiDate=v=>{const s=String(v||"");if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4);return s||"—"};
const stamp=v=>{try{const d=new Date(v);return Number.isFinite(+d)?new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Bahia",dateStyle:"short",timeStyle:"short"}).format(d):val(v)}catch{return val(v)}};
const userName=o=>val(dict(o?.user||o?.meta?.user).nome||dict(o?.user||o?.meta?.user).id);
const day=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"America/Bahia",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day};
const period=()=>{const d=new Date(day()+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+1)%7));return d.toISOString().slice(0,10)};
function required(v,name,max=200){const s=String(v??"").trim();if(!s||s.length>max)throw Error("Informe "+name+" (máx. "+max+" caracteres).");return s}
function qnum(v){let s=String(v??"").trim().toLowerCase().replace(/\s/g,""),f=1;if(s.endsWith("kk")){s=s.slice(0,-2);f=1e6}else if(s.endsWith("k")){s=s.slice(0,-1);f=1e3}if(f!==1)s=s.replace(",",".");else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replaceAll(".","");let n=Number(s)*f;if(!s||!Number.isSafeInteger(n)||n<1||n>1e9)throw Error("Quantidade inteira entre 1 e 1 bilhão.");return n}
function amount(v,zero=false){let s=String(v??"").trim();if(s.includes(","))s=s.replaceAll(".","").replace(",",".");if(!/^\d+(\.\d{1,2})?$/.test(s))throw Error("Valor inválido (use até duas casas decimais).");let n=Number(s);if(!Number.isFinite(n)||n<(zero?0:.01)||n>1e12)throw Error("Valor inválido.");return n}
function formValues(f){const o=Object.fromEntries(new FormData(f));for(const c of f.querySelectorAll("input[type=checkbox]"))o[c.name]=c.checked;return o;}
const moneyOptions=[["BRL","Real · BRL"],["USD","Dólar · USD"]];
const chests=inv=>Object.entries(dict(inv?.chests)).filter(([,v])=>v&&typeof v==="object").sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true}));
const chestOptions=inv=>chests(inv).map(([k,v])=>[k,String(v.nome||"Baú "+k)]);
const cat=inv=>dict(inv?.catalog);
function itemName(inv,k){return val(cat(inv)[k]||k)}
function balance(items,c){let n=0;for(const x of objects(items)){if((x.moeda||"BRL").toUpperCase()!==c)continue;const v=Number(x.valor);if(Number.isFinite(v))n+=(String(x.tipo).toUpperCase()==="ENTRADA"?1:-1)*Math.round(v*100)}return n/100}
function detailRow(k,v){return h("div",{class:"data-line"},h("div",{},sub(k)),h("div",{class:"value"},v))}
function timeLine(v){return sub(stamp(v.ts||v.finished_ts||v.started_ts||v.data))}
const ROUTE_PERMS={baus:"baus.view",saldo:"dinheiro.view",vendas:"vendas.view",fabricacao:"fabricacao.view",lavagem:"lavagem.view",metas:"metas.view",ausencias:"ausencias.view",notas:"notas.view",admin_ausencias:"ausencias.team",logs:"logs.view"};
const ACTION_PERMS={catalog:"baus.write",movement:"baus.write",chest_create:"baus.manage",chest_rename:"baus.manage",chest_delete:"baus.manage",chest_replace:"baus.manage",ledger:"dinheiro.write",sale_create:"vendas.write",sale_confirm:"vendas.write",sale_cancel:"vendas.write",recipe_create:"fabricacao.write",recipe_delete:"fabricacao.write",production_start:"fabricacao.write",production_finish:"fabricacao.write",wash:"lavagem.write",notice_create:"avisos.manage",meta_create:"metas.manage",meta_delete:"metas.manage",meta_charge:"metas.manage",meta_progress:"metas.write",absence_create:"ausencias.write",note_create:"notas.write",note_edit:"notas.write"};
const permittedRoute=r=>r==="configuracoes"?api.owner:(!ROUTE_PERMS[r]||api.can(ROUTE_PERMS[r]))&&(!["admin_users","solicitacoes","grupos"].includes(r)||api.staff);
const NAV=[["home","Início","home"],["baus","Baús","box"],["operacoes","Operações","ops"],["equipe","Equipe","users"],["mais","Mais","more"]];
const titles={home:"Início",baus:"Baús",operacoes:"Operações",equipe:"Equipe",mais:"Mais",saldo:"Saldo disponível",vendas:"Vendas",fabricacao:"Fabricação",lavagem:"Lavagem",notas:"Pasta pessoal",metas:"Metas",ausencias:"Ausências",admin_users:"Usuários",solicitacoes:"Solicitações",admin_ausencias:"Ausências da equipe",logs:"Histórico de atividades",grupos:"Grupos",perfil:"Meu perfil",configuracoes:"Configurações do grupo",status:"Sistema e atualizações"};
const parents={saldo:"operacoes",vendas:"operacoes",fabricacao:"operacoes",lavagem:"operacoes",metas:"equipe",ausencias:"equipe",admin_users:"equipe",solicitacoes:"equipe",admin_ausencias:"equipe",logs:"equipe",grupos:"equipe",notas:"mais",perfil:"mais",configuracoes:"mais",status:"mais"};
const staffRoutes=new Set(["admin_users","solicitacoes","admin_ausencias","logs","grupos"]);
const datasets={home:["avisos"],baus:["inventario"],saldo:["sd"],vendas:["sales","inventario"],fabricacao:["recipes","production","inventario"],lavagem:["inventario"],notas:["pasta_pessoal"],metas:["metas"],ausencias:["ausencias"],admin_ausencias:["ausencias"],logs:["logs"]};
function setContent(node,scroll=true){content.replaceChildren(node);if(scroll)window.scrollTo({top:0,behavior:"instant"});}
function showToast(msg){clearTimeout(toastTimer);toastEl.textContent=msg;toastEl.hidden=false;toastTimer=setTimeout(()=>toastEl.hidden=true,4800)}
function headerView(title,subtitle,opts={}){
 const brand=opts.back?iconButton("Voltar","back",opts.back):h("div",{class:"brand"},h("img",{src:"../../../assets/ic.png?v=ctrl2",alt:"InControl"}));
 header.replaceChildren(...[brand,h("div",{class:"brand-text"},h("strong",{},title),subtitle?h("span",{},subtitle):null),opts.refresh?iconButton("Atualizar","refresh",opts.refresh):null].filter(Boolean));
}
function navView(visible=true){nav.hidden=!visible;document.body.classList.toggle("auth",!visible);if(!visible)return;nav.replaceChildren(...NAV.filter(([k])=>permittedRoute(k)).map(([k,n,i])=>h("button",{type:"button",class:(parents[route]||route)===k?"active":"","aria-current":(parents[route]||route)===k?"page":null,onclick:()=>show(k)},icon(i),n)))}
function busy(flag){working=flag;document.body.setAttribute("aria-busy",String(flag));for(const b of nav.querySelectorAll("button"))b.disabled=flag;}
function errorBox(msg,retry){return box(h("div",{class:"empty"},icon("alert"),label("Não foi possível carregar"),sub(msg)),button("Tentar novamente",retry,{glyph:"refresh",full:true}))}
function sessionFailure(e){
 if(api.required){renderUpdate();return true}
 if(!api.token&&!["login","register"].includes(route)){renderLogin(e.message);return true}
 return false;
}
function showForm(name,description,fields,submit,{save="Salvar",buttonKind="",backRoute=route}={}){
 formMode=true;headerView(name,"",{back:()=>show(backRoute)});navView(false);
 const f=h("form",{class:"form"}),err=h("div",{class:"form-error",role:"alert",hidden:true}),submitBtn=h("button",{type:"submit",class:"button "+buttonKind},icon("check"),save);
 f.append(...fields,err,submitBtn,button("Cancelar",()=>show(backRoute),{kind:"secondary",full:true}));
 f.addEventListener("submit",async e=>{
   e.preventDefault();if(working)return;err.hidden=true;busy(true);submitBtn.disabled=true;submitBtn.textContent="Enviando…";
   try{const msg=await submit(formValues(f),f);busy(false);showToast(msg||"Operação confirmada.");await show(backRoute)}
   catch(ex){busy(false);submitBtn.disabled=false;submitBtn.replaceChildren(icon("check"),save);if(sessionFailure(ex))return;err.textContent=ex.message||"Não foi possível concluir.";err.hidden=false;}
 });
 setContent(stack(heading(name,description),h("section",{class:"card"},f)));return f;
}
function operationForm(name,desc,fields,action,transform,opts={}){
 if(!api.can(ACTION_PERMS[action]))return showToast("Seu cargo não permite essa alteração.");
 return showForm(name,desc,fields,async (v,f)=>{await api.op(action,transform(v,f));return opts.message||"Operação confirmada."},opts)
}
function confirmOp(name,desc,action,payload,message){const reason=["sale_cancel","sale_confirm"].includes(action);operationForm(name,desc,[sub("A alteração vale só nesta demonstração."),reason?area("reason",action==="sale_confirm"?"Motivo (opcional)":"Motivo",{required:action!=="sale_confirm",maxlength:500}):null].filter(Boolean),action,v=>reason?{...payload,reason:action==="sale_confirm"?(v.reason||""):required(v.reason,"o motivo",500)}:payload,{save:"Confirmar",buttonKind:"danger",message})}
function confirmCall(name,desc,func,message){showForm(name,desc,[sub("Confira os dados antes de confirmar.")],async()=>{await func();return message},{save:"Confirmar",buttonKind:"danger"})}
function showDetails(name,body){dialogBody.replaceChildren(stack(between(h("h2",{id:"dialog-title"},name),iconButton("Fechar","close",()=>dialog.close())),body,button("Fechar",()=>dialog.close(),{kind:"secondary",full:true})));dialog.showModal();}
function paginate(key,items,render,count=20){
 if(!items.length)return [empty("Nenhum registro encontrado.")];
 const n=limits[key]||count;
 return [...items.slice(0,n).map(render),items.length>n?button("Mostrar mais ("+n+" de "+items.length+")",()=>{limits[key]=n+count;renderCurrent(false)},{kind:"secondary",full:true}):null].filter(Boolean)
}
function tabBar(list,current,fn){return h("div",{class:"select-row",role:"group","aria-label":"Filtros"},list.map(([k,n])=>h("button",{class:"pill "+(k===current?"active":""),type:"button",onclick:()=>fn(k),"aria-pressed":k===current},n)))}
function renderCurrent(scroll=false){setContent(screens[route](data),scroll)}
async function show(next){
 if(working)return;
 if(api.required){renderUpdate();return}
 if(!api.token){renderLogin();return}
 if(!Object.hasOwn(screens,next))next="home";
 try{busy(true);await api.refreshContext()}catch(e){busy(false);if(!sessionFailure(e))showToast(e.message);return}finally{busy(false)}
 if(!permittedRoute(next)){showToast("Seu cargo não possui acesso a esta área.");return}
 route=next;formMode=false;data={};const run=++navRun;
 const parent=parents[next];headerView(next==="home"?"InControl":titles[next],val(api.user.grupo||api.user.familia,platformLabel()),{back:parent?()=>show(parent):null,refresh:()=>show(next)});navView(true);setContent(loading());busy(true);
 try{
   if(["home","equipe","mais","perfil",...staffRoutes].includes(next))await api.profile();
   if(!permittedRoute(next))throw new ApiError("Área restrita à gestão.","forbidden",403);
   const keys=(datasets[next]||[]).filter(k=>(k!=="avisos"||api.can("avisos.view"))&&(k!=="inventario"||api.can("baus.view"))),values=await Promise.all(keys.map(k=>api.store(k)));
   data=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
   if(next==="admin_users")data.users=await api.adminList("users");
   if(next==="solicitacoes")data.requests=await api.adminList("requests");
   if(next==="grupos")data.groups=await api.adminList("grupos");
   if(next==="configuracoes"){data.groups=await api.adminList("grupos"); data.selected=group(api.user)||groupChoice; if(groupChoice&&data.groups.some(g=>String(g.nome).toLowerCase()===groupChoice))data.selected=groupChoice; if(!data.selected)data.selected=String(data.groups[0]?.nome||"").toLowerCase(); groupChoice=data.selected; const q="?grupo="+encodeURIComponent(data.selected); [data.roles,data.webhooks]=await Promise.all([api.request("GET","/v2/roles"+q),api.request("GET","/v2/webhooks"+q)]);}
   if(next==="logs")data.audit=await api.request("GET","/v2/logs");
   if(next==="status")data.status=await api.request("GET","/v2/status");
   if(run!==navRun)return;
   renderCurrent(true);
 }catch(e){if(!sessionFailure(e))setContent(errorBox(e.message||"Falha na comunicação.",()=>show(next)))}
 finally{busy(false)}
}
function renderUpdate(){route="update";headerView("InControl","Atualização");navView(false);setContent(stack(box(ico("download"),h("h1",{},"Atualização obrigatória"),sub("O cliente não é mais compatível com a versão mínima da API. Consulte a página oficial."),h("a",{href:PRODUCT_URL,target:"_blank",rel:"noopener noreferrer",class:"button"},"Página do InControl"))))}
function renderLogin(){location.reload()}
function logout(){location.reload()}
const screens={};
screens.home=d=>{
 const u=api.user,notices=objects(d.avisos).filter(a=>roleMatches(u,a.cargos)).slice().reverse();
 const hero=h("section",{class:"hero"},h("div",{class:"small-tag"},"PAINEL OPERACIONAL"),h("div",{},h("h1",{},"Olá, "+String(u.nome||"usuário").split(" ")[0]+"!"),h("p",{},"Acompanhe sua operação e mantenha sua equipe organizada.")),h("div",{class:"hero-footer"},dotBadge("Simulação"),badge(val(u.grupo||u.familia,"Equipe")),badge(val(u.cargo_nome||api.context?.role_name||u.cargo))));
 const shortcut=h("div",{class:"grid-2 quick-grid"},
  quick("Baús","Estoque e movimentações","box","baus"),
  quick("Vendas","Pendentes e histórico","cart","vendas","green"),
  quick("Saldo","Entradas e saídas","wallet","saldo","green"),
  quick("Fabricação","Receitas e produção","factory","fabricacao","amber"),
  quick("Metas","Acompanhar progresso","target","metas"),
  quick("Pasta pessoal","Suas anotações","note","notas"));
 const notice=a=>box(h("div",{class:"notice"},ico("bell",a.kind==="META_RELATORIO"?"amber":""),h("div",{class:"grow"},label(val(a.titulo)),sub(val(a.resumo||a.descricao)),h("small",{},[a.data,a.hora].filter(Boolean).join(" · "))),iconButton("Ver aviso","arrow",()=>showDetails(val(a.titulo),h("p",{class:"details-text"},val(a.descricao||a.resumo))))));
 const out=[hero,heading("Acesso rápido"),shortcut,...(api.can("avisos.view")?[heading("Avisos",notices.length?notices.length+" registro(s)":"Sem avisos",api.can("avisos.manage")?button("Novo",noticeForm,{glyph:"plus",small:true}):null),...paginate("avisos",notices,notice,8)]:[])];
 return stack(...out);
};
function noticeForm(){operationForm("Publicar aviso","O aviso ficará disponível no grupo.",[text("titulo","Título"),text("resumo","Resumo",{maxlength:500}),area("descricao","Descrição",{maxlength:100000})],"notice_create",v=>({titulo:required(v.titulo,"o título"),resumo:required(v.resumo,"o resumo",500),descricao:required(v.descricao,"a descrição",100000)}),{message:"Aviso publicado."})}
screens.operacoes=()=>stack(heading("Operações","Acesse os módulos de gestão."),tile("Saldo disponível","Entradas, saídas e extrato","wallet","saldo","green"),tile("Vendas","Pendentes e confirmadas","cart","vendas"),tile("Fabricação","Receitas, produção e histórico","factory","fabricacao","amber"),tile("Lavagem","Módulo operacional existente","ops","lavagem"),tile("Baús e estoque","Itens e movimentações","box","baus"));
screens.equipe=()=>stack(heading("Equipe","Gestão e acompanhamento do grupo."),tile("Metas","Objetivos e progresso semanal","target","metas"),tile("Minhas ausências","Registro e histórico pessoal","calendar","ausencias","amber"),api.staff?heading("Administração"):null,
 api.staff?tile("Usuários","Cargos, perfis e administração","users","admin_users"):null,
 api.staff?tile("Solicitações","Aprovar ou recusar cadastros","shield","solicitacoes","green"):null,
 api.can("ausencias.team")?tile("Ausências da equipe","Consultar registros do grupo","calendar","admin_ausencias","amber"):null,
 api.can("logs.view")?tile("Logs","Acompanhar atividades","clock","logs"):null,
 api.staff?tile("Grupos","Situação e vencimento","building","grupos"):null);
screens.mais=()=>stack(heading("Mais","Demonstração local"),tile("Pasta pessoal","Notas de exemplo","note","notas"),tile("Cargos","Permissões por função","shield","configuracoes"),button("Ver registros do Discord",preview),button("Reiniciar demo",logout));
screens.perfil=()=>{const u=api.user;return stack(box(row(ico("user"),h("div",{class:"grow"},h("h2",{},val(u.nome)),sub(val(u.user)),badge(val(u.cargo_nome||u.cargo)))),detailRow("ID",val(u.id)),detailRow("Grupo",val(u.grupo||u.familia)),detailRow("Especialidade",val(u.especialidade)),detailRow("Telefone",val(u.telefone)),h("div",{},sub("Observações"),h("p",{class:"preline"},val(u.obs)))),button("Sair da conta",logout,{glyph:"logout",kind:"danger",full:true}))};
screens.baus=d=>{
 const inv=dict(d.inventario),cs=chests(inv);
 if(!selectedChest||!cs.some(([id])=>id===selectedChest))selectedChest=cs[0]?.[0]||null;
 if(tabs.baus==="geral"&&!api.staff)tabs.baus="itens";
 const active=cs.find(([k])=>k===selectedChest),c=active?.[1]||{};
 const items=Object.entries(dict(c.items)).filter(([,v])=>Number(v)>0).sort(([a],[b])=>itemName(inv,a).localeCompare(itemName(inv,b),"pt-BR"));
 const hist=objects(c.history).slice().reverse();
 const filters=[["itens","Itens"],["historico","Histórico"],...(api.staff?[["geral","Geral"]]:[])];
 const renderItem=([k,n])=>h("div",{class:"card compact"},between(row(ico("box"),h("div",{class:"grow"},label(itemName(inv,k)),sub("Item do estoque"))),h("strong",{class:"big"},qty(n))));
 const renderHist=x=>box(between(label(val(x.display||x.item)),h("strong",{class:Number(x.delta)>=0?"success":"danger"},(Number(x.delta)>0?"+":"")+qty(x.delta))),sub(val(x.reason)),sub(userName(x)+" · "+stamp(x.ts)));
 let body;
 if(tabs.baus==="geral"){
  const total={};for(const [,v] of cs)for(const [k,n] of Object.entries(dict(v.items)))if(Number(n)>0)total[k]=(total[k]||0)+Number(n);
  body=paginate("geral",Object.entries(total).sort(([a],[b])=>itemName(inv,a).localeCompare(itemName(inv,b),"pt-BR")),renderItem);
 }else if(!active)body=[empty("Nenhum baú disponível.")];
 else body=tabs.baus==="itens"?paginate("items-"+selectedChest,items,renderItem):paginate("hist-"+selectedChest,hist,renderHist);
 return stack(heading("Estoque",cs.length+" baú(s) disponível(is)",api.can("baus.manage")?button("Novo baú",()=>confirmOp("Criar baú","Criar um novo baú no grupo?","chest_create",{},"Baú criado."),{glyph:"plus",small:true}):null),
  cs.length?tabBar(cs.map(([k,v])=>[k,val(v.nome,"Baú "+k)]),selectedChest,k=>{selectedChest=k;renderCurrent()}):null,
  active?box(between(h("div",{class:"grow"},sub("BAÚ SELECIONADO"),h("h2",{},val(c.nome,"Baú "+selectedChest))),badge("#"+selectedChest)),grid(box(sub("Itens distintos"),h("strong",{class:"big"},String(items.length))),box(sub("Quantidade"),h("strong",{class:"big"},qty(items.reduce((n,[,q])=>n+Number(q),0))))),
  api.can("baus.write")?button("Nova movimentação",()=>movementForm(selectedChest,inv),{glyph:"ops",full:true}):null,
  api.can("baus.manage")?h("div",{class:"row wrap"},button("Substituir inventário",()=>replaceChestForm(selectedChest,inv),{kind:"secondary",small:true,glyph:"refresh"}),button("Renomear",()=>operationForm("Renomear baú","Altere o nome de exibição.",[text("name","Nome",{value:c.nome})],"chest_rename",v=>({chest:selectedChest,name:required(v.name,"o nome")})),{kind:"secondary",small:true,glyph:"edit"}),button("Excluir",()=>confirmOp("Excluir baú","Só é possível excluir baús vazios.","chest_delete",{chest:selectedChest},"Baú excluído."),{kind:"danger",small:true,glyph:"trash"})):null):null,
  tabBar(filters,tabs.baus,k=>{tabs.baus=k;renderCurrent()}),...body);
};
function replaceChestForm(chest,inv){
 const c=dict(inv.chests?.[chest]),expected=Object.fromEntries(Object.entries(dict(c.items)).filter(([,n])=>Number(n)>0).map(([k,n])=>[k,Number(n)]));
 const form=showForm("Conferir inventário", "Esta operação substitui todos os itens do baú. Itens omitidos serão removidos.",[box(label(val(c.nome)),sub("Estoque atual: "+Object.keys(expected).length+" itens distintos.")),area("items","Novo inventário completo (um item por linha)",{required:false,placeholder:"Metal=10\nTec9=37\nMola=700",maxlength:100000}),area("reason","Motivo da conferência",{maxlength:500}),check("empty","Confirmo esvaziar o baú se a lista estiver vazia")],async v=>{
  const lines=String(v.items||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),seen=new Set(),items=[];
  if(lines.length>2000)throw Error("Limite de 2.000 itens.");
  for(const l of lines){const i=l.lastIndexOf("=");if(i<=0)throw Error("Formato esperado: Item=Quantidade.");const name=required(l.slice(0,i),"o item"),key=name.toLowerCase();if(seen.has(key))throw Error("Item repetido: "+name);seen.add(key);items.push({name,qty:qnum(l.slice(i+1))})}
  if(!items.length&&!v.empty)throw Error("Confirme o esvaziamento.");
  const after=Object.fromEntries(items.map(x=>[x.name.toLowerCase(),x.qty]));const changes=[...new Set([...Object.keys(expected),...Object.keys(after)])].filter(k=>(expected[k]||0)!==(after[k]||0));
  const payload={chest,expected,items,reason:action==="sale_confirm"?(v.reason||""):required(v.reason,"o motivo",500),empty:Boolean(v.empty),confirm:true};
  // Preview confirmation is deliberately separate from submit; returning sentinel keeps form open.
  await new Promise((resolve,reject)=>{const body=stack(sub("Confira as diferenças. Esta operação é integral e não aditiva."),...changes.slice(0,100).map(k=>box(between(label(itemName(inv,k)),badge((expected[k]||0)+" → "+(after[k]||0),after[k]?"green":"red")))),changes.length>100?sub("Mais "+(changes.length-100)+" alterações. Confira o inventário completo."):null,button("Confirmar substituição",()=>{dialog.close();resolve()},{kind:"danger",full:true}),button("Cancelar",()=>{dialog.close();reject(Error("Substituição cancelada."))},{kind:"secondary",full:true}));dialogBody.replaceChildren(stack(h("h2",{id:"dialog-title"},"Revisar "+changes.length+" alterações"),body));dialog.addEventListener("cancel",()=>reject(Error("Substituição cancelada.")),{once:true});dialog.showModal()});
  await api.op("chest_replace",payload);return "Inventário atualizado integralmente.";
 },{save:"Revisar alterações",buttonKind:"danger"});return form;
}
function movementForm(chest,inv){
 if(!chest)return showToast("Crie um baú primeiro.");
 const dl=h("datalist",{id:"item-suggestions"},Object.values(cat(inv)).map(v=>h("option",{value:v})));
 operationForm("Movimentar estoque","Depósito ou retirada em um baú.",[select("tipo","Tipo",[["dep","Depósito"],["ret","Retirada"]]),text("item","Nome do item",{placeholder:"Digite ou escolha",list:"item-suggestions"}),dl,text("qtd","Quantidade",{inputmode:"numeric",placeholder:"Ex.: 100"}),area("reason","Motivo (opcional)",{required:false,maxlength:500})],"movement",v=>({chest,item:required(v.item,"o item"),delta:qnum(v.qtd)*(v.tipo==="ret"?-1:1),reason:action==="sale_confirm"?(v.reason||""):required(v.reason,"o motivo",500)}),{message:"Movimentação registrada."})
}
screens.saldo=d=>{
 const rows=objects(d.sd).slice().reverse();
 return stack(heading("Saldo disponível","Valores por moeda"),grid(box(sub("BRL"),h("strong",{class:"big success"},money(balance(rows,"BRL"),"BRL"))),box(sub("USD"),h("strong",{class:"big"},money(balance(rows,"USD"),"USD")))),
  api.can("dinheiro.write")?button("Nova movimentação",()=>operationForm("Movimentar saldo","A movimentação afeta apenas o saldo de exemplo.",[select("tipo","Tipo",[["ENTRADA","Entrada"],["SAÍDA","Saída"]]),select("moeda","Moeda",moneyOptions),text("valor","Valor",{inputmode:"decimal",placeholder:"0,00"}),area("desc","Descrição",{maxlength:500})],"ledger",v=>({tipo:v.tipo,moeda:v.moeda,valor:amount(v.valor),desc:required(v.desc,"a descrição",500)}),{message:"Movimentação registrada."}),{glyph:"plus",full:true}):null,
  heading("Extrato",rows.length+" lançamento(s)"),...paginate("sd",rows,x=>box(between(label(val(x.desc)),badge(x.tipo,x.tipo==="ENTRADA"?"green":"amber")),h("strong",{class:"big "+(x.tipo==="ENTRADA"?"success":"warn")},money(x.valor,x.moeda)),sub(userName(x)+" · "+stamp(x.ts||x.data)))));
};
screens.vendas=d=>{
 const rows=objects(d.sales).slice().reverse(),pending=rows.filter(x=>String(x.status||"CONFIRMADA").toUpperCase()==="PENDENTE"),confirmed=rows.filter(x=>String(x.status||"CONFIRMADA").toUpperCase()!=="PENDENTE");
 const active=tabs.vendas==="PENDENTE"?pending:confirmed;
 const render=x=>box(between(label(val(x.grupo,"Venda")),badge(val(x.status,"CONFIRMADA"),String(x.status).toUpperCase()==="PENDENTE"?"amber":"green")),h("strong",{class:"big"},money(x.total,x.moeda)),
   sub(objects(x.items).map(i=>qty(i.qtd)+" × "+val(i.item_display||i.item)).join(" · ")),sub(userName(x)+" · "+stamp(x.ts||x.data)),
   button("Ver itens",()=>showDetails("Itens da venda",stack(...objects(x.items).map(i=>box(between(label(val(i.item_display||i.item)),badge("Baú "+val(i.bau))),detailRow("Quantidade",qty(i.qtd)),detailRow("Preço",money(i.preco_unit,x.moeda)),detailRow("Total",money(i.total,x.moeda)))))),{kind:"secondary",small:true}),
   String(x.status).toUpperCase()==="PENDENTE"&&api.can("vendas.write")?grid(button("Confirmar",()=>confirmOp("Confirmar venda","A confirmação altera estoque e saldo na mesma transação.","sale_confirm",{id:String(x.id)},"Venda confirmada."),{glyph:"check"}),button("Cancelar",()=>confirmOp("Cancelar venda","Cancelar esta venda pendente?","sale_cancel",{id:String(x.id)},"Venda cancelada."),{kind:"danger"})):null);
 return stack(heading("Vendas","Gerencie pedidos e confirmações",api.can("vendas.write")?button("Nova",()=>saleForm(d.inventario),{glyph:"plus",small:true}):null),grid(box(sub("Pendentes"),h("strong",{class:"big warn"},String(pending.length))),box(sub("Confirmadas"),h("strong",{class:"big success"},String(confirmed.length)))),
 tabBar([["PENDENTE","Pendentes"],["CONFIRMADA","Histórico"]],tabs.vendas,k=>{tabs.vendas=k;renderCurrent()}),...paginate("vendas-"+tabs.vendas,active,render));
};
function saleForm(inv){
 const cs=chestOptions(inv);if(!cs.length){showToast("Nenhum baú disponível.");return}
 const currencyField=select("moeda","Moeda",moneyOptions);
 const arr=[],cart=h("div",{class:"stack-sm"}),itemOptions=h("select",{name:"item_temp","aria-label":"Item do estoque"}),chestField=select("chest_temp","Baú",cs),quantity=text("qtd_temp","Quantidade",{required:false,inputmode:"numeric"}),price=text("price_temp","Preço unitário",{required:false,inputmode:"decimal"}),err=h("div",{class:"form-error",hidden:true});
 const itemField=field("Item",itemOptions),choice=()=>chestField.querySelector("select").value;
 function updateItems(){
  const c=dict(dict(inv.chests)[choice()]),items=Object.entries(dict(c.items)).filter(([,q])=>Number(q)>0);
  itemOptions.replaceChildren(...items.map(([k,q])=>h("option",{value:k},itemName(inv,k)+" · "+qty(q)+" em estoque")));
 }
 function renderCart(){cart.replaceChildren(...(arr.length?arr.map((i,j)=>box(between(h("div",{class:"grow"},label(i.item_display),sub(qty(i.qtd)+" × "+money(i.preco_unit,currencyField.querySelector("select").value)+" • Baú "+i.bau)),iconButton("Remover item","trash",()=>{arr.splice(j,1);renderCart()})))):[sub("Adicione os itens da venda.")]))}
 chestField.querySelector("select").addEventListener("change",updateItems);currencyField.querySelector("select").addEventListener("change",renderCart);updateItems();renderCart();
 const add=button("Adicionar item",()=>{
  try{
   const k=required(itemOptions.value,"o item"),bau=choice(),q=qnum(quantity.querySelector("input").value),p=amount(price.querySelector("input").value),available=Number(dict(dict(inv.chests)[bau]?.items)[k]||0),reserved=arr.filter(i=>i.item===k&&i.bau===bau).reduce((s,i)=>s+i.qtd,0);
   if(q+reserved>available)throw Error("Quantidade superior ao estoque carregado. Atualize a tela se necessário.");
   if(arr.length>=200)throw Error("Limite de 200 itens.");arr.push({item:k,item_display:itemName(inv,k),qtd:q,preco_unit:p,bau});quantity.querySelector("input").value="";price.querySelector("input").value="";err.hidden=true;renderCart();
  }catch(e){err.textContent=e.message;err.hidden=false}
 },{kind:"secondary",glyph:"plus",full:true});
 operationForm("Nova venda","Adicione itens e envie para pendentes.",[text("grupo","Grupo comprador"),currencyField,area("reason","Motivo (opcional)",{required:false,maxlength:500}),heading("Itens"),chestField,itemField,grid(quantity,price),err,add,cart],"sale_create",v=>{if(!arr.length)throw Error("Adicione pelo menos um item.");return {grupo:required(v.grupo,"o grupo"),moeda:v.moeda,items:arr,reason:String(v.reason||"").trim()}},{save:"Registrar venda",message:"Venda pendente registrada."});
}
screens.fabricacao=d=>{
 const recipes=objects(d.recipes),prod=dict(d.production),inProgress=objects(prod.in_progress),history=objects(prod.history).slice().reverse(),inv=d.inventario;
 const recipeCard=r=>box(between(label(val(r.produto)),badge(money(r.custo_unit,r.moeda))),sub(objects(r.materiais).map(m=>qty(m.qtd_unit)+" × "+val(m.display||m.item)).join(" · ")),api.can("fabricacao.write")?grid(button("Fabricar",()=>productionStart(r,inv),{glyph:"factory"}),button("Excluir",()=>{if(inProgress.some(x=>String(x.recipe_id)===String(r.id))){showToast("Existe produção em andamento com esta receita.");return}confirmOp("Excluir receita","Excluir esta receita?","recipe_delete",{id:String(r.id)},"Receita excluída.")},{kind:"danger",glyph:"trash"})):null);
 const productionCard=x=>box(between(label(val(x.produto)),badge(qty(x.qtd)+" un.")),detailRow("Custo",recipes.find(r=>String(r.id)===String(x.recipe_id))?.moeda?money(x.custo_total,recipes.find(r=>String(r.id)===String(x.recipe_id)).moeda):val(x.custo_total)),sub("Início: "+stamp(x.started_ts||x.started)),tabs.fabricacao==="andamento"&&api.can("fabricacao.write")?button("Concluir produção",()=>productionFinish(x,inv),{glyph:"check",full:true}):sub("Concluída: "+stamp(x.finished_ts||x.finished)));
 return stack(heading("Fabricação","Receitas e acompanhamento",api.can("fabricacao.write")?button("Receita",()=>recipeForm(),{glyph:"plus",small:true}):null),grid(box(sub("Receitas"),h("strong",{class:"big"},String(recipes.length))),box(sub("Em andamento"),h("strong",{class:"big warn"},String(inProgress.length)))),
 tabBar([["receitas","Receitas"],["andamento","Em andamento"],["historico","Histórico"]],tabs.fabricacao,k=>{tabs.fabricacao=k;renderCurrent()}),
 ...paginate("fabricacao-"+tabs.fabricacao,tabs.fabricacao==="receitas"?recipes:tabs.fabricacao==="andamento"?inProgress:history,tabs.fabricacao==="receitas"?recipeCard:productionCard));
};
function materialLines(s){
 const a=String(s||"").split("\n").map(x=>x.trim()).filter(Boolean).map(line=>{const i=line.lastIndexOf("=");if(i<1)throw Error("Use uma linha por material: Nome=Quantidade.");return [required(line.slice(0,i),"o material"),qnum(line.slice(i+1))]});
 if(!a.length||a.length>100||new Set(a.map(x=>x[0].toLowerCase())).size!==a.length)throw Error("Informe de 1 a 100 materiais distintos.");return a;
}
function recipeForm(){operationForm("Criar receita","Cadastre os materiais por unidade produzida.",[text("produto","Produto"),select("moeda","Moeda",moneyOptions),text("custo","Custo por unidade",{inputmode:"decimal",value:"0"}),area("materiais","Materiais e quantidades",{placeholder:"Material A=2\nMaterial B=5",maxlength:10000})],"recipe_create",v=>({produto:required(v.produto,"o produto"),moeda:v.moeda,custo_unit:amount(v.custo,true),materiais:materialLines(v.materiais).map(([display,qtd_unit])=>({display,qtd_unit}))}),{message:"Receita criada."})}
function productionStart(r,inv){const choices=chestOptions(inv);if(!choices.length)return showToast("Nenhum baú disponível.");operationForm("Iniciar fabricação",val(r.produto),[select("chest","Baú de origem",choices),text("qtd","Quantidade",{inputmode:"numeric"}),area("reason","Motivo (opcional)",{required:false,maxlength:500})],"production_start",v=>({id:String(r.id),chest:v.chest,qtd:qnum(v.qtd),reason:String(v.reason||"").trim()}),{message:"Produção iniciada."})}
function productionFinish(x,inv){const choices=chestOptions(inv);if(!choices.length)return showToast("Nenhum baú disponível.");operationForm("Concluir produção",val(x.produto)+" · "+qty(x.qtd)+" unidade(s)",[select("chest","Baú de destino",choices),area("reason","Motivo (opcional)",{required:false,maxlength:500})],"production_finish",v=>({id:String(x.id),chest:v.chest,reason:String(v.reason||"").trim()}),{message:"Produção concluída."})}
screens.lavagem=d=>{
 const choices=chestOptions(d.inventario);
 return stack(heading("Lavagem","Registro do módulo operacional existente."),box(ico("ops"),label("Nova operação"),sub("Escolha o baú e informe os dados. A validação usa os dados da demo."),api.can("lavagem.write")?button("Registrar",()=>{
  if(!choices.length)return showToast("Nenhum baú disponível.");
  operationForm("Registrar lavagem","Módulo de simulação operacional do InControl.",[select("chest","Baú",choices),select("moeda","Moeda",moneyOptions),text("dirty","Quantidade",{inputmode:"numeric"}),text("pct","Percentual (%)",{inputmode:"decimal"})],"wash",v=>{const pct=Number(String(v.pct).replace(",","."));if(!String(v.pct).trim()||!Number.isFinite(pct)||pct<0||pct>100)throw Error("Percentual inválido.");return {chest:v.chest,moeda:v.moeda,dirty:qnum(v.dirty),pct}},{message:"Operação registrada."})
 },{glyph:"plus",full:true}):null));
};
screens.notas=d=>{
 const list=objects(dict(d.pasta_pessoal)[String(api.user.id)]).slice().reverse();
 return stack(heading("Pasta pessoal","Suas anotações e registros",api.can("notas.write")?button("Nova",()=>noteForm(),{glyph:"plus",small:true}):null),
 ...paginate("notas",list,n=>box(between(label(val(n.titulo)),badge(val(n.categoria,"Geral"))),sub(stamp(n.ts)),h("p",{class:"preline"},String(n.conteudo||"").slice(0,350)+(String(n.conteudo||"").length>350?"…":"")),grid(button("Ler",()=>showDetails(val(n.titulo),h("p",{class:"details-text"},val(n.conteudo))),{kind:"secondary"}),api.can("notas.write")?button("Editar",()=>noteForm(n),{kind:"secondary",glyph:"edit"}):null))));
};
function noteForm(n){
 operationForm(n?"Editar nota":"Nova nota","Use apenas exemplos. Ao recarregar, as notas serão descartadas.",[text("titulo","Título",{value:n?.titulo||""}),text("categoria","Categoria",{value:n?.categoria||"Geral",maxlength:100}),area("conteudo","Conteúdo",{value:n?.conteudo||"",required:false})],n?"note_edit":"note_create",v=>({titulo:required(v.titulo,"o título"),categoria:required(v.categoria,"a categoria",100),conteudo:String(v.conteudo||""),...(n?{id:String(n.id),expected:Object.fromEntries(["titulo","categoria","conteudo","ts"].map(k=>[k,n[k]??""]))}:{})}),{message:"Nota salva."})
}
screens.metas=d=>{
 const all=objects(d.metas),mine=all.filter(m=>roleMatches(api.user,m.cargos)),items=tabs.metas==="todas"&&api.can("metas.manage")?all:mine,p=period();
 const materialList=m=>Array.isArray(m.materiais)?m.materiais:String(m.materiais||"").split("\n").filter(Boolean);
 const render=m=>{
  const mat=materialList(m),mineProgress=dict(dict(dict(m.progress)[p])[String(api.user.id)]),targets=dict(m.targets);
  const lines=mat.map(k=>{const n=Number(mineProgress[k]||0),t=Number(targets[k]||0);return h("div",{class:"stack-sm"},between(sub(k),h("strong",{},qty(n)+" / "+qty(t))),h("progress",{class:"progress",max:Math.max(t,1),value:Math.max(0,Math.min(n,t||1)),"aria-label":k}))});
  return box(between(label(val(m.titulo)),badge("Entrega: "+val(m.entrega))),sub(m.cargos?"Cargos: "+m.cargos:"Todos os cargos"),...lines,
    roleMatches(api.user,m.cargos)&&api.can("metas.write")?button("Registrar progresso",()=>metaProgress(m,mat),{glyph:"plus",full:true}):null,
    api.can("metas.manage")?grid(button("Relatório",()=>metaReport(m,mat,p),{kind:"secondary"}),button("Excluir",()=>confirmOp("Excluir meta","Excluir esta meta e seus progressos?","meta_delete",{id:String(m.id)},"Meta excluída."),{kind:"danger",glyph:"trash"})):null);
 };
 return stack(heading("Metas","Semana iniciada em "+uiDate(p),api.can("metas.manage")?button("Nova",metaForm,{glyph:"plus",small:true}):null),api.can("metas.manage")?grid(button("Minhas metas",()=>{tabs.metas="minhas";renderCurrent()},{kind:tabs.metas==="minhas"?"":"secondary"}),button("Todas",()=>{tabs.metas="todas";renderCurrent()},{kind:tabs.metas==="todas"?"":"secondary"})):null,
 api.can("metas.manage")?button("Emitir cobrança de metas",()=>confirmOp("Cobrar metas","A demo criará relatórios e lembretes locais.","meta_charge",{},"Cobrança emitida."),{kind:"secondary",glyph:"bell",full:true}):null,
 ...paginate("metas-"+tabs.metas,items,render));
};
function metaProgress(m,mat){if(!mat.length)return showToast("Meta sem materiais.");operationForm("Registrar progresso",val(m.titulo),[select("material","Material",mat),text("qty","Quantidade",{inputmode:"numeric"})],"meta_progress",v=>({id:String(m.id),material:v.material,qty:qnum(v.qty)}),{message:"Progresso registrado."})}
function metaReport(m,mat,p){
 const week=dict(dict(m.progress)[p]);
 showDetails("Progresso da equipe",stack(sub("Registros do período "+uiDate(p)),...Object.entries(week).map(([id,vals])=>box(label("Usuário #"+id),...mat.map(k=>detailRow(k,qty(dict(vals)[k]||0)+" / "+qty(dict(m.targets)[k]||0))))),Object.keys(week).length?null:empty("Ainda não há progresso neste período.")));
}
function metaForm(){
 const days=h("div",{class:"check-grid"},["Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo"].map((n,i)=>check("day"+i,n)));
 operationForm("Criar meta","Defina alvos e agendamento das cobranças.",[text("titulo","Título"),area("materiais","Materiais e alvos",{placeholder:"Ferro=100\nTecido=50",maxlength:10000}),text("entrega","Entrega",{value:"SEXTA"}),text("cargos","Cargos (vazio = todos)",{required:false,maxlength:1000,placeholder:"01, User"}),label("Dias de cobrança"),days,text("hora","Horário",{type:"time",value:"12:00"})],"meta_create",v=>{const pairs=materialLines(v.materiais);return {titulo:required(v.titulo,"o título"),materiais:pairs.map(x=>x[0]),targets:Object.fromEntries(pairs),entrega:required(v.entrega,"a entrega"),cargos:String(v.cargos||""),charge_days:Array.from({length:7},(_,i)=>i).filter(i=>v["day"+i]),charge_time:v.hora}},{message:"Meta criada."});
}
const absenceCard=a=>box(between(label(val(a.usuario||"Ausência")),badge(val(a.status),a.justificada?"green":"amber")),sub(uiDate(a.data)+" · "+val(a.hora)),h("p",{class:"preline"},val(a.motivo)),h("div",{class:"row wrap"},badge(a.justificada?"Justificada":"Sem justificativa",a.justificada?"green":"amber"),a.atrasado?badge("Atraso","amber"):null));
screens.ausencias=d=>{
 const rows=objects(d.ausencias).filter(a=>String(a.user_id)===String(api.user.id)).slice().reverse();
 return stack(heading("Minhas ausências","Registro individual e histórico",api.can("ausencias.write")?button("Registrar",absenceForm,{glyph:"plus",small:true}):null),...paginate("ausencias",rows,absenceCard));
};
function absenceForm(){
 const now=day();
 operationForm("Registrar ausência","Informe o período e o motivo.",[text("de","De",{type:"date",value:now}),text("ate","Até",{type:"date",value:now}),select("status","Status",["FALTOU","SAIU MAIS CEDO","NÃO COMPARECEU"]),area("motivo","Motivo",{maxlength:2000}),check("justificada","Justificada"),check("atrasado","Atrasado")],"absence_create",v=>{const n=(Date.parse(v.ate+"T00:00:00Z")-Date.parse(v.de+"T00:00:00Z"))/86400000;if(!Number.isFinite(n)||n<0||n>=366)throw Error("Confira o intervalo (até 366 dias).");return {de:v.de,ate:v.ate,motivo:required(v.motivo,"o motivo",2000),status:v.status,justificada:v.justificada,atrasado:v.atrasado}},{message:"Ausência registrada."});
}
let adminQuery="",absenceQuery="",logQuery="";
function searchField(placeholder,value,onInput){return h("input",{class:"search",type:"search",placeholder,value,"aria-label":placeholder,oninput:e=>onInput(e.target.value)})}
function filteredSearch(value,candidates){const needle=String(value).trim().toLocaleLowerCase("pt-BR");return !needle||candidates.some(x=>String(x??"").toLocaleLowerCase("pt-BR").includes(needle))}
screens.admin_ausencias=d=>{
 const all=objects(d.ausencias).slice().reverse(),host=h("div",{class:"stack"});function update(q){absenceQuery=q;const rows=all.filter(a=>filteredSearch(q,[a.usuario,a.user_id,a.status,a.data]));host.replaceChildren(...paginate("admin-ausencias",rows,absenceCard))}
 update(absenceQuery);return stack(heading("Ausências da equipe",all.length+" registros"),searchField("Buscar usuário, status ou data",absenceQuery,update),host);
};
function manageTarget(u){return api.admin||api.staff&&group(api.user)===group(u)&&!["admin","gerente","01","02","03"].includes(role(u.cargo))&&(!String(u.cargo).startsWith("r_")||api.owner)}
screens.admin_users=d=>{
 const all=objects(d.users).slice().sort(orderUser),host=h("div",{class:"stack"});
 const render=u=>box(row(ico("user"),h("div",{class:"grow"},label(val(u.nome)),sub("#"+val(u.id)+" · "+val(u.user||u.grupo||u.familia))),badge(val(u.cargo_nome||u.cargo))),sub("Grupo: "+val(u.grupo||u.familia)),h("div",{class:"row wrap"},
   button("Perfil",()=>showDetails(val(u.nome),stack(detailRow("ID",val(u.id)),detailRow("Cargo",val(u.cargo_nome||u.cargo)),detailRow("Grupo",val(u.grupo||u.familia)),detailRow("Telefone",val(u.telefone)),detailRow("Especialidade",val(u.especialidade)),h("p",{class:"preline"},val(u.obs)))),{kind:"secondary",small:true}),
   group(u)===group(api.user)?button("Pasta",async()=>{if(working)return;busy(true);try{const notes=await api.store("pasta_pessoal");showDetails("Pasta • "+val(u.nome),stack(...objects(notes[String(u.id)]).map(n=>box(label(val(n.titulo)),sub(val(n.categoria)),h("p",{class:"preline"},val(n.conteudo)))),objects(notes[String(u.id)]).length?null:empty("Nenhuma nota encontrada.")))}catch(e){if(!sessionFailure(e))showToast(e.message)}finally{busy(false)}},{kind:"secondary",small:true}):null,
   manageTarget(u)&&u.id!=="1"?button("Editar",()=>userForm(u),{kind:"secondary",glyph:"edit",small:true}):null,
   api.admin&&role(u.cargo)!=="admin"&&Number(u.id)!==1?button("Excluir",()=>confirmCall("Excluir usuário","Excluir "+val(u.nome)+"? Esta alteração encerra as sessões associadas.",()=>api.adminWrite("DELETE","/admin/users/"+encodeURIComponent(u.id)),"Usuário excluído."),{kind:"danger",glyph:"trash",small:true}):null));
 function update(q){adminQuery=q;host.replaceChildren(...paginate("admin-users",all.filter(u=>filteredSearch(q,[u.nome,u.user,u.id,u.cargo,u.grupo||u.familia])),render))}
 update(adminQuery);return stack(heading("Usuários",all.length+" usuário(s)",null),searchField("Buscar nome, ID ou cargo",adminQuery,update),host)
};

function userForm(user){
 const options=data.users.map(x=>x.cargo).filter(x=>x!=="Admin")
 api.request("GET","/v2/roles").then(r=>showForm("Cargo de "+user.nome,"Equipe de exemplo",[select("cargo","Cargo",[...new Set(options)].map(c=>[c,c]).concat(r.roles.map(x=>[x.id,x.name])),user.cargo)],async v=>{await api.adminWrite("PATCH","/admin/users/"+user.id,{...user,cargo:v.cargo});return "Cargo atualizado."}))
}
let groupChoice="";
const PERM_NAMES={avisos:"Avisos",baus:"Baús",dinheiro:"Saldo e dinheiro",vendas:"Vendas",fabricacao:"Fabricação",lavagem:"Lavagem (simulação)",metas:"Metas",ausencias:"Ausências",notas:"Pasta pessoal",logs:"Logs"};
const CAT_NAMES={avisos:"Avisos",baus:"Logs de baús",dinheiro:"Logs de dinheiro",vendas:"Vendas",fabricacao:"Fabricações"};
const permName=p=>{const [m,a]=p.split(".");return (PERM_NAMES[m]||m)+" · "+({view:"Acessar",write:"Operar",manage:"Administrar",team:"Ver equipe"}[a]||a)};
function roleForm(r){const list=data.roles.catalog||[];showForm(r?"Editar cargo":"Criar cargo","Os privilégios administrativos da conta de gestão são protegidos. Permissões de escrita incluem a leitura necessária.",[text("name","Nome do cargo",{value:r?.name||"",maxlength:60}),heading("Permissões"),...list.map(p=>check("perm_"+p,permName(p),r?.permissions?.includes(p)))],async v=>{const permissions=list.filter(p=>v["perm_"+p]);await api.adminWrite("POST","/v2/roles",{grupo:groupChoice,id:r?.id,name:required(v.name,"o cargo",60),permissions});return "Cargo salvo."})}
screens.configuracoes=d=>stack(heading("Cargos da equipe",null,button("Novo cargo",()=>roleForm(),{glyph:"plus",small:true})),...objects(d.roles.roles).map(r=>box(label(r.name),sub(r.permissions.map(permName).join(" · ")),button("Editar",()=>roleForm(r)))),button("Ver registros do Discord",preview));
screens.status=d=>stack(heading("Sistema","Diagnóstico e versões"),box(between(label("API"),badge(d.status?.ok?"Online":"Indisponível",d.status?.ok?"green":"red")),detailRow("Versão do cliente",VERSION),detailRow("Versão da API",val(d.status?.version)),detailRow("Versão mínima",val(d.status?.minimum)),detailRow("Manutenção",d.status?.maintenance?"Ativa":"Inativa")),button("Verificar novamente",()=>show("status"),{glyph:"refresh",kind:"secondary"}),h("a",{href:PRODUCT_URL,target:"_blank",rel:"noopener noreferrer"},"Página oficial e atualizações"));
screens.solicitacoes=d=>stack(heading("Solicitações","Cadastros pendentes de aprovação"),...paginate("requests",objects(d.requests),r=>box(between(label(val(r.nome)),badge("Pendente","amber")),sub("ID "+val(r.id)+" · "+val(r.grupo)),timeLine(r),grid(button("Aceitar",()=>confirmCall("Aceitar solicitação","Confirme a identidade do solicitante antes de aprovar.",()=>api.adminWrite("POST","/admin/requests/"+encodeURIComponent(r.id)+"/accept"),"Solicitação aceita."),{glyph:"check"}),button("Recusar",()=>confirmCall("Recusar solicitação","Recusar o pedido de "+val(r.nome)+"?",()=>api.adminWrite("POST","/admin/requests/"+encodeURIComponent(r.id)+"/reject"),"Solicitação recusada."),{kind:"danger"})))));
screens.logs=d=>{
 const all=objects(d.logs).slice().reverse(),audit=objects(d.audit?.logs),host=h("div",{class:"stack"});
 const events={bau_inventario_substituido:"Inventário substituído",role_saved:"Cargo configurado",role_deleted:"Cargo excluído",webhook_configured:"Webhook configurado",webhook_removed:"Webhook removido",aviso_criado:"Aviso publicado",bau_mov:"Movimentação de baú",sd_mov:"Movimentação de saldo",venda_pendente_criada:"Venda pendente",venda_confirmada:"Venda confirmada",venda_pendente_cancelada:"Venda cancelada",receita_criada:"Receita criada",receita_excluida:"Receita excluída",producao_iniciada:"Produção iniciada",producao_concluida:"Produção concluída",ausencia_registrada:"Ausência registrada",meta_cobrada:"Cobrança de meta",notice_create:"Aviso publicado",note_create:"Nota criada",note_edit:"Nota editada",meta_progress:"Progresso de meta"};
 const card=x=>box(between(label(events[x.event]||val(x.event)),ico("clock")),sub(userName(x)+" · "+stamp(x.ts)),button("Detalhes",()=>showDetails("Detalhes do registro",stack(detailRow("Evento",val(x.event)),detailRow("Usuário",userName(x)),sub(stamp(x.ts)),h("p",{class:"preline"},JSON.stringify(dict(x.meta),null,2)))),{kind:"secondary",small:true}));
 function update(q){logQuery=q;host.replaceChildren(...paginate("logs",all.filter(x=>filteredSearch(q,[x.event,userName(x),x.ts])),card))}
 let auditMode=false;
 const updateMode=()=>{const needle=logQuery;host.replaceChildren(...paginate(auditMode?"audit":"logs", (auditMode?audit:all).filter(x=>filteredSearch(needle,[x.event,userName(x),x.ts])),card),auditMode&&d.audit?.next?button("Carregar mais da auditoria",async()=>{try{const page=await api.request("GET","/v2/logs?before="+encodeURIComponent(d.audit.next));audit.push(...objects(page.logs));d.audit.next=page.next;limits.audit=audit.length;updateMode()}catch(e){showToast(e.message)}},{kind:"secondary"}):null)};
 updateMode();return stack(heading("Histórico de atividades","Auditoria V2 e registros operacionais"),grid(button("Auditoria V2",()=>{auditMode=true;updateMode()},{kind:"secondary"}),button("Registros recentes",()=>{auditMode=false;updateMode()},{kind:"secondary"})),searchField("Buscar evento ou usuário",logQuery,q=>{logQuery=q;updateMode()}),host)
};
screens.grupos=d=>stack(heading("Grupos","Consulta de licenciamento e validade"),...paginate("grupos",objects(d.groups),g=>box(between(label(val(g.nome)),badge(g.ativo===false?"Inativo":"Ativo",g.ativo===false?"red":"green")),detailRow("Vencimento",uiDate(g.expira_em)||"—"))),sub("Nesta versão, o cadastro e a alteração de grupos continuam no fluxo administrativo já existente. A tela mobile é somente consulta."));

function preview(){
 showDetails("Discord · simulação",stack(sub("Nada é enviado ao Discord."),...(events.length?events.map(e=>box(label(e.title),sub(e.description||""),...e.fields.map(f=>detailRow(f.name,f.value)))):[sub("Confirme uma venda para ver os registros aqui.")])) )
}
async function init(){
 demo=true
 $("#reset").onclick=()=>location.reload()
 $("#records").onclick=preview
 $("#sale").onclick=()=>show("vendas")
 await api.login("demo","demo")
 await show("home")
}
init().catch(()=>{$("#content").textContent="Não foi possível iniciar a demo. Recarregue a página."})
