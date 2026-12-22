const test = require('node:test');
const assert = require('node:assert/strict');
const {hasDescription, schema, systemPrompt, parse} = require('./pattern-ai');
const keys = ['q', 'w', 'e', 'r'];
test('valid rhythm descriptions, rejects blank and numeric-only prompts', () => {
  for (const input of ['fast deep drum', 'drum n bass', '4/4 beat', 'schnell', '软节奏']) assert.equal(hasDescription(input), true);
  for (const input of ['', ' ', '12345', '1/2', '♥', null]) assert.equal(hasDescription(input), false);
});
test('schema constrains size and actual pad keys', () => {
  const s = schema(keys);
  assert.deepEqual(s.required, ['steps']);
  assert.deepEqual(s.properties.steps, {type:'array',minItems:4,maxItems:16,items:{type:'string',enum:keys}});
  assert.equal(s.additionalProperties, false);
  assert.match(systemPrompt({q:'bubbles.mp3', w:'flash-1.mp3'}), /q=bubbles, w=flash 1/);
});
test('accept valid patterns at both limits, repeating pads', () => {
  for (const length of [4,8,16]) {
    const steps = Array.from({length}, (_,i)=>keys[i%keys.length]);
    assert.deepEqual(parse(JSON.stringify({steps}), keys), steps);
  }
});
test('reject malformed, invalid, oversized, extra fields and non-string values', () => {
  const invalid = ['q w e r','```json\n{"steps":["q","w","e","r"]}\n```','null','["q","w","e","r"]',
    '{"steps":["q","w","e"]}','{"steps":["q","w","e","X"]}','{"steps":["q","w","e",1]}',
    '{"steps":["q","w","e","r"],"other":true}', JSON.stringify({steps:Array(17).fill('q')})];
  for (const input of invalid) assert.throws(()=>parse(input, keys), {name:'PatternOutputError'});
});
