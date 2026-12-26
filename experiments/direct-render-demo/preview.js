// SPDX-License-Identifier: Apache-2.0
// Chrome design previews for round-only com.velam3.exp Settings demo (NOT Vela emulator or real-device captures).
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const { chromium } = require('playwright-core');
const { generate } = require('./gen');

const OUT = path.resolve(__dirname, '../../out/exp-direct-render/previews');
const W = 466, H = 466;
const MOCK_NOW = new Date(2026, 0, 1, 9, 30, 0).getTime();

function loadExpPage(srcDir, page) {
  const source = fs.readFileSync(path.join(srcDir, 'pages', page, page + '.ux'), 'utf8');
  const common = fs.readFileSync(path.join(srcDir, 'common/m3-exp.js'), 'utf8').replace(/export /g, '');
  const script = source.match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/^import .*$/gm, '')
    .replace('export default', 'const definition =');
  let now = MOCK_NOW, next = 0;
  const timers = new Map();
  const schedule = (fn, delay, repeat) => { const id = ++next; timers.set(id, { fn, due: now + delay, repeat }); return id; };
  class ClockDate extends Date {
    constructor(...args) { super(args.length ? args[0] : now); }
    static now() { return now; }
  }
  const ctx = {
    console, Date: ClockDate, JSON, Math,
    prompt: { showToast() {} },
    setTimeout: (fn, ms) => schedule(fn, ms || 0, 0),
    clearTimeout: id => timers.delete(id),
    setInterval: (fn, ms) => schedule(fn, ms, ms),
    clearInterval: id => timers.delete(id)
  };
  const def = vm.runInNewContext(common + '\n' + script + '\ndefinition', ctx);
  const state = def.private || def.data || {};
  Object.keys(def).forEach(k => { if (typeof def[k] === 'function') state[k] = def[k].bind(state); });
  const advance = ms => {
    const target = now + ms;
    let guard = 0;
    while (++guard < 5000) {
      let entry = null, id = null;
      for (const [key, t] of timers) if (t.due <= target && (!entry || t.due < entry.due)) { id = key; entry = t; }
      if (!entry) break;
      now = entry.due;
      if (entry.repeat) entry.due += entry.repeat; else timers.delete(id);
      entry.fn();
    }
    now = target;
  };
  if (state.onInit) state.onInit();
  return { source, state, advance };
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const genRes = generate();
  const maxY = genRes.maxY;

  // Regression check: Vela appends the TouchEvent object as the 2nd arg to dn('c0').
  {
    const check = loadExpPage(genRes.output, 'index');
    check.state.onShow();
    check.state.dn('c0', { touches: [] });
    check.advance(40);
    const midR = check.state.fb.c0 && check.state.fb.c0.borderRadius;
    const midVal = parseInt(midR, 10);
    if (!midR || midR.includes('NaN') || !/^\d+px$/.test(midR) || !(midVal < 52)) {
      throw new Error('Regression check failed: pressed borderRadius=' + midR + ' (expected < 52px)');
    }
    check.state.up('c0');
    check.advance(600);
    const endR = check.state.fb.c0 && check.state.fb.c0.borderRadius;
    if (endR !== '52px') {
      throw new Error('Regression check failed: released borderRadius=' + endR + ' (expected 52px)');
    }
    if (check.state.ebShow !== false) {
      throw new Error('Regression check failed: expected ebShow=false at scrollY=0, got ' + check.state.ebShow);
    }
    check.state.onScroll({ scrollY: maxY - 76 });
    check.advance(40);
    const earlyW = parseInt(check.state.ebBox.width, 10);
    if (check.state.ebShow !== true || check.state.ebBox.height !== '36px' || check.state.ebBox.top !== '424px' || !(earlyW < 180) || check.state.ebTxt.opacity !== 0) {
      throw new Error('Regression check failed: early reveal state ebShow=' + check.state.ebShow + ' ebBox=' + JSON.stringify(check.state.ebBox) + ' ebTxt=' + JSON.stringify(check.state.ebTxt));
    }
    check.state.onScroll({ scrollY: maxY - 46 });
    check.advance(40);
    const midW = parseInt(check.state.ebBox.width, 10);
    if (check.state.ebShow !== true || check.state.ebBox.height !== '66px' || check.state.ebBox.top !== '394px' || !(midW > 180 && midW < 250) || !(check.state.ebTxt.opacity > 0 && check.state.ebTxt.opacity < 1)) {
      throw new Error('Regression check failed: mid reveal state ebShow=' + check.state.ebShow + ' ebBox=' + JSON.stringify(check.state.ebBox) + ' ebTxt=' + JSON.stringify(check.state.ebTxt));
    }
    check.state.onScroll({ scrollY: maxY });
    check.advance(40);
    if (check.state.ebShow !== true || check.state.ebBox.top !== '348px' || check.state.ebBox.width !== '280px' || check.state.ebBox.height !== '112px' || check.state.ebBox.opacity !== 1 || check.state.ebTxt.opacity !== 1) {
      throw new Error('Regression check failed: bottom state ebShow=' + check.state.ebShow + ' ebBox=' + JSON.stringify(check.state.ebBox) + ' ebTxt=' + JSON.stringify(check.state.ebTxt));
    }
    check.state.dn('confirm', { touches: [] });
    check.advance(40);
    const cfmMidTop = check.state.ebTop && check.state.ebTop.backgroundColor;
    const cfmMidArc = check.state.ebArc && check.state.ebArc.backgroundColor;
    if (!cfmMidTop || cfmMidTop === '#E9DDFF' || cfmMidTop !== cfmMidArc || !/^#[0-9A-F]{6}$/.test(cfmMidTop)) {
      throw new Error('Regression check failed: confirm pressed state top=' + JSON.stringify(check.state.ebTop) + ' arc=' + JSON.stringify(check.state.ebArc));
    }
    check.state.up('confirm');
    check.advance(600);
    const cfmEndTop = check.state.ebTop && check.state.ebTop.backgroundColor;
    const cfmEndArc = check.state.ebArc && check.state.ebArc.backgroundColor;
    if (cfmEndTop !== '#E9DDFF' || cfmEndArc !== '#E9DDFF') {
      throw new Error('Regression check failed: confirm released state top=' + JSON.stringify(check.state.ebTop) + ' arc=' + JSON.stringify(check.state.ebArc));
    }
    check.state.onHide();
    console.log('regression ok: dn(id, evt) -> mid=' + midR + ', released=' + endR + '; confirm mid=' + cfmMidTop + ', released=' + cfmEndTop + '; eb early=(w=' + earlyW + ',h=36,t=424) mid=(w=' + midW + ',h=66,t=394) bottom=(w=280,h=112,t=348,op=1)');
  }

  const server = http.createServer((req, res) => {
    if (req.url === '/') { res.setHeader('Content-Type', 'text/html'); return res.end('<html></html>'); }
    if (req.url.startsWith('/common/') && req.url.endsWith('.ttf')) {
      const safeName = path.basename(decodeURIComponent(req.url));
      const f = path.join(genRes.output, 'common', safeName);
      if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', 'font/ttf');
      return fs.createReadStream(f).pipe(res);
    }
    res.statusCode = 404; res.end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'),
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const shots = [
      { name: 'settings-top', scrollY: 0 },
      { name: 'settings-mid', scrollY: 360 },
      { name: 'settings-reveal-early', scrollY: maxY - 76 },
      { name: 'settings-reveal', scrollY: maxY - 46 },
      { name: 'settings-bottom', scrollY: maxY }
    ];
    for (const shot of shots) {
      const sy = Math.max(0, Math.min(maxY, shot.scrollY));
      const model = loadExpPage(genRes.output, 'index');
      model.state.onShow();
      if (sy) model.state.onScroll({ scrollY: sy });
      model.advance(1);
      const state = JSON.parse(JSON.stringify(model.state));
      model.state.onHide();
      const template = model.source.match(/<template>([\s\S]*?)<\/template>/)[1];
      const rawCss = model.source.match(/<style>([\s\S]*?)<\/style>/)[1];
      const css = rawCss.replace(/url\('\/common\/([^']+)'\)/g, `url('http://127.0.0.1:${port}/common/$1')`);
      await page.goto('http://127.0.0.1:' + port + '/');
      await page.setContent(`<html><head><style>*{box-sizing:border-box;border-style:solid;border-width:0;flex-shrink:1}html,body{margin:0;background:#000;color:#fff;font-family:sans-serif}div,list,list-item,stack{display:flex;position:relative}.eb-top-clip,.eb-clip,.si-track-clip{overflow:hidden}list-item{flex-shrink:0}list{overflow-y:auto;scrollbar-width:none}text{display:block;white-space:pre-wrap}${css}</style></head><body><template id="ux">${template}</template><main id="screen"></main></body></html>`);
      await page.evaluate(({ state, scrollY }) => {
        const evalExpr = exp => Function('s', 'with(s){return (' + exp + ')}')(state);
        const interp = v => v.replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => { const x = evalExpr(e); return x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x); });
        function build(el) {
          if (el.nodeType === 3) return document.createTextNode(interp(el.textContent));
          if (el.nodeType !== 1) return document.createTextNode('');
          if (el.hasAttribute('if')) {
            const cond = el.getAttribute('if').replace(/^\{\{|\}\}$/g, '');
            if (!evalExpr(cond)) return document.createComment('if');
          }
          const out = document.createElement(el.tagName.toLowerCase());
          for (const at of el.attributes) {
            if (at.name.startsWith('on') || at.name === 'if') continue;
            if (at.name === 'style' && /^\{\{/.test(at.value)) {
              const obj = evalExpr(at.value.replace(/^\{\{|\}\}$/g, ''));
              for (const [k, v] of Object.entries(obj)) {
                if (k === 'transform') {
                  const t = JSON.parse(v);
                  out.style.transform = Object.entries(t).map(([tk, tv]) => tk + '(' + tv + ')').join(' ');
                } else out.style[k] = v;
              }
            } else out.setAttribute(at.name, interp(at.value));
          }
          for (const ch of el.childNodes) out.append(build(ch));
          return out;
        }
        const main = document.getElementById('screen');
        main.style.cssText = 'width:466px;height:466px;overflow:hidden;position:relative;border-radius:50%;';
        main.append(build(document.getElementById('ux').content.firstElementChild));
        const list = document.querySelector('list');
        if (list) list.scrollTop = scrollY || 0;
        for (const el of document.querySelectorAll('.pg-in')) {
          el.style.animation = 'none';
          el.style.opacity = '1';
          el.style.transform = 'scale(1)';
        }
        return document.fonts.ready;
      }, { state, scrollY: sy });
      await page.screenshot({ path: path.join(OUT, `round_${shot.name}.png`) });
      console.log('preview round_' + shot.name + '.png (scrollY=' + sy + ')');
    }
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
