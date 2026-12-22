'use strict';
const app={"drums": false, "samples": {"q": "bubbles.mp3", "w": "clay.mp3", "e": "confetti.mp3", "r": "corona.mp3", "t": "dotted-spiral.mp3", "y": "flash-1.mp3", "u": "flash-2.mp3", "i": "flash-3.mp3", "o": "glimmer.mp3", "p": "moon.mp3", "a": "pinwheel.mp3", "s": "piston-1.mp3", "d": "piston-2.mp3", "f": "prism-1.mp3", "g": "prism-2.mp3", "h": "prism-3.mp3", "j": "splits.mp3", "k": "squiggle.mp3", "l": "strike.mp3", "z": "suspension.mp3", "x": "timer.mp3", "c": "ufo.mp3", "v": "veil.mp3", "b": "wipe.mp3", "n": "zig-zag.mp3", "m": "moon.mp3"}, "colors": {"q": "#1abc9c", "w": "#2ecc71", "e": "#3498db", "r": "#9b59b6", "t": "#34495e", "y": "#16a085", "u": "#27ae60", "i": "#2980b9", "o": "#8e44ad", "p": "#2c3e50", "a": "#f1c40f", "s": "#e67e22", "d": "#e74c3c", "f": "#95a5a6", "g": "#f39c12", "h": "#d35400", "j": "#1abc9c", "k": "#2ecc71", "l": "#3498db", "z": "#9b59b6", "x": "#34495e", "c": "#16a085", "v": "#27ae60", "b": "#2980b9", "n": "#8e44ad", "m": "#2c3e50"}, "order": ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "a", "s", "d", "f", "g", "h", "j", "k", "l", "z", "x", "c", "v", "b", "n", "m"], "preset": ["q", "w", "o", "t", "g", "l", "p", "m"], "accent": "#c9b2ff"}, {samples,order,colors,preset}=app;
const el=id=>document.getElementById(id);
const container=el('pads'), canvas=el('scope'), ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let sequence=[],candidate=[],capture=false,controller,ac,timer=null,pulse=0,frame=0,serial=0,latest='',playing=false,preparing=false;
const buffers=new Map(), voices=new Set(), flashes=new Map(), pads=new Map();
const label=k=>samples[k].replace(/\.[a-z]+$/,'').replace(/-/g,' ');
for(const key of order){
 const button=document.createElement('button');button.type='button';button.className='suite-button pad';
 button.dataset.key=key;button.setAttribute('aria-label',key.toUpperCase()+' · '+label(key));
 const k=document.createElement('kbd');k.textContent=key.toUpperCase();button.append(k);
 if(app.drums){const name=document.createElement('small');name.textContent=label(key);button.append(name)}
 button.addEventListener('click',()=>manually(key));container.append(button);pads.set(key,button);
}
function manually(key){ if(capture&&sequence.length<16){sequence.push(key);render()} unlock();trigger(key); }
window.addEventListener('keydown',e=>{const physical=/^Key[A-Z]$/.test(e.code)?e.code.slice(3).toLowerCase():'';const key=pads.has(physical)?physical:e.key.toLowerCase();if(e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||!pads.has(key)||e.target?.closest?.('input,textarea,select,[contenteditable]'))return; e.preventDefault();manually(key)});
function unlock(){
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error();ac??=new Audio();const p=ac.resume();p?.catch(()=>notice('Audio could not start. Tap a pad to retry.'))}
 catch{notice('This browser does not support local audio.')}
}
function notice(text){el('audio-status').textContent=text}
function prepare(key){
 if(!buffers.has(key)){
  const pending=fetch('./sounds/'+samples[key]).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b));
  buffers.set(key,pending);pending.catch(()=>{if(buffers.get(key)===pending)buffers.delete(key)});
 }
 return buffers.get(key);
}
async function trigger(key){
 const generation=serial, button=pads.get(key);latest=key;
 clearTimeout(flashes.get(key));button.dataset.hit='true';flashes.set(key,setTimeout(()=>{delete button.dataset.hit;flashes.delete(key)},150));
 el('active').textContent=key.toUpperCase()+' / '+label(key);
 pulse=performance.now(); if(!frame)draw(pulse);
 if(!ac)return;
 try{
  const buffer=await prepare(key);
  if(generation!==serial)return;
  if(voices.size>=16){const first=voices.values().next().value;first.stop();voices.delete(first)}
  const source=ac.createBufferSource(), gain=ac.createGain(); source.buffer=buffer;gain.gain.value=.55;
  source.connect(gain);gain.connect(ac.destination);
  source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect()};
  voices.add(source);source.start();
 }catch{if(generation===serial)notice('A local sound could not load. The other pads still work.')}
}
function draw(now){
 cancelAnimationFrame(frame);frame=0;if(!ctx)return;
 const box=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
 const w=Math.round(box.width*dpr), h=Math.round(box.height*dpr);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h);if(!latest||!w||!h)return;
 const t=(now-pulse)/570;if(t>=1&&!reduced.matches)return;
 const color=colors[latest]||app.accent;
 ctx.lineWidth=2*dpr;ctx.strokeStyle=color;ctx.fillStyle=color;
 if(app.drums){
  for(let i=0;i<32;i++){const height=(0.12+Math.abs(Math.sin(i*.68+order.indexOf(latest)))*.56)*(reduced.matches?.45:(1-t));ctx.globalAlpha=.5+height*.4;ctx.fillRect((i+.5)*w/32,h/2-height*h/2,Math.max(1,w/62),height*h)}
 }else{
  const x=w*(.22+(order.indexOf(latest)%7)/11),y=h*.48;
  for(let i=1;i<=3;i++){ctx.beginPath();ctx.globalAlpha=(reduced.matches?.32:Math.max(0,1-t))*(1-i*.17);ctx.arc(x,y,h*(.12+i*.07+(reduced.matches?0:t*.18)),0,Math.PI*2);ctx.stroke()}
 }
 ctx.globalAlpha=1;if(!reduced.matches)frame=requestAnimationFrame(draw);
}
reduced.addEventListener('change',()=>draw(performance.now()));
window.addEventListener('resize',()=>draw(performance.now()));
function stop(){
 serial++;clearTimeout(timer);timer=null;playing=false;preparing=false;
 for(const source of voices){try{source.stop()}catch{}}
 voices.clear();for(const [key,t] of flashes){clearTimeout(t);delete pads.get(key).dataset.hit}
 flashes.clear();latest='';el('active').textContent='Ready';draw(performance.now());render();
}
function render(index=-1){
 const list=el('steps'), previous=document.activeElement?.dataset?.step;
 list.replaceChildren(...sequence.map((key,i)=>{
  const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.step=i;
  b.className='suite-button'+(i===index?' playing':'');b.textContent=key.toUpperCase();b.disabled=playing||preparing;
  b.setAttribute('aria-label','Remove step '+(i+1)+', '+label(key));
  b.onclick=()=>{sequence.splice(i,1);render();(list.querySelector('[data-step="'+i+'"]')||list.lastElementChild?.firstElementChild||el('capture')).focus()};
  li.append(b);return li
 }));
 if(previous!==undefined&&!playing)list.querySelector('[data-step="'+previous+'"]')?.focus();
 el('play').disabled=!sequence.length||playing||preparing;
 el('apply').disabled=!candidate.length||playing||preparing;
 el('sequence-status').textContent=preparing?'Preparing sounds…':playing?'Playing sequence…':sequence.length?sequence.length+' step'+(sequence.length===1?'':'s')+'. Select a step to remove it.':'No steps yet.';
}
el('preset').onclick=()=>{stop();sequence=[...preset];render()};
el('capture').onclick=()=>{capture=!capture;el('capture').setAttribute('aria-pressed',String(capture))};
el('clear').onclick=()=>{stop();sequence=[];render()};
el('rate').oninput=()=>{el('rate-label').textContent=el('rate').value+' BPM'};
el('stop').onclick=()=>{stop();notice('Sound stopped.')};
el('play').onclick=async()=>{
 if(!sequence.length||playing||preparing)return;unlock();if(!ac)return;
 const generation=serial,snapshot=[...sequence],interval=30000/Number(el('rate').value);
 preparing=true;render();el('stop').focus();
 try{await Promise.all([...new Set(snapshot)].map(prepare))}
 catch{if(generation===serial){preparing=false;render();notice('A sequence sound could not load. Check the samples and try again.')}return}
 if(generation!==serial)return;
 preparing=false;playing=true;let index=0;
 function step(){ if(index>=snapshot.length){playing=false;timer=null;render();return}render(index);trigger(snapshot[index++]);timer=setTimeout(step,interval) }
 step();
};
if(el('performance')){
 const toggle=el('performance');
 function setPerformance(on){
  document.body.classList.toggle('performance',on);
  toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent=on?'Exit performance':'Performance view';
  draw(performance.now());
 }
 toggle.onclick=()=>setPerformance(!document.body.classList.contains('performance'));
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('performance')){setPerformance(false);toggle.focus()}});
}
const generate=el('generate'),cancel=el('cancel'),status=el('ai-status'),check=el('check-ai');
let available=false;
const apiPresent=typeof globalThis.LanguageModel?.availability==='function'&&typeof globalThis.LanguageModel?.create==='function';
check.disabled=!apiPresent;
status.textContent=apiPresent?'Check local AI when you want to use it.':'Local AI is not supported here. Pads, presets and capture still work.';
function clearCandidate(){
 candidate=[];el('ai-preview').hidden=true;el('apply').hidden=true;el('apply').disabled=true;
}
el('prompt').oninput=()=>{clearCandidate();controller?.abort()};
el('apply').onclick=()=>{
 if(!candidate.length||playing||preparing)return;
 sequence=[...candidate];clearCandidate();render();el('play').focus();
 status.textContent='Pattern applied. Choose Play sequence when ready.';
};
check.onclick=async()=>{
 if(!apiPresent||check.disabled||controller)return;
 available=false;check.disabled=true;generate.disabled=true;generate.textContent='Generate';status.textContent='Checking on-device support…';
 const state=await LocalAI.availability({language:'en'});
 check.disabled=false;check.textContent='Check again';
 available=state==='available'||state==='downloadable'||state==='downloading';generate.disabled=!available;
 generate.textContent=state==='available'||!available?'Generate':'Download & run';
 status.textContent=state==='available'?'Ready on this device. Choose Generate to use your prompt.':
  available?'The browser model is not ready yet. Choose Download & run to proceed.':
  'Local AI is not ready or supported here. Check again if your browser finishes setup. Pads, presets and capture still work.';
};
generate.onclick=async()=>{
 if(!available||controller)return;
 const input=el('prompt').value.trim();
 if(!PatternAI.hasDescription(input)){clearCandidate();status.textContent='Describe the rhythm using words, e.g. fast deep drum or soft pulsing tones.';el('prompt').focus();return}
 clearCandidate();controller=new AbortController();generate.disabled=true;check.disabled=true;cancel.disabled=false;status.textContent='Starting on-device model…';
 try{
  const output=await LocalAI.run(input,{language:'en',signal:controller.signal,systemPrompt:PatternAI.systemPrompt(samples),responseConstraint:PatternAI.schema(order),
  onProgress:n=>{status.textContent='Preparing the model: '+Math.round(n*100)+'%'},
  onGenerating:()=>{status.textContent='Generating your pattern on this device…'}});
  const steps=PatternAI.parse(output,order);
  candidate=steps;el('ai-preview').textContent=steps.join(' ').toUpperCase();
  el('ai-preview').hidden=false;el('apply').hidden=false;el('apply').disabled=playing||preparing;
  status.textContent='Pattern ready. Use this pattern to replace your sequence when stopped.';
 }catch(error){status.textContent=error?.name==='AbortError'?'Cancelled. Your sequence is unchanged.':(error?.name==='PatternOutputError'?'Chrome returned an invalid pattern. Your sequence is unchanged. Choose Generate to retry.':'Local AI could not generate a pattern. Your sequence is unchanged. Check again or retry.')}
 finally{controller=null;generate.disabled=!available;check.disabled=!apiPresent;cancel.disabled=true}
};
cancel.onclick=()=>controller?.abort();
window.addEventListener('pagehide',()=>{controller?.abort();stop()});
render();
