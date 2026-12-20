#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 heDuke. Upstream material retains its own terms; see NOTICE.
const fs = require('node:fs');
const path = require('node:path');
const { generate } = require('..');
const help = `用法
  vela-wear-m3 init [--example minimal|media] [--out template]
  vela-wear-m3 gen [--input template] [--out src]
                   [--device round|pro|band10|band9] [--animation basic|enhanced]
  vela-wear-m3 --help | --version

init 只创建新的模板目录，默认使用 minimal 示例。请先在应用目录安装构建工具。
gen 默认使用 round 和 basic。只编译可信模板，重新生成会替换已标记的输出目录。`;

function main([command, ...args]) {
  if (['--version', '-v'].includes(command) && !args.length) return require('../package.json').version;
  if (!command || ['--help', '-h'].includes(command)) return help;
  if (!['init', 'gen'].includes(command)) throw Error('未知命令 ' + command);
  if (args.includes('--help') || args.includes('-h')) return help;
  const allowed = command === 'init' ? ['example', 'out'] : ['input', 'out', 'device', 'animation'];
  const options = Object.create(null);
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i], key = flag.slice(2), value = args[i + 1];
    if (!flag.startsWith('--') || !allowed.includes(key)) throw Error('未知选项 ' + flag);
    if (key in options) throw Error('重复选项 ' + flag);
    if (!value?.trim() || value.startsWith('--')) throw Error('缺少参数值 ' + flag);
    options[key] = value;
  }
  if (command === 'gen') {
    const { input, out: output, device, animation } = options;
    return JSON.stringify(generate({ input, output, device, animation }));
  }
  const { example = 'minimal', out = 'template' } = options;
  if (!['minimal', 'media'].includes(example)) throw Error('示例仅支持 minimal 或 media');
  const target = path.resolve(out);
  const source = path.resolve(__dirname, '../examples', example, 'template');
  if (fs.existsSync(target)) throw Error('目录已存在，请用 --out 指定新目录 ' + target);
  fs.cpSync(source, target, { recursive: true, force: false, errorOnExist: true });
  return JSON.stringify({ example, input: target });
}

try {
  console.log(main(process.argv.slice(2)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
