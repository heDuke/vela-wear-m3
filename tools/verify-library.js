// Independent tarball consumption is the release gate, not a workspace-only require.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process');
const composeTest=spawnSync(process.execPath,[path.join(__dirname,'../packages/vela-wear-m3/tools/compose-test.js')],{encoding:'utf8'});
if(composeTest.status)throw Error(composeTest.stderr||composeTest.stdout);
const root=path.resolve(__dirname,'..'),lib=path.join(root,'packages/vela-wear-m3'),dest=path.join(root,'out/library-consumer');
fs.mkdirSync(dest,{recursive:true});
const npmCli=process.env.npm_execpath||path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
const npmArgs=['pack',lib,'--json','--pack-destination',dest,'--cache',path.join(root,'out/npm-cache')];
const packed=spawnSync(fs.existsSync(npmCli)?process.execPath:'npm',fs.existsSync(npmCli)?[npmCli,...npmArgs]:npmArgs,{encoding:'utf8',maxBuffer:8*1024*1024});if(packed.error||packed.status!==0)throw packed.error||Error(packed.stderr);
const raw=JSON.parse(packed.stdout),receipt=Array.isArray(raw)?raw:[raw['vela-wear-m3']||raw],archive=path.join(dest,receipt[0].filename);
const licenseFiles=['LICENSE','NOTICE','THIRD_PARTY_NOTICES.md','licenses/Apache-2.0.txt','licenses/NotoSansSC-OFL.txt','licenses/GoogleSansFlex-OFL.txt'];
for(const name of licenseFiles)assert(receipt[0].files.some(x=>x.path===name),'tarball missing '+name);
assert(!receipt[0].files.some(x=>x.path==='DEMO-EXCEPTION.md'),'旧版 GPL 集成许可不应随 Apache-2.0 包分发');
assert(!receipt[0].files.some(x=>/\.cache|private\.pem|node_modules|^template\//.test(x.path)),'tarball must exclude SDK/cache/secrets/Demo');
const extracted=path.resolve(dest,'package');assert(path.dirname(extracted)===dest,'unsafe extraction cleanup');
if(fs.existsSync(extracted))fs.rmSync(extracted,{recursive:true,force:true});
const extract=spawnSync('tar',['-xf',archive,'-C',dest],{encoding:'utf8'});if(extract.status)throw Error(extract.stderr);
const independent=require(path.join(dest,'package'));
assert.equal(require(path.join(dest,'package/package.json')).license,'Apache-2.0');
assert.deepEqual(fs.readFileSync(path.join(dest,'package/LICENSE')),fs.readFileSync(path.join(lib,'licenses/Apache-2.0.txt')));
let configurations=0;
for(const device of Object.keys(independent.devices))for(const animation of ['basic','enhanced']){
 const output=path.join(dest,'generated',device+'-'+animation);
 independent.generate({input:path.join(dest,'package/examples/minimal/template'),output,device,animation});
 const page=fs.readFileSync(path.join(output,'pages/index/index.ux'),'utf8');assert(page.includes('onclick="toggle"'));assert(!/#component|#include|@\{|\$\[/.test(page));
 assert.equal(JSON.parse(fs.readFileSync(path.join(output,'manifest.json'))).minAPILevel,animation==='basic'?1:2);
 const legal=path.join(output,'common/legal/vela-wear-m3');
 assert.deepEqual(fs.readFileSync(path.join(legal,'LICENSE.txt')),fs.readFileSync(path.join(lib,'LICENSE')));
 for(const name of ['NOTICE.txt','THIRD_PARTY_NOTICES.md.txt','licenses/Apache-2.0.txt','licenses/NotoSansSC-OFL.txt','licenses/GoogleSansFlex-OFL.txt'])assert(fs.existsSync(path.join(legal,name)),name);
 assert(!fs.existsSync(path.join(legal,'DEMO-EXCEPTION.md.txt')));
 configurations++;
 const media=path.join(dest,'generated',device+'-'+animation+'-media');
 independent.generate({input:path.join(dest,'package/examples/media/template'),output:media,device,animation});
 for(const pg of ['index','player','podcast','audio','volume','volumelabel','output']){const ux=fs.readFileSync(path.join(media,'pages',pg,pg+'.ux'),'utf8');assert(!/#component|#include|#set|@\{|\$\[|\$\(/.test(ux),'media '+pg+' unexpanded');}
 const player=fs.readFileSync(path.join(media,'pages/player/player.ux'),'utf8');
 assert(player.includes('onclick="mdPlayTap"')&&player.includes('onclick="mdNextTap"')&&player.includes('<marquee id="mdMarquee"'));
 assert(fs.readFileSync(path.join(media,'pages/podcast/podcast.ux'),'utf8').includes('md_fwd30_24.png'));
 const audioUx=fs.readFileSync(path.join(media,'pages/audio/audio.ux'),'utf8');assert(audioUx.includes("import audio from '@system.audio'")&&audioUx.includes("import volume from '@system.volume'"));
 // P2 PlayerScreen: settings row, volume level (arc on round, bar elsewhere), paused circle ring, 0 % start dot
 assert(player.includes('onclick="mdOutTap"')&&player.includes('onclick="mdMoreTap"')&&player.includes('class="md-lv {{mdLvCls}}"'),'media-player markup');
 assert(device==='round'?player.includes('/common/img/lv_ind.png'):player.includes('class="md-bar"')&&!player.includes('lv_ind'),'volume level: arc on round, bar elsewhere');
 const ringImgs=animation==='enhanced'?['md_wq0','md_wq3','md_ring_tc']:['md_wqs','md_wq3','md_wqe','md_ring_t'];
 for(const n of [...ringImgs,'md_cq0','md_cqe','md_cring_t','md_rdot','md_tdot','md_badge_down','md_set_off_24d'])assert(player.includes('/common/img/'+n+'.png')&&fs.existsSync(path.join(media,'common/img',n+'.png')),n);
 if(animation==='enhanced')assert(player.includes('class="md-rot"')&&player.includes('mdRotStart()'),'enhanced wavy ring rotation');
 assert(!player.includes('md_vol_up_24'),'media-settings must copy only the icons of the chosen variant');
 assert(/\.md-pdis \{background-color:#272629;border-color:#272629;\}/.test(player),'disabled container = onSurface 16 % over black');
 assert(/\.md-sbon \{background-color:#3B393D;border-color:#3B393D;\}/.test(player),'settings container = onSurface 24 % over black');
 for(const img of fs.readFileSync(path.join(media,'pages/player/player.ux'),'utf8').match(/\/common\/img\/md_[A-Za-z0-9_]+\.png/g))assert(fs.existsSync(path.join(media,img)),img);
 // P3 VolumeScreen: Stepper keys with VolumeUp/Down (primary), rangeChanged hook, level arc on round / bar elsewhere,
 // DeviceButton (no icon on bands) or the "音量" label, @system.volume binding
 const vol=fs.readFileSync(path.join(media,'pages/volume/volume.ux'),'utf8'),voll=fs.readFileSync(path.join(media,'pages/volumelabel/volumelabel.ux'),'utf8');
 assert(vol.includes("import vsVolume from '@system.volume'")&&vol.includes('rangeChanged(v){')&&vol.includes('this.rangeChanged(this.stepValue)'),'volume-screen binding + hook');
 for(const n of ['md_vs_up_24','md_vs_up_24d','md_vs_down_24','md_vs_down_24d'])assert(vol.includes('/common/img/'+n+'.png')&&fs.existsSync(path.join(media,'common/img',n+'.png')),n);
 assert(device==='round'?vol.includes('class="md-lvi"'):vol.includes('class="md-bar"')&&!vol.includes('class="md-lvi"'),'volume-screen level: arc on round, bar elsewhere');
 assert(vol.includes('onclick="volDeviceTap"')&&vol.includes('class="vs-dic"')===!device.startsWith('band'),'DeviceButton icon only on watches');
 assert(voll.includes('class="vs-lab"')&&!voll.includes('vs-dev'),'label variant');
 assert(new RegExp('\\.vs-dn \\{[^}]*font-weight:bold;[^}]*lines:'+(device.startsWith('band')?1:2)+';text-overflow:ellipsis;').test(vol),'DeviceButton name: bold, 2 lines (bands 1) + ellipsis');
 if(device.startsWith('band')){
  const k=independent.devices[device].k,fs=Math.round(13*k),lh=Math.round(16*k);
  assert(vol.includes('"max":'+(independent.devices[device].W-2*Math.round(18*k))),'band DeviceButton margin 18dp');
  assert(new RegExp('\\.vs-dn \\{[^}]*font-size:'+fs+'px;line-height:'+lh+'px;').test(vol),'band DeviceButton name labelMedium→13/16 (capsule type scale)');
  assert(vol.includes('"fs":'+fs)&&vol.includes('"lh":'+lh),'band DeviceButton runtime fs/lh 13/16 dp');
 } else {
  assert(new RegExp('\\.vs-dn \\{[^}]*font-size:'+Math.round(15*independent.devices[device].k)+'px;').test(vol),'watch DeviceButton name labelMedium 15dp');
 }
 // P4: one vertical scroll (player screen, then MediaActions + MediaQueue), IconToggleButton row, output picker,
 // press squish (sqPress) on Buttons / IconButtons, Lottie click frames for prev / next on enhanced only
 assert(player.includes('<scroll id="mlScroll" class="ml-scroll"')&&player.includes('class="ml-screen"')&&player.includes("onclick=\"maTap('like')\"")&&player.includes('onclick="mqTap($item.id)"'),'P4 player scroll column');
 assert(!/class="ml-screen">[\s\S]*?class="md-lv /.test(player),'volume level stays outside the scroll');
 for(const n of ['md_ma_liket_24','md_ma_liked_24','md_ma_shuf_24','md_ma_shuft_24','md_ma_rep_24','md_ma_rept_24','md_ma_rep1_24'])assert(player.includes('/common/img/'+n+'.png')&&fs.existsSync(path.join(media,'common/img',n+'.png')),n);
 assert(player.includes('/common/img/md_ma_queue_24.png')===!device.startsWith('band'),'Up next card icon only on watches');
 assert(player.includes('sqPress(id,r0,r1,kIn,kOut)')&&player.includes("ontouchstart=\"mdSbDown('mdOut')\""),'press squish');
 assert(player.includes('/common/img/md_next_l9.png')===(animation==='enhanced')&&fs.existsSync(path.join(media,'common/img/md_next_l1.png'))===(animation==='enhanced'),'Lottie frames on enhanced only');
  if(animation==='enhanced')assert(player.includes('<stack class="md-lb">')&&player.includes('mdTapFlush')&&player.includes('tapDefer'),'Lottie frames pre-mounted, prev/next callback deferred');
  assert(player.includes('/common/img/md_pp_l3.png')===(animation==='enhanced'),'play/pause Lottie frames on enhanced only');
  assert(player.includes('/common/img/md_mf_'+(device.startsWith('band')?'c':'u')+'2.png')===(animation==='enhanced')&&player.includes('mdMfTo(0,5600)'),'press morph frames on enhanced only');
  {const se=player.lastIndexOf('</scroll>'),ts=player.indexOf('class="tt-scrim" src="/common/img/top_scrim.png"');assert(se>0&&ts>se,'MediaColumn: TimeText top scrim (the list-page fade) drawn over the scroll')}
  assert(player.includes('class="md-w39 {{mdW39}}"')&&player.includes('class="md-tb"')&&!/md_r\d_|md_c\d_/.test(player),'continuous ring: 40 pre-mounted segments, tail bar, no lobe overlays');
 const out=fs.readFileSync(path.join(media,'pages/output/output.ux'),'utf8');
 assert(out.includes('onclick="opTap($item.id)"')&&out.includes('class="op-ft"')&&out.includes('class="op-ic"')===!device.startsWith('band'),'output picker (icons only on watches)');
 assert(vol.includes('ontouchstart="volDevDown"'),'DeviceButton squish');
 assert(!fs.readdirSync(path.join(output,'common/img')).some(f=>f.startsWith('md_')),'media assets must not leak into pages that do not use them');
 if(configurations===1){const G=require(path.join(dest,'package/tools/media-geom.js')),r=G.ring(),b=G.button();
  {const z=G.ringState(0,r.T,r.gap),q=G.ringState(.5,r.T,r.gap),w=G.ringState(1,r.T,r.gap);assert(z.n===0&&Math.abs(z.e-r.gap/2-.1)<1e-9&&z.t===1.5*r.gap&&q.n===19&&q.b<=q.e&&q.e-q.b<r.T/40&&w.n===40&&!w.track,'continuous ring getSegment rule')}
  {const m=G.morph(b,G.pill(76,64),0),xs=m.map(p=>p[0]),ys=m.map(p=>p[1]);assert(Math.abs(Math.max(...xs)-38)<.1&&Math.abs(Math.max(...ys)-32)<.1,'morph progress 0 = the expanded pill')}
  const sl=G.settingsLayout(independent.devices.round);assert(sl.top===167.5&&sl.cells[0][0]===34,'settings row follows PlayerScreen / MediaPlayerTestCase');let lo=1e9,hi=0;for(let i=0;i<r.pts.length;i+=5){const p=r.pts[i];let m=1e9;for(const q of b)m=Math.min(m,Math.hypot(p[0]-q[0],p[1]-q[1]));lo=Math.min(lo,m);hi=Math.max(hi,m)}assert(hi-lo<.05&&Math.abs(lo-G.ringOffset())<.05,'wavy ring must be the scallop offset outward (uniform gap)');}
}
const protect=path.join(dest,'not-generated');fs.mkdirSync(protect,{recursive:true});fs.writeFileSync(path.join(protect,'user.txt'),'keep');
assert.throws(()=>independent.generate({input:path.join(dest,'package/examples/minimal/template'),output:protect}),/not owned/);assert.equal(fs.readFileSync(path.join(protect,'user.txt'),'utf8'),'keep');
assert.throws(()=>independent.componentSource('missing'),/Unknown component/);
assert.throws(()=>independent.componentSource('card',{}),/Missing string binding/);
fs.writeFileSync(path.join(root,'out/library-package-report.json'),JSON.stringify({package:receipt[0].name,version:receipt[0].version,bytes:receipt[0].size,files:receipt[0].entryCount,configurations,integrity:receipt[0].integrity,standalone:true},null,2)+'\n');
console.log('Standalone tarball: '+configurations+' device/API configurations verified; '+receipt[0].size+' B');
