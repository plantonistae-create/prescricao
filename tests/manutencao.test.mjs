import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src=fs.readFileSync(new URL('../staging/manutencao-pediatrica.js',import.meta.url),'utf8');
const window={};
vm.runInNewContext(src,{window,document:{readyState:'loading',addEventListener(){}}});
const M=window.ManutencaoPediatrica;

test('Holliday-Segar: faixas de peso, limites e teto',()=>{
  for(const [kg,ml] of [[4,400],[10,1000],[12.5,1125],[15,1250],[20,1500],[25,1600],[30,1700],[65,2400],[90,2400]])
    assert.equal(M.volumeHollidaySegar(kg),ml,kg+' kg');
});
test('peso aceita vírgula ou ponto e recusa valores inválidos',()=>{
  assert.equal(M.lerPeso('12,5'),12.5);
  assert.equal(M.lerPeso('7.250'),7.25);
  for(const x of ['','0','-5','abc','12500','151','1,2,3','12 kg']) assert.equal(M.lerPeso(x),null,x);
});
test('etapas, velocidade e percentual',()=>{
  const r=M.calcular(12,'sgf',100,4); // 1100 mL/dia
  assert.deepEqual([r.porEtapa,r.horas,r.taxa,r.dia,r.nacl],[275,6,45.8,1100,0]);
  assert.equal(M.calcular(10,'sf',50,1).dia,500);
});
test('SG 5% + NaCl 20% mantém o volume total e sódio perto do isotônico',()=>{
  for(let kg=3.5;kg<=80;kg+=0.5) for(const n of [1,2,3,4]){
    const r=M.calcular(kg,'sgnacl',100,n);
    assert.equal(r.base+r.nacl,r.porEtapa);
    assert.ok(r.sodio>=125 && r.sodio<=140,kg+' kg / '+n+' etapas: '+r.sodio);
  }
});
test('alerta para possível recém-nascido',()=>{
  for(const [kg,i] of [[3,''],[4,'20 dias'],[4,'RN'],[4,'28d']]) assert.equal(M.possivelNeonato(kg,i),true,i);
  for(const [kg,i] of [[4,'45 dias'],[5,'2 meses e 10 dias'],[12,'2 anos'],[12,'']]) assert.equal(M.possivelNeonato(kg,i),false,i);
});

test('KCl da manutenção: 2 mEq/100 mL dentro do volume total',()=>{
  const r=M.calcular(12,'sgnacl',100,4,'19');
  assert.deepEqual([r.porEtapa,r.base,r.nacl,r.kml,r.taxa],[275,262.4,10.5,2.1,45.8]);
  for(let kg=3.5;kg<=90;kg+=0.5) for(const n of [1,2,3,4]) for(const [k,m] of [['19',2.56],['10',1.34]]) for(const t of ['sgnacl','sgf','sf','sg']) for(const pc of [100,80,70,50]){
    const x=M.calcular(kg,t,pc,n,k);
    assert.ok(Math.abs(x.base+x.nacl+x.kml-x.porEtapa)<1e-9);
    assert.ok(Math.abs(x.kml*m/x.porEtapa*1000-20)<3,kg+' '+n+' '+pc);
  }
  assert.equal(M.calcular(12,'sgnacl',100,4,'').kml,0);
});
test('manutenção personalizada: fecha o volume, recalcula e recusa o que não cabe',()=>{
  const r=M.calcular(12,'sgnacl',100,4,'19'), p=M.personalizar(r,{vol:'300',nacl:'12',kml:'1,5',h:'5'});
  assert.deepEqual([p.base,p.taxa,p.dia],[286.5,60,1200]);
  assert.equal(M.personalizar(r,{vol:'300',nacl:'0',kml:'0',h:'6'}).k,null);
  for(const x of [{vol:'',nacl:'0',kml:'0',h:'6'},{vol:'300',nacl:'0',kml:'0',h:'7'},{vol:'20',nacl:'15',kml:'5',h:'6'}]) assert.ok(M.personalizar(r,x).erro);
});
test('personalizado com KCl exige a ampola',()=>{
  const r=M.calcular(12,Object.keys(M.SOROS||{sgnacl:1})[0]||'sgnacl',100,4,'');
  assert.match(M.personalizar(r,{vol:'275',nacl:'0',kml:'2',h:'6'}).erro,/ampola/);
});
test('recém-nascido pela idade; o peso só decide sem idade',()=>{
  for(const [kg,i,e] of [[4,'2 semanas',true],[3.2,'2 meses',false],[3.2,'',true],[3.3,'5 semanas',false]]) assert.equal(M.possivelNeonato(kg,i),e,i);
});
test('SG 5% + NaCl 20%: sódio por litro estável também na criança pequena',()=>{
  for(let kg=2;kg<=90;kg+=0.1) for(const n of [1,2,3,4]) for(const pc of [100,80,70,50]){
    const r=M.calcular(Number(kg.toFixed(1)),'sgnacl',pc,n,'19'); assert.ok(r.sodio>125&&r.sodio<138,kg+' kg '+pc+'% '+n+': '+r.sodio);
  }
});
test('recém-nascido escrito de formas diferentes',()=>{
  for(const t of ['10 dias','0 meses e 10 dias','0 anos 0 meses 10 dias','0 meses','RN','2 semanas','28 dias'])assert.ok(M.possivelNeonato(3,t),t);
  for(const t of ['10 meses','1 mês e 5 dias','20 anos','2 anos','0,5 ano','30 dias','6 semanas'])assert.ok(!M.possivelNeonato(3,t),t);
});
