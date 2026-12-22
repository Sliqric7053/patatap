const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
test('frame removes finished circles and keeps visible circles animating', () => {
  const html = read('index.html');
  const paper = html.match(/<script type="text\/paperscript"[^>]*>([\s\S]*?)<\/script>/)[1];
  let removed = 0;
  const finished = () => ({ bounds: { width: .1 }, remove() { removed++; } });
  const visible = { bounds: { width: 10 }, fillColor: { hue: 1 }, scale(n) { this.bounds.width *= n; } };
  const circles = [finished(), visible, finished()];
  vm.runInNewContext(paper.slice(paper.indexOf('function onFrame')) + ';onFrame({});', { circles });
  assert.equal(removed, 2);
  assert.deepEqual(circles, [visible]);
  assert.equal(visible.bounds.width, 9);
});
