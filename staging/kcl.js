/* Soro com KCl padronizado, no cartão Soluções.
   Padrões: Einstein, Guia de Hipopotassemia (rev. 18/07/2024): 1 a 2 ampolas até 100-500 mL de SF, 10 mEq/h. */
(function(){
  'use strict';
  const KCL={'19':{t:'KCl 19,1% — 10 mL (25,6 mEq)',nome:'KCl 19,1%',mEq:25.6},'10':{t:'KCl 10% — 10 mL (13,4 mEq)',nome:'KCl 10%',mEq:13.4}};
  // [ampolas de 19,1%, volume final, horas]; com KCl 10% dobra o número de ampolas
  const PADRAO={'periférica':[[1,500,3],[2,500,6]],central:[[1,100,3]]};
  const $=id=>document.getElementById(id);
  const n1=x=>String(Math.round(x*10)/10).replace('.',',');
  const n2=x=>String(Math.round(x*100)/100).replace('.',',');
  const numero=t=>/^\d+(?:[.,]\d+)?$/.test(String(t).trim())?Number(String(t).replace(',','.')):0;
  const amps=n=>n1(n)+(n>1?' ampolas':' ampola');

  // k: {amp,veia,modo,n,vol,h,vezes}; kg só na criança
  function calcular(k,crianca=false,kg=null){
    const a=KCL[k.amp], p=crianca?null:PADRAO[k.veia][+k.modo];
    const n=p?p[0]*(k.amp==='10'?2:1):numero(k.n), vol=p?p[1]:numero(k.vol), h=p?p[2]:numero(k.h);
    if(!n||!vol||!h)return {erro:'Informe ampolas, volume final e horas.'};
    const ml=n*10, mEq=a.mEq*n, int=parseInt(k.vezes,10);
    if(ml*2>vol)return {erro:'KCl nunca sem diluir: '+n1(ml)+' mL de KCl em '+n1(vol)+' mL está concentrado demais.'};
    if(vol>1000||h>24)return {erro:'Confira o volume final e as horas.'};
    if(int>1&&h>int)return {erro:'O tempo ('+n1(h)+'h) não cabe no intervalo '+k.vezes+'.'};
    const r={a,n,vol,h,mEq,soro:vol-ml,taxa:Math.round(vol/h*10)/10,porHora:mEq/h,porLitro:Math.round(mEq/vol*1000),porKg:crianca&&kg?mEq/h/kg:null};
    const lim=k.veia==='central'?40:10;
    if(r.porKg>0.25)r.aviso=n2(r.porKg)+' mEq/kg/h na criança: acima de 0,25 mEq/kg/h, risco de arritmia.';
    else if(r.porHora>lim)r.aviso=n1(r.porHora)+' mEq/h em veia '+k.veia+': acima de '+lim+' mEq/h, risco de arritmia.';
    return r;
  }
  const ler=()=>({amp:$('kclAmp').value,veia:$('kclVeia').value,modo:$('kclModo').value,n:$('kclN').value,vol:$('kclVol').value,h:$('kclH').value,vezes:$('kclVezes').value});
  const conta=()=>{const c=PacienteCalculo.crianca();return calcular(ler(),c,c?ManutencaoPediatrica.lerPeso($('pPeso').value):null);};

  function solucoes(){
    const k=ler(), crianca=PacienteCalculo.crianca(), ps=crianca?[]:PADRAO[k.veia], antes=k.modo;
    $('kclModo').innerHTML=ps.map((p,i)=>'<option value="'+i+'">Padrão: '+amps(p[0]*(k.amp==='10'?2:1))+' até '+p[1]+' mL, em '+p[2]+'h</option>').join('')+'<option value="p">Personalizado</option>';
    $('kclModo').value=antes==='p'||ps[+antes]&&antes!==''?antes:ps.length?'0':'p';
    mostrar();
  }
  function mostrar(){
    const c=conta(), crianca=PacienteCalculo.crianca();
    $('kclPers').hidden=$('kclModo').value!=='p';
    $('kclMensagem').textContent='';
    $('kclResultado').innerHTML=(crianca?'As soluções padrão são de adulto. Na criança, só personalizado.<br>':'')+(c.erro?c.erro:
      '<strong>'+amps(c.n)+' ('+n1(c.mEq)+' mEq) + '+n1(c.soro)+' mL de SF 0,9%, '+n1(c.taxa)+' mL/h</strong><br>Entrando: '+n1(c.porHora)+' mEq/h'+
      (c.porKg?' ('+n2(c.porKg)+' mEq/kg/h)':crianca?' (informe o peso para ver por kg)':'')+'. Concentração: '+c.porLitro+' mEq/L.'+
      (c.aviso?'<br><b>⚠️ '+c.aviso+'</b>':''));
  }
  function adicionar(){
    const c=conta(), k=ler(); mostrar();
    if(c.erro){$('kclMensagem').textContent=c.erro;return;}
    if(c.aviso&&!confirm(c.aviso+'\n\nPrescrever mesmo assim?'))return;
    addSolution(); const s=solutions[solutions.length-1];
    s.base={name:'__custom__',dose:'',via:'EV'}; s.customName='SF 0,9%'; s.customDose=n1(c.soro)+' mL';
    s.meds.push({id:'sm'+(medSeq++),name:c.a.nome,dose:amps(c.n)+' de 10 mL ('+n1(c.mEq)+' mEq), volume final '+n1(c.vol)+' mL',dil:'',useDil:false});
    s.aprazo='__custom__'; s.aprazoTexto=k.vezes+', em '+n1(c.h)+'h ('+n1(c.taxa)+' mL/h), em veia '+k.veia;
    s.obs='Potássio: '+n1(c.porHora)+' mEq/h';
    renderSolutions(); abrir(false);
    $('kclN').dispatchEvent(new Event('change',{bubbles:true})); // salva o rascunho e refaz a prévia
    PacienteCalculo.avisar('Soro com KCl adicionado. Revise antes de imprimir.');
  }
  function abrir(sim=true){
    $('kclForm').hidden=!sim; $('kclAbrir').setAttribute('aria-expanded',sim);
    if(sim){solucoes();$('kclAmp').focus({preventScroll:true});}
  }
  // KCl escolhido na lista ou na busca: ampola abre o soro padronizado; oral já entra com intervalo
  function escolher(m){
    if(!m.kcl)return false;
    if(m.kcl==='vo'){
      const c=PacienteCalculo.crianca();
      addMed(m.name,c?'':m.dose,'VO','','8/8h','após as refeições');
      if(c)PacienteCalculo.avisar('A dose padrão é de adulto. Preencha a dose da criança.');
      return true;
    }
    abrir(); $('kclAmp').value=m.kcl; $('kclModo').value='0'; solucoes();
    $('kclForm').scrollIntoView({block:'center'});
    return true;
  }
  // KCl somado a um soro já montado: 1 ampola, correr em 3h
  function noSoro(s,m){
    if(!KCL[m.kcl])return false;
    const c=PacienteCalculo.crianca();
    s.meds.push({id:'sm'+(medSeq++),name:KCL[m.kcl].nome,dose:c?'':m.dose,dil:'',useDil:false});
    if(!c&&s.aprazo==='AGORA'){s.aprazo='__custom__';s.aprazoTexto='dose única, em 3h';}
    renderSolutions();
    PacienteCalculo.avisar(c?'Preencha a dose de KCl da criança.':'KCl incluído: 1 ampola. Confira o tempo de infusão.');
    return true;
  }
  function iniciar(){
    const alvo=$('kclForm'); if(!alvo||$('kclAmp'))return;
    const sel=(id,r,ops)=>'<div class="field"><label for="'+id+'">'+r+'</label><select id="'+id+'">'+ops+'</select></div>';
    const cx=(id,r,ex)=>'<div class="field"><label for="'+id+'">'+r+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="ex: '+ex+'"></div>';
    alvo.innerHTML='<div class="calc-grade">'+
      sel('kclAmp','Ampola da unidade',Object.entries(KCL).map(([v,a])=>'<option value="'+v+'">'+a.t+'</option>').join(''))+
      sel('kclVeia','Veia','<option>periférica</option><option>central</option>')+
      sel('kclModo','Solução (SF 0,9%)','')+
      sel('kclVezes','Repetir',['dose única','6/6h','8/8h','12/12h','1x ao dia'].map(x=>'<option>'+x+'</option>').join(''))+
      '</div><div class="calc-grade" id="kclPers" hidden>'+cx('kclN','Ampolas','1')+cx('kclVol','Volume final (mL)','250')+cx('kclH','Horas','4')+'</div>'+
      '<div id="kclResultado" class="calc-resultado" aria-live="polite"></div>'+
      '<div class="calc-cuidados">Conferir K⁺, função renal e diurese antes.</div>'+
      '<button class="btn btn-teal" type="button" id="kclAdicionar">+ Adicionar soro com KCl</button>'+
      '<div id="kclMensagem" class="card-note" role="status" aria-live="polite"></div>';
    ['kclAmp','kclVeia'].forEach(id=>$(id).addEventListener('change',solucoes));
    ['kclModo','kclVezes'].forEach(id=>$(id).addEventListener('change',mostrar));
    ['kclN','kclVol','kclH'].forEach(id=>$(id).addEventListener('input',mostrar));
    ['pAge','pPeso'].forEach(id=>$(id)?.addEventListener('input',()=>{if(!alvo.hidden)solucoes();}));
    $('kclAdicionar').addEventListener('click',adicionar);
    $('kclAbrir').addEventListener('click',()=>abrir(alvo.hidden));
  }
  window.SoroKCl={KCL,PADRAO,calcular,abrir,escolher,noSoro};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
