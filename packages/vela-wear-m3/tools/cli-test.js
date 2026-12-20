// SPDX-License-Identifier: GPL-3.0-or-later
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { generate } = require('..');
const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'vela CLI ')));
const cli = path.resolve(__dirname, '../bin/vela-wear-m3.js');
function run(status, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8' });
  assert.equal(result.status, status, result.stderr || args.join(' '));
  return (status ? result.stderr : result.stdout).trim();
}
try {
  assert.equal(run(0, '--version'), require('../package.json').version);
  assert.match(run(0, 'gen', '--help'), /band10/);
  for (const args of [['bad'], ['gen','--device'], ['gen','--device','constructor'],
    ['gen','--device','round','--device','pro'], ['gen','--replace'], ['init','--example','../']]) {
    run(1, ...args);
  }
  const input = JSON.parse(run(0, 'init')).input;
  run(1, 'init');
  run(0, 'init', '--example', 'media', '--out', 'media template');
  const { output } = JSON.parse(run(0, 'gen'));
  assert.equal(output, path.join(dir, 'src'));
  run(0, 'gen', '--input', 'media template', '--out', 'media src', '--device', 'band9');
  assert.throws(() => generate({input,output:path.join(input,'src'),replace:true}), /Unsafe/);
  assert.throws(() => generate({input,output:dir,replace:true}), /Unsafe/);
  const file = path.join(output, 'manifest.json');
  const original = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(path.join(input, 'pages/index/index.m3.tpl'), 'invalid');
  assert.match(run(1,'gen'), /pages\/index\/index.m3.tpl/);
  assert.equal(fs.readFileSync(file,'utf8'), original);
  fs.writeFileSync(path.join(output, '.vela-wear-m3-output.json'), '{}');
  assert.throws(() => generate({input,output}), /not owned/);
  assert.equal(fs.readFileSync(file,'utf8'), original);
  console.log('CLI、路径保护及失败回滚通过');
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
