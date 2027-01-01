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

/* Turnstile callbacks for Silicon Studio cloud job submission. */
window.siliconStudioTurnstileSuccess = token => { window.SILICON_STUDIO_TURNSTILE_TOKEN = token; };
window.siliconStudioTurnstileExpired = () => { window.SILICON_STUDIO_TURNSTILE_TOKEN = ""; };

/* Cloud silicon workbench client. */
(() => {
 const $=s=>document.querySelector(s);
 const source=$('#studioSource'),template=$('#studioTemplate'),pdk=$('#studioPdk'),flow=$('#studioFlow'),mode=$('#studioMode');
 if(!source||!template||!pdk||!flow)return;
 const samples={
  and_gate:{file:'and_gate.v',flow:'rtl',hint:'Quick RTL smoke test · 2-input combinational AND gate',code:`module and_gate(input wire a, input wire b, output wire y);\n  assign y = a & b;\nendmodule\n`},
  and_gate_full:{file:'and_gate.v',flow:'rtl',hint:'Full SKY130A physical-design run · OpenLane, placement, routing and GDSII',code:`module and_gate(input wire a, input wire b, output wire y);\n  assign y = a & b;\nendmodule\n`},
  counter:{file:'counter.v',flow:'rtl',hint:'Verilog starter · synthesizable RTL',code:`module counter4(input wire clk, input wire rst_n, output reg [3:0] count);\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) count <= 4'b0000;\n    else count <= count + 1'b1;\n  end\nendmodule\n`},
  fsm:{file:'traffic_light.v',flow:'rtl',hint:'Verilog starter · finite-state machine',code:`module traffic_light(input wire clk, input wire rst_n, output reg [2:0] lights);\n  localparam RED=2'd0, GREEN=2'd1, YELLOW=2'd2;\n  reg [1:0] state;\n  always @(posedge clk or negedge rst_n) begin\n    if (!rst_n) state <= RED;\n    else case(state)\n      RED: state <= GREEN;\n      GREEN: state <= YELLOW;\n      default: state <= RED;\n    endcase\n  end\n  always @* begin\n    case(state)\n      RED: lights=3'b100; GREEN: lights=3'b010;\n      default: lights=3'b001;\n    endcase\n  end\nendmodule\n`},
  inverter:{file:'cmos_inverter.sp',flow:'spice',hint:'SPICE starter · transient simulation deck',code:`* CMOS inverter starter deck - adapt device models to the selected PDK\n.param VDD=1.8\nVDD vdd 0 {VDD}\nVIN in 0 PULSE(0 {VDD} 0 100p 100p 5n 10n)\n* Replace placeholders with the PDK model include and correct device names.\n.include "YOUR_PDK_MODEL_FILE"\nMP out in vdd vdd pmos W=1u L=0.15u\nMN out in 0 0 nmos W=0.5u L=0.15u\nCLOAD out 0 10f\n.tran 10p 40n\n.control\nrun\nplot v(in) v(out)\n.endc\n.end\n`}
 };
 const consoleEl=$('#studioConsole'),status=$('#studioJobStatus'),jobId=$('#studioJobId'),artifacts=$('#studioArtifacts');
 let pollHandle=null,jobActive=false;const jobAccessTokens=new Map();
 function log(s){consoleEl.textContent=s}
 function load(){const x=samples[template.value];source.value=x.code;$('#studioFilename').textContent=x.file;$('#studioSourceHint').textContent=x.hint;flow.value=x.flow;updateCount();resetStages()}
 function updateCount(){$('#studioCharCount').textContent=source.value.length+' characters'}
 function resetStages(){document.querySelectorAll('.pipeline-stage').forEach((n,i)=>{n.classList.toggle('active',i===0);n.classList.remove('complete','running')})}
 function setStage(name,state){const n=document.querySelector('.pipeline-stage[data-stage="'+name+'"]');if(n){n.classList.remove('active','running','complete');n.classList.add(state)}}
 template.addEventListener('change',load);source.addEventListener('input',updateCount);
 flow.addEventListener('change',()=>{if(flow.value==='rtl'&&samples[template.value].flow!=='rtl')status.textContent='Select an RTL template for the RTL-to-GDSII flow.';if(flow.value==='spice'&&samples[template.value].flow!=='spice')status.textContent='Select the CMOS inverter SPICE template for this flow.'});
 $('#studioReset').addEventListener('click',load);
 $('#studioClear').addEventListener('click',()=>{log('Console cleared.');jobId.textContent='NO JOB SUBMITTED';});
 async function submit(){
  if(jobActive)return;
  const api=(window.SILICON_STUDIO_API_BASE||'').replace(/\/$/,'');
  if(!api){
   status.textContent='Cloud execution API is not configured.';
   log('Cloud execution API is not configured.');
   return
  }
  if((flow.value==='rtl'&&samples[template.value].flow!=='rtl')||(flow.value==='spice'&&samples[template.value].flow!=='spice')){status.textContent='Template and flow do not match.';return}
  const text=source.value.trim();
  if(!text){status.textContent='Source is empty.';return}
  if(flow.value==='rtl'&&!/\bmodule\b/.test(text)){status.textContent='RTL validation: expected a Verilog module declaration.';return}
  if(flow.value==='spice'&&!/^\.end\s*$/im.test(text)){status.textContent='SPICE validation: expected an .end statement.';return}
  jobActive=true;status.textContent='Submitting job…';log('Submitting source and flow configuration to cloud runner…');resetStages();setStage('validate','running');
  try{
   const turnstileResponse=document.querySelector('input[name="cf-turnstile-response"]');
   const turnstileToken=(turnstileResponse&&turnstileResponse.value)||window.SILICON_STUDIO_TURNSTILE_TOKEN||'';
   window.SILICON_STUDIO_TURNSTILE_TOKEN=turnstileToken;
   if(!turnstileToken)throw new Error('Complete the Cloudflare security check before submitting.');
   log('Submitting template: '+template.value+'\\nPDK: '+pdk.value+'\\nFlow: '+flow.value+'\\nWaiting for API response…');
   const response=await fetch(api+'/api/v1/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pdk:pdk.value,flow:flow.value,template:template.value,source:text,source_filename:samples[template.value].file,turnstile_token:turnstileToken})});
   const responseText=await response.text();
   let job={};try{job=responseText?JSON.parse(responseText):{}}catch(_){job={message:responseText}}
   if(!response.ok)throw new Error('Job submission failed ('+response.status+'): '+(job.error||job.message||job.detail||responseText||'No error details returned by API.'));
   if(!job.job_id||!job.access_token)throw new Error('Runner response did not include private job credentials.');
    jobAccessTokens.set(job.job_id,job.access_token);
   jobId.textContent='JOB '+job.job_id;status.textContent='Job queued: '+(job.status||'queued');log('Job '+job.job_id+'\nPDK: '+pdk.value+'\nFlow: '+flow.value+'\nStatus: '+(job.status||'queued'));
   pollHandle=setInterval(()=>poll(api,job.job_id),4000);await poll(api,job.job_id);
  }catch(e){jobActive=false;setStage('validate','active');status.textContent=e.message;log('Cloud runner error: '+e.message+'\nNo successful execution is being reported.')}
 }
 async function poll(api,id){
  try{
   const accessToken=jobAccessTokens.get(id);if(!accessToken)throw new Error('Private job access token is unavailable. Submit the job again in this browser session.');
    const r=await fetch(api+'/api/v1/jobs/'+encodeURIComponent(id),{headers:{'Authorization':'Bearer '+accessToken}});if(!r.ok)throw new Error('Status request failed ('+r.status+').');
   const j=await r.json();status.textContent='Job '+(j.status||'running');log((j.logs||'Job '+id+' · '+(j.status||'running'))+'');
   const stages=['validate','synth','floorplan','place','route','verify','gds'];const idx=stages.indexOf(j.stage);const pct=j.status==='succeeded'?100:(idx<0?0:Math.round((idx+1)/stages.length*100));const bar=$('#studioProgressBar'),pctEl=$('#studioProgressPercent'),progressText=$('#studioProgressText');if(bar)bar.style.width=pct+'%';if(pctEl)pctEl.textContent=pct+'%';if(progressText)progressText.textContent=j.status==='succeeded'?'Execution completed':(j.stage?j.stage.replace(/_/g,' ').toUpperCase():'Queued / preparing');
   
   stages.forEach((s,i)=>{if(i<idx)setStage(s,'complete');else if(i===idx)setStage(s,'running')});
   if(j.status==='succeeded'||j.status==='failed'||j.status==='cancelled'){
    clearInterval(pollHandle);pollHandle=null;jobActive=false;
    if(j.status==='succeeded'){stages.forEach(s=>setStage(s,'complete'));status.textContent='Execution completed.'}
    else status.textContent='Job '+j.status+'. Inspect the console and reports.';
    const links=Array.isArray(j.artifacts)?j.artifacts:[];
    artifacts.innerHTML='<b>ARTIFACTS</b>';
    if(j.status==='succeeded'){const achievement=document.createElement('span');achievement.textContent='Milestone unlocked: first cloud design run completed.';achievement.className='job-achievement';artifacts.appendChild(achievement)}
     if(links.length){links.forEach(a=>{const link=document.createElement('button');link.type='button';link.className='studio-secondary-btn';link.textContent='Download '+(a.name||a.id);link.addEventListener('click',async()=>{try{link.disabled=true;const file=await fetch(api+'/api/v1/jobs/'+encodeURIComponent(id)+'/artifacts/'+encodeURIComponent(a.id),{headers:{'Authorization':'Bearer '+accessToken}});if(!file.ok)throw new Error('Artifact download failed ('+file.status+').');const blob=await file.blob();const objectUrl=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=objectUrl;anchor.download='eda-artifact-'+a.id+'.zip';document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(objectUrl);}catch(err){status.textContent=err.message;}finally{link.disabled=false;}});artifacts.appendChild(link);});}else{const empty=document.createElement('span');empty.textContent='No artifacts returned by runner.';artifacts.appendChild(empty);}
    if(j.status==='succeeded'&&template.value==='and_gate_full'){
     const layoutArtifact=links.find(a=>(a.name||'').includes('and_gate_full'));
     if(layoutArtifact){
      try{
       status.textContent='Execution completed. Loading GDSII layout into inspector…';
       const response=await fetch(api+'/api/v1/jobs/'+encodeURIComponent(id)+'/artifacts/'+encodeURIComponent(layoutArtifact.id),{headers:{'Authorization':'Bearer '+accessToken}});
       if(!response.ok)throw new Error('Unable to retrieve layout artifact ('+response.status+').');
       if(!window.fflate||!window.loadSiliconStudioLayout)throw new Error('Layout decoder or inspector is not ready. Reload the page.');
       const archive=window.fflate.unzipSync(new Uint8Array(await response.arrayBuffer()));
       const key=Object.keys(archive).find(name=>name.endsWith('layout/layout.json'));
       if(!key)throw new Error('The full physical-design artifact contains no layout/layout.json. Check the GDSII conversion log.');
       window.loadSiliconStudioLayout(JSON.parse(new TextDecoder().decode(archive[key])));
       status.textContent='Physical design completed. GDSII layout loaded in Interactive Layout Inspector.';
       document.getElementById('layout-inspector')?.scrollIntoView({behavior:'smooth',block:'start'});
      }catch(error){status.textContent='Physical design completed, but layout auto-load failed: '+error.message;}
     }
    }
   }
  }catch(e){if(pollHandle)clearInterval(pollHandle);pollHandle=null;jobActive=false;status.textContent=e.message;log('Unable to retrieve job status: '+e.message)}
 }
 const runButton=$('#studioRun');
 function updateMode(){const local=mode&&mode.value==='local';runButton.textContent=local?'Local mode · see setup guide':'Run in Cloud';status.textContent=local?'Local mode: download the source and follow the local Docker setup guide.':'Cloud mode: submit your edited source to the website job API when the service is configured.'}
 if(mode)mode.addEventListener('change',updateMode);
 $('#studioDownload').addEventListener('click',()=>{
  const blob=new Blob([source.value],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=samples[template.value].file;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  status.textContent='Downloaded '+samples[template.value].file+'. Use the matching PDK setup in the local Docker guide.';
  log('Local source export ready.\nFile: '+samples[template.value].file+'\nPDK preset: '+pdk.value+'\nFlow: '+flow.value+'\n\nSee silicon-studio-cloud/LOCAL-DOCKER.md for local environment setup.');
 });
 runButton.addEventListener('click',()=>{if(mode&&mode.value==='local'){status.textContent='Local Docker jobs are run from your local environment. Download the source and follow LOCAL-DOCKER.md; this page cannot control your local Docker daemon.';return}submit()});
 load();updateMode();
})();


/* Waiting-room learning cards and quick VLSI quiz. */
(() => {
 const insights=[
  ['Why does placement matter?','Placement determines where standard cells sit. Poor placement can increase wire length, congestion and timing delay.'],
  ['What does CTS do?','Clock-tree synthesis builds a clock distribution network to control insertion delay and skew across sequential elements.'],
  ['Why can routing affect timing?','Long or congested interconnect adds resistance and capacitance. Extracted parasitics can change delay and signal integrity.'],
  ['DRC versus LVS','DRC checks layout geometry against manufacturing rules. LVS compares the extracted layout connectivity with the intended netlist.'],
  ['What is setup slack?','Setup slack is the margin between required and arrival times. Negative setup slack indicates a setup timing violation.'],
  ['Why synthesize RTL?','Synthesis transforms a behavioral RTL description into a technology-mapped gate-level netlist under constraints.']
 ];
 const questions=[
  {q:'Which check detects whether layout geometry follows manufacturing rules?',o:['LVS','DRC','STA'],a:1,e:'DRC checks layout geometry against the process design rules.'},
  {q:'What is the main purpose of clock-tree synthesis?',o:['Distribute the clock','Create the RTL','Extract the GDS file'],a:0,e:'CTS builds a clock network and manages clock insertion delay and skew.'},
  {q:'Which metric indicates timing margin?',o:['Cell count','Slack','Die area'],a:1,e:'Slack is the difference between required and actual arrival time.'},
  {q:'What does LVS compare?',o:['Layout and schematic/netlist connectivity','Power and area','Two clock frequencies'],a:0,e:'LVS compares the extracted layout netlist with the reference netlist.'}
 ];
 let insight=0,question=0,answered=false;
 const title=document.getElementById('jobInsightTitle'),body=document.getElementById('jobInsightText'),count=document.getElementById('jobInsightCount');
 const renderInsight=()=>{if(!title)return;title.textContent=insights[insight][0];body.textContent=insights[insight][1];count.textContent=String(insight+1).padStart(2,'0')+' / '+String(insights.length).padStart(2,'0')};
 const qEl=document.getElementById('jobQuizQuestion'),opts=document.getElementById('jobQuizOptions'),feedback=document.getElementById('jobQuizFeedback');
 const renderQuestion=()=>{if(!qEl)return;answered=false;const q=questions[question];qEl.textContent=q.q;feedback.textContent='Choose an answer to reveal the explanation.';opts.innerHTML='';q.o.forEach((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{if(answered)return;answered=true;feedback.textContent=(i===q.a?'Correct. ':'Not quite. ')+q.e;opts.querySelectorAll('button').forEach((x,n)=>{x.disabled=true;x.classList.toggle('correct',n===q.a);x.classList.toggle('incorrect',n===i&&i!==q.a)})});opts.appendChild(b)})};
 document.getElementById('jobInsightNext')?.addEventListener('click',()=>{insight=(insight+1)%insights.length;renderInsight()});
 setInterval(()=>{insight=(insight+1)%insights.length;renderInsight()},12000);
 document.getElementById('jobQuizNext')?.addEventListener('click',()=>{question=(question+1)%questions.length;renderQuestion()});
 renderInsight();renderQuestion();
})();
