/* Bolus pediátrico: preparo de criança por concentração, sem depender de idade nem de peso.
   Fontes: manual da Secretaria de Saúde do DF (d25 = página do PDF da edição
   de 2025; df = página da edição de 2022, usada só no que a nova não traz) e tabela pediátrica do
   Hospital Albert Einstein (ein). Valores conferidos em 01/01/2027.
   Concentração e tempo são recomendação: o médico pode personalizar tudo. A dose é dele. */
(function(){
  'use strict';
  const LINK_DF='https://www.saude.df.gov.br/documents/37101/87400/Manual+de+Orienta%C3%A7%C3%B5es+para+o+preparo+e+administra%C3%A7%C3%A3o+de+medicamentos+injet%C3%A1veis-+pacientes+adultos+e+pedi%C3%A1tricos.pdf/a09be910-4cae-fac8-331f-a10658c53eff?t=1648646251136';
  const LINK_D25='https://www.saude.df.gov.br/documents/37101/0/Formatacao_Manual_Injetaveis_FINAL_ABRIL2025-07-05-25.pdf/cfce3f0e-a8c0-88e8-e71f-9ded9e052835?t=1746619798361';
  const LINK_EIN='https://aplicacoes.einstein.br/manualfarmaceutico/Paginas/Termos.aspx?filtro=tabelas&itemID=97';
  const SF='SF 0,9%', SG='SG 5%', AD='AD';
  /* Modo: c = concentração recomendada (0 = sem diluir; null = o médico define);
     min/max = limites de concentração; vol = volume fixo no lugar da concentração;
     amp = dilui a ampola inteira e administra a parte da dose;
     t = tempo recomendado em minutos (null = o médico define) ou texto; vmax = unidade/min;
     ref = o que as fontes dizem do tempo; nota = divergência entre as fontes. */
  const M=(n,c,t,o)=>Object.assign({n,c,t,dils:[SF,SG]},o);
  const P={
    acido:{k:'tranexamico',df:22,ein:1,m:[M('Infusão',null,20,{vol:20,max:100,vmax:100,ref:'acima de 15 min'})]},
    adenosina:{d25:30,ein:1,m:[M('0,6 mg ou mais',0,'em 1 a 2 segundos',{flush:'5 a 10 mL',de:0.6}),M('Menos de 0,6 mg',1,'em 1 a 2 segundos',{amp:1,min:0.3,max:1,flush:'5 a 10 mL',ate:0.6})]},
    adrenalina:{d25:136,ein:1,m:[M('PCR',0.1,'de uma vez (bolus) — somente PCR',{amp:1,max:0.1,dils:[AD,SF],flush:1})]},
    amiodarona:{d25:54,ein:1,m:[M('Infusão',1.5,30,{min:0.6,max:2,dils:[SG],ref:'20 a 60 min',nota:'Máximo de 2 mg/mL é para veia periférica; em veia central, até 6. Recém-nascido: 60 min.'})]},
    atropina:{d25:65,m:[M('Bolus rápido',0,'de uma vez',{ref:'menos de 1 min'})]},
    bicarbonato:{d25:77,ein:1,m:[M('PCR até 2 anos',0.5,'devagar (bolus lento) — somente PCR',{max:0.5,vmax:10,ref:'até 10 mEq/min',dils:[AD]}),M('PCR acima de 2 anos',0,'devagar (bolus lento) — somente PCR',{max:1,vmax:10,ref:'até 10 mEq/min'}),M('Infusão',0.5,120,{max:0.5,dils:[SG,SF],ref:'2 h, até 1 mEq/kg/h'})]},
    bromoprida:{d25:86,ein:1,m:[M('Bolus lento',1,5,{max:5,tmin:3,ref:'mais de 3 min; 5 min no preparo diluído (DF)'}),M('Infusão',1,15,{max:5,ref:'15 min'})],c:'Contraindicada antes de 1 ano.'},
    ceftriaxona:{n:'Ceftriaxona',u:'mg',ap:[{qtd:1000,ml:11,add:10,po:'AD'}],d25:96,ein:1,m:[M('Infusão',10,30,{min:10,max:40,ref:'30 min; recém-nascido, 60 min',nota:'1 g com 10 mL de água dá cerca de 11 mL.'})],c:'Não misturar com soro que tenha cálcio.'},
    cetoprofeno:{ein:1,m:[M('Infusão',1,30,{max:1,ref:'20 a 60 min'})]},
    dexametasona:{d25:119,ein:1,m:[M('Bolus até 10 mg',0,4,{ref:'1 a 4 min',ate:10.001}),M('Infusão',1,20,{min:0.1,max:1,dils:[SF],ref:'15 a 30 min'})]},
    diazepam:{nd:1,d25:122,ein:1,m:[M('Bolus lento',0,2,{vmax:2,ref:'até 1 a 2 mg/min'})],c:'Não diluir.'},
    dimenidrinato:{d25:126,ein:1,m:[M('Bolus lento',null,10,{vol:10,max:3,vmax:3,dils:[SF],ref:'1 mL/min'})],c:'Não usar antes dos 2 anos.'},
    dipirona:{d25:127,ein:1,m:[M('Bolus lento',25,5,{max:50,vmax:500,ref:'até 500 mg/min'}),M('Infusão',25,15,{max:50,vmax:500,ref:'10 a 20 min'})],c:'EV só a partir de 1 ano ou 9 kg.'},
    escopolamina:{d25:85,ein:1,m:[M('Bolus lento',1,5,{max:1,ref:'2 a 5 min',nota:'DF aceita também sem diluir.'})]},
    fenitoina:{d25:147,ein:1,m:[M('Infusão',10,20,{min:5,max:10,vmax:50,dils:[SF],ref:'1 a 3 mg/kg/min, até 50 mg/min',nota:'Abaixo de 5 mg/mL pode precipitar. Usar filtro de linha de 0,22 micra (DF).'})],c:'Diluir só em SF 0,9%.'},
    fenobarbital:{d25:149,ein:1,m:[M('Bolus lento',10,20,{max:10,vmax:30,ref:'até 1 mg/kg/min e 30 mg/min'}),M('Infusão',10,20,{max:10,vmax:30,ref:'até 1 mg/kg/min e 30 mg/min'})]},
    fentanil:{d25:150,ein:1,m:[M('Bolus lento',10,5,{amp:1,tmin:3,ref:'3 a 5 min; acima de 5 mcg/kg, 5 a 10 min'})]},
    flumazenil:{d25:156,ein:1,m:[M('Bolus',0,'em 15 a 30 segundos',{ref:'15 a 30 segundos, até 0,2 mg/min'})]},
    furosemida:{d25:161,ein:1,m:[M('Bolus lento',1,5,{max:2,vmax:4,dils:[SF],ref:'0,5 mg/kg/min, até 4 mg/min',nota:'DF aceita até 10 mg/mL (sem diluir).'})]},
    gliconato:{d25:169,m:[M('Diluído',50,10,{min:10,max:50,vmax:100,ref:'até 100 mg/min'}),M('Sem diluir',0,10,{vmax:100,ref:'até 100 mg/min (1 mL/min)'})]},
    hidralazina:{d25:180,ein:1,m:[M('Bolus lento',1,5,{amp:1,max:20,vmax:5,dils:[SF],ref:'0,2 mg/kg/min, até 5 mg/min'})],c:'Não diluir em SG 5%.'},
    hidrocortisona:{d25:181,ein:1,m:[M('Bolus lento',50,5,{max:50,ref:'3 a 5 min; 500 mg ou mais, 10 min',t2:[500,10]}),M('Infusão',1,30,{min:1,max:5,ref:'20 a 30 min'})]},
    metilprednisolona:{d25:203,ein:1,m:[M('Infusão',null,null,{ref:'15 a 30 min; dose alta (15 mg/kg ou mais), 30 a 120 min',nota:'Concentração: Einstein, até 1 mg/mL; DF, de 2,5 a 20 mg/mL.'})]},
    metoclopramida:{d25:205,ein:1,m:[M('Infusão',0.2,15,{ref:'15 a 30 min'}),M('Bolus lento',0,5,{tmin:3,ate:10.001,ref:'mínimo de 3 min, até 10 mg'})]},
    midazolam:{d25:210,ein:1,m:[M('Bolus lento',1,5,{amp:1,min:0.5,max:1,tmin:2,ref:'2 a 5 min; recém-nascido, 10 min',nota:'DF aceita até 5 mg/mL.'})]},
    morfina:{d25:214,ein:1,m:[M('Bolus lento',1,5,{amp:1,min:0.5,max:5,tmin:4,ref:'4 a 5 min; recém-nascido, 5 a 15 min'}),M('Infusão',1,30,{amp:1,min:0.5,max:5,ref:'15 a 30 min'})]},
    omeprazol:{nd:1,df:182,ein:1,m:[M('Bolus lento',0,5,{tmin:2.5,ref:'2,5 a 5 min'})],c:'Usar só o diluente próprio.'},
    ondansetrona:{d25:227,ein:1,m:[M('Bolus lento',1,5,{max:1,ref:'2 a 5 min (DF)',nota:'DF aceita também sem diluir; até 10 kg, diluir em 10 a 50 mL.'}),M('Infusão',1,15,{max:1,ref:'15 min'})]},
    petidina:{d25:236,m:[M('Bolus lento',10,5,{amp:1,max:10,tmin:4,ref:'4 a 5 min'})]},
    ranitidina:{df:207,m:[M('Bolus lento',2.5,5,{max:2.5,tmin:5,vmax:10,ref:'no mínimo 5 min, até 10 mg/min'})]},
    salbutamol:{d25:249,m:[M('Bolus lento',null,null,{dils:[AD,SF,SG],ref:'lento',nota:'DF usa 0,05 mg/mL (1 mL + 9 mL de AD).'})]},
    magnesio:{n:'Sulfato de magnésio',u:'mg',ap:[{qtd:1000,ml:10},{qtd:5000,ml:10}],d25:254,ein:1,m:[M('Infusão',null,null,{max:200,ref:'20 a 60 min na asma (DF)'})]},
    tramadol:{d25:263,ein:1,m:[M('Infusão',1,30,{max:1,ref:'15 a 60 min',nota:'DF aceita até 5 mg/mL.'})]}
  };
  const B=window.BolusDiluicao,{num,converter,equivale,util:{fmt,fml,rotulo,forma,plural,agua,naFolha,naTela,doPo,origem,nomeFolha,EDITADO,medidor,doseFolha}}=B, medir=medidor();
  Object.entries(P).forEach(([id,p])=>{p.k=p.k||id;const d=B.D[p.k];if(d){p.n=d.n.replace(' — PCR','');p.u=d.u;p.ap=d.ap;}});
  const FLUSH=v=>'logo depois, injetar '+(typeof v==='string'?v+' de ':'')+'SF 0,9% para lavar a veia', perto=(a,b)=>Math.abs(a-b)<=b*0.002;

  /* e: {p, modo, amp, dose, conc | vol (personalizado), dil, tempo (min), tempoTexto} */
  function calcular(e){
    const {p,modo,amp,dose}=e,u=p.u,pura=amp.qtd/amp.ml,r={avisos:[]};
    r.aspirar=dose/pura; r.unidades=Math.ceil(dose/amp.qtd-1e-9);
    const passos=doPo(amp,r.unidades), de=origem(amp,r.unidades), inf=/^Infusão/.test(modo.n); let fim;
    let alvo=e.conc||(e.vol?dose/e.vol:0);
    if(!alvo){
      if(modo.c===0)alvo=pura;
      else if(modo.vol)alvo=Math.min(pura,dose/modo.vol);
      else if(modo.c)alvo=Math.min(pura,modo.c);
      else{r.erro='Informe a concentração ou o volume final.';return r;}
    }
    if(alvo>pura*1.0001){r.erro=e.vol?'A medicação ('+fml(r.aspirar)+' mL) não cabe em '+fmt(e.vol)+' mL. Escolha um volume maior.':'A ampola tem '+fmt(pura)+' '+u+'/mL. Não dá para chegar a '+fmt(alvo)+' só diluindo.';return r;}
    r.semDiluir=alvo>pura*0.9999;
    r.volume=dose/alvo; r.conc=alvo;
    if(fml(r.aspirar)==='0'||fml(r.volume)==='0'){r.erro='Dose pequena demais para medir neste preparo. Confira a dose ou dilua mais.';return r;}
    if(!modo.amp&&!r.semDiluir&&fml(r.aspirar)===fml(r.volume))r.semDiluir=true;
    const cc=(alvo<0.1?String(Number(alvo.toPrecision(2))).replace('.',','):fmt(Number(alvo.toPrecision(3))))+' '+u+'/mL';
    if(r.semDiluir)fim=(inf?'correr ':'aplicar ')+fml(r.volume)+' mL'+de+', sem diluir'+(amp.po?' mais':'')+' ('+cc+'),';
    else if(modo.amp&&!e.vol){
      const frasco=r.unidades*amp.ml,total=r.unidades*amp.qtd/alvo;
      passos.push('misturar '+plural(r.unidades,amp)+' ('+fmt(frasco)+' mL) com '+fml(total-frasco)+' mL de '+agua(e.dil)+' (fica '+cc+')');
      fim=(inf?'correr':'aplicar')+' só '+fml(r.volume)+' mL dessa mistura';
    }else{passos.push('aspirar '+fml(r.aspirar)+' mL'+de,'completar com '+agua(e.dil)+' até dar '+fml(r.volume)+' mL no total (fica '+cc+')');fim=inf?'correr tudo':'aplicar tudo';}
    // tempo
    if(typeof modo.t==='string')r.padrao=modo.t;
    else if(modo.t){r.sugerido=Math.ceil(Math.max(modo.t2&&dose>=modo.t2[0]?modo.t2[1]:modo.t,modo.vmax?dose/modo.vmax:0)-1e-6);r.padrao='em '+fmt(r.sugerido)+' min';}
    if(!e.tempo&&!r.padrao){r.erro='Informe o tempo.';return r;}
    r.tempo=e.tempo||r.sugerido;
    fim+=' '+(e.tempo?'em '+(e.tempoTexto||fmt(e.tempo)+' min'):r.padrao);
    if(inf){r.taxa=r.volume/r.tempo*60;r.taxa=r.taxa<1?r.taxa:Math.round(r.taxa*10)/10;fim+=' ('+(r.taxa<1?fml(r.taxa):fmt(r.taxa))+' mL/h)';}
    passos.push(fim); if(modo.flush)passos.push(FLUSH(modo.flush));
    r.passos=passos; r.texto=naFolha(passos,p.k);
    // fora da recomendação: só orienta, não impede
    const um=x=>fmt(x)+' '+u+'/mL';
    if(modo.max&&alvo>modo.max&&!perto(alvo,modo.max))r.avisos.push('Acima da concentração máxima recomendada ('+um(modo.max)+').');
    if(modo.min&&alvo<modo.min&&!perto(alvo,modo.min))r.avisos.push('Abaixo da concentração mínima recomendada ('+um(modo.min)+').');
    if(modo.vmax&&r.tempo&&dose/r.tempo>modo.vmax*1.011)r.avisos.push('Mais rápido que o recomendado ('+fmt(modo.vmax)+' '+u+'/min).');
    const puxar=modo.amp&&!r.semDiluir&&!e.vol?r.volume:r.aspirar;
    if(puxar<0.0995)r.avisos.push('Volume muito pequeno para medir na seringa ('+fml(puxar)+' mL). Dilua antes ou use ampola menos concentrada.');
    if(modo.tmin&&r.tempo&&r.tempo<modo.tmin-1e-9)r.avisos.push('Mais rápido que o recomendado (mínimo de '+fmt(modo.tmin)+' min).');
    if(p.nd&&!r.semDiluir)r.avisos.push('A fonte recomenda não diluir esta medicação.');
    if(modo.de&&dose<modo.de)r.avisos.push('Dose abaixo de '+fmt(modo.de)+' '+u+': usar a opção diluída.');
    if(modo.ate&&dose>=modo.ate)r.avisos.push('Dose acima da indicada para esta opção. Use a outra.');
    return r;
  }
  function faixa(p,modo){
    const u=' '+p.u+'/mL',c=[];
    if(modo.c===0)c.push('sem diluir'); else if(modo.vol)c.push(fmt(modo.vol)+' mL no total'); else if(modo.c)c.push(fmt(modo.c)+u);
    if(modo.min&&modo.min!==modo.c)c.push('mínima '+fmt(modo.min)+u);
    if(modo.max&&(modo.max!==modo.c||modo.min))c.push('máxima '+fmt(modo.max)+u); else if(modo.max)c[0]+=' (máxima)';
    return [c.length?'Concentração: '+c.join(', ')+'.':'',modo.ref?'Tempo: '+modo.ref+'.':'',modo.nota||'',p.c||''].filter(Boolean).join(' ');
  }

  const $=id=>document.getElementById(id);
  const UN={min:['min',1],h:['h',60],s:['segundos',1/60]};
  const CAMPOS=['bpdMed','bpdAmp','bpdOutraQtd','bpdOutraMl','bpdModo','bpdDose','bpdDoseUn','bpdConcModo','bpdConc','bpdDil','bpdTempoModo','bpdTempo','bpdTempoUn'];
  let alvoId=null;
  function ler(){
    const p=P[$('bpdMed').value]; if(!p)return null;
    const modo=p.m[Number($('bpdModo').value)||0],s=$('bpdAmp').value; let amp=null;
    if(s==='outra'){const q=num($('bpdOutraQtd').value),ml=num($('bpdOutraMl').value);if(q&&ml)amp={qtd:q,ml};}
    else if(s!=='')amp=p.ap[Number(s)];
    const cm=$('bpdConcModo').value,cv=num($('bpdConc').value),manual=$('bpdTempoModo').value==='manual',tv=manual?num($('bpdTempo').value):null,un=UN[$('bpdTempoUn').value];
    return {p,modo,amp,dose:medir($('bpdDose'),$('bpdDoseUn'),p,amp),cm,cv,conc:cm==='conc'?cv:null,vol:cm==='vol'?cv:null,manual,
      dil:$('bpdDil').value,tempo:tv?tv*un[1]:null,tempoTexto:tv?fmt(tv)+' '+(tv===1&&un[0]==='segundos'?'segundo':un[0]):''};
  }
  const ver=(id,sim)=>{$(id).closest('.field').style.display=sim?'':'none';};
  function mostrar(){
    const e=ler(); $('bpdMsg').textContent=''; $('bpdCorpo').hidden=!e; if(!e)return {};
    const {p,modo}=e;
    $('bpdModos').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.i===$('bpdModo').value)));
    $('bpdOutra').style.display=$('bpdAmp').value==='outra'?'':'none';
    ver('bpdConc',e.cm!=='padrao'); $('bpdConc').closest('.field').querySelector('label').textContent=e.cm==='vol'?'Volume final (mL)':'Concentração ('+p.u+'/mL)';
    ver('bpdDil',!(modo.c===0&&e.cm==='padrao')); ver('bpdTempo',e.manual); ver('bpdTempoUn',e.manual);
    $('bpdDoseUn').querySelector('[value=amp]').textContent=(e.amp?forma(e.amp):'ampola')+'(s)';
    $('bpdRef').textContent='Recomendado — '+faixa(p,modo);
    $('bpdFontes').innerHTML='Fontes: '+[p.d25?'<a href="'+LINK_D25+'#page='+p.d25+'" target="_blank" rel="noopener noreferrer">Secretaria de Saúde do DF 2025, p. '+(p.d25-1)+'</a>':p.df?'<a href="'+LINK_DF+'#page='+p.df+'" target="_blank" rel="noopener noreferrer">Secretaria de Saúde do DF 2022, p. '+p.df+'</a>':'',p.ein?'<a href="'+LINK_EIN+'" target="_blank" rel="noopener noreferrer">Einstein</a>':''].filter(Boolean).join(' · ');
    let r=null,t='';
    if(!e.amp)t='Escolha a ampola que existe na sua unidade.';
    else if(!e.dose)t='Digite a dose para calcular o preparo.';
    else if(e.cm!=='padrao'&&!e.cv)t='Informe '+(e.cm==='vol'?'o volume final.':'a concentração.');
    else if(e.manual&&!e.tempo)t='Informe o tempo.';
    else{
      r=calcular(e);
      t=r.erro?'⛔ '+r.erro:['Dose: '+equivale(p,e.amp,e.dose)+'.',naTela(r.passos)].concat(r.avisos.map(a=>'⚠ '+a)).join('\n');
    }
    $('bpdResultado').textContent=t;
    return {e,r,t};
  }
  const ops=l=>l.map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('');
  function trocarModo(){
    const {p,modo}=ler(),livre=modo.c===null&&!modo.vol;
    $('bpdConcModo').innerHTML=ops((livre?[]:[['padrao','Recomendada']]).concat([['conc','Outra, em '+p.u+'/mL'],['vol','Volume final']]));
    $('bpdTempoModo').innerHTML=ops((modo.t===null?[]:[['padrao','Recomendado']]).concat([['manual','Personalizado']]));
    $('bpdDil').innerHTML=modo.dils.map(x=>'<option>'+x+'</option>').join('');
    $('bpdConc').value='';$('bpdTempo').value='';$('bpdTempoUn').value='min'; mostrar();
  }
  function trocarMed(){
    const p=P[$('bpdMed').value]; if(!p){mostrar();return;}
    $('bpdAmp').innerHTML=(p.ap.length>1?'<option value="">Selecione a ampola…</option>':'')+p.ap.map((x,i)=>'<option value="'+i+'">'+rotulo(p,x)+'</option>').join('')+'<option value="outra">Outra apresentação (digitar)</option>';
    $('bpdOutraQtd').value='';$('bpdOutraMl').value='';$('bpdOutraQtd').placeholder='Total em '+p.u;
    $('bpdDose').value='';$('bpdDoseUn').innerHTML=ops([['u',p.u],['mL','mL'],['amp','ampola(s)']]);
    $('bpdModo').innerHTML=p.m.map((m,i)=>'<option value="'+i+'">'+m.n+'</option>').join('');
    $('bpdModos').innerHTML=p.m.map((m,i)=>'<button type="button" data-i="'+i+'">'+m.n+'</button>').join('');
    trocarModo();
  }
  function limpar(){alvoId=null;$('bpdMed').value='';$('bpdAdicionar').textContent='Adicionar à prescrição';$('bpdCancelar').hidden=true;mostrar();}
  function adicionar(){
    const {e,r,t}=mostrar(),msg=$('bpdMsg');
    if(!r){msg.textContent=t;return;} if(r.erro){msg.textContent=r.erro;return;}
    const {p,modo,amp}=e,prep={bolMed:p.k,ped:{}}; CAMPOS.forEach(id=>prep.ped[id]=$(id).value);
    const dados={name:nomeFolha(p,amp),via:'EV',useDil:true,prep,
      dose:doseFolha(p,amp,e.dose,r.texto),
      dil:modo.n.replace(/^(0,6|Menos|Diluído|Sem diluir|Bolus até).*/,'Bolus')+': '+r.texto};
    prep.dil=dados.dil;
    let m=alvoId&&meds.find(x=>x.id===alvoId);
    // trocou a droga na edição: é outro item, não herda horário nem observação da anterior
    const outra=m&&m.prep&&m.prep.bolMed!==p.k?m:null; if(outra)m=null;
    if(m){Object.assign(m,dados);delete m.dq;delete m.padrao;delete m.dilVia;delete m.calc;renderMeds();}
    else{const n=meds.length;addMed(dados.name,dados.dose,'EV',dados.dil,'AGORA','');if(meds.length===n)return;Object.assign(meds[meds.length-1],dados);if(outra){meds[meds.length-1].ord=outra.ord;meds.splice(meds.indexOf(outra),1);}renderMeds();}
    limpar(); PacienteCalculo.avisar(p.n+' incluída em Medicações. Revise o aprazamento.');
  }
  function abrirCartao(){
    const c=$('pedCard'); if(c.classList.contains('collapsed'))c.querySelector('.section-toggle').click();
    c.scrollIntoView({behavior:'smooth',block:'start'});
  }
  // k: droga (chave do preparo comum) para já vir escolhida
  function abrir(k){
    limpar(); const id=Object.keys(P).find(x=>P[x].k===k);
    if(id){$('bpdMed').value=id;trocarMed();} abrirCartao(); $('bpdMed').focus({preventScroll:true});
  }
  function editar(id){
    const m=meds.find(x=>x.id===id),s=m&&m.prep&&m.prep.ped; if(!s||!P[s.bpdMed])return;
    $('bpdMed').value=s.bpdMed;trocarMed();$('bpdModo').value=s.bpdModo;trocarModo();
    CAMPOS.slice(1).forEach(c=>{if(s[c]!==undefined)$(c).value=s[c];});
    alvoId=id;$('bpdAdicionar').textContent='Salvar alteração';$('bpdCancelar').hidden=false; mostrar();
    if(m.prep.dil!==undefined&&m.dil!==m.prep.dil)$('bpdMsg').textContent=EDITADO;
    abrirCartao();
  }
  function iniciar(){
    const alvo=$('pedForm'); if(!alvo||$('bpdMed'))return;
    const inp=(id,r,ph)=>'<div class="field"><label for="'+id+'">'+r+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="'+(ph||'')+'"></div>';
    const sel=(id,r,o)=>'<div class="field"><label for="'+id+'">'+r+'</label><select id="'+id+'">'+(o||'')+'</select></div>';
    const lista=Object.entries(P).sort((a,b)=>a[1].n.localeCompare(b[1].n,'pt-BR'));
    alvo.innerHTML=sel('bpdMed','Medicação','<option value="">Selecione…</option>'+ops(lista.map(([id,p])=>[id,p.n])))+
      '<div id="bpdCorpo" hidden><select id="bpdModo" hidden></select><div id="bpdModos" class="med-grupos" role="group" aria-label="Como administrar"></div>'+
      '<div class="calc-grade">'+sel('bpdAmp','Ampola da unidade')+inp('bpdDose','Dose')+sel('bpdDoseUn','Dose em (mg, mL…)')+'</div>'+
      '<div id="bpdOutra"><div class="calc-grade">'+inp('bpdOutraQtd','Quantidade na ampola')+inp('bpdOutraMl','Volume da ampola (mL)','Ex: 2')+'</div></div>'+
      '<div class="calc-grade">'+sel('bpdConcModo','Concentração')+inp('bpdConc','Concentração')+sel('bpdDil','Diluente')+sel('bpdTempoModo','Tempo')+inp('bpdTempo','Tempo personalizado','Ex: 10')+sel('bpdTempoUn','Medida do tempo',ops([['min','minutos'],['h','horas'],['s','segundos']]))+'</div>'+
      '<div id="bpdResultado" class="calc-resultado" aria-live="polite"></div><div id="bpdRef" class="calc-cuidados"></div><div id="bpdFontes" class="calc-cuidados"></div>'+
      '<div id="bpdMsg" class="form-msg error" role="status" aria-live="polite"></div>'+
      '<div class="calc-botoes"><button class="btn btn-teal" type="button" id="bpdAdicionar">Adicionar à prescrição</button><button class="btn btn-ghost" type="button" id="bpdCancelar" hidden>Cancelar</button></div></div>';
    $('bpdMed').addEventListener('change',()=>{trocarMed();});
    $('bpdModos').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b){$('bpdModo').value=b.dataset.i;trocarModo();}});
    $('bpdModo').addEventListener('change',trocarModo);
    ['bpdAmp','bpdDil','bpdTempoUn'].forEach(i=>$(i).addEventListener('change',mostrar));
    ['bpdDose','bpdOutraQtd','bpdOutraMl','bpdConc','bpdTempo'].forEach(i=>$(i).addEventListener('input',mostrar));
    $('bpdDoseUn').addEventListener('change',()=>{mostrar();$('bpdDose').focus();});
    $('bpdConcModo').addEventListener('change',()=>{$('bpdConc').value='';mostrar();if($('bpdConcModo').value!=='padrao')$('bpdConc').focus();});
    $('bpdTempoModo').addEventListener('change',()=>{mostrar();if($('bpdTempoModo').value==='manual')$('bpdTempo').focus();});
    $('bpdAdicionar').addEventListener('click',adicionar); $('bpdCancelar').addEventListener('click',limpar);
    mostrar(); renderMeds();
  }
  window.BolusPediatrico={P,calcular,abrir,editar,tem:k=>Object.values(P).some(p=>p.k===k)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar); else iniciar();
})();
