'use strict';
const app={"drums": false, "samples": {"q": "bubbles.mp3", "w": "clay.mp3", "e": "confetti.mp3", "r": "corona.mp3", "t": "dotted-spiral.mp3", "y": "flash-1.mp3", "u": "flash-2.mp3", "i": "flash-3.mp3", "o": "glimmer.mp3", "p": "moon.mp3", "a": "pinwheel.mp3", "s": "piston-1.mp3", "d": "piston-2.mp3", "f": "prism-1.mp3", "g": "prism-2.mp3", "h": "prism-3.mp3", "j": "splits.mp3", "k": "squiggle.mp3", "l": "strike.mp3", "z": "suspension.mp3", "x": "timer.mp3", "c": "ufo.mp3", "v": "veil.mp3", "b": "wipe.mp3", "n": "zig-zag.mp3", "m": "moon.mp3"}, "colors": {"q": "#1abc9c", "w": "#2ecc71", "e": "#3498db", "r": "#9b59b6", "t": "#34495e", "y": "#16a085", "u": "#27ae60", "i": "#2980b9", "o": "#8e44ad", "p": "#2c3e50", "a": "#f1c40f", "s": "#e67e22", "d": "#e74c3c", "f": "#95a5a6", "g": "#f39c12", "h": "#d35400", "j": "#1abc9c", "k": "#2ecc71", "l": "#3498db", "z": "#9b59b6", "x": "#34495e", "c": "#16a085", "v": "#27ae60", "b": "#2980b9", "n": "#8e44ad", "m": "#2c3e50"}, "order": ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "a", "s", "d", "f", "g", "h", "j", "k", "l", "z", "x", "c", "v", "b", "n", "m"], "preset": ["q", "w", "o", "t", "g", "l", "p", "m"], "accent": "#c9b2ff"}, {samples,order,colors,preset}=app;
const el=id=>document.getElementById(id);
const container=el('pads'), canvas=el('scope'), ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let sequence=[],capture=false,ac,timer=null,frame=0,serial=0,latest='',playing=false,preparing=false,scene='orbit',effects=[];
const buffers=new Map(), voices=new Set(), flashes=new Map(), pads=new Map();
const label=k=>samples[k].replace(/\.[a-z0-9]+$/,'').replace(/-/g,' ');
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
function visualHit(key){
 const button=pads.get(key);latest=key;
 clearTimeout(flashes.get(key));button.dataset.hit='true';flashes.set(key,setTimeout(()=>{delete button.dataset.hit;flashes.delete(key)},150));
 el('active').textContent=key.toUpperCase()+' / '+label(key);
 effects.push({key,start:performance.now()});effects=effects.slice(-16);
 if(!frame)draw(performance.now());
}
function scheduleBuffer(buffer,when,level=.22){
 if(!ac)return;
 if(voices.size>=48){const first=voices.values().next().value;try{first.stop()}catch{}voices.delete(first)}
 const source=ac.createBufferSource(), gain=ac.createGain(); source.buffer=buffer;gain.gain.value=level;
 source.connect(gain);gain.connect(ac.destination);
 source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect()};
 voices.add(source);source.start(when);
}
async function trigger(key){
 const generation=serial;visualHit(key);if(!ac)return;
 try{const buffer=await prepare(key);if(generation===serial)scheduleBuffer(buffer,ac.currentTime,.38)}
 catch{if(generation===serial)notice('A local sound could not load. The other pads still work.')}
}
function draw(now){
 cancelAnimationFrame(frame);frame=0;if(!ctx)return;
 const box=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
 const w=Math.round(box.width*dpr), h=Math.round(box.height*dpr);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h);if(!w||!h)return;
 ctx.lineWidth=dpr;ctx.strokeStyle='#63708a';ctx.globalAlpha=.12;
 for(let i=1;i<8;i++){ctx.beginPath();ctx.moveTo(w*i/8,0);ctx.lineTo(w*i/8,h);ctx.stroke()}
 for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(0,h*i/4);ctx.lineTo(w,h*i/4);ctx.stroke()}
 ctx.globalAlpha=1;
 effects=effects.filter(e=>now-e.start<950);
 for(const {key,start} of effects){
  const i=order.indexOf(key),t=reduced.matches?.24:Math.min(1,(now-start)/950),x=w*(.16+(i%7)*.115),y=h*(.26+(Math.floor(i/7)%4)*.16);
  const c=colors[key]||app.accent;ctx.save();ctx.translate(x,y);ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=(1.5+2*(1-t))*dpr;ctx.globalAlpha=(1-t)*.82;
  if(scene==='prism'){
   for(let ring=0;ring<3;ring++){const radius=h*(.065+ring*.065+t*.20);ctx.beginPath();for(let j=0;j<=5;j++){const a=j*Math.PI*2/5+(i%5)*.4+(reduced.matches?0:t*.8);const xx=Math.cos(a)*radius,yy=Math.sin(a)*radius;j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}
  }else if(scene==='wave'){
   for(let r=0;r<3;r++){ctx.beginPath();for(let j=0;j<=48;j++){const xx=(j/48-.5)*w*.65,yy=Math.sin(j*.28+i+r*.8)*h*.14*(1-t);j?ctx.lineTo(xx,yy+r*h*.07):ctx.moveTo(xx,yy+r*h*.07)}ctx.stroke()}
  }else{
   for(let r=0;r<3;r++){ctx.beginPath();ctx.arc(0,0,h*(.05+r*.058+t*.22),0,Math.PI*2);ctx.stroke()}
   for(let j=0;j<7;j++){const a=j*Math.PI*2/7+i;ctx.beginPath();ctx.arc(Math.cos(a)*h*(.09+t*.24),Math.sin(a)*h*(.09+t*.24),Math.max(1,2.4*dpr*(1-t)),0,Math.PI*2);ctx.fill()}
  }
  ctx.restore();
 }
 if(effects.length)frame=requestAnimationFrame(draw);
}
reduced.addEventListener('change',()=>draw(performance.now()));
window.addEventListener('resize',()=>draw(performance.now()));
function stop(){
 serial++;clearTimeout(timer);timer=null;playing=false;preparing=false;
 for(const source of voices){try{source.stop()}catch{}}
 voices.clear();for(const [key,t] of flashes){clearTimeout(t);delete pads.get(key).dataset.hit}
 flashes.clear();latest='';effects=[];el('active').textContent='Ready';draw(performance.now());render();window.dispatchEvent(new Event('patatap-stop'));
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
 el('sequence-status').textContent=preparing?'Preparing sounds…':playing?'Playing sequence…':sequence.length?sequence.length+' step'+(sequence.length===1?'':'s')+'. Select a step to remove it.':'No steps yet.';
}
el('preset').onclick=()=>{stop();sequence=[...preset];render()};
el('capture').onclick=()=>{capture=!capture;el('capture').setAttribute('aria-pressed',String(capture))};
el('clear').onclick=()=>{stop();sequence=[];render()};
el('rate').oninput=()=>{el('rate-label').textContent=el('rate').value+' BPM'};
el('stop').onclick=()=>{stop();notice('Sound stopped.')};
el('play').onclick=async()=>{
 if(!sequence.length||playing||preparing)return;stop();unlock();if(!ac)return;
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
window.PatatapAudio=Object.freeze({
 samples:Object.freeze({...samples}),keys:Object.freeze([...order]),colors:Object.freeze({...colors}),
 unlock,prepare,stop,visualHit,scheduleBuffer,
 get context(){return ac},
 setScene(value){scene=value;el('scene-badge').textContent=value.toUpperCase();draw(performance.now())}
});
window.addEventListener('pagehide',stop);
render();draw(performance.now());
