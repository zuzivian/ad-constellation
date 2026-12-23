#!/usr/bin/env node
// Zero-dependency regression tests for the data gate: node scripts/test-check-data.js
// Writes deliberately broken copies of prototype/data.js to a temp folder (the real
// file is never touched) and asserts check-data.js exits 1 and names each problem.
const assert = require('assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');

const check = path.join(__dirname, 'check-data.js');
const data = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'data.js'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'check-data-'));

// Each case appends a mutation that runs after data.js builds window.AD.
function run(name, mutation = '') {
  const file = path.join(tmp, name + '.js');
  fs.writeFileSync(file, data + '\n;(function (A) {' + mutation + '})(window.AD);\n');
  const r = spawnSync(process.execPath, [check, file], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

let failures = 0;
function test(name, fn) {
  try { fn(); console.log(`ok ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
}
function broken(name, mutation, expect) {
  test(name, () => {
    const r = run(name, mutation);
    assert.equal(r.code, 1, 'expected exit 1, got ' + r.code + '\n' + r.out);
    assert.match(r.out, expect);
  });
}

test('unchanged copy passes', () => {
  const r = run('clean');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /data\.js OK/);
});
broken('org row without a source URL', `A.ORGS[0][8] = '';`,
  /no https source — no source, no row/);
broken('org row with a non-https source', `A.ORGS[0][8] = 'http://example.com';`,
  /no https source/);
broken('chokepoint fact without src', `A.SEGMENTS[0].chokepoints[0].src = '';`,
  /chokepoint ".+": no src — facts need a named source/);
broken('edge to an unknown id', `A.links.push({ source: A.nodes[0].id, target: 'No Such Org', kind: 'capability' });`,
  /edge .+ → No Such Org: endpoint is not a node/);
broken('unknown investor key on a row', `A.ORGS[0][3].push('nosuchfund');`,
  /unknown investor key "nosuchfund"/);
broken('money edge without evidence URL', `
  const row = A.ORGS.find(r => r[4].length);
  delete A.EDGE_SRC[row[0] + '>' + row[4][0]];`,
  /buyer edge has no evidence URL/);

fs.rmSync(tmp, { recursive: true, force: true });
if (failures) { console.error(`${failures} check-data test(s) failed`); process.exit(1); }
console.log('check-data.js rejects every broken copy');
