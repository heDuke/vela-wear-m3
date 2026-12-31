// SPDX-License-Identifier: Apache-2.0
// Copyright (C) 2026 heDuke. Upstream material retains its own terms; see NOTICE.
// VolumeViewModel.displayIndicatorEvents = merge(userActionEvents, volumeUiState.drop(1)): the value read on show only
// sets the badge; every later onMediaValueChanged (hardware keys, other apps, mdvSet) shows the level indicator.
// mdShow()/mdHide() call mdvShow()/mdvHide(); the listener is removed while the page is hidden.
mdvShow(){const vm=this;mdvBound=true
 // The listener is off while hidden, so a change made meanwhile (e.g. on the volume page) is detected here: when the
 // value read on return differs from the last one seen, show the level (Horologist drop(1): the first read never shows).
 try{volume.getMediaValue({success(d){if(!mdvBound||!d||!(+d.value>=0))return;const v=+d.value,changed=mdvSeen&&Math.abs(v-mdvLast)>.005
  mdvSeen=true;mdvLast=v;vm.mdSetVolume(v,changed)}})}catch(e){}
 try{volume.onMediaValueChanged=r=>{if(mdvBound&&r&&+r.value>=0){mdvSeen=true;mdvLast=+r.value;vm.mdSetVolume(+r.value,true)}}}catch(e){}},
mdvHide(){mdvBound=false;try{volume.onMediaValueChanged=null}catch(e){}},
// user action (e.g. a P3 volume screen or page buttons): set the system media volume and show the indicator
mdvSet(v){v=+v;if(!(v>=0))v=0;if(v>1)v=1;v=Math.round(v*100)/100;mdvSeen=true;mdvLast=v;try{volume.setMediaValue({value:v})}catch(e){}this.mdSetVolume(v,true)},
