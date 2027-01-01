/* Soro de manutenção pediátrico — volume por Holliday-Segar (100/50/20 mL/kg/dia).
   Composição: a diretriz AAP 2018 recomenda solução isotônica com glicose (28 dias a 18 anos). */
(function(){
  'use strict';
  const TETO_ML_DIA = 2400;
  const NA_POR_ML_NACL20 = 3.42; // mEq de sódio por mL de NaCl 20%
  // KCl: 2 mEq para cada 100 mL (20 mEq/L), pela regra de Holliday-Segar
  const KCL = {'19':{nome:'KCl 19,1%', mEq:2.56}, '10':{nome:'KCl 10%', mEq:1.34}};
  const SOROS = {
    sgnacl: {rotulo:'SG 5% + NaCl 20% (com glicose e sódio)', nome:'SG 5%', nacl:true, glic:5},
    sgf:    {rotulo:'SGF pronto: glicose 5% + NaCl 0,9%', glic:5, nome:'SGF (glicose 5% + NaCl 0,9%)', na:154},
    sf:     {rotulo:'SF 0,9% (sem glicose)', glic:0, nome:'SF 0,9%', na:154,
             aviso:'SF 0,9% não contém glicose: risco de hipoglicemia em criança em jejum, sobretudo lactente. Monitorar glicemia capilar.'},
    sg:     {rotulo:'SG 5% puro (sem sódio — não recomendado)', glic:5, nome:'SG 5%', na:0, confirmar:true,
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
  function calcular(kg, tipo, percentual, etapas, kcl=''){
    const soro = SOROS[tipo];
    const horas = 24/etapas;
    const total = volumeHollidaySegar(kg)*percentual/100;
    const porEtapa = Math.round(total/etapas);
    // 4 mL de NaCl 20% para cada 100 mL de SG 5% (= 20 mL em 500 mL), já dentro do volume total
    const nacl = soro.nacl ? Math.round(porEtapa*4/104*2)/2 : 0;
    const k = KCL[kcl], kml = k ? Math.round(porEtapa*0.02/k.mEq*10)/10 : 0;
    const base = Math.round((porEtapa-nacl-kml)*10)/10;
    return {soro, horas, etapas, percentual, porEtapa, nacl, k, kml, base,
      potassio: k ? kml*k.mEq : 0,
      glicose: base*soro.glic/100*etapas,
      dia: porEtapa*etapas,
      taxa: Math.round(porEtapa/horas*10)/10, h: horas,
      sodio: soro.nacl ? nacl*NA_POR_ML_NACL20/porEtapa*1000 : soro.na*base/porEtapa,
      teto: volumeHollidaySegar(kg)>=TETO_ML_DIA};
  }
  // Preparo ajustado pelo médico: {vol,nacl,kml,h} por etapa. Parte do padrão; devolve {erro} se não fechar.
  function personalizar(r, p){
    const n = t => /^\d+(?:[.,]\d+)?$/.test(String(t).trim()) ? Number(String(t).replace(',','.')) : null;
    const vol=n(p.vol), nacl=n(p.nacl), kml=n(p.kml), h=n(p.h);
    if(!vol || !h || nacl===null || kml===null) return {erro:'Preencha volume, NaCl, KCl e tempo (use 0 para tirar).'};
    if(vol>3000) return {erro:'Confira o volume da etapa.'};
    if(h>r.horas) return {erro:'O tempo ('+fmt(h)+'h) não cabe no intervalo de '+r.horas+' em '+r.horas+' horas.'};
    const base=Math.round((vol-nacl-kml)*10)/10;
    if(base<=0) return {erro:'NaCl e KCl passam do volume da etapa.'};
    const k=kml ? r.k || KCL['19'] : null;
    return {...r, pers:true, porEtapa:vol, nacl, k, kml, base, h, dia:Math.round(vol*r.etapas*10)/10, taxa:Math.round(vol/h*10)/10,
      potassio:k ? kml*k.mEq : 0, glicose:base*r.soro.glic/100*r.etapas,
      sodio:((r.soro.na||0)*base/1000+nacl*NA_POR_ML_NACL20)/vol*1000, teto:false};
  }
  const campos = () => ({vol:$('manutVol').value, nacl:$('manutNacl').value, kml:$('manutKml').value, h:$('manutH').value});
  const personalizado = () => $('manutPreparo').value==='p';
  function padraoNosCampos(r){
    $('manutVol').value=fmt(r.porEtapa); $('manutNacl').value=fmt(r.nacl); $('manutKml').value=fmt(r.kml); $('manutH').value=fmt(r.horas);
  }
  function lerFormulario(){
    const kg = lerPeso($('manutPeso').value);
    if(kg===null) return null;
    const r=calcular(kg, $('manutSoro').value,
      Number($('manutPercentual').value), Number($('manutEtapas').value), $('manutKcl').value);
    return {kg, r:personalizado() ? personalizar(r, campos()) : r};
  }
  function avisosDe(kg, r){
    const avisos=[];
    if(possivelNeonato(kg, $('pAge')?.value))
      avisos.push('Possível recém-nascido: Holliday-Segar não se aplica até 28 dias de vida. Usar protocolo neonatal.');
    if(r.soro.aviso) avisos.push(r.soro.aviso);
    if(r.k && r.potassio/r.h/kg>0.25) avisos.push('KCl a '+fmt(r.potassio/r.h/kg,2)+' mEq/kg/h: acima de 0,25 mEq/kg/h, risco de arritmia.');
    if(r.k && r.potassio/r.porEtapa*1000>40) avisos.push('KCl concentrado: '+Math.round(r.potassio/r.porEtapa*1000)+' mEq/L, acima de 40 mEq/L para veia periférica.');
    if(r.teto) avisos.push('Volume limitado ao teto de '+TETO_ML_DIA+' mL/dia.');
    return avisos;
  }
  const partes = r => [r.soro.nome+' '+fmt(r.base)+' mL'].concat(r.nacl ? 'NaCl 20% '+fmt(r.nacl)+' mL' : [], r.k ? r.k.nome+' '+fmt(r.kml)+' mL' : []);
  function mostrar(){
    const alvo=$('manutResultado'), dados=lerFormulario();
    $('manutMensagem').textContent='';
    if(!dados){ alvo.textContent='Informe o peso em kg (ex.: 12,5) para calcular.'; return; }
    const {kg,r}=dados;
    if(r.erro){ alvo.textContent=r.erro; return; }
    alvo.innerHTML='<strong>'+(r.pers ? 'Personalizado: ' : 'Padrão: ')+fmt(r.dia)+' mL em 24h — '+fmt(r.taxa)+' mL/h</strong><br>'+
      (r.etapas===1 ? '1 etapa de '+fmt(r.porEtapa)+' mL, correr em '+fmt(r.h)+'h' : r.etapas+' etapas de '+fmt(r.porEtapa)+' mL, de '+r.horas+' em '+r.horas+' horas, cada uma em '+fmt(r.h)+'h')+
      '<br>Cada etapa: '+partes(r).join(' + ')+
      '<br>Em 24h: glicose '+Math.round(r.glicose)+' g, sódio '+Math.round(r.sodio*r.dia/1000)+' mEq ('+Math.round(r.sodio)+' mEq/L), potássio '+fmt(r.potassio*r.etapas)+' mEq'+(r.k ? ' ('+Math.round(r.potassio/r.porEtapa*1000)+' mEq/L)' : '')+
      (r.k ? '<br>KCl: só com diurese presente, conferindo K⁺ e função renal.' : '')+
      avisosDe(kg,r).map(a=>'<br>⚠️ '+a).join('');
  }
  function adicionar(){
    const dados=lerFormulario(), msg=$('manutMensagem');
    if(!dados){ msg.textContent='Informe um peso válido, em kg, entre 1 e 150.'; $('manutPeso').focus(); return; }
    const {kg,r}=dados;
    if(solutions.some(s=>s.manutencao) &&
       !confirm('Já existe um soro de manutenção nesta prescrição.\n\nAdicionar outro mesmo assim?')) return;
    if(r.erro){ msg.textContent=r.erro; return; }
    const neonato=possivelNeonato(kg, $('pAge')?.value);
    if((neonato || r.soro.confirmar || avisosDe(kg,r).some(a=>a.startsWith('KCl'))) &&
       !confirm('ATENÇÃO\n\n'+avisosDe(kg,r).join('\n\n')+'\n\nPrescrever mesmo assim?')) return;
    addSolution();
    const s=solutions[solutions.length-1];
    s.manutencao=true;
    s.base.name='__custom__'; s.base.dose='';
    s.customName=r.soro.nome;
    s.customDose=fmt(r.base)+' mL';
    if(r.nacl) s.meds.push({id:'sm'+(medSeq++), name:'NaCl 20%', dose:fmt(r.nacl)+' mL', dil:'', useDil:false});
    if(r.k) s.meds.push({id:'sm'+(medSeq++), name:r.k.nome, dose:fmt(r.kml)+' mL ('+fmt(r.potassio)+' mEq)', dil:'', useDil:false});
    s.aprazo='__custom__';
    s.aprazoTexto=(r.etapas===1 ? '1 etapa de '+fmt(r.porEtapa)+' mL, correr em '+fmt(r.h)+'h' : 'de '+r.horas+' em '+r.horas+' horas ('+r.etapas+' etapas de '+fmt(r.porEtapa)+' mL), cada etapa em '+fmt(r.h)+'h')+
      ', a '+fmt(r.taxa)+' mL/h';
    s.obs='Manutenção'+(r.pers ? '' : (r.percentual===100?'':' '+r.percentual+'%')+' — Holliday-Segar')+', peso '+fmt(kg,3)+' kg';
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
      sel('manutKcl','Potássio','<option value="19">KCl 19,1%</option><option value="10">KCl 10%</option><option value="">Sem KCl</option>')+
      sel('manutEtapas','Etapas em 24h','<option value="4">de 6 em 6h</option><option value="3">de 8 em 8h</option><option value="2">de 12 em 12h</option><option value="1">1 só, em 24h</option>')+
      sel('manutPercentual','Volume','<option value="100">100%</option><option value="80">80% (restrição)</option><option value="70">70% (restrição)</option><option value="50">50% (restrição)</option>')+
      sel('manutPreparo','Preparo','<option value="">Padrão (recomendado)</option><option value="p">Personalizado</option>')+
      '</div><div class="calc-grade" id="manutPers" hidden>'+
      [['manutVol','mL por etapa'],['manutNacl','NaCl 20% (mL)'],['manutKml','KCl (mL)'],['manutH','Correr em (horas)']].map(([id,t])=>'<div class="field"><label for="'+id+'">'+t+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off"></div>').join('')+
      '</div><div id="manutResultado" class="calc-resultado" aria-live="polite"></div>'+
      '<button class="btn btn-teal" type="button" id="manutAdicionar">+ Adicionar manutenção</button>'+
      '<div id="manutMensagem" class="card-note" role="status" aria-live="polite"></div>'+
      '<details class="calc-ajuda"><summary>Regra e limites</summary>Holliday-Segar: 100 mL/kg até 10 kg, + 50 mL/kg de 10 a 20 kg, + 20 mL/kg acima de 20 kg, por dia (teto 2.400 mL). Só manutenção: não inclui expansão nem reposição de perdas. Não usar até 28 dias de vida. Avaliar à parte cardiopatia, doença renal ou hepática, cetoacidose e neurocirurgia. Potássio: 2 mEq para cada 100 mL. Não corrige hipocalemia.</details>';
    // mudar a receita volta os campos personalizados ao padrão novo, para não sobrar número do cálculo anterior
    const refazer=()=>{
      const kg=lerPeso($('manutPeso').value), p=personalizado(); $('manutPers').hidden=!p;
      if(p&&kg!==null)padraoNosCampos(calcular(kg,$('manutSoro').value,Number($('manutPercentual').value),Number($('manutEtapas').value),$('manutKcl').value));
      mostrar();
    };
    $('manutPeso').addEventListener('input',refazer);
    ['manutSoro','manutKcl','manutEtapas','manutPercentual','manutPreparo'].forEach(id=>$(id).addEventListener('change',refazer));
    ['manutVol','manutNacl','manutKml','manutH'].forEach(id=>$(id).addEventListener('input',mostrar));
    $('pAge')?.addEventListener('input',mostrar);
    $('manutAdicionar').addEventListener('click',adicionar);
    PacienteCalculo.ligarPeso('manutPeso');
    mostrar();
  }
  window.ManutencaoPediatrica={volumeHollidaySegar,lerPeso,possivelNeonato,calcular,personalizar,erro:()=>lerFormulario()?.r.erro||''};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
