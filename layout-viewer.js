(() => {
'use strict';
const canvas=document.getElementById('layoutCanvas');
if(!canvas)return;
const ctx=canvas.getContext('2d');
const fileInput=document.getElementById('layoutJsonFile');
const layerHost=document.getElementById('layoutLayers');
const empty=document.getElementById('layoutEmpty');
const readout=document.getElementById('layoutReadout');
const selection=document.getElementById('layoutSelection');
const colors=['#f59e0b','#60a5fa','#c084fc','#4ade80','#f472b6','#22d3ee','#fb7185','#a3e635','#e879f9','#94a3b8'];
let layout=null,shapes=[],layers=[],visible=new Set(),scale=1,offset={x:0,y:0},bounds=null,drag=null,measure=false,measurePoints=[],selected=null;
function resize(){const r=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw()}
function worldToScreen(p){return{x:p[0]*scale+offset.x,y:-p[1]*scale+offset.y}}
function screenToWorld(x,y){return[(x-offset.x)/scale,-(y-offset.y)/scale]}
function fit(){if(!bounds)return;const r=canvas.getBoundingClientRect(),w=Math.max(1,bounds.maxX-bounds.minX),h=Math.max(1,bounds.maxY-bounds.minY);scale=Math.max(.00001,Math.min((r.width-50)/w,(r.height-50)/h));offset.x=r.width/2-(bounds.minX+bounds.maxX)/2*scale;offset.y=r.height/2+(bounds.minY+bounds.maxY)/2*scale;draw()}
function draw(){
 const r=canvas.getBoundingClientRect();ctx.clearRect(0,0,r.width,r.height);ctx.fillStyle='#0b1220';ctx.fillRect(0,0,r.width,r.height);
 ctx.strokeStyle='#243247';ctx.lineWidth=1;for(let x=0;x<r.width;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,r.height);ctx.stroke()}for(let y=0;y<r.height;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(r.width,y);ctx.stroke()}
 if(!layout)return;
 shapes.forEach(s=>{if(!visible.has(s.key)||!s.points||s.points.length<3)return;ctx.beginPath();s.points.forEach((p,i)=>{const q=worldToScreen(p);if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y)});ctx.closePath();ctx.fillStyle=s.color+'55';ctx.strokeStyle=s.color;ctx.lineWidth=Math.max(.7,Math.min(2,scale*.02));ctx.fill();ctx.stroke();});
 if(selected){const s=shapes[selected];if(s){ctx.beginPath();s.points.forEach((p,i)=>{const q=worldToScreen(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.closePath();ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.stroke()}}
 if(measurePoints.length){ctx.strokeStyle='#f8fafc';ctx.setLineDash([5,4]);ctx.beginPath();measurePoints.forEach((p,i)=>{const q=worldToScreen(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.stroke();ctx.setLineDash([]);measurePoints.forEach(p=>{const q=worldToScreen(p);ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.arc(q.x,q.y,4,0,Math.PI*2);ctx.fill()})}
 const units=layout.dbu_um||1;readout.textContent='Scale '+(1/scale).toFixed(2)+' px/µm · '+shapes.length+' polygons · DBU '+units+' µm';
}
function showLayers(){layerHost.innerHTML='';layers.forEach(l=>{const row=document.createElement('label');row.className='layout-layer-row';const cb=document.createElement('input');cb.type='checkbox';cb.checked=visible.has(l.key);cb.addEventListener('change',()=>{cb.checked?visible.add(l.key):visible.delete(l.key);draw()});const sw=document.createElement('i');sw.style.background=l.color;const name=document.createElement('span');name.textContent=l.name;const count=document.createElement('small');count.textContent=String(shapes.filter(s=>s.key===l.key).length);row.append(cb,sw,name,count);layerHost.append(row)})}
function load(data){
 if(!data||!Array.isArray(data.shapes)||!Array.isArray(data.layers))throw new Error('Expected a layout JSON with layers[] and shapes[].');
 layout=data;layers=data.layers.map((l,i)=>({...l,key:String(l.layer??i)+'/'+String(l.datatype??0),color:l.color||colors[i%colors.length],name:l.name||('Layer '+l.layer+'/'+(l.datatype??0))}));
 const map=new Map(layers.map(l=>[l.key,l]));shapes=data.shapes.map(s=>({...s,key:String(s.layer)+'/'+String(s.datatype??0),color:map.get(String(s.layer)+'/'+String(s.datatype??0))?.color||'#94a3b8'})).filter(s=>Array.isArray(s.points)&&s.points.length>=3);
 visible=new Set(layers.map(l=>l.key));selected=null;measurePoints=[];bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};shapes.forEach(s=>s.points.forEach(p=>{bounds.minX=Math.min(bounds.minX,p[0]);bounds.minY=Math.min(bounds.minY,p[1]);bounds.maxX=Math.max(bounds.maxX,p[0]);bounds.maxY=Math.max(bounds.maxY,p[1])}));if(!shapes.length)bounds=null;
 empty.hidden=true;showLayers();fit();selection.textContent=(data.top_cell||'Layout loaded')+' · '+shapes.length+' polygons';
}
window.loadSiliconStudioLayout=load;
fileInput?.addEventListener('change',async()=>{const f=fileInput.files?.[0];if(!f)return;try{load(JSON.parse(await f.text()))}catch(e){readout.textContent='Unable to load layout: '+e.message}});
document.getElementById('layoutFit')?.addEventListener('click',fit);
document.getElementById('layoutZoomIn')?.addEventListener('click',()=>{scale*=1.35;draw()});
document.getElementById('layoutZoomOut')?.addEventListener('click',()=>{scale/=1.35;draw()});
document.getElementById('layoutReset')?.addEventListener('click',()=>{measurePoints=[];measure=false;document.getElementById('layoutMeasure').setAttribute('aria-pressed','false');fit()});
document.getElementById('layoutMeasure')?.addEventListener('click',e=>{measure=!measure;measurePoints=[];e.currentTarget.setAttribute('aria-pressed',String(measure));draw()});
canvas.addEventListener('wheel',e=>{e.preventDefault();const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,before=screenToWorld(x,y);scale*=e.deltaY<0?1.15:.87;offset.x=x-before[0]*scale;offset.y=y+before[1]*scale;draw()},{passive:false});
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,ox:offset.x,oy:offset.y,moved:false}});
canvas.addEventListener('pointermove',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3)drag.moved=true;if(drag.moved){offset.x=drag.ox+e.clientX-drag.x;offset.y=drag.oy+e.clientY-drag.y;draw()}});
canvas.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(moved||!layout)return;const rect=canvas.getBoundingClientRect(),p=screenToWorld(e.clientX-rect.left,e.clientY-rect.top);if(measure){measurePoints.push(p);if(measurePoints.length===2){const d=Math.hypot(measurePoints[1][0]-measurePoints[0][0],measurePoints[1][1]-measurePoints[0][1]);selection.textContent='Measured distance: '+d.toFixed(4)+' µm';measurePoints=[]}draw();return}let found=-1;for(let i=shapes.length-1;i>=0;i--){const s=shapes[i];if(!visible.has(s.key))continue;let inside=false;for(let a=0,b=s.points.length-1;a<s.points.length;b=a++){const [xi,yi]=s.points[a],[xj,yj]=s.points[b];if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))inside=!inside}if(inside){found=i;break}}selected=found;if(found>=0){const s=shapes[found];const xs=s.points.map(p=>p[0]),ys=s.points.map(p=>p[1]);selection.textContent='Layer '+s.layer+'/'+(s.datatype??0)+' · '+(Math.max(...xs)-Math.min(...xs)).toFixed(4)+' × '+(Math.max(...ys)-Math.min(...ys)).toFixed(4)+' µm'}else selection.textContent='No shape selected';draw()});
new ResizeObserver(resize).observe(canvas);resize();
})();