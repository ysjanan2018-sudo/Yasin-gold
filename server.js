// YASIN GOLD AI - د ریښتینې ډاټا سرور (Node.js 18+، بې کوم پیکج)
// چلول:  TWELVE_KEY=ستاسو_کیلي node server.js
// API کیلي وړیا: https://twelvedata.com

const http = require('http');
const KEY = process.env.TWELVE_KEY;
const PORT = process.env.PORT || 3000;
const SYMBOL = 'XAU/USD';
const cache = {};
const HTML = String.raw`<!DOCTYPE html>
<html lang="ps" dir="rtl">
<head>
<meta charset="utf-8">
<title>YASIN GOLD AI MASTER</title>
<meta name="claude:search" content="د سرو زرو (XAU/USD) ژوندی نرخ او کیندل چارټ. Bid، Ask، Spread، EMA 20 او MA 50، او SMC نښې (BOS، CHOCH، FVG، Order Block)، او د ۴ ٹایمفریمونو سیګنالونه او د تایید دروازې ښیي. ریښتینې ډاټا کاروي. ټیم ډارک ډیزاین، د trading dashboard غوندې.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);
--bg:#0b0e14;--card:#111620;--bd:#222a38;--tx:#e6e9ef;--mut:#8a93a6;--gold:#d4af37;--up:#18b67a;--dn:#f0476a;--ema:#d9a520;--ma:#3aa0e0}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]){--bg:#f4f5f8;--card:#fff;--bd:#dde1ea;--tx:#161b26;--mut:#667089;--gold:#9a7b10}}
:root[data-theme="dark"]{--bg:#0b0e14;--card:#111620;--bd:#222a38;--tx:#e6e9ef;--mut:#8a93a6;--gold:#d4af37}
html{scroll-padding-top:env(safe-area-inset-top,0px)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--tx);font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;padding:14px}
h1{font-size:18px;color:var(--gold);margin:0 0 12px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:14px;margin-bottom:12px}
.sub{color:var(--mut);font-size:13px;display:flex;justify-content:space-between}
.live{color:var(--up)}
.price{font-family:ui-monospace,Menlo,monospace;font-size:40px;font-weight:700;direction:ltr;text-align:right;margin:6px 0}
.chg{font-family:ui-monospace,Menlo,monospace;direction:ltr;text-align:right;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.grid div{background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:8px;text-align:center}
.grid small{display:block;color:var(--mut);font-size:12px}
.grid b{font-family:ui-monospace,Menlo,monospace;direction:ltr;display:block;margin-top:4px}
.chartwrap{width:100%;height:340px}
canvas{width:100%;height:100%;display:block;direction:ltr}
.leg{display:flex;gap:14px;font-size:12px;color:var(--mut);margin-top:8px}
.leg i{display:inline-block;width:14px;height:3px;vertical-align:middle;margin-inline-end:4px}
.note{font-size:12px;color:var(--mut);line-height:1.7}
.row{display:flex;justify-content:space-between;align-items:center;margin:6px 0;font-size:14px}
.bd{border:1px solid;border-radius:8px;padding:3px 10px;font-size:13px;font-weight:700}
.ttl{font-size:16px;font-weight:700;margin-bottom:4px}
.g{display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-top:1px solid var(--bd)}
.num{direction:ltr;font-family:ui-monospace,Menlo,monospace}
</style>
</head>
<body>
<h1>YASIN GOLD AI MASTER</h1>
<div class="card">
  <div class="sub"><span>سره زر (XAU/USD)</span><span class="live" id="age">● د بارولو په حال کې...</span></div>
  <div class="price" id="price">—</div>
  <div class="chg" id="chg">—</div>
  <div class="grid">
    <div><small>Bid</small><b id="bid">—</b></div>
    <div><small>Ask</small><b id="ask">—</b></div>
    <div><small>Spread</small><b id="spr">—</b></div>
  </div>
</div>
<div class="card">
  <div class="chartwrap"><canvas id="c"></canvas></div>
  <div class="leg"><span><i style="background:var(--ema)"></i>EMA 20</span><span><i style="background:var(--ma)"></i>MA 50</span><span><i style="background:var(--up)"></i>BOS / FVG</span><span><i style="background:var(--gold)"></i>CHOCH / OB</span></div>
</div>
<div id="bt"></div><div id="cons"></div><div id="gates"></div><div id="tfs"></div>
<div class="card note">ډاټا له Twelve Data څخه راځي او هر ۳ دقیقې تازه کېږي (د وړیا API د حد له امله). Bid/Ask د ثابت Spread (0.63) سره اټکل شوي دي. تاریخي ازموینه راتلونکي ګټه نه تضمینوي. سیګنالونه یوازې زده‌کړې لپاره دي، د مالي مشورې نه دي.</div>
<script>
(function(){
var cv=document.getElementById('c'),ctx=cv.getContext('2d');
var N=90,p=0,open0=0,candles=[],hist=[],lastLoad=0;
function mk(o){return{o:o,h:o,l:o,c:o}}
function ema(a,n){var k=2/(n+1),r=[],e=a[0];for(var i=0;i<a.length;i++){e=a[i]*k+e*(1-k);r.push(e)}return r}
function sma(a,n){return a.map(function(_,i){if(i<n-1)return null;var s=0;for(var j=i-n+1;j<=i;j++)s+=a[j];return s/n})}
function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim()}
function smc(y,cw,pw){
 var n=candles.length,L=3,sh=[],sl=[],up=css('--up'),dn=css('--dn'),gd=css('--gold');
 function X(i){return i*cw+cw/2}
 for(var i=L;i<n-L;i++){var hi=true,lo=true;for(var j=1;j<=L;j++){if(candles[i].h<=candles[i-j].h||candles[i].h<=candles[i+j].h)hi=false;if(candles[i].l>=candles[i-j].l||candles[i].l>=candles[i+j].l)lo=false}
  if(hi)sh.push(i);if(lo)sl.push(i)}
 var trend=0,ev=[],lastH=null,lastL=null,si=0,li=0;
 for(var i=0;i<n;i++){
  while(si<sh.length&&sh[si]+L<=i){lastH={i:sh[si],v:candles[sh[si]].h};si++}
  while(li<sl.length&&sl[li]+L<=i){lastL={i:sl[li],v:candles[sl[li]].l};li++}
  var c=candles[i];
  if(lastH&&c.c>lastH.v){ev.push({i:i,f:lastH.i,v:lastH.v,t:trend===-1?'CHOCH':'BOS',d:1});trend=1;lastH=null}
  else if(lastL&&c.c<lastL.v){ev.push({i:i,f:lastL.i,v:lastL.v,t:trend===1?'CHOCH':'BOS',d:-1});trend=-1;lastL=null}
 }
 var fv=[];
 for(var i=2;i<n;i++){var a=candles[i-2],b=candles[i];
  if(b.l>a.h)fv.push({i:i-1,t:b.l,b:a.h,d:1});
  else if(b.h<a.l)fv.push({i:i-1,t:a.l,b:b.h,d:-1})}
 fv=fv.filter(function(f){for(var k=f.i+2;k<n;k++){if(f.d===1&&candles[k].l<=f.b)return false;if(f.d===-1&&candles[k].h>=f.t)return false}return true}).slice(-5);
 ctx.globalAlpha=0.18;
 fv.forEach(function(f){ctx.fillStyle=f.d===1?up:dn;ctx.fillRect(X(f.i),y(f.t),pw-X(f.i),Math.max(2,y(f.b)-y(f.t)))});
 ev.slice(-2).forEach(function(e){
  for(var k=e.i-1;k>=Math.max(0,e.i-15);k--){var c=candles[k];
   if((e.d===1&&c.c<c.o)||(e.d===-1&&c.c>c.o)){ctx.fillStyle=gd;ctx.fillRect(X(k),y(c.h),pw-X(k),Math.max(2,y(c.l)-y(c.h)));ctx.globalAlpha=1;ctx.fillStyle=gd;ctx.fillText(e.d===1?'Bull OB':'Bear OB',X(k)+2,y(c.h)-2);ctx.globalAlpha=0.18;break}}});
 ctx.globalAlpha=1;ctx.font='9px ui-monospace,monospace';
 fv.forEach(function(f){ctx.fillStyle=f.d===1?up:dn;ctx.fillText('FVG',pw-24,y(f.t)+9)});
 ev.slice(-6).forEach(function(e){var col=e.t==='CHOCH'?gd:(e.d===1?up:dn);
  ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=1;ctx.setLineDash([3,3]);
  ctx.beginPath();ctx.moveTo(X(e.f),y(e.v));ctx.lineTo(X(e.i),y(e.v));ctx.stroke();ctx.setLineDash([]);
  ctx.fillText(e.t,(X(e.f)+X(e.i))/2-10,y(e.v)+(e.d===1?-3:10))});
 ctx.font='10px ui-monospace,monospace';
}
function draw(){
 var d=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;
 cv.width=w*d;cv.height=h*d;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 var pr=52,pw=w-pr,mx=-1e9,mn=1e9;
 candles.forEach(function(c){mx=Math.max(mx,c.h);mn=Math.min(mn,c.l)});
 var pad=(mx-mn)*0.08;mx+=pad;mn-=pad;
 function y(v){return 6+(mx-v)/(mx-mn)*(h-26)}
 ctx.font='10px ui-monospace,monospace';ctx.fillStyle=css('--mut');ctx.strokeStyle=css('--bd');ctx.lineWidth=1;
 for(var g=0;g<=4;g++){var v=mn+(mx-mn)*g/4,yy=y(v);ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(pw,yy);ctx.stroke();ctx.fillText(v.toFixed(2),pw+4,yy+3)}
 var cw=pw/N,up=css('--up'),dn=css('--dn');
 candles.forEach(function(c,i){var x=i*cw+cw/2,col=c.c>=c.o?up:dn;ctx.strokeStyle=col;ctx.fillStyle=col;
  ctx.beginPath();ctx.moveTo(x,y(c.h));ctx.lineTo(x,y(c.l));ctx.stroke();
  var t=y(Math.max(c.o,c.c)),b=y(Math.min(c.o,c.c));ctx.fillRect(x-cw*0.35,t,cw*0.7,Math.max(1,b-t))});
 var cl=candles.map(function(c){return c.c});
 function line(a,col){ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();var s=false;a.forEach(function(v,i){if(v==null)return;var x=i*cw+cw/2;if(!s){ctx.moveTo(x,y(v));s=true}else ctx.lineTo(x,y(v))});ctx.stroke()}
 line(ema(cl,20),css('--ema'));line(sma(cl,50),css('--ma'));
 smc(y,cw,pw);
 var yl=y(p);ctx.setLineDash([4,3]);ctx.strokeStyle=css('--gold');ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,yl);ctx.lineTo(pw,yl);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=css('--gold');ctx.fillRect(pw,yl-8,pr,16);ctx.fillStyle='#000';ctx.fillText(p.toFixed(2),pw+4,yl+3);
}
var TF=[['H4',48],['H1',12],['M15',3],['M5',1]];
function agg(f,src){src=src||hist;var o=[];for(var e=src.length;e>0;e-=f){var s=Math.max(0,e-f),h=-1e9,l=1e9;for(var i=s;i<e;i++){h=Math.max(h,src[i].h);l=Math.min(l,src[i].l)}o.unshift({o:src[s].o,h:h,l:l,c:src[e-1].c})}return o}
function atr(a,n){var m=Math.min(n,a.length-1),s=0;for(var i=a.length-m;i<a.length;i++)s+=Math.max(a[i].h-a[i].l,Math.abs(a[i].h-a[i-1].c),Math.abs(a[i].l-a[i-1].c));return s/m}
function an(a){var cl=a.map(function(c){return c.c}),n=cl.length-1,e8=ema(cl,8)[n],e21=ema(cl,21)[n],mc=ema(cl,12)[n]-ema(cl,26)[n],hh=-1e9,ll=1e9;
 for(var i=Math.max(0,n-9);i<=n;i++){hh=Math.max(hh,a[i].h);ll=Math.min(ll,a[i].l)}
 var s=(e8>e21?1:-1)+(mc>0?1:-1)+(cl[n]>(hh+ll)/2?1:-1),b=s>0?1:-1,at=atr(a,14),r=at*1.5,en=cl[n];
 return{sg:s===3?'BUY':s===-3?'SELL':'WAIT',b:b,mc:mc>0?1:-1,conf:Math.round(Math.abs(s)*33.3),at:at,en:en,sl:en-b*r,t1:en+b*r*1.5,t2:en+b*r*2.5,t3:en+b*r*4}}
var BT=null;
function decide(src){var R=TF.map(function(t){return an(agg(t[1],src))}),bu=0,se=0;
 R.forEach(function(r){if(r.sg==='BUY')bu++;if(r.sg==='SELL')se++});
 var d=(bu>=3&&R[0].b>0&&R[1].b>0)?1:(se>=3&&R[0].b<0&&R[1].b<0)?-1:0;return{dir:d,atr:R[2].at}}
function runBT(){
 var n=hist.length,st=n>=2500?1500:600,res=[],busy=0,SP=0.63;
 for(var i=st;i<n-2;i+=3){if(i<busy)continue;
  var d=decide(hist.slice(Math.max(0,i-1500),i+1));if(!d.dir)continue;
  var en=hist[i].c,risk=d.atr*1.5,sl=en-d.dir*risk,tp=en+d.dir*risk*1.5,cost=SP/risk,r=null,j;
  for(j=i+1;j<Math.min(n,i+120);j++){var c=hist[j];
   var hs=d.dir>0?c.l<=sl:c.h>=sl,ht=d.dir>0?c.h>=tp:c.l<=tp;
   if(hs){r=-1-cost;break}if(ht){r=1.5-cost;break}}
  if(r===null){j=Math.min(n,i+120)-1;r=(hist[j].c-en)*d.dir/risk-cost}
  res.push(r);busy=j+1}
 var w=0,gp=0,gl=0,net=0,eq=0,pk=0,dd=0;
 res.forEach(function(x){if(x>0){w++;gp+=x}else gl-=x;net+=x;eq+=x;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq)});
 BT={n:res.length,wr:res.length?w/res.length*100:0,pf:gl?gp/gl:(gp?99:0),net:net,exp:res.length?net/res.length:0,dd:dd,days:Math.round(n/288)}}
function btCard(){var el=document.getElementById('bt');
 if(!BT){el.innerHTML='<div class="card note">د تاریخي ازموینې حساب کېږي...</div>';return}
 var U=css('--up'),D=css('--dn'),G=css('--gold'),f=function(v){return v.toFixed(2)},
  ok=BT.n>=30&&BT.exp>=0.15&&BT.pf>=1.3,few=BT.n<30,c=ok?U:few?G:D,
  msg=few?'ټرېدونه کم دي، نتیجه نه شي کولی باور وکړي':ok?'پر تېرو ډاټا مثبته ده، خو د اوسنی بازار به همداسې وي نه شي تضمینیبېږي':'پر دې ډاټا کې ګټه نه کوي، مه یې کاروئې';
 el.innerHTML='<div class="card"><div class="row"><div class="ttl">تاریخي ازموینه (Backtest)</div><span class="bd" style="color:'+c+'">'+(ok?'مثبته':few?'کافي نه ده':'کمزورې')+'</span></div>'+
 '<div class="sub" style="margin-bottom:8px">وخت: ~'+BT.days+' ورڀې · د Spread سره</div>'+
 '<div class="grid"><div><small>ٹرېدونه</small><b>'+BT.n+'</b></div><div><small>Win rate</small><b>'+f(BT.wr)+'%</b></div><div><small>Profit Factor</small><b>'+f(BT.pf)+'</b></div><div><small>خالص ګٹه (R)</small><b style="color:'+(BT.net>=0?U:D)+'">'+f(BT.net)+'</b></div><div><small>منخنی/ٹرېد</small><b>'+f(BT.exp)+'R</b></div><div><small>لوی تاوان</small><b style="color:'+D+'">-'+f(BT.dd)+'R</b></div></div>'+
 '<div class="note" style="margin-top:10px;color:'+c+'">'+msg+'</div></div>'}
function sig(){
 var f=function(v){return v.toFixed(2)},U=css('--up'),D=css('--dn'),G=css('--gold'),R=TF.map(function(t){var r=an(agg(t[1]));r.n=t[0];return r}),
  lab={BUY:'پېر',SELL:'پلور',WAIT:'انتظار'},col=function(s){return s==='BUY'?U:s==='SELL'?D:G};
 var bu=0,se=0,sum=0;R.forEach(function(r){if(r.sg==='BUY')bu++;if(r.sg==='SELL')se++;sum+=r.b});
 var cons=(bu>=3&&R[0].b>0&&R[1].b>0)?'BUY':(se>=3&&R[0].b<0&&R[1].b<0)?'SELL':'WAIT',dc=sum>0?1:sum<0?-1:0,spread=0.63,mcN=0;
 R.forEach(function(r){if(r.b===dc)mcN++});
 var gt=[['د ډاټا کافي والی',hist.length>=1000?1:0],['Spread ≤ $1.00',spread<=1?1:0]];
 R.forEach(function(r){gt.push([r.n+' همغړي',dc!==0&&r.b===dc?(r.sg==='WAIT'?2:1):0])});
 gt.push(['MACD همغړي (3/4)',dc!==0&&mcN>=3?1:0]);
 gt.push(['بې ثباتی نورمال (ATR)',R[2].at/p<0.004?1:0]);
 gt.push(['د ریسک/ګټې نسبت 1:1.5',dc!==0?1:0]);
 gt.push(['د ٹایمفریم ټکر نشته',bu===0||se===0?1:0]);
 gt.push(['تاریخي ازموینه مثبته ده',BT?(BT.n<30?2:(BT.exp>=0.15&&BT.pf>=1.3)?1:0):2]);
 var ok=0,bad=0,na=0;gt.forEach(function(x){if(x[1]===1)ok++;else if(x[1]===2)na++;else bad++});
 var okAll=bad===0&&na===0;
 document.getElementById('cons').innerHTML='<div class="card"><div class="row"><div><div class="ttl">د بازار عمومي توافق</div><small class="sub">H4 · H1 · M15 · M5</small></div><span class="bd" style="color:'+col(cons)+'">'+lab[cons]+'</span></div>'+
  '<div class="grid"><div><small>پېر</small><b>'+bu+' / 4</b></div><div><small>پلور</small><b>'+se+' / 4</b></div><div><small>انتظار</small><b>'+(4-bu-se)+' / 4</b></div></div></div>';
 document.getElementById('gates').innerHTML='<div class="card"><div class="row"><div class="ttl">د تایید '+gt.length+' دروازې</div><span class="bd" style="color:'+(okAll?U:D)+'">'+(okAll?'تایید شو':'نه دی تایید شوی')+'</span></div>'+
  '<div class="sub" style="justify-content:flex-start;gap:14px;margin-bottom:6px"><span style="color:'+U+'">تایید: '+ok+'</span><span style="color:'+D+'">ناکام: '+bad+'</span><span style="color:'+G+'">نشته: '+na+'</span></div>'+
  gt.map(function(x,i){return '<div class="g"><span>'+(i+1)+'. '+x[0]+'</span><b style="color:'+(x[1]===1?U:x[1]===2?G:D)+'">'+(x[1]===1?'✓':x[1]===2?'–':'✗')+'</b></div>'}).join('')+'</div>';
 document.getElementById('tfs').innerHTML=R.map(function(r){var a=r.sg!=='WAIT',c=col(r.sg);
  return '<div class="card"><div class="row"><div class="ttl">'+r.n+'</div><span class="bd" style="color:'+c+'">'+lab[r.sg]+'</span></div>'+
   '<div class="row"><span class="sub">د باور کچه</span><b class="num">'+r.conf+'/100</b></div>'+
   (a?'<div class="grid"><div><small>نوتلو بیه</small><b>'+f(r.en)+'</b></div><div><small>Stop Loss</small><b style="color:'+D+'">'+f(r.sl)+'</b></div><div><small>دریم هدف</small><b>'+f(r.t3)+'</b></div><div><small>لومړی هدف</small><b style="color:'+U+'">'+f(r.t1)+'</b></div><div><small>دوهم هدف</small><b style="color:'+U+'">'+f(r.t2)+'</b></div><div><small>ریسک/ګټه</small><b>1 : 1.5</b></div></div>':'<div class="sub">د تایید په تمه — سطحې نه شته</div>')+'</div>'}).join('');
 btCard();
}
function ui(){
 var spread=0.63,f=function(v){return v.toFixed(2)},ch=p-open0;
 document.getElementById('price').textContent='$'+f(p);
 var e=document.getElementById('chg');e.textContent=(ch>=0?'+':'')+f(ch)+' ('+(ch/open0*100).toFixed(2)+'%)';e.style.color=ch>=0?css('--up'):css('--dn');
 document.getElementById('bid').textContent=f(p-spread/2);
 document.getElementById('ask').textContent=f(p+spread/2);
 document.getElementById('spr').textContent='$'+f(spread);
}
function setAge(){var e=document.getElementById('age');if(!lastLoad)return;var s=Math.round((Date.now()-lastLoad)/1000);e.textContent='\u25cf \u0698\u0648\u0646\u062f\u06cc \u2014 '+(s<60?s+' \u062b\u0627\u0646\u06cc\u06d0':Math.floor(s/60)+' \u062f\u0642\u06cc\u0642\u06d0')+' \u067e\u062e\u0648\u0627'}
function load(){
 fetch('/api/candles?interval=5min&n=5000').then(function(r){return r.json()}).then(function(j){
  if(j.error)throw new Error(j.error);
  hist=j.map(function(v){return{o:v.o,h:v.h,l:v.l,c:v.c}});candles=hist.slice(-N);
  p=hist[hist.length-1].c;open0=hist[Math.max(0,hist.length-288)].o;lastLoad=Date.now();
  ui();draw();sig();setAge();setTimeout(function(){runBT();sig()},60);
 }).catch(function(e){document.getElementById('age').textContent='\u25cf \u0633\u062a\u0648\u0646\u0632\u0647: '+e.message})
}
window.addEventListener('resize',draw);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&Date.now()-lastLoad>180000)load()});
load();setInterval(function(){if(!document.hidden&&Date.now()-lastLoad>=180000)load();setAge()},1000);
})();
</script>
</body>
</html>
`;

async function cached(key, ttlMs, loader) {
  const hit = cache[key];
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await loader();
  cache[key] = { t: Date.now(), v };
  return v;
}

async function td(path, params) {
  const q = new URLSearchParams({ symbol: SYMBOL, apikey: KEY, ...params });
  const r = await fetch(`https://api.twelvedata.com/${path}?${q}`);
  const j = await r.json();
  if (j.status === 'error') throw new Error(j.message);
  return j;
}

// د Bid/Ask سرچینه: دلته د خپل broker یا Swissquote API کوډ ولیکئ
async function bidAsk(mid) {
  const spread = 0.63; // ځای ناستی، تر هغه چې ریښتینی Bid/Ask وصل کړئ
  return { bid: mid - spread / 2, ask: mid + spread / 2, spread };
}

const routes = {
  '/api/price': async () => cached('price', 5000, async () => {
    const j = await td('price', {});
    const mid = parseFloat(j.price);
    return { mid, ...(await bidAsk(mid)), time: new Date().toISOString() };
  }),
  '/api/candles': async (url) => {
    const interval = url.searchParams.get('interval') || '5min'; // 5min, 15min, 1h, 4h
    const n = Math.min(+url.searchParams.get('n') || 300, 5000);
    return cached('c' + interval + n, 30000, async () => {
      const j = await td('time_series', { interval, outputsize: n });
      return j.values.reverse().map(v => ({
        t: v.datetime, o: +v.open, h: +v.high, l: +v.low, c: +v.close
      }));
    });
  }
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(HTML);
  }
  res.setHeader('Content-Type', 'application/json');
  const h = routes[url.pathname];
  if (!h) { res.statusCode = 404; return res.end('{"error":"not found"}'); }
  if (!KEY) { res.statusCode = 500; return res.end('{"error":"TWELVE_KEY نشته"}'); }
  try { res.end(JSON.stringify(await h(url))); }
  catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
}).listen(PORT, () => console.log('http://localhost:' + PORT));
