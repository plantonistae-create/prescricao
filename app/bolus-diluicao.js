/* Bolus, infusão curta e diluição das medicações isoladas.
   Dados: Guia completo de medicamentos 3.0 (base), bulas e manuais de diluição de
   Joinville/UPA (2018), HU-UNIVASF/EBSERH (2018) e SMS São Paulo/CATS (2021).
   Onde divergem, o tempo sugerido é o mais lento. A dose é decisão do médico: a tela não mostra
   dose sugerida, dose máxima nem fonte, só a conta do que foi digitado. */
(function(){
  'use strict';
  const a=(qtd,ml,extra)=>Object.assign({qtd,ml},extra);
  const po=(qtd,ml,com)=>a(qtd,ml,{po:com||'AD'}); // pó: volume após reconstituir
  const SF='SF 0,9%', SG='SG 5%', AD='AD', RL='RL';
  /* Modos: vols = volumes finais (0 = sem diluir); concs = dilui a ampola inteira até a
     concentração e administra só a parte da dose; max = unidade/min; tmin = minutos;
     tempo = texto fixo (injeção rápida). */
  const bolus=(vols,o)=>Object.assign({t:'Bolus lento',via:'EV',vols,dils:[SF,SG]},o);
  const titulado=(concs,o)=>Object.assign({t:'Bolus lento',via:'EV',concs,dils:[SF]},o);
  const infusao=(vols,tmin,o)=>Object.assign({t:'Infusão',via:'EV',vols,tmin,dils:[SF,SG]},o);
  const rapido=(tempo,o)=>Object.assign({t:'Bolus rápido',via:'EV',vols:[0],dils:[SF],tempo},o);
  const IM={t:'IM',via:'IM'}, SC={t:'SC',via:'SC'};
  const FLUSH='logo depois, injetar 20 mL de SF 0,9% para lavar a veia';
  const D={
    dipirona:{n:'Dipirona',re:/^dipirona/i,u:'mg',ap:[a(1000,2),a(2500,5)],
      m:[bolus([20,10],{max:500,tmin:2,sug:5,dils:[SF,SG,AD]}),infusao([100,50],15,{max:500}),IM],c:'',f:'Guia p. 137–141; bula Novalgina; Joinville; HU-UNIVASF'},
    escopolamina:{n:'Escopolamina',re:/^escopolamina(?!.*dipirona)/i,u:'mg',ap:[a(20,1)],
      m:[bolus([20],{tmin:2,sug:3,dils:[SF,SG,AD]}),infusao([100],30),IM,SC],c:'',f:'Guia p. 160–164; Joinville'},
    composto:{n:'Escopolamina + dipirona (20 mg + 2.500 mg)',re:/buscopan composto|escopolamina.*dipirona/i,u:'mL',ap:[a(5,5)],
      m:[bolus([20,10,0],{max:1,tmin:5,dils:[SF,SG,RL]}),infusao([100,50,200],15,{dils:[SF,SG,RL]}),IM],c:'Já contém dipirona.',f:'Guia p. 167–172; bula Buscopan Composto'},
    tramadol:{n:'Tramadol',re:/^tramadol.*(mL|inj)/i,u:'mg',ap:[a(50,1),a(100,2)],
      m:[infusao([100,50],20,{sug:30}),bolus([20,0],{max:50,tmin:2,sug:3}),IM],c:'',f:'Guia p. 329–335; SMS-SP; HU-UNIVASF'},
    morfina:{n:'Morfina',re:/^morfina.*(mL|inj)/i,u:'mg',ap:[a(10,1),a(2,2)],
      m:[titulado([1],{max:5,tmin:3,sug:5,dils:[AD,SF,SG]}),IM,SC],c:'',f:'Guia p. 277–282; Joinville; SMS-SP'},
    petidina:{n:'Petidina',re:/^petidina/i,u:'mg',ap:[a(100,2)],
      m:[titulado([10],{tmin:3,sug:5,dils:[SF,SG]}),IM],c:'Para EV, diluir.',f:'HUPE 2025; Guia p. 143–152; SMS-SP'},
    cetoprofeno:{n:'Cetoprofeno EV',re:/^cetoprofeno.*100/i,u:'mg',ap:[po(100,5,'AD ou SF 0,9%')],
      m:[infusao([100,150],20,{sug:30})],c:'A ampola de 100 mg/2 mL é só IM.',f:'Guia p. 83–90; Joinville; SMS-SP'},
    paracetamol:{n:'Paracetamol EV',re:/^paracetamol.*frasco/i,u:'mg',ap:[a(1000,100,{fr:1}),a(500,50,{fr:1})],
      m:[infusao([0],15)],c:'Pronto para uso.',f:'Guia p. 304–306'},
    ondansetrona:{n:'Ondansetrona',re:/^ondansetrona.*mL/i,u:'mg',ap:[a(4,2),a(8,4)],
      m:[bolus([0],{tmin:2,sug:3}),infusao([50,100],15),IM],c:'',f:'Guia p. 299–303; SMS-SP; HU-UNIVASF'},
    metoclopramida:{n:'Metoclopramida',re:/^metoclopramida.*mL/i,u:'mg',ap:[a(10,2)],
      m:[bolus([20,50],{tmin:3,sug:5}),infusao([50],15),IM],c:'',f:'Guia p. 263–268; Joinville; SMS-SP'},
    bromoprida:{n:'Bromoprida',re:/^bromoprida.*mL/i,u:'mg',ap:[a(10,2)],
      m:[bolus([20],{tmin:3,sug:5}),infusao([100,50],15,{sug:30}),IM],c:'Para EV, diluir.',f:'HUPE 2025; Guia p. 71–75; HU-UNIVASF'},
    dimenidrinato:{n:'Dimenidrinato EV (B6 DL)',re:/^(dimenidrinato|dramin).*(DL|EV)/i,u:'mg',ap:[a(30,10)],
      m:[bolus([20],{tmin:2,sug:5,dils:[SF]}),infusao([100],30,{dils:[SF]})],c:'Só a ampola DL é EV; a B6 comum é só IM.',f:'Guia p. 154–159; Joinville'},
    omeprazol:{n:'Omeprazol',re:/^omeprazol 40mg$/i,u:'mg',ap:[po(40,10,'diluente próprio')],
      m:[bolus([0],{max:16,tmin:2.5,sug:4}),infusao([100],20,{sug:30})],c:'Reconstituir só com o diluente do frasco. Usar em até 4h.',f:'Guia p. 293–296; HU-UNIVASF; SMS-SP'},
    ranitidina:{n:'Ranitidina',re:/^ranitidina.*mL/i,u:'mg',ap:[a(50,2)],
      m:[bolus([20],{tmin:5}),infusao([100],15,{sug:20})],f:'Joinville; SMS-SP (não consta no guia)'},
    hidrocortisona:{n:'Hidrocortisona',re:/^hidrocortisona/i,u:'mg',ap:[po(100,2,'diluente próprio ou AD'),po(500,4,'diluente próprio ou AD')],
      m:[bolus([20],{max:50,tmin:2,dils:[SF]}),infusao([100,50],15,{sug:30}),IM],f:'Bulas; HUPE 2025; Guia p. 241–249'},
    dexametasona:{n:'Dexametasona',re:/^dexametasona.*mL/i,u:'mg',ap:[a(10,2.5),a(2,1)],
      m:[bolus([10,0],{tmin:1,sug:5}),infusao([100,50],15,{sug:30}),IM],c:'',f:'Guia p. 108–115; Joinville'},
    metilprednisolona:{n:'Metilprednisolona',re:/^metilprednisolona/i,u:'mg',ap:[po(500,8,'diluente próprio'),po(125,2,'diluente próprio')],
      m:[infusao([250,100],30,{sug:120})],f:'SMS-SP; HU-UNIVASF (não consta no guia)'},
    salbutamol:{n:'Salbutamol EV',re:/^salbutamol 0,5mg\/mL/i,u:'mg',ap:[a(0.5,1)],
      m:[bolus([5.5],{tmin:1,sug:3,dils:[AD,SF,SG]})],c:'Para EV, diluir.',f:'Guia p. 316–322; bula Aerolin'},
    terbutalina:{n:'Terbutalina',re:/^terbutalina/i,u:'mg',ap:[a(0.5,1)],
      m:[SC],c:'',f:'Guia p. 323–326'},
    adrenalina:{n:'Adrenalina',re:/^(adrenalina|epinefrina)/i,u:'mg',ap:[a(1,1)],
      m:[IM,rapido('de uma vez (bolus) — somente PCR',{t:'PCR adulto (pura)',flush:1})],
      c:'Fora da PCR, diluir para EV.',f:'Guia p. 21–31'},
    amiodarona:{n:'Amiodarona',re:/^amiodarona.*mL/i,u:'mg',ap:[a(150,3)],
      m:[infusao([100,250],10,{sug:20,dils:[SG]}),rapido('de uma vez (bolus) — somente PCR',{t:'PCR',flush:1,vols:[0,20],dils:[SG]})],c:'Diluir só em SG 5%. Manutenção: usar o cartão da bomba.',f:'Guia p. 33–39; HU-UNIVASF'},
    adenosina:{n:'Adenosina',re:/^adenosina/i,u:'mg',ap:[a(6,2)],
      m:[rapido('em 1 a 2 segundos, veia calibrosa',{flush:1,fixo:1})],c:'',f:'Guia p. 10–17; Joinville'},
    atropina:{n:'Atropina',re:/^atropina.*mL/i,u:'mg',ap:[a(0.25,1),a(0.5,1),a(1,1)],
      m:[rapido('de uma vez')],c:'',f:'Guia p. 47–54'},
    lidocaina:{n:'Lidocaína 2% sem vasoconstritor',re:/^lidoca[ií]na.*sem vaso/i,u:'mg',ap:[a(100,5),a(400,20,{fr:1})],
      m:[bolus([0],{max:50,tmin:1,sug:3})],c:'Usar a SEM vasoconstritor.',f:'Guia p. 256–260'},
    bicarbonato:{n:'Bicarbonato de sódio 8,4% — PCR',re:/^bicarbonato/i,u:'mEq',ap:[a(10,10),a(250,250,{fr:1})],
      m:[rapido('de uma vez (bolus) — somente PCR',{t:'PCR'})],c:'Não misturar com cálcio nem catecolaminas.',f:'Guia p. 64–69; Joinville'},
    gliconato:{n:'Gliconato de cálcio 10%',re:/^glu?i?conato de c/i,u:'mg',ap:[a(1000,10)],
      m:[bolus([0,20],{max:200,tmin:5,sug:10}),infusao([100],10,{max:100})],c:'Só EV.',f:'Guia p. 220–226; Joinville; MSF'},
    furosemida:{n:'Furosemida',re:/^furosemida.*mL/i,u:'mg',ap:[a(20,2)],
      m:[bolus([20,0],{max:4,tmin:2,dils:[SF,RL]})],c:'Proteger da luz.',f:'Guia p. 213–218; HU-UNIVASF; SMS-SP'},
    hidralazina:{n:'Hidralazina',re:/^hidralazina.*mL/i,u:'mg',ap:[a(20,1)],
      m:[titulado([1,2],{tmin:3,sug:5,dils:[SF,AD]}),IM],c:'Não diluir em SG 5%.',f:'Guia p. 233–240; SMS-SP; HU-UNIVASF'},
    enoxaparina:{n:'Enoxaparina',re:/^enoxaparina/i,u:'mg',ap:[20,40,60,80,100].map(x=>a(x,x/100,{sr:1})),
      m:[SC],f:'Guia p. 174–180'},
    midazolam:{n:'Midazolam',re:/^midazolam.*mL/i,u:'mg',ap:[a(15,3),a(50,10),a(5,5)],
      m:[titulado([1],{tmin:2,sug:3,dils:[SF,SG]}),IM],c:'',f:'Guia p. 270–276'},
    fentanil:{n:'Fentanil',re:/^fentanil/i,u:'mcg',ap:[a(100,2),a(250,5),a(500,10)],
      m:[titulado([10],{tmin:1,sug:2,dils:[SF,SG]})],c:'',f:'Guia p. 198–204; Joinville'},
    diazepam:{n:'Diazepam',re:/^diazepam.*mL/i,u:'mg',ap:[a(10,2)],
      m:[bolus([0],{max:5,tmin:1})],c:'Não diluir.',f:'Guia p. 117–125; Joinville'},
    fenitoina:{n:'Fenitoína',re:/^fenito[ií]na.*mL/i,u:'mg',ap:[a(250,5)],
      m:[infusao([100,50,250],5,{max:50,dils:[SF]})],c:'Diluir só em SF 0,9%.',f:'Guia p. 189–196; SMS-SP; MSF'},
    fenobarbital:{n:'Fenobarbital',re:/^fenobarbital.*mL/i,u:'mg',ap:[a(200,2)],
      m:[bolus([10,0],{max:60,tmin:3,sug:10,dils:[SF]}),IM],c:'',f:'Guia p. 181–188; Joinville; SMS-SP'},
    flumazenil:{n:'Flumazenil',re:/^flumazenil/i,u:'mg',ap:[a(0.5,5)],
      m:[rapido('em 15 a 30 segundos',{t:'Bolus'})],c:'',f:'Guia p. 206–212; SMS-SP'},
    haloperidol:{n:'Haloperidol',re:/^haloperidol.*mL/i,u:'mg',ap:[a(5,1)],
      m:[IM],c:'',f:'Guia p. 227–231; HU-UNIVASF'},
    diclofenaco:{n:'Diclofenaco',re:/^diclofenaco.*mL/i,u:'mg',ap:[a(75,3)],
      m:[IM],c:'Só IM profundo.',f:'Guia p. 126–133'},
    prometazina:{n:'Prometazina',re:/^prometazina.*mL/i,u:'mg',ap:[a(50,2)],
      m:[IM],c:'Só IM profundo.',f:'Guia p. 310–315'},
    benzatina:{n:'Penicilina G benzatina',re:/^(benzil)?penicilina.*benzatina/i,u:'UI',ap:[po(1200000,4,'diluente próprio (AD)'),po(600000,4,'diluente próprio (AD)')].map(x=>Object.assign(x,{vf:1})),
      m:[IM],c:'Só IM.',f:'Guia p. 57–63'},
    // Bula: completar com SF 0,9% até 3-4 mL; HC-FMRP/USP usa 5 mL. 1 mL = 20 gotas = 0,25 mg.
    ipratropio:{n:'Brometo de ipratrópio 0,25 mg/mL (Atrovent)',re:/^(brometo de )?ipratr[oó]pio(?!.*(spray|jato|dose))/i,u:'gotas',ap:[a(20,1,{fr:1})],mg:0.25,
      m:[{t:'Nebulização',via:'Nebulização',neb:1,vols:[4,3],dils:[SF],tempo:'até terminar'}],c:'Se for junto com salbutamol, o volume final vale para a mistura.',f:'Bula Atrovent; HC-FMRP/USP'},
    tranexamico:{n:'Ácido tranexâmico',re:/^[áa]cido tranex.*(mL|250mg$)/i,u:'mg',ap:[a(250,5)],
      m:[infusao([100,50],30,{max:50})],c:'',f:'SMS-SP (não consta no guia)'}
  };

  const $=id=>document.getElementById(id);
  const fmt=x=>{const n=Number(Number(x).toFixed(3));return n>=10000?String(n).replace(/\B(?=(\d{3})+$)/g,'.'):String(n).replace('.',',');};
  const fml=x=>{const k=x<0.1?1000:x<20?100:10;return fmt(Math.round(x*k+1e-6)/k);};
  const num=t=>{t=String(t||'').trim();if(/^\d{1,3}(\.\d{3}){2,}$/.test(t))t=t.replace(/\./g,'');return /^(?:\d+(?:[.,]\d{1,3})?|0[.,]\d{1,6})$/.test(t)&&Number(t.replace(',','.'))>0?Number(t.replace(',','.')):null;};
  const sig=x=>x>=100?fmt(Math.round(x)):x<1e-5?'menos de 0,00001':String(Number(Number(x).toPrecision(3))).replace('.',',');
  const forma=x=>x.po?'frasco-ampola':x.fr?'frasco':x.sr?'seringa':'ampola';
  const plural=(n,x)=>n+' '+(n>1?forma(x).replace('ampola','ampolas').replace(/^frasco/,'frascos').replace('seringa','seringas'):forma(x));

  /* Preparo em passos curtos, para qualquer pessoa da equipe entender: numerados na tela,
     em frase corrida na folha. */
  const agua=x=>String(x).replace(/\bAD\b/g,'água destilada');
  const juntar=p=>{
    const l=p.filter(x=>!/^logo depois/.test(x)),fim=p.filter(x=>/^logo depois/.test(x));
    return [l.length>1?l.slice(0,-1).join(', ')+' e '+l[l.length-1]:l[0]].concat(fim).join('; ');
  };
  /* A concentração aparece só na tela. Na folha fica apenas onde a seringa sobra com droga de
     alto risco (opioide, sedativo, adrenalina). */
  const CRITICAS=['morfina','petidina','fentanil','midazolam','adrenalina'];
  // mL/h na folha só no que costuma correr em bomba; no resto basta o tempo (a tela mostra sempre)
  const EM_BOMBA=['fenitoina','amiodarona','bicarbonato','magnesio'];
  const naFolha=(p,k)=>juntar(p.map(x=>{
    if(!CRITICAS.includes(k))x=x.replace(/ \((?:fica )?[\d.,]+ [^\s()]+\/mL\)/g,'');
    return EM_BOMBA.includes(k)?x:x.replace(/ \([\d.,]+ mL\/h\)/g,'');
  }));
  const naTela=p=>p.map((x,i)=>(p.length>1?(i+1)+') ':'')+x[0].toUpperCase()+x.slice(1)+'.').join('\n');
  const doPo=(amp,n)=>amp.po?['misturar o pó de '+(n>1?'cada um dos '+n+' frascos-ampola':'1 frasco-ampola')+' com '+(amp.vf?agua(amp.po)+' até dar '+fmt(amp.ml)+' mL':fmt(amp.add||amp.ml)+' mL de '+agua(amp.po))]:[];

  // de onde sai a dose: só fala em ampolas quando precisa de mais de uma
  const origem=(amp,n)=>amp.po?(n>1?' dos frascos já misturados':' do frasco já misturado'):n>1?' (usar '+plural(n,amp)+')':'';
  // na folha, o nome leva a apresentação e a dose sai uma vez só; o resto está na tela
  const nomeFolha=(d,amp)=>d.n+' '+rotulo(d,amp).replace(/ \([^()]*\)$/,'');

  /* e: {droga, amp, modo, dose, opcao (volume final ou concentração), dil,
         tempo (minutos, só quando personalizado), tempoTexto (como o médico digitou)}
     Devolve o preparo e o tempo; erro impede prescrever. */
  function calcular(e){
    const {d,amp,modo,dose}=e, r={};
    const conc=amp.qtd/amp.ml, u=d.u;
    r.aspirar=dose/conc; r.unidades=Math.ceil(dose/amp.qtd-1e-9);
    const MINIMO='Dose pequena demais para medir neste preparo. Confira a dose ou dilua mais.';
    if(!r.erro&&fml(r.aspirar)==='0')r.erro=MINIMO;
    // preparo
    const passos=doPo(amp,r.unidades), de=origem(amp,r.unidades); let fim='aplicar';
    if(modo.neb){
      r.volume=e.opcao;
      if(r.aspirar>=e.opcao)r.erro='A medicação ('+fml(r.aspirar)+' mL) não cabe em '+fmt(e.opcao)+' mL. Escolha um volume maior.';
      r.passos=['colocar '+fmt(dose)+' gotas ('+fml(r.aspirar)+' mL) no nebulizador','completar com '+agua(e.dil)+' até dar '+fmt(e.opcao)+' mL no total','fazer a nebulização '+(e.tempo?'em '+(e.tempoTexto||fmt(e.tempo)+' min'):modo.tempo)];
      r.texto=juntar(r.passos); r.tempo=e.tempo||undefined;
      return r;
    }
    if(modo.via!=='EV'){
      r.volume=r.aspirar; passos.push('aplicar '+fml(r.aspirar)+' mL'+de+' '+(modo.via==='IM'?'no músculo (IM profundo)':'embaixo da pele (SC)')+', sem diluir');
      r.passos=passos; r.texto=juntar(passos);
      return r;
    }
    if(modo.concs){
      const alvo=e.opcao;
      if(alvo<conc*0.9999){
        const total=r.unidades*amp.qtd/alvo, frasco=r.unidades*amp.ml;
        r.volume=dose/alvo;
        passos.push('misturar '+plural(r.unidades,amp)+' ('+fmt(frasco)+' mL) com '+fmt(total-frasco)+' mL de '+agua(e.dil)+' (fica '+fmt(alvo)+' '+u+'/mL)');
        fim='aplicar só '+fml(r.volume)+' mL dessa mistura';
      }else{r.volume=r.aspirar;fim='aplicar '+fml(r.volume)+' mL, sem diluir,';}
    }else if(e.opcao===0){
      r.volume=r.aspirar; fim='aplicar '+fml(r.volume)+' mL'+de+', sem diluir'+(amp.po?' mais,':',');
    }else{
      r.volume=e.opcao;
      if(r.aspirar>=e.opcao)r.erro='O volume da medicação ('+fmt(r.aspirar)+' mL) não cabe em '+fmt(e.opcao)+' mL. Escolha um volume maior.';
      passos.push('aspirar '+fml(r.aspirar)+' mL'+de,'completar com '+agua(e.dil)+' até dar '+fmt(e.opcao)+' mL no total'); fim=modo.t==='Infusão'?'correr tudo':'aplicar tudo';
    }
    if(!r.erro&&fml(r.volume)==='0')r.erro=MINIMO;
    r.conc=dose/r.volume;
    // tempo
    const quanto=e.tempo?e.tempoTexto||fmt(e.tempo)+' min':'';
    if(modo.tempo){fim+=' '+(quanto?'em '+quanto:modo.tempo); if(quanto)r.tempo=e.tempo;}
    else{
      r.tmin=Math.ceil(Math.max(modo.tmin||0,modo.max?dose/modo.max:0)*10-1e-6)/10;
      r.sugerido=Math.max(Math.ceil(r.tmin),modo.sug||0);
      const t=e.tempo||r.sugerido; r.tempo=t;
      fim+=' em '+(quanto||fmt(t)+' min');
      if(modo.t==='Infusão'){r.taxa=Math.round(r.volume/t*600)/10; fim+=' ('+fmt(r.taxa)+' mL/h)';}
    }
    passos.push(fim); if(modo.flush)passos.push(FLUSH);
    r.passos=passos; r.texto=naFolha(passos,Object.keys(D).find(k=>D[k]===d));
    return r;
  }

  // Tempo: padrão da medicação ou personalizado pelo médico. PCR e adenosina têm tempo próprio.
  const UNIDADES={min:['min',1],h:['h',60],s:['segundos',1/60]};
  const comVolume=m=>m.via==='EV'||!!m.neb;
  const tempoLivre=m=>comVolume(m)&&!m.fixo&&!/^PCR/.test(m.t);
  /* Dose digitada em qualquer medida da droga: u (mg, UI, gotas…), mL, amp (ampolas) ou mg (só gotas).
     Devolve na unidade da droga; gotas são arredondadas para número inteiro. */
  function converter(d,amp,valor,un){
    if(!valor||un==='u')return valor;
    if(!amp)return null;
    const ml=un==='mL'?valor:un==='amp'?valor*amp.ml:valor/d.mg, dose=ml*amp.qtd/amp.ml;
    return d.mg?Math.max(1,Math.round(dose)):Number(dose.toFixed(6));
  }
  function equivale(d,amp,dose){
    const ml=dose*amp.ml/amp.qtd, n=dose/amp.qtd;
    if(d.mg)return fmt(dose)+' gotas = '+fml(ml)+' mL ('+fmt(ml*d.mg)+' mg)';
    return (d.u==='mL'?'':fmt(dose)+' '+d.u+' = ')+fml(ml)+' mL'+(amp.po?' do reconstituído':'')+' = '+sig(n)+' '+plural(n>1?2:1,amp).slice(2);
  }
  // o contrário de converter(): da unidade da droga para a medida escolhida
  function reverter(d,amp,dose,un){
    if(!dose||!amp)return null;
    const ml=dose*amp.ml/amp.qtd;
    return un==='u'?dose:un==='mL'?ml:un==='amp'?dose/amp.qtd:ml*d.mg;
  }
  /* Campo da dose: a quantidade da droga não muda quando o médico troca a medida ou a ampola;
     só o número digitado é convertido. Sem ampola escolhida, trocar a medida limpa (5 mg não vira 5 mL). */
  function medidor(){
    let st={txt:'',un:'u',k:'',dose:null};
    return (campo,sel,d,amp)=>{
      const txt=campo.value.trim(), un=sel.value, k=amp?amp.qtd+'/'+amp.ml:'';
      if(txt&&txt===st.txt&&(un!==st.un||st.dose!==null&&k&&k!==st.k)){
        if(un===st.un&&un==='u'){st.k=k;return st.dose;}
        const x=reverter(d,amp,st.dose,un);
        campo.value=x?String(Number(x<1?x.toPrecision(4):x.toFixed(3))).replace('.',','):'';
        st={txt:campo.value,un,k,dose:campo.value?st.dose:null};
        return st.dose;
      }
      if(txt&&txt===st.txt&&st.dose!==null)return amp||un==='u'?st.dose:null;
      st={txt,un,k,dose:converter(d,amp,num(txt),un)};
      return st.dose;
    };
  }
  const medir=medidor();
  /* Regra da dose na folha: mg primeiro e mL entre parênteses, digitando em mg ou em mL.
     Se a ampola é diluída e só parte é aplicada, diz "da ampola" para não confundir os volumes. */
  const doseFolha=(d,amp,dose,texto)=>fmt(dose)+' '+d.u+(d.u==='mL'?'':' ('+fml(dose*amp.ml/amp.qtd)+' mL'+(/dessa mistura/.test(texto)?' da ampola':'')+')');
  let alvoId=null, painel=null;
  const personalizado=()=>$('bolTempoModo').value==='manual';
  const tempoPadrao=()=>{$('bolTempoModo').value='padrao';$('bolTempo').value='';$('bolTempoUn').value='min';};
  function ler(){
    const d=D[$('bolMed').value], modo=d.m[Number($('bolModo').value)||0];
    let amp=null; const s=$('bolAmp').value;
    if(s==='outra'){const q=num($('bolOutraQtd').value),ml=num($('bolOutraMl').value);if(q&&ml)amp=a(q,ml);}
    else if(s!=='')amp=d.ap[Number(s)];
    const op=$('bolVolume').value, opcao=op==='outro'?num($('bolOutroVol').value):Number(op);
    const manual=tempoLivre(modo)&&personalizado(), tv=manual?num($('bolTempo').value):null, un=UNIDADES[$('bolTempoUn').value];
    return {d,modo,amp,opcao,manual,dose:medir($('bolDose'),$('bolDoseUn'),d,amp),
      dil:$('bolDiluente').value,tempo:tv?tv*un[1]:null,tempoTexto:tv?fmt(tv)+' '+(tv===1&&un[0]==='segundos'?'segundo':un[0]):''};
  }
  function mostrar(){
    const e=ler(),{d,modo}=e,al=[];
    $('bolMsg').textContent='';
    $('bolOutraBox').style.display=$('bolAmp').value==='outra'?'':'none';
    $('bolOutroVolBox').style.display=$('bolVolume').value==='outro'?'':'none';
    const ev=comVolume(modo);
    $('bolAmp').closest('div').querySelector('label').textContent=modo.neb?'Frasco':'Ampola da unidade';
    $('bolVolBox').style.display=ev?'':'none';
    $('bolDilBox').style.display=ev&&e.opcao!==0?'':'none';
    $('bolTempoModoBox').style.display=tempoLivre(modo)?'':'none';
    $('bolTempoBox').style.display=$('bolTempoUnBox').style.display=e.manual?'':'none';
    let padrao='';
    $('bolModos').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(String(i)===$('bolModo').value)));
    const nomeAmp=e.amp?forma(e.amp):'ampola', opAmp=$('bolDoseUn').querySelector('[value=amp]');
    if(opAmp)opAmp.textContent=nomeAmp+'(s)';
    let r=null, prep;
    if(e.amp&&e.dose&&(!ev||e.opcao!==null)){
      r=calcular(e);
      padrao=modo.tempo||r.sugerido&&fmt(r.sugerido)+' min';
      prep='Dose: '+equivale(d,e.amp,e.dose)+'.\n'+(r.erro?'':naTela(r.passos));
      if(r.erro)al.push('⛔ '+r.erro);
      if(!r.erro){
        if(r.tempo&&d.u!=='mL'&&!modo.neb)prep+='\nVelocidade: '+sig(e.dose/r.tempo)+' '+d.u+'/min.';
      }
    }else prep=e.amp?'Digite a dose para calcular o preparo.':'Escolha a ampola que existe na sua unidade.';
    $('bolTempoModo').options[0].textContent='Padrão'+(modo.tempo?' ('+modo.tempo+')':padrao?' ('+padrao+')':'');
    if(r&&!r.erro&&e.manual&&!e.tempo)prep='Informe o tempo personalizado.';
    $('bolResultado').textContent=[r&&r.erro?'':prep].concat(al).filter(Boolean).join('\n');
    $('bolCuidados').textContent=d.c||'';
    return {e,r};
  }
  function trocarModo(){
    tempoPadrao(); const {modo,d}=ler();
    const ops=modo.concs?modo.concs.map(c=>[c,'Até '+fmt(c)+' '+d.u+'/mL'])
      :(modo.vols||[]).map((v,i)=>[v,v?(modo.neb?fmt(v)+' mL'+(i?'':' (padrão)'):'Até '+fmt(v)+' mL'):'Sem diluir']).concat(!modo.neb&&modo.tempo||modo.vols&&modo.vols.every(v=>!v)?[]:[['outro',modo.neb?'Personalizado':'Outro volume']]);
    $('bolVolume').innerHTML=ops.map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('');
    $('bolDiluente').innerHTML=(modo.dils||[]).map(x=>'<option>'+x+'</option>').join('');
    mostrar();
  }
  function trocarMed(){
    const d=D[$('bolMed').value];
    $('bolAmp').innerHTML=(d.ap.length>1?'<option value="">Selecione a ampola…</option>':'')+d.ap.map((x,i)=>'<option value="'+i+'">'+rotulo(d,x)+'</option>').join('')+(d.mg?'':'<option value="outra">Outra apresentação (digitar)</option>');
    $('bolOutraQtd').value='';$('bolOutraMl').value='';$('bolOutraQtd').placeholder='Total em '+d.u;
    $('bolDoseUn').innerHTML=[['u',d.u]].concat(d.u==='mL'?[]:[['mL','mL']],d.mg?[['mg','mg']]:[['amp','ampola(s)']]).map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('');
    $('bolModo').innerHTML=d.m.map((m,i)=>'<option value="'+i+'">'+m.t+'</option>').join('');
    $('bolModos').innerHTML=d.m.map((m,i)=>'<button type="button" data-i="'+i+'">'+m.t+'</button>').join('');
    $('bolDose').value=''; $('bolPed').hidden=!window.BolusPediatrico?.tem($('bolMed').value); trocarModo();
  }
  const rotulo=(d,x)=>d.mg?fmt(d.mg)+' mg/mL — 20 gotas/mL (frasco)':fmt(x.qtd)+' '+d.u+(x.po?' pó ('+forma(x)+')':' / '+fmt(x.ml)+' mL ('+forma(x)+')');
  function adicionar(){
    const {e,r}=mostrar(),msg=$('bolMsg');
    if(!r){msg.textContent='Escolha a ampola e informe a dose'+(e.opcao===null?' e o volume final':'')+'.';return;}
    if(r.erro){msg.textContent=r.erro;return;}
    if(e.manual&&!e.tempo){msg.textContent='Informe o tempo personalizado ou volte para o padrão.';$('bolTempo').focus();return;}
    const nome=e.d.mg?e.d.n:nomeFolha(e.d,e.amp);
    const dose=doseFolha(e.d,e.amp,e.dose,r.texto);
    const dil=(e.modo.via==='EV'?e.modo.t+': ':'')+r.texto;
    const alvo=meds.find(m=>m.id===alvoId); if(!alvo)return;
    const prep={}; CAMPOS.forEach(id=>prep[id]=$(id).value); prep.dil=dil;
    Object.assign(alvo,{name:nome,dose,via:e.modo.via,dil,useDil:true,prep});
    delete alvo.calc; delete alvo.padrao; delete alvo.dilVia; delete alvo.dq;
    fechar(); PacienteCalculo.avisar('Preparo de '+e.d.n+' incluído. Revise o aprazamento.');
  }
  // valores guardados na medicação para reabrir o preparo como foi feito
  const CAMPOS=['bolMed','bolAmp','bolOutraQtd','bolOutraMl','bolModo','bolDose','bolDoseUn','bolVolume','bolOutroVol','bolDiluente','bolTempoModo','bolTempo','bolTempoUn'];
  function fechar(){alvoId=null; painel.remove(); renderMeds();}
  const achar=(nome,via='EV')=>D.ipratropio.re.test(String(nome||'').trim())&&/Nebuliza|Inalat/i.test(via)?'ipratropio':/ — BIC|gotas|xarope|elixir|oral|comprimido|nebuliza/i.test(nome)||!/EV|IM|SC/.test(via)?undefined:Object.keys(D).find(k=>D[k].re.test(String(nome||'').trim()));
  // Depois de preparada, a medicação guarda de qual droga veio (o nome passa a trazer a ampola).
  const chave=m=>m.prep&&D[m.prep.bolMed]&&String(m.name).startsWith(D[m.prep.bolMed].n)&&(D[m.prep.bolMed].mg?/Nebuliza|Inalat/:/EV|IM|SC/).test(m.via)?m.prep.bolMed:achar(m.name,m.via)||(D[m.droga]&&!D[m.droga].mg&&String(m.name).startsWith(D[m.droga].n)&&/EV|IM|SC/.test(m.via)?m.droga:undefined);
  // Botão mostrado em cada medicação isolada reconhecida.
  function botao(m){
    if(m.prep&&m.prep.ped)return '<button type="button" class="med-preparar" onclick="BolusPediatrico.editar(\''+m.id+'\')">Alterar preparo pediátrico</button>';
    return chave(m)?'<button type="button" class="med-preparar" aria-expanded="'+(alvoId===m.id)+'" onclick="BolusDiluicao.abrir(\''+m.id+'\')">'+(m.prep?'Alterar preparo':chave(m)==='ipratropio'?'Calcular nebulização':'Calcular preparo e diluição')+'</button>':'';
  }
  const EDITADO='O texto do preparo foi editado à mão. Salvar aqui refaz o texto.';
  function abrir(id){
    if(alvoId===id){fechar();return;}
    const m=meds.find(x=>x.id===id); if(m&&m.prep&&m.prep.ped){BolusPediatrico.editar(id);return;}
    const k=m&&chave(m); if(!k)return;
    const p=m.prep&&m.prep.bolMed===k?m.prep:null, d=D[k];
    alvoId=id; renderMeds();
    $('bolMed').value=k;
    trocarMed();
    const via=d.m.findIndex(x=>x.via===m.via); $('bolModo').value=p&&d.m[p.bolModo]?p.bolModo:String(Math.max(via,0)); trocarModo();
    if(p){
      CAMPOS.slice(1).forEach(c=>{if(c!=='bolModo')if(p[c]!==undefined)$(c).value=p[c];});
      // preparo salvo antes do tempo personalizado
      if(p.bolTempoModo===undefined)p.tempoManual?$('bolTempoModo').value='manual':tempoPadrao();
    }
    else if(m.dq?.q&&m.dq.u===d.u)$('bolDose').value=String(m.dq.q).replace('.',',');
    mostrar();
    if(p&&p.dil!==undefined&&m.dil!==p.dil)$('bolMsg').textContent=EDITADO;
    painel.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  // renderMeds() recria as linhas: o painel aberto sai antes e volta depois.
  function guardarPainel(){painel?.remove();}
  function devolverPainel(){
    if(!alvoId||!painel)return;
    const m=meds.find(x=>x.id===alvoId);
    const linha=m&&chave(m)&&document.querySelector('.med-row[data-id="'+alvoId+'"]');
    if(linha)linha.querySelector('.med-acoes').after(painel); else alvoId=null;
  }
  function iniciar(){
    if(painel)return;
    const inp=(id,r,ph)=>'<div class="field" id="'+id+'Box"><label for="'+id+'"'+'>'+r+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="'+ph+'"></div>';
    const sel=(id,r,o)=>'<div class="field"><label for="'+id+'">'+r+'</label><select id="'+id+'">'+(o||'')+'</select></div>';
    painel=document.createElement('div'); painel.id='bolPainel';
    painel.innerHTML='<div hidden><select id="bolMed">'+Object.entries(D).map(([k,d])=>'<option value="'+k+'">'+d.n+'</option>').join('')+'</select><select id="bolModo"></select></div>'+
      '<div id="bolModos" class="med-grupos" role="group" aria-label="Como administrar"></div>'+
      '<div class="calc-grade">'+sel('bolAmp','Ampola da unidade')+inp('bolDose','Dose','')+sel('bolDoseUn','Dose em (mg, mL…)')+'</div>'+
      '<div id="bolOutraBox"><div class="calc-grade">'+inp('bolOutraQtd','Quantidade na ampola','')+inp('bolOutraMl','Volume da ampola (mL)','Ex: 2')+'</div></div>'+
      '<div class="calc-grade"><div id="bolVolBox">'+sel('bolVolume','Diluição')+'</div>'+inp('bolOutroVol','Volume final (mL)','Ex: 30')+'<div id="bolDilBox">'+sel('bolDiluente','Diluente')+'</div>'+'<div id="bolTempoModoBox">'+sel('bolTempoModo','Tempo','<option value="padrao">Padrão</option><option value="manual">Personalizado</option>')+'</div>'+inp('bolTempo','Tempo personalizado','Ex: 10')+'<div id="bolTempoUnBox">'+sel('bolTempoUn','Unidade','<option value="min">minutos</option><option value="h">horas</option><option value="s">segundos</option>')+'</div></div>'+
      '<div id="bolResultado" class="calc-resultado" aria-live="polite"></div>'+
      '<div id="bolCuidados" class="calc-cuidados"></div>'+
      '<div id="bolMsg" class="form-msg error" role="status" aria-live="polite"></div>'+
      '<div class="calc-botoes"><button class="btn btn-teal" type="button" id="bolAdicionar">Usar este preparo</button><button class="btn btn-ghost" type="button" id="bolFechar">Fechar</button><button class="med-link" type="button" id="bolPed">É criança? Abrir no Preparo pediátrico</button></div>';
    // ligado ao documento só enquanto prepara os eventos
    painel.style.display='none'; document.body.appendChild(painel);
    $('bolModos').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b){$('bolModo').value=b.dataset.i;trocarModo();}});
    $('bolModo').addEventListener('change',trocarModo);
    ['bolAmp','bolVolume','bolDiluente'].forEach(i=>$(i).addEventListener('change',mostrar));
    ['bolOutraQtd','bolOutraMl','bolDose','bolOutroVol'].forEach(i=>$(i).addEventListener('input',()=>{if($('bolDose'))mostrar();}));
    $('bolDoseUn').addEventListener('change',()=>{mostrar();$('bolDose').focus();});
    $('bolTempoModo').addEventListener('change',()=>{mostrar();if(personalizado())$('bolTempo').focus();});
    $('bolTempo').addEventListener('input',mostrar);
    $('bolTempoUn').addEventListener('change',mostrar);
    $('bolAdicionar').addEventListener('click',adicionar);
    $('bolFechar').addEventListener('click',fechar);
    // leva a medicação para o Bolus pediátrico; a linha só sai se ainda não tinha preparo
    $('bolPed').addEventListener('click',()=>{const k=$('bolMed').value,m=meds.find(x=>x.id===alvoId);fechar();if(m&&!m.prep)removeMed(m.id);BolusPediatrico.abrir(k);});
    painel.remove(); painel.style.display='';
    renderMeds();
  }
  if(typeof window!=='undefined')window.BolusDiluicao={D,calcular,converter,equivale,achar,botao,abrir,num,guardarPainel,devolverPainel,util:{fmt,fml,rotulo,forma,plural,agua,naFolha,naTela,doPo,origem,nomeFolha,EDITADO,medidor,doseFolha}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
