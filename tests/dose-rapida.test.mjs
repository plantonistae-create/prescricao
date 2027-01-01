import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ler=f=>fs.readFileSync(new URL('../staging/'+f,import.meta.url),'utf8');
const window={}, sb={window,document:{readyState:'loading',addEventListener(){},querySelector:()=>null,getElementById:()=>null},meds:[],renderMeds(){},escapeHtml:String,PacienteCalculo:{avisar(){}}};
window.PacienteCalculo=sb.PacienteCalculo;
vm.createContext(sb); vm.runInContext(ler('bolus-diluicao.js'),sb); vm.runInContext(ler('dose-rapida.js'),sb);
const R=window.DoseRapida;
const nova=(name,extra)=>{const m={id:'m1',name,dose:'1 ampola',via:'EV',dil:'',useDil:false,...extra};sb.meds.length=0;sb.meds.push(m);return m;};

test('concentração lida do nome',()=>{
  for(const [n,c,u] of [['Morfina 10mg/mL',10,'mg'],['Diclofenaco 75mg/3mL',25,'mg'],['Midazolam 15mg/3mL (5mg/mL) — ampola 3mL',5,'mg'],['Fentanila 0,05mg/mL',50,'mcg'],['Nistatina 100.000UI/mL susp.',100000,'UI'],['Sulfato de Magnésio 50%',.5,'g'],['Lidocaína 2% sem vasoconstritor injetável',20,'mg']]){
    const k=R.concentracao(n); assert.ok(Math.abs(k.c-c)<1e-9,n); assert.equal(k.u,u,n);
  }
  for(const n of ['Cetoprofeno 100mg','Insulina Regular (humana) 100UI/mL','Midazolam — BIC 1mg/mL','Salbutamol 100mcg/jato (spray)','Escopolamina 20mg + Dipirona 2.500mg/5mL','Eritromicina 250mg/mL susp.','Aciclovir 50mg/g creme']) assert.equal(R.concentracao(n),null,n);
});
test('mg vira mL e mL vira mg',()=>{
  const m=nova('Dipirona 500mg/mL'); R.digitar('m1','750'); assert.equal(m.dose,'750 mg (1,5 mL)');
  R.trocar('m1','mL'); assert.equal(m.dq.v,'1,5'); R.digitar('m1','2'); assert.equal(m.dose,'1000 mg (2 mL)');
  R.digitar('m1',''); assert.equal(m.dose,'1 ampola');
});
test('diluição com concentração: o mL é o da mistura',()=>{
  const m=nova('Morfina 10mg/mL',{dil:'diluir 1 ampola em 9mL AD (1mg/mL), lento'}); R.digitar('m1','4'); assert.equal(m.dose,'4 mg (0,4 mL)');
  m.useDil=true; R.revisar(m,'useDil'); assert.equal(m.dose,'4 mg (4 mL da solução diluída)');
  m.dil='diluir 1 ampola em 100mL SF'; R.revisar(m,'dil'); assert.equal(m.dose,'4 mg (0,4 mL)');
});
test('dose à mão tira a conta e mudar a concentração refaz o mL',()=>{
  const m=nova('Bromoprida 5mg/mL'); R.digitar('m1','10'); m.name='Bromoprida 2mg/mL'; R.revisar(m,'name'); assert.equal(m.dose,'10 mg (5 mL)');
  m.dose='meia ampola'; R.revisar(m,'dose'); assert.equal(m.dq,undefined); assert.equal(m.dose,'meia ampola');
});
