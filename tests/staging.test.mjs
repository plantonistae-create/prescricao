import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = file => fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const html = read('staging.html');
const bic = read('staging/bic-presets.js');

test('staging: scripts íntegros e isolados da produção (que usa app/)',()=>{
  for(const f of ['paciente','manutencao-pediatrica','kcl','bic-presets','bolus-diluicao','documentos','internacao']){
    assert.ok(html.includes('src="./staging/'+f+'.js"'));
    assert.doesNotThrow(()=>new vm.Script(read('staging/'+f+'.js')));
  }
  for(const tag of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))
    if(tag[1].trim()) assert.doesNotThrow(()=>new vm.Script(tag[1]));
  assert.ok(!html.includes('src="./bic-presets.js"'));
  assert.ok(!read('index.html').includes('staging/'),'produção não carrega nada do staging');
});

test('staging: toda medicação principal aparece em algum grupo',()=>{
  const lib=vm.runInNewContext('('+html.match(/const MED_LIBRARY = (\[[\s\S]*?\n\]);/)[1]+')');
  const grupos=vm.runInNewContext('('+html.match(/const GRUPOS_MED = (\[[\s\S]*?\n\]);/)[1]+')');
  const achados=grupos.flatMap(g=>g[1]||[]).map(n=>lib.find(m=>m.name===n)||lib.find(m=>m.name.startsWith(n)));
  assert.ok(achados.every(Boolean));
  for(const m of lib.filter(m=>m.principal)) assert.ok(achados.includes(m),m.name);
});

function mockBIC(){
  const byId={},handlers={},meds=[];
  const el=(id,value='')=>({id,value,textContent:'',innerHTML:'',style:{},
    focus(){},addEventListener(kind,fn){handlers[id+':'+kind]=fn;}});
  for(const id of ['Medicamento','Apresentacao','OutraBox','OutraQtd','OutraMl','PreparoBox','Concentracao',
    'Ampolas','Diluente','SoroBox','Soro','Resultado','PesoBox','Peso','DoseRotulo','Dose','Velocidade','Adicionar','Mensagem'])
    byId['bic'+id]=el('bic'+id);
  byId.bicMedicamento.value='midazolam';
  byId.bicForm=el('bicForm');
  const ids=['bicMedicamento','bicApresentacao','bicOutraQtd','bicOutraMl','bicOutraBox','bicPreparoBox','bicConcentracao','bicAmpolas','bicAmpolasBox','bicMl','bicVolume','bicVolumeBox','bicEntrando','bicReferencia','bicDiluente','bicSoro','bicSoroBox','bicResultado','bicPeso','bicPesoBox','bicDose','bicDoseRotulo','bicVelocidade','bicAdicionar','bicMensagem'];
  // os campos só existem depois que o formulário é montado
  Object.defineProperty(byId.bicForm,'innerHTML',{set(){for(const id of ids)byId[id]={style:{},...el(id,id==='bicMedicamento'?'midazolam':'')};}});
  delete byId.bicMedicamento;
  const document={readyState:'complete',getElementById(id){return byId[id];}};
  const PacienteCalculo={ligarPeso(){}};
  const addMed=(name,dose,via,dil)=>meds.push({name,dose,via,dil});
  vm.runInNewContext(bic,{document,meds,addMed,PacienteCalculo,renderMeds:()=>{}});
  return {byId,handlers,meds};
}

test('seis preparos BIC produzem concentração, volume final, EV e mL/h corretos',()=>{
  const {byId,handlers,meds}=mockBIC();
  const esperado=[
    ['midazolam','0,8 mg/mL',250],
    ['midazolam','1 mg/mL',100],
    ['midazolam','2 mg/mL',100],
    ['fentanil','5 mcg/mL',500],
    ['fentanil','8 mcg/mL',250],
    ['fentanil','10 mcg/mL',200]
  ];
  for(let c=0;c<esperado.length;c++){
    const [type,conc,volume]=esperado[c];
    byId.bicMedicamento.value=type;
    handlers['bicMedicamento:change']();
    byId.bicApresentacao.value=type==='midazolam'?'1':'2'; // ampola de 10 mL
    handlers['bicApresentacao:change']();
    byId.bicConcentracao.value=String(c%3);
    handlers['bicConcentracao:change']();
    byId.bicVelocidade.value='1,5';
    handlers['bicAdicionar:click']();
    const item=meds.at(-1);
    assert.equal(item.via,'EV');
    assert.ok(item.dose.includes(conc));
    assert.ok(item.dose.includes('volume final '+volume+' mL'));
    assert.equal(item.aprazoTexto,'BIC contínua — 1,5 mL/h');
  }
  assert.equal(meds.length,6);
  for(const invalid of ['', '0','-1','abc','1.2.3']){
    byId.bicVelocidade.value=invalid;
    handlers['bicAdicionar:click']();
  }
  assert.equal(meds.length,6,'sem prescrição quando velocidade é inválida');
});

function preencher({byId,handlers},campos){
  for(const [id,valor] of campos){
    byId[id].value=valor;
    (handlers[id+':change']||handlers[id+':input'])();
  }
}

test('BIC: ampola escolhida define a concentração e exige seleção explícita',()=>{
  const bicMock=mockBIC(),{byId,handlers,meds}=bicMock;
  preencher(bicMock,[['bicVelocidade','2']]);
  handlers['bicAdicionar:click']();
  assert.equal(meds.length,0,'sem ampola selecionada não prescreve');
  preencher(bicMock,[['bicApresentacao','0'],['bicAmpolas','1'],['bicSoro','12'],['bicVelocidade','2']]);
  handlers['bicAdicionar:click']();
  assert.match(meds[0].dose,/^1 mg\/mL; preparo: 1 ampola de 3 mL \(15 mg\/3 mL\) \+ 12 mL de SF 0,9% \(volume final 15 mL\)$/);
  preencher(bicMock,[['bicApresentacao','outra'],['bicOutraQtd','100'],['bicOutraMl','20'],['bicAmpolas','1'],['bicSoro','80'],['bicVelocidade','2']]);
  handlers['bicAdicionar:click']();
  assert.match(meds[1].dose,/^1 mg\/mL/);
});

test('BIC: dose por peso calcula mL/h e a conta inversa confere',()=>{
  const bicMock=mockBIC(),{byId,handlers,meds}=bicMock;
  // 4 ampolas de 4 mg em 250 mL = 64 mcg/mL; 0,1 mcg/kg/min em 70 kg = 420 mcg/h = 6,56 mL/h
  preencher(bicMock,[['bicMedicamento','noradrenalina'],['bicApresentacao','0'],['bicAmpolas','4'],['bicSoro','234'],['bicDose','0,1']]);
  assert.equal(byId.bicVelocidade.value,'','sem peso não calcula');
  preencher(bicMock,[['bicPeso','70']]);
  assert.equal(byId.bicVelocidade.value,'6,6');
  handlers['bicAdicionar:click']();
  assert.match(meds[0].dose,/^64 mcg\/mL.*SG 5%/);
  assert.match(meds[0].obs,/Dose: 0,101 mcg\/kg\/min \(70 kg\)/);
  // velocidade digitada não pode ser arredondada na prescrição
  preencher(bicMock,[['bicVelocidade','100,25']]);
  handlers['bicAdicionar:click']();
  assert.equal(meds[1].aprazoTexto,'BIC contínua — 100,25 mL/h');
  // trocar de medicação apaga dose e velocidade
  preencher(bicMock,[['bicDose','0,2'],['bicMedicamento','dobutamina']]);
  assert.equal(byId.bicVelocidade.value,''); assert.equal(byId.bicDose.value,'');
});

test('BIC: contas de referência em cada tipo de unidade',()=>{
  const window={};
  vm.runInNewContext(bic,{window,document:{readyState:'loading',addEventListener(){}}});
  const {DROGAS:D,calcularPreparo,taxaDaDose}=window.CalculoBIC;
  for(const [droga,i,n,soro,dose,kg,conc,taxa] of [
    ['dobutamina',0,1,230,5,70,1,21],        // 250 mg/250 mL: 350 mcg/min = 21 mL/h
    ['dopamina',0,5,200,5,60,1,18],          // 250 mg/250 mL
    ['nitroglicerina',1,1,240,10,null,.2,3], // 10 mcg/min = 0,6 mg/h
    ['amiodarona',0,6,232,1,null,3.6,16.7],  // 900 mg/250 mL: 60 mg/h
    ['insulina',0,1,99,.1,70,1,7],           // 100 UI/100 mL
    ['propofol',0,1,0,3,70,10,21],
    ['fentanil',2,1,40,1,50,10,5],
    ['dexmedetomidina',0,1,48,.5,80,4,10]
  ]){
    const p=calcularPreparo(D[droga].apres[i],n,soro);
    assert.ok(Math.abs(p.concentracao-conc)<1e-9,droga+' concentração');
    assert.equal(taxaDaDose(D[droga],p.concentracao,dose,kg),taxa,droga+' mL/h');
  }
});

test('biblioteca não traz midazolam 15 mg/mL',()=>{
  for(const f of ['staging.html']){
    const t=read(f);
    assert.ok(!t.includes('Midazolam 15mg/mL'));
    for(const n of ['15mg/3mL (5mg/mL)','50mg/10mL (5mg/mL)','5mg/5mL (1mg/mL)']) assert.ok(t.includes('Midazolam '+n));
  }
});


test('internação: opções de medicação existem na biblioteca e nos dados da bomba',()=>{
  const lib=vm.runInNewContext('('+html.match(/const MED_LIBRARY = (\[[\s\S]*?\n\]);/)[1]+')').map(m=>m.name);
  const js=read('staging/internacao.js');
  const nomes=[...js.matchAll(/ med\('[^']+','([^']+)'/g)].map(m=>m[1]);
  nomes.push(...[...js.matchAll(/uso\('([^']+)'/g)].map(m=>m[1]));
  assert.ok(nomes.length>=29);
  for(const n of nomes) assert.ok(lib.includes(n),n);
});

test('BIC: solução padrão se adapta à ampola do serviço e mostra a dose pelo peso',()=>{
  const m=mockBIC(),{byId,handlers,meds}=m;
  // 200 mg em 250 mL: 4 ampolas de 10 mL, ou 40 mL das ampolas de 3 mL
  preencher(m,[['bicPeso','70'],['bicMedicamento','midazolam'],['bicApresentacao','1'],['bicConcentracao','0']]);
  assert.equal(byId.bicAmpolas.value,'4'); assert.equal(byId.bicMl.value,'40'); assert.equal(byId.bicSoro.value,'210');
  preencher(m,[['bicApresentacao','0'],['bicConcentracao','0']]);
  assert.equal(byId.bicMl.value,'40'); assert.equal(byId.bicAmpolas.value,'13,333'); assert.equal(byId.bicSoro.value,'210');
  assert.match(byId.bicResultado.textContent,/0,8 mg\/mL[\s\S]*abrir 14 e aspirar 40 mL/);
  // 5 mL/h × 0,8 mg/mL = 4 mg/h ÷ 70 kg = 0,0571 mg/kg/h = 0,952 mcg/kg/min
  preencher(m,[['bicVelocidade','5']]);
  assert.doesNotMatch(byId.bicReferencia.textContent,/usual|[Ff]onte/);
  assert.match(byId.bicEntrando.innerHTML,/0,0571<\/b> mg\/kg\/h/); assert.match(byId.bicEntrando.innerHTML,/0,952<\/b> mcg\/kg\/min/);
  handlers['bicAdicionar:click']();
  assert.match(meds[0].dose,/40 mL, de 14 ampolas de 3 mL \(15 mg\/3 mL\) \+ 210 mL de SF 0,9% \(volume final 250 mL\)/);
  assert.match(meds[0].obs,/0,0571 mg\/kg\/h = 0,952 mcg\/kg\/min \(70 kg\)/);
  // mudar as ampolas mantém o volume final
  preencher(m,[['bicAmpolas','13']]);
  assert.equal(byId.bicMl.value,'39'); assert.equal(byId.bicSoro.value,'211');
  // medicação maior que o volume final não prescreve
  preencher(m,[['bicVolume','30'],['bicVelocidade','5']]); handlers['bicAdicionar:click']();
  assert.equal(meds.length,1); assert.match(byId.bicResultado.textContent,/passa do volume final/);
});

test('BIC: toda solução padrão respeita quantidade, volume final e limites de concentração',()=>{
  const window={};
  vm.runInNewContext(bic,{window,document:{readyState:'loading',addEventListener(){}}});
  const {DROGAS,solucoes,calcularPreparo}=window.CalculoBIC;
  for(const [k,c] of Object.entries(DROGAS)){
    assert.ok(c.apres.some(a=>solucoes(c,a).length),k+' sem solução');
    for(const a of c.apres) for(const x of solucoes(c,a)){
      const p=calcularPreparo(a,x.n,x.soro);
      if(!x.s.puro){ assert.ok(Math.abs(p.quantidade-x.s.qtd)<1e-6,k); assert.ok(Math.abs(p.volume-x.s.vf)<1e-6,k); }
      assert.ok(!c.maxC||p.concentracao<=c.maxC*1.001,k+' acima do máximo');
      assert.ok(!c.minC||p.concentracao>=c.minC*.999,k+' abaixo do mínimo');
      assert.ok(x.s.fonte,k+' sem fonte');
    }
  }
  // ampola concentrada de esmolol nunca aparece sem diluir
  assert.ok(solucoes(DROGAS.esmolol,DROGAS.esmolol.apres[1]).every(x=>!x.s.puro));
  for(const [k,conc,dose,kg,taxa] of [['vasopressina',1,.03,null,1.8],['magnesio',.01,1,null,100],['octreotida',500/60,50,null,6],
    ['heparina',100,18,70,12.6],['omeprazol',.4,8,null,20],['atracurio',.5,12,70,100.8],['rocuronio',2,.5,70,17.5],['lidocaina',8,1,null,7.5]])
    assert.equal(window.CalculoBIC.taxaDaDose(DROGAS[k],conc,dose,kg),taxa,k);
});

test('staging: rascunho guarda a escala de insulina e o Word assina toda página da prescrição',()=>{
  assert.match(html,/insulinaEscala: JSON\.parse/); assert.match(html,/if\(Array\.isArray\(s\.insulinaEscala\)\)/);
  const w=read('staging/prescription-word.js');
  assert.ok(html.includes('src="./staging/prescription-word.js"'));
  assert.match(w,/secao\('rId2'\)/); assert.match(w,/secao\('rId3'\)/); assert.doesNotMatch(w,/titlePg|qtdItens>28/);
});
