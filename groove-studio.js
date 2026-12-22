'use strict';
(function(){
  const $=id=>document.getElementById(id), audio=window.PatatapAudio, keys=audio.keys, roles=GrooveAI.roles;
  const colors=['#c7b1ff','#58dfcf','#ffac75','#77baff'];
  const storageKey='patatap.groove.v2';
  let groove=GrooveAI.starter(),candidate=null,controller=null,available=false;
  let running=false,preparing=false,loopId=0,tickTimer=null,timers=new Set(),playhead=-1,decoded=new Map(),nextTime=0,nextStep=0;
  let exporting=false;
  try{const saved=GrooveAI.validateSaved(JSON.parse(localStorage.getItem(storageKey)),keys);if(saved)groove=saved}catch{}
  const grid=$('groove-grid'),status=$('groove-status'),aiStatus=$('ai-status');
  const label=key=>audio.samples[key].replace(/\.mp3$/,'').replace(/-/g,' ');
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(groove))}catch{}}
  function setStatus(s){status.textContent=s}
  function button(text,cls){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;return b}
  function refreshControls(){
    $('groove-play').disabled=running||preparing;
    $('groove-stop').disabled=!running&&!preparing;
    $('groove-play').textContent=preparing?'Preparing…':running?'● Looping':'▶ Play loop';
    $('groove-reset').disabled=running||preparing;
    $('apply').disabled=!candidate||running||preparing;
    $('variation').disabled=!available||!!controller;
    $('groove-bpm').value=groove.bpm;$('groove-bpm-label').textContent=groove.bpm+' BPM';$('groove-scene').value=groove.scene;
    $('export').disabled=exporting;
    grid.querySelectorAll('select').forEach(x=>x.disabled=running||preparing);
  }
  function paintSteps(){
    grid.querySelectorAll('[data-t]').forEach(cell=>{
      const t=groove.tracks[Number(cell.dataset.t)],i=Number(cell.dataset.s);
      cell.setAttribute('aria-pressed',String(t.steps[i]));cell.classList.toggle('muted',t.muted);
    });
  }
  function markPlayhead(step){
    playhead=step;
    grid.querySelectorAll('[data-s]').forEach(c=>c.classList.toggle('playhead',Number(c.dataset.s)===step));
  }
  function renderGrid(){
    grid.replaceChildren();
    const corner=document.createElement('span');corner.className='grid-head';corner.textContent='TRACK / SOUND';grid.append(corner);
    for(let i=0;i<16;i++){const head=document.createElement('span');head.className='grid-head'+(i%4===0?' down':'');head.dataset.s=i;head.textContent=i%4===0?String(i/4+1):'·';grid.append(head)}
    groove.tracks.forEach((track,t)=>{
      const control=document.createElement('div');control.className='track-control';control.style.setProperty('--track-color',colors[t]);
      const field=document.createElement('label'),name=document.createElement('span');name.className='track-label';name.textContent=roles[t];field.append(name);
      const select=document.createElement('select');select.setAttribute('aria-label',roles[t]+' sound');
      keys.forEach(key=>{const option=document.createElement('option');option.value=key;option.textContent=key.toUpperCase()+' · '+label(key);select.append(option)});
      select.value=track.key;select.onchange=()=>{track.key=select.value;save();setStatus(roles[t]+' sound changed to '+label(track.key)+'.')};field.append(select);
      const mute=button('Mute','suite-button mute');mute.setAttribute('aria-label','Mute '+roles[t]);mute.setAttribute('aria-pressed',String(track.muted));mute.textContent=track.muted?'Muted':'Mute';
      mute.onclick=()=>{track.muted=!track.muted;mute.setAttribute('aria-pressed',String(track.muted));mute.textContent=track.muted?'Muted':'Mute';paintSteps();save()};
      control.append(field,mute);grid.append(control);
      for(let i=0;i<16;i++){const cell=button('','step-cell'+(i%4===0?' downbeat':''));cell.style.setProperty('--track-color',colors[t]);cell.dataset.t=t;cell.dataset.s=i;cell.setAttribute('aria-label',roles[t]+' step '+(i+1));cell.onclick=()=>{track.steps[i]=!track.steps[i];paintSteps();save()};grid.append(cell)}
    });
    paintSteps();markPlayhead(playhead);refreshControls();
  }
  function renderGroove(){renderGrid();audio.setScene(groove.scene);save()}
  function stopLoop(){
    loopId++;clearInterval(tickTimer);tickTimer=null;for(const t of timers)clearTimeout(t);timers.clear();
    const wasPlaying=running||preparing;running=false;preparing=false;markPlayhead(-1);refreshControls();
    if(wasPlaying)setStatus('Loop stopped. Edit or play again.');
  }
  window.addEventListener('patatap-stop',stopLoop);
  function scheduler(id){
    if(id!==loopId||!running)return;
    const ctx=audio.context;
    // Recover cleanly from background throttling instead of replaying missed beats.
    if(nextTime<ctx.currentTime-.05)nextTime=ctx.currentTime+.04;
    while(nextTime<ctx.currentTime+.10){
      const step=nextStep,when=nextTime;
      const active=groove.tracks.filter(t=>!t.muted&&t.steps[step]).map(t=>t.key);
      for(const key of active)audio.scheduleBuffer(decoded.get(key),when,.19);
      const timer=setTimeout(()=>{timers.delete(timer);if(id!==loopId||!running)return;markPlayhead(step);active.forEach(audio.visualHit)},Math.max(0,(when-ctx.currentTime)*1000));
      timers.add(timer);nextStep=(step+1)%16;nextTime+=60/groove.bpm/4;
    }
  }
  $('groove-play').onclick=async()=>{
    if(running||preparing)return;
    audio.stop();audio.unlock();if(!audio.context){setStatus('This browser does not support local audio.');return}
    const id=++loopId;preparing=true;refreshControls();setStatus('Preparing your four sound layers…');
    try{
      const names=[...new Set(groove.tracks.map(t=>t.key))];
      const data=await Promise.all(names.map(async key=>[key,await audio.prepare(key)]));
      if(id!==loopId)return;
      if(audio.context.state!=='running')throw Error('Audio context not running');
      decoded=new Map(data);preparing=false;running=true;nextStep=0;nextTime=audio.context.currentTime+.06;
      refreshControls();setStatus('Loop playing · edit steps, mute layers or change tempo live.');scheduler(id);tickTimer=setInterval(()=>scheduler(id),25);
    }catch{if(id===loopId){stopLoop();setStatus('Could not start the loop. Check the sounds and try again.')}}
  };
  $('groove-stop').onclick=()=>audio.stop();
  $('groove-reset').onclick=()=>{if(running||preparing)return;groove=GrooveAI.starter();renderGroove();setStatus('Starter groove loaded.')};
  $('groove-bpm').oninput=()=>{groove.bpm=Number($('groove-bpm').value);$('groove-bpm-label').textContent=groove.bpm+' BPM';save()};
  $('groove-scene').onchange=()=>{groove.scene=$('groove-scene').value;audio.setScene(groove.scene);save()};
  const check=$('check-ai'),generate=$('generate'),cancel=$('cancel'),prompt=$('prompt');
  const apiPresent=typeof globalThis.LanguageModel?.availability==='function'&&typeof globalThis.LanguageModel?.create==='function';
  check.disabled=!apiPresent;aiStatus.textContent=apiPresent?'Check local AI to get started.':'Local AI is unavailable here. You can still edit, play and export grooves.';
  function clearDraft(){candidate=null;$('ai-preview').hidden=true;$('draft-grid').replaceChildren();refreshControls()}
  function showDraft(data){
    candidate=data;$('draft-meta').textContent=data.bpm+' BPM · '+data.scene.toUpperCase();
    const draft=$('draft-grid');draft.replaceChildren();
    data.tracks.forEach((track,i)=>{
      const b=document.createElement('b');b.style.setProperty('--track-color',colors[i]);b.textContent=track.key.toUpperCase();b.title=roles[i]+' · '+label(track.key);draft.append(b);
      track.steps.forEach((on,j)=>{const s=document.createElement('span');s.style.setProperty('--track-color',colors[i]);if(on)s.className='on';s.title=roles[i]+' step '+(j+1)+(on?' on':' off');draft.append(s)});
    });
    draft.setAttribute('aria-label',data.tracks.map((t,i)=>roles[i]+' '+label(t.key)+': '+t.steps.map(Number).join('')).join('; '));
    $('ai-preview').hidden=false;refreshControls();
  }
  prompt.oninput=()=>{controller?.abort();clearDraft()};
  document.querySelectorAll('.example').forEach(b=>b.onclick=()=>{prompt.value=b.dataset.prompt;prompt.dispatchEvent(new Event('input'));prompt.focus()});
  check.onclick=async()=>{
    if(!apiPresent||check.disabled||controller)return;
    available=false;check.disabled=true;generate.disabled=true;refreshControls();aiStatus.textContent='Checking on-device support…';
    const state=await LocalAI.availability({language:'en'});
    check.disabled=false;check.textContent='Check again';available=['available','downloadable','downloading'].includes(state);
    generate.disabled=!available;generate.textContent=state==='available'||!available?'Compose':'Download & compose';
    aiStatus.textContent=state==='available'?'Ready on this device. Choose Compose.':available?'Choose Download & compose to prepare the local model.':'Local AI is not ready here. Manual tools still work.';refreshControls();
  };
  async function compose(variation=false){
    if(!available||controller)return;
    const input=prompt.value.trim();
    if(!variation&&!PatternAI.hasDescription(input)){clearDraft();aiStatus.textContent='Describe the sound using words, e.g. fast deep drum.';prompt.focus();return}
    clearDraft();controller=new AbortController();const signal=controller.signal;check.disabled=true;generate.disabled=true;cancel.disabled=false;refreshControls();aiStatus.textContent='Starting on-device model…';
    try{
      const request=variation?'Make a distinct musical variation of this current groove, keeping useful rhythmic motifs and changing at least one layer. Direction: '+(input||'More movement and contrast')+'. Current: '+JSON.stringify(GrooveAI.fromPattern(groove)):input;
      const output=await LocalAI.run(request,{language:'en',signal,systemPrompt:GrooveAI.systemPrompt(audio.samples),responseConstraint:GrooveAI.schema(keys),
        onProgress:n=>{aiStatus.textContent='Preparing the model: '+Math.round(n*100)+'%'},onGenerating:()=>{aiStatus.textContent='Composing four layers on this device…'}});
      if(signal.aborted)return;
      const draft=GrooveAI.parse(output,keys);showDraft(draft);aiStatus.textContent='Groove ready. Inspect the draft, then apply when stopped. No sound plays automatically.';
    }catch(e){aiStatus.textContent=e.name==='AbortError'?'Cancelled. Your arrangement is unchanged.':e.name==='GrooveOutputError'?'The model returned an invalid groove. Your arrangement is unchanged. Try Compose again.':'Local AI could not compose. Your arrangement is unchanged. Try again.'}
    finally{controller=null;check.disabled=!apiPresent;generate.disabled=!available;cancel.disabled=true;refreshControls()}
  }
  generate.onclick=()=>compose(false);$('variation').onclick=()=>compose(true);cancel.onclick=()=>controller?.abort();
  $('apply').onclick=()=>{if(!candidate||running||preparing)return;groove=candidate;clearDraft();renderGroove();aiStatus.textContent='AI groove applied. Play when ready, or edit the arrangement.';$('groove-play').focus();setStatus('AI arrangement loaded. Make it your own.')};
  // Export four bars from a snapshot using offline audio; never uploads sound.
  function wave(buffer){
    const len=buffer.length,ch=2,out=new ArrayBuffer(44+len*ch*2),view=new DataView(out);
    function word(offset,s){for(let i=0;i<s.length;i++)view.setUint8(offset+i,s.charCodeAt(i))}
    word(0,'RIFF');view.setUint32(4,out.byteLength-8,true);word(8,'WAVE');word(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,ch,true);view.setUint32(24,buffer.sampleRate,true);view.setUint32(28,buffer.sampleRate*ch*2,true);view.setUint16(32,ch*2,true);view.setUint16(34,16,true);word(36,'data');view.setUint32(40,len*ch*2,true);
    const channels=[buffer.getChannelData(0),buffer.getChannelData(1)];let pos=44;
    for(let i=0;i<len;i++)for(let c=0;c<ch;c++){const x=Math.max(-1,Math.min(1,channels[c][i]));view.setInt16(pos,x<0?x*32768:x*32767,true);pos+=2}
    return new Blob([out],{type:'audio/wav'});
  }
  $('export').onclick=async()=>{
    if(exporting)return;exporting=true;refreshControls();
    const snapshot=JSON.parse(JSON.stringify(groove));
    setStatus('Rendering four bars locally…');
    try{
      audio.unlock();if(!audio.context||!window.OfflineAudioContext)throw Error();
      const names=[...new Set(snapshot.tracks.filter(t=>!t.muted&&t.steps.some(Boolean)).map(t=>t.key))];
      if(!names.length){setStatus('Unmute at least one track with active steps to export.');return}
      const buffers=new Map(await Promise.all(names.map(async k=>[k,await audio.prepare(k)])));
      const interval=60/snapshot.bpm/4,duration=64*interval+Math.max(...Array.from(buffers.values(),b=>Math.min(b.duration,4)));
      const offline=new OfflineAudioContext(2,Math.ceil(duration*44100),44100);
      for(let i=0;i<64;i++)for(const track of snapshot.tracks){
        if(track.muted||!track.steps[i%16])continue;
        const source=offline.createBufferSource(),gain=offline.createGain();source.buffer=buffers.get(track.key);gain.gain.value=.19;source.connect(gain);gain.connect(offline.destination);source.start(i*interval,0,Math.min(source.buffer.duration,4));
      }
      const wav=wave(await offline.startRendering());const url=URL.createObjectURL(wav);const a=document.createElement('a');a.href=url;a.download='patatap-'+snapshot.bpm+'bpm.wav';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);setStatus('Four-bar WAV exported on this device.');
    }catch{setStatus('Could not render WAV. Try again after checking the sounds.')}
    finally{exporting=false;refreshControls()}
  };
  window.addEventListener('pagehide',()=>{controller?.abort();stopLoop()});
  renderGroove();
})();
