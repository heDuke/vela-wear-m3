// Shared runtime helpers (device group: $[id], $[W]x$[H], k=$[k] px/dp).
// Pure functions only — nothing here is bound to a page ViewModel (memory best practice, SPEC §9.2).
export const DEV = { id: '$[id]', W: $[W], H: $[H], k: $[k], shape: '$[shape]' }

// TransformingLazyColumn (lazy/ResponsiveTransformationSpec.kt + TransitionAreaProgress.kt),
// interpolated between the 192dp and 240dp specs by screen height in dp. Same maths as preview/v3/src/geom.js.
const HDP = $[Hdp]
const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v)
const inv = (a, b, v) => clamp01((v - a) / (b - a))
const SP = (function () {
  const S = [0.2, 0.6, 0.35, 0.55, 0.7, 0.5], L = [0.15, 0.45, 0.4, 0.6, 0.6, 0.5], p = inv(192, 240, HDP)
  return S.map((v, i) => lerp(v, L[i], p))
})()
const EASE_LUT=$[tlcEaseLut()]
const STYLE_CACHE={}
function ease(t) {const x=clamp01(t)*256,i=Math.floor(x);return i===256?1:lerp(EASE_LUT[i],EASE_LUT[i+1],x-i)}
// top/bottom: item edges in px relative to the viewport top. Returns [scale, alpha].
export function tlc(top, bottom) {
  const H = $[H], t = top / H, b = bottom / H, rel = b - t
  const sr = inv(SP[0], SP[1], rel)
  const line = Math.min(lerp(SP[2], SP[3], sr), (1 + rel) / 2)
  let enc
  if (b < 1 - t) enc = Math.min(b / line - 1, 0)
  else enc = Math.max(1 - (1 - t) / line, 0)
  if (enc === 0) return [1, 1]
  const e = ease(clamp01(enc < 0 ? enc + 1 : 1 - enc))
  return [lerp(SP[4], 1, e), lerp(SP[5], 1, e)]
}
export function tlcStyle(top, bottom) {
  const r = tlc(top, bottom)
  const s = Math.round(r[0] * 100) / 100
  const alpha=Math.round(r[1]*100)/100,key=s+':'+alpha
  return STYLE_CACHE[key]||(STYLE_CACHE[key]={transform:JSON.stringify({scaleX:s,scaleY:s}),opacity:alpha})
}
export const IDENT = { transform: JSON.stringify({ scaleX: 1, scaleY: 1 }), opacity: 1 }

// ScrollIndicator thumb placement; SI = per-page constants (thumb length differs per page), pos 0..1
export function siStyle(SI, pos, fraction = 0.3) {
  pos = clamp01(pos)
  const tl = SI.L * fraction
  // #if round
  if (SI.round) {
    const f=Math.round(fraction*100)/100,angle=SI.sweep*(1-f)*(pos-.5),deg=Math.round(angle)
    const a=angle*Math.PI/180,b=deg*Math.PI/180
    // The current Vela renderer truncates decimal-degree image rotations. Send an integer explicitly and
    // compensate its centre in physical pixels; the remaining endpoint error is <1px on the supported device.
    return {transform:JSON.stringify({rotate:deg+'deg'}),left:SI.x+Math.round(SI.Ra*(Math.cos(a)-Math.cos(b)))+'px',top:SI.y+Math.round(SI.Ra*(Math.sin(a)-Math.sin(b)))+'px'}
  }
  // #endif
  return { top: Math.round(SI.y0 + (SI.L - tl) * pos) + 'px', height: Math.round(tl) + 'px' }
}

// #if round
// ScrollIndicator.kt drawCurvedIndicatorSegment: track caps, or fading/shrinking dots for segments <= gapSweep.
// The thumb PNG erases only up to these cap centres, so the visible gap stays 3dp instead of an extra stroke.
export function siEndStyles(SI, pos, fraction = 0.3) {
  if (!SI.round) return {}
  fraction=Math.round(fraction*100)/100
  const start=-SI.sweep/2, top=SI.sweep*(1-fraction)*clamp01(pos), bottom=SI.sweep*(1-fraction)-top
  const circle=(angle,r,opacity)=>{const a=angle*Math.PI/180,size=Math.max(1,Math.round(2*r)),px=v=>Math.round(v)+'px'
    return {left:px(SI.cx+SI.Ra*Math.cos(a)-size/2),top:px(SI.cy+SI.Ra*Math.sin(a)-size/2),width:px(size),height:px(size),borderRadius:px(size/2),opacity:r<.25?0:opacity}}
  const cap=(a,s,end)=>s>SI.gap?circle(a+(end?s-SI.gap/2:SI.gap/2),SI.sw/2,1):circle(a+s/2,SI.sw/2*s/SI.gap,s/SI.gap)
  return {top:cap(start,top,true),bottom:cap(start+top+SI.sweep*fraction,bottom,false),
    cutTop:circle(start+SI.gap/2,SI.sw/2+2,top<=SI.gap?1:0),cutBottom:circle(-start-SI.gap/2,SI.sw/2+2,bottom<=SI.gap?1:0)}
}
// #endif

export function pad2(n) {
  return n < 10 ? '0' + n : '' + n
}

export function scrollFraction(viewport, content) {
  return Math.max(0.3, Math.min(0.7, viewport / Math.max(viewport, content)))
}
// Port of pinned PageIndicator.PagesState, including its extra zero-size window sentinel.
const PAGER=$[pagerJs()]
export function pagerState(current,count,offset=0,vertical=false,hidden=0){
 const n=Math.min(6,count),position=Math.max(0,Math.min(count-1,current+offset));current=Math.floor(position);offset=position-current
 if(current>hidden+n-2)hidden=Math.min(current-(n-2),count-n)
 else if(position<=hidden)hidden=Math.max(current-1,0)
 hidden=Math.max(0,hidden)
 const right=position>hidden+n-2&&position<count-2,left=position>1&&position<hidden+1,smooth=left||right?offset:0
 const sizes=[],alpha=[],spaces=[]
 for(let i=0;i<n+1;i++){
  alpha[i]=i===0?1-smooth:i===n?smooth:1
  if(i===0)sizes[i]=(hidden===0||hidden===1&&left?1:.66)*(1-smooth)
  else if(i===1)sizes[i]=1-.34*smooth
  else if(i===n-1)sizes[i]=right||left?.66+.34*smooth:hidden<count-n?.66:1
  else if(i===n)sizes[i]=(hidden===count-n-1&&right||hidden===count-n&&left?1:.66)*smooth
  else sizes[i]=1
 }
 for(let i=0;i<n+2;i++)spaces[i]=i===0?1-smooth:i===n+1?smooth:1
 const selected=Math.max(0,left?1:current-hidden),prev=inv(.9,.6,offset),next=inv(.1,.4,offset)
 sizes[selected]*=1-prev;sizes[selected+1]*=1-next;alpha[selected]*=inv(0,.5,sizes[selected]);alpha[selected+1]*=inv(0,.5,sizes[selected+1])
 spaces[selected]=1-prev/3;spaces[selected+1]=1+next/3+prev/3;spaces[selected+2]=1-next/3
 const box=PAGER[(vertical?'v':'h')+(n<=3?3:6)],spacing=$[dp(10)],dot=$[dp(6)],direction=vertical?1:-1,anchor=vertical?0:Math.PI/2,start=anchor-direction*spacing*(n-1)/2/box.radius
 function point(distance,size,opacity){const angle=start+direction*distance/box.radius;return {left:Math.round(box.cx+box.radius*Math.cos(angle)-box.x-size/2)+'px',top:Math.round(box.cy+box.radius*Math.sin(angle)-box.y-size/2)+'px',width:size+'px',height:size+'px',borderRadius:size/2+'px',opacity}}
 const dots=[],worm=[];let distance=-spacing
 for(let i=0;i<n+1;i++){
  if(i===selected){const tail=Math.max(0,offset*2-1),head=Math.max(0,1-offset*2),length=Math.max(.01,1-tail-head)*spacing;const begin=distance+spacing+tail*spacing;const steps=Math.ceil(length/Math.max(1,dot/3));for(let j=0;j<=steps;j++)worm.push({id:j,st:point(begin+length*j/steps,dot,1)})}
  distance+=spacing*spaces[i];dots.push({id:i,st:point(distance,dot*sizes[i],alpha[i]*.3)})
 }
 return {dots,worm,hidden,src:box.src,style:{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'}}
}
export function pageDots(current,count,vertical=false){return pagerState(current,count,0,vertical).dots}
export function progressImage(images, value) {
  const v=Math.max(0,Math.min(100,value));return images[v<5?Math.round(v):4+Math.round(v/5)]
}

const FONT=$[fontJs()]
// Wear M3 TimeText: MaxSweepAngle 70°, edgePadding 2dp; round cy=H/2, pill top cy=W/2 (origin uses width/2).
// Separator · uses ArcPaddingValues(angular=4dp) each side (=8dp total). Noto SC · advance is near-fullwidth — clamp to digit scale.
export function timeGlyphs(time,status=false,width=DEV.W){
 const base=width/2-$[dp(2)],radius=base-FONT.ascent,limit=radius*70*Math.PI/180
 const advOf=ch=>ch==='·'?Math.min(FONT.adv[ch],Math.max(FONT.adv['0']*0.45,FONT.size*0.35)):FONT.adv[ch]
 const measure=text=>Array.from(text).reduce((n,ch)=>n+advOf(ch)+$[dp(.6)],0)
 // Under MaxSweepAngle 70°: keep time; if status+separator+time does not fit, drop status (and ·) entirely — no partial/garbled status.
 let label=''
 if(status){
  const withStatus=measure('同步')+measure('·')+$[dp(8)]+measure(time)
  label=withStatus<=limit?'同步':''
 }
 const prefix=label?label+'·':''
 const chars=Array.from(prefix+time),adv=chars.map(ch=>advOf(ch)+$[dp(.6)])
 if(label){const dot=prefix.indexOf('·');adv[dot]+=$[dp(8)]}
 let x=-adv.reduce((a,b)=>a+b,0)/2
 return chars.map((ch,i)=>{const a=adv[i],angle=(x+a/2)/Math.max(1,radius)*180/Math.PI;x+=a;const w=Math.ceil(advOf(ch))+4;return {id:i,src:FONT.glyphs[ch],st:{left:Math.round(width/2-w/2)+'px',top:'$[dp(2)]px',width:w+'px',height:(FONT.ascent+FONT.descent)+'px',transform:JSON.stringify({rotate:angle+'deg'}),transformOrigin:w/2+'px '+base+'px'}}})
}
