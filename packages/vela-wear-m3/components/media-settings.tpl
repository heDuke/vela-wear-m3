<!-- #set mdSet = mdSetOpts(@{left},@{right}) -->
<!-- #if mdSet.left!=='none' -->
<div class="md-cl"><div class="md-st" ontouchstart="mdSbDown('mdOut')" ontouchend="mdSbUp('mdOut')" ontouchmove="mdSbMove" onclick="mdOutTap"><div class="md-sb {{mdSetCls}}" style="{{feedback.mdOut}}"><image class="md-sic" src="{{mdOutIc}}"></image></div></div>
<!-- #if mdSet.left==='output' -->
<image class="md-badge" if="{{mdBadge}}" src="{{mdBadge}}"></image>
<!-- #endif -->
</div>
<!-- #endif -->
<!-- #if mdSet.right!=='none' -->
<div class="md-cr"><div class="md-st" ontouchstart="mdSbDown('mdMore')" ontouchend="mdSbUp('mdMore')" ontouchmove="mdSbMove" onclick="mdMoreTap"><div class="md-sb {{mdSetCls}}" style="{{feedback.mdMore}}"><image class="md-sic" src="{{mdMoreIc}}"></image></div></div></div>
<!-- #endif -->
