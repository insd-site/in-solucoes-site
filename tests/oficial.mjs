// Somente leitura. Não passa a chave nem grava visitas.
import {readFileSync} from 'node:fs'
const origin='https://www.insolucoesdigitais.com.br'
const rules=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url))).headers
for(const path of ['/','/privacidade.html','/termos.html','/painel/','/api/visitas']){
 try{
 const api=path==='/api/visitas'
 const r=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(12000)})
 const expected=[...rules[0].headers,...rules[path==='/painel/'?2:1].headers]
 const diffs=expected.filter(({key,value})=>{
 const actual=r.headers.get(key)||''
 if(key==='Cache-Control')return !actual.includes('no-store')
 if(key==='Strict-Transport-Security')return !(Number(actual.match(/max-age=(\d+)/i)?.[1])>=31536000)
 return actual!==value
 }).map(h=>h.key)
 const correct=api?r.status===401&&r.headers.get('cache-control')?.includes('no-store'):r.status===200&&(await r.text()).includes(path==='/painel/'?'Relatório privado':'href="./termos.html"')
 if(!correct||diffs.length)process.exitCode=1
 console.log(path,r.status,correct?'Resposta esperada':'Verificar implantação e configuração',diffs.length?'Revisar cabeçalhos '+diffs.join(', '):'Cabeçalhos OK')
 }catch{console.log(path,'Conexão indisponível');process.exitCode=1}
}
