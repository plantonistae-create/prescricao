/* BIC: a concentração é calculada a partir da ampola escolhida + soro, pois as
   apresentações variam entre serviços. A solução padrão guarda a quantidade total e o volume final;
   ampolas e mL saem da ampola do serviço. A faixa usual só gera aviso. */
(function(){
  'use strict';
  // [quantidade total na ampola, volume em mL] na unidade da medicação
  const amp=(qtd,ml,forma='ampola',rotulo='')=>({qtd,ml,forma,rotulo});
  // Fontes públicas das soluções e doses
  const H='Manual de injetáveis HUPE/UERJ 2025', I='Manual de injetáveis InCor 2014', B='bula', G='guia de medicamentos 3.0', P='preparo informado pelo serviço';
  // solução = quantidade total da medicação + volume final; a ampola escolhida define quantas ampolas/mL entram
  const sol=(qtd,vf,fonte,soro)=>({qtd,vf,fonte,soro});
  const puro=fonte=>({puro:true,fonte});
  const GRUPOS=['Sedação e analgesia','Bloqueador neuromuscular','Vasoativas e inotrópicos','Anti-hipertensivos e antiarrítmicos','Outras'];
  // maxC/minC: limite de concentração na unidade da medicação por mL
  const DROGAS = {
    midazolam: {g:0,nome:'Midazolam',unidade:'mg',dose:'mg/kg/h',faixa:[0.03,0.2],ff:G,soro:'SF 0,9%',maxC:5,
      apres:[amp(15,3),amp(50,10),amp(5,5)],
      sol:[sol(200,250,P),sol(100,100,P),sol(200,100,P),sol(250,250,H)]},
    fentanil: {g:0,nome:'Fentanil',unidade:'mcg',dose:'mcg/kg/h',faixa:[0.7,2],ff:G,soro:'SF 0,9%',maxC:50,
      apres:[amp(100,2),amp(250,5),amp(500,10)],
      sol:[sol(2500,500,P),sol(2000,250,P),sol(2000,200,P),puro(H)]},
    morfina: {g:0,nome:'Morfina',unidade:'mg',dose:'mg/h',soro:'SF 0,9%',maxC:1,
      apres:[amp(10,1),amp(2,2),amp(0.2,1)],sol:[sol(100,100,H)],ref:'Dose individualizada: titular pela dor e pela sedação.'},
    cetamina: {g:0,nome:'Cetamina',unidade:'mg',dose:'mg/kg/h',soro:'SF 0,9%',maxC:2,
      apres:[amp(100,2),amp(500,10)],sol:[sol(500,500,H+' e bula da escetamina'),sol(500,250,H+' e bula da escetamina')],
      ref:'Analgesia na ventilação mecânica: 0,06–0,12 mg/kg/h (SCCM 2018). Bula da escetamina: 0,1–0,5 mg/min.',
      nota:'Conferir no rótulo: a escetamina é cerca de 2 vezes mais potente que a cetamina.'},
    propofol: {g:0,nome:'Propofol',unidade:'mg',dose:'mg/kg/h',faixa:[0.3,4],ff:H,soro:'puro',soroDil:'SG 5%',minC:2,
      apres:[amp(200,20),amp(500,50,'frasco'),amp(1000,100,'frasco'),amp(1000,50,'frasco')],
      sol:[puro(H),sol(200,100,H,'SG 5%')],nota:'Se diluir, só em SG 5% e nunca abaixo de 2 mg/mL. Trocar o puro em até 12 h e o diluído em até 6 h.'},
    dexmedetomidina: {g:0,nome:'Dexmedetomidina',unidade:'mcg',dose:'mcg/kg/h',faixa:[0.2,0.7],ff:B+' e HUPE/UERJ',soro:'SF 0,9%',
      apres:[amp(200,2,'frasco')],sol:[sol(200,50,B+' e HUPE/UERJ')]},

    atracurio: {g:1,nome:'Atracúrio',unidade:'mg',dose:'mcg/kg/min',faixa:[4.5,29.5],ff:B,soro:'SF 0,9%',maxC:0.5,
      apres:[amp(25,2.5),amp(50,5)],sol:[sol(50,100,B),sol(50,250,B)],ref:'Mais comum na UTI: 11–13 mcg/kg/min.',
      nota:'Só com via aérea garantida e paciente sedado. Não diluir em Ringer lactato.'},
    cisatracurio: {g:1,nome:'Cisatracúrio',unidade:'mg',dose:'mcg/kg/min',faixa:[1,3],ff:H+' e bula',soro:'SF 0,9%',minC:0.1,maxC:2,
      apres:[amp(10,5),amp(20,10)],sol:[puro(B)],ref:'Diluído, manter entre 0,1 e 2 mg/mL.',
      nota:'Só com via aérea garantida e paciente sedado. Não diluir em Ringer lactato.'},
    rocuronio: {g:1,nome:'Rocurônio',unidade:'mg',dose:'mg/kg/h',faixa:[0.3,0.6],ff:H,soro:'SF 0,9%',minC:0.5,maxC:2,
      apres:[amp(50,5,'frasco')],sol:[sol(500,250,H),sol(125,250,H)],nota:'Só com via aérea garantida e paciente sedado.'},

    noradrenalina: {g:2,nome:'Noradrenalina (base)',unidade:'mg',dose:'mcg/kg/min',faixa:[0.01,3],ff:G,soro:'SG 5%',
      apres:[amp(4,4,'ampola','4 mg de base em 4 mL (= 8 mg de hemitartarato)')],
      sol:[sol(8,250,G),sol(16,250,G+' e InCor'),sol(32,250,G),sol(20,100,H)],
      nota:'Contas em noradrenalina BASE (1 mg/mL), não em hemitartarato (2 mg/mL). A bula recomenda SG 5%; SF 0,9% isolado pode reduzir a potência.'},
    adrenalina: {g:2,nome:'Adrenalina',unidade:'mg',dose:'mcg/kg/min',faixa:[0.05,2],ff:G,soro:'SF 0,9%',maxC:0.016,
      apres:[amp(1,1)],sol:[sol(1,1000,I),sol(4,250,H+', concentração máxima')],ref:'Em dose fixa: 1–10 mcg/min (HUPE/UERJ).'},
    vasopressina: {g:2,nome:'Vasopressina',unidade:'UI',dose:'UI/min',faixa:[0.01,0.04],ff:B+', choque séptico',soro:'SF 0,9%',maxC:1,
      apres:[amp(20,1)],sol:[sol(100,100,H),sol(50,500,H)],ref:'Hemorragia digestiva: outra faixa, 0,2–1 UI/min (bula).',nota:'Preferir acesso central: risco de necrose se extravasar.'},
    dobutamina: {g:2,nome:'Dobutamina',unidade:'mg',dose:'mcg/kg/min',faixa:[2.5,20],ff:B+' e HUPE/UERJ',soro:'SF 0,9%',maxC:5,
      apres:[amp(250,20)],sol:[sol(250,250,B+' e InCor'),sol(1250,250,H+', concentração máxima')]},
    dopamina: {g:2,nome:'Dopamina',unidade:'mg',dose:'mcg/kg/min',faixa:[1,10],ff:'Manual RioSaúde 2024',soro:'SF 0,9%',maxC:3.2,
      apres:[amp(50,10)],sol:[sol(200,250,H),sol(250,250,I),sol(400,250,H)],nota:'Proteger da luz.'},
    milrinona: {g:2,nome:'Milrinona',unidade:'mg',dose:'mcg/kg/min',faixa:[0.375,0.75],ff:B+' e HUPE/UERJ',soro:'SF 0,9%',maxC:0.2,
      apres:[amp(10,10)],sol:[sol(20,100,H)],nota:'Reduzir a dose na insuficiência renal. Não correr junto com furosemida.'},

    nitroglicerina: {g:3,nome:'Nitroglicerina',unidade:'mg',dose:'mcg/min',soro:'SG 5%',maxC:0.4,
      apres:[amp(25,5),amp(50,10)],sol:[sol(25,250,B+' e HUPE/UERJ'),sol(50,250,B+' e HUPE/UERJ'),sol(100,250,B+' e HUPE/UERJ')],
      ref:'Começar com 5–10 mcg/min e titular; não há dose ideal fixa (bula).',nota:'Usar frasco e equipo sem PVC (adsorção da nitroglicerina).'},
    nitroprussiato: {g:3,nome:'Nitroprussiato de sódio',unidade:'mg',dose:'mcg/kg/min',faixa:[0.3,8],ff:H,soro:'SG 5%',soSG:true,maxC:0.4,
      apres:[amp(50,2)],sol:[sol(50,250,H+' e bula'),sol(50,500,H+' e bula')],ref:'Dose média: 3 mcg/kg/min.',
      nota:'Diluir só em SG 5% e proteger da luz. Risco de intoxicação por cianeto em dose alta, uso prolongado ou insuficiência renal.'},
    esmolol: {g:3,nome:'Esmolol',unidade:'mg',dose:'mcg/kg/min',faixa:[50,200],ff:B+', taquicardia supraventricular',soro:'SF 0,9%',maxC:10,
      apres:[amp(100,10,'frasco'),amp(2500,10),amp(2500,250,'bolsa')],sol:[puro(B),sol(2500,250,B+' e HUPE/UERJ')],
      ref:'No perioperatório, até 300 mcg/kg/min (bula).',nota:'A ampola de 250 mg/mL nunca vai direto na veia: diluir.'},
    amiodarona: {g:3,nome:'Amiodarona',unidade:'mg',dose:'mg/min',faixa:[0.5,1],ff:G,soro:'SG 5%',soSG:true,minC:1,maxC:6,
      apres:[amp(150,3)],sol:[sol(600,250,I),sol(900,250,'Protocolo HC-UFTM 2026')],nota:'Diluir em SG 5%; não usar SF 0,9%. Acima de 2 mg/mL ou por mais de 2 h, usar acesso central.'},
    lidocaina: {g:3,nome:'Lidocaína (arritmia)',unidade:'mg',dose:'mg/min',faixa:[1,4],ff:H,soro:'SG 5%',maxC:8,
      apres:[amp(100,5),amp(400,20,'frasco'),amp(200,20,'frasco')],sol:[sol(1000,250,I),sol(1000,500,I),sol(800,100,H,'SF 0,9%')],nota:'Usar só lidocaína SEM vasoconstritor.'},

    insulina: {g:4,nome:'Insulina Regular',unidade:'UI',dose:'UI/kg/h',soro:'SF 0,9%',maxC:1,
      apres:[amp(100,1,'mL','Frasco de 100 UI/mL')],sol:[sol(100,100,H)],
      ref:'Cetoacidose: 0,1 UI/kg/h, com potássio acima de 3,3 mEq/L; 0,02–0,05 quando a glicemia chegar a 200–250 mg/dL (SBD).',
      nota:'Equipo sem PVC, ou saturar o equipo com a solução por 30 min antes de ligar.'},
    heparina: {g:4,nome:'Heparina sódica',unidade:'UI',dose:'UI/kg/h',soro:'SF 0,9%',
      apres:[amp(25000,5,'frasco')],sol:[sol(25000,250,H)],ref:'Embolia pulmonar: começar com 18 UI/kg/h e ajustar pelo TTPa (protocolo Einstein).',
      nota:'A ampola de 5.000 UI/0,25 mL é só subcutânea: não usar na bomba.'},
    magnesio: {g:4,nome:'Sulfato de magnésio',unidade:'g',dose:'g/h',faixa:[1,2],ff:'Fiocruz/MS e HC-UFMG, pré-eclâmpsia',soro:'SG 5%',maxC:0.2,
      apres:[amp(5,10,'ampola','50%: 5 g / 10 mL (500 mg/mL)'),amp(1,10,'ampola','10%: 1 g / 10 mL (100 mg/mL)')],
      sol:[sol(5,500,'Fiocruz/MS'),sol(20,500,'Protocolo HC-UFMG')],nota:'Conferir se a ampola é 10% ou 50%. Vigiar reflexo patelar, respiração e diurese.'},
    octreotida: {g:4,nome:'Octreotida',unidade:'mcg',dose:'mcg/h',faixa:[25,50],ff:'RioSaúde 2024 e Baveno',soro:'SF 0,9%',
      apres:[amp(100,1),amp(50,1),amp(500,1)],sol:[sol(500,60,H)],ref:'Hemorragia por varizes: 50 mcg/h.'},
    omeprazol: {g:4,nome:'Omeprazol',unidade:'mg',dose:'mg/h',soro:'SF 0,9%',
      apres:[amp(40,10,'frasco','40 mg em pó + 10 mL do diluente próprio (4 mg/mL)')],sol:[sol(40,100,H)],ref:'Hemorragia digestiva não varicosa: 8 mg/h por 72 h, após ataque de 80 mg.',nota:'Em SF 0,9% dura 12 h; em SG 5%, 6 h.'},
    furosemida: {g:4,nome:'Furosemida',unidade:'mg',dose:'mg/h',soro:'SF 0,9%',
      apres:[amp(20,2)],sol:[sol(200,100,'concentração padrão de 2 mg/mL (Standardize 4 Safety)')],ref:'Titular pela diurese. Nunca passar de 4 mg/min (240 mg/h).'},
    aminofilina: {g:4,nome:'Aminofilina',unidade:'mg',dose:'mg/kg/h',faixa:[0.1,0.7],ff:B,soro:'SF 0,9%',
      apres:[amp(240,10)],sol:[sol(240,250,H)],ref:'Adulto não fumante: 0,7 nas primeiras 12 h, depois 0,5. Idoso: 0,6 e depois 0,3. Insuficiência cardíaca ou hepática: 0,5 e depois 0,1–0,2.'},
    naloxona: {g:4,nome:'Naloxona',unidade:'mg',dose:'mg/h',soro:'SF 0,9%',
      apres:[amp(0.4,1)],sol:[sol(2,500,H)],ref:'Titular pela respiração.'}
  };
  const $=id=>document.getElementById(id);
  const fmt=x=>String(Number(Number(x).toPrecision(4))).replace('.',',');
  const exato=x=>String(Number(Number(x).toFixed(3))).replace('.',',');
  const fmtDose=x=>String(x>=100?Math.round(x):Number(Number(x).toPrecision(3))).replace('.',',');
  const lerNumero=(texto,min=0)=>{
    const t=String(texto||'').trim();
    if(!/^\d+(?:[.,]\d{1,3})?$/.test(t))return null;
    const n=Number(t.replace(',','.'));
    return n>=min ? n : null;
  };
  const lerTaxa=texto=>{
    const t=String(texto||'').trim();
    return /^\d+(?:[.,]\d{1,2})?$/.test(t) && Number(t.replace(',','.'))>0 ? Number(t.replace(',','.')) : null;
  };
  const MASSA={mcg:1,mg:1000,g:1e6};
  const rotuloAmp=(cfg,a)=>a.rotulo || fmt(a.qtd)+' '+cfg.unidade+' / '+fmt(a.ml)+' mL ('+fmt(a.qtd/a.ml)+' '+cfg.unidade+'/mL)'+(a.forma==='ampola'?'':' — '+a.forma);
  const fmtConc=(cfg,c)=>cfg.unidade==='mg' && c<0.1 ? fmt(c*1000)+' mcg/mL' : cfg.unidade==='g' ? fmt(c*1000)+' mg/mL' : fmt(c)+' '+cfg.unidade+'/mL';
  const usaPeso=cfg=>cfg.dose.includes('/kg');

  function calcularPreparo(a,n,soro){
    const volume=n*a.ml+soro;
    return {volume,quantidade:n*a.qtd,concentracao:n*a.qtd/volume};
  }
  // quanto 1 mL/h entrega, na unidade pedida (ex.: mcg/kg/min)
  function porMlH(unidade,conc,alvo,kg){
    const de=MASSA[unidade], para=MASSA[alvo.split('/')[0]];
    return conc*(de&&para?de/para:1)/(alvo.endsWith('/min')?60:1)/(alvo.includes('/kg')?kg:1);
  }
  const dosePorMlH=(cfg,conc,kg)=>porMlH(cfg.unidade,conc,cfg.dose,kg);
  const doseDaTaxa=(cfg,conc,taxa,kg)=>taxa*dosePorMlH(cfg,conc,kg);
  const taxaDaDose=(cfg,conc,dose,kg)=>Math.round(dose/dosePorMlH(cfg,conc,kg)*10)/10;
  // mesma infusão em outras unidades usuais; mcg/kg/min sempre que houver peso
  function equivalentes(cfg,conc,taxa,kg){
    const us=cfg.unidade==='UI'?['UI/kg/h','UI/h','UI/min']:cfg.unidade==='g'?['mg/min']:
      cfg.unidade==='mcg'?['mcg/kg/min','mcg/h']:['mcg/kg/min','mcg/min','mg/h'];
    return us.filter(u=>u!==cfg.dose && (kg || !u.includes('/kg'))).map(u=>[u,taxa*porMlH(cfg.unidade,conc,u,kg)]);
  }
  // soluções possíveis com a ampola escolhida: a quantidade total e o volume final são fixos
  function solucoes(cfg,a){
    return cfg.sol.map((s,i)=>{
      const c=a.qtd/a.ml;
      if(s.puro)return cfg.maxC && c>cfg.maxC+1e-9 ? null : {i,s,ml:a.ml,n:1,soro:0,conc:c};
      const ml=s.qtd/c;
      return ml<s.vf-1e-9 ? {i,s,ml,n:ml/a.ml,soro:s.vf-ml,conc:s.qtd/s.vf} : null;
    }).filter(Boolean);
  }
  const inteiro=n=>Math.abs(n-Math.round(n))<1e-6;
  const plural=(forma,n)=>n>1 ? (forma==='frasco'?'frascos':forma+'s') : forma;
  // "4 ampolas" ou, se não fechar, "40 mL (13,3 ampolas)"
  function textoQtd(a,n,ml){
    if(a.forma==='mL')return exato(ml)+' mL do frasco';
    return inteiro(n) ? exato(n)+' '+plural(a.forma,n) : exato(ml)+' mL ('+String(Math.round(n*10)/10).replace('.',',')+' '+plural(a.forma,2)+')';
  }

  let ultimo='taxa'; // campo que o prescritor digitou por último: 'taxa' ou 'dose'
  let fonteQtd='amp', fonteVol='soro'; // idem para ampolas × mL e soro × volume final

  function lerAmpola(cfg){
    const sel=$('bicApresentacao').value;
    if(sel==='outra'){
      const qtd=lerNumero($('bicOutraQtd').value), ml=lerNumero($('bicOutraMl').value);
      return qtd>0 && ml>0 ? amp(qtd,ml) : null;
    }
    return sel!=='' ? cfg.apres[Number(sel)] : null;
  }
  function ler(){
    const cfg=DROGAS[$('bicMedicamento').value], a=lerAmpola(cfg);
    let n=null, ml=null;
    if(fonteQtd==='ml'){ ml=lerNumero($('bicMl').value); n=a && ml!==null ? ml/a.ml : null; }
    else { n=lerNumero($('bicAmpolas').value); ml=a && n!==null ? n*a.ml : null; }
    const puro=$('bicDiluente').value==='puro';
    let soro=0, excede=false;
    if(!puro){
      if(fonteVol==='vf'){ const vf=lerNumero($('bicVolume').value); soro=vf!==null && ml!==null ? vf-ml : null; excede=soro!==null && soro<=0; }
      else soro=lerNumero($('bicSoro').value);
    }
    const kg=lerNumero($('bicPeso').value,0.5);
    const p=a && n>0 && soro!==null && (puro || soro>0) ? calcularPreparo(a,n,soro) : null;
    return {cfg,a,n,ml,puro,soro,p,excede,kg:kg!==null && kg<=300 ? kg : null};
  }
  function mostrar(){
    const d=ler(), {cfg,p,a}=d;
    $('bicMensagem').textContent='';
    $('bicOutraBox').style.display=$('bicApresentacao').value==='outra'?'':'none';
    $('bicSoroBox').style.display=$('bicVolumeBox').style.display=d.puro?'none':'';
    $('bicAmpolasBox').style.display=a && a.forma==='mL'?'none':'';
    // campos espelhados: só o que não foi digitado é recalculado
    if(fonteQtd==='ml') $('bicAmpolas').value=d.n>0 ? exato(d.n) : ''; else $('bicMl').value=d.ml>0 ? exato(d.ml) : '';
    if(!d.puro){
      if(fonteVol==='vf') $('bicSoro').value=d.soro>0 ? exato(d.soro) : '';
      else $('bicVolume').value=d.soro>0 && d.ml>0 ? exato(d.soro+d.ml) : '';
    }
    const podeDose=p && (!usaPeso(cfg) || d.kg);
    if(ultimo==='dose'){
      const dose=lerNumero($('bicDose').value);
      const taxa=podeDose && dose>0 ? taxaDaDose(cfg,p.concentracao,dose,d.kg) : 0;
      $('bicVelocidade').value=taxa>0 ? exato(taxa) : '';
    } else {
      const taxa=lerTaxa($('bicVelocidade').value);
      $('bicDose').value=podeDose && taxa ? fmtDose(doseDaTaxa(cfg,p.concentracao,taxa,d.kg)) : '';
    }

    const linhas=[];
    if(p){
      linhas.push('Concentração da solução: '+fmtConc(cfg,p.concentracao));
      linhas.push(textoQtd(a,d.n,d.ml)+(d.puro?', sem diluir':' + '+exato(d.soro)+' mL de '+$('bicDiluente').value)+' = '+fmt(p.quantidade)+' '+cfg.unidade+' em '+exato(p.volume)+' mL');
      if(a.forma!=='mL' && !inteiro(d.n)) linhas.push('Não fecha em '+plural(a.forma,2)+' inteir'+(a.forma==='frasco'?'os':'as')+': abrir '+Math.ceil(d.n)+' e aspirar '+exato(d.ml)+' mL no total.');
      if(cfg.maxC && p.concentracao>cfg.maxC*1.001) linhas.push('⚠️ Concentração acima da máxima recomendada: '+fmtConc(cfg,cfg.maxC)+'.');
      if(cfg.minC && p.concentracao<cfg.minC*0.999) linhas.push('⚠️ Concentração abaixo da mínima recomendada: '+fmtConc(cfg,cfg.minC)+'.');
    } else if(d.excede) linhas.push('⚠️ O volume da medicação já passa do volume final. Aumente o volume final ou diminua a quantidade.');
    else linhas.push(a ? 'Escolha a solução ou informe a quantidade e o volume.' : 'Escolha a ampola do serviço.');
    if(cfg.soSG && $('bicDiluente').value!=='SG 5%') linhas.push('⚠️ Esta medicação deve ser diluída em SG 5%.');
    $('bicResultado').textContent=linhas.join('\n');

    const entra=$('bicEntrando'), taxa=lerTaxa($('bicVelocidade').value);
    const un=u=>'<b>'+fmtDose(u[1])+'</b> '+u[0];
    let h='';
    if(p && taxa){
      const eq=equivalentes(cfg,p.concentracao,taxa,d.kg);
      h='<span>Entrando no paciente a '+exato(taxa)+' mL/h'+(d.kg?' ('+exato(d.kg)+' kg)':'')+'</span>';
      if(podeDose) h+='<strong>'+un([cfg.dose,doseDaTaxa(cfg,p.concentracao,taxa,d.kg)])+'</strong>';
      h+='<span>'+(podeDose?'= ':'')+eq.map(un).join(' &nbsp;·&nbsp; ')+'</span>';
      if(!d.kg) h+='<span>Informe o peso para ver a dose por kg.</span>';
    } else if(ultimo==='dose' && $('bicDose').value && !podeDose) h='<span>Para calcular os mL/h pela dose, complete a solução'+(usaPeso(cfg)?' e o peso':'')+'.</span>';
    entra.innerHTML=h; entra.style.display=h?'':'none';

    const ref=[];
    if(cfg.faixa){
      const v=Number(String($('bicDose').value).replace(',','.')), fora=v>0 && (v<cfg.faixa[0]*0.995 || v>cfg.faixa[1]*1.005);
      ref.push((fora?'⚠️ Dose fora da faixa usual do adulto: ':'Faixa usual do adulto: ')+fmt(cfg.faixa[0])+'–'+fmt(cfg.faixa[1])+' '+cfg.dose+
        (podeDose?', ou seja, '+cfg.faixa.map(x=>exato(taxaDaDose(cfg,p.concentracao,x,d.kg))).join(' a ')+' mL/h nesta solução':'')+' ('+cfg.ff+').');
    }
    if(cfg.ref) ref.push(cfg.ref);
    if(PacienteCalculo.crianca && PacienteCalculo.crianca()) ref.push('⚠️ Criança: as faixas e soluções acima são de adulto. Conferir dose e concentração pediátricas.');
    if(cfg.nota) ref.push('⚠️ '+cfg.nota);
    const esc=cfg.sol[$('bicConcentracao').value];
    if(esc && $('bicConcentracao').value!=='') ref.push('Fonte da solução: '+esc.fonte+'.');
    $('bicReferencia').textContent=ref.join('\n');
  }
  function aplicarSolucao(){
    const cfg=DROGAS[$('bicMedicamento').value], a=lerAmpola(cfg), v=$('bicConcentracao').value;
    const x=a && v!=='' ? solucoes(cfg,a).find(o=>o.i===Number(v)) : null;
    if(x){
      fonteQtd=inteiro(x.n) && a.forma!=='mL' ? 'amp' : 'ml'; fonteVol='vf';
      $('bicAmpolas').value=exato(x.n); $('bicMl').value=exato(x.ml);
      $('bicDiluente').value=x.s.puro ? 'puro' : x.s.soro || cfg.soro;
      $('bicVolume').value=x.s.puro ? '' : String(x.s.vf);
    }
    mostrar();
  }
  function trocarApresentacao(){
    const cfg=DROGAS[$('bicMedicamento').value], a=lerAmpola(cfg);
    const lista=a ? solucoes(cfg,a) : [];
    ['bicAmpolas','bicMl','bicSoro','bicVolume'].forEach(id=>{$(id).value='';});
    fonteQtd=a && a.forma==='mL' ? 'ml' : 'amp'; fonteVol='soro';
    $('bicPreparoBox').style.display=lista.length?'':'none';
    $('bicConcentracao').innerHTML='<option value="">Selecione, ou monte abaixo…</option>'+lista.map(x=>
      '<option value="'+x.i+'">'+fmtConc(cfg,x.conc)+': '+(x.s.puro ? 'sem diluir' :
        textoQtd(a,x.n,x.ml)+' + '+exato(x.soro)+' mL '+(x.s.soro||cfg.soro)+' = '+x.s.vf+' mL')+'</option>').join('');
    $('bicConcentracao').value='';
    mostrar();
  }
  function trocarMedicamento(){
    const cfg=DROGAS[$('bicMedicamento').value];
    $('bicApresentacao').innerHTML='<option value="">Selecione a ampola…</option>'+
      cfg.apres.map((a,i)=>'<option value="'+i+'">'+rotuloAmp(cfg,a)+'</option>').join('')+
      '<option value="outra">Outra apresentação (digitar)</option>';
    $('bicApresentacao').value='';
    $('bicOutraQtd').value=''; $('bicOutraMl').value='';
    $('bicOutraQtd').placeholder='Total em '+cfg.unidade;
    $('bicDiluente').value=cfg.soro;
    $('bicDoseRotulo').textContent='Dose ('+cfg.dose+')';
    $('bicVelocidade').value=''; $('bicDose').value=''; ultimo='taxa';
    trocarApresentacao();
  }
  function adicionarBIC(){
    const d=ler(), {cfg,a,n,p}=d, msg=$('bicMensagem');
    const taxa=lerTaxa($('bicVelocidade').value);
    if(!p){ msg.textContent='Escolha a ampola e a solução, ou informe a quantidade e o volume.'; $('bicApresentacao').focus(); return; }
    if(!taxa){ msg.textContent='Informe a velocidade em mL/h, ou a dose'+(usaPeso(cfg)?' com o peso':'')+', maior que zero.'; $('bicVelocidade').focus(); return; }
    const conteudo=fmt(a.ml)+' mL ('+fmt(a.qtd)+' '+cfg.unidade+'/'+fmt(a.ml)+' mL)';
    const item=a.forma==='mL' ? exato(d.ml)+' mL do frasco ('+fmt(a.qtd/a.ml)+' '+cfg.unidade+'/mL)'
      : inteiro(n) ? exato(n)+' '+plural(a.forma,n)+' de '+conteudo
      : exato(d.ml)+' mL, de '+Math.ceil(n)+' '+plural(a.forma,Math.ceil(n))+' de '+conteudo;
    const descricao=fmtConc(cfg,p.concentracao)+'; preparo: '+item+
      (d.puro ? ', sem diluir' : ' + '+exato(d.soro)+' mL de '+$('bicDiluente').value)+' (volume final '+exato(p.volume)+' mL)';
    const anterior=meds.length;
    addMed(cfg.nome+' — BIC',descricao,'EV','');
    if(meds.length===anterior)return; // usuário cancelou ocorrência duplicada
    const m=meds[meds.length-1];
    m.aprazo='__custom__';
    m.aprazoTexto='BIC contínua — '+exato(taxa)+' mL/h';
    // dose real da velocidade prescrita (já arredondada), também em mcg/kg/min quando houver peso
    const mcg=d.kg && equivalentes(cfg,p.concentracao,taxa,d.kg).find(u=>u[0]==='mcg/kg/min');
    const dose=!usaPeso(cfg) || d.kg ? fmtDose(doseDaTaxa(cfg,p.concentracao,taxa,d.kg))+' '+cfg.dose+(mcg?' = '+fmtDose(mcg[1])+' mcg/kg/min':'')+
      (usaPeso(cfg)||mcg?' ('+exato(d.kg)+' kg)':'')+'. ' : '';
    m.obs=(dose?'Dose: '+dose:'')+'Conferir preparo e programação da bomba.';
    renderMeds();
    $('bicVelocidade').value=''; $('bicDose').value=''; ultimo='taxa';
    mostrar();
    msg.textContent=cfg.nome+' adicionado. Revise os campos editáveis da medicação.';
  }
  function iniciar(){
    const card=$('bicForm'); if(!card || $('bicMedicamento'))return;
    const campo=(id,rotulo,ph)=>'<label for="'+id+'">'+rotulo+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="'+ph+'">';
    card.innerHTML=[
      '<div class="calc-grade bic-topo"><div class="field">'+campo('bicPeso','Peso / peso estimado (kg)','Ex: 70')+'</div>',
      '<div class="field"><label for="bicMedicamento">Medicação</label><select id="bicMedicamento">',
      GRUPOS.map((g,i)=>'<optgroup label="'+g+'">'+Object.entries(DROGAS).filter(([,c])=>c.g===i).map(([k,c])=>'<option value="'+k+'">'+c.nome+'</option>').join('')+'</optgroup>').join(''),
      '</select></div></div>',
      '<div class="field"><label for="bicApresentacao">Ampola do serviço</label><select id="bicApresentacao"></select></div>',
      '<div id="bicOutraBox"><div class="calc-grade"><div class="field">'+campo('bicOutraQtd','Quantidade na ampola','')+'</div>',
      '<div class="field">'+campo('bicOutraMl','Volume da ampola (mL)','Ex: 10')+'</div></div></div>',
      '<div class="field" id="bicPreparoBox"><label for="bicConcentracao">Solução</label><select id="bicConcentracao"></select></div>',
      '<div class="calc-grade bic-mistura"><div class="field" id="bicAmpolasBox">'+campo('bicAmpolas','Ampolas','Ex: 4')+'</div>',
      '<div class="field">'+campo('bicMl','ou mL da medicação','Ex: 40')+'</div>',
      '<div class="field"><label for="bicDiluente">Diluente</label><select id="bicDiluente"><option>SF 0,9%</option><option>SG 5%</option><option value="puro">Sem diluir (puro)</option></select></div>',
      '<div class="field" id="bicSoroBox">'+campo('bicSoro','Soro (mL)','Ex: 210')+'</div>',
      '<div class="field" id="bicVolumeBox">'+campo('bicVolume','ou volume final (mL)','Ex: 250')+'</div></div>',
      '<div id="bicResultado" class="calc-resultado" aria-live="polite"></div>',
      '<div class="calc-grade"><div class="field">'+campo('bicVelocidade','Velocidade (mL/h)','Mostra a dose')+'</div>',
      '<div class="field"><label for="bicDose" id="bicDoseRotulo">Dose</label><input id="bicDose" type="text" inputmode="decimal" autocomplete="off" placeholder="Calcula os mL/h"></div></div>',
      '<div id="bicEntrando" aria-live="polite"></div>',
      '<div id="bicReferencia" class="calc-cuidados"></div>',
      '<button class="btn btn-teal" type="button" id="bicAdicionar">+ Adicionar BIC</button>',
      '<div id="bicMensagem" class="card-note" role="status" aria-live="polite"></div>'
    ].join('');
    const manual=(id,fn)=>$(id).addEventListener('input',()=>{$('bicConcentracao').value='';fn();mostrar();});
    $('bicMedicamento').addEventListener('change',trocarMedicamento);
    $('bicApresentacao').addEventListener('change',trocarApresentacao);
    $('bicConcentracao').addEventListener('change',aplicarSolucao);
    manual('bicAmpolas',()=>{fonteQtd='amp';}); manual('bicMl',()=>{fonteQtd='ml';});
    manual('bicSoro',()=>{fonteVol='soro';}); manual('bicVolume',()=>{fonteVol='vf';});
    $('bicDiluente').addEventListener('change',()=>{$('bicConcentracao').value='';mostrar();});
    ['bicOutraQtd','bicOutraMl'].forEach(id=>$(id).addEventListener('input',trocarApresentacao));
    $('bicPeso').addEventListener('input',mostrar);
    $('bicVelocidade').addEventListener('input',()=>{ultimo='taxa';mostrar();});
    $('bicDose').addEventListener('input',()=>{ultimo='dose';mostrar();});
    $('bicAdicionar').addEventListener('click',adicionarBIC);
    trocarMedicamento();
    PacienteCalculo.ligarPeso('bicPeso');
  }
  if(typeof window!=='undefined')window.CalculoBIC={DROGAS,calcularPreparo,doseDaTaxa,taxaDaDose,solucoes,equivalentes};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
