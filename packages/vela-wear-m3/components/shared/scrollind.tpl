<!-- #if round -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <image class="si-track ml-si-p" if="{{siVisible}}" src="/common/img/scroll_track_arc.png"></image>
<!-- #else -->
    <image class="si-track" if="{{siVisible}}" src="/common/img/scroll_track_arc.png"></image>
<!-- #endif -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <div class="si-cut ml-si-p" if="{{siVisible}}" style="{{siEnds.cutTop}}"></div>
<!-- #else -->
    <div class="si-cut" if="{{siVisible}}" style="{{siEnds.cutTop}}"></div>
<!-- #endif -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <div class="si-cut ml-si-p" if="{{siVisible}}" style="{{siEnds.cutBottom}}"></div>
<!-- #else -->
    <div class="si-cut" if="{{siVisible}}" style="{{siEnds.cutBottom}}"></div>
<!-- #endif -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <image class="si-thumb ml-si-p" if="{{siVisible}}" src="{{siSrc}}" style="{{siSt}}"></image>
<!-- #else -->
    <image class="si-thumb" if="{{siVisible}}" src="{{siSrc}}" style="{{siSt}}"></image>
<!-- #endif -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <div class="si-cap ml-si-p" if="{{siVisible}}" style="{{siEnds.top}}"></div>
<!-- #else -->
    <div class="si-cap" if="{{siVisible}}" style="{{siEnds.top}}"></div>
<!-- #endif -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <div class="si-cap ml-si-p" if="{{siVisible}}" style="{{siEnds.bottom}}"></div>
<!-- #else -->
    <div class="si-cap" if="{{siVisible}}" style="{{siEnds.bottom}}"></div>
<!-- #endif -->
<!-- #else -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <div class="si-track ml-si-p" if="{{siVisible}}"></div>
<!-- #else -->
    <div class="si-track" if="{{siVisible}}"></div>
<!-- #endif -->
<!-- #if typeof mlSiGate !== 'undefined' && mlSiGate -->
    <div class="si-thumb ml-si-p" if="{{siVisible}}" style="{{siSt}}"></div>
<!-- #else -->
    <div class="si-thumb" if="{{siVisible}}" style="{{siSt}}"></div>
<!-- #endif -->
<!-- #endif -->
