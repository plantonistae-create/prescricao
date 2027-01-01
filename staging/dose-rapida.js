/* Dose da medicação isolada em mg ou mL, com a conversão feita na hora.
   A concentração vem do nome (ex.: 10mg/mL). Com a diluição escrita e a concentração da mistura
   entre parênteses (ex.: "(1mg/mL)"), o mL passa a ser o da mistura, e a folha diz isso. */
(function(){
  'use strict';
  const n=t=>{t=String(t).trim();if(/^\d{1,3}(\.\d{3})+$/.test(t)&&!/^0/.test(t))t=t.replace(/\./g,'');return Number(t.replace(',','.'));};
  // {u:'mg', c: quantidade por mL, amp: quantidade na ampola (quando o nome diz)}
  function concentracao(nome){
    const s=String(nome||'');
    // eritromicina: 250mg/mL no cadastro não bate com a suspensão usual; sulfato ferroso: o nome traz o sal, não o ferro
    if(/ — BIC|insulina|jato|spray| \+ |eritromicina|sulfato ferroso/i.test(s))return null;
    const p=s.match(/(sulfato de magn[ée]sio|glu?i?conato de c[áa]lcio|glicose|lidoca[íi]na)[^\d]*([\d,]+)\s*%/i);
    if(p)return /lidoca/i.test(p[1])?{u:'mg',c:n(p[2])*10}:{u:'g',c:n(p[2])/100};
    const m=s.match(/([\d.,]+)\s*(mg|mcg|UI)\s*\/\s*([\d,]*)\s*mL/i); if(!m)return null;
    const q=n(m[1]), ml=m[3]?n(m[3]):1; if(!(q>0&&ml>0))return null;
    const amp=m[3]?q:null, r={u:/^ui$/i.test(m[2])?'UI':m[2].toLowerCase(),c:q/ml,amp};
    return r.u==='mg'&&r.c<0.1?{u:'mcg',c:r.c*1000,amp:amp&&amp*1000}:r;
  }
  // concentração da mistura escrita na diluição, na mesma unidade da medicação
  function daMistura(m,k){
    if(!m.useDil||!m.dil)return null;
    const l=[...String(m.dil).matchAll(/\(\s*([\d.,]+)\s*(mg|mcg|UI)\s*\/\s*mL\s*\)/gi)].pop(); if(!l)return null;
    const u=/^ui$/i.test(l[2])?'UI':l[2].toLowerCase(); let c=n(l[1]);
    if(u!==k.u){if(u==='mg'&&k.u==='mcg')c*=1000;else if(u==='mcg'&&k.u==='mg')c/=1000;else return null;}
    return c>0?c:null;
  }
  const U=()=>window.BolusDiluicao.util;
  const base=m=>{const k=m.prep?null:concentracao(m.name); if(!k)return null; const mix=daMistura(m,k); return {...k,mix,cv:mix||k.c};};
  const texto=(k,q)=>U().fmt(q)+' '+k.u+' ('+U().fml(q/k.cv)+' mL'+(k.mix?' da solução diluída':'')+')';
  const campo=x=>String(Number(x<1?x.toPrecision(4):x.toFixed(3))).replace('.',',');
  const pequena=(k,q)=>U().fml(q/k.cv)==='0';
  function resultado(m){
    const k=base(m),d=m.dq; if(!k||!d)return '';
    if(!d.q)return d.v?'Digite só o número, como 4 ou 2,5.':'';
    if(pequena(k,d.q))return 'Dose pequena demais para medir neste volume.';
    const vol=U().fml(d.q/k.cv)+' mL'+(k.mix?' da solução diluída':'');
    const amp=k.amp||Object.values(window.BolusDiluicao.D).filter(x=>x.u===k.u&&x.re.test(m.name)).flatMap(x=>x.ap.filter(a=>Math.abs(a.qtd/a.ml-k.c)<1e-9)).map(a=>a.qtd)[0];
    return '= '+(d.un==='mL'?U().fmt(d.q)+' '+k.u+(k.mix?' (volume da solução diluída)':''):vol)+(k.mix&&amp&&d.q>amp+1e-9?'. Passa de 1 ampola: ajuste a diluição':'');
  }
  function html(m){
    const k=base(m); if(!k)return '';
    const d=m.dq||{v:'',un:k.u};
    return '<div class="dose-rapida"><label for="dq_'+m.id+'">Dose em '+k.u+' ou mL</label><input id="dq_'+m.id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="Ex: '+(k.u==='g'?'1':campo(Math.max(k.c,1)))+'" value="'+escapeHtml(d.v)+'" oninput="DoseRapida.digitar(\''+m.id+'\',this.value)">'+
      '<select aria-label="Medida da dose" onchange="DoseRapida.trocar(\''+m.id+'\',this.value)">'+[k.u,'mL'].map(u=>'<option'+(u===d.un?' selected':'')+'>'+u+'</option>').join('')+'</select>'+
      '<span id="dqr_'+m.id+'" aria-live="polite">'+escapeHtml(resultado(m))+'</span></div>';
  }
  const achar=id=>meds.find(x=>x.id===id);
  function aplicar(m){
    const k=base(m),d=m.dq;
    m.dose=d.q&&!pequena(k,d.q)?texto(k,d.q):d.v?'':d.antes;
  }
  function digitar(id,v){
    const m=achar(id),k=m&&base(m); if(!k)return;
    const d=m.dq=m.dq||{un:k.u,antes:m.dose}; d.v=v.trim(); d.u=k.u;
    const x=window.BolusDiluicao.num(d.v); d.q=x?(d.un==='mL'?Number((x*k.cv).toFixed(6)):x):null;
    aplicar(m);
    const linha=document.querySelector('.med-row[data-id="'+id+'"]'), i=linha?.querySelector('.med-grid input'); if(i)i.value=m.dose;
    const r=document.getElementById('dqr_'+id); if(r)r.textContent=resultado(m);
  }
  // a quantidade de droga não muda ao trocar a medida: só o número é convertido
  function trocar(id,un){
    const m=achar(id),k=m&&base(m); if(!k)return;
    const d=m.dq=m.dq||{v:'',q:null,u:k.u,antes:m.dose}; d.un=un;
    if(d.q)d.v=campo(un==='mL'?d.q/k.cv:d.q);
    renderMeds(); document.getElementById('dq_'+id)?.focus();
  }
  /* Chamado quando a medicação é editada. Texto da dose escrito à mão vale mais que a conta;
     mudou a concentração ou a diluição, o mL é refeito. */
  function revisar(m,campoMudou){
    if(!m.dq)return;
    if(campoMudou==='dose'){delete m.dq;renderMeds();return;}
    if(!['name','dil','useDil','via'].includes(campoMudou))return;
    const k=base(m), era=m.dose;
    if(!k||k.u!==m.dq.u){
      m.dose=m.dq.q?U().fmt(m.dq.q)+' '+m.dq.u:m.dq.antes; delete m.dq; renderMeds();
      if(m.dose!==era)PacienteCalculo.avisar('A medicação mudou: confira a dose.');
      return;
    }
    if(m.dq.q&&m.dq.un==='mL')m.dq.v=campo(m.dq.q/k.cv);
    aplicar(m); renderMeds();
    if(m.dose!==era)PacienteCalculo.avisar('O volume da dose foi recalculado.');
  }
  window.DoseRapida={concentracao,html,digitar,trocar,revisar};
})();
