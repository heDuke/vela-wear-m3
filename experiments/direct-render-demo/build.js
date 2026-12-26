// SPDX-License-Identifier: Apache-2.0
// Builds round-only com.velam3.exp (zero-UI-PNG Wear M3 Settings reproduction) debug + release RPKs.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { generate, ICONS } = require('./gen');
const { ensureProbeFonts } = require('./fetch-probe-fonts');
const { sign } = require('../../tools/build-all');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'out/exp-direct-render');
const INPUT = path.join(OUT, 'build-input');

function cleanOldDevices() {
  if (!fs.existsSync(OUT)) return;
  for (const name of fs.readdirSync(OUT)) {
    if (/(?:pro|band10|band9)/.test(name)) {
      fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
    }
  }
  const prevDir = path.join(OUT, 'previews');
  if (fs.existsSync(prevDir)) {
    for (const name of fs.readdirSync(prevDir)) {
      if (!name.startsWith('round_')) fs.rmSync(path.join(prevDir, name), { force: true });
    }
  }
}

function prepare(srcDir) {
  fs.mkdirSync(INPUT, { recursive: true });
  const targetSrc = path.join(INPUT, 'src');
  fs.rmSync(targetSrc, { recursive: true, force: true });
  fs.cpSync(srcDir, targetSrc, { recursive: true });
  // Remove stale build artifacts so old pages (buttons/morph/probes) are never inspected or left behind.
  fs.rmSync(path.join(INPUT, 'build'), { recursive: true, force: true });
  fs.rmSync(path.join(INPUT, 'dist'), { recursive: true, force: true });
  fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(INPUT, 'package.json'));
  fs.mkdirSync(path.join(INPUT, 'sign'), { recursive: true });
  for (const f of ['private.pem', 'certificate.pem']) {
    fs.copyFileSync(path.join(ROOT, 'sign', f), path.join(INPUT, 'sign', f));
  }
  const dep = path.join(INPUT, 'node_modules');
  if (!fs.existsSync(dep)) {
    fs.symlinkSync(path.join(ROOT, 'node_modules'), dep, process.platform === 'win32' ? 'junction' : 'dir');
  }
}

function checkIconsInJs(jsText) {
  const missing = [];
  for (const [name, ch] of Object.entries(ICONS)) {
    const esc = '\\u' + ch.charCodeAt(0).toString(16).toLowerCase();
    const escUp = '\\u' + ch.charCodeAt(0).toString(16).toUpperCase();
    if (!jsText.includes(ch) && !jsText.includes(esc) && !jsText.includes(escUp)) {
      missing.push(name);
    }
  }
  return missing;
}

async function main() {
  sign();
  fs.mkdirSync(OUT, { recursive: true });
  cleanOldDevices();
  const fonts = await ensureProbeFonts();
  for (const f of fonts) {
    console.log(`font ${path.basename(f.file)}: ${f.bytes} B (${f.cached ? 'cached' : 'downloaded'})`);
  }
  const genRes = generate();
  const manifest = JSON.parse(fs.readFileSync(path.join(genRes.output, 'manifest.json'), 'utf8'));
  const versionName = manifest.versionName;
  for (const pg of genRes.pages) {
    const ux = fs.readFileSync(path.join(genRes.output, 'pages', pg, pg + '.ux'), 'utf8');
    if (/<image\b/.test(ux)) throw new Error('Unexpected <image> in round/' + pg);
  }
  prepare(genRes.output);
  const cli = require.resolve('aiot-toolkit/lib/bin.js');
  const report = [];
  for (const mode of ['debug', 'release']) {
    const logFile = path.join(OUT, `velam3exp-round-${mode}.log`);
    const started = Date.now();
    const r = spawnSync(process.execPath, [cli, mode === 'debug' ? 'build' : 'release'], {
      cwd: INPUT,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024
    });
    const log = (r.stdout || '') + (r.stderr || '');
    fs.writeFileSync(logFile, log, 'utf8');
    if (r.error || r.status !== 0 || !log.includes('build success:')) {
      throw new Error(`Build failed for round-${mode}:\n${log}`);
    }
    const produced = path.join(INPUT, 'dist', `com.velam3.exp.${mode}.${versionName}.rpk`);
    if (!fs.existsSync(produced) || fs.statSync(produced).mtimeMs + 1000 < started) {
      throw new Error('Missing or stale RPK: ' + produced);
    }
    const dest = path.join(OUT, `velam3exp-round-${mode}.rpk`);
    fs.copyFileSync(produced, dest);
    const bytes = fs.statSync(dest).size;
    const warnings = log.split('\n').filter(line => line.includes('🟠') && !line.includes('AIoT-IDE'));
    const fontWarnings = log.split('\n').filter(line => /font[-_ ]?face|fontFamily|robsemi|robmed|msym|\.ttf/i.test(line));
    const compiledIndexJs = path.join(INPUT, 'build/pages/index/index.js');
    const jsText = fs.existsSync(compiledIndexJs) ? fs.readFileSync(compiledIndexJs, 'utf8') : '';
    const rpkBuf = fs.readFileSync(dest);
    const missingIcons = checkIconsInJs(jsText);
    const fontCheck = {
      compiledHasFontface: /fontface/i.test(jsText),
      compiledHasRoboto600: /exp_roboto_600\.ttf/.test(jsText),
      compiledHasRoboto500: /exp_roboto_500\.ttf/.test(jsText),
      compiledHasSymbols: /exp_symbols\.ttf/.test(jsText),
      compiledHasIcons: missingIcons.length === 0,
      missingIcons,
      compiledHasAmpSound: jsText.includes('"Sound & vibration"'),
      compiledHasAmpSecurity: jsText.includes('"& security"'),
      compiledHasHtmlEntityAmp: jsText.includes('&amp;'),
      indexJsBytes: Buffer.byteLength(jsText, 'utf8'),
      rpkHasRoboto600: rpkBuf.includes(Buffer.from('common/exp_roboto_600.ttf')),
      rpkHasRoboto500: rpkBuf.includes(Buffer.from('common/exp_roboto_500.ttf')),
      rpkHasSymbols: rpkBuf.includes(Buffer.from('common/exp_symbols.ttf')),
      fontWarnings
    };
    report.push({ device: 'round', mode, versionName, file: path.relative(ROOT, dest).replaceAll('\\', '/'), bytes, warnings, fontCheck });
    console.log(`velam3exp-round-${mode} (v${versionName}): ${bytes} B (${(bytes / 1024).toFixed(1)} KB), warnings=${warnings.length}, fontCheck=${JSON.stringify(fontCheck)}`);
  }
  fs.writeFileSync(path.join(OUT, 'size-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

if (require.main === module) {
  main().catch(e => { console.error(e.message); process.exitCode = 1; });
}
