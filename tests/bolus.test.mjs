import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const window={};
vm.runInNewContext(fs.readFileSync(new URL('../staging/bolus-diluicao.js',import.meta.url),'utf8'),{window,document:{readyState:'loading',addEventListener(){}}});
const {D,calcular,faixaPed,achar,num}=window.BolusDiluicao;
const c=(k,dose,o={})=>{const d=D[k],modo=d.m[o.m||0];
  return calcular({d,modo,amp:d.ap[o.a||0],dose,crianca:!!o.kg&&!o.adulto,kg:o.kg||null,opcao:o.op??(modo.concs||modo.vols||[null])[0],dil:(modo.dils||[])[0],tempo:o.t||null});};
test('dipirona: 1 g em 20 ou 10 mL, no mínimo 2 min',()=>{
  const r=c('dipirona',1000); assert.equal(r.aspirar,2); assert.equal(r.tmin,2); assert.match(r.texto,/aspirar 2 mL e completar com SF 0,9% até 20 mL, em 2 min/);
  assert.match(c('dipirona',1000,{op:10}).texto,/até 10 mL/);
  assert.equal(c('dipirona',2500,{a:1}).tmin,5);
  assert.match(c('dipirona',1000,{t:1}).avisos.join(),/mínimo de 2 min/);
});
test('dipirona pediátrica segue a tabela da bula',()=>{
  assert.deepEqual([...faixaPed(D.dipirona,12)],[100,250]);
  assert.deepEqual([...faixaPed(D.dipirona,15.5)],[100,250]);
  assert.match(c('dipirona',300,{kg:12}).avisos.join(),/acima da faixa/);
  assert.match(c('dipirona',100,{kg:8}).avisos.join(),/abaixo do mínimo/);
  assert.match(c('dipirona',1000).texto,/20 mL/);
});
test('velocidades máximas',()=>{
  assert.equal(c('furosemida',20).tmin,5); assert.equal(c('furosemida',40).tmin,10);
  assert.equal(c('furosemida',10,{kg:5}).tmin,4);
  assert.equal(c('diazepam',10).tmin,2); assert.equal(c('diazepam',3,{kg:10}).tmin,1.5);
  assert.equal(c('fenobarbital',200,{kg:10}).tmin,20);
  assert.equal(c('composto',5).tmin,5);
});
test('fenitoína: concentração mínima, teto e velocidade',()=>{
  const r=c('fenitoina',1000,{kg:70,adulto:true}); assert.equal(r.aspirar,20); assert.equal(r.tmin,20); assert.equal(r.taxa,300); assert.equal(r.avisos.length,0);
  assert.match(c('fenitoina',250,{op:100}).erro,/excessiva/);
  assert.match(c('fenitoina',1400,{kg:70,adulto:true}).avisos.join(),/acima do limite/);
  assert.deepEqual([...D.fenitoina.m[0].dils],['SF 0,9%']);
});
test('ampola diluída por inteiro e dose parcial',()=>{
  assert.match(c('morfina',3).texto,/diluir 1 ampola \(1 mL\) em 9 mL de AD \(1 mg\/mL\); administrar 3 mL/);
  assert.match(c('morfina',2,{a:1}).texto,/sem diluir/);
  assert.match(c('fentanil',50).texto,/em 8 mL de SF 0,9% \(10 mcg\/mL\); administrar 5 mL/);
  assert.match(c('adrenalina',0.1,{m:2,kg:10}).texto,/em 9 mL de SF 0,9% \(0,1 mg\/mL\); administrar 1 mL/);
});
test('modos errados para o paciente e contraindicações',()=>{
  assert.ok(c('adrenalina',0.1,{m:1,kg:10}).erro); assert.ok(c('adrenalina',1,{m:2}).erro);
  assert.match(c('cetoprofeno',50,{kg:20}).avisos.join(),/Contraindicado/);
  assert.match(c('hidrocortisona',500).avisos.join(),/só até 100 mg/);
  assert.match(c('ondansetrona',16).avisos.join(),/só até 8 mg/);
});
test('sem bolus onde é proibido; IM exclusivo',()=>{
  for(const k of ['cetoprofeno','paracetamol','fenitoina']) assert.ok(D[k].m.every(m=>m.t==='Infusão'),k);
  for(const k of ['haloperidol','diclofenaco','prometazina','benzatina']) assert.ok(D[k].m.every(m=>m.via==='IM'),k);
  for(const [k,d] of Object.entries(D)){ if(d.pd.max!==undefined) assert.ok(d.pd.min<=d.pd.max,k);
    if(d.ad.p) for(let m=0;m<d.m.length;m++) if(!d.m[m].so&&!d.m[m].dmax) assert.equal(c(k,d.ad.p,{m}).avisos.length,0,k); }
});
test('reconhece os nomes da biblioteca do site',()=>{
  const html=fs.readFileSync(new URL('../staging.html',import.meta.url),'utf8');
  const lib=vm.runInNewContext('('+html.match(/const MED_LIBRARY = (\[[\s\S]*?\n\]);/)[1]+')');
  const inj=lib.filter(m=>/EV|IM|SC/.test(m.via)); const ok=inj.filter(m=>achar(m.name,m.via));
  assert.ok(ok.length>=38,'reconhecidas: '+ok.length);
  for(const m of lib.filter(x=>!/EV|IM|SC/.test(x.via))) assert.equal(achar(m.name,m.via),undefined,m.name);
  assert.equal(achar('Noradrenalina (base) — BIC'),undefined); assert.equal(achar('Midazolam — BIC'),undefined);
  assert.ok(!/Fenitoína 250mg\/mL/.test(html));
  if(process.env.LISTA) for(const m of inj) console.log(achar(m.name,m.via)||'-',m.name);
});
test('leitura de números',()=>{assert.equal(num('1.200.000'),1200000);assert.equal(num('0,25'),0.25);assert.equal(num('0'),null);assert.equal(num('abc'),null);});
