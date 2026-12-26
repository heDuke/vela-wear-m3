// SPDX-License-Identifier: Apache-2.0
// Downloads tiny OFL-1.1 / Apache-2.0 TrueType font subsets into gitignored out/exp-direct-render/cache/.
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '../..');
const CACHE_DIR = path.join(ROOT, 'out/exp-direct-render/cache');
const SUBSET_TEXT = '0123456789: &ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const SEMI_SUBSET_TEXT = '0123456789: SettingsPermissions';
const ICON_NAMES = 'error,location_on,music_note,person,watch_vibration,wifi';
const LEGACY_UA = 'Mozilla/5.0 (Linux; U; Android 4.1.1; en-gb; Build/KLP) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Safari/534.30';

const FONTS = [
  {
    file: 'exp_roboto_600.ttf',
    cssUrl: 'https://fonts.googleapis.com/css2?family=Roboto:wght@600&text=' + encodeURIComponent(SEMI_SUBSET_TEXT),
    label: 'Roboto SemiBold 600 header/clock subset (OFL-1.1)'
  },
  {
    file: 'exp_roboto_500.ttf',
    cssUrl: 'https://fonts.googleapis.com/css2?family=Roboto:wght@500&text=' + encodeURIComponent(SUBSET_TEXT),
    label: 'Roboto Medium 500 (OFL-1.1)'
  },
  {
    file: 'exp_symbols.ttf',
    cssUrl: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=' + ICON_NAMES,
    label: 'Material Symbols Rounded 6-icon subset (Apache-2.0)'
  }
];

const STALE_CACHE = ['exp_pixel.ttf', 'exp_roboto.ttf', 'exp_roboto_400.ttf'];

function isValidFont(buf) {
  if (!buf || buf.length < 16) return false;
  const sig = buf.subarray(0, 4).toString('hex');
  const asc = buf.subarray(0, 4).toString('ascii');
  return sig === '00010000' || asc === 'true' || asc === 'OTTO';
}

function fetchUrl(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchUrl(res.headers.location, headers));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode + ' for ' + url));
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.setTimeout(20000, () => req.destroy(new Error('Timeout fetching ' + url)));
    req.on('error', reject);
  });
}

async function downloadFont(entry, force = false) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const dest = path.join(CACHE_DIR, entry.file);
  if (!force && fs.existsSync(dest)) {
    const existing = fs.readFileSync(dest);
    if (isValidFont(existing)) {
      return { file: dest, bytes: existing.length, cached: true };
    }
  }
  const cssBuf = await fetchUrl(entry.cssUrl, { 'User-Agent': LEGACY_UA });
  const cssText = cssBuf.toString('utf8');
  const m = cssText.match(/url\((https:\/\/[^)]+)\)\s*format\('truetype'\)/);
  if (!m) {
    throw new Error('Could not find TrueType URL for ' + entry.file + ' in response:\n' + cssText.slice(0, 400));
  }
  const fontBuf = await fetchUrl(m[1], { 'User-Agent': LEGACY_UA });
  if (!isValidFont(fontBuf)) {
    throw new Error('Downloaded data for ' + entry.file + ' is not a valid TTF/OTF (header ' + fontBuf.subarray(0, 4).toString('hex') + ')');
  }
  fs.writeFileSync(dest, fontBuf);
  return { file: dest, bytes: fontBuf.length, cached: false };
}

async function ensureProbeFonts(force = false) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  for (const stale of STALE_CACHE) {
    const p = path.join(CACHE_DIR, stale);
    if (fs.existsSync(p)) fs.rmSync(p, { force: true });
  }
  const results = [];
  for (const entry of FONTS) {
    const r = await downloadFont(entry, force);
    results.push({ ...entry, ...r });
  }
  return results;
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  ensureProbeFonts(force).then(res => {
    for (const r of res) {
      console.log(`${r.file}: ${r.bytes} B (${r.cached ? 'cached' : 'downloaded'}) - ${r.label}`);
    }
  }).catch(e => {
    console.error(e.message);
    process.exitCode = 1;
  });
}

module.exports = { ensureProbeFonts, CACHE_DIR, FONTS };
