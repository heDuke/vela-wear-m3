// SPDX-License-Identifier: Apache-2.0
const assert = require('assert/strict');
const { compileM3, parse } = require('./compose');

const src = `<template>
fun IndexScreen() {
  ScreenScaffold(title = "按钮", siFrac = 3) {
    TransformingLazyColumn {
      items(variants) { item ->
        Button(
          onClick = { tap(item.label) },
          icon = { Icon(item.icon) },
          label = { Text(item.label) }
        )
      }
      item {
        Button(
          onClick = { tap("播放音乐") },
          label = { Text("播放音乐") },
          secondaryLabel = { Text("我的收藏") }
        )
      }
      item {
        Button(
          onClick = { },
          enabled = false,
          label = { Text("暂不可用") }
        )
      }
      item {
        FilledIconButton(onClick = { tap("播放") }) {
          Icon("play_arrow")
        }
      }
    }
  }
}
</template>
<script>
import prompt from '@system.prompt'
export default {
  private: {
    variants: [{ id: 'filled', label: '开始', icon: '/common/img/favorite_onPrimary_24.png' }]
  },
  tap(name) { prompt.showToast({ message: name, duration: 1500 }) }
}
</script>
`;

const ast = parse(src);
assert.equal(ast.body[0].name, 'ScreenScaffold');
const ux = compileM3(src);
assert(ux.includes('tap($item.label)'), ux);
assert(ux.includes("tap('播放音乐')"), ux);
assert(ux.includes('class="btn bd"'), 'disabled');
assert(ux.includes('play_onPrimary_26.png'), ux);
assert(ux.includes('/* #include @wear/buttons.css */'));
assert(ux.includes('// #include @wear/base_head.js'));
assert(ux.includes('// #include @wear/base.js'));
assert(!ux.includes('modifier'));
assert.throws(() => compileM3(`<template>
fun X() {
  ScreenScaffold {
    TransformingLazyColumn {
      item { Button(modifier = 1, onClick = { tap() }, label = { Text("a") }) }
    }
  }
}
</template>
<script>export default { private: {} }</script>`), /unsupported parameter modifier/);

const media = compileM3(`<template>
fun Audio() { PlayerScreen(left = "back5", right = "fwd5") }
</template>
<script>
export default {
  private: { isHome: false },
  onInit(){this.mdaOpen('/common/tone.mp3',{title:'t',artist:'a'})},
  mdOnOutput(){this.mdvSet(0.2)}
}
</script>`);
assert(media.includes('#component media-player'), media);
assert(media.includes('media-audio.head.js'), media);
assert(media.includes('media-volume.head.js'), media);
assert(media.includes('onInit_user'), media);
const media2 = compileM3(`<template>
fun Volume() { VolumeScreen(content = "device") }
</template>
<script>
export default { private: { isHome: false }, onInit(){this.volSetup({max:10,value:5})} }
</script>`);
assert(media2.includes('volume-screen'), media2);
assert(!/media-audio\.head\.js/.test(media2), 'audio pack must not leak');

const media3 = compileM3(`<template>
fun Player() {
  MediaColumn {
    PlayerScreen(marquee = true)
    DemoTap()
    MediaActions()
    MediaQueue(header = true)
  }
}
</template>
<script>
export default { private: { isHome: false }, demoNext(){} }
</script>`);
assert(media3.includes('<scroll id="mlScroll" class="ml-scroll"') && media3.includes('#component media-actions') && media3.includes('"header":"true"'), media3);
assert(media3.includes('"time":"false"') && media3.includes('"level":"false"') && media3.includes('#component media-volume-level'), 'player inside MediaColumn drops its TimeText / level');
assert(media3.includes('media-list.methods.js') || media3.includes('maTap('), 'media-list pack injected');
assert((media3.match(/timetext\.tpl/g) || []).length === 1, 'one TimeText');
const picker = compileM3(`<template>
fun Output() { MediaColumn { MediaOutputPicker() } }
</template>
<script>
export default { private: { isHome: false } }
</script>`);
assert(picker.includes('#component media-output-picker') && !picker.includes('media-volume-level'), picker);
const ib = compileM3(`<template>
fun B() { ScreenScaffold { TransformingLazyColumn { item { IconButton(onClick = { go() }, icon = { Icon("star") }) } item { Button(onClick = { go() }, label = { Text("x") }) } } } }
</template>
<script>
export default { private: { isHome: false }, go(){} }
</script>`);
assert((ib.match(/ontouchstart="sqPress\(/g) || []).length === 2, 'Button / IconButton press squish');

const home = compileM3(`<template>
fun Index() {
  ScreenScaffold(showBack = false) {
    TransformingLazyColumn {
      item { Button(onClick = { toggle() }, label = { Text(label) }) }
    }
  }
}
</template>
<script>export default { private: { isHome: true, label: 'x' }, toggle(){this.count++} }</script>`);
assert(!home.includes('type="back"'), home);
assert(home.includes('onclick="toggle"'), home);

const nl = compileM3(`<template>
fun N() {
  ScreenScaffold(showBack = false) {
    TransformingLazyColumn {
      item { Note("a\\nb") }
    }
  }
}
</template>
<script>export default { private: {} }</script>`);
assert(nl.includes('a\nb'), nl);
assert(!ux.includes('transforming-list-item'), 'non-items lists must not wrap TLC');

const tlc = compileM3(`<template>
fun L() {
  ScreenScaffold {
    TransformingLazyColumn {
      items(items) { item ->
        Button(onClick = { tap(item.label) }, label = { Text(item.label) })
      }
    }
  }
}
</template>
<script>export default { private: { items: [] } }</script>`);
assert(tlc.includes('transforming-list-item'), tlc);
assert(tlc.includes('for="{{items}}"'), tlc);

const radios = compileM3(`<template>
fun T() {
  ScreenScaffold {
    TransformingLazyColumn {
      items(radios) { item ->
        RadioButton(label = { Text(item.label) })
      }
      item { NativeSlider() }
    }
  }
}
</template>
<script>export default { private: {} }</script>`);
assert(!radios.includes('transforming-list-item'), radios);
assert(radios.includes('controlStart'), radios);
assert(!/type="[^"]*" class="li-48" onswipe/.test(radios), radios);

const progress = compileM3(`<template>
fun M() {
  ScreenScaffold {
    TransformingLazyColumn {
      LinearProgressIndicator()
    }
  }
}
</template>
<script>export default { private: {} }</script>`);
assert(progress.includes('id="motionList"'), progress);

const card = compileM3(`<template>
fun C() {
  ScreenScaffold {
    TransformingLazyColumn {
      item {
        TitleCard {
          Row {
            Text("会议", typography = "titleSmall")
            Text("14:00", typography = "time")
          }
        }
      }
    }
  }
}
</template>
<script>export default { private: {} }</script>`);
assert(card.includes('t-titleS c-onS one grow'), card);

const plainCard = compileM3(`<template>
fun C() {
  ScreenScaffold {
    TransformingLazyColumn {
      item {
        Card { Text("日常", typography = "title") }
      }
    }
  }
}
</template>
<script>export default { private: {} }</script>`);
assert(plainCard.includes('t-titleS c-onS one'), plainCard);
assert(!plainCard.includes('one grow'), plainCard);

const iconNote = compileM3(`<template>
fun B() {
  ScreenScaffold {
    TransformingLazyColumn {
      items(iconVariants) { item ->
        IconButton(onClick = { tap(item.name) }) { Icon(item.icon) }
        Note(item.name)
      }
    }
  }
}
</template>
<script>export default { private: { iconVariants: [] } }</script>`);
assert(iconNote.includes('class="icon-note"'), iconNote);
assert(iconNote.includes('class="icon-group"'), iconNote);

const assign = compileM3(`<template>
fun A() {
  ScreenScaffold {
    TransformingLazyColumn {
      item { Button(onClick = { flag = true }, label = { Text("x") }) }
      item { Button(onClick = { msg = "hello" }, label = { Text("y") }) }
      items(rows) { item ->
        Button(onClick = { item.done = true }, label = { Text(item.label) })
      }
    }
  }
}
</template>
<script>export default { private: { flag: false, msg: '', rows: [] } }</script>`);
assert(assign.includes('this.flag=true'), assign);
assert(assign.includes('this.msg="hello"'), assign);
assert(!assign.includes('this.hello'), assign);
assert(assign.includes('_set2($idx)'), assign);
assert(assign.includes('(i){const a=this.rows;a[i].done=true'), assign);
assert(!assign.includes('a[$idx]'), assign);
assert.throws(() => compileM3(`<template>
fun X() {
  ScreenScaffold {
    TransformingLazyColumn {
      item { Button(onClick = { item.checked = it }, label = { Text("a") }) }
    }
  }
}
</template>
<script>export default { private: {} }</script>`), /it is not provided by onClick/);

// Player volume indicator and player-column scroll indicator on every layout.
{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
 const {generate,devices}=require('..');
 const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'vela-media-vol-')));
 try {
  const input=path.join(tmp,'input');
  fs.cpSync(path.join(__dirname,'../examples/media/template'),input,{recursive:true});
  for(const device of Object.keys(devices)){
   const output=path.join(tmp,device);
   generate({input,output,device,animation:'enhanced'});
   const src=fs.readFileSync(path.join(output,'pages/player/player.ux'),'utf8');
   const tpl=src.match(/<template>([\s\S]*?)<\/template>/)[1];
   const label=device+': ';
   assert.match(src,/import volume from ['"]@system\.volume['"]/,label+'player listens to system media volume');
   assert.match(tpl,/<div class="ml-si \{\{mlSiCls\}\}">/,label+'gated scroll indicator');
   assert.match(src,/mlSiCls:'ml-si-off'/,label+'scroll indicator initially hidden');
   assert.match(src,/this\.mlSiBox=true;this\.mlSiShift\(\)/,label+'scroll indicator wrapper initialized');
   assert.match(src,/\.ml-si-off \{opacity:0;[^}]*transition-duration:412ms/,label+'fade out');
   assert.match(src,/\.ml-si-on \{opacity:1;[^}]*transition-duration:178ms/,label+'fade in');
   const wrap=src.match(/\.ml-si \{position:absolute;left:(\d+)px;top:(\d+)px;width:(\d+)px;height:(\d+)px;/);
   assert(wrap,label+'scroll indicator wrapper style');
   assert(Number(wrap[3])<devices[device].W/4 && Number(wrap[4])<devices[device].H/2,label+'scroll indicator wrapper is small');
   assert.doesNotMatch(tpl,/step-zone|vs-dev/,label+'player has no volume adjust buttons');
   const manifest=JSON.parse(fs.readFileSync(path.join(output,'manifest.json'),'utf8'));
   assert(manifest.features.some(f=>f.name==='system.volume'),label+'media example manifest declares system.volume');
   if(device==='round')assert.match(src,/"lv":\{"arc":true/,label+'left arc');
   else{
    const bar=s=>{const m=s.match(/\.md-bar \{position:absolute;left:(\d+)px;top:(\d+)px;width:(\d+)px;height:(\d+)px;/);assert(m,label+'bar');return m.slice(1).map(Number)};
    const [x,y,w,h]=bar(src);
    const lv=JSON.parse(src.match(/"lv":(\{.*?\})/)[1]);
    assert.equal(lv.ht,h,label+'fill uses the bar height');assert.equal(lv.lc,h-w);
    if(device==='band10'||device==='band9'){
     const ctl=Number(src.match(/\.md-at-ctl \{position:absolute;left:0px;top:(\d+)px;/)[1]);
     const pp=Number(src.match(/\.md-pp \{width:\d+px;height:(\d+)px;/)[1]);
     const gap=Number(src.match(/\.md-row \{[^}]*margin-top:(\d+)px;/)[1]);
     assert(y+h<ctl+pp+gap,label+'player volume bar ends above the previous-track key');
     const vol=fs.readFileSync(path.join(output,'pages/volume/volume.ux'),'utf8');
     assert.deepEqual(bar(vol),device==='band10'?[3,198,10,125]:[3,188,10,113],label+'volume page keeps its bar');
    }
   }
  }
 } finally { fs.rmSync(tmp,{recursive:true,force:true}); }

 assert(media3.includes('media-volume.head.js') && media3.includes('this.mlSiBox=true'),'MediaColumn player injects volume adapter without page-level mdvSet');
 assert(!picker.includes('ml-si {{mlSiCls}}') && !picker.includes('media-volume.head.js'),'output picker column is unchanged');

 const shared=path.join(__dirname,'../components/shared');
 let value=.5,fail=false;
 const volume={
  getMediaValue(o){if(fail)throw Error('unsupported');o.success({value});},
  setMediaValue(o){if(fail)throw Error('unsupported');value=o.value;},
  onMediaValueChanged:null
 };
 const head=fs.readFileSync(path.join(shared,'media-volume.head.js'),'utf8').replace(/^import .*$/gm,'');
 const methods=fs.readFileSync(path.join(shared,'media-volume.methods.js'),'utf8');
 const ml=fs.readFileSync(path.join(shared,'media-list.methods.js'),'utf8');
 const scroll=ml.split('\n').find(l=>l.startsWith('mlSiScroll('));
 const c=vm.runInNewContext(head+';\n({'+methods+'\n'+scroll+'\n})',{volume,DEV:{H:466}});
 const calls=[];
 c.mdSetVolume=(v,show)=>calls.push([v,show]);
 c.mdvShow();
 assert.deepEqual(calls,[[.5,false]],'initial volume read does not show the indicator');
 c.mdvHide();value=.3;c.mdvShow();
 assert.deepEqual(calls.at(-1),[.3,true],'returning after a volume change shows the indicator');
 c.mdvHide();c.mdvShow();
 assert.deepEqual(calls.at(-1),[.3,false],'returning without a change keeps it hidden');
 c.mdvHide();const n=calls.length;assert.equal(volume.onMediaValueChanged,null);
 c.mdvShow();volume.onMediaValueChanged({value:.7});
 assert.deepEqual(calls.at(-1),[.7,true],'system volume change shows the indicator');
 assert.equal(calls.length,n+2);
 c.mdvHide();fail=true;
 assert.doesNotThrow(()=>{c.mdvShow();c.mdvSet(.4);c.mdvHide();},'unsupported system.volume does not break the page');
 c.mlSiScroll(0);assert.equal(c.mlSiCls,'ml-si-off');
 c.mlSiScroll(232);assert.equal(c.mlSiCls,'ml-si-off');
 c.mlSiScroll(233);assert.equal(c.mlSiCls,'ml-si-on');
 c.mlSiScroll(466);assert.equal(c.mlSiCls,'ml-si-on');
 c.mlSiScroll(0);assert.equal(c.mlSiCls,'ml-si-off');
}



// Wavy ring + scallop rotation (enhanced): rotates -36deg per 3000ms (24 steps x 125ms), fixed 12 o'clock start, stops on pause/hide
{
 const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),{generate}=require('..');
 const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'vela-media-rot-')));
 try{
  const input=path.join(tmp,'tpl');fs.cpSync(path.join(__dirname,'../examples/media/template'),input,{recursive:true});
  for(const [dev,anim] of [['round','enhanced'],['band10','enhanced'],['round','basic']]){
   const out=path.join(tmp,'out-'+dev+'-'+anim);
   generate({input,output:out,device:dev,animation:anim});
   const ux=fs.readFileSync(path.join(out,'pages/player/player.ux'),'utf8');
   const common=fs.readFileSync(path.join(out,'common/m3.js'),'utf8').replace(/export /g,'');
   const script=ux.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm,'').replace('export default','const def=');
   let now=0,nid=0,timers=new Map();
   const sched=(fn,d,rep)=>{const id=++nid;timers.set(id,{fn,due:now+d,rep});return id};
   class CDate extends Date{static now(){return now}}
   const vol={getMediaValue(o){o&&o.success&&o.success({value:.5})},setMediaValue(){},onMediaValueChanged:null};
   const def=vm.runInNewContext(common+'\n'+script+'\ndef',{console,Date:CDate,JSON,Math,router:{back(){},push(){}},prompt:{showToast(){}},vibrator:{vibrate(){}},volume:vol,setTimeout:(fn,ms)=>sched(fn,ms||0,0),clearTimeout:id=>timers.delete(id),setInterval:(fn,ms)=>sched(fn,ms,ms),clearInterval:id=>timers.delete(id)});
   const st=def.private;Object.keys(def).forEach(k=>{if(typeof def[k]==='function')st[k]=def[k].bind(st)});st.$element=()=>null;st.$watch=()=>{};
   const adv=ms=>{const tgt=now+ms;let g=0;while(++g<5000){let e=null,id=null;for(const [k,t]of timers)if(t.due<=tgt&&(!e||t.due<e.due)){id=k;e=t}if(!e)break;now=e.due;if(e.rep)e.due+=e.rep;else timers.delete(id);e.fn()}now=tgt};
   st.onInit();st.onShow();st.mdSetPlaying(true);st.mdSetProgress(.35);
   if(anim==='enhanced'){
    assert(ux.includes('class="md-rot"')&&ux.includes('md_ring_tc.png'),dev+' enhanced has rotation wrapper and closed track');
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'0deg'}));
    adv(750);
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'-9deg'}),dev+' rotates -9deg at 750ms');
    assert.equal(st.mdScSt.transform,JSON.stringify({rotate:'-9deg'}),dev+' scallop rotates in phase');
    adv(750);
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'-18deg'}),dev+' rotates -18deg at 1500ms');
    adv(1500);
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'0deg'}),dev+' wraps seamlessly at 3000ms');
    st.mdSetPlaying(false);adv(500);
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'0deg'}),dev+' stops and resets on pause');
    st.mdSetPlaying(true);adv(250);
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'-3deg'}));
    st.onHide();
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'0deg'}),dev+' stops and resets on hide');
    const before=timers.size;adv(500);
    assert.equal(st.mdRotSt.transform,JSON.stringify({rotate:'0deg'}),dev+' stays stopped after hide');
    assert.equal(timers.size,before,dev+' no rotation timer leaked after hide');
   }else{
    assert(!ux.includes('class="md-rot"'),'basic mode has no rotation wrapper');
   }
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
console.log('compose-test ok', ux.length, media.length, media2.length, home.length);
