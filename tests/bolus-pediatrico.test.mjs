import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const window={},ctx={window,document:{readyState:'loading',addEventListener(){}}};vm.createContext(ctx);
for(const f of ['bolus-diluicao','bolus-pediatrico'])vm.runInContext(fs.readFileSync(new URL('../staging/'+f+'.js',import.meta.url),'utf8'),ctx);
const {P,calcular}=window.BolusPediatrico;
// frase da folha em forma curta, para conferir só números e materiais
const frase=t=>t.replace(/, completar com/g,' e completar com').replace(/até dar/g,'até').replace(/ mL no total/g,' mL').replace(/ \(fica /g,' (').replace(/ e (?:aplicar|correr) tudo em/g,', em').replace(/ e (?:aplicar|correr) só/g,'; administrar').replace(/ e aplicar/g,'; aplicar').replace(/ dessa mistura em/g,', em').replace(/água destilada/g,'AD').replace(/misturar (\d+ [^(]+\([^)]+\)) com/,'diluir $1 em');
const F=r=>{if(r.texto)r.texto=frase(r.texto);return r;};
const c=(k,dose,o={})=>{const p=P[k],modo=p.m[o.m||0];return F(calcular({p,modo,amp:p.ap[o.a||0],dose,dil:modo.dils[0],...o}));};
test('33 medicações, todas com ampola, unidade e fonte',()=>{
  assert.equal(Object.keys(P).length,33);
  for(const [k,p] of Object.entries(P)){assert.ok(p.n&&p.u&&p.ap.length&&(p.df||p.ein),k);assert.ok(p.df!==undefined||p.ein,k);}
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
    for(const f of [0.03,0.1,0.37,0.5,1,1.4,3]){const r=c(k,amp.qtd*f,{m:i,a});if(r.erro)continue;assert.deepEqual([...r.avisos],[],k+' '+m.n+' '+amp.qtd*f);assert.ok(r.volume>=r.aspirar*0.999,k);}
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
