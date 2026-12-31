/* BIC: a concentração é calculada a partir da ampola escolhida + soro, pois as
   apresentações variam entre serviços. A faixa usual (guia) só gera aviso. */
(function(){
  'use strict';
  // [quantidade total na ampola, volume em mL] na unidade da medicação
  const amp=(qtd,ml,forma='ampola',rotulo='')=>({qtd,ml,forma,rotulo});
  const DROGAS = {
    midazolam: {nome:'Midazolam',unidade:'mg',dose:'mg/kg/h',faixa:[0.03,0.2],soro:'SF 0,9%',
      apres:[amp(15,3),amp(50,10),amp(5,5)],
      // preparos informados pelo serviço
      preparos:{1:[{n:4,sf:210},{n:2,sf:80},{n:4,sf:60}]}},
    fentanil: {nome:'Fentanil',unidade:'mcg',dose:'mcg/kg/h',faixa:[0.7,2],soro:'SF 0,9%',
      apres:[amp(100,2),amp(250,5),amp(500,10)],
      preparos:{2:[{n:5,sf:450},{n:4,sf:210},{n:4,sf:160}]}},
    noradrenalina: {nome:'Noradrenalina (base)',unidade:'mg',dose:'mcg/kg/min',faixa:[0.01,3],soro:'SG 5%',
      preparos:{0:[{n:2,sf:242},{n:4,sf:234},{n:8,sf:218}]}, // volume final 250 mL (guia p. 286–291)
      apres:[amp(4,4,'ampola','4 mg de base em 4 mL (= 8 mg de hemitartarato)')],
      nota:'Contas em noradrenalina BASE (1 mg/mL), não em hemitartarato (2 mg/mL). A bula recomenda SG 5%; SF 0,9% isolado pode reduzir a potência.'},
    adrenalina: {nome:'Adrenalina',unidade:'mg',dose:'mcg/kg/min',faixa:[0.05,2],soro:'SF 0,9%',apres:[amp(1,1)]},
    dobutamina: {nome:'Dobutamina',unidade:'mg',dose:'mcg/kg/min',soro:'SF 0,9%',apres:[amp(250,20)]},
    dopamina: {nome:'Dopamina',unidade:'mg',dose:'mcg/kg/min',soro:'SF 0,9%',apres:[amp(50,10)]},
    nitroglicerina: {nome:'Nitroglicerina',unidade:'mg',dose:'mcg/min',soro:'SG 5%',
      apres:[amp(25,5),amp(50,10)],nota:'Usar frasco e equipo sem PVC (adsorção da nitroglicerina).'},
    nitroprussiato: {nome:'Nitroprussiato de sódio',unidade:'mg',dose:'mcg/kg/min',soro:'SG 5%',
      apres:[amp(50,2)],nota:'Diluir em SG 5% e proteger da luz.'},
    amiodarona: {nome:'Amiodarona',unidade:'mg',dose:'mg/min',faixa:[0.5,1],soro:'SG 5%',
      apres:[amp(150,3)],nota:'Diluir em SG 5%; não usar SF 0,9%.'},
    cetamina: {nome:'Cetamina',unidade:'mg',dose:'mg/kg/h',soro:'SF 0,9%',apres:[amp(100,2),amp(500,10)]},
    propofol: {nome:'Propofol',unidade:'mg',dose:'mg/kg/h',soro:'puro',apres:[amp(200,20)]},
    dexmedetomidina: {nome:'Dexmedetomidina',unidade:'mcg',dose:'mcg/kg/h',soro:'SF 0,9%',apres:[amp(200,2,'frasco')]},
    insulina: {nome:'Insulina Regular',unidade:'UI',dose:'UI/kg/h',soro:'SF 0,9%',
      apres:[amp(100,1,'mL','100 UI/mL — informe quantos mL do frasco')]}
  };
  const $=id=>document.getElementById(id);
  const fmt=x=>String(Number(Number(x).toPrecision(4))).replace('.',',');
  const exato=x=>String(Number(Number(x).toFixed(3))).replace('.',',');
  const fmtDose=x=>String(Number(Number(x).toPrecision(3))).replace('.',',');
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
  const rotuloAmp=(cfg,a)=>a.rotulo || fmt(a.qtd)+' '+cfg.unidade+' / '+fmt(a.ml)+' mL ('+fmt(a.qtd/a.ml)+' '+cfg.unidade+'/mL)';
  const fmtConc=(cfg,c)=>cfg.unidade==='mg' && c<0.1 ? fmt(c*1000)+' mcg/mL' : fmt(c)+' '+cfg.unidade+'/mL';
  const usaPeso=cfg=>cfg.dose.includes('/kg');

  function calcularPreparo(a,n,soro){
    const volume=n*a.ml+soro;
    return {volume,quantidade:n*a.qtd,concentracao:n*a.qtd/volume};
  }
  // quanto 1 mL/h entrega, na unidade de dose da medicação
  function dosePorMlH(cfg,conc,kg){
    const massa=cfg.unidade==='mg' && cfg.dose.startsWith('mcg') ? conc*1000 : conc;
    return massa/(cfg.dose.endsWith('/min')?60:1)/(usaPeso(cfg)?kg:1);
  }
  const doseDaTaxa=(cfg,conc,taxa,kg)=>taxa*dosePorMlH(cfg,conc,kg);
  const taxaDaDose=(cfg,conc,dose,kg)=>Math.round(dose/dosePorMlH(cfg,conc,kg)*10)/10;

  let ultimo='taxa'; // campo que o prescritor digitou por último: 'taxa' ou 'dose'

  function ler(){
    const cfg=DROGAS[$('bicMedicamento').value];
    const sel=$('bicApresentacao').value;
    let a=null;
    if(sel==='outra'){
      const qtd=lerNumero($('bicOutraQtd').value), ml=lerNumero($('bicOutraMl').value);
      if(qtd>0 && ml>0) a=amp(qtd,ml);
    } else if(sel!=='') a=cfg.apres[Number(sel)];
    const n=lerNumero($('bicAmpolas').value);
    const puro=$('bicDiluente').value==='puro';
    const soro=puro ? 0 : lerNumero($('bicSoro').value);
    const kg=lerNumero($('bicPeso').value,0.5);
    const p=a && n>0 && soro!==null && (puro || soro>0) ? calcularPreparo(a,n,soro) : null;
    return {cfg,a,n,puro,soro,p,kg:kg!==null && kg<=300 ? kg : null};
  }
  function mostrar(){
    const d=ler(), {cfg,p}=d, saida=$('bicResultado');
    $('bicMensagem').textContent='';
    $('bicOutraBox').style.display=$('bicApresentacao').value==='outra'?'':'none';
    $('bicSoroBox').style.display=d.puro?'none':'';
    $('bicPesoBox').style.display=usaPeso(cfg)?'':'none';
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
    if(p) linhas.push('Concentração: '+fmtConc(cfg,p.concentracao)+' — '+fmt(p.quantidade)+' '+cfg.unidade+' em '+exato(p.volume)+' mL (volume final)');
    else linhas.push('Escolha a ampola, a quantidade e o volume de soro para calcular a concentração.');
    if(ultimo==='dose' && $('bicDose').value && !podeDose) linhas.push('Para calcular a velocidade pela dose, complete o preparo'+(usaPeso(cfg)?' e o peso.':'.'));
    if(cfg.faixa){
      const v=lerNumero($('bicDose').value)??Number($('bicDose').value.replace(',','.'));
      linhas.push((v>0 && (v<cfg.faixa[0] || v>cfg.faixa[1]) ? '⚠️ Dose fora da faixa usual do adulto: ' : 'Faixa usual do adulto: ')+fmt(cfg.faixa[0])+'–'+fmt(cfg.faixa[1])+' '+cfg.dose+' (guia).');
    }
    if(cfg.nota) linhas.push('⚠️ '+cfg.nota);
    saida.textContent=linhas.join('\n');
  }
  function aplicarPreparo(){
    const lista=DROGAS[$('bicMedicamento').value].preparos?.[$('bicApresentacao').value];
    const p=lista?.[$('bicConcentracao').value];
    if(p){
      $('bicAmpolas').value=String(p.n); $('bicSoro').value=String(p.sf); $('bicDiluente').value=DROGAS[$('bicMedicamento').value].soro;
    }
    mostrar();
  }
  function trocarApresentacao(){
    const cfg=DROGAS[$('bicMedicamento').value];
    const i=$('bicApresentacao').value, lista=cfg.preparos?.[i];
    $('bicAmpolas').value=''; $('bicSoro').value='';
    $('bicPreparoBox').style.display=lista?'':'none';
    $('bicConcentracao').innerHTML='<option value="">Montar o preparo abaixo</option>'+(lista||[]).map((p,k)=>
      '<option value="'+k+'">'+fmtConc(cfg,calcularPreparo(cfg.apres[i],p.n,p.sf).concentracao)+' — '+p.n+' ampolas + '+p.sf+' mL '+cfg.soro+'</option>').join('');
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
    if(!p){ msg.textContent='Escolha a ampola e informe a quantidade e o volume de soro.'; $('bicApresentacao').focus(); return; }
    if(!taxa){ msg.textContent='Informe a velocidade em mL/h, ou a dose'+(usaPeso(cfg)?' com o peso':'')+', maior que zero.'; $('bicVelocidade').focus(); return; }
    const plural=n>1 && a.forma!=='mL' ? 's' : '';
    const item=a.forma==='mL' ? exato(n)+' mL do frasco ('+fmt(a.qtd/a.ml)+' '+cfg.unidade+'/mL)'
      : exato(n)+' '+a.forma+plural+' de '+fmt(a.ml)+' mL ('+fmt(a.qtd)+' '+cfg.unidade+'/'+fmt(a.ml)+' mL)';
    const descricao=fmtConc(cfg,p.concentracao)+'; preparo: '+item+
      (d.puro ? ', sem diluir' : ' + '+exato(d.soro)+' mL de '+$('bicDiluente').value)+' (volume final '+exato(p.volume)+' mL)';
    const anterior=meds.length;
    addMed(cfg.nome+' — BIC',descricao,'EV','');
    if(meds.length===anterior)return; // usuário cancelou ocorrência duplicada
    const m=meds[meds.length-1];
    m.aprazo='__custom__';
    m.aprazoTexto='BIC contínua — '+exato(taxa)+' mL/h';
    // dose real da velocidade prescrita (já arredondada)
    const dose=!usaPeso(cfg) || d.kg ? fmtDose(doseDaTaxa(cfg,p.concentracao,taxa,d.kg))+' '+cfg.dose+(usaPeso(cfg)?' ('+exato(d.kg)+' kg)':'')+'. ' : '';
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
      '<div class="calc-grade"><div class="field"><label for="bicMedicamento">Medicação</label><select id="bicMedicamento">',
      Object.entries(DROGAS).map(([k,c])=>'<option value="'+k+'">'+c.nome+'</option>').join(''),
      '</select></div>',
      '<div class="field"><label for="bicApresentacao">Ampola da unidade</label><select id="bicApresentacao"></select></div></div>',
      '<div id="bicOutraBox"><div class="calc-grade"><div class="field">'+campo('bicOutraQtd','Quantidade na ampola','')+'</div>',
      '<div class="field">'+campo('bicOutraMl','Volume da ampola (mL)','Ex: 10')+'</div></div></div>',
      '<div class="field" id="bicPreparoBox"><label for="bicConcentracao">Preparos prontos</label><select id="bicConcentracao"></select></div>',
      '<div class="calc-grade"><div class="field">'+campo('bicAmpolas','Quantas ampolas','Ex: 2')+'</div>',
      '<div class="field"><label for="bicDiluente">Diluente</label><select id="bicDiluente"><option>SF 0,9%</option><option>SG 5%</option><option value="puro">Sem diluir (puro)</option></select></div>',
      '<div class="field" id="bicSoroBox">'+campo('bicSoro','Soro (mL)','Ex: 100')+'</div></div>',
      '<div class="calc-grade"><div class="field" id="bicPesoBox">'+campo('bicPeso','Peso (kg)','Ex: 70')+'</div>',
      '<div class="field"><label for="bicDose" id="bicDoseRotulo">Dose</label><input id="bicDose" type="text" inputmode="decimal" autocomplete="off" placeholder="Calcula os mL/h"></div>',
      '<div class="field">'+campo('bicVelocidade','Velocidade (mL/h)','ou digite aqui')+'</div></div>',
      '<div id="bicResultado" class="calc-resultado" aria-live="polite"></div>',
      '<button class="btn btn-teal" type="button" id="bicAdicionar">+ Adicionar BIC</button>',
      '<div id="bicMensagem" class="card-note" role="status" aria-live="polite"></div>'
    ].join('');
    $('bicMedicamento').addEventListener('change',trocarMedicamento);
    $('bicApresentacao').addEventListener('change',trocarApresentacao);
    $('bicConcentracao').addEventListener('change',aplicarPreparo);
    ['bicAmpolas','bicSoro'].forEach(id=>$(id).addEventListener('input',()=>{$('bicConcentracao').value='';mostrar();}));
    $('bicDiluente').addEventListener('change',()=>{$('bicConcentracao').value='';mostrar();});
    ['bicOutraQtd','bicOutraMl','bicPeso'].forEach(id=>$(id).addEventListener('input',mostrar));
    $('bicVelocidade').addEventListener('input',()=>{ultimo='taxa';mostrar();});
    $('bicDose').addEventListener('input',()=>{ultimo='dose';mostrar();});
    $('bicAdicionar').addEventListener('click',adicionarBIC);
    trocarMedicamento();
    PacienteCalculo.ligarPeso('bicPeso');
  }
  if(typeof window!=='undefined')window.CalculoBIC={DROGAS,calcularPreparo,doseDaTaxa,taxaDaDose};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
