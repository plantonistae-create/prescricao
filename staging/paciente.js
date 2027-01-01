/* Peso e idade do paciente compartilhados pelos cálculos (manutenção, BIC e preparo). */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const ligados=[]; // campos de peso dos cálculos, espelhados com #pPeso
  let nomeAnterior=($('pName')?.value||'').trim();

  function propagar(origem){
    ligados.forEach(el=>{
      if(el===origem||el.value===$('pPeso').value)return;
      el.value=$('pPeso').value;
      // sem bubbles: não volta para o rascunho nem para #pPeso
      el.dispatchEvent(new Event('input'));
    });
  }
  function ligarPeso(id,raiz){
    const el=(raiz||document).querySelector('#'+id);
    ligados.push(el);
    el.value=$('pPeso').value;
    if(el.isConnected)el.dispatchEvent(new Event('input'));
    el.addEventListener('input',()=>{
      if($('pPeso').value===el.value)return;
      $('pPeso').value=el.value; propagar(el);
    });
  }
  // Idade digitada, em anos; null quando não dá para reconhecer.
  function idade(){
    const t=($('pAge').value||'').toLowerCase().trim();
    if(/^rn\b|rec[eé]m/.test(t))return 0;
    const v=u=>{const m=t.match(new RegExp('(\\d+(?:[.,]\\d+)?)\\s*(?:'+u+')(?![a-zà-ú])'));return m?Number(m[1].replace(',','.')):null;};
    const a=v('anos?|a'),m=v('m[eê]s|meses|m'),s=v('semanas?|sem'),d=v('dias?|d');
    let r=null;
    if(a!==null||m!==null||s!==null||d!==null)r=(a||0)+(m||0)/12+(s||0)*7/365+(d||0)/365;
    else if(/^\d+(?:[.,]\d+)?$/.test(t))r=Number(t.replace(',','.'));
    return r!==null&&r<=130?r:null;
  }
  // Menor de 18 anos; sem idade reconhecida, adulto (a revisão avisa).
  const crianca=()=>{const i=idade();return i!==null&&i<18;};
  // completar o nome ou trocar até 2 letras é correção; o resto é outro paciente
  function mesmoNome(a,b){
    const n=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
    a=n(a);b=n(b); if(!a||!b)return false;
    if(a===b||a.startsWith(b+' ')||b.startsWith(a+' '))return true;
    if(Math.min(a.length,b.length)<6)return false;
    let l=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){const c=[i];for(let k=1;k<=b.length;k++)c[k]=Math.min(l[k]+1,c[k-1]+1,l[k-1]+(a[i-1]===b[k-1]?0:1));l=c;}
    return l[b.length]<=2;
  }
  let timer;
  function avisar(texto){
    let el=$('calcAviso');
    if(!el){el=document.createElement('div');el.id='calcAviso';el.className='no-print';el.setAttribute('role','status');document.body.appendChild(el);}
    el.textContent=texto; el.classList.add('visivel');
    clearTimeout(timer); timer=setTimeout(()=>el.classList.remove('visivel'),4000);
  }
  $('pPeso').addEventListener('input',()=>propagar());
  $('pAge').addEventListener('change',()=>{
    const todas=meds.concat(...solutions.map(s=>s.meds||[]));
    if(crianca()&&todas.some(m=>m.padrao&&m.dose===m.padrao&&/\d/.test(m.dose)))avisar('Há dose padrão de adulto na lista. Confira as doses da criança.');
  });
  $('pName').addEventListener('change',()=>{
    const nome=$('pName').value.trim();
    // outro paciente: não reaproveitar o peso. Correção de escrita mantém.
    if(nomeAnterior&&nome!==nomeAnterior&&$('pPeso').value){
      if(mesmoNome(nomeAnterior,nome))avisar('Nome corrigido: peso mantido.');
      else{$('pPeso').value='';propagar();$('pPeso').dispatchEvent(new Event('input',{bubbles:true}));avisar('Nome alterado: informe o peso de novo.');}
    }
    nomeAnterior=nome;
  });
  window.PacienteCalculo={idade,ligarPeso,crianca,avisar};
})();
