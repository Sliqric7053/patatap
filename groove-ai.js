/* AI output is declarative musical data, never executable code. */
(function(root){
  'use strict';
  const beats=Array.from({length:16},(_,i)=>i.toString(2).padStart(4,'0'));
  const tempos=[60,70,80,90,100,110,120,125,130,140,150,160,170,180];
  const scenes=['orbit','prism','wave'];
  const roles=['Foundation','Pulse','Texture','Accent'];
  function schema(keys){
    return {type:'object',properties:{
      bpm:{type:'integer',enum:tempos},scene:{type:'string',enum:scenes},
      tracks:{type:'array',minItems:4,maxItems:4,items:{type:'object',properties:{
        key:{type:'string',enum:keys},beats:{type:'array',minItems:4,maxItems:4,items:{type:'string',enum:beats}}
      },required:['key','beats'],additionalProperties:false}}
    },required:['bpm','scene','tracks'],additionalProperties:false};
  }
  function parse(output,keys){
    try{
      const data=JSON.parse(output);
      if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==3||
        !tempos.includes(data.bpm)||!scenes.includes(data.scene)||
        !Array.isArray(data.tracks)||data.tracks.length!==4)throw Error();
      const tracks=data.tracks.map((t,i)=>{
        if(!t||Object.keys(t).length!==2||!keys.includes(t.key)||!Array.isArray(t.beats)||t.beats.length!==4||t.beats.some(b=>!beats.includes(b)))throw Error();
        return {key:t.key,steps:t.beats.join('').split('').map(v=>v==='1'),muted:false};
      });
      if(!tracks.some(t=>t.steps.some(Boolean)))throw Error();
      return {bpm:data.bpm,scene:data.scene,tracks};
    }catch{const e=new Error('Invalid groove output');e.name='GrooveOutputError';throw e}
  }
  function systemPrompt(samples){
    const map=Object.entries(samples).map(([k,v])=>k+'='+v.replace(/\.mp3$/,'')).join(', ');
    return 'You are a musician composing a one-bar 16-step loop, in four layers: foundation, pulse, texture, accent. Pick BPM to match the request and a visual scene orbit, prism or wave. Each track picks an actual sample key plus four four-bit groups representing beats: 1=play, 0=rest. Different keys, sparse layers, occasional syncopation. Use 1000 for hits on quarter notes, 0010 for offbeats. Use 0000 for a silent beat. Avoid all tracks striking at once repeatedly. Example: {"bpm":120,"scene":"prism","tracks":[{"key":"s","beats":["1000","0000","1000","0000"]},{"key":"d","beats":["0000","1000","0000","1000"]},{"key":"e","beats":["0010","0010","0010","0010"]},{"key":"o","beats":["0000","0000","0000","0001"]}]}. Samples: '+map+'.';
  }
  function fromPattern(g){
    return {bpm:g.bpm,scene:g.scene,tracks:g.tracks.map(t=>({key:t.key,beats:[0,4,8,12].map(i=>t.steps.slice(i,i+4).map(Number).join(''))}))};
  }
  function validateSaved(data,keys){
    if(!data||!Number.isInteger(data.bpm)||data.bpm<60||data.bpm>180||!scenes.includes(data.scene)||!Array.isArray(data.tracks)||data.tracks.length!==4)return null;
    if(data.tracks.some(t=>!t||!keys.includes(t.key)||!Array.isArray(t.steps)||t.steps.length!==16||t.steps.some(x=>typeof x!=='boolean')||typeof t.muted!=='boolean'))return null;
    return {bpm:data.bpm,scene:data.scene,tracks:data.tracks.map(t=>({key:t.key,steps:[...t.steps],muted:t.muted}))};
  }
  // An original, hand-authored starter groove, not AI output.
  function starter(){
    return {bpm:120,scene:'orbit',tracks:[['s','1000100010001000'],['d','0000100000001000'],['q','0010001000100010'],['o','0000000000000001']].map(([key,bits])=>({key,steps:bits.split('').map(x=>x==='1'),muted:false}))};
  }
  const api=Object.freeze({schema,parse,systemPrompt,fromPattern,validateSaved,starter,roles,scenes});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GrooveAI=api;
})(globalThis);
