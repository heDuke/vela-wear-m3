// SPDX-License-Identifier: Apache-2.0
// Standalone round-only (466x466, 233dp) zero-UI-PNG Wear Material 3 Expressive Demo (com.velam3.exp).
// Reproduces the official Wear OS M3 Apps Design Kit List-Buttons ("Settings") screen.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const DEV = require(path.join(ROOT, 'packages/vela-wear-m3/tools/devices.json'));
const { C } = require(path.join(ROOT, 'packages/vela-wear-m3/tools/tokens.js'));
const G = require(path.join(ROOT, 'packages/vela-wear-m3/tools/geom.js'));
const LOGO_SRC = path.join(ROOT, 'docs/design/brand/sailboat-rounded-192.png');
const FONT_CACHE = path.join(ROOT, 'out/exp-direct-render/cache');
const FONTS = ['exp_roboto_500.ttf', 'exp_roboto_600.ttf', 'exp_symbols.ttf'];

// Verified Material Symbols Rounded PUA codepoints in exp_symbols.ttf cmap.
const ICONS = {
  wifi: '\uE63E',
  watch_vibration: '\uF467',
  location_on: '\uE0C8',
  person: '\uE7FD',
  music_note: '\uE405',
  error: '\uE000'
};

const d = DEV.round;
const k = d.k, W = d.W, H = d.H, Wdp = W / k, Hdp = H / k; // 466x466, 233x233dp, k=2.0
const dp = v => Math.round(v * k);
const P = G.pad(Wdp, Hdp); // { h: 13, v: 24 }
const HP = dp(P.h), CW = W - 2 * HP; // HP=26, CW=414

// ScrollIndicator geometry (ScrollIndicator.kt: edgePadding 2dp, stroke 6dp, height 50dp, gap 3dp).
const SI_SW = dp(6); // 12px
const SI_USABLE = W / 2 - dp(2); // 229px
const SI_RA = SI_USABLE - SI_SW / 2; // 223px
const SI_HALF_RAD = Math.asin((dp(50) - SI_SW) / (2 * SI_RA)); // cap-center chord 88px -> ~11.38deg
const SI_HALF_DEG = SI_HALF_RAD * 180 / Math.PI;
const SI_THUMB_FRAC = 0.28;
const SI_THUMB_HALF = SI_HALF_DEG * SI_THUMB_FRAC;
const SI_TRAVEL_DEG = SI_HALF_DEG * 2 * (1 - SI_THUMB_FRAC);
const SI_W = 34, SI_H = 132, SI_X = W - SI_W, SI_Y = 167; // narrow right-edge hit box so <list> receives touches
const SI_CHORD_HALF = Math.round((dp(50) - SI_SW) / 2); // 44px
const SI_TRACK_TOP = H / 2 - SI_CHORD_HALF; // 189px
const SI_TRACK_H = SI_CHORD_HALF * 2; // 88px
const SI_CAP_X = Math.round(W / 2 + Math.sqrt(SI_RA * SI_RA - SI_CHORD_HALF * SI_CHORD_HALF) - SI_SW / 2); // 446px
const SI_THUMB_H = Math.round(SI_RA * SI_THUMB_HALF * 2 * Math.PI / 180) + SI_SW; // ~36px
const SI_GAP_W = SI_SW + 4; // 16px
const SI_GAP_H = SI_THUMB_H + dp(6); // ~48px (+3dp black gap on each end)

const SCRIM_ALPHAS = [0.95, 0.88, 0.79, 0.68, 0.57, 0.45, 0.34, 0.24, 0.15, 0.08, 0.03];

// Exact 10-row layout heights shared between indexUx() and generate().
const ROW_H = [56, 76, 112, 112, 92, 112, 112, 24, 112, 148, 24, 112, 122];
const TOTAL_H = ROW_H.reduce((a, b) => a + b, 0);

// TLC LUT sampled directly from geom.js ResponsiveTransformationSpec (Hdp = 233).
const TLC_SPEC = G.tlcSpec(Hdp);
const TLC_EASE_LUT = Array.from({ length: 129 }, (_, i) => +TLC_SPEC.ease(i / 128).toFixed(5));

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

// Curved TimeText using Roboto Medium (0 PNG glyphs).
function ttHtml() {
  return [0, 1, 2, 3, 4].map(i => `<div class="tt${i}"><text class="ttc">${i === 2 ? ':' : '{{tt' + i + '}}'}</text></div>`).join('');
}
function ttCss() {
  const fs_ = dp(15), L = dp(18), rTop = W / 2 - dp(4), rMid = rTop - L / 2;
  const adv = [0.56, 0.56, 0.28, 0.56, 0.56].map(a => Math.round(a * fs_));
  const tot = adv.reduce((a, b) => a + b, 0);
  let acc = -tot / 2, out = '';
  adv.forEach((a, i) => {
    const mid = acc + a / 2; acc += a;
    const deg = (mid / rMid * 180 / Math.PI).toFixed(2);
    out += `.tt${i}{position:absolute;left:${Math.round(W / 2 - a / 2)}px;top:${Math.round(H / 2 - rTop)}px;width:${a}px;height:${L}px;transform:rotate(${deg}deg);transform-origin:${a / 2}px ${rTop}px;}\n`;
  });
  return out + `.ttc{width:${Math.max(...adv)}px;height:${L}px;font-family:robsemi;font-size:${fs_}px;line-height:${L}px;color:#CCCCCC;font-weight:normal;text-align:center;}\n`;
}

function scrimHtml() {
  return `<div class="ts0"></div>` + SCRIM_ALPHAS.map((_, i) => `<div class="ts${i + 1}"></div>`).join('');
}
function scrimCss() {
  return `.ts0{position:absolute;left:0px;top:0px;width:${W}px;height:30px;background-color:#000000;}\n`
    + SCRIM_ALPHAS.map((a, i) => `.ts${i + 1}{position:absolute;left:0px;top:${30 + i * 4}px;width:${W}px;height:4px;background-color:rgba(0,0,0,${a.toFixed(2)});}`).join('\n') + '\n';
}

// Zero-PNG curved ScrollIndicator: clipped true circular ring track + 2 unrotated round caps + black gap pill + thumb pill.
function pillAt(deg, w, h, cls) {
  const rad = deg * Math.PI / 180;
  const cx = W / 2 + SI_RA * Math.cos(rad) - SI_X;
  const cy = H / 2 + SI_RA * Math.sin(rad) - SI_Y;
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - h / 2);
  const rdeg = Math.round(deg);
  return `<div class="${cls}" style="left:${x}px;top:${y}px;transform:${`rotate(${rdeg}deg)`.replace(/"/g, '&quot;')};"></div>`;
}
function siHtml() {
  const thumbDeg = -SI_HALF_DEG + SI_THUMB_HALF;
  const gapPill = pillAt(thumbDeg, SI_GAP_W, SI_GAP_H, 'si-gap');
  const thumbPill = pillAt(thumbDeg, SI_SW, SI_THUMB_H, 'si-thumb');
  return `<div class="si-track-clip"><div class="si-ring"></div></div>`
    + `<div class="si-cap-t"></div><div class="si-cap-b"></div>`
    + `<div class="si-layer" style="{{siRot}}">${gapPill}${thumbPill}</div>`;
}
function siCss() {
  return `.si-track-clip{position:absolute;left:${SI_X}px;top:${SI_TRACK_TOP}px;width:${SI_W}px;height:${SI_TRACK_H}px;}\n`
    + `.si-ring{position:absolute;left:${W / 2 - SI_USABLE - SI_X}px;top:${H / 2 - SI_USABLE - SI_TRACK_TOP}px;width:${SI_USABLE * 2}px;height:${SI_USABLE * 2}px;background-color:rgba(0,0,0,0);border-width:${SI_SW}px;border-color:#333333;border-radius:${SI_USABLE}px;}\n`
    + `.si-cap-t{position:absolute;left:${SI_CAP_X}px;top:${SI_TRACK_TOP - SI_SW / 2}px;width:${SI_SW}px;height:${SI_SW}px;background-color:#333333;border-width:1px;border-color:#333333;border-radius:${SI_SW / 2}px;}\n`
    + `.si-cap-b{position:absolute;left:${SI_CAP_X}px;top:${SI_TRACK_TOP + SI_TRACK_H - SI_SW / 2}px;width:${SI_SW}px;height:${SI_SW}px;background-color:#333333;border-width:1px;border-color:#333333;border-radius:${SI_SW / 2}px;}\n`
    + `.si-layer{position:absolute;left:${SI_X}px;top:${SI_Y}px;width:${SI_W}px;height:${SI_H}px;transform-origin:${W / 2 - SI_X}px ${H / 2 - SI_Y}px;}\n`
    + `.si-gap{position:absolute;width:${SI_GAP_W}px;height:${SI_GAP_H}px;background-color:#000000;border-width:1px;border-color:#000000;border-radius:${SI_GAP_W / 2}px;transform-origin:${SI_GAP_W / 2}px ${SI_GAP_H / 2}px;}\n`
    + `.si-thumb{position:absolute;width:${SI_SW}px;height:${SI_THUMB_H}px;background-color:#CCCCCC;border-width:1px;border-color:#CCCCCC;border-radius:${SI_SW / 2}px;transform-origin:${SI_SW / 2}px ${SI_THUMB_H / 2}px;}\n`;
}

function collectClasses(templateHtml) {
  const used = new Set();
  const attrRe = /class="([^"]*)"/g;
  let m;
  while ((m = attrRe.exec(templateHtml))) {
    const val = m[1];
    const staticPart = val.replace(/\{\{[\s\S]*?\}\}/g, ' ');
    for (const tok of staticPart.split(/\s+/)) {
      if (tok && /^[A-Za-z0-9_-]+$/.test(tok)) used.add(tok);
    }
    const exprRe = /\{\{([\s\S]*?)\}\}/g;
    let em;
    while ((em = exprRe.exec(val))) {
      const strRe = /'([^']+)'|"([^"]+)"/g;
      let sm;
      while ((sm = strRe.exec(em[1]))) {
        const lit = sm[1] || sm[2];
        for (const tok of lit.split(/\s+/)) {
          if (tok && /^[A-Za-z0-9_-]+$/.test(tok)) used.add(tok);
        }
      }
    }
  }
  return used;
}

function pruneCss(css, templateHtml) {
  const used = collectClasses(templateHtml);
  const kept = [];
  const keyframes = [];
  const keptAnims = new Set();
  const lines = css.split(/\r?\n/);
  let inFontFace = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (inFontFace) {
      kept.push(line);
      if (trimmed.includes('}')) inFontFace = false;
      continue;
    }
    if (trimmed.startsWith('@font-face')) {
      kept.push(line);
      if (!trimmed.includes('}')) inFontFace = true;
      continue;
    }
    const kfMatch = trimmed.match(/^@keyframes\s+([A-Za-z0-9_-]+)\s*\{/);
    if (kfMatch) {
      keyframes.push({ name: kfMatch[1], line });
      continue;
    }
    const clsMatch = trimmed.match(/^\.([A-Za-z0-9_-]+)\s*\{/);
    if (clsMatch) {
      if (used.has(clsMatch[1])) {
        kept.push(line);
        const animMatch = trimmed.match(/animation-name\s*:\s*([A-Za-z0-9_-]+)/);
        if (animMatch) keptAnims.add(animMatch[1]);
      }
      continue;
    }
    kept.push(line);
  }
  for (const kf of keyframes) {
    if (keptAnims.has(kf.name)) kept.push(kf.line);
  }
  return kept.join('\n') + '\n';
}

function settingsCss() {
  return `
@font-face {
  font-family: robsemi;
  src: url('/common/exp_roboto_600.ttf');
}
@font-face {
  font-family: robmed;
  src: url('/common/exp_roboto_500.ttf');
}
@font-face {
  font-family: msym;
  src: url('/common/exp_symbols.ttf');
}
.page{width:${W}px;height:${H}px;background-color:${C.background};transform-origin:${W / 2}px ${H / 2}px;}
${scrimCss()}
.pg-in{animation-name:pgIn;animation-duration:350ms;animation-timing-function:cubic-bezier(0.05,0.7,0.1,1);}
@keyframes pgIn{0%{opacity:0;transform:scale(0.92);}100%{opacity:1;transform:scale(1);}}

.lst{position:absolute;left:0px;top:0px;width:${W}px;height:${H}px;flex-direction:column;}
.pad-t{width:${W}px;height:56px;}
.li-hdr{width:${W}px;height:76px;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:20px;}
.li-sub{width:${W}px;height:92px;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:24px;}
.li-btn{width:${W}px;height:112px;flex-direction:column;align-items:center;justify-content:center;}
.li-btn-tall{width:${W}px;height:148px;flex-direction:column;align-items:center;justify-content:center;}
.li-gap{width:${W}px;height:24px;}
.li-eb{width:${W}px;height:122px;}

.tlc{width:${CW}px;flex-direction:column;align-items:center;justify-content:center;transform-origin:${CW / 2}px 56px;}
.tlc-hdr{width:${CW}px;flex-direction:column;align-items:center;justify-content:center;transform-origin:${CW / 2}px 38px;}
.tlc-sub{width:${CW}px;flex-direction:column;align-items:center;justify-content:center;transform-origin:${CW / 2}px 46px;}
.tlc-tall{width:${CW}px;flex-direction:column;align-items:center;justify-content:center;transform-origin:${CW / 2}px 74px;}

.t-hdr{font-family:robsemi;font-size:32px;line-height:36px;font-weight:normal;color:${C.onBackground};text-align:center;}
.t-sub{font-family:robsemi;font-size:32px;line-height:36px;font-weight:normal;color:${C.onBackground};text-align:center;}

.btn{width:${CW}px;height:104px;flex-direction:row;align-items:center;justify-content:flex-start;padding-left:28px;padding-right:28px;border-width:1px;border-radius:52px;}
.btn-tall{width:${CW}px;height:140px;flex-direction:row;align-items:center;justify-content:flex-start;padding-left:28px;padding-right:28px;border-width:1px;border-radius:52px;}
.btn-cancel{width:354px;height:104px;flex-direction:row;align-items:center;justify-content:center;background-color:${C.secondaryContainer};border-width:1px;border-color:${C.secondaryContainer};border-radius:52px;}
.btn-confirm{position:absolute;left:${Math.round((W - 280) / 2)}px;top:${H - 6 - 112}px;width:280px;height:112px;}
.eb-top-clip{position:absolute;left:0px;top:0px;width:280px;height:40px;}
.eb-top{position:absolute;left:0px;top:0px;width:280px;height:80px;background-color:${C.primary};border-width:1px;border-color:${C.primary};border-radius:40px;}
.eb-clip{position:absolute;left:0px;top:40px;width:280px;height:72px;}
.eb-arc{position:absolute;left:0px;top:-140px;width:280px;height:280px;background-color:${C.primary};border-width:1px;border-color:${C.primary};border-radius:140px;transform:scaleY(0.514);transform-origin:140px 140px;}

.bt{background-color:${C.surfaceContainer};border-color:${C.surfaceContainer};}
.bpc{background-color:${C.primaryContainer};border-color:${C.primaryContainer};}

.ic{width:48px;height:48px;font-family:msym;font-size:44px;line-height:48px;font-weight:normal;text-align:center;}
.ic-pri{color:${C.primary};}
.ic-onpc{color:${C.onPrimaryContainer};}

.blab{margin-left:12px;width:${CW - 116}px;font-family:robmed;font-size:30px;line-height:36px;font-weight:normal;lines:1;text-overflow:ellipsis;}
.bcol{margin-left:12px;width:${CW - 116}px;flex-direction:column;justify-content:center;}
.t-pri{font-family:robmed;font-size:30px;line-height:36px;font-weight:normal;lines:1;text-overflow:ellipsis;}
.t-sec{font-family:robmed;font-size:26px;line-height:32px;font-weight:normal;opacity:0.88;lines:1;text-overflow:ellipsis;}
.t-cancel{font-family:robmed;font-size:30px;line-height:36px;font-weight:normal;color:${C.onSecondaryContainer};text-align:center;}
.t-confirm{position:absolute;left:0px;top:34px;width:280px;height:36px;font-family:robmed;font-size:30px;line-height:36px;font-weight:normal;color:${C.onPrimary};text-align:center;}
.c-onS{color:${C.onSurface};}
.c-onPC{color:${C.onPrimaryContainer};}

${ttCss()}
${siCss()}
`;
}

function runtimeJs() {
  return `// SPDX-License-Identifier: Apache-2.0
// Pure runtime helpers for round (466x466, 233dp) zero-PNG Wear M3 Settings demo.
const TLC_MIN_E = ${TLC_SPEC.minE.toFixed(5)};
const TLC_MAX_E = ${TLC_SPEC.maxE.toFixed(5)};
const TLC_MIN_T = ${TLC_SPEC.minT.toFixed(5)};
const TLC_MAX_T = ${TLC_SPEC.maxT.toFixed(5)};
const TLC_SCALE = ${TLC_SPEC.scale.toFixed(5)};
const TLC_ALPHA = ${TLC_SPEC.alpha.toFixed(5)};
const TLC_LUT = ${JSON.stringify(TLC_EASE_LUT)};
const H_PX = ${H};
const SI_TRAVEL = ${SI_TRAVEL_DEG.toFixed(3)};
const EB_BOTTOM = ${H - 6};
const EB_H = 112;
const EB_W = 280;
const W_PX = ${W};

export const IDENT = { opacity: 1, transform: JSON.stringify({ scale: 1 }) };
export const R_ST = Array.from({ length: 57 }, (_, i) => ({ borderRadius: i + 'px' }));
function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
export const CFM_ST = Array.from({ length: 11 }, (_, i) => {
  const t = (i / 10) * 0.14;
  const c = '#' + hex2(Math.round(233 - 200 * t)) + hex2(Math.round(221 - 206 * t)) + hex2(Math.round(255 - 183 * t));
  return { backgroundColor: c, borderColor: c };
});
export const CFM_REST = CFM_ST[0].backgroundColor;
const SI_ST = Array.from({ length: ${Math.ceil(SI_TRAVEL_DEG) + 1} }, (_, i) => ({ transform: JSON.stringify({ rotate: i + 'deg' }) }));

export function pad2(n) { return n < 10 ? '0' + n : '' + n; }

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeTlc(p) {
  const x = clamp01(p) * 128;
  const i = Math.floor(x);
  return i >= 128 ? 1 : lerp(TLC_LUT[i], TLC_LUT[i + 1], x - i);
}

export function tlcStyle(topPx, bottomPx) {
  const t = topPx / H_PX, b = bottomPx / H_PX, rel = b - t;
  const sr = clamp01((rel - TLC_MIN_E) / (TLC_MAX_E - TLC_MIN_E));
  const line = Math.min(lerp(TLC_MIN_T, TLC_MAX_T, sr), (1 + rel) / 2);
  let enc;
  if (b < 1 - t) enc = Math.min(b / line - 1, 0);
  else enc = Math.max(1 - (1 - t) / line, 0);
  if (enc === 0) return IDENT;
  const e = easeTlc(enc < 0 ? enc + 1 : 1 - enc);
  const sc = Math.round(lerp(TLC_SCALE, 1, e) * 1000) / 1000;
  const op = Math.round(lerp(TLC_ALPHA, 1, e) * 1000) / 1000;
  return { opacity: op, transform: JSON.stringify({ scale: sc }) };
}

export function siRotate(fraction) {
  return SI_ST[Math.round(clamp01(fraction) * SI_TRAVEL)];
}

export function springAt(m, now) {
  const dt = Math.max(0, (now - m.t0) / 1000);
  const w = Math.sqrt(m.ex);
  const d0 = m.x0 - m.target;
  const c2 = m.v0 + w * d0;
  const e = Math.exp(-w * dt);
  const x = m.target + (d0 + c2 * dt) * e;
  const v = (c2 - w * (d0 + c2 * dt)) * e;
  const done = Math.abs(x - m.target) < 0.002 && Math.abs(v) < 0.02;
  return { x: done ? m.target : x, v: done ? 0 : v, done };
}

export function pressRadiusStyle(r0, r1, p) {
  const t = clamp01(p);
  let r = t <= 0 ? r0 : t >= 1 ? r1 : Math.round((r0 + (r1 - r0) * t) / 2) * 2;
  r = r < 0 ? 0 : r > 56 ? 56 : r;
  return R_ST[r];
}

export function confirmPressColor(p) {
  return CFM_ST[Math.round(clamp01(p) * 10)].backgroundColor;
}

function ebEase(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

// Pre-allocated 57-frame EdgeButton stretching LUT (idx = 0..56, h = idx * 2px),
// approximating androidx EdgeButton.kt ShapeHelper + EdgeButtonShape + ScreenScaffold.
const EB_HIDDEN = { show: false };
const EB_FRAMES = Array.from({ length: 57 }, (_, idx) => {
  const h = idx * 2;
  if (h <= 8) return EB_HIDDEN;
  const fade = clamp01(1 - h / 92);
  const ell = (116 + (h - 92) * 1.42) * (1 - fade) + h * fade;
  const ry = Math.max(4, Math.min(h - 4, Math.round(ell / 2)));
  const r = h - ry;
  const rx = Math.min(140, Math.max(r + 8, Math.round(Math.sqrt(ry * 272.2))));
  const w = rx * 2;
  const cOp = +ebEase((h - 8) / 52).toFixed(2);
  const tOp = +ebEase((h - 60) / 16).toFixed(2);
  const sx = +(w / EB_W).toFixed(3);
  const sy = +(ry / 140).toFixed(3);
  return {
    show: true,
    w, h, r, ry,
    box: { left: Math.round((W_PX - w) / 2) + 'px', top: (EB_BOTTOM - h) + 'px', width: w + 'px', height: h + 'px', opacity: cOp },
    tc: { width: w + 'px', height: r + 'px' },
    top: { width: w + 'px', height: (r * 2) + 'px', borderRadius: r + 'px', backgroundColor: CFM_REST, borderColor: CFM_REST },
    bc: { top: r + 'px', width: w + 'px', height: ry + 'px' },
    arc: { left: Math.round((w - EB_W) / 2) + 'px', transform: JSON.stringify({ scaleX: sx, scaleY: sy }), backgroundColor: CFM_REST, borderColor: CFM_REST },
    txt: { top: Math.max(4, Math.round((h - 36) / 2) - 4) + 'px', width: w + 'px', opacity: tOp }
  };
});

export function edgeButtonFrame(sy, maxY) {
  const avail = Math.max(0, Math.min(EB_H, EB_H - (maxY - sy)));
  return EB_FRAMES[Math.round(avail / 2)];
}
`;
}

function indexUx() {
  // Exact 10-row layout matching M3 Wear OS Apps Design Kit List-Buttons ("Settings").
  // Indices: 0=pad-t, 1=hdr, 2=c0, 3=c1, 4=sub, 5=c2, 6=c3, 7=gap1, 8=c4, 9=c5, 10=gap2, 11=cancel, 12=confirm(exempt), 13=pad-b
  const heights = ROW_H;
  const tops = [];
  let sum = 0;
  heights.forEach(h => { tops.push(sum); sum += h; });
  const maxY = Math.max(0, sum - H);
  const tlcRows = [1, 2, 3, 4, 5, 6, 8, 9, 11]; // Confirm EdgeButton (12) stays full-scale at bottom bezel.

  const tpl = `<template>
  <div class="page pg-in">
    <list class="lst" onscroll="onScroll" onscrolltop="onTop" onscrollbottom="onBottom">
      <list-item type="pt" class="pad-t"></list-item>
      <list-item type="hdr" class="li-hdr">
        <div class="tlc-hdr" style="{{tlc.r1}}"><text class="t-hdr">Settings</text></div>
      </list-item>
      <list-item type="c0" class="li-btn">
        <div class="tlc" style="{{tlc.r2}}">
          <div class="btn bt" style="{{fb.c0}}" ontouchstart="dn('c0')" ontouchend="up('c0')" ontouchmove="cancelPress" onclick="tap('Connectivity')">
            <text class="ic ic-pri">${ICONS.wifi}</text>
            <text class="blab c-onS">Connectivity</text>
          </div>
        </div>
      </list-item>
      <list-item type="c1" class="li-btn">
        <div class="tlc" style="{{tlc.r3}}">
          <div class="btn bt" style="{{fb.c1}}" ontouchstart="dn('c1')" ontouchend="up('c1')" ontouchmove="cancelPress" onclick="tap('Sound &amp; vibration')">
            <text class="ic ic-pri">${ICONS.watch_vibration}</text>
            <text class="blab c-onS">Sound &amp; vibration</text>
          </div>
        </div>
      </list-item>
      <list-item type="sub" class="li-sub">
        <div class="tlc-sub" style="{{tlc.r4}}"><text class="t-sub">Permissions</text></div>
      </list-item>
      <list-item type="c2" class="li-btn">
        <div class="tlc" style="{{tlc.r5}}">
          <div class="btn bt" style="{{fb.c2}}" ontouchstart="dn('c2')" ontouchend="up('c2')" ontouchmove="cancelPress" onclick="tap('Location')">
            <text class="ic ic-pri">${ICONS.location_on}</text>
            <text class="blab c-onS">Location</text>
          </div>
        </div>
      </list-item>
      <list-item type="c3" class="li-btn">
        <div class="tlc" style="{{tlc.r6}}">
          <div class="btn bt" style="{{fb.c3}}" ontouchstart="dn('c3')" ontouchend="up('c3')" ontouchmove="cancelPress" onclick="tap('Accounts &amp; security')">
            <text class="ic ic-pri">${ICONS.person}</text>
            <div class="bcol">
              <text class="t-pri c-onS">Accounts</text>
              <text class="t-pri c-onS">&amp; security</text>
            </div>
          </div>
        </div>
      </list-item>
      <list-item type="g1" class="li-gap"></list-item>
      <list-item type="c4" class="li-btn">
        <div class="tlc" style="{{tlc.r8}}">
          <div class="btn bpc" style="{{fb.c4}}" ontouchstart="dn('c4')" ontouchend="up('c4')" ontouchmove="cancelPress" onclick="cycleRingtone">
            <text class="ic ic-onpc">${ICONS.music_note}</text>
            <div class="bcol">
              <text class="t-pri c-onPC">Watch ringtone</text>
              <text class="t-sec c-onPC">{{ringtone}}</text>
            </div>
          </div>
        </div>
      </list-item>
      <list-item type="c5" class="li-btn-tall">
        <div class="tlc-tall" style="{{tlc.r9}}">
          <div class="btn-tall bpc" style="{{fb.c5}}" ontouchstart="dn('c5')" ontouchend="up('c5')" ontouchmove="cancelPress" onclick="toggleAlerts">
            <text class="ic ic-onpc">${ICONS.error}</text>
            <div class="bcol">
              <text class="t-pri c-onPC">Wireless emergency</text>
              <text class="t-pri c-onPC">alerts</text>
              <text class="t-sec c-onPC">{{alertsOn ? 'On' : 'Off'}}</text>
            </div>
          </div>
        </div>
      </list-item>
      <list-item type="g2" class="li-gap"></list-item>
      <list-item type="can" class="li-btn">
        <div class="tlc" style="{{tlc.r11}}">
          <div class="btn-cancel" style="{{fb.cancel}}" ontouchstart="dn('cancel')" ontouchend="up('cancel')" ontouchmove="cancelPress" onclick="tap('Cancel')">
            <text class="t-cancel">Cancel</text>
          </div>
        </div>
      </list-item>
      <list-item type="cfm" class="li-eb"></list-item>
    </list>
    <div class="btn-confirm" if="{{ebShow}}" style="{{ebBox}}" ontouchstart="dn('confirm')" ontouchend="up('confirm')" ontouchmove="cancelPress" onclick="tap('Confirm')">
      <div class="eb-top-clip" style="{{ebTc}}"><div class="eb-top" style="{{ebTop}}"></div></div>
      <div class="eb-clip" style="{{ebBc}}"><div class="eb-arc" style="{{ebArc}}"></div></div>
      <text class="t-confirm" style="{{ebTxt}}">Confirm</text>
    </div>
    ${scrimHtml()}
    ${siHtml()}
    ${ttHtml()}
  </div>
</template>`;

  return `${tpl}
<style>${pruneCss(settingsCss(), tpl)}</style>
<script>
import prompt from '@system.prompt'
import { IDENT, R_ST, CFM_REST, pad2, tlcStyle, siRotate, springAt, pressRadiusStyle, confirmPressColor, edgeButtonFrame } from '../../common/m3-exp.js'

const ROW_H = ${JSON.stringify(heights)};
const ROW_TOP = ${JSON.stringify(tops)};
const TLC_ROWS = ${JSON.stringify(tlcRows)};
const MAX_Y = ${maxY};
const RINGTONES = ['Calisto', 'Luna', 'Oberon'];
let active = false, clockTimer = null, motionTimer = null, scrollTimer = null;
let scrollDirty = false, lastScrollFlush = 0, pendingSy = 0;
let motions = {}, ringIdx = 0;
let ebCur = edgeButtonFrame(0, MAX_Y), cfmColor = CFM_REST;

function initFb() { return { c0: R_ST[52], c1: R_ST[52], c2: R_ST[52], c3: R_ST[52], c4: R_ST[52], c5: R_ST[52], cancel: R_ST[52] }; }
function initTlc() {
  const o = {};
  for (let i = 0; i < TLC_ROWS.length; i++) o['r' + TLC_ROWS[i]] = IDENT;
  return o;
}

function applyEb(vm, f, col) {
  if (vm.ebShow !== f.show) vm.ebShow = f.show;
  if (!f.show) return;
  if (vm.ebBox !== f.box) vm.ebBox = f.box;
  if (vm.ebTc !== f.tc) vm.ebTc = f.tc;
  if (vm.ebBc !== f.bc) vm.ebBc = f.bc;
  if (vm.ebTxt !== f.txt) vm.ebTxt = f.txt;
  if (col === CFM_REST) {
    if (vm.ebTop !== f.top) vm.ebTop = f.top;
    if (vm.ebArc !== f.arc) vm.ebArc = f.arc;
  } else {
    vm.ebTop = { width: f.top.width, height: f.top.height, borderRadius: f.top.borderRadius, backgroundColor: col, borderColor: col };
    vm.ebArc = { left: f.arc.left, transform: f.arc.transform, backgroundColor: col, borderColor: col };
  }
}

function applyTlc(vm, sy) {
  for (let i = 0; i < TLC_ROWS.length; i++) {
    const idx = TLC_ROWS[i];
    const key = 'r' + idx;
    const st = tlcStyle(ROW_TOP[idx] - sy, ROW_TOP[idx] - sy + ROW_H[idx]);
    const prev = vm.tlc[key];
    if (!prev || prev.opacity !== st.opacity || prev.transform !== st.transform) {
      vm.tlc[key] = st;
    }
  }
  const rot = siRotate(MAX_Y > 0 ? sy / MAX_Y : 0);
  if (vm.siRot !== rot) {
    vm.siRot = rot;
  }
  const eb = edgeButtonFrame(sy, MAX_Y);
  if (eb !== ebCur) {
    ebCur = eb;
    applyEb(vm, eb, cfmColor);
  }
}

export default {
  private: {
    tt0: '0', tt1: '0', tt3: '0', tt4: '0',
    tlc: initTlc(), siRot: siRotate(0),
    fb: initFb(), pressId: '',
    ebShow: false, ebBox: {}, ebTc: {}, ebTop: {}, ebBc: {}, ebArc: {}, ebTxt: {},
    ringtone: RINGTONES[0],
    alertsOn: true
  },
  onInit() {
    this.updateClock();
    ebCur = edgeButtonFrame(0, MAX_Y);
    cfmColor = CFM_REST;
    applyTlc(this, 0);
  },
  onShow() {
    active = true;
    this.startClock();
  },
  onHide() { this.cleanup(); },
  onDestroy() { this.cleanup(); },
  cleanup() {
    active = false;
    if (clockTimer) { clearTimeout(clockTimer); clockTimer = null; }
    if (motionTimer) { clearInterval(motionTimer); motionTimer = null; }
    if (scrollTimer) { clearTimeout(scrollTimer); scrollTimer = null; }
    scrollDirty = false;
    lastScrollFlush = 0;
    pendingSy = 0;
    motions = {};
    this.pressId = '';
    this.fb = initFb();
    cfmColor = CFM_REST;
    applyEb(this, ebCur, cfmColor);
  },
  startClock() {
    this.updateClock();
    if (!clockTimer) {
      clockTimer = setTimeout(() => { clockTimer = null; this.startClock(); }, 60000 - Date.now() % 60000);
    }
  },
  updateClock() {
    const dt = new Date();
    const s = pad2(dt.getHours()) + ':' + pad2(dt.getMinutes());
    this.tt0 = s[0]; this.tt1 = s[1]; this.tt3 = s[3]; this.tt4 = s[4];
  },
  onScroll(e) {
    if (!active) return;
    pendingSy = Math.max(0, Math.min(MAX_Y, (e && e.scrollY) || 0));
    this.cancelPress();
    scrollDirty = true;
    const elapsed = Date.now() - lastScrollFlush;
    if (lastScrollFlush === 0 || elapsed >= 33) {
      if (scrollTimer) { clearTimeout(scrollTimer); scrollTimer = null; }
      this.flushScroll();
    } else if (!scrollTimer) {
      scrollTimer = setTimeout(() => { scrollTimer = null; this.flushScroll(); }, Math.max(1, 33 - elapsed));
    }
  },
  flushScroll() {
    if (!active || !scrollDirty) return;
    scrollDirty = false;
    lastScrollFlush = Date.now();
    applyTlc(this, pendingSy);
  },
  onTop() { this.onScroll({ scrollY: 0 }); },
  onBottom() { this.onScroll({ scrollY: MAX_Y }); },
  dn(id, r0, r1) {
    if (this.pressId && this.pressId !== id) this.anim(this.pressId, 0);
    this.pressId = id;
    const a0 = typeof r0 === 'number' ? r0 : 52;
    const a1 = typeof r1 === 'number' ? r1 : 16;
    this.anim(id, 1, a0, a1);
  },
  up(id) {
    if (this.pressId !== id) return;
    this.pressId = '';
    this.anim(id, 0);
  },
  cancelPress() {
    if (!this.pressId) return;
    const id = this.pressId;
    this.pressId = '';
    this.anim(id, 0);
  },
  anim(id, target, r0, r1) {
    const now = Date.now();
    const m = motions[id] || (motions[id] = { x: 0, v: 0, target: 0, ex: 0, x0: 0, v0: 0, t0: now, r0: 52, r1: 16 });
    if (typeof r0 === 'number') m.r0 = r0;
    if (typeof r1 === 'number') m.r1 = r1;
    if (m.ex) { const cur = springAt(m, now); m.x = cur.x; m.v = cur.v; }
    m.x0 = m.x; m.v0 = m.v; m.t0 = now; m.target = target; m.ex = target ? 12600 : 260; m.rest = false;
    const moving = this.tickMotion();
    if (moving && !motionTimer) motionTimer = setInterval(() => this.tickMotion(), 33);
  },
  tickMotion() {
    if (!active) return false;
    const now = Date.now();
    let moving = false;
    Object.keys(motions).forEach(id => {
      const m = motions[id];
      if (m.rest) return;
      const cur = springAt(m, now);
      m.x = cur.x; m.v = cur.v;
      if (id === 'confirm') {
        const col = confirmPressColor(cur.x);
        if (cfmColor !== col) {
          cfmColor = col;
          applyEb(this, ebCur, col);
        }
      } else {
        const st = pressRadiusStyle(m.r0, m.r1, cur.x);
        if (this.fb[id] !== st) this.fb[id] = st;
      }
      if (cur.done) m.rest = true;
      else moving = true;
    });
    if (!moving && motionTimer) { clearInterval(motionTimer); motionTimer = null; }
    return moving;
  },
  cycleRingtone() {
    ringIdx = (ringIdx + 1) % RINGTONES.length;
    this.ringtone = RINGTONES[ringIdx];
    this.tap('Ringtone: ' + this.ringtone);
  },
  toggleAlerts() {
    this.alertsOn = !this.alertsOn;
    this.tap('Alerts: ' + (this.alertsOn ? 'On' : 'Off'));
  },
  tap(name) {
    try { prompt.showToast({ message: name, duration: 1200 }); } catch (e) {}
  }
}
</script>
`;
}

function generate(outDir = path.join(ROOT, 'out/exp-direct-render/src-round')) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'common'), { recursive: true });
  fs.copyFileSync(LOGO_SRC, path.join(outDir, 'common/logo.png'));
  for (const f of FONTS) {
    const src = path.join(FONT_CACHE, f);
    if (!fs.existsSync(src)) {
      throw new Error('Missing cached font ' + src + '; run node experiments/direct-render-demo/fetch-probe-fonts.js first');
    }
    fs.copyFileSync(src, path.join(outDir, 'common', f));
  }
  write(path.join(outDir, 'manifest.json'), JSON.stringify({
    package: 'com.velam3.exp',
    name: 'M3直渲',
    versionName: '0.2.0',
    versionCode: 13,
    minPlatformVersion: 1200,
    minAPILevel: 1,
    icon: '/common/logo.png',
    deviceTypeList: ['watch'],
    features: [
      { name: 'system.prompt' }
    ],
    config: { logLevel: 'log', designWidth: W },
    router: {
      entry: 'pages/index',
      pages: {
        'pages/index': { component: 'index', launchMode: 'singleTask' }
      }
    },
    display: { backgroundColor: '#000000' }
  }, null, 2) + '\n');
  write(path.join(outDir, 'app.ux'), '<script>\nexport default { onCreate() {} }\n</script>\n');
  write(path.join(outDir, 'common/m3-exp.js'), runtimeJs());
  write(path.join(outDir, 'pages/index/index.ux'), indexUx());
  return { device: 'round', output: outDir, W, H, maxY: Math.max(0, TOTAL_H - H), pages: ['index'] };
}

if (require.main === module) {
  const r = generate();
  console.log('generated ' + r.device + ' (' + r.W + 'x' + r.H + ', ' + r.pages.length + ' page, maxY=' + r.maxY + ') -> ' + path.relative(ROOT, r.output));
}

module.exports = { generate, ICONS };
