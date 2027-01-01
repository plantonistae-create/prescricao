import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('staging.html');

function carregar(data='31/12/2026'){
  const no=()=>({value:'',textContent:'',innerHTML:'',classList:{contains:()=>true},appendChild(){},addEventListener(){},querySelector:()=>({outerHTML:''}),remove(){}});
  const campos={pDate:{...no(),value:data}};
  const document={baseURI:'https://exemplo.test/',head:no(),body:no(),createElement:no,querySelectorAll:()=>[],getElementById:id=>campos[id]??=no()};
  const ctx={document,URL,meds:[],solutions:[],escapeHtml:s=>s,hojeBR:()=>data,renderMeds(){},renderSolutions(){},atualizarPreview(){},montarFichaGIF(){},temCeftriaxona:()=>false};
  ctx.window=ctx; vm.runInNewContext(read('staging/documentos.js'),ctx);
  return {ctx,campos,D:ctx.Documentos};
}

test('controlados da biblioteca vão para o receituário; os demais não',()=>{
  const {D}=carregar();
  const lib=vm.runInNewContext('('+html.match(/const MED_LIBRARY = (\[[\s\S]*?\n\]);/)[1]+')').map(m=>m.name);
  const sai=lib.filter(D.controlado);
  for(const n of ['Clonazepam','Diazepam','Morfina','Haloperidol','Midazolam','Fentanila','Fenobarbital','Tramadol','Petidina','Suxamet','Fenito','Ácido Valpr'])
    assert.ok(sai.some(x=>x.startsWith(n)),n);
  for(const n of sai) assert.doesNotMatch(n,/Dipirona|Prometazina|Ceftriaxona|Adrenalina|Norepinefrina|Metoclopramida|Furosemida|Insulina/);
  for(const n of ['Cetamina — BIC','Propofol — BIC','Etomidato 20mg','Rocurônio 50mg']) assert.ok(D.controlado(n),n);
});

test('marcação manual vence a regra automática',()=>{
  const {D}=carregar();
  assert.equal(D.vaiNaReceita({name:'Morfina',receita:false}),false);
  assert.equal(D.vaiNaReceita({name:'Dipirona',receita:true}),true);
});

test('antibiótico conta D1, D2... pela data, inclusive na virada do ano',()=>{
  const {D,campos}=carregar();
  const m={name:'Ceftriaxona 1g',via:'EV',atbDias:'7'};
  assert.equal(D.textoDia(m),'D1 de 7 dias');
  campos.pDate.value='03/01/2027'; assert.equal(D.textoDia(m),'D4 de 7 dias');
  campos.pDate.value='30/12/2026'; assert.equal(D.textoDia(m),'D1 de 7 dias','data anterior reinicia');
  assert.equal(D.textoDia({name:'Metronidazol 100mg/g creme vaginal',via:'Tópica'}),'');
  assert.equal(D.textoDia({name:'Penicilina Benzatina 1.200.000UI',via:'IM'}),'');
});

test('posologia da ceftriaxona sai da dose e do aprazamento',()=>{
  const {D,ctx}=carregar();
  const ler=(dose,aprazo)=>{ctx.meds.splice(0,9,{id:'a',name:'Ceftriaxona 1g',via:'EV',dose,aprazo});const c=D.ceftriaxona();return [c.g,c.h];};
  assert.deepEqual(ler('1g de 12/12h','AGORA'),['1',12]);
  assert.deepEqual(ler('2g 1x ao dia','AGORA'),['2',24]);
  assert.deepEqual(ler('750mg','1x ao dia'),['0,75',24]);
  assert.deepEqual(ler('1.000 mg','12/12h'),['1',12]);
});

test('ficha GIF preenche só nome e idade',()=>{
  const ids=[...html.matchAll(/id="(gif_[^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids,['gif_nome','gif_idade']);
  assert.match(html,/DATA:____\/____\/____/);
  assert.match(html,/\(&nbsp;&nbsp;\) 1º Ceftriaxona 1g, EV, de 12\/12h por _______ dias/);
  assert.ok(!read('index.html').includes('documentos.js'));
});
test('ceftriaxona sem dose não inventa gramas',()=>{
  const {D,ctx}=carregar();
  const ler=dose=>{ctx.meds.splice(0,9,{id:'a',name:'Ceftriaxona 1g',via:'EV',dose,aprazo:'12/12h'});return D.ceftriaxona().g;};
  assert.deepEqual(['','50 mg/kg','1 frasco-ampola','2 frascos','800 mg'].map(ler),['','','1','2','0,8']);
});
