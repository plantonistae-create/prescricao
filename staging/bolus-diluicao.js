/* Bolus, infusão curta e diluição das medicações isoladas.
   Dados: Guia completo de medicamentos 3.0 (base), bulas e manuais de diluição de
   Joinville/UPA (2018), HU-UNIVASF/EBSERH (2018) e SMS São Paulo/CATS (2021).
   Onde as fontes divergem, vale a opção mais lenta ou mais diluída. */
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
  const FLUSH='seguido de flush de 20 mL de SF 0,9%';
  const D={
    dipirona:{n:'Dipirona',re:/^dipirona/i,u:'mg',ap:[a(1000,2),a(2500,5)],
      ad:{p:1000,max:2500,txt:'1 g a cada 6–8h; máx. 4 g/dia'},
      pd:{tabela:[[9,15,100,250],[16,23,150,400],[24,30,200,500],[31,45,250,750],[46,53,400,900]],pesoMin:9,txt:'dose por faixa de peso da bula, até 4x/dia; EV só a partir de 1 ano e 9 kg'},
      m:[bolus([20,10],{max:500,tmin:2}),infusao([100,50],15,{max:500}),IM],c:'Paciente deitado: risco de hipotensão.',f:'Guia p. 137–141; bula Novalgina; Joinville; HU-UNIVASF'},
    escopolamina:{n:'Escopolamina',re:/^escopolamina(?!.*dipirona)/i,u:'mg',ap:[a(20,1)],
      ad:{p:20,max:40,txt:'20–40 mg; máx. 100 mg/dia'},pd:{teto:20,txt:'6–12 anos: 5–10 mg até 3x/dia; a partir de 12 anos: 10–20 mg'},
      m:[bolus([20],{tmin:2,sug:3}),infusao([100],30)],c:'Taquicardia se rápida.',f:'Guia p. 160–164; Joinville'},
    composto:{n:'Escopolamina + dipirona (20 mg + 2.500 mg)',re:/buscopan composto|escopolamina.*dipirona/i,u:'mL',ap:[a(5,5)],
      ad:{p:5,max:5,txt:'1 ampola a cada 6–8h. Cada ampola tem 2,5 g de dipirona: 2 ampolas já passam de 4 g/dia'},pd:{semDose:true,txt:'contraindicado < 1 ano; sem dose injetável definida no guia'},
      m:[bolus([20,10],{max:1,tmin:5}),infusao([100,50],15),IM],c:'Paciente deitado. Nunca SC. Não somar com dipirona isolada.',f:'Guia p. 167–172; bula Buscopan Composto'},
    tramadol:{n:'Tramadol',re:/^tramadol.*(mL|inj)/i,u:'mg',ap:[a(50,1),a(100,2)],
      ad:{max:100,txt:'50–100 mg; máx. 400 mg/dia'},pd:{min:1,max:2,teto:100,txt:'a partir de 1 ano; máx. 8 mg/kg/dia'},
      m:[infusao([100,50],20,{sug:30,dils:[SF]}),bolus([20,0],{max:50,tmin:2,sug:3,dils:[SF]}),IM],c:'Náusea se rápido; reduz limiar convulsivo.',f:'Guia p. 329–335; SMS-SP; HU-UNIVASF'},
    morfina:{n:'Morfina',re:/^morfina.*(mL|inj)/i,u:'mg',ap:[a(10,1),a(2,2)],
      ad:{max:10,txt:'2–3 mg a cada 4h, ou 0,05–0,1 mg/kg'},pd:{min:0.05,max:0.2,teto:10,txt:'a cada 2–4h'},
      m:[titulado([1],{max:5,tmin:3,sug:5,dils:[AD,SF]})],c:'Ter naloxona. Reduzir na insuficiência renal.',f:'Guia p. 277–282; Joinville; SMS-SP'},
    petidina:{n:'Petidina',re:/^petidina/i,u:'mg',ap:[a(100,2)],
      ad:{max:100,txt:'25–100 mg; intervalo mínimo 3–4h'},pd:{contra:true},
      m:[titulado([10],{tmin:1,sug:2,dils:[SF,SG]}),infusao([100,50],15)],c:'Nunca EV sem diluir.',f:'Guia p. 143–152; SMS-SP'},
    cetoprofeno:{n:'Cetoprofeno EV',re:/^cetoprofeno.*100/i,u:'mg',ap:[po(100,5)],
      ad:{p:100,max:100,txt:'100 mg por dose; máx. 300 mg/dia'},pd:{contra:true},
      m:[infusao([100,150],20,{sug:30})],c:'Não fazer em bolus. A ampola de 100 mg/2 mL é só IM.',f:'Guia p. 83–90; Joinville; SMS-SP'},
    paracetamol:{n:'Paracetamol EV',re:/^paracetamol.*frasco/i,u:'mg',ap:[a(1000,100,{fr:1}),a(500,50,{fr:1})],
      ad:{p:1000,max:1000,txt:'a partir de 50 kg: 1 g a cada 6h; máx. 4 g/dia'},pd:{min:15,max:15,teto:1000,pesoMin:10,txt:'10–50 kg; máx. 60 mg/kg/dia. Conferir a idade mínima do fabricante'},
      m:[infusao([0],15)],c:'Pronto para uso.',f:'Guia p. 304–306'},
    ondansetrona:{n:'Ondansetrona',re:/^ondansetrona.*mL/i,u:'mg',ap:[a(4,2),a(8,4)],
      ad:{max:16,txt:'4–8 mg por dose'},pd:{min:0.1,max:0.15,teto:8,txt:'criança: preferir infusão'},
      m:[bolus([0],{tmin:2,sug:3,dmax:8}),infusao([50,100],15)],c:'Prolonga QT.',f:'Guia p. 299–303; SMS-SP; HU-UNIVASF'},
    metoclopramida:{n:'Metoclopramida',re:/^metoclopramida.*mL/i,u:'mg',ap:[a(10,2)],
      ad:{p:10,max:10,txt:'10 mg até 3x/dia'},pd:{min:0.1,max:0.15,teto:10,txt:'a partir de 1 ano, até 3x/dia'},
      m:[bolus([20,50],{tmin:3,sug:5}),infusao([50],15)],c:'Acatisia se rápida.',f:'Guia p. 263–268; Joinville; SMS-SP'},
    bromoprida:{n:'Bromoprida',re:/^bromoprida.*mL/i,u:'mg',ap:[a(10,2)],
      ad:{p:10,max:20,txt:'10–20 mg/dia'},pd:{min:0.17,max:0.33,teto:10,txt:'a partir de 1 ano: 0,5–1 mg/kg/dia, aqui dividido em 3 doses'},
      m:[bolus([20],{tmin:3,sug:5}),infusao([100,50],15,{sug:30}),IM],c:'Não fazer EV sem diluir.',f:'Guia p. 71–75; HU-UNIVASF'},
    dimenidrinato:{n:'Dimenidrinato EV (B6 DL)',re:/^(dimenidrinato|dramin).*(DL|EV)/i,u:'mg',ap:[a(30,10)],
      ad:{p:30,max:100,txt:'30 mg a cada 4–6h'},pd:{min:1.25,max:1.25,teto:75,txt:'a partir de 2 anos, a cada 6h'},
      m:[bolus([20],{tmin:2,sug:5,dils:[SF]}),infusao([100],30,{dils:[SF]})],c:'Só a ampola DL é EV; a B6 comum é só IM.',f:'Guia p. 154–159; Joinville'},
    omeprazol:{n:'Omeprazol',re:/^omeprazol 40mg$/i,u:'mg',ap:[po(40,10,'diluente próprio')],
      ad:{p:40,max:80,txt:'40 mg/dia; hemorragia digestiva: ataque de 80 mg'},pd:{semDose:true,txt:'guia não traz dose EV'},
      m:[bolus([0],{max:16,tmin:2.5,sug:4}),infusao([100],20,{sug:30,dils:[SF]})],c:'Usar em até 4h.',f:'Guia p. 293–296; HU-UNIVASF; SMS-SP'},
    ranitidina:{n:'Ranitidina',re:/^ranitidina.*mL/i,u:'mg',ap:[a(50,2)],
      ad:{p:50,max:50,txt:'50 mg por dose'},pd:{semDose:true,txt:'fontes usadas não trazem dose'},
      m:[bolus([20],{tmin:5}),infusao([100],15,{sug:20})],f:'Joinville; SMS-SP (não consta no guia)'},
    hidrocortisona:{n:'Hidrocortisona',re:/^hidrocortisona/i,u:'mg',ap:[po(100,2),po(500,4)],
      ad:{max:500,txt:'100–500 mg; asma 100–200 mg a cada 6h; choque séptico 50 mg a cada 6h'},pd:{min:0.67,max:4,teto:500,txt:'a cada 12–24h; choque refratário 10 mg/kg'},
      m:[bolus([20],{tmin:2,sug:3,dmax:100,dils:[SF]}),infusao([100,50],15,{sug:30})],f:'Guia p. 241–249; Joinville'},
    dexametasona:{n:'Dexametasona',re:/^dexametasona.*mL/i,u:'mg',ap:[a(10,2.5),a(2,1)],
      ad:{max:20,txt:'4–20 mg; edema cerebral 10 mg'},pd:{min:0.15,max:0.6,teto:16,txt:'crupe, dose única'},
      m:[bolus([10,0],{tmin:1,sug:5}),infusao([100,50],15,{sug:30}),IM],c:'Ardor perineal se rápida.',f:'Guia p. 108–115; Joinville'},
    metilprednisolona:{n:'Metilprednisolona',re:/^metilprednisolona/i,u:'mg',ap:[po(500,8,'diluente próprio'),po(125,2,'diluente próprio')],
      ad:{txt:'conforme indicação'},pd:{semDose:true,txt:'fontes usadas não trazem dose'},
      m:[infusao([250,100],30,{sug:120})],f:'SMS-SP; HU-UNIVASF (não consta no guia)'},
    salbutamol:{n:'Salbutamol EV',re:/^salbutamol 0,5mg\/mL/i,u:'mg',ap:[a(0.5,1)],
      ad:{p:0.25,max:0.25,txt:'0,25 mg (250 mcg, 4 mcg/kg), pode repetir'},pd:{min:0.015,max:0.015,teto:0.25,txt:'15 mcg/kg em 10–15 min',tmin:10},
      m:[bolus([5.5],{tmin:1,sug:3,dils:[AD]})],c:'Nunca EV sem diluir. Monitor e potássio.',f:'Guia p. 316–322; bula Aerolin'},
    terbutalina:{n:'Terbutalina',re:/^terbutalina/i,u:'mg',ap:[a(0.5,1)],
      ad:{max:0.5,txt:'0,25–0,5 mg SC; máx. 0,5 mg em 4h'},pd:{min:0.005,max:0.01,teto:0.5},m:[SC],c:'Taquicardia.',f:'Guia p. 323–326'},
    adrenalina:{n:'Adrenalina',re:/^(adrenalina|epinefrina)/i,u:'mg',ap:[a(1,1)],
      ad:{max:1,txt:'anafilaxia 0,3–0,5 mg IM a cada 5–15 min; PCR 1 mg EV a cada 3–5 min'},pd:{min:0.01,max:0.01,teto:1,txt:'IM: teto 0,3 mg (0,5 mg no adolescente). PCR: usar 1:10.000'},
      m:[Object.assign({},IM,{dmax:0.5}),rapido('em bolus — somente PCR',{t:'PCR adulto (pura)',flush:1,so:'adulto'}),
         {t:'PCR criança (1:10.000)',via:'EV',concs:[0.1],dils:[SF],tempo:'em bolus — somente PCR',flush:1,so:'crianca'}],
      c:'Fora da PCR, a ampola pura nunca é EV.',f:'Guia p. 21–31'},
    amiodarona:{n:'Amiodarona',re:/^amiodarona.*mL/i,u:'mg',ap:[a(150,3)],
      ad:{max:300,txt:'arritmia 150 mg; PCR 300 mg, depois 150 mg'},pd:{min:5,max:5,teto:300,txt:'arritmia em 20–60 min',tmin:20},
      m:[infusao([100],10,{sug:20,dmax:150,dils:[SG]}),rapido('em bolus — somente PCR',{t:'PCR',flush:1})],c:'Diluir só em SG 5%. Manutenção: usar o cartão da bomba.',f:'Guia p. 33–39; HU-UNIVASF'},
    adenosina:{n:'Adenosina',re:/^adenosina/i,u:'mg',ap:[a(6,2)],
      ad:{p:6,max:12,txt:'6 mg; se necessário, 12 mg'},pd:{min:0.05,max:0.2,teto:12,txt:'< 1 ano 0,05–0,1 mg/kg; 1–12 anos 0,1 e depois 0,2 mg/kg'},
      m:[rapido('em 1 a 2 segundos, veia calibrosa',{flush:1})],c:'ECG contínuo.',f:'Guia p. 10–17; Joinville'},
    atropina:{n:'Atropina',re:/^atropina.*mL/i,u:'mg',ap:[a(0.25,1),a(0.5,1),a(1,1)],
      ad:{max:5,txt:'bradicardia 1 mg a cada 3–5 min (máx. 3 mg); organofosforado 1–5 mg'},pd:{min:0.02,max:0.02,piso:0.1,teto:1,txt:'mínimo 0,1 mg; máx. 0,5 mg na criança e 1 mg no adolescente'},
      m:[rapido('em bolus rápido')],c:'Lenta pode causar bradicardia paradoxal.',f:'Guia p. 47–54'},
    lidocaina:{n:'Lidocaína 2% sem vasoconstritor',re:/^lidoca[ií]na.*sem vaso/i,u:'mg',ap:[a(100,5),a(400,20,{fr:1})],
      ad:{kg:[0.5,1.5],txt:'1–1,5 mg/kg; adicional 0,5–0,75 mg/kg; máx. 3 mg/kg'},pd:{min:1,max:1},
      m:[bolus([0],{max:50,tmin:1,sug:3})],c:'ECG. Conferir que é SEM vasoconstritor.',f:'Guia p. 256–260'},
    bicarbonato:{n:'Bicarbonato de sódio 8,4% — PCR',re:/^bicarbonato/i,u:'mEq',ap:[a(10,10),a(250,250,{fr:1})],
      ad:{kg:[0.5,1],txt:'PCR: 1 mEq/kg; repetir 0,5 mEq/kg a cada 10 min'},pd:{min:0.5,max:1,txt:'PCR, lento'},
      m:[rapido('puro — somente PCR',{t:'PCR'})],c:'Não misturar com cálcio nem catecolaminas.',f:'Guia p. 64–69; Joinville'},
    gliconato:{n:'Gliconato de cálcio 10%',re:/^glu?i?conato de c/i,u:'mg',ap:[a(1000,10)],
      ad:{p:1000,max:3000,txt:'hipercalemia com ECG alterado: 1–3 g; repetir se ECG não melhorar'},pd:{semDose:true,txt:'20 mg/kg só na intoxicação por bloqueador de canal'},
      m:[bolus([0,20],{max:200,tmin:5,sug:10}),infusao([100],10,{max:100})],c:'Monitor. Cuidado com digoxina. Nunca IM/SC.',f:'Guia p. 220–226; Joinville; MSF'},
    furosemida:{n:'Furosemida',re:/^furosemida.*mL/i,u:'mg',ap:[a(20,2)],
      ad:{max:40,txt:'20–40 mg no edema agudo'},pd:{min:1,max:2,teto:40,txt:'máx. 40 mg/dia'},
      m:[bolus([20,0],{max:4,maxKg:0.5,tmin:2,dils:[SF,RL]})],c:'Ototoxicidade se rápida. Proteger da luz.',f:'Guia p. 213–218; HU-UNIVASF; SMS-SP'},
    hidralazina:{n:'Hidralazina',re:/^hidralazina.*mL/i,u:'mg',ap:[a(20,1)],
      ad:{max:10,txt:'5–10 mg a cada 20–30 min; máx. 40 mg'},pd:{semDose:true,txt:'dose não estabelecida'},
      m:[titulado([1,2],{tmin:3,sug:5})],c:'Nunca em SG 5%. PA a cada 5 min.',f:'Guia p. 233–240; SMS-SP; HU-UNIVASF'},
    enoxaparina:{n:'Enoxaparina',re:/^enoxaparina/i,u:'mg',ap:[20,40,60,80,100].map(x=>a(x,x/100,{sr:1})),
      ad:{kg:[0.25,1.5],max:150,txt:'profilaxia 20–40 mg/dia; tratamento 1 mg/kg 12/12h; ClCr < 30: 1 mg/kg/dia'},pd:{min:0.5,max:1.5,txt:'off-label'},m:[SC],f:'Guia p. 174–180'},
    midazolam:{n:'Midazolam',re:/^midazolam.*mL/i,u:'mg',ap:[a(15,3),a(50,10),a(5,5)],
      ad:{max:10,txt:'sedação 2–2,5 mg (idoso 0,5–1), incrementos de 1 mg; mal epiléptico 10 mg'},pd:{min:0.05,max:0.1,teto:10,txt:'EV; IM 0,1–0,2 mg/kg'},
      m:[titulado([1],{tmin:2,sug:3,dils:[SF,SG]}),IM],c:'Nunca rápido. Ter flumazenil.',f:'Guia p. 270–276'},
    fentanil:{n:'Fentanil',re:/^fentanil/i,u:'mcg',ap:[a(100,2),a(250,5),a(500,10)],
      ad:{max:100,txt:'25–100 mcg, repetir a cada 5 min (Joinville)'},pd:{min:1,max:3,teto:100,txt:'guia só traz 2–3 mcg/kg, na indução anestésica'},
      m:[titulado([10],{tmin:1,sug:2,dils:[SF,SG]})],c:'Rigidez torácica se rápido. Ter naloxona.',f:'Guia p. 198–204; Joinville'},
    diazepam:{n:'Diazepam',re:/^diazepam.*mL/i,u:'mg',ap:[a(10,2)],
      ad:{p:10,max:20,txt:'10–20 mg na convulsão'},pd:{min:0.1,max:0.3,teto:10,vmax:2},
      m:[bolus([0],{max:5,tmin:1})],c:'Não diluir.',f:'Guia p. 117–125; Joinville'},
    fenitoina:{n:'Fenitoína',re:/^fenito[ií]na.*mL/i,u:'mg',ap:[a(250,5)],
      ad:{kg:[1,20],max:1000,txt:'ataque 15–20 mg/kg. O guia limita a 1 g/24h; a MSF aceita 20 mg/kg até 2 g'},pd:{min:5,max:20,teto:1000,txt:'ataque 15–20 mg/kg'},
      m:[infusao([100,50,250],5,{max:50,maxKg:1,concMin:5,dils:[SF]})],c:'Nunca em glicose. Via exclusiva, filtro, ECG. Idoso/cardiopata: até 25 mg/min.',f:'Guia p. 189–196; SMS-SP; MSF'},
    fenobarbital:{n:'Fenobarbital',re:/^fenobarbital.*mL/i,u:'mg',ap:[a(200,2)],
      ad:{max:320,txt:'200–320 mg; repetir em 6h'},pd:{min:5,max:20,txt:'ataque 15–20 mg/kg',tmin:10},
      m:[bolus([10,0],{max:60,maxKg:1,tmin:3,sug:10,dils:[SF]}),IM],c:'Via exclusiva; depressão respiratória.',f:'Guia p. 181–188; Joinville; SMS-SP'},
    flumazenil:{n:'Flumazenil',re:/^flumazenil/i,u:'mg',ap:[a(0.5,5)],
      ad:{p:0.2,max:0.3,txt:'0,2–0,3 mg; repetir a cada 60 s até 1–2 mg'},pd:{min:0.01,max:0.01,teto:0.2,txt:'a partir de 1 ano'},
      m:[rapido('em 15 a 30 segundos',{t:'Bolus'})],c:'Convulsão em usuário crônico.',f:'Guia p. 206–212; SMS-SP'},
    haloperidol:{n:'Haloperidol',re:/^haloperidol.*mL/i,u:'mg',ap:[a(5,1)],
      ad:{max:5,txt:'2,5–5 mg; repetir em 1h'},pd:{min:0.025,max:0.075,teto:5},m:[IM],c:'Prolonga QT.',f:'Guia p. 227–231; HU-UNIVASF'},
    diclofenaco:{n:'Diclofenaco',re:/^diclofenaco.*mL/i,u:'mg',ap:[a(75,3)],
      ad:{p:75,max:75,txt:'75 mg 1x/dia, até 2 dias'},pd:{contra:true},m:[IM],c:'IM profundo; nunca EV.',f:'Guia p. 126–133'},
    prometazina:{n:'Prometazina',re:/^prometazina.*mL/i,u:'mg',ap:[a(50,2)],
      ad:{max:50,txt:'25–50 mg; máx. 100 mg/dia'},pd:{min:0.1,max:0.5,teto:25,txt:'proibida < 2 anos'},m:[IM],c:'IM profundo; não fazer EV nem SC.',f:'Guia p. 310–315'},
    benzatina:{n:'Penicilina G benzatina',re:/^(benzil)?penicilina.*benzatina/i,u:'UI',ap:[po(1200000,4),po(600000,4)],
      ad:{max:2400000,txt:'faringite 1.200.000 UI; sífilis recente 2.400.000 UI (metade em cada glúteo)'},pd:{min:0,max:50000,teto:1200000,txt:'< 25 kg: 600.000 UI; acima: 1.200.000 UI',fixa:true},
      m:[IM],c:'Nunca EV. Observar 15–30 min.',f:'Guia p. 57–63'},
    tranexamico:{n:'Ácido tranexâmico',re:/^[áa]cido tranex.*(mL|250mg$)/i,u:'mg',ap:[a(250,5)],
      ad:{txt:'conforme indicação'},pd:{semDose:true,txt:'fontes usadas não trazem dose'},
      m:[infusao([100,50],30,{max:50})],c:'Hipotensão ou bradicardia se rápido.',f:'SMS-SP (não consta no guia)'}
  };

  const $=id=>document.getElementById(id);
  const fmt=x=>{const n=Number(Number(x).toFixed(3));return n>=10000?String(n).replace(/\B(?=(\d{3})+$)/g,'.'):String(n).replace('.',',');};
  const fml=x=>fmt(Number(Number(x).toFixed(x<1?2:1)));
  const num=t=>{t=String(t||'').trim();if(/^\d{1,3}(\.\d{3}){2,}$/.test(t))t=t.replace(/\./g,'');return /^\d+(?:[.,]\d{1,3})?$/.test(t)&&Number(t.replace(',','.'))>0?Number(t.replace(',','.')):null;};
  const acima=(x,l)=>x>l*1.0001;
  const forma=x=>x.po?'frasco-ampola':x.fr?'frasco':x.sr?'seringa':'ampola';
  const plural=(n,x)=>n+' '+(n>1?forma(x).replace('ampola','ampolas').replace(/^frasco/,'frascos').replace('seringa','seringas'):forma(x));

  // Faixa de dose da criança, na unidade da medicação; null quando não há faixa por peso.
  function faixaPed(d,kg){
    const p=d.pd;
    if(!kg||p.contra||p.semDose||p.fixa)return null;
    if(p.tabela){const l=p.tabela.filter(x=>kg>=x[0]).pop();return l&&kg<x1(p)?[l[2],l[3]]:null;}
    if(p.max===undefined)return null;
    const teto=p.teto||Infinity, max=Math.min(p.max*kg,teto);
    return [Math.min(Math.max(p.min*kg,p.piso||0),teto),Math.max(max,p.piso||0)];
  }
  const x1=p=>p.tabela[p.tabela.length-1][1]+1;

  /* e: {droga, amp, modo, dose, crianca, kg, opcao (volume final ou concentração), dil, tempo}
     Devolve o preparo, o tempo mínimo e os avisos; erro impede prescrever. */
  function calcular(e){
    const {d,amp,modo,dose,crianca,kg}=e, r={avisos:[]};
    const conc=amp.qtd/amp.ml, u=d.u;
    r.aspirar=dose/conc; r.unidades=Math.ceil(dose/amp.qtd-1e-9);
    if(modo.so&&(modo.so==='crianca')!==crianca)r.erro='Este modo é só para '+(modo.so==='crianca'?'criança':'adulto')+'.';
    if(crianca&&!kg)r.erro='Informe o peso da criança.';
    // dose
    if(crianca){
      const p=d.pd;
      if(p.contra)r.avisos.push('Contraindicado em criança (forma injetável).');
      else if(p.semDose)r.avisos.push('Sem dose pediátrica definida nas fontes: '+p.txt+'.');
      if(p.pesoMin&&kg&&kg<p.pesoMin&&modo.via==='EV')r.avisos.push('Peso abaixo do mínimo para uso EV ('+p.pesoMin+' kg).');
      const f=faixaPed(d,kg);
      if(f&&acima(dose,f[1]))r.avisos.push('Dose acima da faixa para '+fmt(kg)+' kg ('+fmt(f[0])+'–'+fmt(f[1])+' '+u+').');
      else if(!f&&p.teto&&acima(dose,p.teto))r.avisos.push('Dose acima do teto pediátrico ('+fmt(p.teto)+' '+u+').');
      if(p.fixa&&kg<25&&dose>600000)r.avisos.push('Abaixo de 25 kg o guia indica 600.000 UI.');
      if(p.piso&&dose<p.piso*0.9999)r.avisos.push('Dose abaixo do mínimo ('+fmt(p.piso)+' '+u+').');
    }else{
      if(d.ad.max&&acima(dose,d.ad.max))r.avisos.push('Dose acima do limite por administração ('+fmt(d.ad.max)+' '+u+').');
      if(d.ad.kg&&kg&&acima(dose,d.ad.kg[1]*kg))r.avisos.push('Dose acima de '+fmt(d.ad.kg[1])+' '+u+'/kg.');
    }
    const dmax=modo.dmax&&(d===D.adrenalina&&crianca?0.5:modo.dmax);
    if(dmax&&acima(dose,dmax))r.avisos.push(modo.t+': só até '+fmt(dmax)+' '+u+(modo.t==='Bolus lento'?'. Acima disso, usar infusão.':'.'));
    // preparo
    const rec=amp.po?'reconstituir cada frasco-ampola com '+fmt(amp.ml)+' mL de '+amp.po+'; ':'';
    if(modo.via!=='EV'){
      r.volume=r.aspirar; r.texto=rec+'aplicar '+fml(r.aspirar)+' mL '+(modo.via==='IM'?'IM profundo':'SC')+', sem diluir';
      return r;
    }
    if(modo.concs){
      const alvo=e.opcao;
      if(alvo<conc*0.9999){
        const total=r.unidades*amp.qtd/alvo, frasco=r.unidades*amp.ml;
        r.volume=dose/alvo;
        r.texto='diluir '+plural(r.unidades,amp)+' ('+fmt(frasco)+' mL) em '+fmt(total-frasco)+' mL de '+e.dil+' ('+fmt(alvo)+' '+u+'/mL); administrar '+fml(r.volume)+' mL';
      }else{r.volume=r.aspirar;r.texto='administrar '+fml(r.volume)+' mL sem diluir ('+fmt(conc)+' '+u+'/mL)';}
    }else if(e.opcao===0){
      r.volume=r.aspirar; r.texto=rec+'administrar '+fml(r.volume)+' mL sem '+(amp.po?'diluição adicional':'diluir');
    }else{
      r.volume=e.opcao;
      if(r.aspirar>=e.opcao)r.erro='O volume da medicação ('+fmt(r.aspirar)+' mL) não cabe em '+fmt(e.opcao)+' mL. Escolha um volume maior.';
      r.texto=rec+'aspirar '+fml(r.aspirar)+' mL e completar com '+e.dil+' até '+fmt(e.opcao)+' mL';
    }
    r.conc=dose/r.volume;
    if(crianca&&kg&&r.volume>10*kg*1.0001)r.avisos.push('Volume grande para '+fmt(kg)+' kg ('+fmt(r.volume/kg)+' mL/kg). Considere um volume menor.');
    if(modo.concMin&&r.conc<modo.concMin*0.9999)r.erro='Diluição excessiva: ficaria '+fmt(r.conc)+' '+u+'/mL; o mínimo é '+fmt(modo.concMin)+' (risco de precipitar). Use um volume menor.';
    // tempo
    if(modo.tempo){r.texto+=', '+modo.tempo;}
    else{
      const v=[]; if(modo.max)v.push(modo.max); if(crianca&&d.pd.vmax)v.push(d.pd.vmax); if(crianca&&kg&&modo.maxKg)v.push(modo.maxKg*kg);
      const vmax=v.length?Math.min(...v):0;
      const base=Math.max(modo.tmin||0,crianca&&d.pd.tmin||0);
      r.tmin=Math.ceil(Math.max(base,vmax?dose/vmax:0)*10-1e-6)/10;
      r.sugerido=Math.max(Math.ceil(r.tmin),modo.sug||0);
      const t=e.tempo||r.sugerido; r.tempo=t;
      if(t<r.tmin-1e-6)r.avisos.push('Tempo menor que o mínimo de '+fmt(r.tmin)+' min.');
      r.texto+=', em '+fmt(t)+' min';
      if(modo.t==='Infusão'){r.taxa=Math.round(r.volume/t*600)/10; r.texto+=' ('+fmt(r.taxa)+' mL/h)';}
    }
    if(modo.flush)r.texto+=', '+FLUSH;
    return r;
  }

  let tempoManual=false, alvoId=null, painel=null;
  function ler(){
    const d=D[$('bolMed').value], modo=d.m[Number($('bolModo').value)||0];
    let amp=null; const s=$('bolAmp').value;
    if(s==='outra'){const q=num($('bolOutraQtd').value),ml=num($('bolOutraMl').value);if(q&&ml)amp=a(q,ml);}
    else if(s!=='')amp=d.ap[Number(s)];
    let kg=num($('bolPeso').value); if(kg&&(kg<0.5||kg>300))kg=null;
    const op=$('bolVolume').value, opcao=op==='outro'?num($('bolOutroVol').value):Number(op);
    return {d,modo,amp,kg,opcao,dose:num($('bolDose').value),crianca:$('bolPaciente').value==='crianca',
      dil:$('bolDiluente').value,tempo:tempoManual?num($('bolTempo').value):null};
  }
  function mostrar(){
    const e=ler(),{d,modo}=e,al=[];
    $('bolMsg').textContent='';
    $('bolOutraBox').style.display=$('bolAmp').value==='outra'?'':'none';
    $('bolOutroVolBox').style.display=$('bolVolume').value==='outro'?'':'none';
    const ev=modo.via==='EV';
    $('bolVolBox').style.display=ev?'':'none';
    $('bolDilBox').style.display=ev&&e.opcao!==0?'':'none';
    $('bolTempoBox').style.display=ev&&!modo.tempo?'':'none';
    $('bolPesoBox').style.display=e.crianca||d.ad.kg?'':'none';
    $('bolModos').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(String(i)===$('bolModo').value)));
    let ref;
    if(e.crianca){
      const f=faixaPed(d,e.kg);
      ref=('Criança: '+(d.pd.contra?'CONTRAINDICADO (injetável)':f?fmt(f[0])+(f[1]!==f[0]?'–'+fmt(f[1]):'')+' '+d.u+' por dose'+(d.pd.txt?' — '+d.pd.txt:''):(d.pd.txt||'')+(e.kg?'':' — informe o peso')));
    }else ref='Adulto: '+d.ad.txt;
    $('bolRef').textContent=ref;
    let r=null, prep;
    if(e.amp&&e.dose&&(!ev||e.opcao!==null)){
      r=calcular(e);
      if(ev&&!modo.tempo&&!tempoManual)$('bolTempo').value=fmt(r.sugerido);
      prep=r.texto[0].toUpperCase()+r.texto.slice(1)+'.';
      if(r.tmin)prep+=' Mínimo para esta dose: '+fmt(r.tmin)+' min.';
      if(r.erro)al.push('⛔ '+r.erro);
      r.avisos.forEach(x=>al.push('⚠️ '+x));
    }else prep=e.amp?'Digite a dose para calcular o preparo.':'Escolha a ampola que existe na sua unidade.';
    $('bolResultado').textContent=[r&&r.erro?'':prep].concat(al).filter(Boolean).join('\n');
    $('bolCuidados').textContent=d.c||'';
    $('bolFonte').textContent='Fonte: '+d.f;
    return {e,r};
  }
  function trocarModo(){
    const e=ler(),{modo,d}=e; tempoManual=false; $('bolTempo').value='';
    const ops=modo.concs?modo.concs.map(c=>[c,'Até '+fmt(c)+' '+d.u+'/mL'])
      :(modo.vols||[]).map(v=>[v,v?'Até '+fmt(v)+' mL':'Sem diluir']).concat(modo.tempo||modo.vols&&modo.vols.every(v=>!v)?[]:[['outro','Outro volume']]);
    $('bolVolume').innerHTML=ops.map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('');
    $('bolDiluente').innerHTML=(modo.dils||[]).map(x=>'<option>'+x+'</option>').join('');
    mostrar();
  }
  function trocarPaciente(){
    const e=ler();
    $('bolDose').value=!e.crianca&&e.d.ad.p?fmt(e.d.ad.p):'';
    mostrar();
  }
  function trocarMed(){
    const d=D[$('bolMed').value];
    $('bolAmp').innerHTML=(d.ap.length>1?'<option value="">Selecione a ampola…</option>':'')+d.ap.map((x,i)=>'<option value="'+i+'">'+rotulo(d,x)+'</option>').join('')+'<option value="outra">Outra apresentação (digitar)</option>';
    $('bolOutraQtd').value='';$('bolOutraMl').value='';$('bolOutraQtd').placeholder='Total em '+d.u;
    $('bolDoseRot').textContent='Dose ('+d.u+')';
    $('bolModo').innerHTML=d.m.map((m,i)=>'<option value="'+i+'">'+m.t+'</option>').join('');
    $('bolModos').innerHTML=d.m.map((m,i)=>'<button type="button" data-i="'+i+'">'+m.t+'</button>').join('');
    trocarModo(); trocarPaciente();
  }
  const rotulo=(d,x)=>fmt(x.qtd)+' '+d.u+(x.po?' pó ('+forma(x)+')':' / '+fmt(x.ml)+' mL ('+forma(x)+')');
  function adicionar(){
    const {e,r}=mostrar(),msg=$('bolMsg');
    if(!r){msg.textContent='Escolha a ampola e informe a dose'+(e.opcao===null?' e o volume final':'')+'.';return;}
    if(r.erro){msg.textContent=r.erro;return;}
    if(e.modo.via==='EV'&&!e.modo.tempo&&tempoManual&&!e.tempo){msg.textContent='Informe o tempo em minutos.';$('bolTempo').focus();return;}
    if(r.avisos.length&&!confirm('Confira antes de prescrever:\n\n• '+r.avisos.join('\n• ')+'\n\nPrescrever mesmo assim?'))return;
    const nome=e.d.n+' '+rotulo(e.d,e.amp);
    const dose=fmt(e.dose)+' '+e.d.u+(e.crianca?' ('+fmt(e.kg)+' kg)':'')+' = '+fml(r.aspirar)+' mL'+(e.amp.po?' do reconstituído':'')+' ('+(r.aspirar<e.amp.ml*0.9999?'parte de 1 '+forma(e.amp):plural(r.unidades,e.amp))+')';
    const dil=(e.modo.via==='EV'?e.modo.t+': ':'')+r.texto;
    const alvo=meds.find(m=>m.id===alvoId); if(!alvo)return;
    const prep={}; CAMPOS.forEach(id=>prep[id]=$(id).value); prep.tempoManual=tempoManual;
    Object.assign(alvo,{name:nome,dose,via:e.modo.via,dil,useDil:true,prep});
    fechar(); PacienteCalculo.avisar('Preparo de '+e.d.n+' incluído. Revise o aprazamento.');
  }
  // valores guardados na medicação para reabrir o preparo como foi feito
  const CAMPOS=['bolMed','bolAmp','bolOutraQtd','bolOutraMl','bolModo','bolPaciente','bolPeso','bolDose','bolVolume','bolOutroVol','bolDiluente','bolTempo'];
  function fechar(){alvoId=null; painel.remove(); renderMeds();}
  const achar=(nome,via='EV')=>/ — BIC|gotas|xarope|elixir|oral|comprimido|nebuliza/i.test(nome)||!/EV|IM|SC/.test(via)?undefined:Object.keys(D).find(k=>D[k].re.test(String(nome||'').trim()));
  // Botão mostrado em cada medicação isolada reconhecida.
  function botao(m){
    return achar(m.name,m.via)?'<button type="button" class="med-preparar" aria-expanded="'+(alvoId===m.id)+'" onclick="BolusDiluicao.abrir(\''+m.id+'\')">'+(m.prep?'Alterar preparo':'Preparo: bolus, infusão, IM…')+'</button>':'';
  }
  function abrir(id){
    if(alvoId===id){fechar();return;}
    const m=meds.find(x=>x.id===id),k=m&&achar(m.name,m.via); if(!k)return;
    const p=m.prep&&m.prep.bolMed===k?m.prep:null, d=D[k];
    alvoId=id; renderMeds();
    $('bolMed').value=k; $('bolPaciente').value=p?p.bolPaciente:PacienteCalculo.crianca()?'crianca':'adulto';
    trocarMed();
    const via=d.m.findIndex(x=>x.via===m.via); $('bolModo').value=p?p.bolModo:String(Math.max(via,0)); trocarModo();
    if(p){
      // o peso vale o do paciente hoje, não o guardado
      CAMPOS.slice(1).forEach(c=>{if(c!=='bolModo'&&c!=='bolPeso')$(c).value=p[c];});
      tempoManual=!!p.tempoManual;
    }
    mostrar();
    painel.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  // renderMeds() recria as linhas: o painel aberto sai antes e volta depois.
  function guardarPainel(){painel?.remove();}
  function devolverPainel(){
    if(!alvoId||!painel)return;
    const m=meds.find(x=>x.id===alvoId);
    const linha=m&&achar(m.name,m.via)&&document.querySelector('.med-row[data-id="'+alvoId+'"]');
    if(linha)linha.querySelector('.med-acoes').after(painel); else alvoId=null;
  }
  function iniciar(){
    if(painel)return;
    const inp=(id,r,ph,rid)=>'<div class="field" id="'+id+'Box"><label for="'+id+'"'+(rid?' id="'+rid+'"':'')+'>'+r+'</label><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="'+ph+'"></div>';
    const sel=(id,r,o)=>'<div class="field"><label for="'+id+'">'+r+'</label><select id="'+id+'">'+(o||'')+'</select></div>';
    painel=document.createElement('div'); painel.id='bolPainel';
    painel.innerHTML='<div hidden><select id="bolMed">'+Object.entries(D).map(([k,d])=>'<option value="'+k+'">'+d.n+'</option>').join('')+'</select><select id="bolModo"></select></div>'+
      '<div id="bolModos" class="med-grupos" role="group" aria-label="Como administrar"></div>'+
      '<div class="calc-grade">'+sel('bolAmp','Ampola da unidade')+sel('bolPaciente','Paciente','<option value="adulto">Adulto</option><option value="crianca">Criança</option>')+inp('bolPeso','Peso / peso estimado (kg)','')+inp('bolDose','Dose','','bolDoseRot')+'</div>'+
      '<div id="bolOutraBox"><div class="calc-grade">'+inp('bolOutraQtd','Quantidade na ampola','')+inp('bolOutraMl','Volume da ampola (mL)','Ex: 2')+'</div></div>'+
      '<div id="bolRef" class="card-note"></div>'+
      '<div class="calc-grade"><div id="bolVolBox">'+sel('bolVolume','Diluição')+'</div>'+inp('bolOutroVol','Volume final (mL)','Ex: 30')+'<div id="bolDilBox">'+sel('bolDiluente','Diluente')+'</div>'+inp('bolTempo','Tempo (min)','')+'</div>'+
      '<div id="bolResultado" class="calc-resultado" aria-live="polite"></div>'+
      '<div id="bolCuidados" class="calc-cuidados"></div>'+
      '<div id="bolMsg" class="form-msg error" role="status" aria-live="polite"></div>'+
      '<div class="calc-botoes"><button class="btn btn-teal" type="button" id="bolAdicionar">Usar este preparo</button><button class="btn btn-ghost" type="button" id="bolFechar">Fechar</button><span id="bolFonte"></span></div>';
    // ligado ao documento só enquanto prepara os eventos
    painel.style.display='none'; document.body.appendChild(painel);
    $('bolModos').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b){$('bolModo').value=b.dataset.i;trocarModo();}});
    $('bolModo').addEventListener('change',trocarModo);
    $('bolPaciente').addEventListener('change',()=>{tempoManual=false;trocarPaciente();});
    ['bolAmp','bolVolume','bolDiluente'].forEach(i=>$(i).addEventListener('change',mostrar));
    ['bolOutraQtd','bolOutraMl','bolPeso','bolDose','bolOutroVol'].forEach(i=>$(i).addEventListener('input',()=>{tempoManual=false;if($('bolDose'))mostrar();}));
    $('bolTempo').addEventListener('input',()=>{tempoManual=true;mostrar();});
    $('bolAdicionar').addEventListener('click',adicionar);
    $('bolFechar').addEventListener('click',fechar);
    PacienteCalculo.ligarPeso('bolPeso',painel);
    painel.remove(); painel.style.display='';
    renderMeds();
  }
  if(typeof window!=='undefined')window.BolusDiluicao={D,calcular,faixaPed,achar,botao,abrir,num,guardarPainel,devolverPainel};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);
  else iniciar();
})();
