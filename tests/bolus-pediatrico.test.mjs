import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const window={},ctx={window,document:{readyState:'loading',addEventListener(){}}};vm.createContext(ctx);
for(const f of ['bolus-diluicao','bolus-pediatrico'])vm.runInContext(fs.readFileSync(new URL('../staging/'+f+'.js',import.meta.url),'utf8'),ctx);
const {P,calcular}=window.BolusPediatrico;
// frase da folha em forma curta, para conferir só números e materiais
const frase=t=>t.replace(/ \(usar [^)]*\)/g,'').replace(/, completar com/g,' e completar com').replace(/até dar/g,'até').replace(/ mL no total/g,' mL').replace(/ \(fica /g,' (').replace(/ e (?:aplicar|correr) tudo em/g,', em').replace(/ e (?:aplicar|correr) só/g,'; administrar').replace(/ e aplicar/g,'; aplicar').replace(/ dessa mistura em/g,', em').replace(/água destilada/g,'AD').replace(/misturar (\d+ [^(]+\([^)]+\)) com/,'diluir $1 em');
const F=r=>{if(r.texto)r.texto=frase(r.texto);return r;};
const c=(k,dose,o={})=>{const p=P[k],modo=p.m[o.m||0];return F(calcular({p,modo,amp:p.ap[o.a||0],dose,dil:modo.dils[0],...o}));};
test('33 medicações, todas com ampola, unidade e fonte',()=>{
  assert.equal(Object.keys(P).length,33);
  for(const [k,p] of Object.entries(P)){assert.ok(p.n&&p.u&&p.ap.length&&(p.d25||p.df||p.ein),k);assert.ok(p.d25||p.df||p.ein,k);}
});
test('volume acompanha a dose',()=>{
  assert.match(c('dipirona',360).texto,/aspirar 0,72 mL e completar com SF 0,9% até 14,4 mL, em 5 min/);
  assert.match(c('fenitoina',360).texto,/até 36 mL, em 20 min \(108 mL\/h\)/);
  assert.match(c('amiodarona',90).texto,/SG 5% até 60 mL, em 30 min/);
  assert.match(c('fentanil',18).texto,/10 mcg\/mL\); administrar 1,8 mL, em 5 min/);
  assert.match(c('bicarbonato',5).texto,/aspirar 5 mL e completar com AD até 10 mL/);
  assert.match(c('adrenalina',0.18).texto,/em 9 mL de AD \(0,1 mg\/mL\); administrar 1,8 mL/);
});
test('recomendação nunca sai fora do próprio limite',()=>{
  for(const [k,p] of Object.entries(P))p.m.forEach((m,i)=>p.ap.forEach((amp,a)=>{
    if(m.c===null&&!m.vol||m.de||m.ate)return;
    for(const f of [0.03,0.1,0.37,0.5,1,1.4,3]){const r=c(k,amp.qtd*f,{m:i,a});if(r.erro)continue;assert.deepEqual(r.avisos.filter(x=>!/muito pequeno/.test(x)).join(),'',k+' '+m.n+' '+amp.qtd*f);assert.ok(r.volume>=r.aspirar*0.999,k);}
  }));
});
test('personalizado avisa e não trava; o que é do médico fica em branco',()=>{
  assert.match(c('fenitoina',100,{conc:2}).avisos.join(),/Abaixo/); assert.match(c('dipirona',500,{vol:5}).avisos.join(),/Acima/);
  assert.match(c('fenobarbital',300,{tempo:5}).avisos.join(),/Mais rápido/);
  for(const k of ['metilprednisolona','salbutamol','magnesio']){assert.ok(c(k,50).erro,k);assert.equal(c(k,50,{vol:600,tempo:30}).erro,undefined,k);}
  assert.ok(c('dipirona',1000,{vol:1}).erro); assert.match(c('adenosina',0.3).avisos.join(),/diluída/);
  assert.match(c('dipirona',360,{vol:10,tempo:15,tempoTexto:'15 min'}).texto,/até 10 mL, em 15 min/);
});
test('concentração: sempre na tela; na folha só nas críticas',()=>{
  const re=/\d (mg|mcg|mEq)\/mL/,crit=['adrenalina','fentanil','midazolam','morfina','petidina'];
  for(const [k,p] of Object.entries(P))p.m.forEach((m,i)=>{const livre=m.c===null&&!m.vol,r=c(k,p.ap[0].qtd*.37,{m:i,...(livre?{vol:100,tempo:30}:{})});
    assert.ok(re.test(r.passos.join()),k);assert.equal(re.test(r.texto),crit.includes(k),k+' '+r.texto);});
});
test('folha sem repetição: nome com a apresentação, e ampolas só quando passa de uma',()=>{
  const {util:{nomeFolha},calcular:k2,D}=window.BolusDiluicao;
  assert.equal(nomeFolha(P.dipirona,P.dipirona.ap[0]),'Dipirona 1000 mg / 2 mL'); assert.equal(nomeFolha(P.ceftriaxona,P.ceftriaxona.ap[0]),'Ceftriaxona 1000 mg pó');
  const d=D.dipirona,r=q=>k2({d,modo:d.m[0],amp:d.ap[0],dose:q,opcao:20,dil:'SF 0,9%'}).texto;
  assert.match(r(1500),/aspirar 3 mL \(usar 2 ampolas\)/); assert.doesNotMatch(r(1000),/ampola/);
  const h=D.hidrocortisona; assert.match(k2({d:h,modo:h.m[1],amp:h.ap[0],dose:200,opcao:100,dil:'SF 0,9%'}).texto,/cada um dos 2 frascos-ampola com 2 mL .* aspirar 4 mL dos frascos já misturados/);
});
test('bolus na mão como padrão onde a fonte permite; infusão como opção',()=>{
  for(const k of ['bromoprida','ondansetrona','fenobarbital','dipirona']){assert.equal(P[k].m[0].n,'Bolus lento',k);assert.ok(P[k].m.some(m=>m.n==='Infusão'),k);assert.doesNotMatch(c(k,P[k].ap[0].qtd*.3).texto,/mL\/h/);}
  for(const k of ['fenitoina','tramadol','cetoprofeno','ceftriaxona','amiodarona','acido'])assert.ok(P[k].m.every(m=>m.n==='Infusão'),k);
});
test('volume que a seringa não mede gera aviso, sem travar',()=>{
  const v=/muito pequeno/; assert.match(c('dexametasona',0.2).avisos.join(),v); assert.equal(c('dexametasona',0.2).erro,undefined);
  assert.doesNotMatch(c('dexametasona',2).avisos.join(),v); assert.doesNotMatch(c('morfina',0.5).avisos.join(),v); // 0,5 mL da ampola já diluída
});
test('tempos mínimos, diluentes e reconstituição conferidos no DF 2025',()=>{
  const av=(...x)=>c(...x).avisos.join();
  assert.match(av('petidina',10,{tempo:1}),/mínimo de 4 min/); assert.match(av('metoclopramida',12,{m:1}),/Use a outra/); assert.match(av('gliconato',1000,{tempo:5}),/100 mg\/min/);
  assert.match(av('diazepam',2,{vol:5}),/não diluir/); assert.match(av('fenitoina',60,{conc:4.95}),/Abaixo/); assert.equal(av('fenitoina',60,{conc:5}),'');
  assert.ok(!P.bicarbonato.m[2].dils.includes('AD')); assert.match(c('ceftriaxona',500).texto,/com 10 mL de (AD|água destilada), aspirar 5,5 mL/); assert.match(c('adenosina',1).texto,/injetar 5 a 10 mL de SF/);
  assert.match(c('magnesio',5,{a:1,conc:200,tempo:60}).passos.at(-1),/0,025 mL\/h/);
});
