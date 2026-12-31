<!-- Horologist PlaylistStreamingScreen media items: FilledTonalButton (label 1 line ellipsis + secondary label), optional
     current-track highlight (filled primary, leading waveform icon) and artwork (watch only). header:true adds the EntityScreen title header. -->
<!-- #if @{header} -->
<div class="ml-hd"><text class="ml-t">{{maTitle}}</text><text class="ml-a">{{maArtist}}</text></div>
<!-- #endif -->
<div for="{{mqItems}}" class="mq-it {{$item.cls}}" style="{{feedback[$item.fid]}}" ontouchstart="sqPress($item.fid,$[dp(26)],$[dp(8)])" ontouchend="release($item.fid)" ontouchmove="cancelPress" onclick="mqTap($item.id)">
<image class="mq-eq" if="{{$item.eq}}" src="/common/img/md_mq_eq_24.png"></image>
<!-- #if !pill -->
<image class="mq-art" if="{{$item.art&&!$item.eq}}" src="{{$item.art}}"></image>
<!-- #endif -->
<div class="mq-tx" if="{{!$item.eq}}"><text class="mq-n {{$item.c1}}">{{$item.title}}</text><text class="mq-s {{$item.c2}}">{{$item.artist}}</text></div>
<div class="mq-tx mq-txe" if="{{$item.eq}}"><text class="mq-n mq-ne {{$item.c1}}">{{$item.title}}</text><text class="mq-s mq-se {{$item.c2}}">{{$item.artist}}</text></div>
</div>
