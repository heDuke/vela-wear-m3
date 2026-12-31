// SPDX-License-Identifier: Apache-2.0
// Copyright (C) 2026 heDuke. Upstream material retains its own terms; see NOTICE.
// Build-time context for media-play-pause / media-controls / media-info / media-settings / media-volume-level /
// media-player (Horologist media-ui-material3 + audio-ui-material3). Components set compile-time options with #set
// (mdPP / mdCtl / mdInf / mdSet / mdLv); media.css, media.head.js, media.data.js and media.methods.js read them.
const fs=require('fs'),path=require('path'),G=require('./media-geom');
const MEDIA=JSON.parse(fs.readFileSync(path.join(__dirname,'../assets/media.json'),'utf8'));
const KINDS=Object.keys(G.SIDE);
module.exports=function(c){
 const {id,W,H,C,dp,pill,round}=c,DV=require('./devices.json')[id],L=G.layout(DV),SL=G.settingsLayout(DV),S=G.SPEC;
 c.mdPP=null;c.mdCtl=null;c.mdInf=null;c.mdSet=null;c.mdLv=null;c.mdVs=null;
 // Player-page straight volume bar on the bands: the shared bar's lower end overlaps the previous-track key
 // (band10 bar bottom 323 vs prev top 299; band9 301 vs 286). Shorten the player bar from the bottom only.
 // VolumeScreen keeps the original bar (mdVs is set on that page).
 c.mdPlayerBar=()=>{if(!pill||c.mdVs)return null;return id==='band9'?{top:188,h:92}:{top:198,h:95}};
 const segName=i=>i===0?'qs':i===39?'qe':'q'+i%4,img=n=>'/common/img/'+n+'.png',B=dp(S.button),ringEh=()=>Math.ceil(S.stroke*DV.k)+3;
 // ---- compile-time options -------------------------------------------------------------------------------------------
 c.mdOpts=(shape,ring,steps,rotate)=>{
  shape=shape||'scallop';if(!['scallop','round'].includes(shape))throw new Error('media shape must be scallop|round');
  if(!ring)ring=shape==='round'?'circle':'wavy';if(!['wavy','circle','none'].includes(ring))throw new Error('media ring must be wavy|circle|none');
  // steps (20 | 40): accepted for compatibility and ignored since P5 (the wavy ring is continuous, mdRingPaint)
  steps=+steps||(pill?20:40);if(![20,40].includes(steps))throw new Error('media steps must be 20 or 40');
  rotate=rotate===true||rotate==='true';
  // wavy ring (enhanced): rotates while playing (AnimatedPlayPauseButton rotationProgress, -36deg / 3000ms).
  // rotate:'true' on circle / none keeps the scallop-only CSS spin.
  return {shape,ring,steps,rotate,spin:ring==='wavy'&&!!c.enhanced};
 };
 c.mdSides=(left,right)=>{left=left||'prev';right=right||'next';
  if(!KINDS.includes(left)||!KINDS.includes(right))throw new Error('media side keys: '+KINDS.join('|'));
  const lot=k=>!!c.enhanced&&(k==='prev'||k==='next');
  return {left,right,lLot:lot(left),rLot:lot(right),lIc:G.SIDE[left][0].endsWith('24')?'md-ic24':'md-ic',rIc:G.SIDE[right][0].endsWith('24')?'md-ic24':'md-ic'};
 };
 c.mdInfoOpts=marquee=>({marquee:marquee===true||marquee==='true'});
 // settings row: left 'output' (VolumeButtonWithBadge) | 'volume' (VolumeButton) | 'none'; right 'more' | 'none'
 c.mdSetOpts=(left,right)=>{left=left||'output';right=right||'more';
  if(!['output','volume','none'].includes(left))throw new Error('media-settings left must be output|volume|none');
  if(!['more','none'].includes(right))throw new Error('media-settings right must be more|none');
  if(left==='none'&&right==='none')throw new Error('media-settings needs at least one button');
  return {left,right}};
 // volume level indicator: arc on round (StepperLevelIndicator assets), straight bar elsewhere [adapt]
 c.mdLvOpts=()=>({arc:!!round});
 // VolumeScreen (P3): content 'device' (DeviceButton) | 'label' ("音量"); bands drop the DeviceButton icon [adapt]
 c.mdVsOpts=content=>{content=content||'device';if(!['device','label'].includes(content))throw new Error('volume-screen content must be device|label');
  return {content,icon:!pill,margin:round?18:pill?18:14,lines:pill?1:2}};
 // Lottie click frames (enhanced prev / next): all 9 frames are pre-mounted over the static icon and switched by
 // class (opacity), so no image is decoded on the click (a first-use src swap cost ~100 ms on the emulator)
 c.mdLotImgs=(s,kind)=>Array.from({length:9},(_,i)=>'<image class="md-lf {{md'+s.toUpperCase()+'L'+(i+1)+'}}" src="/common/img/md_'+kind+'_l'+(i+1)+'.png"></image>').join('');
 // play / pause (M3PlayPause): frame 1 = pause icon, 2..6 = Lottie frames 17..83, 7 = play icon
 c.mdPpImgs=()=>['md_pause_32','md_pp_l1','md_pp_l2','md_pp_l3','md_pp_l4','md_pp_l5','md_play_32'].map((n,i)=>'<image class="md-lf {{mdPL'+(i+1)+'}}" src="/common/img/'+n+'.png"></image>').join('');
 c.mdLotData=()=>{const t=c.mdCtl;let o='';if(c.mdPP&&c.enhanced){o+='mdPS:\'md-fi\',';for(let i=1;i<=7;i++)o+='mdPL'+i+':\'md-fo\','}if(!t)return o;for(const [s,on] of [['L',t.lLot],['R',t.rLot]])if(on){o+='md'+s+'S:\'md-fi\',';for(let i=1;i<=9;i++)o+='md'+s+'L'+i+':\'md-fo\','}return o};
 // ---- markup helpers --------------------------------------------------------------------------------------------------
 // wavy ring (playing) / circle ring (paused), continuous (P5): track image, 40 pre-mounted indicator segments per
 // ring (class keys mdW* / mdC* = md-fo | md-fi: a newly created image costs ~60 ms on the emulator), the black gap bar, the track cap disc, the start cap disc and the tail bar; mdRingPaint.
 const segW=i=>c.mdPP&&c.mdPP.spin?'q'+i%4:segName(i);
 c.mdLobes=()=>{const sp=c.mdPP.spin;
  return (sp?'<div class="md-rot" style="{{mdRotSt}}">':'')+'<image class="md-rt" src="{{mdRtSrc}}"></image>'
   +['W','C'].map(X=>Array.from({length:40},(_,i)=>'<image class="md-'+X.toLowerCase()+i+' {{md'+X+i+'}}" src="'+img('md_'+X.toLowerCase()+(X==='W'?segW(i):segName(i)))+'"></image>').join('')).join('')
   +'<div class="md-er" style="{{mdEr}}"></div>'+(sp?'<div class="md-sg" style="{{mdSg}}"></div>':'')
   +'<image class="md-dt" style="{{mdTc}}" src="'+img('md_tdot')+'"></image>'+(sp?'<image class="md-dt" style="{{mdTs}}" src="'+img('md_tdot')+'"></image>':'')
   +'<image class="md-dt" style="{{mdSd}}" src="'+img('md_rdot')+'"></image>'+(sp?'<div class="md-rb" style="{{mdSb}}"></div>':'')
   +'<div class="md-tb" style="{{mdTb}}"></div>'+(sp?'</div>':'')};
 c.mdRingData=()=>{if(!c.mdPP||c.mdPP.ring!=='wavy')return '';let o='';for(const X of 'WC')for(let i=0;i<40;i++)o+='md'+X+i+":'md-fo',";
  return o+'mdSd:{opacity:0},mdTb:{opacity:0},mdEr:{opacity:0},mdTc:{opacity:0},'
   +(c.mdPP.spin?"mdRotSt:{transform:JSON.stringify({rotate:'0deg'})},mdSg:{opacity:0},mdTs:{opacity:0},mdSb:{opacity:0},":"")};
 // press morph frames (enhanced scallop): pre-mounted, shown one at a time by mdLotShow('M', f)
 const mfNames=()=>c.enhanced&&c.mdPP&&c.mdPP.shape==='scallop'?MEDIA[id].mf.seq.flatMap(q=>[1,2,3].map(i=>'md_mf_'+q+i)):[];
 c.mdMfImgs=()=>mfNames().map((n,i)=>'<image class="md-mf {{mdML'+(i+1)+'}}" src="'+img(n)+'"></image>').join('');
 c.mdMfData=()=>{const n=mfNames();return n.length?"mdMS:'md-fi',"+n.map((_,i)=>'mdML'+(i+1)+":'md-fo',").join(''):''};
 // ---- geometry (px) ---------------------------------------------------------------------------------------------------
 const g={vertical:L.vertical,B,pill64:dp(64),pillUp:dp(64+S.expansion),pillDown:dp(64-S.expansion),infoTop:dp(L.info.top)};
 if(!L.vertical){
  g.outer=dp(L.pad.outer);g.inner=dp(L.pad.inner);g.ph=dp(L.pillH);g.rowH=dp(L.midH);
  g.mid=B;g.side=Math.round((W-2*g.outer-2*g.inner-B)/2);g.mid=W-2*g.outer-2*g.inner-2*g.side;const e=dp(S.expansion),h=Math.round(e/2);
  g.w={'':[g.side,g.mid,g.side],prev:[g.side+e,g.mid-e,g.side],next:[g.side,g.mid-e,g.side+e],play:[g.side-h,g.mid+2*h,g.side-h]};
 }else{
  const cw=W-2*dp(L.HP),gap=dp(L.pad.gap),side=Math.floor((cw-gap)/2),e=dp(S.expansion);
  g.gap=cw-2*side;g.ph=dp(L.rowH);g.side=side;g.cw=cw;g.rowGap=dp(L.rowTop-L.playTop-S.button);
  g.w={'':[side,B,side],prev:[side+e,B,side-e],next:[side-e,B,side+e],play:[side,B,side]};
 }
 g.r=w=>Math.floor(Math.min(w,g.ph)/2);
 c.mdGeo=g;
 const fs_=dp(L.info.title),afs=dp(L.info.sub),tw=Math.round(dp(L.info.titleW)),aw=Math.round(dp(L.info.subW)),fw=dp(S.info.edge);
 // ---- CSS -------------------------------------------------------------------------------------------------------------
 c.mdCss=()=>{
  const pp=c.mdPP,ctl=c.mdCtl,inf=c.mdInf,dis=C.onSurface,overBlack=(hex,a)=>{const n=parseInt(hex.slice(1),16),ch=v=>Math.round(v*a).toString(16).padStart(2,'0').toUpperCase();return '#'+ch(n>>16)+ch((n>>8)&255)+ch(n&255)};
  const DC=overBlack(dis,S.colors.disabledContainer[1]);let o='';
  const press=G.fitSpring(S.pressStiffness,100),rel=G.fitSpring(S.releaseStiffness,450);
  o+='.md-tin{transition-duration:100ms;transition-timing-function:cubic-bezier('+press.x1+',0,'+press.x2+',1);}\n.md-tout{transition-duration:450ms;transition-timing-function:cubic-bezier('+rel.x1+',0,'+rel.x2+',1);}\n';
  o+='.md-at-info{position:absolute;left:0px;top:'+dp(L.info.top)+'px;width:'+W+'px;}\n.md-at-ctl{position:absolute;left:0px;top:'+dp(L.vertical?L.playTop:L.topH)+'px;width:'+W+'px;}\n';
  if(pp){
   o+='.md-pp{width:'+B+'px;height:'+B+'px;justify-content:center;align-items:center;transition-property:width;}\n';
   o+='.md-c{width:'+B+'px;height:'+B+'px;flex-shrink:0;justify-content:center;align-items:center;}\n';
   o+='.md-ring{position:absolute;left:0px;top:0px;width:'+B+'px;height:'+B+'px;}\n.md-rtr{transition-property:opacity;transition-duration:100ms;}\n';
   if(pp.ring==='wavy'){o+='.md-rt{position:absolute;left:0px;top:0px;width:'+B+'px;height:'+B+'px;}\n';
    // ring segments: lobe k >= 1 quarters = the lobe-0 quarter images rotated 36k deg about the ring centre
    const M=MEDIA[id],c0=M.box/2,bx=b=>'position:absolute;left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px;';
    for(const X of ['w','c'])for(let i=0;i<40;i++){const n=X==='w'?segW(i):segName(i),b=M.seg[X][n],k=Math.floor(i/4);
     o+='.md-'+X+i+'{'+bx(b)+(/^q\d$/.test(n)&&k?'transform:rotate('+36*k+'deg);transform-origin:'+(c0-b.x)+'px '+(c0-b.y)+'px;':'')+'}\n';}
    const eh=ringEh();o+='.md-er{position:absolute;left:0px;top:0px;width:0px;height:'+eh+'px;background-color:#000000;transform-origin:0px '+eh/2+'px;}\n';
    const sw=Math.round(S.stroke*DV.k);o+='.md-tb{position:absolute;left:0px;top:0px;width:'+sw+'px;height:'+sw+'px;border-radius:'+sw/2+'px;background-color:'+C[S.colors.ring]+';transform-origin:'+sw/2+'px '+sw/2+'px;}\n';
    if(pp.spin){
     o+='.md-rot{position:absolute;left:0px;top:0px;width:'+B+'px;height:'+B+'px;transform:rotate(0deg);transform-origin:'+B/2+'px '+B/2+'px;}\n';
     o+='.md-sg{position:absolute;left:0px;top:0px;width:0px;height:'+eh+'px;background-color:#000000;transform-origin:0px '+eh/2+'px;}\n';
     o+='.md-rb{position:absolute;left:0px;top:0px;width:'+sw+'px;height:'+sw+'px;border-radius:'+sw/2+'px;background-color:'+C[S.colors.ring]+';transform-origin:'+sw/2+'px '+sw/2+'px;}\n';}
    o+='.md-dt{position:absolute;left:0px;top:0px;width:'+M.dot+'px;height:'+M.dot+'px;}\n';}
   const arc='width:'+B+'px;height:'+B+'px;center-x:'+B/2+'px;center-y:'+B/2+'px;radius:'+B/2+'px;stroke-width:'+dp(S.stroke)+'px;color:'+C[S.colors.ring]+';layer-color:'+C[S.colors.track]+';start-angle:0deg;total-angle:360deg;';
   if(pp.ring==='circle')o+='.md-arc{'+arc+'}\n';
   o+='.md-load{position:absolute;left:0px;top:0px;width:'+B+'px;height:'+B+'px;transform:rotate(0deg);transform-origin:'+B/2+'px '+B/2+'px;animation-name:mdLoad;animation-duration:1500ms;animation-timing-function:linear;animation-iteration-count:infinite;}\n';
   o+='.md-larc{'+arc+'}\n@keyframes mdLoad{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}\n';
   if(mfNames().length){const m=MEDIA[id].mf;o+='.md-mf{position:absolute;left:'+(B-m.w)/2+'px;top:'+(B-m.h)/2+'px;width:'+m.w+'px;height:'+m.h+'px;}\n'}
   if(pp.shape==='scallop'){const s=dp(8),q=dp(64);o+='.md-sc{position:absolute;left:'+s+'px;top:'+s+'px;width:'+q+'px;height:'+q+'px;transform:rotate(0deg);transform-origin:'+q/2+'px '+q/2+'px;}\n';
    if(pp.rotate)o+='.md-spin{animation-name:mdSpin;animation-duration:3000ms;animation-timing-function:steps(30);animation-iteration-count:infinite;}\n@keyframes mdSpin{0%{transform:rotate(0deg);}100%{transform:rotate(-36deg);}}\n';}
   o+='.md-pill{width:'+g.pill64+'px;height:'+g.pill64+'px;border-width:1px;border-radius:'+g.pill64/2+'px;justify-content:center;align-items:center;transition-property:width;}\n';
   o+='.md-pon{background-color:'+C.primary+';border-color:'+C.primary+';}\n.md-poff{background-color:rgba(0,0,0,0);border-color:rgba(0,0,0,0);}\n.md-pdis{background-color:'+DC+';border-color:'+DC+';}\n';
   o+='.md-ic{width:'+dp(S.icon)+'px;height:'+dp(S.icon)+'px;}\n';
  }
   if((ctl&&(ctl.lLot||ctl.rLot))||(pp&&(c.enhanced||pp.ring==='wavy'))){const q=dp(S.icon);o+='.md-lb{width:'+q+'px;height:'+q+'px;}\n.md-lf{width:'+q+'px;height:'+q+'px;}\n'}
   if((ctl&&(ctl.lLot||ctl.rLot))||(pp&&(c.enhanced||pp.ring==='wavy'))||(inf&&inf.marquee))o+='.md-fo{opacity:0;}\n.md-fi{opacity:1;}\n';
  if(ctl){
   o+='.md-ic24{width:'+dp(S.seekIcon)+'px;height:'+dp(S.seekIcon)+'px;}\n';
   o+='.md-side{height:'+g.ph+'px;border-width:1px;justify-content:center;align-items:center;transition-property:width;}\n';
   o+='.md-son{background-color:'+C[S.colors.side]+';border-color:'+C[S.colors.side]+';}\n.md-sdis{background-color:'+DC+';border-color:'+DC+';}\n';
   if(!g.vertical)o+='.md-ctl{width:'+W+'px;height:'+g.rowH+'px;flex-direction:row;align-items:center;}\n.md-sl{margin-left:'+g.outer+'px;margin-right:'+g.inner+'px;}\n.md-sr{margin-left:'+g.inner+'px;margin-right:'+g.outer+'px;}\n';
   else o+='.md-ctl{width:'+W+'px;flex-direction:column;align-items:center;}\n.md-row{width:'+g.cw+'px;height:'+g.ph+'px;margin-top:'+g.rowGap+'px;flex-direction:row;}\n.md-sl{margin-right:'+g.gap+'px;}\n.md-sr{margin-left:0px;}\n';
  }
  if(inf){
   const th=dp(S.info.titleH),ah=dp(S.info.subH);
   o+='.md-info{width:'+W+'px;flex-direction:column;align-items:center;}\n';
   o+='.md-tl{width:'+tw+'px;height:'+th+'px;justify-content:center;}\n.md-al{width:'+aw+'px;height:'+ah+'px;justify-content:center;}\n';
   o+='.md-tt{width:'+tw+'px;height:'+th+'px;font-size:'+fs_+'px;line-height:'+th+'px;color:'+C.onSurface+';font-weight:bold;text-align:center;lines:1;text-overflow:ellipsis;}\n';
   o+='.md-at{width:'+aw+'px;height:'+ah+'px;font-size:'+afs+'px;line-height:'+ah+'px;color:'+C.onSurface+';text-align:center;lines:1;text-overflow:ellipsis;}\n';
   // NothingPlayingDisplay: the message is centred in the title + subtitle block (20 + 18dp)
   const nm=Math.round((dp(S.info.titleH+S.info.subH)-th)/2);
   o+='.md-none{width:'+tw+'px;height:'+th+'px;margin-top:'+nm+'px;margin-bottom:'+nm+'px;font-size:'+fs_+'px;line-height:'+th+'px;color:'+C[S.colors.nothing]+';font-weight:bold;text-align:center;lines:1;text-overflow:ellipsis;}\n';
   o+='.md-fr{position:absolute;left:'+(tw-fw)+'px;top:0px;width:'+fw+'px;height:'+th+'px;}\n.md-fl{position:absolute;left:0px;top:0px;width:'+fw+'px;height:'+th+'px;}\n.md-fra{position:absolute;left:'+(aw-fw)+'px;top:0px;width:'+fw+'px;height:'+ah+'px;}\n';
   if(inf.marquee)o+='.md-mq{position:absolute;left:0px;top:0px;width:'+tw+'px;height:'+th+'px;font-size:'+fs_+'px;color:'+C.onSurface+';}\n.md-tt{position:absolute;left:0px;top:0px;}\n';
   const [b1,b2]=S.loadingBars;
   o+='.md-ph{border-width:1px;background-color:'+C.outlineVariant+';border-color:'+C.outlineVariant+';animation-name:mdPulse;animation-duration:1200ms;animation-iteration-count:infinite;animation-timing-function:linear;}\n';
   o+='.md-ph1{width:'+dp(b1[0])+'px;height:'+dp(b1[1])+'px;border-radius:'+dp(b1[1]/2)+'px;margin-top:'+Math.round((th-dp(b1[1]))/2)+'px;margin-bottom:'+Math.round((th-dp(b1[1]))/2)+'px;}\n';
   o+='.md-ph2{width:'+dp(b2[0])+'px;height:'+dp(b2[1])+'px;border-radius:'+dp(b2[1]/2)+'px;margin-top:'+Math.round((ah-dp(b2[1]))/2)+'px;}\n';
   o+='@keyframes mdPulse{0%{opacity:1;}50%{opacity:0.4;}100%{opacity:1;}}\n';
  }
  const set=c.mdSet,lv=c.mdLv,ST=S.settings;
  if(set){
   const one=set.left==='none'||set.right==='none',th_=dp(ST.touch),cell=(cls,x,w)=>'.'+cls+'{position:absolute;left:'+dp(x)+'px;top:'+dp(SL.cellTop)+'px;width:'+(dp(x+w)-dp(x))+'px;height:'+th_+'px;flex-direction:column;align-items:center;}\n';
   if(one)o+=cell(set.left==='none'?'md-cr':'md-cl',SL.one[0],SL.one[1]);else{o+=cell('md-cl',SL.cells[0][0],SL.cells[0][1]);o+=cell('md-cr',SL.cells[1][0],SL.cells[1][1]);}
   const sw=dp(ST.w),sh=dp(ST.h),SC=overBlack(C[ST.container[0]],ST.container[1]),SDC=overBlack(C[ST.disabledContainer[0]],ST.disabledContainer[1]);
   o+='.md-st{width:'+th_+'px;height:'+th_+'px;justify-content:center;align-items:center;}\n';
   o+='.md-sb{width:'+sw+'px;height:'+sh+'px;border-width:1px;border-radius:'+Math.floor(sh/2)+'px;justify-content:center;align-items:center;}\n';
   o+='.md-sbon{background-color:'+SC+';border-color:'+SC+';}\n.md-sbdis{background-color:'+SDC+';border-color:'+SDC+';}\n.md-sic{width:'+dp(ST.icon)+'px;height:'+dp(ST.icon)+'px;}\n';
   // badge: Alignment.TopEnd + offset(x = 9dp) on the 44dp pill
   const lc=one?SL.one:SL.cells[0],lw=dp(lc[0]+lc[1])-dp(lc[0]);
   o+='.md-badge{position:absolute;left:'+(Math.floor((lw-sw)/2)+dp(ST.w-ST.badge+ST.badgeDx))+'px;top:'+dp((ST.touch-ST.h)/2)+'px;width:'+dp(ST.badge)+'px;height:'+dp(ST.badge)+'px;}\n';
  }
  if(lv){
   const fi=G.fitSpring(S.level.enterK,178),fo=G.fitSpring(S.level.exitK,412);
   o+='.md-lv{position:absolute;left:0px;top:0px;width:'+W+'px;height:'+H+'px;opacity:0;transition-property:opacity;}\n';
   o+='.md-lvin{transition-duration:178ms;transition-timing-function:cubic-bezier('+fi.x1+',0,'+fi.x2+',1);}\n.md-lvout{transition-duration:412ms;transition-timing-function:cubic-bezier('+fo.x1+',0,'+fo.x2+',1);}\n';
   if(lv.arc){const g=c.levelGeo,b=(n,q)=>'.'+n+'{position:absolute;left:'+q.x+'px;top:'+q.y+'px;width:'+q.w+'px;height:'+q.h+'px;'+(n.startsWith('md-lvm')?'':'transform:rotate(0deg);transform-origin:'+(g.cx-q.x)+'px '+(g.cy-q.y)+'px;')+'}\n';
    o+=b('md-lvi',g.ind)+b('md-lvt',g.trk)+b('md-lvml',g.maskLow)+b('md-lvmh',g.maskHigh);
    o+='.md-lvd{position:absolute;left:0px;top:0px;width:2px;height:2px;border-width:1px;border-radius:1px;}\n';
   }else{const bw=dp(S.level.stroke),pb=c.mdPlayerBar(),bt=pb?pb.top:Math.round(dp(SL.bar.top)),bh=pb?pb.h:Math.round(dp(SL.bar.h));o+='.md-bar{position:absolute;left:'+dp(SL.bar.x)+'px;top:'+bt+'px;width:'+bw+'px;height:'+bh+'px;}\n.md-barp{position:absolute;left:0px;top:0px;width:'+bw+'px;height:'+bw+'px;border-width:1px;border-radius:'+bw/2+'px;}\n';}
   o+='.md-lvc{background-color:'+C[S.level.ind]+';border-color:'+C[S.level.ind]+';}\n.md-lvk{background-color:'+C[S.level.trk]+';border-color:'+C[S.level.trk]+';}\n';
  }
  const vs=c.mdVs;
  if(vs){ // DeviceButton: Button 52dp (2 lines of labelMedium 18dp + 8dp padding still fit), 14dp side padding, 6dp icon gap
   // bands: capsule type scale maps labelMedium 15/18 → 13/16 (same as TimeText / queue titles on pill)
   const h=dp(52),fsz=dp(pill?13:15),lh=dp(pill?16:18);
   o+='.vs-dev{height:'+h+'px;border-width:1px;border-radius:'+h/2+'px;background-color:'+C.primary+';border-color:'+C.primary+';flex-direction:row;align-items:center;padding-left:'+dp(14)+'px;padding-right:'+dp(14)+'px;}\n';
   o+='.vs-dic{width:'+dp(24)+'px;height:'+dp(24)+'px;margin-right:'+dp(6)+'px;}\n';
   o+='.vs-dn{font-size:'+fsz+'px;line-height:'+lh+'px;color:'+C.onPrimary+';font-weight:bold;lines:'+vs.lines+';text-overflow:ellipsis;}\n';
   o+='.vs-lab{font-size:'+fsz+'px;line-height:'+lh+'px;color:'+C.onSurface+';font-weight:bold;text-align:center;}\n';
   o+='.vs-lv{opacity:1;}\n';
  }
  return o;
 };
 // ---- runtime constants -----------------------------------------------------------------------------------------------
 c.mdJs=()=>{
  const pp=c.mdPP,ctl=c.mdCtl,inf=c.mdInf,set=c.mdSet,lv=c.mdLv,o={};
  if(pp){
   o.steps=pp.steps;o.ring=pp.ring;o.shape=pp.shape;o.rotate=pp.rotate;
   // continuous ring: arc length T, gap (dp), k (px/dp); wavy centre line sampled every ~2dp in px (linear between),
   // circle analytic
   if(pp.ring==='wavy'){const M=MEDIA[id],k=DV.k,c0=M.box/2,R=G.ring(),Rc=G.circleRing(),N=Math.ceil(R.T/2),tab=[];
    for(let j=0;j<=N;j++){const v=j*R.T/N;let i=1;while(i<R.L.length-1&&R.L[i]<v)i++;const t=(v-R.L[i-1])/(R.L[i]-R.L[i-1]||1);
     tab.push(+(c0+(R.pts[i-1][0]+(R.pts[i][0]-R.pts[i-1][0])*t)*k).toFixed(1),+(c0+(R.pts[i-1][1]+(R.pts[i][1]-R.pts[i-1][1])*t)*k).toFixed(1))}
    const sr=+(S.stroke/2+.5/k).toFixed(3);
    o.rw={T:+R.T.toFixed(3),g:+R.gap.toFixed(3),k,sr,d:+(R.T/N).toFixed(5),tab};
    o.rc={T:+Rc.T.toFixed(3),g:+Rc.gap.toFixed(3),k,sr,c0,r:S.circleRing*k};
    o.dot=M.dot;o.eh=ringEh();o.sw=Math.round(S.stroke*DV.k);o.rt=img('md_ring_t');o.ct=img('md_cring_t');if(pp.spin){o.spin=true;o.rtc=img('md_ring_tc')}}
   o.mf=mfNames().length?MEDIA[id].mf.seq.length:0;
   o.sc=img('md_scallop');o.scD=img('md_scallop_d');
   o.ic={play:img('md_play_32'),pause:img('md_pause_32'),playD:img('md_play_32d'),pauseD:img('md_pause_32d')};
   o.pp=!!c.enhanced;o.pw={'':g.pill64,play:g.vertical?g.pill64:g.pillUp,side:g.vertical?g.pill64:g.pillDown};
   if(pp.shape==='round')o.sc=o.scD='';
  }
  o.vertical=g.vertical;o.w=g.w||null;o.ph=g.ph||0;
  if(ctl){const lot=k=>!!c.enhanced&&(k==='prev'||k==='next')
   const sd=k=>({ic:img(G.SIDE[k][0]),icD:img(G.SIDE[k][0]+'d'),seek:G.SIDE[k][2],lot:lot(k)});o.l=sd(ctl.left);o.r=sd(ctl.right);o.tapDefer=180}
  if(set){const ic=n=>({on:img(n+'_24'),off:img(n+'_24d')});o.set={left:set.left,right:set.right,more:ic('md_set_more'),r:Math.floor(dp(S.settings.h)/2),rp:dp(8)};
   if(set.left==='output'){o.set.out={headphones:ic('md_set_hp'),watch:ic('md_set_watch'),none:ic('md_set_off')};o.set.badge={up:[img('md_badge_up'),img('md_badge_upd')],down:[img('md_badge_down'),img('md_badge_downd')],mute:[img('md_badge_mute'),img('md_badge_muted')]}}
   if(set.left==='volume')o.set.vol={up:ic('md_vol_up'),down:ic('md_vol_down'),mute:ic('md_vol_mute')};}
  if(lv){o.lvMs=S.level.showMs;if(lv.arc){const g=c.levelGeo;o.lv={arc:true,cx:g.cx,cy:g.cy,r:g.r,o:g.o,sweep:g.sweep,gap:g.gap,start:g.start,ind:g.ind.src,trk:g.trk.src}}
   else{const bw=dp(S.level.stroke),pb=c.mdPlayerBar(),ht=pb?pb.h:Math.round(dp(SL.bar.h));o.lv={arc:false,w:bw,ht,lc:ht-bw,gap:dp(S.level.gap)}}}
  if(c.mdVs){const vs=c.mdVs;o.vs={content:vs.content,lines:vs.lines,fs:dp(pill?13:15),lh:dp(pill?16:18),max:W-2*dp(vs.margin),pad:2*dp(14),ic:vs.icon?dp(30):0,
   icons:vs.icon?{headphones:img('md_dev_hp_24'),watch:img('md_dev_watch_24')}:null}}
  if(inf)o.info={fs:fs_,afs,tw,aw,marquee:inf.marquee,amt:dp(S.marquee.speed),gap:dp(S.marquee.gap),pause:S.marquee.pause};
  return JSON.stringify(o);
 };
 // pill/side style objects for the initial (idle) state
 c.mdStyle=(slot)=>{const w=g.w?g.w[''][slot]:0;return JSON.stringify(slot===1?{width:w+'px'}:{width:w+'px',borderRadius:g.r(w)+'px'})};
 return c;
};
