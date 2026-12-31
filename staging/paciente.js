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
  // Menor de 18 anos pela idade digitada; sem idade reconhecida, adulto.
  function crianca(){
    const t=($('pAge').value||'').toLowerCase().trim();
    if(/^rn\b|rec[eé]m/.test(t))return true;
    const anos=t.match(/(\d+)\s*(?:anos?|a\b)/);
    if(anos)return Number(anos[1])<18;
    if(/\d+\s*(?:m[eê]s|meses|m\b|dias?|d\b)/.test(t))return true;
    return /^\d+$/.test(t)&&Number(t)<18;
  }
  let timer;
  function avisar(texto){
    let el=$('calcAviso');
    if(!el){el=document.createElement('div');el.id='calcAviso';el.className='no-print';el.setAttribute('role','status');document.body.appendChild(el);}
    el.textContent=texto; el.classList.add('visivel');
    clearTimeout(timer); timer=setTimeout(()=>el.classList.remove('visivel'),4000);
  }
  $('pPeso').addEventListener('input',()=>propagar());
  $('pName').addEventListener('change',()=>{
    const nome=$('pName').value.trim();
    // outro paciente: não reaproveitar o peso
    if(nomeAnterior&&nome!==nomeAnterior&&$('pPeso').value){
      $('pPeso').value=''; propagar(); avisar('Nome alterado: informe o peso de novo.');
    }
    nomeAnterior=nome;
  });
  window.PacienteCalculo={ligarPeso,crianca,avisar};
})();
