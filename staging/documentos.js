/* Documentos que saem junto com a prescrição, já preenchidos:
 * receituário dos controlados (2 vias por folha), cartão da ceftriaxona e ficha GIF (só nome e idade).
 * Também conta os dias do antibiótico (D1, D2...) a partir da data da prescrição.
 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const esc=s=>escapeHtml(String(s==null?'':s));

  /* Listas A1, A2, A3, B1 e C1 da Portaria SVS/MS 344/98 (Anexo I, RDC 1.023/2026).
     A prometazina é expressamente excetuada pela norma. */
  const CONTROLADOS=new RegExp('\\b('+[
    'morfin','dimorf','fentan','alfentan','sufentan','remifentan','metadona','petidina','dolantina','oxicodona','codein','tramad','tramal','tapentadol','nalbufin','buprenorfin',
    'clonazepam','rivotril','diazepam','valium','midazolam','dormonid','lorazepam','alprazolam','bromazepam','nitrazepam','clobazam','flunitrazepam','clordiazepoxido','fenobarbital','gardenal','tiopental','zolpidem','carisoprodol','s?cetamina','escetamina','ketalar','metilfenidato',
    'haloperidol','haldol','clorpromazina','amplictil','levomepromazina','periciazina','tioridazina','risperidona','quetiapina','olanzapina','clozapina','aripiprazol','ziprasidona','sulpirida','tiaprida','droperidol',
    'etomidato','propofol','dexmedetomidina','flumazenil','naloxona','biperideno','carbonato de litio','litio',
    'fenitoin','hidantal','acido valproico','valproato','divalproato','carbamazepina','oxcarbazepina','levetiracetam','lacosamida','lamotrigina','topiramato','gabapentina','pregabalina','primidona',
    'amitriptilina','nortriptilina','imipramina','clomipramina','fluoxetina','sertralina','paroxetina','citalopram','escitalopram','venlafaxina','duloxetina','mirtazapina','trazodona','bupropiona','donepezila',
    'misoprostol','celecoxibe','proximetacaina','tetracaina'
  ].join('|')+')');
  /* Fora da portaria, mas dispensados com o kit de intubação. */
  const BLOQUEADORES=/\b(suxametonio|succinilcolina|rocuronio|(cis)?atracurio|pancuronio|vecuronio)/;
  const ANTIBIOTICOS=/\b(cef[a-z]+|rocefin|amoxicilina|ampicilina|oxacilina|penicilina|piperacilina|azitromicina|claritromicina|eritromicina|clindamicina|[a-z]*floxacino|gentamicina|amicacina|metronidazol|nitrofurantoina|sulfametoxazol|vancomicina|teicoplanina|meropenem|imipenem|ertapenem|doxiciclina|linezolida|polimixina|aztreonam|tigeciclina)/;
  const SEM_CONTAGEM=/benzatina|creme|pomada|colirio|gel\b|topic|oftalm/;

  const controlado=nome=>CONTROLADOS.test(norm(nome))||BLOQUEADORES.test(norm(nome));
  const vaiNaReceita=m=>typeof m.receita==='boolean'?m.receita:controlado(m.name);
  const antibiotico=m=>ANTIBIOTICOS.test(norm(m.name))&&!SEM_CONTAGEM.test(norm(m.name+' '+(m.via||'')));

  /* ---- datas ---- */
  const DIA=864e5;
  function lerData(t){
    const p=String(t||'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if(!p)return null;
    const d=Date.UTC(+p[3],+p[2]-1,+p[1]), x=new Date(d);
    return x.getUTCDate()===+p[1]&&x.getUTCMonth()===+p[2]-1?d:null;
  }
  const mostrarData=d=>{const x=new Date(d);return String(x.getUTCDate()).padStart(2,'0')+'/'+String(x.getUTCMonth()+1).padStart(2,'0')+'/'+x.getUTCFullYear();};
  // enquanto a data está sendo digitada vale a última completa: senão o D1 do antibiótico mudaria sozinho
  let ultimaData=null;
  const dataPrescricao=()=>{const d=lerData($('pDate').value); if(d!==null)ultimaData=d; return d??ultimaData??lerData(hojeBR());};

  /* Guarda a data do D1; o dia atual sai da data da prescrição. */
  function dia(m){
    const hoje=dataPrescricao();
    if(!Number.isFinite(m.atbInicio)||m.atbInicio>hoje)m.atbInicio=hoje;
    return Math.round((hoje-m.atbInicio)/DIA)+1;
  }
  const total=m=>{const n=parseInt(m.atbDias,10);return n>0?n:0;};
  function textoDia(m){
    if(!antibiotico(m))return '';
    return 'D'+dia(m)+(total(m)?' de '+total(m)+(total(m)===1?' dia':' dias'):'');
  }

  function todas(){
    const lista=meds.map(m=>({m,via:m.via,aprazo:m.aprazo==='__custom__'?(m.aprazoTexto||'').trim():m.aprazo,obs:m.obs}));
    solutions.forEach(s=>(s.meds||[]).forEach(m=>{
      const soro=s.base.name==='__custom__'?[s.customName,s.customDose]:[s.base.name,s.base.dose];
      lista.push({m,via:s.base.via,aprazo:s.aprazo==='__custom__'?(s.aprazoTexto||'').trim():s.aprazo,obs:s.obs,soro:soro.filter(Boolean).join(' ').trim()});
    }));
    return lista;
  }
  const achar=id=>todas().find(x=>x.m.id===id)?.m;

  /* ---- campos na tela ---- */
  function campoReceita(m,destaque){
    const auto=controlado(m.name);
    if(destaque!==undefined&&destaque!==auto)return '';
    return `<label class="med-receita"><input type="checkbox" ${vaiNaReceita(m)?'checked':''} onchange="Documentos.marcarReceita('${m.id}',this.checked)"> ${auto?'Receituário':'Sair também no receituário'}</label>`;
  }
  function campoDias(m){
    if(!antibiotico(m))return '';
    const d=dia(m),t=total(m);
    return `<div class="atb-dias"><span>Antibiótico: dia</span>
      <b>D</b><input type="text" inputmode="numeric" maxlength="3" aria-label="Dia atual do antibiótico" value="${d}" onchange="Documentos.mudarDia('${m.id}',this.value)">
      <span>de</span><input type="text" inputmode="numeric" maxlength="3" aria-label="Quantidade de dias do antibiótico" placeholder="?" class="${t?'':'atb-falta'}" value="${t||''}" onchange="Documentos.mudarTotal('${m.id}',this.value)">
      <span>dias</span><small>${t&&d>t?'⚠ passou do previsto':'início '+mostrarData(m.atbInicio)+(t?' · fim '+mostrarData(m.atbInicio+(t-1)*DIA):'')}</small></div>`;
  }
  function redesenhar(){renderMeds();renderSolutions();atualizarPreview();}
  function marcarReceita(id,on){const m=achar(id);if(m){m.receita=on;redesenhar();}}
  function mudarDia(id,v){
    const m=achar(id),n=parseInt(v,10);
    if(m&&n>0)m.atbInicio=dataPrescricao()-(n-1)*DIA;
    redesenhar();
  }
  function mudarTotal(id,v){const m=achar(id),n=parseInt(v,10);if(m)m.atbDias=n>0?String(n):'';redesenhar();}

  /* ---- posologia da ceftriaxona ---- */
  function intervalo(x){
    const ler=t=>{
      t=norm(t);
      const h=t.match(/(\d+)\s*(?:\/|em|x)\s*\d+\s*h/)||t.match(/a cada\s*(\d+)\s*h/);
      if(h)return Number(h[1]);
      if(/1\s*x\s*(ao|\/)\s*dia|uma vez ao dia|1 vez/.test(t))return 24;
      if(/2\s*x\s*(ao|\/)\s*dia/.test(t))return 12;
      return 0;
    };
    return ler(x.aprazo)||ler(x.m.dose);
  }
  // só a dose escrita vale; "1 frasco" usa a massa do nome. Sem dose, o cartão sai em branco.
  function gramas(m){
    const fr=norm(m.dose).trim().match(/^(\d+)\s*(?:frascos?|ampolas?|fa\b)/);
    for(const t of fr?[m.dose,m.name]:[m.dose]){
      const p=norm(t).match(/(\d+(?:[.,]\d+)?)\s*(mg|g)\b(?!\s*\/)/);
      if(p){
        // "1.000 mg": ponto de milhar
        const n=Number(/^\d+\.\d{3}$/.test(p[1])?p[1].replace('.',''):p[1].replace(',','.'));
        return (p[2]==='mg'?n/1000:n)*(fr&&t===m.name?Number(fr[1]):1);
      }
    }
    return 0;
  }
  const br=n=>String(Math.round(n*1000)/1000).replace('.',',');
  const ceftriaxonas=()=>todas().filter(x=>/ceftriaxona/.test(norm(x.m.name))).map(cartao);
  const ceftriaxona=()=>ceftriaxonas()[0]||null;
  function cartao(x){
    const g=gramas(x.m),h=intervalo(x);
    return {g:g?br(g):'',h,freq:h===24?'1x ao dia':h?h+'/'+h+'h':'',dias:total(x.m),dia:dia(x.m),m:x.m};
  }
  function documento(){
    const t=$('pDoc').value.trim(),n=t.replace(/\D/g,'');
    return {t,tipo:n.length===15?'CNS':'CPF'};
  }

  /* ---- folhas ---- */
  const estilo=document.createElement('style');
  estilo.id='documentosStyles';
  estilo.textContent=`
.doc-anexo{background:#fff;}
#gifSheet1{font-size:11.2px; line-height:1.34;}
#gifSheet1 .gif-box{padding:5px 10px; margin-bottom:6px;}
#gifSheet1 .gif-news td,#gifSheet1 .gif-news th{padding:3px;}
@media print{.doc-anexo{page-break-before:always !important; break-before:page !important;}}
#cefCardSheet .cef-folha,.cef-extra .cef-folha{position:relative; width:100%; aspect-ratio:1683/1190; container-type:inline-size; flex:none;}
.cef-extra{align-items:center; justify-content:center; overflow:hidden;}
.cef-extra .cef-original-page{display:block; width:100%; height:100%;}
.cef-folha span{position:absolute; font:600 1.02cqw/1.15 Arial,Helvetica,sans-serif; color:#000; white-space:nowrap; overflow:hidden;}
.cef-folha .c{text-align:center;}
.rec-sheet{flex-direction:row !important; font:11pt/1.4 Arial,Helvetica,sans-serif; color:#000;}
.rec-via{flex:1 1 0; min-width:0; display:flex; flex-direction:column; padding:3mm 5mm 2mm;}
.rec-via + .rec-via{border-left:1px dashed #999;}
.rec-topo{display:flex; justify-content:space-between; align-items:center; gap:4mm;}
.rec-topo>div{border:1.2px solid #000; padding:2mm 1.5mm; width:62mm; text-align:center; font-weight:700; font-size:7pt; line-height:1.3;}
.rec-topo img{width:60mm; height:auto;}
.rec-id{margin:5mm 0 4mm; line-height:1.7;}
.rec-id .linha{display:inline-block; border-bottom:1px solid #000; width:90mm;}
.rec-id{text-transform:uppercase;}
.rec-itens{flex:1; min-height:0; margin:0; padding:0 0 0 6mm; overflow:hidden; text-transform:uppercase;}
.rec-itens li{margin-bottom:4.5mm; overflow-wrap:anywhere;}
.rec-itens b{display:block;}
.rec-pe{display:flex; align-items:flex-end; justify-content:space-between; gap:6mm;}
.rec-pe .unidade{color:#777; font-weight:700; font-size:7pt; line-height:1.35; text-align:center;}
.rec-pe .assina{width:68mm; text-align:center; font-size:8.5pt; font-weight:700;}
.rec-pe .assina div{border-top:1px solid #000; padding-top:1mm; margin-top:14mm;}
.rec-data{font-weight:400;}`;
  document.head.appendChild(estilo);

  const logo=new URL('./staging/receituario-logo.png',document.baseURI).href;
  const RECEITA_MAX=3; // Portaria 344/98, art. 57: até 3 substâncias da lista C1 por receita
  function itemReceita(x){
    const m=x.m,nome=m.name.replace(/\s*\(uso interno da unidade\)/i,'').replace(/,\s*uso interno da unidade\)/i,')');
    const linha=[m.dose,x.via,x.aprazo].filter(Boolean).join(' — ');
    const extra=[m.useDil&&m.dil?m.dil:'',x.soro?'em '+x.soro:'',x.obs].filter(Boolean).join(' — ');
    return `<li><b>${esc(nome)}</b>${esc(linha)}${extra?'<br>'+esc(extra):''}</li>`;
  }
  function via(itens,inicio){
    const doc=documento(),nome=$('pName').value.trim(),data=$('pDate').value.trim();
    return `<div class="rec-via"><div class="rec-topo"><div>PREFEITURA MUNICIPAL DE CAMPO GRANDE<br>Secretaria Municipal de Saúde Pública<br>CNPJ 03.501.509/0001-06<br>RECEITUÁRIO DE USO EXCLUSIVO DA REDE MUNICIPAL DE SAÚDE<br>SESAU-URG- RG-01(VERSAO 03- 23/09/2019)</div><img src="${logo}" alt="Campo Grande — Prefeitura"></div>
      <div class="rec-id"><b>Nome:</b> ${nome?esc(nome):'<span class="linha">&nbsp;</span>'}${doc.t?`<br><b>${doc.tipo}:</b> ${esc(doc.t)}`:''}</div>
      <ol class="rec-itens" start="${inicio}">${itens.map(itemReceita).join('')}</ol>
      <div class="rec-pe"><div class="unidade">CRS COOPHAVILLA II<br>Dr. Waldeck F. Castro Maia<br>Coordenação de Urgência<br>Secretaria Municipal de Saúde Pública</div>
      <div class="assina">${data?`<span class="rec-data">Data: ${esc(data)}</span>`:''}<div>MÉDICO(A)</div></div></div></div>`;
  }
  const itensReceita=()=>todas().filter(x=>(x.m.name||'').trim()&&vaiNaReceita(x.m));

  function folhaCartao(c,img,primeira){
    const doc=documento(),nome=$('pName').value.trim(),hoje=dataPrescricao();
    // [x inicial, x final, y da linha] em pixels do formulário original (1683 x 1190)
    const VIAS=[
      {nome:[146,780,338],CPF:[414,782,373],CNS:[130,440,407],g:[483,522,530],f:[560,638,530],d:[683,731,530],col:[[87,261],[263,438],[440,616],[618,793]],lin:[562,611,660,709,758,807,856],h:49},
      {nome:[933,1564,337],CPF:[1199,1565,372],CNS:[918,1226,406],g:[1269,1308,528],f:[1345,1422,528],d:[1470,1517,528],col:[[874,1047],[1049,1223],[1225,1400],[1402,1576]],lin:[560,609,657,707,755,804,853],h:49}
    ];
    const pc=(v,t)=>(v/t*100).toFixed(3)+'%';
    // nome comprido diminui a letra para caber inteiro na linha
    const letra=(t,w)=>{const cabe=w/1683*100/(1.02*.74);return t.length>cabe?`;font-size:${(1.02*Math.max(.5,cabe/t.length)).toFixed(3)}cqw`:'';};
    const campo=([a,b,y],t,cl)=>t?`<span class="${cl||''}" style="left:${pc(a,1683)};width:${pc(b-a,1683)};bottom:${pc(1190-y,1190)}${cl?'':letra(t,b-a)}">${esc(t)}</span>`:'';
    const restantes=c.dias?Math.max(1,c.dias-c.dia+1):1;
    let html='';
    VIAS.forEach(v=>{
      html+=campo(v.nome,nome)+campo(v[doc.tipo],doc.t)+campo(v.g,c.g,'c')+campo(v.f,c.freq,'c')+campo(v.d,c.dias?String(c.dias):'','c');
      v.lin.forEach((y,i)=>{
        const n=primeira+i; if(n>=restantes)return;
        const base=y+v.h/2+8, cel=(k,t)=>campo([v.col[k][0],v.col[k][1],base],t,'c');
        html+=cel(0,'D'+(c.dia+n))+cel(1,mostrarData(hoje+n*DIA))+cel(2,[c.g?c.g+'g':'',c.freq].filter(Boolean).join(' '));
      });
    });
    return `<div class="cef-folha">${img}${html}</div>`;
  }
  function montarCartoes(cs){
    const base=$('cefCardSheet'); if(!base)return;
    document.querySelectorAll('.cef-extra').forEach(e=>e.remove());
    const img=base.querySelector('img').outerHTML;
    base.innerHTML=cs.length?folhaCartao(cs[0],img,0):img;
    // um cartão para cada ceftriaxona; mais de 7 dias não cabem na tabela e continuam em outra folha
    let n=1;
    cs.forEach((c,j)=>{for(let i=j?0:7;i===0||c.dias&&i<Math.min(c.dias-c.dia+1,42);i+=7){
      const f=document.createElement('div');
      f.id='cefCardSheet'+(++n); f.className='gif-sheet doc-anexo cef-extra';
      f.innerHTML=folhaCartao(c,img,i); document.body.appendChild(f);
    }});
  }
  // O restante da ficha é preenchido à mão pelo médico, enfermagem e farmácia.
  function montarGIF(){
    $('gif_nome').textContent=$('pName').value.trim();
    $('gif_idade').textContent=$('pAge').value.trim();
  }
  function montarReceitas(){
    document.querySelectorAll('.rec-sheet').forEach(e=>e.remove());
    const itens=itensReceita();
    for(let i=0;i<itens.length;i+=RECEITA_MAX){
      const f=document.createElement('div');
      f.id='receitaSheet'+(i/RECEITA_MAX+1); f.className='gif-sheet doc-anexo rec-sheet';
      const v=via(itens.slice(i,i+RECEITA_MAX),i+1);
      f.innerHTML=v+v; document.body.appendChild(f);
    }
  }
  if(!$('folhaBranca')){
    const f=document.createElement('div'); f.id='folhaBranca'; f.className='gif-sheet doc-anexo'; f.innerHTML='&nbsp;'; document.body.appendChild(f);
  }

  const montarOriginal=window.montarFichaGIF;
  window.montarFichaGIF=function(){
    const r=montarOriginal.apply(this,arguments),c=ceftriaxonas();
    montarGIF(); montarCartoes(c); montarReceitas();
    return r;
  };

  /* Ordem de impressão. Cada anexo começa na frente de uma folha: com "frente e
     verso" ligado, um não pode sair no verso do outro. */
  function folhas(){
    const ids=['printSheet','printSheet2'];
    ids.push(...Array.from(document.querySelectorAll('.folha-cont:not(.vazia)'),e=>e.id));
    const anexos=[];
    if(temCeftriaxona())anexos.push('cefCardSheet',...Array.from(document.querySelectorAll('.cef-extra'),e=>e.id));
    anexos.push(...Array.from(document.querySelectorAll('.rec-sheet'),e=>e.id));
    anexos.forEach(id=>{if(ids.length%2)ids.push('folhaBranca');ids.push(id);});
    return ids;
  }
  function resumo(){
    const itens=itensReceita();
    if(!itens.length)return '';
    const n=Math.ceil(itens.length/RECEITA_MAX);
    return 'RECEITUÁRIO (2 vias por folha): '+(n===1?'1 folha sai':n+' folhas saem')+' junto, preenchido com '+itens.map(x=>x.m.name.split(/\s+\d|\s+—|\s+\(/)[0]).join(', ')+'. Assine e carimbe as duas vias.';
  }
  function pendencias(){
    const r=[];
    todas().forEach(({m})=>{
      if(antibiotico(m)&&!total(m))r.push(`${m.name}: informe a quantidade de dias do antibiótico.`);
      if(antibiotico(m)&&total(m)&&dia(m)>total(m))r.push(`${m.name}: está em D${dia(m)}, mas foram previstos ${total(m)} dias.`);
      if(vaiNaReceita(m)&&/conforme|titular/i.test(m.dose||''))r.push(`${m.name}: vai no receituário com "${m.dose}". Escreva a dose.`);
    });
    return r;
  }

  const revisaoWord=window.abrirRevisaoWord;
  if(revisaoWord)window.abrirRevisaoWord=function(){
    revisaoWord.apply(this,arguments);
    const h=$('reviewExportHint');
    if(h&&itensReceita().length)h.textContent+=' O receituário dos controlados também só sai pelo botão de impressão.';
  };

  $('pDate').addEventListener('change',redesenhar);
  window.Documentos={controlado,vaiNaReceita,antibiotico,dia,textoDia,campoReceita,campoDias,marcarReceita,mudarDia,mudarTotal,ceftriaxona,folhas,resumo,pendencias};
  redesenhar();
})();
