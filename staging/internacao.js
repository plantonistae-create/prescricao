/* Prescrição para internação: uma etapa por vez (FAST HUG adaptado para enfermaria, mais alergias e OS ABC), com "Não se aplica".
 * Nada entra na prescrição antes do botão final. Também monta os atalhos do topo.
 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=s=>escapeHtml(String(s==null?'':s));
  const HORAS=['4/4h','6/6h','8/8h','12/12h','1x ao dia'];
  // medicação: rótulo, nome na biblioteca, dose de adulto, intervalo, condição
  const med=(t,nome,dose,ap='',se='',extra)=>({k:'med',t,nome,dose,ap,se,...extra});
  // cuidado: vira um item de Medidas
  const cuid=(t,texto=t,extra)=>({k:'medida',t,texto,...extra});
  const soro=(t,nome)=>({k:'soro',t,nome,um:'soro'});
  const DOR='se dor', DORFEBRE='se dor ou febre', NAUSEA='se náuseas ou vômitos';
  const SINAIS='Aferir PA, FC, FR, SatO2, Tax';

  const USO='uso contínuo';
  const uso=(nome,dose='1 comprimido')=>med(nome,nome,dose,'',USO);

  const TODAS=[
    {id:'alergia',t:'Alergias',re:/^alergias?:/i,ops:[cuid('Nega alergias','Alergias: nega',{um:'al'}),{k:'alergia',t:'Tem alergia',um:'al'}]},
    {id:'dieta',t:'Dieta',re:/^(dieta|jejum)/i,ops:[
      ...['Dieta zero','Dieta livre','Dieta branda','Dieta pastosa','Dieta para diabético (DM)','Dieta hipossódica','Dieta para renal crônico','Dieta enteral','Dieta parenteral'].map(n=>({k:'dieta',t:n.replace(/^Dieta (.)/,(_,c)=>c.toUpperCase()),nome:n,um:/livre|branda|pastosa/.test(n)?'cons':''})),
      cuid('Sonda nasoentérica','Passar sonda nasoentérica')],
      nota:s=>s.has('Enteral')&&!s.has('Sonda nasoentérica')?'Dieta enteral: lembrar da sonda nasoentérica.':s.has('Parenteral')?'Parenteral: exige acesso venoso central.':s.has('Zero')?'Dieta zero: avaliar hidratação e glicemia nas próximas etapas.':''},
    {id:'analgesia',t:'Analgesia e antitérmico',re:/dipirona|cetoprofeno|cetorolaco|tramadol|morfina|paracetamol|escopolamina|diclofenaco/i,outra:true,ops:[
      med('Dipirona 1 g EV','Dipirona 500mg/mL','1 ampola (2mL)','6/6h',DORFEBRE),
      med('Paracetamol 500 mg VO','Paracetamol 500mg comprimido','1 comprimido (500mg)','6/6h',DORFEBRE),
      med('Escopolamina EV','Escopolamina 20mg/mL','1 ampola (1mL)','8/8h',DOR),
      med('Cetoprofeno 100 mg EV','Cetoprofeno 100mg','1 frasco-ampola','12/12h',DOR),
      med('Tramadol EV','Tramadol 50mg/mL','50 mg (1mL)','8/8h',DOR),
      med('Morfina EV','Morfina 10mg/mL','','',DOR)]},
    {id:'antiemetico',t:'Antiemético',re:/bromoprida|metoclopramida|ondansetrona|dimenidrinato/i,outra:true,ops:[
      med('Bromoprida 10 mg EV','Bromoprida 5mg/mL','1 ampola (2mL)','12/12h',NAUSEA),
      med('Ondansetrona 4 mg EV','Ondansetrona 2mg/mL','1 ampola (4mg/2mL)','8/8h',NAUSEA),
      med('Metoclopramida 10 mg EV','Metoclopramida 5mg/mL','1 ampola (2mL)','8/8h',NAUSEA),
      med('Dimenidrinato EV','Dimenidrinato EV (Dramin B6 DL)','1 ampola','8/8h',NAUSEA)]},
    {id:'uso',t:'Medicações de uso contínuo',teste:()=>meds.filter(m=>m.obs===USO).map(m=>m.name),outra:true,manual:true,
      sub:'O que o paciente já toma em casa e vai manter. Confirmar dose e horário com ele ou com a família.',
      ops:[uso('Losartana 50mg'),uso('Enalapril 10mg'),uso('Anlodipino 5mg'),uso('Hidroclorotiazida 25mg'),uso('Furosemida 40mg'),uso('Atenolol 50mg'),uso('AAS 100mg'),uso('Clopidogrel 75mg comprimido revestido','1 comprimido (75mg)'),uso('Sinvastatina 20mg'),uso('Metformina 850mg'),uso('Insulina NPH 100UI/mL','')],
      nota:s=>[s.has('Metformina 850mg')&&'Metformina: rever se houver contraste, sepse, hipóxia ou piora renal.',(s.has('AAS 100mg')||s.has('Clopidogrel 75mg comprimido revestido'))&&'Antiagregante: rever se houver sangramento ou cirurgia prevista.'].filter(Boolean).join(' ')},
    {id:'sedacao',t:'Sedação',sub:'Para paciente grave ou intubado. O preparo e os mL/h são calculados na bomba, no final.',
      reTexto:/(midazolam|fentanil|propofol|cetamina|dexmedetomidina) — BIC/i,
      ops:['midazolam','fentanil','propofol','cetamina','dexmedetomidina'].map(d=>({k:'bic',t:d[0].toUpperCase()+d.slice(1),droga:d}))},
    {id:'trombo',t:'Tromboprofilaxia',re:/enoxaparina|heparina|meias elásticas|compressão pneumática/i,adulto:true,
      sub:'Avaliar o risco e as contraindicações antes de escolher.',ops:[
      med('Enoxaparina 40 mg SC','Enoxaparina injetável','40 mg','1x ao dia','',{um:'hep',via:'SC'}),
      med('Heparina 5.000 UI SC','Heparina sódica (não fracionada)','5.000 UI','8/8h','',{um:'hep',via:'SC'}),
      cuid('Meias elásticas','Meias elásticas de compressão gradual'),
      cuid('Compressão pneumática','Compressão pneumática intermitente')]},
    {id:'hidratacao',t:'Hidratação venosa',re:/^(sf 0|sg |sgf|ringer)|acesso venoso salinizado/i,ops:[
      soro('Ringer Lactato 500 mL','Ringer Lactato'),soro('SF 0,9% 500 mL','SF 0,9%'),soro('SGF 500 mL','SGF (glicofisiológico)'),
      cuid('Acesso salinizado','Acesso venoso salinizado',{um:'soro'})]},
    // Padrões: Einstein, Guia de Hipopotassemia (rev. 18/07/2024): 1 a 2 ampolas até 100-500 mL de SF, 10 mEq/h.
    {id:'potassio',t:'Correção de potássio',re:/KCl .*veia (periférica|central)|cloreto de potássio|potássio sérico|dosar magnésio|solicito ecg/i,adulto:true,
      sub:'Só se houver hipocalemia. Conferir função renal e diurese antes.',ops:[
      {k:'kev',t:'EV em veia periférica',veia:'periférica',um:'kev'},{k:'kev',t:'EV em veia central',veia:'central',um:'kev'},
      med('Xarope de KCl 6% VO','Cloreto de Potássio 6% solução oral','15 mL (12 mEq)','8/8h','após as refeições',{um:'kvo'}),
      med('Drágea de KCl 600 mg VO','Cloreto de Potássio 600mg (drágea)','1 drágea (8 mEq)','8/8h','após as refeições',{um:'kvo'}),
      cuid('Repetir o potássio','Repetir potássio sérico após a reposição'),cuid('Dosar magnésio','Dosar magnésio sérico'),
      {k:'ecg',t:'ECG'},cuid('Monitorização contínua')],
      nota:s=>{const h=hidratacao(est.r.hidratacao.sel);return (s.has('EV em veia periférica')||s.has('EV em veia central'))&&h?.k?'A hidratação já leva '+n1(h.k.mEq*h.n)+' mEq de potássio por dia.':'';}},
    {id:'gastrica',t:'Úlcera de estresse',re:/omeprazol|pantoprazol|ranitidina/i,sub:'Para paciente mais grave ou com história de úlcera.',ops:[
      med('Omeprazol 40 mg EV','Omeprazol 40mg','1 frasco-ampola','1x ao dia','pela manhã, em jejum',{um:'ibp'}),
      med('Omeprazol 20 mg VO','Omeprazol 20mg','1 cápsula','1x ao dia','pela manhã, em jejum',{um:'ibp'})]},
    {id:'glicemia',t:'Glicemia capilar',re:/glicemia capilar|glicose 50%.*HGT/i,ops:[
      {k:'hgt',t:'Só glicemia capilar',um:'hgt'},{k:'insulina',t:'Glicemia + insulina conforme HGT',um:'hgt',adulto:true},
      med('Glicose 50% se HGT < 70','Glicose 50% hipertônica','4 ampolas de 10mL (40mL)','SN (se necessário)','HGT abaixo de 70',{fixo:true,adulto:true})],
      nota:s=>s.has('Glicemia + insulina conforme HGT')?'A escala de insulina fica aberta em Medidas para você conferir.':''},
    {id:'oxigenio',t:'Oxigênio',re:/oxig[eê]nio/i,ops:[
      {k:'o2',t:'Cateter nasal',um:'o2'},{k:'o2',t:'Máscara facial simples',um:'o2'},{k:'o2',t:'Máscara com reservatório',um:'o2'}]},
    {id:'sinais',t:'Sinais vitais',re:/aferir pa|sinais vitais|monitorização contínua/i,ops:[
      ...['8/8h','6/6h','4/4h','2/2h','1/1h'].map(h=>cuid(h,SINAIS+' — '+h,{um:'sv'})),
      cuid('Monitorização contínua')]},
    {id:'antibiotico',t:'Antibiótico',teste:()=>meds.filter(m=>window.Documentos?.antibiotico(m)).map(m=>m.name),outra:true,atb:true,ops:[
      med('Ceftriaxona EV','Ceftriaxona 1g','1g'),
      med('Metronidazol EV','Metronidazol 5mg/mL injetável (frasco 100mL)','1 frasco (100mL)'),
      med('Gentamicina 80 mg','Gentamicina 80mg/2mL','1 ampola'),
      med('Ciprofloxacino VO','Ciprofloxacino 500mg','1 comprimido'),
      med('Azitromicina VO','Azitromicina 500mg','1 comprimido'),
      med('Amoxicilina + clavulanato VO','Amoxicilina + Clavulanato 500/125mg','1 comprimido')]},
    {id:'balanco',t:'Balanço e eliminações',re:/balanço hídrico|evacuaç|controle de diurese|sonda vesical/i,ops:[
      cuid('Balanço hídrico','Balanço hídrico (quantificar entradas e saídas)'),cuid('Controle de diurese'),cuid('Controle de evacuações'),
      cuid('Sonda vesical de demora','Passar sonda vesical de demora')]},
    {id:'cabeceira',t:'Cabeceira elevada',re:/cabeceira/i,sub:'Sobretudo se houver desconforto respiratório ou risco de broncoaspiração.',ops:[cuid('30 a 45°','Cabeceira elevada (30-45°)')]},
    {id:'pressao',t:'Prevenção de lesão por pressão',re:/decúbito|calcâneos|colchão|pele/i,sub:'Para paciente acamado ou com mobilidade reduzida.',ops:[
      cuid('Mudança de decúbito 2/2h','Mudança de decúbito 2/2h',{um:'dec'}),cuid('Mudança de decúbito 3/3h','Mudança de decúbito 3/3h',{um:'dec'}),
      cuid('Proteger calcâneos','Manter calcâneos elevados, sem apoio no colchão'),cuid('Colchão de alívio de pressão'),
      cuid('Inspecionar a pele','Inspecionar a pele e as proeminências ósseas 1x ao dia')]},
    {id:'cuidados',t:'Cuidados de enfermagem',re:/deambulação|repouso|grades|membros? (elevad|abaixad)/i,ops:[
      cuid('Deambulação precoce','Deambulação precoce',{um:'mov'}),cuid('Repouso no leito','Repouso no leito',{um:'mov'}),
      cuid('Grades elevadas','Grades laterais elevadas (30°) / proteção de quedas'),
      cuid('Membro elevado','Manter membro elevado',{um:'membro'}),cuid('Membro abaixado','Manter membro abaixado',{um:'membro'})]}
  ];
  // ordem e letras do FAST HUG adaptado
  const GRUPOS=[['',['alergia']],['F',['dieta','hidratacao','potassio']],['A',['antibiotico','analgesia','antiemetico']],
    ['S',['sedacao','uso']],['T',['trombo']],['H',['cabeceira']],
    ['U',['gastrica','pressao']],['G',['glicemia','sinais','oxigenio','balanco','cuidados']]];
  const ETAPAS=GRUPOS.flatMap(([letra,ids])=>ids.map((id,i)=>Object.assign(TODAS.find(e=>e.id===id),i?{}:{letra,primeira:true})));
  const KCL={'10':{t:'KCl 10% — 10 mL (13,4 mEq)',nome:'KCl 10%',mEq:13.4},'19':{t:'KCl 19,1% — 10 mL (25,6 mEq)',nome:'KCl 19,1%',mEq:25.6}};

  const PEND='presc_int_sedacao_v1';
  // [ampolas de 19,1%, volume final, horas]; com KCl 10% dobra o número de ampolas
  const KPADRAO={'periférica':[[1,500,3],[2,500,6]],central:[[1,100,3]]};
  let est=null, crianca=false, reservas={}, foco=null;
  const guardarReservas=()=>lsSetSafe(PEND,reservas);
  const novo=()=>({i:0,r:Object.fromEntries(ETAPAS.map(e=>[e.id,{na:false,feita:false,sel:[]}])),hid:{h:'6/6h',g50:false,kcl:''},ped:{on:false},alergia:'',hgt:'6/6h',o2:{l:'',alvo:''},k:{amp:'19',modo:'0',n:'',vol:'',h:'',vezes:'dose única'}});
  const n1=x=>String(Math.round(x*10)/10).replace('.',',');
  const numero=t=>/^\d+(?:[.,]\d+)?$/.test(String(t).trim())?Number(String(t).replace(',','.')):0;

  // na criança o rótulo não pode sugerir a dose de adulto
  const rot=o=>crianca&&o.k==='med'&&o.se!==USO?o.t.replace(/ [\d.,]+ (?:mg|g|UI)\b/,''):o.t;

  /* ---- o que já está na prescrição ---- */
  function jaTem(e){
    const itens=buildPrescriptionItems().map(x=>x.texto);
    if(e.teste)return e.teste();
    const re=e.reTexto||e.re;
    return itens.filter(t=>re.test(t));
  }
  // depois do "Preparo" a medicação muda de nome: vale também a droga de onde veio
  const mesmaMed=(m,nome)=>m.name===nome||!!m.prep&&m.prep.bolMed===BolusDiluicao.achar(nome,MED_LIBRARY.find(l=>l.name===nome)?.via);
  // opções que não podem sair juntas na mesma folha
  const zero=o=>o.nome==='Dieta zero';
  const conflita=(a,b)=>a!==b&&(!!a.um&&a.um===b.um||a.k==='dieta'&&b.k==='dieta'&&(zero(a)&&b.nome!=='Dieta parenteral'||zero(b)&&a.nome!=='Dieta parenteral'));
  // itens com texto livre, reconhecidos pelo começo
  const TEXTO={al:/^alergias?:/i,o2:/^Oxigênio por /,hgt:/^Glicemia capilar/,sv:/^Aferir PA, FC/};
  const soroDaqui=s=>/cada etapa em/.test(s.aprazoTexto||'')&&TODAS.find(e=>e.id==='hidratacao').ops.some(o=>o.nome===s.base?.name);
  /* O que já está na prescrição e sai se esta opção entrar. tirar=true remove. */
  function substituir(e,o,tirar){
    const sai=[];
    if(TEXTO[o.um])medidas.filter(m=>m.checked&&TEXTO[o.um].test(m.text)).forEach(m=>{sai.push(m.text);if(tirar)m.checked=false;});
    if(o.um==='hgt'&&$('insulinaCheck').checked){sai.push('insulina conforme HGT');if(tirar)$('insulinaCheck').checked=false;}
    if(o.um==='kev'){const daqui=x=>/veia (periférica|central)$/.test(x.aprazoTexto||'')&&x.meds.some(m=>/^KCl/.test(m.name));solutions.filter(daqui).forEach(()=>sai.push('correção de potássio EV'));if(tirar)solutions=solutions.filter(x=>!daqui(x));}
    if(o.um==='soro'){solutions.filter(soroDaqui).forEach(x=>sai.push(x.base.name));if(tirar)solutions=solutions.filter(x=>!soroDaqui(x));}
    e.ops.filter(x=>conflita(x,o)).forEach(x=>{
      if(x.k==='med'&&meds.some(m=>mesmaMed(m,x.nome))){sai.push(x.nome);if(tirar)meds=meds.filter(m=>!mesmaMed(m,x.nome));}
      else if(x.k==='dieta'&&diets.some(d=>d.name===x.nome)){sai.push(x.nome);if(tirar)diets=diets.filter(d=>d.name!==x.nome);}
      else if(x.k==='medida'&&!TEXTO[x.um])medidas.filter(m=>m.checked&&m.text===x.texto).forEach(m=>{sai.push(m.text);if(tirar)m.checked=false;});
    });
    return sai;
  }
  const presente=o=>o.k==='med'?meds.some(m=>mesmaMed(m,o.nome)):o.k==='dieta'?diets.some(d=>d.name===o.nome):
    o.k==='medida'?medidas.some(m=>m.checked&&m.text===o.texto):o.k==='insulina'?$('insulinaCheck').checked:
    o.k==='ecg'?$('ecgCheck').checked:
    o.k==='bic'?meds.some(m=>m.name===CalculoBIC.DROGAS[o.droga].nome+' — BIC'):false;
  const opsDe=e=>crianca&&e.adulto?[]:e.id==='hidratacao'&&crianca?e.ops.filter(o=>o.k==='medida'):e.ops.filter(o=>!(crianca&&o.adulto));

  /* ---- contas ---- */
  // correção de potássio EV: devolve {n,vol,h,mEq,soro,taxa,porHora,porLitro} ou {erro}
  function potassio(veia,k=est.k){
    const a=KCL[k.amp], p=KPADRAO[veia][+k.modo];
    const n=p?p[0]*(k.amp==='10'?2:1):numero(k.n), vol=p?p[1]:numero(k.vol), h=p?p[2]:numero(k.h);
    if(!n||!vol||!h)return {erro:'Potássio: informe ampolas, volume final e horas.'};
    const ml=n*10, mEq=a.mEq*n, int=parseInt(k.vezes,10);
    if(ml*2>vol)return {erro:'KCl nunca sem diluir: '+n1(ml)+' mL de KCl em '+n1(vol)+' mL está concentrado demais.'};
    if(vol>1000||h>24)return {erro:'Confira o volume final e as horas.'};
    if(int>1&&h>int)return {erro:'O tempo ('+n1(h)+'h) não cabe no intervalo '+k.vezes+'.'};
    const r={a,n,vol,h,mEq,soro:vol-ml,taxa:Math.round(vol/h),porHora:mEq/h,porLitro:Math.round(mEq/vol*1000)};
    const lim=veia==='central'?40:10;
    if(r.porHora>lim)r.aviso=n1(r.porHora)+' mEq/h em veia '+veia+': acima de '+lim+' mEq/h, risco de arritmia.';
    return r;
  }
  function hidratacao(sel){
    const s=sel.find(x=>x.o.k==='soro'); if(!s)return null;
    const h=parseInt(est.hid.h,10), k=KCL[est.hid.kcl], vol=500+(est.hid.g50?50:0)+(k?10:0), n=24/h;
    return {s,h,k,vol,n,taxa:Math.round(vol/h),texto:est.hid.h+', cada etapa em '+h+'h ('+Math.round(vol/h)+' mL/h)'};
  }
  function resumo(e,r){
    if(r.na)return 'Não se aplica';
    const l=r.sel.map(x=>x.o.k==='med'?rot(x.o)+(x.ap?' '+x.ap:''):x.o.k==='soro'?x.o.t+' '+est.hid.h:x.o.k==='kev'?(c=>x.o.t+': '+n1(c.mEq)+' mEq em '+n1(c.h)+'h')(potassio(x.o.veia)):x.o.k==='alergia'?'Alergia a '+est.alergia.trim():x.o.k==='o2'?x.o.t+' '+est.o2.l+' L/min':/hgt|insulina/.test(x.o.k)?x.o.t+' '+est.hgt:x.o.t);
    if(e.id==='hidratacao'&&est.ped.on&&crianca)l.unshift('Soro de manutenção pelo peso');
    return l.join(', ');
  }
  function erro(e,r){
    for(const x of r.sel){
      if(x.o.k==='alergia'&&!est.alergia.trim())return 'Escreva a que o paciente é alérgico.';
      if(x.o.k==='med'&&(!crianca||e.manual)&&!x.dose.trim())return 'Informe a dose: '+x.o.t+'.';
      if(x.o.k==='med'&&!x.ap)return 'Escolha o intervalo: '+x.o.t+'.';
      if(e.atb&&String(x.dias||'').trim()&&!/^\s*[1-9]\d?\s*(dias?)?\s*$/i.test(x.dias))return 'Dias: escreva só o número ('+x.o.t+').';
      if(x.o.k==='kev'&&potassio(x.o.veia).erro)return potassio(x.o.veia).erro;
      if(x.o.k==='o2'&&!numero(est.o2.l))return 'Informe quantos L/min.';
      if(x.o.k==='o2'&&numero(est.o2.l)>60)return 'Confira os L/min: '+est.o2.l+' é alto demais.';
    }
    if(e.id==='hidratacao'&&crianca&&est.ped.on&&ManutencaoPediatrica.lerPeso($('pPeso').value)===null)return 'Informe o peso da criança, em kg.';
    return '';
  }
  const vazia=(e,r)=>!r.sel.length&&!(e.id==='hidratacao'&&crianca&&est.ped.on);

  /* ---- tela ---- */
  const sel=(campo,v,ops,rot)=>'<label>'+rot+'<select data-c="'+campo+'">'+ops.map(([a,t])=>'<option value="'+esc(a)+'"'+(a===v?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
  function linhaMed(x,i,e){
    if(x.o.fixo)return '';
    const horas=HORAS.includes(x.ap)||!x.ap?HORAS:HORAS.concat(x.ap);
    return '<div class="int-linha" data-i="'+i+'"><b>'+esc(rot(x.o))+'</b><div>'+
      '<label class="int-dose">Dose<input data-m="dose" value="'+esc(x.dose)+'" placeholder="'+(e.manual?'dose que o paciente usa':crianca?'pelo peso, em Preparo':'ex: 1 ampola')+'"></label>'+
      '<label>Intervalo<select data-m="ap">'+(x.ap?'':'<option value="">Escolher</option>')+horas.map(h=>'<option'+(h===x.ap?' selected':'')+'>'+h+'</option>').join('')+'</select></label>'+
      (e.atb?'<label class="int-dias">Dias<input data-m="dias" inputmode="numeric" value="'+esc(x.dias||'')+'" placeholder="ex: 7"></label>':'')+
      (x.o.se?'<label class="int-se"><input type="checkbox" data-m="usaSe"'+(x.usaSe?' checked':'')+'> '+esc(x.o.se)+'</label>':'')+'</div></div>';
  }
  const textoK=c=>c.erro?esc(c.erro):n1(c.n)+(c.n>1?' ampolas':' ampola')+' ('+n1(c.mEq)+' mEq) + '+n1(c.soro)+' mL de SF 0,9%, '+c.taxa+' mL/h. Entrando: '+n1(c.porHora)+' mEq/h. Concentração: '+c.porLitro+' mEq/L.'+(c.aviso?'<br><b>⚠️ '+esc(c.aviso)+'</b>':'');
  function extras(e,r){
    let h='';
    if(e.id==='hidratacao'&&crianca){
      h+='<button type="button" class="diet-chip'+(est.ped.on?' selected':'')+'" data-a="ped" aria-pressed="'+est.ped.on+'">'+(est.ped.on?'✓ ':'+ ')+'Soro de manutenção pelo peso (Holliday-Segar)</button>';
      if(est.ped.on)h+='<div class="int-campos"><label>Peso / peso estimado (kg)<input data-c="peso" inputmode="decimal" value="'+esc($('pPeso').value)+'"></label>'+
        sel('soroPed',$('manutSoro').value,[...$('manutSoro').options].map(o=>[o.value,o.textContent]),'Soro')+'</div><div class="calc-resultado" id="intPed">'+$('manutResultado').innerHTML+'</div>';
    }
    const hd=e.id==='hidratacao'&&hidratacao(r.sel);
    if(hd)h+='<div class="int-campos">'+sel('hid.h',est.hid.h,['6/6h','8/8h','12/12h'].map(x=>[x,x]),'Cada etapa')+
      sel('hid.kcl',est.hid.kcl,[['','Sem potássio'],...Object.entries(KCL).map(([a,k])=>[a,k.t])],'Potássio: ampola da unidade')+
      '<label class="int-se"><input type="checkbox" data-c="hid.g50"'+(est.hid.g50?' checked':'')+'> + Glicose 50%, 5 ampolas de 10 mL por etapa</label></div>'+
      '<div class="calc-resultado">'+hd.n+' etapas por dia, '+hd.taxa+' mL/h.'+(est.hid.g50?' Glicose: '+hd.n*25+' g/dia.':'')+
      (hd.k?' Potássio: '+n1(hd.k.mEq*hd.n)+' mEq/dia'+(/Ringer/.test(hd.s.o.nome)?', sem contar o do Ringer':'')+'. Conferir K⁺, função renal e diurese antes.':'')+'</div>';
    const ev=r.sel.find(x=>x.o.k==='kev');
    if(ev){
      const k=est.k, ps=KPADRAO[ev.o.veia], c=potassio(ev.o.veia), nAmp=n=>n*(k.amp==='10'?2:1);
      h+='<div class="int-campos">'+sel('k.amp',k.amp,Object.entries(KCL).map(([a,x])=>[a,x.t]),'Ampola da unidade')+
        sel('k.modo',k.modo,ps.map((p,i)=>[String(i),'Padrão: '+nAmp(p[0])+(nAmp(p[0])>1?' ampolas':' ampola')+' até '+p[1]+' mL, em '+p[2]+'h']).concat([['p','Personalizado']]),'Solução (SF 0,9%)')+
        (k.modo==='p'?['n,Ampolas,ex: 1','vol,Volume final (mL),ex: 250','h,Horas,ex: 4'].map(t=>t.split(',')).map(([a,l,e])=>'<label>'+l+'<input data-c="k.'+a+'" inputmode="decimal" value="'+esc(k[a])+'" placeholder="'+e+'"></label>').join(''):'')+
        sel('k.vezes',k.vezes,['dose única','6/6h','8/8h','12/12h','1x ao dia'].map(x=>[x,x]),'Repetir')+'</div><div class="calc-resultado" id="intK">'+textoK(c)+'</div>';
    }
    if(r.sel.some(x=>/hgt|insulina/.test(x.o.k)))h+='<div class="int-campos">'+sel('hgt',est.hgt,['4/4h','6/6h','8/8h'].map(x=>[x,x]),'Intervalo')+'</div>';
    if(r.sel.some(x=>x.o.k==='alergia'))h+='<div class="int-campos"><label class="int-dose">Alergia a<input data-c="alergia" value="'+esc(est.alergia)+'" placeholder="ex: dipirona, penicilina"></label></div>';
    const o2=r.sel.find(x=>x.o.k==='o2');
    if(o2)h+='<div class="int-campos"><label>L/min<input data-c="o2.l" inputmode="decimal" value="'+esc(est.o2.l)+'" placeholder="ex: 3"></label>'+
      sel('o2.alvo',est.o2.alvo,[['','Sem alvo'],['≥ 94%','≥ 94%'],['≥ 90%','≥ 90%'],['88–92%','88–92% (risco de reter CO₂)']],'Alvo de SatO2')+'</div>';
    return h;
  }

  function corpo(e,r){
    const ops=opsDe(e), ja=jaTem(e), nomes=new Set(r.sel.map(x=>x.o.t));
    let h='';
    if(e.sub)h+='<p class="int-sub">'+e.sub+'</p>';
    if(ja.length)h+='<p class="int-ja"><b>Já na prescrição:</b> '+ja.map(esc).join('; ')+'</p>';
    if(crianca&&e.adulto)h+='<p class="int-sub">As doses fixas desta etapa são de adulto. Na criança, avaliar caso a caso e prescrever em Medicações.</p>';
    if(crianca&&!e.manual&&ops.some(o=>o.k==='med'))h+='<p class="int-sub">Criança: a dose não vem preenchida. Depois, use “Preparo” na medicação para calcular pelo peso.</p>';
    h+='<div class="int-ops">'+ops.map(o=>{
      const p=presente(o),s=nomes.has(o.t);
      return '<button type="button" class="diet-chip'+(s?' selected':'')+'" data-o="'+e.ops.indexOf(o)+'" aria-pressed="'+s+'"'+(p?' disabled':'')+'>'+(p||s?'✓ ':'+ ')+esc(rot(o))+'</button>';}).join('')+'</div>';
    const sai=[...new Set(r.sel.flatMap(x=>substituir(e,x.o)))];
    if(sai.length)h+='<p class="int-nota"><b>Vai substituir:</b> '+sai.map(esc).join('; ')+'</p>';
    h+=r.sel.map((x,i)=>x.o.k==='med'?linhaMed(x,i,e):'').join('');
    h+=extras(e,r);
    if(e.outra)h+='<div class="int-outra"><input id="intOutra" list="intLista" autocomplete="off" placeholder="Outra medicação..."><button type="button" class="btn btn-ghost" data-a="outra">Incluir</button></div>';
    const nota=!(crianca&&e.adulto)&&e.nota?.(nomes);
    if(nota)h+='<p class="int-nota">'+nota+'</p>';
    return h+'<p class="int-erro" id="intErro" role="alert"></p><div class="int-acoes"><button type="button" class="btn btn-ghost" data-a="na">Não se aplica</button><button type="button" class="btn btn-teal" data-a="ok">'+(vazia(e,r)&&ja.length?'Manter e seguir':'Próximo')+'</button></div>';
  }
  function pintar(rolar){
    const fim=est.i>=ETAPAS.length, prontas=ETAPAS.filter(e=>est.r[e.id].feita).length;
    $('intConta').textContent=prontas+' de '+ETAPAS.length;
    $('intBarra').style.width=prontas/ETAPAS.length*100+'%';
    $('intPaciente').textContent=($('pName').value.trim()||'Paciente não informado')+' · '+($('pAge').value.trim()||'idade não informada: doses de adulto');
    $('intAlergia').textContent=est.r.alergia.sel.some(x=>x.o.k==='alergia')&&est.alergia.trim()?'ALERGIA: '+est.alergia.trim():medidas.filter(m=>m.checked&&/^ALERGIA:/.test(m.text)).map(m=>m.text).join('; ');
    $('intEtapas').innerHTML=ETAPAS.map((e,i)=>{
      const r=est.r[e.id],aberta=i===est.i;
      const res=r.feita&&!aberta?(resumo(e,r)||'Já na prescrição'):'';
      return '<li class="'+(e.primeira?'primeira ':'')+(aberta?'aberta ':'')+(r.feita?'feita ':'')+(r.na?'na':'')+'" data-e="'+i+'"><button type="button" class="int-tit" data-a="abrir" aria-expanded="'+aberta+'"><em aria-hidden="true">'+(e.letra||'')+'</em><i>'+(r.feita?(r.na?'–':'✓'):'')+'</i><b>'+e.t+'</b><span>'+esc(res)+'</span></button>'+(aberta?'<div class="int-corpo">'+corpo(e,r)+'</div>':'')+'</li>';
    }).join('');
    const L=GRUPOS.filter(g=>g[0]).map(([l,ids])=>'<b class="'+(ids.every(id=>est.r[id].feita)?'ok':'')+'">'+l+'</b>').join('');
    $('intLetras').innerHTML=L;
    const n=ETAPAS.reduce((a,e)=>a+est.r[e.id].sel.length,0)+(crianca&&est.ped.on?1:0);
    const b=$('intAplicar'); b.textContent=n?'Adicionar '+n+(n===1?' item':' itens')+' à prescrição':'Adicionar à prescrição'; b.disabled=!n;
    b.classList.toggle('btn-teal',fim); b.classList.toggle('btn-ghost',!fim);
    if(rolar)(document.querySelector('#intEtapas .aberta')||b).scrollIntoView({block:'nearest'});
  }
  const atual=()=>{const e=ETAPAS[est.i];return {e,r:est.r[e.id]};};
  const proxima=()=>{let i=est.i+1;while(i<ETAPAS.length&&est.r[ETAPAS[i].id].feita)i++;if(i>=ETAPAS.length){const f=ETAPAS.findIndex(e=>!est.r[e.id].feita);i=f<0?ETAPAS.length:f;}est.i=i;};
  const escolher=o=>({o,dose:crianca?'':o.dose||'',ap:o.ap||'',usaSe:!!o.se,dias:''});

  function clicar(ev){
    const b=ev.target.closest('button'); if(!b||b.disabled)return;
    if(b.dataset.a==='abrir'){const i=+b.closest('li').dataset.e;est.i=i===est.i?ETAPAS.length:i;pintar(true);return;}
    if(est.i>=ETAPAS.length)return;
    const {e,r}=atual();
    if(b.dataset.o!==undefined){
      const o=e.ops[+b.dataset.o],j=r.sel.findIndex(x=>x.o===o);
      r.na=false; r.feita=false;
      if(j>=0)r.sel.splice(j,1);
      else{ if(o.k==='kev'){est.k.modo='0';est.k.vezes='dose única';} r.sel=r.sel.filter(x=>!conflita(x.o,o)); if(o.um==='soro')est.ped.on=false; r.sel.push(escolher(o)); }
      pintar();
    }else if(b.dataset.a==='ped'){ est.ped.on=!est.ped.on; r.na=r.feita=false; if(est.ped.on)r.sel=[]; pintar(); }
    else if(b.dataset.a==='outra')incluirOutra(e,r);
    else if(b.dataset.a==='na'){ r.na=true; r.feita=true; r.sel=[]; if(e.id==='hidratacao')est.ped.on=false; if(e.id==='sedacao'){reservas={};guardarReservas();} proxima(); pintar(true); }
    else if(b.dataset.a==='ok'){
      const outra=$('intOutra')?.value.trim(); if(outra){incluirOutra(e,r);return;}
      const m=erro(e,r)||(vazia(e,r)&&!jaTem(e).length?'Escolha uma opção ou toque em “Não se aplica”.':'');
      if(m){$('intErro').textContent=m;return;}
      const kev=r.sel.find(x=>x.o.k==='kev'), av=kev&&potassio(kev.o.veia).aviso;
      if(av&&!confirm(av+'\n\nPrescrever mesmo assim?'))return;
      r.na=false; r.feita=true; proxima(); pintar(true);
    }
  }
  function incluirOutra(e,r){
    const t=$('intOutra').value.trim(); if(!t){$('intOutra').focus();return;}
    if(meds.some(m=>m.name.toLowerCase()===t.toLowerCase()||mesmaMed(m,MED_LIBRARY.find(l=>l.name.toLowerCase()===t.toLowerCase())?.name||t))||r.sel.some(x=>x.o.nome?.toLowerCase()===t.toLowerCase())){$('intErro').textContent='Essa medicação já está na prescrição.';return;}
    const m=MED_LIBRARY.concat(customMedLibrary).find(x=>x.name.toLowerCase()===t.toLowerCase());
    const vaga=/conforme/i.test(m?.dose||'');
    r.sel.push(escolher(med(m?m.name:t,m?m.name:t,m&&!vaga?m.dose:'','',/analgesia|antiemetico/.test(e.id)&&e.re.test(t)?(e.id==='analgesia'?DOR:NAUSEA):e.manual?USO:'',e.manual&&!m?{via:'VO'}:{})));
    r.na=r.feita=false; pintar();
  }
  function editar(ev){
    const el=ev.target, v=el.type==='checkbox'?el.checked:el.value;
    if(est.i>=ETAPAS.length)return;
    const {e,r}=atual();
    if(el.dataset.m){r.sel[+el.closest('.int-linha').dataset.i][el.dataset.m]=v;r.feita=false;}
    else if(el.dataset.c==='peso'){
      $('pPeso').value=v; $('pPeso').dispatchEvent(new Event('input',{bubbles:true})); $('intPed').innerHTML=$('manutResultado').innerHTML;
    }else if(el.dataset.c==='soroPed'){ $('manutSoro').value=v; $('manutSoro').dispatchEvent(new Event('change',{bubbles:true})); pintar(); }
    else if(el.dataset.c==='alergia')est.alergia=v;
    else if(el.dataset.c==='o2.l')est.o2.l=v;
    else if(/^k\.(n|vol|h)$/.test(el.dataset.c)){est.k[el.dataset.c.slice(2)]=v;r.feita=false;$('intK').innerHTML=textoK(potassio(r.sel.find(x=>x.o.k==='kev').o.veia));}
    else if(el.dataset.c){
      if(ev.type!=='change')return;
      const [a,b]=el.dataset.c.split('.'); if(b)est[a][b]=v; else est[a]=v; r.feita=false; pintar();
    }
  }

  /* ---- grava na prescrição, na ordem das etapas ---- */
  function marcarMedida(texto){
    const m=medidas.find(x=>x.text===texto);
    if(m){ if(!m.checked){m.checked=true;m.ord=nextOrd();} }
    else medidas.push({id:'md'+(medidas.length+100)+Date.now()+Math.random().toString(36).slice(2,6),text:texto,checked:true,ord:nextOrd()});
  }
  function gravar(x){
    const o=x.o;
    if(o.k==='dieta'){ if(!diets.some(d=>d.name===o.nome))toggleDiet(o.nome); }
    else if(o.k==='medida')marcarMedida(o.texto);
    else if(o.k==='med'){
      const lib=MED_LIBRARY.concat(customMedLibrary).find(m=>m.name===o.nome), n=meds.length;
      addMed(o.nome,x.dose.trim(),o.via||lib?.via||'EV',crianca?'':lib?.dil||'',x.ap,x.usaSe?o.se:'');
      if(meds.length===n)return;
      const m=meds[meds.length-1];
      if(!APRAZO_OPTS.includes(x.ap)){m.aprazo='__custom__';m.aprazoTexto=x.ap;}
      if(parseInt(x.dias,10)>0)m.atbDias=String(parseInt(x.dias,10));
    }else if(o.k==='soro'){
      const h=hidratacao([x]); addSolution(); const s=solutions[solutions.length-1];
      s.base={name:o.nome,dose:'500mL',via:'EV'}; s.aprazo='__custom__'; s.aprazoTexto=h.texto;
      if(est.hid.g50)s.meds.push({id:'sm'+(medSeq++),name:'Glicose 50%',dose:'5 ampolas de 10 mL',dil:'',useDil:false});
      if(h.k)s.meds.push({id:'sm'+(medSeq++),name:h.k.nome,dose:'1 ampola de 10 mL ('+n1(h.k.mEq)+' mEq)',dil:'',useDil:false});
    }else if(o.k==='kev'){
      const c=potassio(o.veia); addSolution(); const s=solutions[solutions.length-1];
      s.base={name:'__custom__',dose:'',via:'EV'}; s.customName='SF 0,9%'; s.customDose=n1(c.soro)+' mL';
      s.meds.push({id:'sm'+(medSeq++),name:c.a.nome,dose:n1(c.n)+(c.n>1?' ampolas':' ampola')+' de 10 mL ('+n1(c.mEq)+' mEq), volume final '+n1(c.vol)+' mL',dil:'',useDil:false});
      s.aprazo='__custom__'; s.aprazoTexto=est.k.vezes+', em '+n1(c.h)+'h ('+c.taxa+' mL/h), em veia '+o.veia;
      s.obs='Potássio: '+n1(c.porHora)+' mEq/h';
    }else if(o.k==='ecg'){ $('ecgCheck').checked=true; marcarOrdem('ecgCheck');
    }else if(o.k==='alergia')marcarMedida('ALERGIA: '+est.alergia.trim());
    else if(o.k==='hgt')marcarMedida('Glicemia capilar — '+est.hgt);
    else if(o.k==='insulina'){ $('insulinaCheck').checked=true; $('insulinaFreq').value=est.hgt; marcarOrdem('insulinaCheck'); }
    else if(o.k==='o2')marcarMedida('Oxigênio por '+o.t.toLowerCase()+' — '+est.o2.l.trim()+' L/min'+(est.o2.alvo?' — manter SatO2 '+est.o2.alvo:''));
    else if(o.k==='bic')reservas[CalculoBIC.DROGAS[o.droga].nome+' — BIC']=nextOrd();
  }
  // quem substitui fica no lugar de quem saiu, na ordem da folha
  function trocar(e,x){
    const todos=()=>[...diets,...solutions,...meds,...medidas.filter(m=>m.checked)], antes=new Map(todos().map(i=>[i,i.ord]));
    const saiu=substituir(e,x.o,true).length, fica=new Set(todos()), livres=[...antes].filter(([i])=>!fica.has(i)).map(([,o])=>o);
    gravar(x);
    if(saiu&&livres.length)todos().filter(i=>!antes.has(i)||antes.get(i)!==i.ord).forEach(i=>{i.ord=Math.min(...livres);});
  }
  function aplicar(){
    const ruim=ETAPAS.findIndex(e=>erro(e,est.r[e.id]));
    if(ruim>=0){est.i=ruim;pintar(true);$('intErro').textContent=erro(ETAPAS[ruim],est.r[ETAPAS[ruim].id]);return;}
    const rk=est.r.potassio, kev=!rk.feita&&rk.sel.find(x=>x.o.k==='kev'), av=kev&&potassio(kev.o.veia).aviso;
    if(av&&!confirm(av+'\n\nPrescrever mesmo assim?'))return;
    const abertas=ETAPAS.filter(e=>!est.r[e.id].feita&&vazia(e,est.r[e.id])&&!jaTem(e).length).map(e=>e.t);
    if(abertas.length&&!confirm('Etapas ainda sem resposta: '+abertas.join(', ')+'.\n\nAdicionar mesmo assim?'))return;
    const bombas=[];
    ETAPAS.forEach(e=>{
      const r=est.r[e.id];
      if(e.id==='hidratacao'&&crianca&&est.ped.on)$('manutAdicionar').click();
      r.sel.forEach(x=>{trocar(e,x);if(x.o.k==='bic')bombas.push(x.o);});
    });
    guardarReservas();
    renderDietChips(); renderSolutions(); renderMeds(); renderChecklist('medidasGrid',medidas); renderInsulina();
    fechar(); est=null;
    $('insulinaFreq').dispatchEvent(new Event('input',{bubbles:true})); // salva o rascunho e refaz a prévia
    if(bombas.length){ abrirBIC(bombas[0].droga); PacienteCalculo.avisar('Falta calcular na bomba: '+bombas.map(o=>o.t).join(', ')+'.'); }
    else PacienteCalculo.avisar('Itens da internação adicionados. Confira a prévia.');
  }

  /* ---- abrir e fechar ---- */
  function abrir(){
    const c=PacienteCalculo.crianca();
    if(est&&c!==crianca)PacienteCalculo.avisar('A idade mudou de '+(c?'adulto para criança':'criança para adulto')+': as etapas recomeçaram.');
    if(!est||c!==crianca){est=novo();crianca=c;}
    foco=document.activeElement;
    $('intLista').innerHTML=MED_LIBRARY.concat(customMedLibrary).map(m=>'<option value="'+esc(m.name)+'">').join('');
    $('internacao').classList.add('open'); document.body.style.overflow='hidden';
    pintar(true); $('intFechar').focus();
  }
  function fechar(){ $('internacao').classList.remove('open'); document.body.style.overflow=''; foco?.focus?.({preventScroll:true}); }

  /* ---- atalhos do topo ---- */
  const VISTOS='presc_atalhos_vistos_v1';
  let vistos=lsGetSafe(VISTOS,{});
  function abrirBIC(droga){
    abrirSecaoCalculo('bicCard');
    if(droga){$('bicMedicamento').value=droga;$('bicMedicamento').dispatchEvent(new Event('change'));}
  }
  function abrirSecaoCalculo(id){
    const c=$(id); if(c.classList.contains('collapsed'))c.querySelector('.section-toggle').click();
    c.scrollIntoView({behavior:'smooth',block:'start'});
  }
  const ATALHOS={
    internacao:abrir,
    manut:()=>{abrirSecaoCalculo('manutCard');$('manutPeso').focus({preventScroll:true});},
    bolus:()=>{
      const m=[...meds].reverse().find(x=>BolusDiluicao.achar(x.name,x.via)&&!ehBIC(x));
      const c=$('medSearch').closest('.card'); if(c.classList.contains('collapsed'))c.querySelector('.section-toggle').click();
      if(m){ if(!document.querySelector('.med-row[data-id="'+m.id+'"] #bolPainel'))BolusDiluicao.abrir(m.id); }
      else{ c.scrollIntoView({behavior:'smooth',block:'start'}); $('medSearch').focus({preventScroll:true}); PacienteCalculo.avisar('Escolha a medicação e toque em “Preparo”.'); }
    },
    bic:()=>abrirBIC()
  };
  function atalhos(){
    const main=$('manutCard').parentElement, d=document.createElement('div'); d.className='atalhos no-print';
    const bt=(k,t,s)=>'<button type="button" data-k="'+k+'">'+(vistos[k]?'':'<i>NOVO</i>')+'<b>'+t+'</b><span>'+s+'</span></button>';
    d.innerHTML=bt('internacao','Prescrição para internação','FAST HUG passo a passo, para quem vai ficar internado')+bt('manut','Soro de manutenção','')+bt('bolus','Bolus e diluição','Quanto aspirar, diluir e em quanto tempo')+bt('bic','Bomba (BIC)','Escolhe a ampola e calcula os mL/h');
    main.prepend(d);
    d.addEventListener('click',ev=>{
      const b=ev.target.closest('button'); if(!b)return;
      vistos[b.dataset.k]=1; lsSetSafe(VISTOS,vistos); b.querySelector('i')?.remove(); ATALHOS[b.dataset.k]();
    });
    const soroBt=d.querySelector('[data-k=manut]');
    const atualizar=()=>{
      const kg=ManutencaoPediatrica.lerPeso($('pPeso').value), c=PacienteCalculo.crianca();
      const neo=kg!==null&&ManutencaoPediatrica.possivelNeonato(kg,$('pAge').value), liga=c&&kg!==null&&!neo;
      soroBt.classList.toggle('ligado',liga);
      soroBt.querySelector('span').textContent=liga?$('pAge').value.trim()+', '+$('pPeso').value.trim()+' kg: '+ManutencaoPediatrica.volumeHollidaySegar(kg).toLocaleString('pt-BR',{maximumFractionDigits:0})+' mL/dia':'Pediátrico: põe o peso e sai prescrito';
    };
    ['pAge','pPeso'].forEach(id=>$(id).addEventListener('input',atualizar)); $('pName').addEventListener('change',()=>setTimeout(atualizar)); atualizar();
  }
  function iniciar(){
    const o=document.createElement('div'); o.id='internacao'; o.className='no-print';
    o.innerHTML='<div class="int-janela" role="dialog" aria-modal="true" aria-labelledby="intTitulo"><header><div><h2 id="intTitulo">Prescrição para internação</h2><p id="intPaciente"></p><p id="intAlergia"></p></div><div id="intLetras" aria-hidden="true"></div><span id="intConta"></span><button type="button" id="intFechar" aria-label="Fechar">×</button></header><div class="int-trilho"><div id="intBarra"></div></div><ol id="intEtapas"></ol><datalist id="intLista"></datalist><footer><button type="button" class="btn btn-ghost" id="intAplicar"></button></footer></div>';
    document.body.appendChild(o);
    $('intEtapas').addEventListener('click',clicar);
    $('intEtapas').addEventListener('input',editar); $('intEtapas').addEventListener('change',editar);
    $('intEtapas').addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='intOutra'){ev.preventDefault();incluirOutra(atual().e,atual().r);}});
    $('intFechar').addEventListener('click',fechar); $('intAplicar').addEventListener('click',aplicar);
    o.addEventListener('click',ev=>{if(ev.target===o)fechar();});
    document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&o.classList.contains('open'))fechar();});
    // a medicação calculada na bomba entra no lugar reservado para a sedação
    const antes=window.addMed;
    window.addMed=function(nome){
      const n=meds.length, r=antes.apply(this,arguments);
      if(meds.length>n&&reservas[nome]){meds[meds.length-1].ord=reservas[nome];delete reservas[nome];guardarReservas();renderMeds();}
      return r;
    };
    const limpar=window.limparItens;
    window.limparItens=function(){const r=limpar.apply(this,arguments);if(!buildPrescriptionItems().length){reservas={};guardarReservas();est=null;}return r;};
    if(buildPrescriptionItems().length)reservas=lsGetSafe(PEND,{})||{}; else guardarReservas();
    atalhos();
  }
  // sedação escolhida e ainda não calculada: aparece na revisão antes de imprimir
  const pendencias=()=>Object.keys(reservas).map(n=>n.replace(' — BIC','')+': escolhida na internação, mas ainda sem cálculo na bomba (não sairá na folha).');
  window.Internacao={ETAPAS,KCL,KPADRAO,potassio,abrir,pendencias};
  iniciar();
})();
