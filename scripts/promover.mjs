// Gera a produção (index.html + app/) a partir do staging (staging.html + staging/).
// Uso: node scripts/promover.mjs  — só depois de o staging estar aprovado.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const raiz=new URL('../',import.meta.url), ler=f=>fs.readFileSync(new URL(f,raiz)), gravar=(f,t)=>fs.writeFileSync(new URL(f,raiz),t);
const troca=t=>t.replaceAll('./staging/','./app/').replaceAll('staging/documentos.js','app/documentos.js');
fs.mkdirSync(new URL('app/',raiz),{recursive:true});
const arquivos=fs.readdirSync(new URL('staging/',raiz)).filter(f=>/\.(js|css|png)$/.test(f));
for(const f of arquivos){
  if(f.endsWith('.png')){gravar('app/'+f,ler('staging/'+f));continue;}
  let t=troca(ler('staging/'+f).toString());
  if(f==='staging.css')t=t.replace(/\.staging \.topbar \.brand::after,[\s\S]*?\}\n/,'').replaceAll('.staging ','.producao ').replace(' — só no staging','');
  gravar('app/'+(f==='staging.css'?'app.css':f),t);
}
let html=troca(ler('staging.html').toString()).replace('./app/staging.css','./app/app.css').replace('<body class="staging">','<body class="producao">');
// versão no endereço: quem já abriu o site recebe os arquivos novos, não os guardados no navegador
html=html.replace(/(src|href)="\.\/(app\/[^"]+|ceftriaxona-card\.js)"/g,(_,a,f)=>a+'="./'+f+'?v='+createHash('sha1').update(ler(f)).digest('hex').slice(0,8)+'"');
if(/staging/i.test(html))throw new Error('sobrou referência ao staging no index.html');
gravar('index.html',html);
console.log('produção gerada:',arquivos.length,'arquivos');
