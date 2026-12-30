export const VERSION="2.0.0";
export const PRODUCT_URL="https://www.insolucoesdigitais.com.br/produtos/incontrol";
export const STAFF=new Set(["admin","gerente","01","02","03"]);
export const role=r=>({1:"01",2:"02",3:"03","cargo 01":"01","cargo 02":"02","cargo 03":"03",c01:"01",c02:"02",c03:"03"}[String(r??"").trim().toLowerCase()]??String(r??"").trim().toLowerCase());
export const group=u=>String(u?.grupo||u?.familia||"").trim().toLowerCase();
export const roleMatches=(u,raw)=>!raw||(typeof raw==="string"&&!raw.trim())||(Array.isArray(raw)&&!raw.length)||(Array.isArray(raw)?raw:typeof raw==="string"?raw.split(/[,;\n]/):[]).some(v=>role(v)===role(u?.cargo));
export const orderUser=(a,b)=>(["admin","01","02","03","gerente"].indexOf(role(a.cargo))+6)%6-(["admin","01","02","03","gerente"].indexOf(role(b.cargo))+6)%6||String(a.nome||"").localeCompare(String(b.nome||""),"pt-BR");
const messages={
  chest_conflict:"O estoque mudou desde a abertura. Atualize e confira antes de substituir.",empty_confirmation_required:"Confirme explicitamente o esvaziamento.",invalid_role:"Selecione um cargo válido.",role_taken:"Já existe cargo com esse nome.",role_in_use:"Esse cargo ainda está atribuído a usuários.",invalid_permissions:"Permissões inválidas.",recipe_in_use:"Há fabricação em andamento usando esta receita.",invalid_webhook:"Use o endereço HTTPS oficial do webhook do Discord.",webhook_key_missing:"O servidor ainda não está configurado para webhooks.",maintenance:"O InControl está em manutenção. Tente novamente mais tarde.",
  invalid_login:"Usuário ou senha incorretos.",missing_credentials:"Confira o login e a senha.",rate_limited:"Muitas tentativas. Aguarde e tente novamente.",
  forbidden:"Você não tem permissão para esta ação.",group_inactive:"Seu grupo está inativo.",group_expired:"A validade do seu grupo expirou.",
  group_not_found:"Grupo não encontrado.",group_invalid_date:"Validade do grupo inválida.",inactive_user:"Usuário inativo.",invalid_token:"Sessão encerrada. Entre novamente.",
  missing_token:"Entre novamente.",insufficient_stock:"Estoque insuficiente.",insufficient_balance:"Saldo insuficiente.",chest_not_empty:"Esvazie o baú primeiro.",
  chest_not_found:"Baú não encontrado. Atualize a tela.",sale_not_pending:"A venda não está mais pendente.",production_not_pending:"A produção não está mais pendente.",
  recipe_not_found:"Receita não encontrada.",meta_not_found:"Meta não encontrada.",note_conflict:"A nota foi alterada em outra sessão. Reabra a edição.",
  invalid_quantity:"Quantidade inválida.",invalid_amount:"Valor inválido.",invalid_items:"Confira os materiais e quantidades.",invalid_payload:"Confira os dados informados.",
  invalid_date:"Confira as datas.",invalid_schedule:"Confira dias e horário.",invalid_percentage:"Percentual inválido.",already_exists:"Já existe um registro com esse ID.",
  user_taken:"Nome de usuário indisponível.",client_update_required:"Atualize o aplicativo.",update_required:"Atualização obrigatória.",operation_id_conflict:"Operação conflitante. Consulte o histórico.",
  invalid_existing_data:"Dados existentes inválidos. Consulte a administração.",unknown_operation:"Operação indisponível nesta versão da API.",
  operation_unconfirmed:"Operação não confirmada. Confira o histórico.",not_found:"Registro não encontrado.",network:"Não foi possível conectar. Confira sua internet."
};
const sessionErrors=new Set(["group_inactive","group_expired","group_not_found","group_invalid_date","inactive_user"]);
const shapes={usuarios:[],avisos:[],ausencias:[],logs:[],inventario:{},recipes:[],production:{},sd:[],metas:[],pasta_pessoal:{},sales:[],grupos:[]};
const isObj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export const stable=v=>JSON.stringify(sortObject(v));
function sortObject(v){return Array.isArray(v)?v.map(sortObject):isObj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortObject(v[k])])):v;}
export class ApiError extends Error {
  constructor(message,code="",status=0,ambiguous=false){super(message);this.code=code;this.status=status;this.ambiguous=ambiguous;}
}
export class Client{
  constructor(fetcher){this.fetcher=fetcher;this.token="";this.user={};this.generation=0;this.required=false;this.pending=new Map();this.context=null;}
  get staff(){return STAFF.has(role(this.user.cargo))}
  can(permission){return Boolean(this.context?.permissions?.includes(permission))}
  get owner(){return this.context?.manage_settings===true}
  async refreshContext(){const c=await this.request("GET","/v2/context");if(!Array.isArray(c?.permissions))throw new ApiError("Permissões não confirmadas.");this.context=c;return c}
  get admin(){return role(this.user.cargo)==="admin"}
  clear(){this.token="";this.user={};this.context=null;this.pending.clear();this.generation++;}
  async request(method,path,{payload,auth=true,timeout=method==="GET"?15000:32000}={}){
    if(this.required&&path!=="/auth/logout"&&path!=="/public/version")throw new ApiError(messages.update_required,"update_required",426);
    if(auth&&!this.token)throw new ApiError(messages.missing_token,"missing_token",401);
    if(!/^\/(?!\/)/.test(path))throw new Error("Invalid path");
    const g=this.generation, headers={"Accept":"application/json","X-InControl-Mobile":"1"};
    if(auth)headers.Authorization="Bearer "+this.token;
    if(payload!==undefined)headers["Content-Type"]="application/json";
    const c=new AbortController(), timer=setTimeout(()=>c.abort(),timeout);
    let r,data;
    try{
      r=await this.fetcher(new URL("./api"+path,document.baseURI),{method,headers,body:payload===undefined?undefined:JSON.stringify(payload),cache:"no-store",credentials:"omit",redirect:"error",signal:c.signal});
      try{data=await r.json()}catch{throw new ApiError("Resposta inválida do servidor.","invalid_response",r.status,method!=="GET")}
    }catch(e){
      if(e instanceof ApiError)throw e;
      throw new ApiError(messages.network,"network",0,method!=="GET");
    }finally{clearTimeout(timer)}
    if(g!==this.generation)throw new ApiError("Sessão alterada. Entre novamente.","invalid_token",401);
    const code=isObj(data)?data.error||"":"";
    if(r.status===426&&code==="update_required"){this.required=true;this.clear();}
    else if(auth&&(r.status===401||(r.status===403&&sessionErrors.has(code))))this.clear();
    if(!r.ok)throw new ApiError(messages[code]||(r.status>=500?"Servidor indisponível. Tente novamente.":"Não foi possível concluir a solicitação."),code,r.status,method!=="GET"&&(r.status>=500||[408,429].includes(r.status)));
    return data;
  }
  async version(){return this.request("GET","/public/version",{auth:false})}
  async login(login,password){
    this.clear();
    const data=await this.request("POST","/auth/login",{auth:false,payload:{login,password}});
    if(!isObj(data)||typeof data.token!=="string"||!/^[a-f0-9]{64}$/.test(data.token)||!isObj(data.user)||!String(data.user.id||""))throw new ApiError("Resposta de autenticação inválida.");
    this.token=data.token;this.user=data.user;return data.user;
  }
  async logout(){try{if(this.token)await this.request("POST","/auth/logout")}finally{this.clear()}}
  async store(key,auth=true){
    if(!Object.hasOwn(shapes,key))throw new Error("Invalid dataset");
    let d;
    try{d=await this.request("GET","/store/"+key,{auth})}
    catch(e){if(e instanceof ApiError&&e.status===404&&e.code==="not_found"&&!["usuarios","grupos"].includes(key))return structuredClone(shapes[key]);throw e;}
    if(Array.isArray(shapes[key])?!Array.isArray(d):!isObj(d))throw new ApiError("Formato de dados inesperado.","invalid_response");
    return d;
  }
  async profile(){
    const matches=(await this.store("usuarios")).filter(x=>isObj(x)&&String(x.id)===String(this.user.id));
    if(matches.length!==1){this.clear();throw new ApiError("Perfil não confirmado. Entre novamente.","invalid_token",401)}
    this.user=matches[0];return this.user;
  }
  async register(payload){return this.confirm(await this.request("POST","/auth/request",{auth:false,payload}))}
  confirm(data){if(!isObj(data)||data.ok!==true)throw new ApiError(messages.operation_unconfirmed,"operation_unconfirmed",0,true);return data;}
  async op(action,payload){
    const key=stable([action,payload]),[a,p]=JSON.parse(key),g=this.generation;
    const id=this.pending.get(key)||crypto.randomUUID();this.pending.set(key,id);
    try{
      const data=this.confirm(await this.request("POST","/operations",{payload:{action:a,payload:p,operation_id:id}}));
      this.pending.delete(key);return data;
    }catch(e){
      if(g===this.generation&&!e.ambiguous)this.pending.delete(key);
      if(e.ambiguous)throw new ApiError("Operação sem confirmação. Confira o histórico antes de tentar novamente. Dados idênticos mantêm o mesmo identificador nesta sessão.",e.code,e.status,true);
      throw e;
    }
  }
  async adminList(kind){const k={users:"users",requests:"requests",grupos:"grupos"}[kind];if(!k)throw new Error("Invalid list");const d=await this.request("GET","/admin/"+kind);if(!Array.isArray(d?.[k]))throw new ApiError("Resposta de administração inválida.");return d[k];}
  async adminWrite(method,path,payload){return this.confirm(await this.request(method,path,{payload}))}
}
export async function hashPassword(password){
  if(!globalThis.crypto?.subtle)throw new ApiError("Use um endereço HTTPS para enviar senhas.");
  const salt=crypto.getRandomValues(new Uint8Array(16)),encoder=new TextEncoder();
  const material=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
  const hash=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:210000},material,256));
  const b64=v=>btoa(String.fromCharCode(...v)).replace(/\+/g,"-").replace(/\//g,"_");
  return "pbkdf2_sha256$210000$"+b64(salt)+"$"+b64(hash);
}
export function parseVersion(v){if(typeof v!=="string"||!/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(?:\.(0|[1-9]\d{0,5}))?$/.test(v))return null;let a=v.split(".").map(Number);return [a[0],a[1],a[2]||0]}
export function older(a,b){const x=parseVersion(a),y=parseVersion(b);if(!x||!y)return false;for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]<y[i]}return false;}
