// SPDX-License-Identifier: GPL-3.0-or-later
const fs = require('node:fs');
const path = require('node:path');
const marker = '.vela-wear-m3-output.json';

function contains(base, target) {
  const rel = path.relative(base, target);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
}

// 解析已存在的父目录，避免通过 Windows junction 把输出嵌入输入目录。
function canonical(target) {
  if (fs.existsSync(target)) return fs.realpathSync(target);
  const parent = path.dirname(target);
  if (target === parent) throw Error('无法定位输出目录 ' + target);
  return path.join(canonical(parent), path.basename(target));
}

function checkOutput(output, input, replace) {
  const target = canonical(output);
  const source = fs.realpathSync(input);
  const library = fs.realpathSync(path.join(__dirname, '..'));
  if (contains(target, source) || contains(source, target) ||
      contains(library, target) || contains(target, library) ||
      contains(target, fs.realpathSync(process.cwd()))) {
    throw Error('Unsafe output directory ' + output);
  }
  const stat = fs.lstatSync(output, { throwIfNoEntry: false });
  if (!stat) return false;
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Unsafe output directory ' + output);
  if (!replace && fs.readdirSync(output).length) {
    const file = path.join(output, marker);
    let owned = false;
    try {
      owned = fs.lstatSync(file).isFile() &&
        JSON.parse(fs.readFileSync(file, 'utf8')).generator === 'vela-wear-m3';
    } catch { /* 缺失或损坏的标记不能授权覆盖。 */ }
    if (!owned) throw Error('Output is not owned by this generator: ' + output);
  }
  return true;
}

module.exports = function writeOutput(output, input, replace, render) {
  checkOutput(output, input, replace);
  const parent = path.dirname(output);
  fs.mkdirSync(parent, { recursive: true });
  const temp = fs.mkdtempSync(path.join(parent, '.vela-wear-m3-'));
  const next = path.join(temp, 'next'), old = path.join(temp, 'old');
  try {
    fs.mkdirSync(next);
    const result = render(next);
    fs.writeFileSync(path.join(next, marker), JSON.stringify({ generator: 'vela-wear-m3' }));
    const exists = checkOutput(output, input, replace);
    if (exists) fs.renameSync(output, old);
    try {
      fs.renameSync(next, output);
    } catch (error) {
      if (exists) fs.renameSync(old, output);
      throw error;
    }
    if (exists) fs.rmSync(old, { recursive: true, force: true });
    return result;
  } finally {
    // 回滚失败时保留原目录供恢复。
    if (!fs.existsSync(old)) fs.rmSync(temp, { recursive: true, force: true });
  }
};
