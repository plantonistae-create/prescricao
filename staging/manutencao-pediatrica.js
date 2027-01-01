/* Soro de manutenção pediátrico — volume por Holliday-Segar (100/50/20 mL/kg/dia).
   Composição: a diretriz AAP 2018 recomenda solução isotônica com glicose (28 dias a 18 anos). */
(function(){
  'use strict';
  const TETO_ML_DIA = 2400;
  const NA_POR_ML_NACL20 = 3.42; // mEq de sódio por mL de NaCl 20%
  const SOROS = {
    sgf:    {rotulo:'SGF — glicose 5% + NaCl 0,9% (isotônico)', nome:'SGF (glicose 5% + NaCl 0,9%)', na:154},
    sgnacl: {rotulo:'SG 5% + NaCl 20% (isotônico, preparado)', nome:'SG 5%', nacl:true},
    sf:     {rotulo:'SF 0,9% (isotônico, sem glicose)', nome:'SF 0,9%', na:154,
             aviso:'SF 0,9% não contém glicose: risco de hipoglicemia em criança em jejum, sobretudo lactente. Monitorar glicemia capilar.'},
    sg:     {rotulo:'SG 5% puro (hipotônico — não recomendado)', nome:'SG 5%', na:0, confirmar:true,
             aviso:'SG 5% puro não contém sódio: risco de hiponatremia grave. Não é recomendado como manutenção.'}
  };
  const $ = id => document.getElementById(id);
  const fmt = (x,casas=1) => String(Number(x.toFixed(casas))).replace('.',',');

  function volumeHollidaySegar(kg){
    const ml = Math.min(kg,10)*100 + Math.min(Math.max(kg-10,0),10)*50 + Math.max(kg-20,0)*20;
    return Math.min(ml, TETO_ML_DIA);
  }
  function lerPeso(texto){
    const t = String(texto||'').trim();
    if(!/^\d{1,3}(?:[.,]\d{1,3})?$/.test(t)) return null;
    const kg = Number(t.replace(',','.'));
    return kg>=1 && kg<=150 ? kg : null;
  }
  // Holliday-Segar não vale para recém-nascido (até 28 dias).
  function possivelNeonato(kg, idade){
    const t = String(idade||'').toLowerCase();
    const dias = t.match(/(\d+)\s*(?:dias?|d)\b/);
    const temMesOuAno = /\d\s*(?:m[eê]s|meses|m\b|anos?|a\b)/.test(t);
    return kg<3.5 || /\brn\b|rec[eé]m/.test(t) || (!!dias && !temMesOuAno && Number(dias[1])<=28);
  }
  function calcular(kg, tipo, percentual, etapas){
    const soro = SOROS[tipo];
    const horas = 24/etapas;
    const total = volumeHollidaySegar(kg)*percentual/100;
    const porEtapa = Math.round(total/etapas);
    // 4 mL de NaCl 20% para cada 100 mL de SG 5% (= 20 mL em 500 mL), já dentro do volume total
    const nacl = soro.nacl ? Math.round(porEtapa*4/104*2)/2 : 0;
    return {soro, horas, etapas, percentual, porEtapa, nacl,
      base: porEtapa-nacl,
      dia: porEtapa*etapas,
      taxa: Math.round(porEtapa/horas*10)/10,
      sodio: soro.nacl ? nacl*NA_POR_ML_NACL20/porEtapa*1000 : soro.na,
      teto: volumeHollidaySegar(kg)>=TETO_ML_DIA};
  }
  function lerFormulario(){
    const kg = lerPeso($('manutPeso').value);
    return kg===null ? null : {kg, r:calcular(kg, $('manutSoro').value,
      Number($('manutPercentual').value), Number($('manutEtapas').value))};
  }
  function avisosDe(kg, r){
    const avisos=[];
    if(possivelNeonato(kg, $('pAge')?.value))
      avisos.push('Possível recém-nascido: Holliday-Segar não se aplica até 28 dias de vida. Usar protocolo neonatal.');
    if(r.soro.aviso) avisos.push(r.soro.aviso);
    if(r.teto) avisos.push('Volume limitado ao teto de '+TETO_ML_DIA+' mL/dia.');
    return avisos;
  }
  function mostrar(){
    const alvo=$('manutResultado'), dados=lerFormulario();
    $('manutMensagem').textContent='';
    if(!dados){ alvo.textContent='Informe o peso em kg (ex.: 12,5) para calcular.'; return; }
    const {kg,r}=dados;
    alvo.innerHTML='<strong>'+r.dia+' mL em 24h — '+fmt(r.taxa)+' mL/h</strong><br>'+
      r.etapas+(r.etapas===1?' etapa':' etapas')+' de '+r.porEtapa+' mL, cada uma em '+r.horas+'h'+
      (r.nacl ? ': SG 5% '+fmt(r.base)+' mL + NaCl 20% '+fmt(r.nacl)+' mL' : '')+
      '<br>Sódio da solução: cerca de '+Math.round(r.sodio)+' mEq/L'+
      avisosDe(kg,r).map(a=>'<br>⚠️ '+a).join('');
  }
  function adicionar(){
    const dados=lerFormulario(), msg=$('manutMensagem');
    if(!dados){ msg.textContent='Informe um peso válido, em kg, entre 1 e 150.'; $('manutPeso').focus(); return; }
    const {kg,r}=dados;
    if(solutions.some(s=>s.manutencao) &&
       !confirm('Já existe um soro de manutenção nesta prescrição.\n\nAdicionar outro mesmo assim?')) return;
    const neonato=possivelNeonato(kg, $('pAge')?.value);
    if((neonato || r.soro.confirmar) &&
       !confirm('ATENÇÃO\n\n'+avisosDe(kg,r).join('\n\n')+'\n\nPrescrever mesmo assim?')) return;
    addSolution();
    const s=solutions[solutions.length-1];
    s.manutencao=true;
    s.base.name='__custom__'; s.base.dose='';
    s.customName=r.soro.nome;
    s.customDose=fmt(r.base)+' mL';
    if(r.nacl) s.meds.push({id:'sm'+(medSeq++), name:'NaCl 20%', dose:fmt(r.nacl)+' mL', dil:'', useDil:false});
    s.aprazo='__custom__';
    s.aprazoTexto=(r.etapas===1 ? 'correr em 24h' : r.horas+'/'+r.horas+'h ('+r.etapas+' etapas), cada etapa em '+r.horas+'h')+
      ', a '+fmt(r.taxa)+' mL/h';
    s.obs='Manutenção'+(r.percentual===100?'':' '+r.percentual+'%')+' — Holliday-Segar, peso '+fmt(kg,3)+' kg';
    renderSolutions();
    mostrar();
    msg.textContent='Soro de manutenção adicionado. Revise antes de imprimir.';
  }
  function iniciar(){
    const alvo=$('manutForm'); if(!alvo || $('manutPeso')) return;
    const sel=(id,r,ops)=>'<div class="field"><label for="'+id+'">'+r+'</label><select id="'+id+'">'+ops+'</select></div>';
    alvo.innerHTML='<div class="calc-grade">'+
      '<div class="field"><label for="manutPeso">Peso / peso estimado (kg)</label><input id="manutPeso" type="text" inputmode="decimal" autocomplete="off" placeholder="Ex: 12,5"></div>'+
      sel('manutSoro','Soro',Object.entries(SOROS).map(([k,s])=>'<option value="'+k+'">'+s.rotulo+'</option>').join(''))+
      sel('manutEtapas','Etapas em 24h','<option value="4">4 etapas de 6h</option><option value="3">3 etapas de 8h</option><option value="2">2 etapas de 12h</option><option value="1">1 etapa de 24h</option>')+
      sel('manutPercentual','Volume','<option value="100">100%</option><option value="80">80% (restrição)</option><option value="70">70% (restrição)</option><option value="50">50% (restrição)</option>')+
      '</div><div id="manutResultado" class="calc-resultado" aria-live="polite"></div>'+
      '<button class="btn btn-teal" type="button" id="manutAdicionar">+ Adicionar manutenção</button>'+
      '<div id="manutMensagem" class="card-note" role="status" aria-live="polite"></div>'+
      '<details class="calc-ajuda"><summary>Regra e limites</summary>Holliday-Segar: 100 mL/kg até 10 kg, + 50 mL/kg de 10 a 20 kg, + 20 mL/kg acima de 20 kg, por dia (teto 2.400 mL). Só manutenção: não inclui expansão nem reposição de perdas. Não usar até 28 dias de vida. Avaliar à parte cardiopatia, doença renal ou hepática, cetoacidose e neurocirurgia. O potássio não é incluído.</details>';
    $('manutPeso').addEventListener('input',mostrar);
    ['manutSoro','manutEtapas','manutPercentual'].forEach(id=>$(id).addEventListener('change',mostrar));
    $('pAge')?.addEventListener('input',mostrar);
    $('manutAdicionar').addEventListener('click',adicionar);
    PacienteCalculo.ligarPeso('manutPeso');
    mostrar();
  }
  window.ManutencaoPediatrica={volumeHollidaySegar,lerPeso,possivelNeonato,calcular};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
