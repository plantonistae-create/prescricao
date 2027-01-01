import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const window={};
vm.runInNewContext(fs.readFileSync(new URL('../staging/bolus-diluicao.js',import.meta.url),'utf8'),{window,document:{readyState:'loading',addEventListener(){}}});
const {D,calcular,achar,num}=window.BolusDiluicao;
// frase da folha em forma curta, para conferir só números e materiais
const frase=t=>t.replace(/ \(usar [^)]*\)/g,'').replace(/, completar com/g,' e completar com').replace(/até dar/g,'até').replace(/ mL no total/g,' mL').replace(/ \(fica /g,' (').replace(/ e (?:aplicar|correr) tudo em/g,', em').replace(/ e (?:aplicar|correr) só/g,'; administrar').replace(/ e aplicar/g,'; aplicar').replace(/ dessa mistura em/g,', em').replace(/água destilada/g,'AD').replace(/misturar (\d+ [^(]+\([^)]+\)) com/,'diluir $1 em');
const F=r=>{if(r.texto)r.texto=frase(r.texto);return r;};
const c=(k,dose,o={})=>{const d=D[k],modo=d.m[o.m||0];
  return F(calcular({d,modo,amp:d.ap[o.a||0],dose,opcao:o.op??(modo.concs||modo.vols||[null])[0],dil:(modo.dils||[])[0],tempo:o.t||null}));};
test('dipirona: 1 g em 20 ou 10 mL, 5 min por padrão e no mínimo 2',()=>{
  const r=c('dipirona',1000); assert.equal(r.aspirar,2); assert.equal(r.tmin,2); assert.match(r.texto,/aspirar 2 mL e completar com SF 0,9% até 20 mL, em 5 min/);
  assert.match(c('dipirona',1000,{op:10}).texto,/até 10 mL/);
  assert.equal(c('dipirona',2500,{a:1}).tmin,5);
  assert.match(c('dipirona',1000,{t:1}).texto,/em 1 min/);
});
test('velocidades máximas',()=>{
  assert.equal(c('furosemida',20).tmin,5); assert.equal(c('furosemida',40).tmin,10);
  assert.equal(c('diazepam',10).tmin,2);
  assert.equal(c('composto',5).tmin,5);
});
test('fenitoína: concentração mínima, teto e velocidade',()=>{
  const r=c('fenitoina',1000,{}); assert.equal(r.aspirar,20); assert.equal(r.tmin,20); assert.equal(r.taxa,300);
  assert.equal(c('fenitoina',250,{op:100}).erro,undefined);
  assert.deepEqual([...D.fenitoina.m[0].dils],['SF 0,9%']);
});
test('ampola diluída por inteiro e dose parcial',()=>{
  assert.match(c('morfina',3).texto,/diluir 1 ampola \(1 mL\) em 9 mL de AD \(1 mg\/mL\); administrar 3 mL/);
  assert.match(c('morfina',2,{a:1}).texto,/sem diluir/);
  assert.match(c('fentanil',50).texto,/em 8 mL de SF 0,9% \(10 mcg\/mL\); administrar 5 mL/);
});
test('preparo comum não usa idade nem peso; criança fica na aba própria',()=>{
  const src=fs.readFileSync(new URL('../staging/bolus-diluicao.js',import.meta.url),'utf8');
  assert.ok(!/bolPeso|bolPaciente|volCrianca/.test(src)); assert.ok(D.adrenalina.m.every(m=>!/criança/.test(m.t)));
});
test('o médico decide a dose: nada de dose sugerida, máxima ou fonte',()=>{
  for(const [k,d] of Object.entries(D)){ assert.equal(d.ad,undefined,k); assert.equal(d.pd,undefined,k); assert.ok(!/máx/i.test(d.c||''),k); }
  assert.equal(c('dipirona',9000,{op:50}).erro,undefined);
  const src=fs.readFileSync(new URL('../staging/bolus-diluicao.js',import.meta.url),'utf8');
  assert.ok(!/Fonte: |Dose acima|bolRef/.test(src));
});
test('sem bolus onde é proibido; IM exclusivo',()=>{
  for(const k of ['cetoprofeno','paracetamol','fenitoina']) assert.ok(D[k].m.every(m=>m.t==='Infusão'),k);
  for(const k of ['haloperidol','diclofenaco','prometazina','benzatina']) assert.ok(D[k].m.every(m=>m.via==='IM'),k);
});
test('reconhece os nomes da biblioteca do site',()=>{
  const html=fs.readFileSync(new URL('../staging.html',import.meta.url),'utf8');
  const lib=vm.runInNewContext('('+html.match(/const MED_LIBRARY = (\[[\s\S]*?\n\]);/)[1]+')');
  const inj=lib.filter(m=>/EV|IM|SC/.test(m.via)); const ok=inj.filter(m=>achar(m.name,m.via));
  assert.ok(ok.length>=38,'reconhecidas: '+ok.length);
  for(const m of lib.filter(x=>!/EV|IM|SC/.test(x.via)&&!/ipratr/i.test(x.name))) assert.equal(achar(m.name,m.via),undefined,m.name);
  assert.equal(achar('Noradrenalina (base) — BIC'),undefined); assert.equal(achar('Midazolam — BIC'),undefined);
  assert.ok(!/Fenitoína 250mg\/mL/.test(html));
  if(process.env.LISTA) for(const m of inj) console.log(achar(m.name,m.via)||'-',m.name);
});
test('leitura de números',()=>{assert.equal(num('1.200.000'),1200000);assert.equal(num('0,25'),0.25);assert.equal(num('0'),null);assert.equal(num('abc'),null);});

test('correções da revisão de fontes',()=>{
  assert.match(c('hidrocortisona',500,{a:1}).texto,/em 10 min/); assert.match(c('hidrocortisona',100).texto,/em 2 min/);
  assert.match(c('benzatina',600000).texto,/diluente próprio \(AD\) até 4 mL; aplicar 2 mL/);
  assert.equal(c('petidina',50).tmin,3); assert.ok(D.petidina.m.every(m=>m.t!=='Infusão'));
  assert.match(c('amiodarona',300,{m:1,op:20}).texto,/SG 5% até 20 mL; aplicar tudo de uma vez \(bolus\)/);
});

test('diluentes: próprio, só fisiológico, só glicosado e água destilada',()=>{
  const dils=k=>[...new Set(D[k].m.flatMap(m=>m.dils||[]))].sort().join();
  assert.match(c('omeprazol',40).texto,/10 mL de diluente próprio/);
  assert.match(c('metilprednisolona',500).texto,/8 mL de diluente próprio/);
  assert.equal(dils('amiodarona'),'SG 5%'); assert.equal(dils('fenitoina'),'SF 0,9%'); assert.equal(dils('hidralazina'),'AD,SF 0,9%');
  assert.match(dils('dipirona'),/AD/);
});

test('conferência com o guia: infusões, vias e volumes',()=>{
  const modos=k=>D[k].m.map(m=>m.t);
  for(const k of ['bromoprida','omeprazol']) assert.ok(modos(k).includes('Infusão'),k);
  for(const k of ['escopolamina','metoclopramida','ondansetrona','hidrocortisona','morfina','hidralazina']) assert.ok(modos(k).includes('IM'),k);
  for(const k of ['cetoprofeno','petidina']) assert.ok(!modos(k).includes(k==='cetoprofeno'?'Bolus lento':'Infusão'),k);
  assert.ok(D.composto.m[0].vols.includes(0)); assert.ok(D.amiodarona.m[0].vols.includes(250));
});

test('tempo personalizado: minutos, horas e segundos, sem mudar o padrão',()=>{
  const p=(k,dose,tempo,tempoTexto,m=0)=>{const d=D[k],modo=d.m[m];return calcular({d,modo,amp:d.ap[0],dose,kg:null,opcao:(modo.concs||modo.vols)[0],dil:(modo.dils||[])[0],tempo,tempoTexto});};
  assert.match(p('dipirona',1000,10,'10 min').texto,/em 10 min$/); assert.match(p('dipirona',1000).texto,/em 5 min$/);
  const h=p('cetoprofeno',100,120,'2 h'); assert.match(h.texto,/em 2 h$/); assert.match(h.passos.at(-1),/em 2 h \(50 mL\/h\)$/); assert.equal(h.taxa,50);
  const s=p('flumazenil',.2,.5,'30 segundos'); assert.match(s.texto,/em 30 segundos$/); assert.equal(s.tempo,.5);
  assert.match(p('flumazenil',.2).texto,/em 15 a 30 segundos$/);
});

test('ipratrópio: padrão de 4 mL, volume e tempo personalizados',()=>{
  const nome='Brometo de ipratrópio 0,25mg/mL (solução para nebulização / Atrovent)';
  assert.equal(achar(nome,'Nebulização'),'ipratropio'); assert.equal(achar(nome,'EV'),undefined);
  const r=c('ipratropio',40); assert.equal(r.aspirar,2); assert.match(r.texto,/^colocar 40 gotas \(2 mL\) no nebulizador e completar com SF 0,9% até 4 mL e fazer a nebulização até terminar$/);
  assert.equal(c('ipratropio',20).aspirar,1);
  const d=D.ipratropio,p=calcular({d,modo:d.m[0],amp:d.ap[0],dose:40,opcao:5,dil:'SF 0,9%',tempo:10,tempoTexto:'10 min'});
  assert.equal(p.texto,'colocar 40 gotas (2 mL) no nebulizador, completar com SF 0,9% até dar 5 mL no total e fazer a nebulização em 10 min');
  assert.ok(calcular({d,modo:d.m[0],amp:d.ap[0],dose:40,opcao:2,dil:'SF 0,9%'}).erro);
});

test('dose em mg, mL, ampolas ou gotas dá a mesma conta, inclusive quebrada',()=>{
  const {converter,equivale}=window.BolusDiluicao,d=D.dipirona,[a2,a5]=d.ap;
  for(const [v,u] of [[1000,'u'],[2,'mL'],[1,'amp']]) assert.equal(converter(d,a2,v,u),1000);
  assert.equal(equivale(d,a2,1000),'1000 mg = 2 mL = 1 ampola');
  assert.equal(equivale(d,a2,637),'637 mg = 1,27 mL = 0,637 ampola'); assert.equal(converter(d,a2,1.37,'mL'),685);
  assert.equal(equivale(d,a2,1500),'1500 mg = 3 mL = 1,5 ampolas'); assert.equal(converter(d,a5,0.35,'amp'),875);
  assert.equal(converter(d,null,2,'mL'),null); assert.equal(converter(d,a2,null,'mL'),null);
  const i=D.ipratropio; assert.equal(converter(i,i.ap[0],2,'mL'),40); assert.equal(converter(i,i.ap[0],0.33,'mg'),26);
  assert.equal(equivale(i,i.ap[0],26),'26 gotas = 1,3 mL (0,325 mg)');
  assert.match(equivale(D.hidrocortisona,D.hidrocortisona.ap[0],50),/1 mL do reconstituído = 0,5 frasco-ampola/);
  assert.doesNotMatch(equivale(d,a2,2),/ 0 mL/);
});
test('a quantidade da droga não muda ao trocar medida ou ampola',()=>{
  const novo=()=>{const m=window.BolusDiluicao.util.medidor(),c={value:''},s={value:'u'};return {c,s,ler:(d,a)=>m(c,s,d,a)};};
  const d=D.dipirona,A=d.ap[0]; let x=novo(); x.c.value='600'; assert.equal(x.ler(d,A),600);
  x.s.value='mL'; assert.equal(x.ler(d,A),600); assert.equal(x.c.value,'1,2'); x.s.value='amp'; x.ler(d,A); assert.equal(x.c.value,'0,6');
  x.s.value='u'; assert.equal(x.ler(d,A),600); assert.equal(x.c.value,'600');
  // morfina: 0,3 mL da ampola de 1 mg/mL continua 0,3 mg na de 10 mg/mL
  const m=D.morfina,fraca=m.ap.find(a=>a.qtd/a.ml===1),forte=m.ap.find(a=>a.qtd/a.ml===10); x=novo(); x.s.value='mL'; x.c.value='0,3';
  assert.equal(x.ler(m,fraca),0.3); assert.equal(x.ler(m,null),null); assert.equal(x.ler(m,forte),0.3); assert.equal(x.c.value,'0,03');
  x.c.value='0,5'; assert.equal(x.ler(m,forte),5); // digitou de novo: vale o número novo
  const z=D.midazolam,g=z.ap.find(a=>a.qtd===50); x=novo(); x.c.value='0,075'; x.ler(z,g); x.s.value='amp'; assert.equal(x.ler(z,g),0.075); assert.equal(x.c.value,'0,0015');
  x=novo(); x.c.value='5'; x.ler(d,null); x.s.value='mL'; x.ler(d,null); assert.equal(x.c.value,''); // sem ampola, 5 mg não vira 5 mL
});
test('regra da dose na folha: mg primeiro, mL entre parênteses',()=>{
  const {doseFolha:f}=window.BolusDiluicao.util;
  assert.equal(f(D.dipirona,D.dipirona.ap[0],1000,''),'1000 mg (2 mL)'); assert.equal(f(D.composto,D.composto.ap[0],4,''),'4 mL');
  assert.equal(f(D.morfina,D.morfina.ap[0],4,c('morfina',4).texto+' dessa mistura'),'4 mg (0,4 mL da ampola)'); assert.equal(f(D.ipratropio,D.ipratropio.ap[0],10,''),'10 gotas (0,5 mL)');
});
test('mL/h: sempre na tela; na folha só no que vai em bomba',()=>{
  const bomba=['fenitoina','amiodarona','bicarbonato','magnesio'];
  for(const [k,d] of Object.entries(D))d.m.forEach((m,i)=>{if(m.t!=='Infusão')return;const r=c(k,d.ap[0].qtd*.5,{m:i});
    assert.match(r.passos.at(-1),/mL\/h/,k); assert.equal(/mL\/h/.test(r.texto),bomba.includes(k),k);});
});
