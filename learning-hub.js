(() => {
'use strict';
const $ = (s,root=document) => root.querySelector(s);
const $$ = (s,root=document) => [...root.querySelectorAll(s)];
// Lab navigation
function openLab(name){
  $$('.lab-tab').forEach(tab=>{const active=tab.dataset.lab===name;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));});
  $$('.lab-panel').forEach(panel=>{const active=panel.id==='lab-'+name;panel.hidden=!active;panel.classList.toggle('active',active);});
}
$$('.lab-tab').forEach(tab=>tab.addEventListener('click',()=>openLab(tab.dataset.lab)));
$$('[data-open-lab]').forEach(link=>link.addEventListener('click',()=>openLab(link.dataset.openLab)));

// CMOS inverter: smooth illustrative VTC, normalized to VDD; not a transistor compact model.
const vin=$('#vinSlider'),vdd=$('#vddSlider');
function updateInverter(){
 if(!vin||!vdd)return;
 const supply=Number(vdd.value),input=Number(vin.value),x=input/supply;
 const vout=supply/(1+Math.exp((x-.5)*22));
 const logic=vout>=supply*.5?'HIGH (1)':'LOW (0)';
 $('#vinReadout').textContent=input.toFixed(2)+' V';$('#voutReadout').textContent=vout.toFixed(2)+' V';
 $('#logicReadout').textContent=logic;$('#vinControlValue').textContent=input.toFixed(2)+' V';
 $('#vddControlValue').textContent=supply.toFixed(2)+' V';$('#vddRangeLabel').textContent=supply.toFixed(2)+' V · HIGH';
 $('#inv-state-label').textContent=vout>=supply*.5?'OUTPUT HIGH':'OUTPUT LOW';
 const px=34+x*290,py=148-(vout/supply)*132;
 $('#invMarker').setAttribute('d',`M${px} 12V148 M34 ${py}H324`);
 const pts=[];for(let i=0;i<=60;i++){const q=i/60;const y=148-(1/(1+Math.exp((q-.5)*22)))*132;pts.push((i?'L':'M')+(34+q*290).toFixed(1)+' '+y.toFixed(1));}
 $('#invCurve').setAttribute('d',pts.join(' '));
}
if(vin&&vdd){vin.addEventListener('input',updateInverter);vdd.addEventListener('input',()=>{vin.max=vdd.value;vin.value=Math.min(Number(vin.value),Number(vdd.value));updateInverter();});$('#invReset').addEventListener('click',()=>{vdd.value='1';vin.max='1';vin.value='0';updateInverter();});updateInverter();}
$$('#lab-inverter [data-answer]').forEach(b=>b.addEventListener('click',()=>{$('#invAnswer').textContent=b.dataset.answer==='p'?'Correct — PMOS connects the output toward VDD when VIN is low.':'Not quite. NMOS is off for a low input; PMOS pulls the output toward VDD.';}));

// SRAM operation model abstracts the bit-cell sequence; no transistor-level timing simulation.
let storedBit=0;
function sramState(operation,title,description,bl='—',blb='—',word='LOW'){
 $('#sramQ').textContent=storedBit;$('#sramQB').textContent=1-storedBit;$('#sramWL').textContent=word;
 $('#sramOperation').innerHTML='<span>'+operation+'</span><b>'+title+'</b><p>'+description+'</p>';
 $('#blValue').textContent=bl;$('#blbValue').textContent=blb;
}
$('#write0')?.addEventListener('click',()=>{storedBit=0;sramState('WRITE · Q=0','Bit 0 written to the cell.','Word line is asserted; BL=0 and BLB=1 drive the cross-coupled latch.','0','1','HIGH');});
$('#write1')?.addEventListener('click',()=>{storedBit=1;sramState('WRITE · Q=1','Bit 1 written to the cell.','Word line is asserted; BL=1 and BLB=0 drive the cross-coupled latch.','1','0','HIGH');});
$('#readSram')?.addEventListener('click',()=>sramState('READ','Stored bit sensed from the bitlines.','The precharged bitlines develop a small differential; a sense amplifier resolves the stored value.',String(storedBit),String(1-storedBit),'HIGH'));
$('#holdSram')?.addEventListener('click',()=>sramState('HOLD','Latch retains its state.','Word line is low, isolating the cross-coupled inverters from the bitlines.','—','—','LOW'));
$('#sramReset')?.addEventListener('click',()=>{storedBit=0;sramState('STANDBY','Cell initialized to 0.','Select a write, read, or hold operation to see what happens inside the cell.');});
$$('#lab-sram [data-answer]').forEach(b=>b.addEventListener('click',()=>{$('#sramAnswer').textContent=b.dataset.answer==='latch'?'Correct — the cross-coupled inverters provide the regenerative feedback that holds the state.':'Not quite. The bitlines are disconnected during hold; the latch retains the bit.';}));

// IMC normalized teaching model: conventional index=100; illustrative reduction applies to movement share only.
const mac=$('#macSlider'),move=$('#moveSlider'),eff=$('#imcEfficiency');
function updateImc(){
 if(!mac||!move||!eff)return;
 const operations=Number(mac.value),movement=Number(move.value)/100,reduction=Number(eff.value)/100;
 const conventional=100*operations;
 const saving=movement*reduction;
 const imc=conventional*(1-saving);
 $('#macValue').textContent=operations.toFixed(1)+' M';$('#moveValue').textContent=Math.round(movement*100)+'%';$('#effValue').textContent=Math.round(reduction*100)+'%';
 $('#convMetric').textContent=conventional.toFixed(0);$('#imcMetric').textContent=imc.toFixed(0);$('#savingMetric').textContent=Math.round(saving*100)+'%';
 $('#convBar').style.width='100%';$('#imcBar').style.width=Math.max(5,imc/conventional*100)+'%';
 $('#imcInsight').textContent='In this illustrative scenario, data movement accounts for '+Math.round(movement*100)+'% of the conventional cost index. Applying a '+Math.round(reduction*100)+'% reduction to that portion gives an overall normalized reduction of '+Math.round(saving*100)+'%. Actual results depend on the memory technology, peripheral circuits, precision, mapping, and workload.';
}
[mac,move,eff].forEach(el=>el?.addEventListener('input',updateImc));
$('#imcReset')?.addEventListener('click',()=>{mac.value='1';move.value='70';eff.value='60';updateImc();});
updateImc();
$$('#lab-imc [data-answer]').forEach(b=>b.addEventListener('click',()=>{$('#imcAnswer').textContent=b.dataset.answer==='move'?'Correct — the goal is to reduce the cost of moving operands between memory and compute.':'Not quite. IMC is motivated by reducing data movement, not simply increasing clock frequency.';}));
})();

/* Learning-track catalogue search and category filters */
(() => {
 const cards=[...document.querySelectorAll('.track-card')];
 const search=document.getElementById('trackSearch');
 const empty=document.getElementById('trackEmpty');
 const filters=[...document.querySelectorAll('.track-filter')];
 if(!cards.length)return;
 let category='all';
 function apply(){
  const term=(search?.value||'').trim().toLowerCase();let shown=0;
  cards.forEach(card=>{
   const matchCategory=category==='all'||card.dataset.category===category;
   const matchText=!term||(card.dataset.search+' '+card.textContent).toLowerCase().includes(term);
   card.hidden=!(matchCategory&&matchText);if(!card.hidden)shown++;
  });
  if(empty)empty.hidden=shown!==0;
 }
 filters.forEach(button=>button.addEventListener('click',()=>{
  category=button.dataset.filter;
  filters.forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
  apply();
 }));
 search?.addEventListener('input',apply);
 document.querySelectorAll('[data-path-filter]').forEach(link=>link.addEventListener('click',()=>{
  const filter=link.dataset.pathFilter;category=filter;
  filters.forEach(item=>{const active=item.dataset.filter===filter;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
  if(search)search.value='';apply();
 }));
})();

/* Expandable practical design challenges */
(() => {
 document.querySelectorAll('.studio-challenge-toggle').forEach(button => {
  button.addEventListener('click', () => {
   const panel = button.nextElementSibling;
   const expanded = button.getAttribute('aria-expanded') === 'true';
   button.setAttribute('aria-expanded', String(!expanded));
   panel.hidden = expanded;
   const icon = button.querySelector('i');
   if (icon) icon.textContent = expanded ? '+' : '−';
  });
 });
})();
