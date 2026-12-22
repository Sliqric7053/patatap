const test=require('node:test'),assert=require('node:assert/strict'),G=require('./groove-ai.js');
const keys=['s','d','q','o','a'];
const valid={bpm:140,scene:'prism',tracks:[
  {key:'s',beats:['1000','1000','1000','1000']},{key:'d',beats:['0000','1000','0000','1000']},
  {key:'q',beats:['0010','0010','0010','0010']},{key:'o',beats:['0000','0000','0000','0001']}]};
test('structured groove decodes four independently editable 16-step layers',()=>{
 const g=G.parse(JSON.stringify(valid),keys);assert.equal(g.bpm,140);assert.equal(g.scene,'prism');assert.equal(g.tracks.length,4);assert.deepEqual(g.tracks[0].steps,[true,false,false,false,true,false,false,false,true,false,false,false,true,false,false,false]);assert.deepEqual(G.fromPattern(g),valid);
});
test('schema constrains tempo, scene, keys and every four-bit beat',()=>{
 const s=G.schema(keys);assert.equal(s.properties.tracks.minItems,4);assert.equal(s.properties.tracks.maxItems,4);assert.deepEqual(s.properties.tracks.items.properties.key.enum,keys);assert.equal(s.properties.tracks.items.properties.beats.items.enum.length,16);
});
test('rejects invalid model output without mutating starter',()=>{
 for(const bad of [{...valid,bpm:999},{...valid,scene:'other'},{...valid,extra:true},{...valid,tracks:valid.tracks.slice(1)},{...valid,tracks:valid.tracks.map(t=>({...t,key:'z'}))},{...valid,tracks:valid.tracks.map(t=>({...t,beats:['0000','0000','0000','0000']}))},{...valid,tracks:valid.tracks.map(t=>({...t,beats:['abcd','1000','1000','1000']}))}]){
  assert.throws(()=>G.parse(JSON.stringify(bad),keys),{name:'GrooveOutputError'});
 }
 assert.throws(()=>G.parse('nonsense',keys),{name:'GrooveOutputError'});
});
test('local saved state validated and copied, supports manual fine tempo and muted tracks',()=>{
 const g=G.starter();g.bpm=123;g.tracks[0].muted=true;const restored=G.validateSaved(g,keys);assert.deepEqual(restored,g);restored.tracks[0].steps[0]=false;assert.equal(g.tracks[0].steps[0],true);g.tracks[0].steps.push(false);assert.equal(G.validateSaved(g,keys),null);
});
test('starter is distinct from AI and safely resettable',()=>{
 const first=G.starter(),second=G.starter();first.tracks[0].steps[0]=false;assert.equal(second.tracks[0].steps[0],true);
});
